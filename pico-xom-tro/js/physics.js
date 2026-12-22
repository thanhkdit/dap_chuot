'use strict';

/* =========================================================================
   PICO XÓM TRỌ — AUTHORITATIVE 60HZ CO-OP PHYSICS ENGINE
   Handles:
   - Solid player-on-player collision & smooth 2P/3P head-stacking with carry
   - Chain heavy-crate pushing (1, 2, or 3 players pushing together!)
   - Weight-counting elevators, retractable bridges, gates, sync-lock buttons
   - Bouncy spring pads, respawning crumbly tiles, patrolling hazards
   - Iconic Pico Park Elastic Rope Tether (Level 4)
   - Key trailing & locked exit door (auto-enter + press Down to step back out)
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

function loadLevel(levelIndex, resetStats) {
  const N = state.targetPlayers === 3 ? 3 : 2;
  const lv = buildLevelData(levelIndex, N);

  state.levelIndex = levelIndex;
  state.level = lv;
  state.phase = 'playing';
  state.resetTimer = 0;
  state.resetReason = '';
  state.physAccum = 0;
  state.levelTime = 0;
  if (resetStats) {
    state.deaths = 0;
  }
  state.soloPushLock = [0, 0, 0];
  state.activeSoloSlot = 0;
  state.particles = [];
  state.starbursts = [];
  state.popups = [];
  state.shakeTimer = 0;
  state.net.pendingEvents = [];

  // Build runtime players
  state.players = [];
  for (let i = 0; i < N; i++) {
    const sp = lv.spawns[i] || { x: 80 + i * 56, y: 460 };
    const meta = getSlotMeta(i);
    state.players.push({
      id: i,
      name: meta.name,
      skinIdx: meta.skinIdx,
      x: sp.x,
      y: sp.y,
      rx: sp.x,        // Rendered interpolated X (for Guests)
      ry: sp.y,        // Rendered interpolated Y (for Guests)
      tx: sp.x,        // Target network X
      ty: sp.y,        // Target network Y
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyote: 0,
      jumpBuffer: 0,
      standingOnPlayer: -1,
      ridingElevator: null,
      inDoor: false,
      doorCooldown: 0,
      alive: true,
      deathKind: '',   // 'electric' | 'water'
      pushing: 0,      // -1 left, +1 right, 0 none
      walkPhase: 0,
      squishTimer: 0,
      emoteId: -1,
      emoteTimer: 0,
      lastJumpSeq: 0
    });
  }

  // Runtime crates
  state.crates = lv.crates.map((c) => ({
    id: c.id,
    x: c.x,
    y: c.y,
    rx: c.x,
    ry: c.y,
    tx: c.x,
    ty: c.y,
    w: c.w,
    h: c.h,
    vy: 0,
    required: c.required,
    kind: c.kind || 'safe',
    pushingCount: 0,
    strainTimer: 0,
    onGround: false
  }));

  // Runtime elevators
  state.elevators = lv.elevators.map((e) => ({
    id: e.id,
    x: e.x,
    y: e.y,
    ry: e.y,
    ty: e.y,
    w: e.w,
    h: e.h,
    bottomY: e.bottomY,
    topY: e.topY,
    required: e.required,
    speed: e.speed || 110,
    color: e.color || 'gold',
    gateLink: e.gateLink || null,
    weight: 0,
    dy: 0
  }));

  // Runtime buttons
  state.buttons = lv.buttons.map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    w: b.w,
    h: b.h,
    color: b.color || 'red',
    mode: b.mode || 'hold',
    link: b.link,
    syncGroup: b.syncGroup || null,
    pressed: false,
    latched: false
  }));

  state.syncUnlocked = {};
  for (let i = 0; i < lv.syncGroups.length; i++) {
    state.syncUnlocked[lv.syncGroups[i].id] = false;
  }

  // Runtime bridges
  state.bridges = lv.bridges.map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    w: b.w,
    h: b.h,
    color: b.color || 'red',
    link: b.link,
    active: false,
    anim: 0
  }));

  // Runtime gates
  state.gates = lv.gates.map((g) => ({
    id: g.id,
    x: g.x,
    y: g.y,
    w: g.w,
    h: g.h,
    color: g.color || 'red',
    link: g.link,
    horizontal: !!g.horizontal,
    open: false,
    openProgress: 0
  }));

  // Runtime springs
  state.springs = lv.springs.map((s) => ({
    id: s.id,
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    link: s.link || null,
    active: !s.link,
    bounceTimer: 0
  }));

  // Runtime crumbly tiles
  state.crumbles = lv.crumbles.map((cm) => ({
    id: cm.id,
    x: cm.x,
    y: cm.y,
    w: cm.w,
    h: cm.h,
    state: 'solid', // 'solid' | 'shaking' | 'gone'
    timer: 0
  }));

  // Runtime moving hazards / zappers
  state.movers = lv.movers.map((m) => ({
    id: m.id,
    x: m.x,
    y: m.y,
    rx: m.x,
    ry: m.y,
    tx: m.x,
    ty: m.y,
    w: m.w,
    h: m.h,
    kind: m.kind,
    period: m.period || 2.8,
    onDur: m.onDur || 1.0,
    phase: m.phase || 0,
    x1: m.x1 || m.x,
    y1: m.y1 || m.y,
    x2: m.x2 || m.x,
    y2: m.y2 || m.y,
    speed: m.speed || 100,
    active: true,
    telegraph: 0,
    t: m.phase || 0
  }));

  // Key & Exit Door
  state.key = {
    x: lv.key.x,
    y: lv.key.y,
    rx: lv.key.x,
    ry: lv.key.y,
    tx: lv.key.x,
    ty: lv.key.y,
    holderId: -1,
    used: false
  };

  state.door = {
    x: lv.door.x,
    y: lv.door.y,
    w: 58,
    h: 74,
    locked: true,
    inCount: 0,
    unlockAnim: 0
  };

  hideAllOverlays();
  updateHUD(true);
  renderSoloSwitchBar();
  showToast(`${lv.meta.icon} Màn ${lv.meta.id}: ${lv.meta.name} — ${lv.meta.hint}`, 4.5);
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
    const x = ev[1], y = ev[2];
    audio.playHeadBonk();
    spawnParticles(x, y, '#fef08a', 6, 35, 110);
  } else if (kind === 'spring') {
    const x = ev[1], y = ev[2];
    audio.playSpring();
    spawnParticles(x, y, '#facc15', 12, 80, 220);
    spawnPopup(x, y - 24, 'BOING!', '#fef08a');
  } else if (kind === 'btn') {
    audio.playButton(!!ev[1]);
  } else if (kind === 'latch') {
    const x = ev[1], y = ev[2], txt = ev[3] || 'MỞ KHÓA!';
    audio.playLatch();
    spawnParticles(x, y, '#4ade80', 18, 90, 250);
    spawnStarburst(x, y - 34, txt, '#16a34a');
  } else if (kind === 'crumble') {
    const x = ev[1], y = ev[2];
    audio.playCrumble();
    spawnParticles(x, y, '#cbd5e1', 10, 50, 160);
  } else if (kind === 'key') {
    const x = ev[1], y = ev[2];
    audio.playKey();
    spawnParticles(x, y, '#fde047', 18, 90, 240);
    spawnPopup(x, y - 20, '🔑 ĐÃ LẤY KHÓA!', '#fef08a');
  } else if (kind === 'unlock') {
    const x = ev[1], y = ev[2];
    audio.playUnlock();
    spawnParticles(x, y, '#fde047', 24, 110, 280);
    spawnStarburst(x, y - 44, 'MỞ CỬA!', '#d97706');
  } else if (kind === 'doorIn') {
    const x = ev[1], y = ev[2];
    audio.playDoorIn();
    spawnParticles(x, y, '#38bdf8', 12, 70, 180);
  } else if (kind === 'emote') {
    const pid = ev[1], idx = ev[2];
    const p = state.players[pid];
    if (p) {
      p.emoteId = idx;
      p.emoteTimer = 2.6;
    }
    audio.playEmote();
  } else if (kind === 'die') {
    const reason = ev[1], x = ev[2], y = ev[3];
    state.shakeTimer = 0.34;
    state.shakeMag = 7;
    if (reason === 'water') {
      audio.playSplash();
      spawnParticles(x, y, '#38bdf8', 22, 100, 280);
      spawnStarburst(x, y - 40, 'TŨM!!', '#0284c7');
    } else {
      audio.playZap();
      spawnParticles(x, y, '#38e8ff', 22, 110, 300);
      spawnParticles(x, y, '#fef08a', 12, 90, 240);
      spawnStarburst(x, y - 46, 'GIẬT LỘ XƯƠNG!', '#dc2626');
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
  // Solo practice mode: control activeSoloSlot, optional push-lock on inactive slots!
  if (slotIdx === state.activeSoloSlot) {
    return state.p1Input;
  }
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
  if (!linkName) return true;
  // Check sync group unlock
  for (let i = 0; i < state.level.syncGroups.length; i++) {
    const sg = state.level.syncGroups[i];
    if (sg.link === linkName && state.syncUnlocked[sg.id]) return true;
  }
  // Check any button with matching link (OR logic for relay buttons like r1/r2)
  for (let i = 0; i < state.buttons.length; i++) {
    const b = state.buttons[i];
    if (b.link === linkName && b.mode !== 'sync' && (b.pressed || b.latched)) {
      return true;
    }
  }
  return false;
}

// Gather all solid rectangles (world walls + active bridges + closed gates + solid crumbles + elevators)
function collectSolidRects(outArr) {
  outArr.length = 0;
  const solids = state.level.solids;
  for (let i = 0; i < solids.length; i++) outArr.push(solids[i]);

  for (let i = 0; i < state.bridges.length; i++) {
    const br = state.bridges[i];
    if (br.active) outArr.push(br);
  }

  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    if (g.openProgress < 0.72) {
      if (g.horizontal) {
        const curW = g.w * (1 - g.openProgress);
        outArr.push({ x: g.x, y: g.y, w: curW, h: g.h });
      } else {
        const curH = g.h * (1 - g.openProgress);
        outArr.push({ x: g.x, y: g.y, w: g.w, h: curH });
      }
    }
  }

  for (let i = 0; i < state.crumbles.length; i++) {
    const cm = state.crumbles[i];
    if (cm.state !== 'gone') outArr.push(cm);
  }

  for (let i = 0; i < state.elevators.length; i++) {
    outArr.push(state.elevators[i]);
  }
  return outArr;
}

const _solidScratch = [];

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

// Count how many players are pushing crate `c` in `dir` (-1 or +1) including transitive chains!
function countCratePushers(crate, dir, inputDirs) {
  const active = [];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p.alive || p.inDoor) continue;
    if (inputDirs[i] !== dir) continue;
    // Vertical overlap with crate (or standing slightly above while pushing)
    if (p.y + PH <= crate.y + 4 || p.y >= crate.y + crate.h - 4) continue;
    active.push(p);
  }
  if (active.length === 0) return [];

  const matched = [];
  const used = new Set();

  // Seed: players directly touching the pushing face of the crate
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

  // Transitive chain: players behind matched players pushing in the same direction!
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

function stepPhysics(dt) {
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

  if (state.phase !== 'playing' || !state.level) return;

  state.levelTime += dt;
  state.totalTime += dt;

  // 1. Update Switches, Bridges, Gates, Springs, Crumbly Tiles
  for (let i = 0; i < state.bridges.length; i++) {
    const br = state.bridges[i];
    br.active = isLinkActive(br.link);
    const tgt = br.active ? 1 : 0;
    br.anim += (tgt - br.anim) * Math.min(1, dt * 16);
  }
  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    g.open = isLinkActive(g.link);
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
        cm.timer = 2.05;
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

  // 2. Update Weight-Counting Elevators & carry their riders BEFORE player motion
  for (let i = 0; i < state.elevators.length; i++) {
    const el = state.elevators[i];
    let weight = 0;
    for (let j = 0; j < state.players.length; j++) {
      const p = state.players[j];
      if (!p.alive || p.inDoor) continue;
      if (p.ridingElevator === el.id) {
        weight++;
      } else if (
        p.x + PW > el.x + 2 && p.x < el.x + el.w - 2 &&
        Math.abs((p.y + PH) - el.y) <= 5
      ) {
        weight++;
        p.ridingElevator = el.id;
      }
    }
    for (let j = 0; j < state.crates.length; j++) {
      const cr = state.crates[j];
      if (cr.x + cr.w > el.x + 2 && cr.x < el.x + el.w - 2 && Math.abs((cr.y + cr.h) - el.y) <= 5) {
        weight++;
      }
    }
    el.weight = weight;

    const gateClear = !el.gateLink || isLinkActive(el.gateLink);
    const shouldRise = weight >= el.required && gateClear;
    const prevY = el.y;
    if (shouldRise) {
      el.y = Math.max(el.topY, el.y - el.speed * dt);
    } else {
      el.y = Math.min(el.bottomY, el.y + el.speed * 0.85 * dt);
    }
    el.dy = el.y - prevY;
    el.ry = el.y;
    el.ty = el.y;

    // Carry players & crates riding this elevator
    if (el.dy !== 0) {
      for (let j = 0; j < state.players.length; j++) {
        const p = state.players[j];
        if (p.alive && !p.inDoor && p.ridingElevator === el.id) {
          p.y += el.dy;
        }
      }
      for (let j = 0; j < state.crates.length; j++) {
        const cr = state.crates[j];
        if (cr.x + cr.w > el.x + 2 && cr.x < el.x + el.w - 2 && Math.abs((cr.y + cr.h) - prevY) <= 5) {
          cr.y += el.dy;
        }
      }
    }
  }

  // Collect all solid geometry for this physics tick
  const solids = collectSolidRects(_solidScratch);

  // 3. Read Inputs & Apply Player Acceleration + Gravity
  const inputDirs = [];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const inp = getSlotInput(i);
    if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
    if (p.squishTimer > 0) p.squishTimer = Math.max(0, p.squishTimer - dt);
    if (p.doorCooldown > 0) p.doorCooldown = Math.max(0, p.doorCooldown - dt);

    // Allow stepping back OUT of unlocked door if teammate still needs help!
    if (p.inDoor) {
      inputDirs.push(0);
      if (inp.down && p.doorCooldown <= 0) {
        p.inDoor = false;
        p.doorCooldown = 0.55;
        p.x = state.door.x + (state.door.w - PW) * 0.5;
        p.y = state.door.y - PH;
        p.vx = 0;
        p.vy = 0;
      }
      continue;
    }

    if (!p.alive) {
      inputDirs.push(0);
      continue;
    }

    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    inputDirs.push(dir);
    if (dir !== 0) p.facing = dir;

    const targetVx = dir * MOVE_SPEED;
    const accel = p.onGround ? 2800 : 1950;
    if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
    else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);

    // Coyote & Jump Buffer (zero-drop jumpSeq detection!)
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
      p.ridingElevator = null;
      pushGameEvent(['jump', p.id]);
    }

    // Variable jump height cut when releasing jump early
    const gravMult = (!inp.jumpHeld && p.vy < -170) ? 2.05 : 1.0;
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * gravMult * dt);
    p.pushing = 0;
  }

  // 4. Co-op Heavy Crate Pushing & Crate Gravity
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    const rightPushers = countCratePushers(c, 1, inputDirs);
    const leftPushers = countCratePushers(c, -1, inputDirs);

    let pushDir = 0;
    let pushers = [];
    if (rightPushers.length > leftPushers.length) {
      pushDir = 1;
      pushers = rightPushers;
    } else if (leftPushers.length > rightPushers.length) {
      pushDir = -1;
      pushers = leftPushers;
    }

    c.pushingCount = pushers.length;
    if (pushDir !== 0 && pushers.length > 0) {
      for (let j = 0; j < pushers.length; j++) pushers[j].pushing = pushDir;
      if (pushers.length >= c.required) {
        const prevCx = c.x;
        c.x += pushDir * PUSH_SPEED * dt;
        resolveBoxX(c, c.w, c.h, solids, c.id);
        const moved = c.x - prevCx;
        if (Math.abs(moved) > 0.05) {
          audio.playPush();
          // Carry any players standing on top of this crate
          for (let j = 0; j < state.players.length; j++) {
            const p = state.players[j];
            if (p.alive && !p.inDoor &&
                p.x + PW > prevCx + 2 && p.x < prevCx + c.w - 2 &&
                Math.abs((p.y + PH) - c.y) <= 4) {
              p.x += moved;
            }
          }
          // Keep pushing players snug right behind the crate
          for (let j = 0; j < pushers.length; j++) {
            pushers[j].vx = pushDir * (PUSH_SPEED + 16);
          }
        }
        c.strainTimer = 0;
      } else {
        c.strainTimer += dt;
      }
    } else {
      c.strainTimer = Math.max(0, c.strainTimer - dt * 3);
    }

    // Crate gravity
    c.vy = Math.min(MAX_FALL, c.vy + GRAVITY * dt);
    c.y += c.vy * dt;
    const res = resolveBoxY(c, c.w, c.h, solids, c.id);
    c.onGround = res.landed;
    c.rx = c.x;
    c.ry = c.y;
    c.tx = c.x;
    c.ty = c.y;
  }

  // 5. Horizontal Player Movement + Bottom-to-Top Head-Stack Carry!
  const orderBottomUp = state.players.slice().sort((a, b) => b.y - a.y);
  const carriedDx = new Array(state.players.length).fill(0);

  for (let i = 0; i < orderBottomUp.length; i++) {
    const p = orderBottomUp[i];
    if (!p.alive || p.inDoor) continue;
    const prevX = p.x;
    p.x += p.vx * dt + carriedDx[p.id];
    resolveBoxX(p, PW, PH, solids, null);

    // Propagate horizontal movement to any teammate standing on p's head!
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

  // Player-vs-Player Horizontal Solid Separation (2 passes for 3-player stability!)
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < state.players.length; i++) {
      const a = state.players[i];
      if (!a.alive || a.inDoor) continue;
      for (let j = i + 1; j < state.players.length; j++) {
        const b = state.players[j];
        if (!b.alive || b.inDoor) continue;
        // Require > 9px vertical overlap so jumping onto a head never snags horizontally
        const vOverlap = Math.min(a.y + PH, b.y + PH) - Math.max(a.y, b.y);
        if (vOverlap <= 9) continue;
        if (rectsOverlap(a.x, a.y, PW, PH, b.x, b.y, PW, PH)) {
          const aCenter = a.x + PW * 0.5;
          const bCenter = b.x + PW * 0.5;
          const pen = aCenter < bCenter ? (a.x + PW) - b.x : (b.x + PW) - a.x;
          const sign = aCenter < bCenter ? -1 : 1;
          // Gentle Pico Park teammate shove if one is moving and the other is idle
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

  // 6. Vertical Player Movement + Head-Stacking Resolution (Bottom-to-Top!)
  for (let i = 0; i < orderBottomUp.length; i++) {
    const p = orderBottomUp[i];
    if (!p.alive || p.inDoor) continue;

    const prevTop = p.y;
    const prevBottom = p.y + PH;
    p.onGround = false;
    p.standingOnPlayer = -1;
    p.ridingElevator = null;

    p.y += p.vy * dt;
    const res = resolveBoxY(p, PW, PH, solids, null);
    if (res.landed) {
      p.onGround = true;
      if (res.landedObj) {
        // Check if standing on an elevator
        for (let k = 0; k < state.elevators.length; k++) {
          if (state.elevators[k] === res.landedObj) {
            p.ridingElevator = state.elevators[k].id;
            break;
          }
        }
        // Check if standing on a crumbly tile -> start shaking!
        for (let k = 0; k < state.crumbles.length; k++) {
          const cm = state.crumbles[k];
          if (cm === res.landedObj && cm.state === 'solid') {
            cm.state = 'shaking';
            cm.timer = 0.92;
          }
        }
      }
    }

    // Check head-stacking on other players!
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

    // Bouncy Spring Pads!
    for (let k = 0; k < state.springs.length; k++) {
      const sp = state.springs[k];
      if (!sp.active) continue;
      if (p.vy >= -40 && rectsOverlap(p.x, p.y + PH - 10, PW, 12, sp.x - 2, sp.y - 4, sp.w + 4, sp.h + 6)) {
        p.y = sp.y - PH;
        p.vy = SPRING_VEL;
        p.onGround = false;
        p.standingOnPlayer = -1;
        p.ridingElevator = null;
        sp.bounceTimer = 0.28;
        pushGameEvent(['spring', sp.x + sp.w * 0.5, sp.y]);
      }
    }
  }

  // 7. Elastic Rope Constraint (Level 4!)
  if (state.level.ropeEnabled) {
    const maxLen = state.level.ropeLen;
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < state.players.length - 1; i++) {
        const a = state.players[i];
        const b = state.players[i + 1];
        if (!a.alive || !b.alive || a.inDoor || b.inDoor) continue;

        const ax = a.x + PW * 0.5, ay = a.y + PH * 0.52;
        const bx = b.x + PW * 0.5, by = b.y + PH * 0.52;
        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy);

        if (dist > maxLen && dist > 0.001) {
          const excess = dist - maxLen;
          const nx = dx / dist;
          const ny = dy / dist;

          // Grounded anchor strongly holds a dangling friend!
          let wA = 0.5, wB = 0.5;
          if (a.onGround && !b.onGround) { wA = 0.04; wB = 0.96; }
          else if (!a.onGround && b.onGround) { wA = 0.96; wB = 0.04; }

          // Resolve X and Y axes SEPARATELY so downward tension never causes horizontal wall ejection!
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

          // Dampen separating velocity component so dangling feels smooth & physical
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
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

  // 8. Update Floor Buttons & Simultaneous Sync Groups
  for (let i = 0; i < state.buttons.length; i++) {
    const b = state.buttons[i];
    const wasPressed = b.pressed;
    let nowPressed = false;
    // Slightly generous top sensor pad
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
    if (b.mode === 'toggle' && nowPressed && !b.latched) {
      b.latched = true;
      pushGameEvent(['latch', b.x + b.w * 0.5, b.y, 'ĐÃ BẬT!']);
    } else if (nowPressed !== wasPressed) {
      pushGameEvent(['btn', nowPressed ? 1 : 0]);
    }
  }

  // Check Simultaneous Sync Groups (Level 5 Pink Lock!)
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
      pushGameEvent(['latch', 920, 290, 'ĐỒNG THANH MỞ KHÓA!']);
    }
  }

  // 9. Update Moving Hazards / Pulsing Zappers & Check Hazard Collisions
  for (let i = 0; i < state.movers.length; i++) {
    const m = state.movers[i];
    m.t += dt;
    if (m.kind === 'pulseZap') {
      const cyc = m.t % m.period;
      m.active = cyc < m.onDur;
      // 0.45s telegraph warning before turning on!
      const timeUntilOn = m.period - cyc;
      m.telegraph = (!m.active && timeUntilOn < 0.55) ? (1 - timeUntilOn / 0.55) : 0;
    } else if (m.kind === 'patrolZap' || m.kind === 'chickenDrone') {
      const dist = Math.hypot(m.x2 - m.x1, m.y2 - m.y1) || 1;
      const pingPong = 0.5 - 0.5 * Math.cos((m.t * m.speed * Math.PI) / dist);
      m.x = m.x1 + (m.x2 - m.x1) * pingPong;
      m.y = m.y1 + (m.y2 - m.y1) * pingPong;
      m.active = true;
    }
    m.rx = m.x;
    m.ry = m.y;
    m.tx = m.x;
    m.ty = m.y;
  }

  // Check hazards against alive players (fair 4px shrunk hitbox!)
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p.alive || p.inDoor) continue;
    const px = p.x + 4, py = p.y + 4, pw = PW - 8, ph = PH - 6;

    // Void out of screen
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
    k.rx = k.x;
    k.ry = k.y;
    k.tx = k.x;
    k.ty = k.y;
  }

  // Unlock door when key holder touches it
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

  // Enter unlocked door!
  if (!dr.locked) {
    let entered = 0;
    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      if (p.inDoor) {
        entered++;
        continue;
      }
      if (p.alive && p.onGround && p.doorCooldown <= 0) {
        if (rectsOverlap(p.x + 4, p.y, PW - 8, PH, dr.x + 4, dr.y - dr.h, dr.w - 8, dr.h)) {
          p.inDoor = true;
          p.doorCooldown = 0.35;
          p.vx = 0;
          p.vy = 0;
          entered++;
          pushGameEvent(['doorIn', dr.x + dr.w * 0.5, dr.y - dr.h * 0.5]);
          updateHUD(true);
        }
      }
    }
    dr.inCount = entered;

    if (entered >= state.players.length) {
      // LEVEL CLEAR!!
      const par = state.level.meta.parTime;
      let stars = 3;
      if (state.deaths >= 4 || state.levelTime > par * 2.1) stars = 1;
      else if (state.deaths >= 2 || state.levelTime > par * 1.45) stars = 2;

      saveLevelRecord(state.levelIndex, Math.round(state.levelTime), stars);
      state.phase = state.levelIndex >= LEVELS_META.length - 1 ? 'allclear' : 'clear';
      pushGameEvent(['clear', stars]);
      if (state.mode === 'online' && state.net.isHost) {
        sendHostSnapshot(true);
      }
      return;
    }
  }

  // Sync visual render positions & walk cycle on authoritative simulation
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    p.rx = p.x;
    p.ry = p.y;
    p.tx = p.x;
    p.ty = p.y;
    if (p.onGround && Math.abs(p.vx) > 25) {
      p.walkPhase += dt * (Math.abs(p.vx) / 24);
    } else if (!p.onGround) {
      p.walkPhase += dt * 3;
    } else {
      p.walkPhase *= 0.85;
    }
  }
}

function updateLocalEffects(dt) {
  if (state.toastTimer > 0) {
    state.toastTimer = Math.max(0, state.toastTimer - dt);
    if (state.toastTimer === 0 && dom.hintToast) {
      dom.hintToast.classList.remove('show');
    }
  }
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 520 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.starbursts.length - 1; i >= 0; i--) {
    const sb = state.starbursts[i];
    sb.life -= dt;
    sb.y -= 18 * dt;
    if (sb.life <= 0) state.starbursts.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life -= dt;
    pop.y -= 36 * dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }
}
