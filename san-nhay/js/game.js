'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — CORE AUDITION RHYTHM ENGINE, AI RIVALS & FX MANAGER
   - Progressive Audition Level Ladder (Lv.1 -> Lv.9 + ★ FINISH MOVE ★)
   - Authentic 4K / 8K + Red Reverse (Chance Mode) arrow input & Space timing
   - Smooth spring-based dancer choreography + expressive battle rivals
   - Strict entity caps (particles <= 140) for locked 60FPS performance
   ========================================================================= */

const MAX_PARTICLES = 140;
const MAX_CONFETTI = 85;
const MAX_STARBURSTS = 10;
const MAX_POPUPS = 16;

function randRange(a, b) {
  return a + Math.random() * (b - a);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/* -------------------------------------------------------------------------
   DANCER & CROWD INITIALIZATION
   ------------------------------------------------------------------------- */
function createDancer(slotIndex, charDef, isPlayer, x, y, scale, customName, netSlot) {
  const shortDisp = customName ? String(customName).trim().slice(0, 14) : charDef.shortName;
  return {
    slot: slotIndex,
    netSlot: typeof netSlot === 'number' ? netSlot : slotIndex,
    charDef: charDef,
    isPlayer: isPlayer,
    displayName: shortDisp,
    name: isPlayer ? (shortDisp + ' (Bạn)') : shortDisp,
    baseX: x,
    baseY: y,
    x: x,
    y: y,
    scale: scale,
    score: 0,
    combo: 0,
    perfectChain: 0,

    // Procedural animation state
    move: 'idle',
    moveTimer: 0,
    moveDur: 1.5,
    facing: 1,
    jumpY: 0,
    spinAngle: 0,
    mood: 'happy', // 'happy' | 'hype' | 'fever' | 'dizzy' | 'zap'
    moodTimer: 0,
    auraAlpha: 0,
    blinkTimer: randRange(1.5, 4.2),
    blinking: false,
    slipperFlying: null, // comic flying Dép Tông Lào on miss!

    // Floating mini judgement above dancer head (for rivals & feedback)
    miniJudge: {
      text: '',
      color: '#ffe600',
      timer: 0
    }
  };
}

function buildDancersForStage() {
  if (game.isOnline) {
    buildOnlineDancers();
    return;
  }
  const playerChar = getCharById(game.charId);
  const others = CHARACTERS.filter(function (ch) { return ch.id !== playerChar.id; });

  if (game.battleMode === 'battle') {
    const rivalLeft = others[0] || CHARACTERS[1];
    const rivalRight = others[1] || CHARACTERS[2];
    game.dancers = [
      createDancer(0, playerChar, true,  VIEW_W * 0.50, 354, 1.12),
      createDancer(1, rivalLeft,  false, VIEW_W * 0.25, 326, 0.90),
      createDancer(2, rivalRight, false, VIEW_W * 0.75, 326, 0.90)
    ];
  } else {
    game.dancers = [
      createDancer(0, playerChar, true, VIEW_W * 0.50, 356, 1.18)
    ];
  }
}

function buildOnlineDancers() {
  if (typeof Online === 'undefined' || !Online.net.active) return;
  const slots = Online.net.slots;
  const mySlot = Online.net.mySlot;
  const me = slots[mySlot] || { slot: mySlot, name: saveData.playerName, charId: saveData.selectedCharId };
  const opponents = [];
  for (let i = 0; i < slots.length; i++) {
    if (slots[i] && slots[i].connected && i !== mySlot) {
      opponents.push(slots[i]);
    }
  }

  const list = [];
  // Always keep local player front-and-center for optimal rhythm focus!
  list.push(createDancer(0, getCharById(me.charId), true, VIEW_W * 0.50, 354, 1.12, 'P' + (mySlot + 1) + '•' + me.name, mySlot));

  if (opponents.length === 1) {
    const op = opponents[0];
    list.push(createDancer(1, getCharById(op.charId), false, VIEW_W * 0.26, 328, 0.94, 'P' + (op.slot + 1) + '•' + op.name, op.slot));
  } else if (opponents.length >= 2) {
    const opL = opponents[0];
    const opR = opponents[1];
    list.push(createDancer(1, getCharById(opL.charId), false, VIEW_W * 0.24, 326, 0.90, 'P' + (opL.slot + 1) + '•' + opL.name, opL.slot));
    list.push(createDancer(2, getCharById(opR.charId), false, VIEW_W * 0.76, 326, 0.90, 'P' + (opR.slot + 1) + '•' + opR.name, opR.slot));
  }
  game.dancers = list;
}

function initCrowd() {
  game.crowd = [];
  const colors = ['#ff6b6b', '#38bdf8', '#facc15', '#4ade80', '#f472b6', '#a78bfa', '#fb923c'];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const frac = (i + 0.5) / count;
    // Leave clear center gap so foreground silhouettes frame stage nicely
    const edgePush = frac < 0.5 ? frac * 0.76 : 1 - (1 - frac) * 0.76;
    game.crowd.push({
      x: 34 + edgePush * (VIEW_W - 68),
      y: 256 + (i % 3) * 11,
      size: 0.78 + (i % 3) * 0.12,
      phase: i * 0.65,
      color: colors[i % colors.length],
      glowColor: colors[(i + 2) % colors.length],
      hasStick: i % 2 === 0,
      isDog: i === 2,
      isAuntie: i === 13
    });
  }
}

/* -------------------------------------------------------------------------
   AUDITION SEQUENCE GENERATOR (Lv.1 -> Lv.9 + FINISH MOVES)
   ------------------------------------------------------------------------- */
function generateTurnArrows(level, isFinish, use8K, chanceOn) {
  const pool = use8K ? DIRS_8K : DIRS_4K;
  // Arrow count scales crisply like authentic Audition: Lv.1 = 3 keys ... Lv.9 = 9-10 keys
  let count = Math.min(10, Math.max(3, level + 2));
  if (isFinish) {
    // Smooth Finish Move curve: 5 keys (Siêu Dễ) -> 6-7 keys (Dễ) -> 8-10 keys (Vừa đến Boss)
    count = Math.min(10, Math.max(5, level + 1));
  }

  // How many Red Reverse (Chance) arrows?
  let reverseQuota = 0;
  if (chanceOn) {
    reverseQuota = isFinish
      ? Math.min(3, Math.max(2, Math.floor(count * 0.35)))
      : (level >= 5 ? 2 : 1);
  } else if (isFinish && level >= 7) {
    // High-level Finish Moves get 1 signature flashy Red Reverse arrow if player didn't turn chance on?
    // Keep it predictable: only spawn Red Reverse arrows when Chance is ON, so players are never blindsided!
    reverseQuota = 0;
  }

  const reverseSlots = new Set();
  while (reverseSlots.size < reverseQuota && reverseSlots.size < count) {
    // Prefer middle-to-late positions so player sees them clearly
    const idx = Math.floor(Math.random() * count);
    reverseSlots.add(idx);
  }

  const arrows = [];
  let prevDir = '';
  let repeatCount = 0;

  for (let i = 0; i < count; i++) {
    let dir = pickRandom(pool);
    // Avoid boring 3x identical repeats in a row
    let guard = 0;
    while (dir === prevDir && repeatCount >= 1 && guard < 8) {
      dir = pickRandom(pool);
      guard++;
    }
    if (dir === prevDir) repeatCount++;
    else repeatCount = 0;
    prevDir = dir;

    const isReverse = reverseSlots.has(i);
    arrows.push({
      dir: dir,
      expectedDir: isReverse ? OPPOSITE_DIR[dir] : dir,
      isReverse: isReverse,
      done: false,
      popAnim: 0
    });
  }
  return arrows;
}

function buildSongChart(song) {
  const turns = [];
  const totalDanceTurns = song.totalMeasures - 1; // Measure 0 is count-in
  const finishSet = new Set(song.finishMeasures || []);
  const use8K = game.mode === '8k';

  let finishCount = 0;
  for (let m = 1; m <= totalDanceTurns; m++) {
    const progress = (m - 1) / Math.max(1, totalDanceTurns - 1);
    const isFinish = finishSet.has(m);
    let level = Math.round(song.startLevel + progress * (song.maxLevel - song.startLevel));
    level = Math.max(1, Math.min(9, level));
    if (isFinish) {
      finishCount++;
      const finishMinLv = Math.min(6, song.maxLevel + 1);
      level = Math.min(9, Math.max(level, finishMinLv));
    }

    // Sweet spot lands squarely on Beat 4 of Measure `m` -> songBeat = m * 4 + 3
    const targetBeat = m * 4 + 3;
    // Turn activates right after previous measure's miss window closes (3.48 beats lead-in!)
    const activateBeat = (m - 1) * 4 + 3.52;

    turns.push({
      measure: m,
      level: level,
      isFinish: isFinish,
      targetBeat: targetBeat,
      activateBeat: activateBeat,
      arrows: generateTurnArrows(level, isFinish, use8K, game.chanceOn),
      cursor: 0,
      resolved: false,
      resultKind: '',
      aiResolved: false
    });
  }

  game.turns = turns;
  game.turnsTotal = turns.length;
  game.finishTotal = finishCount;
  game.activeTurnIdx = -1;
}

// Allow toggling Chance Mode live mid-song (updates all upcoming unresolved turns!)
function toggleChanceLive() {
  game.chanceOn = !game.chanceOn;
  SoundFX.playUiClick();
  const use8K = game.mode === '8k';
  for (let i = Math.max(0, game.activeTurnIdx + 1); i < game.turns.length; i++) {
    const t = game.turns[i];
    if (!t.resolved) {
      t.arrows = generateTurnArrows(t.level, t.isFinish, use8K, game.chanceOn);
      t.cursor = 0;
    }
  }
  showHypeBanner(
    game.chanceOn ? 'PHÍM ĐỎ BẬT! (x1.5)' : 'PHÍM ĐỎ TẮT',
    game.chanceOn ? 'Gặp mũi tên ĐỎ nhớ bấm ngược chiều!' : 'Quay lại mũi tên xanh chuẩn',
    game.chanceOn ? '#ff3d8b' : '#38bdf8'
  );
  updateHUD(true);
}

/* -------------------------------------------------------------------------
   FX SPAWNERS (Strictly capped for smooth 60FPS!)
   ------------------------------------------------------------------------- */
function spawnParticles(x, y, count, colors, speedMin, speedMax, sizeMin, sizeMax, gravity) {
  for (let i = 0; i < count; i++) {
    if (game.particles.length >= MAX_PARTICLES) {
      game.particles.shift();
    }
    const ang = Math.random() * Math.PI * 2;
    const spd = randRange(speedMin || 70, speedMax || 260);
    game.particles.push({
      x: x,
      y: y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - randRange(40, 120),
      size: randRange(sizeMin || 3, sizeMax || 7),
      color: pickRandom(colors),
      life: 0,
      maxLife: randRange(0.42, 0.85),
      gravity: gravity !== undefined ? gravity : 360,
      star: Math.random() < 0.45
    });
  }
}

function spawnConfettiBurst(count) {
  const colors = ['#ffe600', '#ff3d8b', '#38e8ff', '#4ade80', '#ff8500', '#c084fc'];
  for (let i = 0; i < count; i++) {
    if (game.confetti.length >= MAX_CONFETTI) {
      game.confetti.shift();
    }
    const fromLeft = i % 2 === 0;
    game.confetti.push({
      x: fromLeft ? randRange(30, 140) : randRange(VIEW_W - 140, VIEW_W - 30),
      y: randRange(120, 220),
      vx: (fromLeft ? 1 : -1) * randRange(120, 340),
      vy: randRange(-320, -140),
      w: randRange(6, 11),
      h: randRange(4, 7),
      rot: randRange(0, Math.PI * 2),
      vrot: randRange(-10, 10),
      color: pickRandom(colors),
      life: 0,
      maxLife: randRange(1.3, 2.2)
    });
  }
}

function spawnStarburst(x, y, text, color, fill) {
  if (game.starbursts.length >= MAX_STARBURSTS) {
    game.starbursts.shift();
  }
  game.starbursts.push({
    x: x,
    y: y,
    text: text,
    color: color || '#dc2626',
    fill: fill || '#ffe600',
    life: 0,
    maxLife: 0.72,
    rot: randRange(-0.14, 0.14)
  });
}

function spawnPopup(x, y, text, color, scale) {
  if (game.popups.length >= MAX_POPUPS) {
    game.popups.shift();
  }
  game.popups.push({
    x: x,
    y: y,
    vy: -58,
    text: text,
    color: color || '#ffffff',
    scale: scale || 1,
    life: 0,
    maxLife: 0.88
  });
}

function showHypeBanner(text, sub, color) {
  game.hypeBanner.text = text;
  game.hypeBanner.sub = sub || '';
  game.hypeBanner.color = color || '#ffe600';
  game.hypeBanner.timer = 0.92;
  game.hypeBanner.maxTimer = 0.92;
}

function showJudgeBanner(kind, subLabel, chain) {
  const meta = JUDGE_META[kind] || JUDGE_META.MISS;
  game.judgeBanner.active = true;
  game.judgeBanner.kind = kind;
  game.judgeBanner.label = meta.label;
  game.judgeBanner.subLabel = subLabel || '';
  game.judgeBanner.chain = chain || 0;
  game.judgeBanner.color = meta.color;
  game.judgeBanner.glow = meta.glow;
  game.judgeBanner.timer = 0.95;
  game.judgeBanner.maxTimer = 0.95;
}

/* -------------------------------------------------------------------------
   CHOREOGRAPHY TRIGGERING FOR DANCERS
   ------------------------------------------------------------------------- */
function assignDancerMove(dancer, kind, level, isFinish) {
  const beatDur = 60 / game.song.bpm;
  dancer.moveTimer = 0;
  dancer.moveDur = Math.max(1.2, beatDur * 3.8);
  dancer.spinAngle = 0;
  dancer.slipperFlying = null;

  if (kind === 'MISS') {
    dancer.move = pickRandom(DANCE_TIERS.miss);
    dancer.mood = dancer.move === 'electricZap' ? 'zap' : 'dizzy';
    dancer.moodTimer = 1.1;
    dancer.auraAlpha = 0;
    if (dancer.move === 'dropSlipper') {
      dancer.slipperFlying = {
        x: 0,
        y: -20,
        vx: (Math.random() < 0.5 ? -1 : 1) * randRange(130, 210),
        vy: -220,
        rot: 0,
        vrot: 13
      };
    }
    return;
  }

  if (kind === 'BAD') {
    dancer.move = 'grooveStep';
    dancer.mood = 'dizzy';
    dancer.moodTimer = 0.65;
    return;
  }

  if (isFinish && (kind === 'PERFECT' || kind === 'GREAT' || kind === 'COOL')) {
    dancer.move = pickRandom(DANCE_TIERS.finish);
    dancer.mood = 'fever';
    dancer.moodTimer = 1.8;
    dancer.auraAlpha = 1;
    return;
  }

  if (level >= 7) {
    dancer.move = pickRandom(DANCE_TIERS.pro);
  } else if (level >= 4) {
    dancer.move = pickRandom(DANCE_TIERS.hiphop);
  } else {
    dancer.move = pickRandom(DANCE_TIERS.groove);
  }

  dancer.mood = (kind === 'PERFECT' || game.feverActive) ? 'fever' : 'hype';
  dancer.moodTimer = 1.25;
  if (kind === 'PERFECT') dancer.auraAlpha = 1;
}

/* -------------------------------------------------------------------------
   INPUT HANDLING: ARROWS & SPACE TIMING
   ------------------------------------------------------------------------- */
function handleDirectionInput(dir) {
  if (game.phase !== 'playing') return;
  const turn = game.activeTurnIdx >= 0 ? game.turns[game.activeTurnIdx] : null;
  if (!turn || turn.resolved) return;
  if (turn.cursor >= turn.arrows.length) return; // Already waiting for SPACE

  const arrow = turn.arrows[turn.cursor];
  if (dir === arrow.expectedDir) {
    arrow.done = true;
    arrow.popAnim = 1;
    turn.cursor++;
    SoundFX.playArrowOk(turn.cursor, arrow.isReverse);

    // Mini spark right above the completed arrow slot!
    const slotPos = getArrowScreenPos(turn, turn.cursor - 1);
    spawnParticles(
      slotPos.x, slotPos.y,
      arrow.isReverse ? 10 : 6,
      arrow.isReverse ? ['#ff3d8b', '#ffe600', '#ffffff'] : ['#38e8ff', '#4ade80', '#fef08a'],
      55, 165, 2.5, 5, 240
    );

    if (turn.cursor >= turn.arrows.length) {
      game.barReadyGlow = 1;
    }
    updateHUD(false);
  } else {
    // Wrong key -> Authentic Audition reset to arrow 0 + shake bar so player can recover!
    SoundFX.playArrowWrong();
    for (let i = 0; i < turn.arrows.length; i++) {
      turn.arrows[i].done = false;
      turn.arrows[i].popAnim = 0;
    }
    turn.cursor = 0;
    game.barShake = 1;
    game.barWrongFlash = 1;
    updateHUD(false);
  }
}

function getActiveTimingWindows() {
  const pad = (game.song && game.song.timingPadMs) ? game.song.timingPadMs : 0;
  return {
    PERFECT: TIMING_WINDOWS.PERFECT + pad,
    GREAT:   TIMING_WINDOWS.GREAT + Math.round(pad * 1.4),
    COOL:    TIMING_WINDOWS.COOL + Math.round(pad * 1.8),
    BAD:     TIMING_WINDOWS.BAD + Math.round(pad * 2.1)
  };
}

function handleSpaceInput() {
  if (game.phase !== 'playing') return;
  const turn = game.activeTurnIdx >= 0 ? game.turns[game.activeTurnIdx] : null;
  if (!turn || turn.resolved) return;

  const beatDur = 60 / game.song.bpm;
  const targetSec = turn.targetBeat * beatDur;
  const effectiveTime = game.songTime - game.calibrationMs / 1000;
  const deltaMs = (effectiveTime - targetSec) * 1000;
  const absMs = Math.abs(deltaMs);
  const win = getActiveTimingWindows();

  // If arrows aren't finished yet:
  if (turn.cursor < turn.arrows.length) {
    if (absMs <= 340) {
      // Pressed Space inside judgement window with incomplete arrows -> MISS!
      resolvePlayerTurn(turn, 'MISS', 'CHƯA ĐỦ PHÍM!');
    } else {
      // Way too early accidental tap -> gentle warning shake
      game.barShake = 0.7;
      game.barWrongFlash = 0.7;
      SoundFX.playArrowWrong();
    }
    return;
  }

  // Player finished all arrows! Ignore super-early taps (> 450ms early) so accidental double-tap doesn't ruin a bar
  if (deltaMs < -420) {
    game.barShake = 0.45;
    return;
  }

  let kind = 'MISS';
  let hint = '';
  if (absMs <= win.PERFECT) {
    kind = 'PERFECT';
    hint = Math.abs(deltaMs) <= 22 ? 'CHUẨN KHÔNG CẦN CHỈNH!' : '';
  } else if (absMs <= win.GREAT) {
    kind = 'GREAT';
    hint = deltaMs < 0 ? 'Sớm nhẹ' : 'Trễ nhẹ';
  } else if (absMs <= win.COOL) {
    kind = 'COOL';
    hint = deltaMs < 0 ? 'Hơi sớm' : 'Hơi trễ';
  } else if (absMs <= win.BAD) {
    kind = 'BAD';
    hint = deltaMs < 0 ? 'Quá sớm!' : 'Quá trễ!';
  } else {
    kind = 'MISS';
    hint = deltaMs < 0 ? 'Sớm quá rồi!' : 'Trễ nhịp rồi!';
  }

  resolvePlayerTurn(turn, kind, hint);
}

function resolvePlayerTurn(turn, kind, subHint) {
  if (turn.resolved) return;
  turn.resolved = true;
  turn.resultKind = kind;

  game.counts[kind] = (game.counts[kind] || 0) + 1;
  const meta = JUDGE_META[kind];
  const player = game.dancers[0];

  // Combo & Perfect Chain update
  if (kind === 'PERFECT') {
    game.combo++;
    game.perfectChain++;
    if (game.perfectChain > game.maxPerfectChain) game.maxPerfectChain = game.perfectChain;
  } else if (kind === 'GREAT' || kind === 'COOL') {
    game.combo++;
    game.perfectChain = 0;
  } else {
    game.combo = 0;
    game.perfectChain = 0;
  }
  if (game.combo > game.maxCombo) game.maxCombo = game.combo;

  // Score calculation (Authentic Audition Perfect-Chain scaling + Mode & Fever multipliers!)
  let gained = 0;
  if (meta.baseScore > 0) {
    const levelMult = 1 + (turn.level - 1) * 0.16;
    const chainBonus = kind === 'PERFECT' ? (1 + Math.min(8, game.perfectChain - 1) * 0.28) : 1;
    const modeMult = (game.mode === '8k' ? 1.35 : 1) * (game.chanceOn ? 1.5 : 1);
    const feverMult = game.feverActive ? 2.0 : 1.0;
    const finishMult = turn.isFinish ? 2.2 : 1.0;
    gained = Math.round(meta.baseScore * levelMult * chainBonus * modeMult * feverMult * finishMult);
  }

  game.score += gained;
  if (player) {
    player.score = game.score;
    player.combo = game.combo;
    player.perfectChain = game.perfectChain;
  }

  // Fever gauge update
  if (!game.feverActive) {
    game.fever = Math.max(0, Math.min(100, game.fever + meta.feverAdd));
    if (game.fever >= 100) {
      game.feverActive = true;
      game.fever = 100;
      game.feverEndBeat = game.songBeat + 12; // 3 full fiery measures of x2 Fever!
      SoundFX.playFeverStart();
      if (game.isOnline && typeof Online !== 'undefined') Online.sendFeverOn();
      spawnConfettiBurst(34);
      game.screenFlash = 0.55;
      game.screenFlashColor = '#ff8ec4';
      showHypeBanner('🔥 SIÊU QUẨY FEVER x2!! 🔥', 'ĐIỂM NHÂN ĐÔI • SÀN CHÁY HẾT CỠ!', '#ffe600');
    }
  }

  // Finish Move celebration!
  const isFinishSuccess = turn.isFinish && (kind === 'PERFECT' || kind === 'GREAT' || kind === 'COOL');
  if (isFinishSuccess) {
    game.finishHit++;
    SoundFX.playFinishBoom();
    spawnConfettiBurst(48);
    game.cameraZoom = 1.11;
    game.cameraShake = 11;
    game.screenFlash = 0.65;
    game.screenFlashColor = '#fef08a';
    spawnStarburst(VIEW_W * 0.5, 182, 'FINISH!!', '#dc2626', '#ffe600');
  } else {
    SoundFX.playJudge(kind, game.perfectChain);
  }

  // Visual juices on stage & beat bar
  game.spaceHitRipple = 1;
  game.spaceHitColor = meta.color;

  if (kind === 'PERFECT') {
    game.cameraZoom = Math.max(game.cameraZoom, 1.055);
    game.screenFlash = Math.max(game.screenFlash, 0.25);
    game.screenFlashColor = '#fef08a';
    if (player) {
      spawnParticles(player.x, player.y - 60, 22, ['#ffe600', '#ff3d8b', '#38e8ff', '#ffffff'], 90, 310, 3.5, 7.5, 290);
    }
    if (game.perfectChain >= 3) {
      spawnStarburst(
        VIEW_W * 0.5 + (Math.random() < 0.5 ? -175 : 175),
        195,
        'CHÁY x' + game.perfectChain + '!',
        '#dc2626',
        '#ffe600'
      );
    }
  } else if (kind === 'GREAT' && player) {
    spawnParticles(player.x, player.y - 55, 14, ['#4ade80', '#38e8ff', '#fef08a'], 70, 220, 3, 6, 300);
  } else if (kind === 'COOL' && player) {
    spawnParticles(player.x, player.y - 50, 9, ['#38bdf8', '#e0f2fe'], 60, 170, 2.5, 5, 320);
  } else if (kind === 'MISS') {
    game.cameraShake = 9;
    game.barShake = 1;
    if (player) {
      spawnStarburst(player.x + 92, player.y - 108, 'OẶC!!', '#ffffff', '#ef4444');
    }
  }

  if (gained > 0 && player) {
    spawnPopup(player.x, player.y - 122, '+' + gained.toLocaleString('vi-VN'), meta.color, kind === 'PERFECT' ? 1.15 : 0.95);
  }

  showJudgeBanner(kind, subHint, kind === 'PERFECT' ? game.perfectChain : 0);
  if (player) assignDancerMove(player, kind, turn.level, turn.isFinish);
  if (game.isOnline && typeof Online !== 'undefined') {
    Online.sendTurnUpdate(turn, kind, game.score, game.combo, game.perfectChain);
  }
  updateHUD(false);
}

/* -------------------------------------------------------------------------
   AI RIVAL DANCER SIMULATION (In Offline Battle 3P Mode Only)
   ------------------------------------------------------------------------- */
function resolveRivalsForTurn(turn) {
  if (game.isOnline) {
    turn.aiResolved = true;
    return;
  }
  if (turn.aiResolved || game.dancers.length <= 1) return;
  turn.aiResolved = true;

  const baseSkill = game.song.aiSkill || 0.8;
  for (let i = 1; i < game.dancers.length; i++) {
    const rival = game.dancers[i];
    // Give Rival 1 slightly sharper consistency, Rival 2 slightly wilder swings
    const skill = Math.min(0.95, Math.max(0.55, baseSkill + (i === 1 ? 0.03 : -0.04) - (turn.level - 1) * 0.015));
    const r = Math.random();
    let kind = 'MISS';
    if (r < skill * 0.56) kind = 'PERFECT';
    else if (r < skill * 0.84) kind = 'GREAT';
    else if (r < skill * 0.96) kind = 'COOL';
    else if (r < skill + 0.04) kind = 'BAD';

    const meta = JUDGE_META[kind];
    if (kind === 'PERFECT') {
      rival.combo++;
      rival.perfectChain++;
    } else if (kind === 'GREAT' || kind === 'COOL') {
      rival.combo++;
      rival.perfectChain = 0;
    } else {
      rival.combo = 0;
      rival.perfectChain = 0;
    }

    if (meta.baseScore > 0) {
      const levelMult = 1 + (turn.level - 1) * 0.16;
      const chainBonus = kind === 'PERFECT' ? (1 + Math.min(6, rival.perfectChain - 1) * 0.25) : 1;
      const modeMult = (game.mode === '8k' ? 1.3 : 1) * (game.chanceOn ? 1.35 : 1);
      const finishMult = turn.isFinish ? 2.0 : 1.0;
      rival.score += Math.round(meta.baseScore * levelMult * chainBonus * modeMult * finishMult);
    }

    rival.miniJudge.text = kind === 'PERFECT'
      ? (rival.perfectChain >= 2 ? 'PERFECT x' + rival.perfectChain : 'PERFECT!')
      : meta.label;
    rival.miniJudge.color = meta.color;
    rival.miniJudge.timer = 0.9;

    assignDancerMove(rival, kind, turn.level, turn.isFinish);
    if (kind === 'PERFECT') {
      spawnParticles(rival.x, rival.y - 50, 8, [rival.charDef.glow, '#ffe600'], 50, 170, 2.5, 5, 300);
    }
  }
}

/* -------------------------------------------------------------------------
   ARROW TRAY GEOMETRY HELPER (Shared between game FX & renderer)
   ------------------------------------------------------------------------- */
function getArrowScreenPos(turn, idx) {
  const n = turn ? turn.arrows.length : 4;
  const tileSize = n >= 9 ? 40 : (n >= 7 ? 45 : 50);
  const gap = n >= 9 ? 6 : 8;
  const totalW = n * tileSize + (n - 1) * gap;
  const startX = VIEW_W * 0.5 - totalW * 0.5 + tileSize * 0.5;
  return {
    x: startX + idx * (tileSize + gap),
    y: 494,
    size: tileSize
  };
}

/* -------------------------------------------------------------------------
   LIFECYCLE: START, PAUSE, RESUME, FINISH SONG
   ------------------------------------------------------------------------- */
function startMatch() {
  SoundFX.unlock();
  if (game.isOnline && typeof Online !== 'undefined') {
    Online.cleanup();
  }
  game.isOnline = false;
  game.onlineResults = {};
  game.song = getSongById(saveData.selectedSongId);
  game.charId = saveData.selectedCharId;
  game.mode = saveData.mode;
  game.chanceOn = game.mode === 'chance';
  game.battleMode = saveData.battleMode;
  game.calibrationMs = saveData.calibrationMs;

  resetMatchRuntimeState();
  buildDancersForStage();
  initCrowd();
  buildSongChart(game.song);

  DOM.topSongBadge.textContent =
    game.song.title + ' • ' + game.song.bpm + ' BPM • ' +
    (game.mode === '8k' ? '8 Phím' : (game.mode === 'chance' ? 'Phím Đỏ' : '4 Phím'));
  if (DOM.touchArrows) {
    DOM.touchArrows.classList.toggle('mode-4k', game.mode !== '8k');
  }

  DOM.lobbyOverlay.classList.add('hidden');
  DOM.roomOverlay.classList.add('hidden');
  DOM.alertOverlay.classList.add('hidden');
  DOM.pauseOverlay.classList.add('hidden');
  DOM.resultOverlay.classList.add('hidden');
  document.body.classList.remove('overlay-open');
  if (typeof resizeCanvas === 'function') requestAnimationFrame(resizeCanvas);

  SoundFX.startSong(game.song);
  updateHUD(true);
}

function resetMatchRuntimeState() {
  game.phase = 'playing';
  game.songTime = 0;
  game.songBeat = 0;
  game.lastWholeBeat = -1;
  game.songDurationSec = (game.song.totalMeasures * 4 * 60) / game.song.bpm;
  game.beatPulse = 0;
  game.snarePulse = 0;
  game.cameraZoom = 1;
  game.cameraShake = 0;
  game.screenFlash = 0;

  game.score = 0;
  game.displayScore = 0;
  game.combo = 0;
  game.maxCombo = 0;
  game.perfectChain = 0;
  game.maxPerfectChain = 0;
  game.fever = 0;
  game.feverActive = false;
  game.feverEndBeat = 0;
  game.counts = { PERFECT: 0, GREAT: 0, COOL: 0, BAD: 0, MISS: 0 };
  game.finishHit = 0;

  game.barShake = 0;
  game.barWrongFlash = 0;
  game.barReadyGlow = 0;
  game.barSlideIn = 0;
  game.spaceHitRipple = 0;
  game.judgeBanner.active = false;
  game.hypeBanner.timer = 0;

  game.particles = [];
  game.starbursts = [];
  game.popups = [];
  game.confetti = [];
}

function startOnlineMatch(payload) {
  SoundFX.unlock();
  game.isOnline = true;
  game.onlineResults = {};
  game.song = getSongById(payload.songId);
  game.mode = payload.mode || '4k';
  game.chanceOn = !!payload.chanceOn;
  game.calibrationMs = saveData.calibrationMs;

  resetMatchRuntimeState();
  buildOnlineDancers();
  initCrowd();

  // Reconstruct the exact Host-broadcast shared arrow chart!
  const chart = Array.isArray(payload.chart) ? payload.chart : [];
  const turns = [];
  let finTotal = 0;
  for (let i = 0; i < chart.length; i++) {
    const item = chart[i];
    const m = item.m;
    const isFin = !!item.fin;
    if (isFin) finTotal++;
    const arrows = (item.a || []).map(function (pair) {
      const dir = pair[0];
      const isRev = !!pair[1];
      return {
        dir: dir,
        expectedDir: isRev ? OPPOSITE_DIR[dir] : dir,
        isReverse: isRev,
        done: false,
        popAnim: 0
      };
    });
    turns.push({
      measure: m,
      level: item.lv || 1,
      isFinish: isFin,
      targetBeat: m * 4 + 3,
      activateBeat: (m - 1) * 4 + 3.52,
      arrows: arrows,
      cursor: 0,
      resolved: false,
      resultKind: '',
      aiResolved: true
    });
  }
  game.turns = turns;
  game.turnsTotal = turns.length;
  game.finishTotal = finTotal;
  game.activeTurnIdx = -1;

  DOM.topSongBadge.textContent =
    '🌐 PHÒNG ' + Online.net.roomKey + ' • ' + game.song.title + ' (' + game.song.bpm + ' BPM)';
  if (DOM.touchArrows) {
    DOM.touchArrows.classList.toggle('mode-4k', game.mode !== '8k');
  }

  DOM.lobbyOverlay.classList.add('hidden');
  DOM.roomOverlay.classList.add('hidden');
  DOM.alertOverlay.classList.add('hidden');
  DOM.pauseOverlay.classList.add('hidden');
  DOM.resultOverlay.classList.add('hidden');
  document.body.classList.remove('overlay-open');
  if (typeof resizeCanvas === 'function') requestAnimationFrame(resizeCanvas);

  SoundFX.startSong(game.song);
  updateHUD(true);
}

function pauseMatch() {
  if (game.phase !== 'playing') return;
  if (game.isOnline) {
    showStageToast('🌐 Đang đấu Online — nhạc tiếp tục chạy để giữ đồng bộ!', 2400);
    return;
  }
  game.phase = 'paused';
  SoundFX.pauseSong();
  DOM.pauseSongInfo.textContent =
    'Đang nhảy: ' + game.song.title + ' • ' + game.song.bpm + ' BPM (' + game.song.stageName + ')';
  DOM.pauseOverlay.classList.remove('hidden');
  document.body.classList.add('overlay-open');
}

function resumeMatch() {
  if (game.phase !== 'paused') return;
  game.phase = 'playing';
  DOM.pauseOverlay.classList.add('hidden');
  document.body.classList.remove('overlay-open');
  if (typeof resizeCanvas === 'function') requestAnimationFrame(resizeCanvas);
  SoundFX.resumeSong();
}

function openLobby(preferredTab) {
  SoundFX.stopSong();
  if (game.isOnline && typeof Online !== 'undefined') {
    Online.cleanup();
  }
  game.isOnline = false;
  game.phase = 'lobby';
  if (preferredTab === 'offline' || preferredTab === 'online') {
    game.lobbyTab = preferredTab;
  }
  game.song = getSongById(saveData.selectedSongId);
  game.charId = saveData.selectedCharId;
  game.battleMode = saveData.battleMode;
  buildDancersForStage();
  initCrowd();
  DOM.pauseOverlay.classList.add('hidden');
  DOM.resultOverlay.classList.add('hidden');
  DOM.roomOverlay.classList.add('hidden');
  DOM.alertOverlay.classList.add('hidden');
  DOM.lobbyOverlay.classList.remove('hidden');
  document.body.classList.add('overlay-open');
  if (typeof renderLobbyUI === 'function') renderLobbyUI();
  if (typeof resizeCanvas === 'function') requestAnimationFrame(resizeCanvas);
}

function finishMatch() {
  SoundFX.stopSong();
  game.phase = 'result';
  game.displayScore = game.score;

  // Compute accuracy
  let weighted = 0;
  const keys = ['PERFECT', 'GREAT', 'COOL', 'BAD', 'MISS'];
  let totalJudged = 0;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const cnt = game.counts[k] || 0;
    totalJudged += cnt;
    weighted += cnt * JUDGE_META[k].accuracyWeight;
  }
  const accPct = totalJudged > 0 ? Math.round((weighted / totalJudged) * 100) : 0;
  const rank = computeGrade(accPct, game.counts.MISS || 0, totalJudged);

  // Standings
  const sorted = game.dancers.slice().sort(function (a, b) { return b.score - a.score; });
  let myPlace = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].isPlayer) {
      myPlace = i + 1;
      break;
    }
  }

  // Save best record (only when score > 0 so an all-MISS 0-point run isn't crowned a new best!)
  const prevBest = saveData.best[game.song.id];
  const isNewBest = game.score > 0 && (!prevBest || game.score > prevBest.score);
  if (isNewBest) {
    saveData.best[game.song.id] = {
      score: game.score,
      grade: rank,
      maxCombo: game.maxCombo,
      accuracy: accPct
    };
    persistSaveData();
  }

  // Populate Result Screen
  DOM.resRankStamp.textContent = rank;
  DOM.resRankStamp.className = 'rank-stamp rank-' + rank.toLowerCase();
  if (game.isOnline) {
    DOM.resPlacePill.textContent = myPlace === 1
      ? ('👑 HẠNG #1 PHÒNG ' + Online.net.roomKey + '!')
      : ('🌐 HẠNG #' + myPlace + ' / ' + sorted.length);
  } else {
    DOM.resPlacePill.textContent = game.battleMode === 'battle'
      ? (myPlace === 1 ? '👑 HẠNG #1 SÀN ĐẤU!' : ('🏅 HẠNG #' + myPlace + ' / 3'))
      : '🌟 CHẾ ĐỘ SOLO';
  }

  DOM.resTag.textContent = rank === 'SSS' || rank === 'SS' || rank === 'S'
    ? 'QUẨY CHÁY SÀN XÓM TRỌ!!'
    : 'HOÀN THÀNH BÀI NHẠC!';
  DOM.resSongTitle.textContent = game.song.title.toUpperCase();
  DOM.resScore.textContent = game.score.toLocaleString('vi-VN');
  DOM.resNewBest.classList.toggle('hidden', !isNewBest);
  DOM.resSubLine.textContent =
    'Chính xác: ' + accPct + '% • Max Combo: ' + game.maxCombo + ' • Chuỗi Perfect: x' + game.maxPerfectChain;

  DOM.resPerfect.textContent = String(game.counts.PERFECT);
  DOM.resGreat.textContent = String(game.counts.GREAT);
  DOM.resCool.textContent = String(game.counts.COOL);
  DOM.resBad.textContent = String(game.counts.BAD);
  DOM.resMiss.textContent = String(game.counts.MISS);
  DOM.resFinish.textContent = game.finishHit + '/' + game.finishTotal;

  // Toggle Online Rematch vs Offline Replay buttons
  if (DOM.btnBackToRoom) DOM.btnBackToRoom.classList.toggle('hidden', !game.isOnline);
  if (DOM.btnReplay) DOM.btnReplay.classList.toggle('hidden', game.isOnline);
  if (DOM.btnNextSong) DOM.btnNextSong.classList.toggle('hidden', game.isOnline);

  if (game.isOnline && typeof Online !== 'undefined') {
    Online.sendMatchFinish({
      score: game.score,
      grade: rank,
      accuracy: accPct,
      maxCombo: game.maxCombo,
      finished: true
    });
    renderOnlineResultStandings();
  } else if (game.battleMode === 'battle') {
    const medals = ['🥇', '🥈', '🥉'];
    DOM.resStandings.innerHTML = sorted.map(function (d, idx) {
      return (
        '<div class="standing-row' + (d.isPlayer ? ' is-me' : '') + '">' +
          '<span>' + medals[idx] + ' ' + d.name + '</span>' +
          '<span class="standing-score">' + d.score.toLocaleString('vi-VN') + ' điểm</span>' +
        '</div>'
      );
    }).join('');
    DOM.resStandings.style.display = 'flex';
  } else {
    DOM.resStandings.style.display = 'none';
  }

  spawnConfettiBurst(60);
  SoundFX.playResultFanfare(rank);
  DOM.resultOverlay.classList.remove('hidden');
  document.body.classList.add('overlay-open');
  updateHUD(true);
}

function renderOnlineResultStandings() {
  if (!game.isOnline) return;
  const sorted = game.dancers.slice().sort(function (a, b) { return b.score - a.score; });
  const medals = ['🥇', '🥈', '🥉'];
  let myPlace = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].isPlayer) { myPlace = i + 1; break; }
  }
  DOM.resPlacePill.textContent = myPlace === 1
    ? ('👑 HẠNG #1 PHÒNG ' + Online.net.roomKey + '!')
    : ('🌐 HẠNG #' + myPlace + ' / ' + sorted.length);

  DOM.resStandings.innerHTML = sorted.map(function (d, idx) {
    const r = game.onlineResults[d.netSlot];
    const tag = r && r.finished
      ? ('Hạng ' + r.grade + ' • ' + r.accuracy + '%')
      : '⏳ Đang về đích...';
    return (
      '<div class="standing-row' + (d.isPlayer ? ' is-me' : '') + '">' +
        '<span>' + (medals[idx] || '🏅') + ' ' + d.name + '</span>' +
        '<span class="standing-score">' + d.score.toLocaleString('vi-VN') + 'đ (' + tag + ')</span>' +
      '</div>'
    );
  }).join('');
  DOM.resStandings.style.display = 'flex';
}

/* -------------------------------------------------------------------------
   MAIN 60FPS UPDATE LOOP
   ------------------------------------------------------------------------- */
function updateGame(dt) {
  game.worldTime += dt;

  // Lobby / Waiting Room / Result idle groove preview!
  if (game.phase === 'lobby' || game.phase === 'room' || game.phase === 'result') {
    const previewBpm = (game.song && game.song.bpm) ? game.song.bpm : 114;
    game.songBeat = (game.worldTime * previewBpm) / 60;
    const wb = Math.floor(game.songBeat);
    if (wb !== game.lastWholeBeat) {
      game.lastWholeBeat = wb;
      game.beatPulse = 1;
      if (wb % 2 === 1) game.snarePulse = 1;
    }
    updateVisualDecay(dt);
    updateParticlesAndFX(dt);
    updateDancers(dt);
    return;
  }

  if (game.phase !== 'playing') return;

  // Sample-accurate song clock!
  const beatDur = 60 / game.song.bpm;
  game.songTime = Math.max(0, SoundFX.getSongTime());
  game.songBeat = game.songTime / beatDur;

  // Beat pulse detection
  const wholeBeat = Math.floor(game.songBeat);
  if (wholeBeat !== game.lastWholeBeat) {
    game.lastWholeBeat = wholeBeat;
    game.beatPulse = 1;
    const bInBar = ((wholeBeat % 4) + 4) % 4;
    if (bInBar === 1 || bInBar === 3) {
      game.snarePulse = 1;
    }

    // Count-in intro beats (Measure 0: beats 0, 1, 2, 3)
    if (wholeBeat === 0) showHypeBanner('3', 'CHUẨN BỊ LÊN SÀN!', '#38e8ff');
    else if (wholeBeat === 1) showHypeBanner('2', 'BẤM MŨI TÊN THEO NHỊP!', '#4ade80');
    else if (wholeBeat === 2) showHypeBanner('1', 'CANH SPACE VÙNG ★!', '#ffe600');
    else if (wholeBeat === 3) showHypeBanner('QUẨY LÊN!!', game.song.title.toUpperCase(), '#ff3d8b');
  }

  // Fever end check
  if (game.feverActive && game.songBeat >= game.feverEndBeat) {
    game.feverActive = false;
    game.fever = 0;
  }

  // Activate next Audition turn when beat enters lead-in window
  const nextIdx = game.activeTurnIdx + 1;
  if (nextIdx < game.turns.length && game.songBeat >= game.turns[nextIdx].activateBeat) {
    // Ensure previous turn's AI rivals & unresolved player state settle cleanly even after a frame hitch
    if (game.activeTurnIdx >= 0) {
      const prevTurn = game.turns[game.activeTurnIdx];
      if (!prevTurn.aiResolved) resolveRivalsForTurn(prevTurn);
      if (!prevTurn.resolved) resolvePlayerTurn(prevTurn, 'MISS', 'QUÁ GIỜ!');
    }
    game.activeTurnIdx = nextIdx;
    game.barSlideIn = 1;
    game.barReadyGlow = 0;
    const newTurn = game.turns[nextIdx];
    if (newTurn.isFinish) {
      showHypeBanner('★ FINISH MOVE!! ★', 'CHỐT MÀN CỰC ĐỈNH • ĐIỂM x2.2!', '#ffe600');
      game.screenFlash = 0.28;
      game.screenFlashColor = '#fde047';
    }
    updateHUD(false);
  }

  // Evaluate active turn expiration (auto-miss when Beat Ball passes sweet spot + 265ms)
  if (game.activeTurnIdx >= 0) {
    const curTurn = game.turns[game.activeTurnIdx];
    const targetSec = curTurn.targetBeat * beatDur;
    const effectiveTime = game.songTime - game.calibrationMs / 1000;

    // Trigger AI rival judgements right on exact Beat 4!
    if (!curTurn.aiResolved && game.songTime >= targetSec) {
      resolveRivalsForTurn(curTurn);
    }

    const win = getActiveTimingWindows();
    if (!curTurn.resolved && effectiveTime > targetSec + (win.BAD + 18) / 1000) {
      resolvePlayerTurn(curTurn, 'MISS', curTurn.cursor < curTurn.arrows.length ? 'CHƯA BẤM XONG!' : 'QUÊN BẤM SPACE!');
    }
  }

  // Smooth rolling display score
  if (game.displayScore < game.score) {
    const diff = game.score - game.displayScore;
    game.displayScore += Math.max(diff * Math.min(1, dt * 14), Math.min(diff, 220));
    if (game.score - game.displayScore < 2) game.displayScore = game.score;
  }

  updateVisualDecay(dt);
  updateDancers(dt);
  updateParticlesAndFX(dt);
  updateHUD(false);

  // Check song end (give 0.65s tail after last beat so finale fireworks shine!)
  if (game.songTime >= game.songDurationSec + 0.55) {
    finishMatch();
  }
}

function updateVisualDecay(dt) {
  game.beatPulse = Math.max(0, game.beatPulse - dt * 4.8);
  game.snarePulse = Math.max(0, game.snarePulse - dt * 5.2);
  game.cameraZoom += (1 - game.cameraZoom) * Math.min(1, dt * 7.5);
  game.cameraShake = Math.max(0, game.cameraShake - dt * 32);
  game.screenFlash = Math.max(0, game.screenFlash - dt * 2.4);

  game.barShake = Math.max(0, game.barShake - dt * 5.5);
  game.barWrongFlash = Math.max(0, game.barWrongFlash - dt * 4.2);
  game.barSlideIn = Math.max(0, game.barSlideIn - dt * 6.0);
  game.spaceHitRipple = Math.max(0, game.spaceHitRipple - dt * 3.2);

  if (game.activeTurnIdx >= 0) {
    const turn = game.turns[game.activeTurnIdx];
    for (let i = 0; i < turn.arrows.length; i++) {
      if (turn.arrows[i].popAnim > 0) {
        turn.arrows[i].popAnim = Math.max(0, turn.arrows[i].popAnim - dt * 5.5);
      }
    }
  }

  if (game.judgeBanner.active) {
    game.judgeBanner.timer -= dt;
    if (game.judgeBanner.timer <= 0) game.judgeBanner.active = false;
  }
  if (game.hypeBanner.timer > 0) {
    game.hypeBanner.timer = Math.max(0, game.hypeBanner.timer - dt);
  }
}

function updateDancers(dt) {
  for (let i = 0; i < game.dancers.length; i++) {
    const d = game.dancers[i];
    d.moveTimer += dt;
    if (d.move !== 'idle' && d.moveTimer >= d.moveDur) {
      d.move = 'idle';
      d.moveTimer = 0;
    }
    if (d.moodTimer > 0) {
      d.moodTimer = Math.max(0, d.moodTimer - dt);
      if (d.moodTimer === 0) d.mood = game.feverActive ? 'fever' : 'happy';
    }
    d.auraAlpha = Math.max(game.feverActive && d.isPlayer ? 0.85 : 0, d.auraAlpha - dt * 1.1);
    if (d.miniJudge.timer > 0) {
      d.miniJudge.timer = Math.max(0, d.miniJudge.timer - dt);
    }

    // Natural eye blink
    d.blinkTimer -= dt;
    if (d.blinkTimer <= 0) {
      if (d.blinking) {
        d.blinking = false;
        d.blinkTimer = randRange(2.0, 4.6);
      } else {
        d.blinking = true;
        d.blinkTimer = 0.11;
      }
    }

    // Comic flying Yellow Dép Tông Lào on miss
    if (d.slipperFlying) {
      const s = d.slipperFlying;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 560 * dt;
      s.rot += s.vrot * dt;
      if (s.y > 140) d.slipperFlying = null;
    }
  }
}

function updateParticlesAndFX(dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      game.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
  }

  for (let i = game.confetti.length - 1; i >= 0; i--) {
    const cf = game.confetti[i];
    cf.life += dt;
    if (cf.life >= cf.maxLife) {
      game.confetti.splice(i, 1);
      continue;
    }
    cf.x += cf.vx * dt;
    cf.y += cf.vy * dt;
    cf.vy += 290 * dt;
    cf.vx *= 0.985;
    cf.rot += cf.vrot * dt;
  }

  for (let i = game.starbursts.length - 1; i >= 0; i--) {
    const sb = game.starbursts[i];
    sb.life += dt;
    if (sb.life >= sb.maxLife) {
      game.starbursts.splice(i, 1);
    }
  }

  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pp = game.popups[i];
    pp.life += dt;
    if (pp.life >= pp.maxLife) {
      game.popups.splice(i, 1);
      continue;
    }
    pp.y += pp.vy * dt;
    pp.vy *= 0.95;
  }
}
