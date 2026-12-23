'use strict';

/* =========================================================================
   PICO XÓM TRỌ — AUTHORITATIVE 60HZ CO-OP PHYSICS ENGINE (18 LEVELS + HUB)
   Handles:
   - Playable Pico Park Stage Hub (6 big doors per World, walk together to enter!)
   - Solid player-on-player collision & smooth 2P/3P head-stacking with carry
   - Chain heavy-crate pushing (1, 2, or 3 players pushing together!)
   - Soapy Ice floors (low friction!), Reversible Conveyor Belts
   - Vertical Weight Elevators & Horizontal Weight Cable-Car Shuttles
   - Hold/Toggle/Sync/Ordered-Sequence (①→②→③) buttons, Gates & Bridges
   - Springs, Crumbly Tiles, Elastic Rope Tether, Hazards, Key & Exit Door
   ========================================================================= */
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function getSlotMeta(slotIdx) {
  if (state.mode === 'online' && state.net.slots[slotIdx]) {
    const s = state.net.slots[slotIdx];
    return { name: s.name || `P${slotIdx + 1}`, skinIdx: s.skinIdx % PLAYER_SKINS.length };
  }
  if (slotIdx === 0) {
    return { name: state.myName || 'P1', skinIdx: state.mySkinIdx };
  }
  const defaultSkins = [0, 1, 2];
  let sk = defaultSkins[slotIdx] || slotIdx;
  if (sk === state.mySkinIdx) sk = (sk + 1) % PLAYER_SKINS.length;
  return { name: `Bạn ${slotIdx + 1}`, skinIdx: sk };
}

function createRuntimePlayers(spawns, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const sp = spawns[i] || { x: 80 + i * 56, y: 460 };
    const meta = getSlotMeta(i);
    list.push({
      id: i,
      name: meta.name,
      skinIdx: meta.skinIdx,
      x: sp.x,
      y: sp.y,
      rx: sp.x,
      ry: sp.y,
      tx: sp.x,
      ty: sp.y,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      onIce: false,
      springLaunched: false,
      conveyorVel: 0,
      coyote: 0,
      jumpBuffer: 0,
      standingOnPlayer: -1,
      ridingElevator: null,
      inDoor: false,
      doorCooldown: 0,
      atHubDoor: -1,
      alive: true,
      deathKind: '',
      pushing: 0,
      walkPhase: 0,
      squishTimer: 0,
      emoteId: -1,
      emoteTimer: 0,
      chatBubble: '',
      chatBubbleTimer: 0,
      lastJumpSeq: 0
    });
  }
  return list;
}

/* =========================================================================
   LOAD PLAYABLE PICO PARK STAGE HUB (WORLD 1 / 2 / 3)
   ========================================================================= */
function loadHub(worldIndex) {
  const N = state.targetPlayers === 3 ? 3 : 2;
  const wIdx = Math.max(0, Math.min(WORLDS_META.length - 1, worldIndex | 0));
  const hub = buildHubData(wIdx, N);

  state.hubWorldIndex = wIdx;
  state.level = hub;
  state.phase = 'hub';
  state.portalCooldown = 0.6;
  state.physAccum = 0;
  state.soloPushLock = [0, 0, 0];
  state.activeSoloSlot = 0;
  state.hoveredHubDoor = -1;
  state.particles = [];
  state.starbursts = [];
  state.popups = [];
  state.shakeTimer = 0;
  state.net.pendingEvents = [];

  state.players = createRuntimePlayers(hub.spawns, N);
  state.hubDoors = hub.hubDoors.map((d) => Object.assign({}, d));
  state.crates = [];
  state.elevators = [];
  state.conveyors = [];
  state.buttons = [];
  state.syncUnlocked = {};
  state.seqProgress = {};
  state.seqUnlocked = {};
  state.bridges = [];
  state.gates = [];
  state.springs = [];
  state.crumbles = [];
  state.movers = [];
  state.key = null;
  state.door = null;

  hideAllOverlays();
  updateHUD(true);
  renderSoloSwitchBar();
}

/* =========================================================================
   LOAD ANY OF THE 18 PLAYABLE LEVELS
   ========================================================================= */
function loadLevel(levelIndex, resetStats) {
  const N = state.targetPlayers === 3 ? 3 : 2;
  const lv = buildLevelData(levelIndex, N);

  state.levelIndex = lv.index;
  state.hubWorldIndex = lv.meta.world;
  state.level = lv;
  state.phase = 'playing';
  state.resetTimer = 0;
  state.resetReason = '';
  state.physAccum = 0;
  state.levelTime = 0;
  if (resetStats) state.deaths = 0;
  state.soloPushLock = [0, 0, 0];
  state.activeSoloSlot = 0;
  state.hubDoors = [];
  state.particles = [];
  state.starbursts = [];
  state.popups = [];
  state.shakeTimer = 0;
  state.net.pendingEvents = [];

  state.players = createRuntimePlayers(lv.spawns, N);

  state.crates = lv.crates.map((c) => ({
    id: c.id,
    x: c.x, y: c.y, rx: c.x, ry: c.y, tx: c.x, ty: c.y,
    w: c.w, h: c.h,
    vx: 0, vy: 0,
    required: c.required,
    kind: c.kind || 'safe',
    pushingCount: 0,
    strainTimer: 0,
    onGround: false,
    onIce: false,
    carriedBy: -1,
    dropCooldown: 0,
    dropperId: -1
  }));

  state.elevators = lv.elevators.map((e) => ({
    id: e.id,
    axis: e.axis || 'y',
    auto: !!e.auto,
    autoPhase: e.phase || 0,
    x: e.x, y: e.y,
    rx: e.x, ry: e.y,
    tx: e.x, ty: e.y,
    w: e.w, h: e.h,
    bottomY: e.bottomY !== undefined ? e.bottomY : e.y,
    topY: e.topY !== undefined ? e.topY : e.y,
    startX: e.startX !== undefined ? e.startX : e.x,
    endX: e.endX !== undefined ? e.endX : e.x,
    required: e.required || 0,
    speed: e.speed || 110,
    color: e.color || 'gold',
    gateLink: e.gateLink || null,
    weight: 0,
    dockTimer: 0,
    dx: 0,
    dy: 0
  }));

  state.conveyors = lv.conveyors.map((cv) => ({
    id: cv.id,
    x: cv.x, y: cv.y, w: cv.w, h: cv.h,
    speed: Math.round((cv.speed || 120) * CONVEYOR_MULT),
    reverseLink: cv.reverseLink || null,
    reversed: false,
    scroll: 0
  }));

  state.buttons = lv.buttons.map((b) => ({
    id: b.id,
    x: b.x, y: b.y, w: b.w, h: b.h,
    color: b.color || 'red',
    mode: b.mode || 'hold',
    duration: b.duration || 6.0,
    timer: 0,
    link: b.link,
    syncGroup: b.syncGroup || null,
    seqGroup: b.seqGroup || null,
    seqOrder: b.seqOrder || 0,
    pressed: false,
    latched: false
  }));

  state.syncUnlocked = {};
  for (let i = 0; i < lv.syncGroups.length; i++) {
    state.syncUnlocked[lv.syncGroups[i].id] = false;
  }

  state.seqProgress = {};
  state.seqUnlocked = {};
  for (let i = 0; i < lv.seqGroups.length; i++) {
    state.seqProgress[lv.seqGroups[i].id] = 0;
    state.seqUnlocked[lv.seqGroups[i].id] = false;
  }

  state.bridges = lv.bridges.map((b) => ({
    id: b.id,
    x: b.x, y: b.y, w: b.w, h: b.h,
    color: b.color || 'red',
    link: b.link,
    invert: !!b.invert,
    active: !!b.invert,
    anim: b.invert ? 1 : 0
  }));

  state.gates = lv.gates.map((g) => ({
    id: g.id,
    x: g.x, y: g.y, w: g.w, h: g.h,
    color: g.color || 'red',
    link: g.link,
    invert: !!g.invert,
    horizontal: !!g.horizontal,
    open: !!g.invert,
    openProgress: g.invert ? 1 : 0
  }));

  state.springs = lv.springs.map((s) => ({
    id: s.id,
    x: s.x, y: s.y, w: s.w, h: s.h,
    link: s.link || null,
    active: !s.link,
    bounceTimer: 0
  }));

  state.crumbles = lv.crumbles.map((cm) => ({
    id: cm.id,
    x: cm.x, y: cm.y, w: cm.w, h: cm.h,
    state: 'solid',
    timer: 0
  }));

  state.movers = lv.movers.map((m) => ({
    id: m.id,
    x: m.x, y: m.y, rx: m.x, ry: m.y, tx: m.x, ty: m.y,
    w: m.w, h: m.h,
    kind: m.kind,
    period: +(Math.max(1.5, (m.period || 2.8) * ZAP_CYCLE_MULT)).toFixed(2),
    onDur: +(Math.min(((m.period || 2.8) * ZAP_CYCLE_MULT) * 0.56, (m.onDur || 1.0) * ZAP_ON_MULT)).toFixed(2),
    phase: m.phase || 0,
    x1: m.x1 || m.x, y1: m.y1 || m.y,
    x2: m.x2 || m.x, y2: m.y2 || m.y,
    speed: Math.round((m.speed || 100) * MOVER_SPEED_MULT),
    active: true,
    telegraph: 0,
    t: m.phase || 0
  }));

  state.key = {
    x: lv.key.x, y: lv.key.y,
    rx: lv.key.x, ry: lv.key.y,
    tx: lv.key.x, ty: lv.key.y,
    holderId: -1,
    used: false
  };

  state.door = {
    x: lv.door.x, y: lv.door.y,
    w: 58, h: 74,
    locked: true,
    inCount: 0,
    unlockAnim: 0
  };

  hideAllOverlays();
  updateHUD(true);
  renderSoloSwitchBar();
}

function pushGameEvent(ev) {
  applyGameEvent(ev);
  if (state.mode === 'online' && state.net.isHost) {
    state.net.pendingEvents.push(ev);
  }
}

function applyGameEvent(ev) {
  if (!Array.isArray(ev) || ev.length === 0) return;
  const kind = ev[0];
  if (kind === 'jump') {
    const pid = ev[1] || 0;
    const p = state.players[pid];
    audio.playJump(pid);
    if (p) spawnParticles(p.rx + PW * 0.5, p.ry + PH, '#ffffff', 6, 40, 120);
  } else if (kind === 'bonk') {
    audio.playHeadBonk();
    spawnParticles(ev[1], ev[2], '#fef08a', 6, 35, 110);
  } else if (kind === 'crateCatch') {
    audio.playHeadBonk();
    spawnParticles(ev[1], ev[2], '#fde047', 10, 45, 130);
  } else if (kind === 'crateDrop') {
    audio.playButton(true);
    spawnParticles(ev[1], ev[2], '#fed7aa', 8, 40, 120);
  } else if (kind === 'spring') {
    audio.playSpring();
    spawnParticles(ev[1], ev[2], '#facc15', 12, 80, 220);
    spawnPopup(ev[1], ev[2] - 24, 'BOING!', '#fef08a');
  } else if (kind === 'btn') {
    audio.playButton(!!ev[1]);
  } else if (kind === 'seqStep') {
    audio.playJoin();
    spawnParticles(ev[1], ev[2], '#38bdf8', 10, 60, 170);
    spawnPopup(ev[1], ev[2] - 24, `✓ SỐ ${ev[3]}!`, '#38bdf8');
  } else if (kind === 'seqFail') {
    audio.playButton(false);
    spawnPopup(ev[1], ev[2] - 24, 'SAI THỨ TỰ!', '#fb7185');
  } else if (kind === 'latch') {
    audio.playLatch();
    spawnParticles(ev[1], ev[2], '#4ade80', 18, 90, 250);
    spawnStarburst(ev[1], ev[2] - 34, ev[3] || 'MỞ KHÓA!', '#16a34a');
  } else if (kind === 'crumble') {
    audio.playCrumble();
    spawnParticles(ev[1], ev[2], '#cbd5e1', 10, 50, 160);
  } else if (kind === 'key') {
    audio.playKey();
    spawnParticles(ev[1], ev[2], '#fde047', 18, 90, 240);
    spawnPopup(ev[1], ev[2] - 20, '🔑 ĐÃ LẤY KHÓA!', '#fef08a');
  } else if (kind === 'unlock') {
    audio.playUnlock();
    spawnParticles(ev[1], ev[2], '#fde047', 24, 110, 280);
    spawnStarburst(ev[1], ev[2] - 44, 'MỞ CỬA!', '#d97706');
  } else if (kind === 'doorIn') {
    audio.playDoorIn();
    spawnParticles(ev[1], ev[2], '#38bdf8', 12, 70, 180);
  } else if (kind === 'emote') {
    const p = state.players[ev[1]];
    if (p) { p.emoteId = ev[2]; p.emoteTimer = 2.6; }
    audio.playEmote();
  } else if (kind === 'die') {
    state.shakeTimer = 0.34;
    state.shakeMag = 7;
    if (ev[1] === 'water') {
      audio.playSplash();
      spawnParticles(ev[2], ev[3], '#38bdf8', 22, 100, 280);
      spawnStarburst(ev[2], ev[3] - 40, 'TŨM!!', '#0284c7');
    } else {
      audio.playZap();
      spawnParticles(ev[2], ev[3], '#38e8ff', 22, 110, 300);
      spawnParticles(ev[2], ev[3], '#fef08a', 12, 90, 240);
      spawnStarburst(ev[2], ev[3] - 46, 'GIẬT LỘ XƯƠNG!', '#dc2626');
    }
  } else if (kind === 'clear') {
    const stars = ev[1] || 3;
    const isAll = state.levelIndex >= LEVELS_META.length - 1;
    if (isAll) audio.playAllClear();
    else audio.playStageClear();
    for (let i = 0; i < 3; i++) {
      spawnParticles(240 + i * 380, 190 + (i % 2) * 70, i === 1 ? '#fde047' : '#38bdf8', 24, 110, 320);
    }
    showClearOverlay(stars, isAll);
  }
}

function getSlotInput(slotIdx) {
  if (state.mode === 'online') {
    if (slotIdx === 0) return state.p1Input;
    const slot = state.net.slots[slotIdx];
    return slot && slot.inp ? slot.inp : { left: false, right: false, jumpHeld: false, jumpSeq: 0, down: false };
  }
  if (state.mode === 'local2p') {
    return slotIdx === 0 ? state.p1Input : state.p2Input;
  }
  if (slotIdx === state.activeSoloSlot) return state.p1Input;
  const lk = state.soloPushLock[slotIdx] || 0;
  return {
    left: lk === -1,
    right: lk === 1,
    jumpHeld: false,
    jumpSeq: state.players[slotIdx] ? state.players[slotIdx].lastJumpSeq : 0,
    down: false
  };
}

function isLinkActive(linkName) {
  if (!linkName || !state.level || state.level.isHub) return true;
  for (let i = 0; i < state.level.syncGroups.length; i++) {
    const sg = state.level.syncGroups[i];
    if (sg.link === linkName && state.syncUnlocked[sg.id]) return true;
  }
  for (let i = 0; i < state.level.seqGroups.length; i++) {
    const sq = state.level.seqGroups[i];
    if (sq.link === linkName && state.seqUnlocked[sq.id]) return true;
  }
  for (let i = 0; i < state.buttons.length; i++) {
    const b = state.buttons[i];
    if (b.link === linkName && b.mode !== 'sync' && b.mode !== 'seq' && (b.pressed || b.latched || b.timer > 0)) {
      return true;
    }
  }
  return false;
}

const _solidScratch = [];

function collectSolidRects(outArr) {
  outArr.length = 0;
  const solids = state.level.solids;
  for (let i = 0; i < solids.length; i++) outArr.push(solids[i]);

  for (let i = 0; i < state.conveyors.length; i++) outArr.push(state.conveyors[i]);

  for (let i = 0; i < state.bridges.length; i++) {
    if (state.bridges[i].active) outArr.push(state.bridges[i]);
  }

  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    if (g.openProgress < 0.72) {
      if (g.horizontal) outArr.push({ x: g.x, y: g.y, w: g.w * (1 - g.openProgress), h: g.h });
      else outArr.push({ x: g.x, y: g.y, w: g.w, h: g.h * (1 - g.openProgress) });
    }
  }

  for (let i = 0; i < state.crumbles.length; i++) {
    if (state.crumbles[i].state !== 'gone') outArr.push(state.crumbles[i]);
  }

  for (let i = 0; i < state.elevators.length; i++) outArr.push(state.elevators[i]);
  return outArr;
}

function getCarriedCrate(playerId) {
  for (let i = 0; i < state.crates.length; i++) {
    if (state.crates[i].carriedBy === playerId) return state.crates[i];
  }
  return null;
}

function resolveBoxX(ent, w, h, solids, skipCrateId) {
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (rectsOverlap(ent.x, ent.y, w, h, s.x, s.y, s.w, s.h)) {
      const overlapL = (ent.x + w) - s.x;
      const overlapR = (s.x + s.w) - ent.x;
      if (overlapL < overlapR) ent.x = s.x - w;
      else ent.x = s.x + s.w;
      if (ent.vx !== undefined) ent.vx = 0;
    }
  }
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    if (c.id === skipCrateId) continue;
    if (ent.id !== undefined && c.carriedBy === ent.id) continue;
    if (rectsOverlap(ent.x, ent.y, w, h, c.x, c.y, c.w, c.h)) {
      const overlapL = (ent.x + w) - c.x;
      const overlapR = (c.x + c.w) - ent.x;
      if (overlapL < overlapR) ent.x = c.x - w;
      else ent.x = c.x + c.w;
      if (ent.vx !== undefined) ent.vx = 0;
    }
  }
}

function resolveBoxY(ent, w, h, solids, skipCrateId) {
  let landed = false;
  let landedObj = null;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (rectsOverlap(ent.x, ent.y, w, h, s.x, s.y, s.w, s.h)) {
      const overlapTop = (ent.y + h) - s.y;
      const overlapBot = (s.y + s.h) - ent.y;
      if (ent.vy >= 0 && overlapTop <= overlapBot + 8) {
        ent.y = s.y - h;
        ent.vy = 0;
        landed = true;
        landedObj = s;
      } else if (ent.vy < 0 && overlapBot <= overlapTop + 8) {
        ent.y = s.y + s.h;
        ent.vy = 0;
      } else if (overlapTop < overlapBot) {
        ent.y = s.y - h;
        ent.vy = 0;
        landed = true;
        landedObj = s;
      } else {
        ent.y = s.y + s.h;
        ent.vy = 0;
      }
    }
  }
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    if (c.id === skipCrateId) continue;
    if (ent.id !== undefined && c.carriedBy === ent.id) continue;
    if (rectsOverlap(ent.x, ent.y, w, h, c.x, c.y, c.w, c.h)) {
      const overlapTop = (ent.y + h) - c.y;
      const overlapBot = (c.y + c.h) - ent.y;
      if (ent.vy >= 0 && overlapTop <= overlapBot + 8) {
        ent.y = c.y - h;
        ent.vy = 0;
        landed = true;
      } else if (ent.vy < 0) {
        ent.y = c.y + c.h;
        ent.vy = 0;
      }
    }
  }
  return { landed, landedObj };
}

function countCratePushers(crate, dir, inputDirs) {
  const active = [];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p.alive || p.inDoor) continue;
    if (inputDirs[i] !== dir) continue;
    if (p.y + PH <= crate.y + 4 || p.y >= crate.y + crate.h - 4) continue;
    active.push(p);
  }
  if (active.length === 0) return [];

  const matched = [];
  const used = new Set();
  for (let i = 0; i < active.length; i++) {
    const p = active[i];
    const dist = dir === 1
      ? Math.abs((p.x + PW) - crate.x)
      : Math.abs(p.x - (crate.x + crate.w));
    if (dist <= 6) {
      matched.push(p);
      used.add(p.id);
    }
  }

  let grew = true;
  while (grew) {
    grew = false;
    for (let i = 0; i < active.length; i++) {
      const cand = active[i];
      if (used.has(cand.id)) continue;
      for (let j = 0; j < matched.length; j++) {
        const m = matched[j];
        const dist = dir === 1
          ? Math.abs((cand.x + PW) - m.x)
          : Math.abs(cand.x - (m.x + PW));
        if (dist <= 7 && Math.abs(cand.y - m.y) < PH - 6) {
          matched.push(cand);
          used.add(cand.id);
          grew = true;
          break;
        }
      }
    }
  }
  return matched;
}

function triggerTeamReset(reason, x, y) {
  if (state.phase !== 'playing') return;
  state.phase = 'resetting';
  state.resetTimer = 0.92;
  state.resetReason = reason;
  state.deaths++;
  state.totalDeaths++;
  pushGameEvent(['die', reason, x, y]);
  updateHUD(true);
}

/* =========================================================================
   SHARED PLAYER MOVEMENT & STACKING CORE (USED BY BOTH HUB & LEVELS!)
   ========================================================================= */
function stepPlayersBasic(dt, solids, inputDirs) {
  const orderBottomUp = state.players.slice().sort((a, b) => b.y - a.y);
  const carriedDx = new Array(state.players.length).fill(0);

  // Horizontal motion + bottom-to-top head-stack carry + conveyor belt push
  for (let i = 0; i < orderBottomUp.length; i++) {
    const p = orderBottomUp[i];
    if (!p.alive || p.inDoor) continue;
    const prevX = p.x;
    p.x += (p.vx + p.conveyorVel) * dt + carriedDx[p.id];
    resolveBoxX(p, PW, PH, solids, null);

    const actualDx = p.x - prevX;
    if (actualDx !== 0) {
      for (let j = 0; j < state.players.length; j++) {
        const rider = state.players[j];
        if (rider.alive && !rider.inDoor && rider.standingOnPlayer === p.id) {
          carriedDx[rider.id] += actualDx;
        }
      }
    }
  }

  // Player-vs-Player Horizontal Solid Separation
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < state.players.length; i++) {
      const a = state.players[i];
      if (!a.alive || a.inDoor) continue;
      for (let j = i + 1; j < state.players.length; j++) {
        const b = state.players[j];
        if (!b.alive || b.inDoor) continue;
        const vOverlap = Math.min(a.y + PH, b.y + PH) - Math.max(a.y, b.y);
        if (vOverlap <= 9) continue;
        if (rectsOverlap(a.x, a.y, PW, PH, b.x, b.y, PW, PH)) {
          const aCenter = a.x + PW * 0.5;
          const bCenter = b.x + PW * 0.5;
          const pen = aCenter < bCenter ? (a.x + PW) - b.x : (b.x + PW) - a.x;
          const sign = aCenter < bCenter ? -1 : 1;
          let shareA = 0.5, shareB = 0.5;
          if (Math.abs(a.vx) > 20 && Math.abs(b.vx) < 15) { shareA = 0.35; shareB = 0.65; }
          else if (Math.abs(b.vx) > 20 && Math.abs(a.vx) < 15) { shareA = 0.65; shareB = 0.35; }
          a.x += sign * pen * shareA;
          b.x -= sign * pen * shareB;
          resolveBoxX(a, PW, PH, solids, null);
          resolveBoxX(b, PW, PH, solids, null);
        }
      }
    }
  }

  // Vertical motion + Head-Stacking + Ice / Conveyor / Elevator / Crumbly / Spring detection
  for (let i = 0; i < orderBottomUp.length; i++) {
    const p = orderBottomUp[i];
    if (!p.alive || p.inDoor) continue;

    const prevTop = p.y;
    const prevBottom = p.y + PH;
    p.onGround = false;
    p.onIce = false;
    p.conveyorVel = 0;
    p.standingOnPlayer = -1;
    p.ridingElevator = null;

    p.y += p.vy * dt;
    const res = resolveBoxY(p, PW, PH, solids, null);
    if (res.landed) {
      p.onGround = true;
      p.springLaunched = false;
      const obj = res.landedObj;
      if (obj) {
        if (obj.style === 'ice') p.onIce = true;
        // Conveyor surface?
        for (let k = 0; k < state.conveyors.length; k++) {
          const cv = state.conveyors[k];
          if (cv === obj) {
            p.conveyorVel = cv.speed * (cv.reversed ? -1 : 1);
            break;
          }
        }
        // Elevator surface?
        for (let k = 0; k < state.elevators.length; k++) {
          if (state.elevators[k] === obj) {
            p.ridingElevator = state.elevators[k].id;
            break;
          }
        }
        // Crumbly tile? (Hardcore fast crumble!)
        for (let k = 0; k < state.crumbles.length; k++) {
          const cm = state.crumbles[k];
          if (cm === obj && cm.state === 'solid') {
            cm.state = 'shaking';
            cm.timer = CRUMBLE_BREAK_SEC;
          }
        }
      }
    }

    // Head-stacking on teammates
    for (let j = 0; j < state.players.length; j++) {
      const q = state.players[j];
      if (q === p || !q.alive || q.inDoor) continue;
      const hOverlap = Math.min(p.x + PW, q.x + PW) - Math.max(p.x, q.x);
      if (hOverlap <= 4) continue;

      if (p.vy >= 0 && prevBottom <= q.y + 15 && p.y + PH >= q.y) {
        const wasAirborne = p.vy > 110;
        p.y = q.y - PH;
        p.vy = Math.max(0, q.vy);
        p.onGround = true;
        p.standingOnPlayer = q.id;
        if (wasAirborne) {
          q.squishTimer = 0.16;
          pushGameEvent(['bonk', q.x + PW * 0.5, q.y]);
        }
      } else if (p.vy < 0 && prevTop >= q.y + PH - 15 && p.y <= q.y + PH) {
        p.y = q.y + PH;
        p.vy = 0;
      }
    }

    // Bouncy Spring Pads
    for (let k = 0; k < state.springs.length; k++) {
      const sp = state.springs[k];
      if (!sp.active) continue;
      if (p.vy >= -40 && rectsOverlap(p.x, p.y + PH - 10, PW, 12, sp.x - 2, sp.y - 4, sp.w + 4, sp.h + 6)) {
        p.y = sp.y - PH;
        p.vy = SPRING_VEL;
        p.onGround = false;
        p.springLaunched = true;
        p.standingOnPlayer = -1;
        p.ridingElevator = null;
        sp.bounceTimer = 0.28;
        pushGameEvent(['spring', sp.x + sp.w * 0.5, sp.y]);
      }
    }
  }
}

/* =========================================================================
   PICO PARK INTERACTIVE HUB STEP (WALK TOGETHER INTO ANY OF 6 DOORS!)
   ========================================================================= */
function stepHubPhysics(dt) {
  state.elapsed += dt;
  if (state.portalCooldown > 0) state.portalCooldown = Math.max(0, state.portalCooldown - dt);

  const solids = state.level.solids;
  const inputDirs = [];

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const inp = getSlotInput(i);
    if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
    if (p.chatBubbleTimer > 0) p.chatBubbleTimer = Math.max(0, p.chatBubbleTimer - dt);
    if (p.squishTimer > 0) p.squishTimer = Math.max(0, p.squishTimer - dt);

    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    inputDirs.push(dir);
    if (dir !== 0) p.facing = dir;

    const targetVx = dir * MOVE_SPEED;
    const accel = p.onGround ? 2800 : 1950;
    if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
    else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);

    if (p.onGround) p.coyote = COYOTE_TIME;
    else p.coyote = Math.max(0, p.coyote - dt);

    if (inp.jumpSeq > p.lastJumpSeq) {
      p.lastJumpSeq = inp.jumpSeq;
      p.jumpBuffer = JUMP_BUFFER;
    } else if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.vy = JUMP_VEL;
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.standingOnPlayer = -1;
      pushGameEvent(['jump', p.id]);
    }

    if (p.vy >= 0) p.springLaunched = false;
    const gravMult = (!inp.jumpHeld && !p.springLaunched && p.vy < -170) ? 2.05 : 1.0;
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * gravMult * dt);
  }

  stepPlayersBasic(dt, solids, inputDirs);

  // Sync visual coords & check which Hub Door each player stands at!
  for (let i = 0; i < state.hubDoors.length; i++) {
    state.hubDoors[i].readyCount = 0;
  }

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    p.rx = p.x; p.ry = p.y; p.tx = p.x; p.ty = p.y;
    if (p.onGround && Math.abs(p.vx) > 25) p.walkPhase += dt * (Math.abs(p.vx) / 24);
    else if (!p.onGround) p.walkPhase += dt * 3;
    else p.walkPhase *= 0.85;

    p.atHubDoor = -1;
    const cx = p.x + PW * 0.5;
    for (let d = 0; d < state.hubDoors.length; d++) {
      const door = state.hubDoors[d];
      if (cx >= door.x - 8 && cx <= door.x + door.w + 8 && p.y + PH >= door.y - door.h - 10) {
        p.atHubDoor = d;
        door.readyCount++;
        break;
      }
    }
  }

  // Door readiness: wait for player to press Enter (no auto-timer!)
  for (let d = 0; d < state.hubDoors.length; d++) {
    const door = state.hubDoors[d];
    door.charge = door.readyCount >= state.players.length ? 1 : 0;
  }

  // Side World-Switch Portals (walk into Left/Right portal arch to switch Khu 1 <-> 2 <-> 3!)
  if (state.portalCooldown <= 0) {
    const prevP = state.level.prevPortal;
    const nextP = state.level.nextPortal;
    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      if (prevP && rectsOverlap(p.x, p.y, PW, PH, prevP.x, prevP.y, prevP.w, prevP.h)) {
        audio.playUI();
        loadHub(prevP.targetWorld);
        if (state.mode === 'online' && state.net.isHost) broadcastHubLoad(prevP.targetWorld);
        return;
      }
      if (nextP && rectsOverlap(p.x, p.y, PW, PH, nextP.x, nextP.y, nextP.w, nextP.h)) {
        audio.playUI();
        loadHub(nextP.targetWorld);
        if (state.mode === 'online' && state.net.isHost) broadcastHubLoad(nextP.targetWorld);
        return;
      }
    }
  }
}

/* =========================================================================
   LEVEL GAMEPLAY PHYSICS STEP (ALL 18 LEVELS!)
   ========================================================================= */
function stepPhysics(dt) {
  if (state.phase === 'hub' && state.level && state.level.isHub) {
    stepHubPhysics(dt);
    return;
  }

  state.elapsed += dt;

  if (state.phase === 'resetting') {
    state.resetTimer -= dt;
    if (state.resetTimer <= 0) {
      loadLevel(state.levelIndex, false);
      if (state.mode === 'online' && state.net.isHost) {
        broadcastLevelLoad(state.levelIndex);
      }
    }
    return;
  }

  if (state.phase !== 'playing' || !state.level || state.level.isHub) return;

  state.levelTime += dt;
  state.totalTime += dt;

  // 1. Update Conveyors, Bridges, Gates, Springs, Crumbly Tiles
  for (let i = 0; i < state.conveyors.length; i++) {
    const cv = state.conveyors[i];
    cv.reversed = cv.reverseLink ? isLinkActive(cv.reverseLink) : false;
    const effSpeed = cv.speed * (cv.reversed ? -1 : 1);
    cv.scroll = (cv.scroll + effSpeed * dt) % 28;
  }
  for (let i = 0; i < state.bridges.length; i++) {
    const br = state.bridges[i];
    const raw = isLinkActive(br.link);
    br.active = br.invert ? !raw : raw;
    const tgt = br.active ? 1 : 0;
    br.anim += (tgt - br.anim) * Math.min(1, dt * 16);
  }
  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    const raw = isLinkActive(g.link);
    g.open = g.invert ? !raw : raw;
    const tgt = g.open ? 1 : 0;
    if (g.openProgress < tgt) g.openProgress = Math.min(1, g.openProgress + dt * 4.5);
    else if (g.openProgress > tgt) g.openProgress = Math.max(0, g.openProgress - dt * 4.5);
  }
  for (let i = 0; i < state.springs.length; i++) {
    const sp = state.springs[i];
    sp.active = !sp.link || isLinkActive(sp.link);
    if (sp.bounceTimer > 0) sp.bounceTimer = Math.max(0, sp.bounceTimer - dt);
  }
  for (let i = 0; i < state.crumbles.length; i++) {
    const cm = state.crumbles[i];
    if (cm.state === 'shaking') {
      cm.timer -= dt;
      if (cm.timer <= 0) {
        cm.state = 'gone';
        cm.timer = CRUMBLE_RESPAWN_SEC;
        pushGameEvent(['crumble', cm.x + cm.w * 0.5, cm.y + 10]);
      }
    } else if (cm.state === 'gone') {
      cm.timer -= dt;
      if (cm.timer <= 0) {
        cm.state = 'solid';
        cm.timer = 0;
      }
    }
  }

  // 2. Update Weight-Counting Elevators & Horizontal Shuttles + Carry Riders (including stacked players & crates!)
  for (let i = 0; i < state.elevators.length; i++) {
    const el = state.elevators[i];
    const cratesOnEl = [];
    const playersOnEl = new Set();

    // 2a. Crates resting directly on elevator
    for (let j = 0; j < state.crates.length; j++) {
      const cr = state.crates[j];
      if (cr.x + cr.w > el.x + 2 && cr.x < el.x + el.w - 2 && Math.abs((cr.y + cr.h) - el.y) <= 6) {
        cratesOnEl.push(cr);
      }
    }

    // 2b. Players directly on elevator OR standing on top of a crate on this elevator!
    for (let j = 0; j < state.players.length; j++) {
      const p = state.players[j];
      if (!p.alive || p.inDoor) continue;
      if (
        p.ridingElevator === el.id ||
        (p.x + PW > el.x + 2 && p.x < el.x + el.w - 2 && Math.abs((p.y + PH) - el.y) <= 6)
      ) {
        playersOnEl.add(p.id);
        p.ridingElevator = el.id;
        continue;
      }
      for (let k = 0; k < cratesOnEl.length; k++) {
        const cr = cratesOnEl[k];
        if (p.x + PW > cr.x + 2 && p.x < cr.x + cr.w - 2 && Math.abs((p.y + PH) - cr.y) <= 6) {
          playersOnEl.add(p.id);
          p.ridingElevator = el.id;
          break;
        }
      }
    }

    // 2c. Propagate upward to teammates head-stacked on players riding this elevator!
    for (let pass = 0; pass < 3; pass++) {
      for (let j = 0; j < state.players.length; j++) {
        const p = state.players[j];
        if (!p.alive || p.inDoor || playersOnEl.has(p.id)) continue;
        if (p.standingOnPlayer >= 0 && playersOnEl.has(p.standingOnPlayer)) {
          playersOnEl.add(p.id);
          p.ridingElevator = el.id;
        }
      }
    }

    // 2d. Also count wooden crates being carried on the head of any player riding this elevator!
    for (let j = 0; j < state.crates.length; j++) {
      const cr = state.crates[j];
      if (cr.carriedBy >= 0 && playersOnEl.has(cr.carriedBy) && !cratesOnEl.includes(cr)) {
        cratesOnEl.push(cr);
      }
    }

    const weight = playersOnEl.size + cratesOnEl.length;
    el.weight = weight;

    const gateClear = !el.gateLink || isLinkActive(el.gateLink);
    const shouldGo = weight >= el.required && gateClear;
    const prevX = el.x;
    const prevY = el.y;

    if (el.auto) {
      if (gateClear) {
        el.autoPhase += dt;
        if (el.axis === 'x') {
          const dist = Math.abs(el.endX - el.startX) || 1;
          const u = 0.5 - 0.5 * Math.cos((el.autoPhase * el.speed * Math.PI) / dist);
          el.x = el.startX + (el.endX - el.startX) * u;
        } else {
          const dist = Math.abs(el.bottomY - el.topY) || 1;
          const u = 0.5 - 0.5 * Math.cos((el.autoPhase * el.speed * Math.PI) / dist);
          el.y = el.bottomY + (el.topY - el.bottomY) * u;
        }
      }
    } else if (el.axis === 'x') {
      if (shouldGo) {
        if (el.x < el.endX) el.x = Math.min(el.endX, el.x + el.speed * dt);
        else if (el.x > el.endX) el.x = Math.max(el.endX, el.x - el.speed * dt);
        if (Math.abs(el.x - el.endX) < 0.5) el.dockTimer = ELEVATOR_DOCK_SEC;
      } else if (el.dockTimer > 0) {
        el.dockTimer = Math.max(0, el.dockTimer - dt);
      } else {
        const retSpd = el.speed * 0.95;
        if (el.x < el.startX) el.x = Math.min(el.startX, el.x + retSpd * dt);
        else if (el.x > el.startX) el.x = Math.max(el.startX, el.x - retSpd * dt);
      }
    } else {
      if (shouldGo) {
        el.y = Math.max(el.topY, el.y - el.speed * dt);
        if (Math.abs(el.y - el.topY) < 0.5) el.dockTimer = ELEVATOR_DOCK_SEC;
      } else if (el.dockTimer > 0) {
        el.dockTimer = Math.max(0, el.dockTimer - dt);
      } else {
        el.y = Math.min(el.bottomY, el.y + el.speed * 1.05 * dt);
      }
    }

    el.dx = el.x - prevX;
    el.dy = el.y - prevY;
    el.rx = el.x; el.ry = el.y;
    el.tx = el.x; el.ty = el.y;

    if (el.dx !== 0 || el.dy !== 0) {
      for (let j = 0; j < state.players.length; j++) {
        const p = state.players[j];
        if (p.alive && !p.inDoor && playersOnEl.has(p.id)) {
          p.x += el.dx;
          p.y += el.dy;
        }
      }
      for (let j = 0; j < cratesOnEl.length; j++) {
        cratesOnEl[j].x += el.dx;
        cratesOnEl[j].y += el.dy;
      }
    }
  }

  const solids = collectSolidRects(_solidScratch);

  // 3. Player Inputs, Ice Physics & Gravity
  const inputDirs = [];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const inp = getSlotInput(i);
    if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
    if (p.chatBubbleTimer > 0) p.chatBubbleTimer = Math.max(0, p.chatBubbleTimer - dt);
    if (p.squishTimer > 0) p.squishTimer = Math.max(0, p.squishTimer - dt);
    if (p.doorCooldown > 0) p.doorCooldown = Math.max(0, p.doorCooldown - dt);

    if (p.inDoor) {
      inputDirs.push(0);
      if (inp.down && p.doorCooldown <= 0) {
        p.inDoor = false;
        p.doorCooldown = 0.55;
        p.x = state.door.x + (state.door.w - PW) * 0.5;
        p.y = state.door.y - PH;
        p.vx = 0; p.vy = 0;
      }
      continue;
    }

    if (!p.alive) { inputDirs.push(0); continue; }

    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    inputDirs.push(dir);
    if (dir !== 0) p.facing = dir;

    // Check if carrying a wooden crate on head (slightly weighted speed/jump + press Down/S to drop!)
    const headCrate = getCarriedCrate(p.id);
    if (headCrate && inp.down) {
      headCrate.carriedBy = -1;
      headCrate.dropCooldown = 0.38;
      headCrate.dropperId = p.id;
      const dropX = p.facing > 0 ? p.x + PW + 2 : p.x - headCrate.w - 2;
      headCrate.x = dropX;
      headCrate.y = p.y - 4;
      resolveBoxX(headCrate, headCrate.w, headCrate.h, solids, headCrate.id);
      headCrate.vx = p.facing * 125;
      headCrate.vy = -135;
      pushGameEvent(['crateDrop', headCrate.x + headCrate.w * 0.5, headCrate.y + headCrate.h * 0.5]);
    }

    const speedMult = headCrate ? 0.9 : 1.0;
    const targetVx = dir * MOVE_SPEED * speedMult;
    let accel;
    if (p.onGround && p.onIce) {
      accel = dir !== 0 ? ICE_ACCEL : ICE_DECEL;
    } else {
      accel = p.onGround ? 2800 : 1950;
    }
    if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
    else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);

    if (p.onGround) p.coyote = COYOTE_TIME;
    else p.coyote = Math.max(0, p.coyote - dt);

    if (inp.jumpSeq > p.lastJumpSeq) {
      p.lastJumpSeq = inp.jumpSeq;
      p.jumpBuffer = JUMP_BUFFER;
    } else if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.vy = headCrate ? JUMP_VEL * 0.95 : JUMP_VEL;
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.standingOnPlayer = -1;
      p.ridingElevator = null;
      pushGameEvent(['jump', p.id]);
    }

    if (p.vy >= 0) p.springLaunched = false;
    const gravMult = (!inp.jumpHeld && !p.springLaunched && p.vy < -170) ? 2.05 : 1.0;
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * gravMult * dt);
    p.pushing = 0;
  }

  // 4. Co-op Heavy Crate Pushing + Ice Slide + Conveyor Transport + Gravity + Head-Catch!
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    if (c.dropCooldown > 0) c.dropCooldown = Math.max(0, c.dropCooldown - dt);

    // Crates currently carried on a player's head are updated smoothly right after player motion below!
    if (c.carriedBy >= 0) {
      c.pushingCount = 0;
      c.strainTimer = 0;
      continue;
    }

    const rightPushers = countCratePushers(c, 1, inputDirs);
    const leftPushers = countCratePushers(c, -1, inputDirs);

    let pushDir = 0;
    let pushers = [];
    if (rightPushers.length > leftPushers.length) { pushDir = 1; pushers = rightPushers; }
    else if (leftPushers.length > rightPushers.length) { pushDir = -1; pushers = leftPushers; }

    c.pushingCount = pushers.length;
    const prevCx = c.x;
    const prevBottom = c.y + c.h;

    // Check if crate rests on a conveyor belt
    let crateConvVel = 0;
    for (let k = 0; k < state.conveyors.length; k++) {
      const cv = state.conveyors[k];
      if (c.x + c.w > cv.x + 2 && c.x < cv.x + cv.w - 2 && Math.abs((c.y + c.h) - cv.y) <= 4) {
        crateConvVel = cv.speed * (cv.reversed ? -1 : 1);
        break;
      }
    }

    if (pushDir !== 0 && pushers.length > 0) {
      for (let j = 0; j < pushers.length; j++) pushers[j].pushing = pushDir;
      if (pushers.length >= c.required) {
        c.vx = pushDir * (c.onIce ? PUSH_SPEED * 1.45 : PUSH_SPEED);
        c.strainTimer = 0;
      } else {
        c.vx = c.onIce ? c.vx * Math.max(0, 1 - dt * 2.4) : 0;
        c.strainTimer += dt;
      }
    } else {
      const decay = c.onIce ? 2.2 : (c.onGround ? 14 : 2.5);
      c.vx = c.vx * Math.max(0, 1 - dt * decay);
      if (Math.abs(c.vx) < 6) c.vx = 0;
      c.strainTimer = Math.max(0, c.strainTimer - dt * 3);
    }

    const totalCrateVx = c.vx + crateConvVel;
    if (Math.abs(totalCrateVx) > 0.5) {
      c.x += totalCrateVx * dt;
      resolveBoxX(c, c.w, c.h, solids, c.id);
    }

    const moved = c.x - prevCx;
    if (Math.abs(moved) > 0.05) {
      if (pushDir !== 0 && pushers.length >= c.required) {
        audio.playPush();
        for (let j = 0; j < pushers.length; j++) {
          pushers[j].vx = pushDir * (Math.abs(c.vx) + 16);
        }
      }
      for (let j = 0; j < state.players.length; j++) {
        const p = state.players[j];
        if (p.alive && !p.inDoor &&
            p.x + PW > prevCx + 2 && p.x < prevCx + c.w - 2 &&
            Math.abs((p.y + PH) - c.y) <= 4) {
          p.x += moved;
        }
      }
    }

    c.vy = Math.min(MAX_FALL, c.vy + GRAVITY * dt);
    c.y += c.vy * dt;
    const res = resolveBoxY(c, c.w, c.h, solids, c.id);
    c.onGround = res.landed;
    c.onIce = !!(res.landedObj && res.landedObj.style === 'ice');

    // HEAD-CATCH! Wooden crates falling onto a teammate's head land right on their head!
    if (c.kind === 'wood' && !c.onGround && c.vy >= 0) {
      for (let j = 0; j < state.players.length; j++) {
        const p = state.players[j];
        if (!p.alive || p.inDoor) continue;
        if (c.dropCooldown > 0 && c.dropperId === p.id) continue;
        if (getCarriedCrate(p.id)) continue;
        const hOv = Math.min(c.x + c.w, p.x + PW) - Math.max(c.x, p.x);
        if (hOv > 6 && prevBottom <= p.y + 18 && c.y + c.h >= p.y) {
          c.y = p.y - c.h;
          c.vy = 0;
          c.vx = 0;
          c.onGround = true;
          c.carriedBy = p.id;
          p.squishTimer = 0.22;
          pushGameEvent(['crateCatch', p.x + PW * 0.5, p.y]);
          break;
        }
      }
    }

    c.rx = c.x; c.ry = c.y; c.tx = c.x; c.ty = c.y;
  }

  // 5 & 6. Players Horizontal, Separation, Vertical, Stacking & Springs
  stepPlayersBasic(dt, solids, inputDirs);

  // 6b. Update Head-Carried Wooden Crates to ride smoothly on their carrier's head!
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    if (c.carriedBy < 0) continue;
    const carrier = state.players[c.carriedBy];
    if (!carrier || !carrier.alive || carrier.inDoor) {
      c.carriedBy = -1;
      continue;
    }

    const prevX = c.x;
    const goalX = carrier.x + (PW - c.w) * 0.5;
    c.x += (goalX - c.x) * Math.min(1, dt * 18);
    resolveBoxX(c, c.w, c.h, solids, c.id);

    // Check if a wall pushed the crate completely off the carrier's head
    const hOv = Math.min(c.x + c.w, carrier.x + PW) - Math.max(c.x, carrier.x);
    if (hOv <= 4) {
      c.carriedBy = -1;
      continue;
    }

    c.y = carrier.y - c.h;
    c.vy = -1;
    resolveBoxY(c, c.w, c.h, solids, c.id);
    c.vy = 0;
    // If ceiling pushed the carried crate downward, stop carrier from clipping upward into crate
    if (c.y + c.h > carrier.y + 1) {
      carrier.y = c.y + c.h;
      carrier.vy = Math.max(0, carrier.vy);
    }

    // Carry any teammate standing ON TOP of the head-carried crate (Sandwich Tower!)
    const dx = c.x - prevX;
    if (Math.abs(dx) > 0.01) {
      for (let j = 0; j < state.players.length; j++) {
        const rider = state.players[j];
        if (rider === carrier || !rider.alive || rider.inDoor) continue;
        if (rider.x + PW > prevX + 2 && rider.x < prevX + c.w - 2 && Math.abs((rider.y + PH) - c.y) <= 6) {
          rider.x += dx;
          resolveBoxX(rider, PW, PH, solids, c.id);
        }
      }
    }

    c.onGround = carrier.onGround;
    c.rx = c.x; c.ry = c.y; c.tx = c.x; c.ty = c.y;
  }

  // 7. Elastic Rope Constraint (Levels 4, 12, 17!)
  if (state.level.ropeEnabled) {
    const maxLen = state.level.ropeLen;
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < state.players.length - 1; i++) {
        const a = state.players[i];
        const b = state.players[i + 1];
        if (!a.alive || !b.alive || a.inDoor || b.inDoor) continue;

        const ax = a.x + PW * 0.5, ay = a.y + PH * 0.52;
        const bx = b.x + PW * 0.5, by = b.y + PH * 0.52;
        const dx = bx - ax, dy = by - ay;
        const dist = Math.hypot(dx, dy);

        if (dist > maxLen && dist > 0.001) {
          const excess = dist - maxLen;
          const nx = dx / dist, ny = dy / dist;

          let wA = 0.5, wB = 0.5;
          if (a.onGround && !b.onGround) { wA = 0.04; wB = 0.96; }
          else if (!a.onGround && b.onGround) { wA = 0.96; wB = 0.04; }

          a.x += nx * excess * wA;
          resolveBoxX(a, PW, PH, solids, null);
          if (!(a.onGround && ny > 0)) {
            a.y += ny * excess * wA;
            resolveBoxY(a, PW, PH, solids, null);
          }

          b.x -= nx * excess * wB;
          resolveBoxX(b, PW, PH, solids, null);
          if (!(b.onGround && ny < 0)) {
            b.y -= ny * excess * wB;
            resolveBoxY(b, PW, PH, solids, null);
          }

          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          const sepVel = rvx * nx + rvy * ny;
          if (sepVel > 0) {
            a.vx += nx * sepVel * wA * 0.9;
            if (!(a.onGround && ny > 0)) a.vy += ny * sepVel * wA * 0.9;
            b.vx -= nx * sepVel * wB * 0.9;
            if (!(b.onGround && ny < 0)) b.vy -= ny * sepVel * wB * 0.9;
          }
        }
      }
    }
  }

  // 8. Update Floor Buttons, Simultaneous Sync Groups & Ordered Sequence Groups!
  for (let i = 0; i < state.buttons.length; i++) {
    const b = state.buttons[i];
    const wasPressed = b.pressed;
    let nowPressed = false;
    const bx = b.x - 2, by = b.y - 6, bw = b.w + 4, bh = b.h + 10;

    for (let j = 0; j < state.players.length; j++) {
      const p = state.players[j];
      if (p.alive && !p.inDoor && rectsOverlap(p.x, p.y, PW, PH, bx, by, bw, bh)) {
        nowPressed = true;
        break;
      }
    }
    if (!nowPressed) {
      for (let j = 0; j < state.crates.length; j++) {
        const cr = state.crates[j];
        if (rectsOverlap(cr.x, cr.y, cr.w, cr.h, bx, by, bw, bh)) {
          nowPressed = true;
          break;
        }
      }
    }

    b.pressed = nowPressed;
    if (b.mode === 'timed' && b.timer > 0) {
      b.timer = Math.max(0, b.timer - dt);
    }

    if (b.mode === 'timed' && nowPressed) {
      const wasOff = b.timer <= 0.05;
      b.timer = b.duration;
      if (wasOff || !wasPressed) pushGameEvent(['btn', 1]);
    } else if (b.mode === 'toggle' && nowPressed && !b.latched) {
      b.latched = true;
      pushGameEvent(['latch', b.x + b.w * 0.5, b.y, 'ĐÃ BẬT!']);
    } else if (b.mode === 'seq' && nowPressed && !wasPressed && b.seqGroup) {
      const gid = b.seqGroup;
      if (!state.seqUnlocked[gid]) {
        const curProg = state.seqProgress[gid] || 0;
        const sqDef = state.level.seqGroups.find((g) => g.id === gid);
        if (b.seqOrder === curProg + 1) {
          state.seqProgress[gid] = curProg + 1;
          b.latched = true;
          if (sqDef && state.seqProgress[gid] >= sqDef.total) {
            state.seqUnlocked[gid] = true;
            pushGameEvent(['latch', b.x + b.w * 0.5, b.y, 'MỞ MẬT MÃ!']);
          } else {
            pushGameEvent(['seqStep', b.x + b.w * 0.5, b.y, b.seqOrder]);
          }
        } else if (b.seqOrder > curProg + 1) {
          // Wrong order -> reset sequence!
          state.seqProgress[gid] = 0;
          for (let k = 0; k < state.buttons.length; k++) {
            if (state.buttons[k].seqGroup === gid) state.buttons[k].latched = false;
          }
          pushGameEvent(['seqFail', b.x + b.w * 0.5, b.y]);
        }
      }
    } else if (nowPressed !== wasPressed && b.mode !== 'seq') {
      pushGameEvent(['btn', nowPressed ? 1 : 0]);
    }
  }

  // Simultaneous Sync Groups
  for (let i = 0; i < state.level.syncGroups.length; i++) {
    const sg = state.level.syncGroups[i];
    if (state.syncUnlocked[sg.id]) continue;
    let count = 0;
    for (let j = 0; j < state.buttons.length; j++) {
      const b = state.buttons[j];
      if (b.syncGroup === sg.id && b.pressed) count++;
    }
    if (count >= sg.required) {
      state.syncUnlocked[sg.id] = true;
      for (let j = 0; j < state.buttons.length; j++) {
        if (state.buttons[j].syncGroup === sg.id) state.buttons[j].latched = true;
      }
      pushGameEvent(['latch', 640, 260, 'ĐỒNG THANH MỞ KHÓA!']);
    }
  }

  // 9. Update Moving Hazards / Pulsing Zappers & Check Collisions
  for (let i = 0; i < state.movers.length; i++) {
    const m = state.movers[i];
    m.t += dt;
    if (m.kind === 'pulseZap') {
      const cyc = m.t % m.period;
      m.active = cyc < m.onDur;
      const timeUntilOn = m.period - cyc;
      m.telegraph = (!m.active && timeUntilOn < ZAP_TELEGRAPH_SEC) ? (1 - timeUntilOn / ZAP_TELEGRAPH_SEC) : 0;
    } else if (m.kind === 'patrolZap' || m.kind === 'chickenDrone') {
      const dist = Math.hypot(m.x2 - m.x1, m.y2 - m.y1) || 1;
      const pingPong = 0.5 - 0.5 * Math.cos((m.t * m.speed * Math.PI) / dist);
      m.x = m.x1 + (m.x2 - m.x1) * pingPong;
      m.y = m.y1 + (m.y2 - m.y1) * pingPong;
      m.active = true;
    }
    m.rx = m.x; m.ry = m.y; m.tx = m.x; m.ty = m.y;
  }

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p.alive || p.inDoor) continue;
    const px = p.x + 4, py = p.y + 4, pw = PW - 8, ph = PH - 6;

    if (p.y > WORLD_H + 30) {
      p.alive = false;
      p.deathKind = 'electric';
      triggerTeamReset('electric', p.x + PW * 0.5, WORLD_H - 40);
      return;
    }
    for (let j = 0; j < state.level.hazards.length; j++) {
      const hz = state.level.hazards[j];
      if (rectsOverlap(px, py, pw, ph, hz.x + 4, hz.y + 6, hz.w - 8, hz.h - 6)) {
        p.alive = false;
        p.deathKind = hz.kind;
        triggerTeamReset(hz.kind, p.x + PW * 0.5, p.y + PH * 0.5);
        return;
      }
    }
    for (let j = 0; j < state.movers.length; j++) {
      const m = state.movers[j];
      if (!m.active) continue;
      if (rectsOverlap(px, py, pw, ph, m.x + 4, m.y + 4, m.w - 8, m.h - 8)) {
        p.alive = false;
        p.deathKind = 'electric';
        triggerTeamReset('electric', p.x + PW * 0.5, p.y + PH * 0.5);
        return;
      }
    }
  }

  // Prevent softlocks if a required Crate drops into water/electric hazard or void!
  for (let i = 0; i < state.crates.length; i++) {
    const cr = state.crates[i];
    if (cr.carriedBy >= 0) continue;
    if (cr.y > WORLD_H + 10) {
      triggerTeamReset('water', cr.x + cr.w * 0.5, WORLD_H - 40);
      return;
    }
    for (let j = 0; j < state.level.hazards.length; j++) {
      const hz = state.level.hazards[j];
      if (rectsOverlap(cr.x + 4, cr.y + 6, cr.w - 8, cr.h - 6, hz.x + 4, hz.y + 10, hz.w - 8, hz.h - 10)) {
        triggerTeamReset(hz.kind, cr.x + cr.w * 0.5, cr.y + cr.h * 0.5);
        return;
      }
    }
  }

  // 10. Golden Key Pickup, Trailing & Exit Door Unlock / Entry!
  const k = state.key;
  const dr = state.door;
  if (!k.used) {
    if (k.holderId === -1) {
      for (let i = 0; i < state.players.length; i++) {
        const p = state.players[i];
        if (!p.alive || p.inDoor) continue;
        if (rectsOverlap(p.x, p.y, PW, PH, k.x - 16, k.y - 16, 32, 32)) {
          k.holderId = p.id;
          pushGameEvent(['key', k.x, k.y]);
          updateHUD(true);
          break;
        }
      }
    } else {
      const holder = state.players[k.holderId];
      if (holder && holder.alive) {
        const goalX = holder.x + PW * 0.5 - holder.facing * 26;
        const goalY = holder.y + 10;
        k.x += (goalX - k.x) * Math.min(1, dt * 10);
        k.y += (goalY - k.y) * Math.min(1, dt * 10);
      }
    }
    k.rx = k.x; k.ry = k.y; k.tx = k.x; k.ty = k.y;
  }

  if (dr.locked && k.holderId >= 0) {
    const holder = state.players[k.holderId];
    if (holder && holder.alive && rectsOverlap(holder.x, holder.y, PW, PH, dr.x - 4, dr.y - dr.h, dr.w + 8, dr.h)) {
      dr.locked = false;
      dr.unlockAnim = 1.0;
      k.used = true;
      pushGameEvent(['unlock', dr.x + dr.w * 0.5, dr.y - dr.h * 0.5]);
      updateHUD(true);
    }
  }

  if (dr.unlockAnim > 0) dr.unlockAnim = Math.max(0, dr.unlockAnim - dt * 2.5);

  if (!dr.locked) {
    let entered = 0;
    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      if (p.inDoor) { entered++; continue; }
      if (p.alive && p.onGround && p.doorCooldown <= 0) {
        if (rectsOverlap(p.x + 4, p.y, PW - 8, PH, dr.x + 4, dr.y - dr.h, dr.w - 8, dr.h)) {
          p.inDoor = true;
          p.doorCooldown = 0.35;
          p.vx = 0; p.vy = 0;
          entered++;
          pushGameEvent(['doorIn', dr.x + dr.w * 0.5, dr.y - dr.h * 0.5]);
          updateHUD(true);
        }
      }
    }
    dr.inCount = entered;

    if (entered >= state.players.length) {
      const par = state.level.meta.parTime;
      let stars = 3;
      // Hardcore 3-star standard: 0 deaths AND within parTime!
      if (state.deaths >= 2 || state.levelTime > par * 1.45) stars = 1;
      else if (state.deaths >= 1 || state.levelTime > par) stars = 2;

      saveLevelRecord(state.levelIndex, Math.round(state.levelTime), stars);
      state.phase = state.levelIndex >= LEVELS_META.length - 1 ? 'allclear' : 'clear';
      pushGameEvent(['clear', stars]);
      if (state.mode === 'online' && state.net.isHost) {
        sendHostSnapshot(true);
      }
      return;
    }
  }

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    p.rx = p.x; p.ry = p.y; p.tx = p.x; p.ty = p.y;
    if (p.onGround && Math.abs(p.vx) > 25) p.walkPhase += dt * (Math.abs(p.vx) / 24);
    else if (!p.onGround) p.walkPhase += dt * 3;
    else p.walkPhase *= 0.85;
  }
}

function updateLocalEffects(dt) {
  if (state.toastTimer > 0) {
    state.toastTimer = Math.max(0, state.toastTimer - dt);
    if (state.toastTimer === 0 && dom.hintToast) dom.hintToast.classList.remove('show');
  }
  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 520 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.starbursts.length - 1; i >= 0; i--) {
    const sb = state.starbursts[i];
    sb.life -= dt; sb.y -= 18 * dt;
    if (sb.life <= 0) state.starbursts.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life -= dt; pop.y -= 36 * dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }
}
