'use strict';

/* =======================================================================
   STAGE LOADING, FX SPAWNERS, JUMP KING PHYSICS & ANIMATION STATE MACHINE
   ======================================================================= */
function initStageDecor(stage) {
  game.bgClouds = [];
  for (let i = 0; i < 14; i++) {
    game.bgClouds.push({
      x: Math.random() * WORLD_W,
      y: -Math.random() * stage.heightPx - 60,
      s: 0.65 + Math.random() * 0.85,
      spd: 8 + Math.random() * 14
    });
  }
  game.bgStars = [];
  for (let i = 0; i < 65; i++) {
    game.bgStars.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * VIEW_H,
      r: 0.9 + Math.random() * 1.8,
      tw: Math.random() * Math.PI * 2
    });
  }
  game.bgRain = [];
  for (let i = 0; i < 42; i++) {
    game.bgRain.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * VIEW_H,
      len: 10 + Math.random() * 12,
      spd: 360 + Math.random() * 200
    });
  }
  game.bgWindStreaks = [];
  for (let i = 0; i < 22; i++) {
    game.bgWindStreaks.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * VIEW_H,
      len: 36 + Math.random() * 58,
      spd: 1.0 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function resetPlayerForStage(stage) {
  if (stage.id === 1 || stage.id === 3 || stage.id === 5) {
    player.x = 240;
    player.facing = 1;
  } else {
    player.x = 340;
    player.facing = -1;
  }
  player.y = 0;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.groundType = 'normal';
  player.onSlope = null;
  player.charging = false;
  player.chargeTime = 0;
  player.chargeDir = 0;
  player.fallStartY = 0;
  player.fallDist = 0;
  player.playedWhistle = false;
  player.animState = 'idle';
  player.stateTimer = 0;
  player.walkPhase = 0;
  player.stunTimer = 0;
  player.bonkTimer = 0;
  player.bonkDir = 0;
  player.landTimer = 0;
  player.landType = 'none';
  player.sx = 1;
  player.sy = 1;
  player.svx = 0;
  player.svy = 0;
  player.tumbleAngle = 0;
  player.bumpTimer = 0;
  player.crownLoose = false;

  const cx = player.x + PW * 0.5;
  const neckY = player.y - PH + 16;
  for (let i = 0; i < player.scarf.length; i++) {
    player.scarf[i].x = cx - player.facing * i * 4;
    player.scarf[i].y = neckY + i * 1.2;
  }
}

function startStage(idx) {
  game.stageIdx = idx;
  game.selectedMenuIdx = idx;
  saveData.lastStage = idx;
  writeSave(saveData);

  const stage = STAGES[idx];
  game.elapsed = 0;
  game.jumps = 0;
  game.splats = 0;
  game.bestAltPx = 0;
  game.shakeTimer = 0;
  game.shakeMag = 0;
  game.hitstop = 0;
  game.victoryTimer = 0;
  game.currentWind = 0;
  particles.length = 0;
  starbursts.length = 0;

  initStageDecor(stage);
  resetPlayerForStage(stage);

  game.cameraY = -VIEW_H + 54;
  game.mode = 'playing';

  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  clearOverlay.classList.add('hidden');

  game.hudCache.stage = '';
  game.hudCache.alt = '';
  game.hudCache.wind = '';
  game.hudCache.jumps = -1;
  game.hudCache.splats = -1;
  game.hudCache.sec = -1;
  hudWindPill.style.display = stage.windZones.length > 0 ? 'inline-flex' : 'none';
  updateHUD(true);
}

// FX Spawners
function spawnParticle(p) {
  if (particles.length >= MAX_PARTICLES) particles.shift();
  particles.push(p);
}

function spawnDustBurst(x, y, count, speedMul, color) {
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * Math.random();
    const spd = (35 + Math.random() * 115) * (speedMul || 1);
    spawnParticle({
      x: x + (Math.random() - 0.5) * 16,
      y: y - Math.random() * 4,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd * 0.7 - 15,
      r: 3 + Math.random() * 4.5,
      life: 0.28 + Math.random() * 0.25,
      maxLife: 0.53,
      color: color || '#fff8e1',
      gravity: 260,
      kind: 'dust'
    });
  }
}

function spawnSplatDebris(x, y) {
  spawnParticle({
    x, y: y - 2, vx: 0, vy: 0, r: 8, maxR: 54,
    life: 0.32, maxLife: 0.32, color: '#fde047', gravity: 0, kind: 'ring'
  });
  spawnDustBurst(x, y, 16, 1.45, '#fef3c7');
  for (let i = 0; i < 8; i++) {
    spawnParticle({
      x: x + (Math.random() - 0.5) * 18,
      y: y - 4,
      vx: (Math.random() - 0.5) * 260,
      vy: -130 - Math.random() * 170,
      r: 2.5 + Math.random() * 2.5,
      life: 0.55 + Math.random() * 0.25,
      maxLife: 0.8,
      color: i % 2 === 0 ? '#94a3b8' : '#d97706',
      gravity: 780,
      kind: 'rock'
    });
  }
}

function spawnSweat(x, y, dirX) {
  spawnParticle({
    x, y,
    vx: (dirX || (Math.random() - 0.5) * 2) * (55 + Math.random() * 55),
    vy: -90 - Math.random() * 70,
    r: 3.2,
    life: 0.36,
    maxLife: 0.36,
    color: '#38bdf8',
    gravity: 480,
    kind: 'sweat'
  });
}

function spawnBonkSparks(x, y) {
  for (let i = 0; i < 9; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 70 + Math.random() * 120;
    spawnParticle({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 2.6 + Math.random() * 2.2,
      life: 0.26 + Math.random() * 0.14,
      maxLife: 0.4,
      color: i % 2 === 0 ? '#ffe600' : '#ff6b2b',
      gravity: 160,
      kind: 'spark'
    });
  }
}

function spawnFirework(x, y) {
  const cols = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80', '#fb923c', '#e879f9'];
  const c = cols[Math.floor(Math.random() * cols.length)];
  for (let i = 0; i < 16; i++) {
    const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
    const spd = 80 + Math.random() * 150;
    spawnParticle({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 30,
      r: 3 + Math.random() * 2.5,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      color: c,
      gravity: 240,
      kind: 'confetti'
    });
  }
}

function spawnStarburst(x, y, text, scale) {
  if (starbursts.length >= MAX_STARBURSTS) starbursts.shift();
  starbursts.push({
    x, y, text,
    scale: scale || 1,
    life: 0.72,
    maxLife: 0.72,
    rot: (Math.random() - 0.5) * 0.28
  });
}

function triggerShake(mag, dur) {
  if (mag > game.shakeMag) game.shakeMag = mag;
  if (dur > game.shakeTimer) game.shakeTimer = dur;
}

// Wind force calculation
function getWindAt(y, t) {
  const stage = STAGES[game.stageIdx];
  for (let i = 0; i < stage.windZones.length; i++) {
    const z = stage.windZones[i];
    if (y <= z.yBottom && y >= z.yTop) {
      const raw = Math.sin((t * Math.PI * 2) / z.period + z.phase);
      const shaped = Math.abs(raw) < 0.22 ? 0 : Math.sign(raw) * ((Math.abs(raw) - 0.22) / 0.78);
      return shaped * z.maxForce;
    }
  }
  return 0;
}

function slopeSurfaceY(p, cx) {
  const u = Math.max(0, Math.min(1, (cx - p.x) / p.w));
  return p.type === 'slopeL'
    ? p.y + p.h * (1 - u)
    : p.y + p.h * u;
}

function applyLinearDrag(v, amount) {
  if (Math.abs(v) <= amount) return 0;
  return v - Math.sign(v) * amount;
}

function launchJump() {
  const ratio = Math.max(0, Math.min(1, (player.chargeTime - MIN_CHARGE_TIME) / (MAX_CHARGE_TIME - MIN_CHARGE_TIME)));
  const effRatio = Math.max(0.14, ratio);

  const dir = isLeft() && !isRight() ? -1 : (isRight() && !isLeft() ? 1 : 0);
  if (dir !== 0) player.facing = dir;

  player.vy = -(MIN_JUMP_VY + effRatio * (MAX_JUMP_VY - MIN_JUMP_VY));
  player.vx = dir === 0 ? 0 : dir * (MIN_JUMP_VX + effRatio * (MAX_JUMP_VX - MIN_JUMP_VX));

  player.grounded = false;
  player.onSlope = null;
  player.charging = false;
  player.chargeTime = 0;
  player.fallStartY = player.y;
  player.fallDist = 0;
  player.playedWhistle = false;
  player.landTimer = 0;
  player.landType = 'none';
  player.animState = 'takeoff';
  player.stateTimer = 0;

  player.sx = 0.72;
  player.sy = 1.34;
  player.svx = 0;
  player.svy = 0;

  game.jumps++;
  audio.playJump(effRatio);
  spawnDustBurst(player.x + PW * 0.5, player.y, 7 + Math.round(effRatio * 7), 0.8 + effRatio * 0.65, '#fffbeb');
}

function handleLanding(landY, platType) {
  const wasAirborne = !player.grounded;
  player.y = landY;
  player.vy = 0;
  player.grounded = true;
  player.groundType = platType;
  player.onSlope = null;
  player.tumbleAngle = 0;

  if (!wasAirborne) return;

  const drop = Math.max(0, landY - player.fallStartY);
  player.fallDist = 0;
  player.playedWhistle = false;

  if (platType === 'goal') {
    player.vx = 0;
    triggerStageClear();
    return;
  }

  if (platType === 'ice') {
    player.vx *= 0.82;
  } else {
    player.vx = 0;
  }

  if (drop >= SPLAT_FALL_DIST) {
    game.splats++;
    player.stunTimer = player.splatDuration;
    player.landType = 'splat';
    player.landTimer = player.splatDuration;
    player.animState = 'splat';
    player.stateTimer = 0;
    player.bumpTimer = 3.2;
    player.sx = 1.52;
    player.sy = 0.42;
    player.vx = platType === 'ice' ? player.vx * 0.6 : 0;

    player.crownLoose = true;
    player.crownX = player.x + PW * 0.5;
    player.crownY = player.y - 24;
    player.crownVx = (player.facing * 55) + (Math.random() - 0.5) * 40;
    player.crownVy = -195;
    player.crownAngle = 0;
    player.crownSpin = player.facing * 9;

    game.hitstop = 0.055;
    const shakeStrength = Math.min(11, 5 + (drop - SPLAT_FALL_DIST) * 0.014);
    triggerShake(shakeStrength, 0.34);
    spawnSplatDebris(player.x + PW * 0.5, landY);
    const word = SPLAT_WORDS[Math.floor(Math.random() * SPLAT_WORDS.length)];
    spawnStarburst(player.x + PW * 0.5, landY - 34, word, 1.15);
    audio.playSplat();
  } else if (drop >= HEAVY_FALL_DIST) {
    player.stunTimer = 0.17;
    player.landType = 'heavy';
    player.landTimer = 0.28;
    player.animState = 'land_heavy';
    player.stateTimer = 0;
    player.sx = 1.32;
    player.sy = 0.68;
    triggerShake(2.8, 0.12);
    spawnDustBurst(player.x + PW * 0.5, landY, 9, 1.0, '#fef3c7');
    audio.playLand(true);
  } else {
    player.landType = 'soft';
    player.landTimer = 0.13;
    player.animState = 'land_soft';
    player.stateTimer = 0;
    player.sx = 1.22;
    player.sy = 0.80;
    if (drop > 28) {
      spawnDustBurst(player.x + PW * 0.5, landY, 4, 0.55, '#fffbeb');
      audio.playLand(false);
    }
  }
}

function triggerStageClear() {
  game.mode = 'victory_anim';
  game.victoryTimer = 1.45;
  player.animState = 'victory';
  player.stateTimer = 0;
  player.charging = false;
  player.stunTimer = 0;
  player.vx = 0;
  player.vy = 0;
  audio.playVictory();
  const cx = player.x + PW * 0.5;
  spawnFirework(cx - 80, player.y - 90);
  spawnFirework(cx + 80, player.y - 110);
  spawnFirework(cx, player.y - 140);
  spawnStarburst(cx, player.y - 68, 'LÊN ĐỈNH!!', 1.25);
}

function finishClearModal() {
  game.mode = 'clear';
  const stage = STAGES[game.stageIdx];
  const t = stage.starTargets;
  let stars = 1;
  if (game.jumps <= t.jumps3 && game.splats <= t.splats3) stars = 3;
  else if (game.jumps <= t.jumps2 && game.splats <= t.splats2) stars = 2;

  const prev = saveData.stages[stage.id] || { cleared: false, stars: 0, bestTime: Infinity, bestJumps: Infinity };
  saveData.stages[stage.id] = {
    cleared: true,
    stars: Math.max(prev.stars || 0, stars),
    bestTime: Math.min(prev.bestTime || Infinity, game.elapsed),
    bestJumps: Math.min(prev.bestJumps || Infinity, game.jumps)
  };
  writeSave(saveData);

  const isFinal = game.stageIdx === STAGES.length - 1;
  clearTag.textContent = isFinal ? 'PHÁ ĐẢO TOÀN BỘ 5 MÀN!!' : `QUA MÀN ${stage.id} / 5 THÀNH CÔNG!`;
  clearHeading.textContent = isFinal ? '👑 CHÍNH THỨC LÊN NGÔI VUA NHẢY!' : `🎉 CHINH PHỤC ${stage.name.toUpperCase()}!`;
  clearStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  clearSub.textContent = isFinal
    ? 'Bạn đã chinh phục trọn vẹn 5 đỉnh cao xóm trọ chuẩn phong cách Jump King!'
    : `Đạt đỉnh ${stage.meters}m (${stage.goalLabel})! Sẵn sàng leo tiếp màn cao hơn chưa?`;

  statTime.textContent = formatTime(game.elapsed);
  statJumps.textContent = String(game.jumps);
  statSplats.textContent = String(game.splats);

  btnNextStage.style.display = isFinal ? 'none' : 'inline-flex';
  clearOverlay.classList.remove('hidden');
}

function onWallBounce(reboundDir, wallX) {
  const reboundSpd = Math.max(78, Math.abs(player.vx) * WALL_BOUNCE_FACTOR);
  player.vx = reboundDir * reboundSpd;
  player.facing = reboundDir;
  player.bonkTimer = 0.24;
  player.bonkDir = -reboundDir;
  player.sx = 0.70;
  player.sy = 1.24;
  triggerShake(3.0, 0.12);
  spawnBonkSparks(wallX, player.y - PH * 0.55);
  spawnStarburst(wallX + reboundDir * 14, player.y - PH - 6, BONK_WORDS[Math.floor(Math.random() * BONK_WORDS.length)], 0.8);
  audio.playWallBonk(false);
}

function stepPhysics(dt) {
  const stage = STAGES[game.stageIdx];
  const plats = stage.platforms;

  game.currentWind = getWindAt(player.y - PH * 0.5, game.worldTime);

  if (player.stunTimer > 0) player.stunTimer = Math.max(0, player.stunTimer - dt);
  if (player.bonkTimer > 0) player.bonkTimer = Math.max(0, player.bonkTimer - dt);
  if (player.landTimer > 0) player.landTimer = Math.max(0, player.landTimer - dt);
  if (player.bumpTimer > 0) player.bumpTimer = Math.max(0, player.bumpTimer - dt);

  // 1. Input & grounded/slope/air state
  if (player.grounded && !player.onSlope) {
    if (player.stunTimer > 0) {
      player.vx = player.groundType === 'ice' ? applyLinearDrag(player.vx, ICE_DRAG * 1.6 * dt) : 0;
      player.charging = false;
      player.chargeTime = 0;
    } else if (player.charging) {
      player.vx = player.groundType === 'ice' ? applyLinearDrag(player.vx, ICE_DRAG * 1.15 * dt) : 0;
      const aim = isLeft() && !isRight() ? -1 : (isRight() && !isLeft() ? 1 : 0);
      player.chargeDir = aim;
      if (aim !== 0) player.facing = aim;

      player.chargeTime += dt;
      const ratio = Math.min(1, player.chargeTime / MAX_CHARGE_TIME);
      audio.playChargeTick(ratio);

      if (ratio > 0.65 && Math.random() < dt * 11) {
        spawnSweat(player.x + PW * 0.5 + (Math.random() - 0.5) * 14, player.y - PH + 6, (Math.random() - 0.5) * 2);
      }

      if (!isJump() || player.chargeTime >= MAX_CHARGE_TIME) {
        launchJump();
      }
    } else if (isJump()) {
      player.charging = true;
      player.chargeTime = 0;
      player.chargeDir = isLeft() && !isRight() ? -1 : (isRight() && !isLeft() ? 1 : 0);
      if (player.chargeDir !== 0) player.facing = player.chargeDir;
      if (player.groundType !== 'ice') player.vx = 0;
    } else {
      const moveDir = (isRight() ? 1 : 0) - (isLeft() ? 1 : 0);
      if (moveDir !== 0) {
        player.facing = moveDir;
        if (player.groundType === 'ice') {
          player.vx += moveDir * ICE_ACCEL * dt;
          if (Math.abs(player.vx) > WALK_SPEED * 1.15) {
            player.vx = Math.sign(player.vx) * WALK_SPEED * 1.15;
          }
        } else {
          player.vx = moveDir * WALK_SPEED;
        }
        player.walkPhase += dt * 13.5;
        audio.playStep(player.groundType === 'ice');
        if (Math.random() < dt * 6) {
          spawnDustBurst(player.x + PW * 0.5 - moveDir * 6, player.y, 1, 0.35, player.groundType === 'ice' ? '#bae6fd' : '#f1f5f9');
        }
      } else {
        player.vx = player.groundType === 'ice' ? applyLinearDrag(player.vx, ICE_DRAG * dt) : 0;
      }
    }
  } else if (player.onSlope) {
    const sl = player.onSlope;
    const slideDir = sl.type === 'slopeL' ? -1 : 1;
    player.facing = slideDir;
    player.charging = false;
    player.chargeTime = 0;
    player.vx += slideDir * 620 * dt;
    if (Math.abs(player.vx) > 310) player.vx = slideDir * 310;
    audio.playSlide();
    if (Math.random() < dt * 18) {
      spawnDustBurst(player.x + PW * 0.5, player.y, 1, 0.6, '#fde047');
    }
  } else {
    player.vy = Math.min(MAX_FALL_VY, player.vy + GRAVITY * dt);
    if (game.currentWind !== 0) {
      player.vx = Math.max(-440, Math.min(440, player.vx + game.currentWind * dt));
    }
    if (player.vy <= 0) {
      player.fallStartY = player.y;
      player.fallDist = 0;
    } else {
      player.fallDist = Math.max(0, player.y - player.fallStartY);
      if (player.fallDist >= PANIC_FALL_DIST && player.vy > 440 && !player.playedWhistle) {
        player.playedWhistle = true;
        audio.playFallWhistle();
      }
    }
  }

  // 2. Horizontal movement & solid wall collision
  const prevX = player.x;
  const prevY = player.y;
  player.x += player.vx * dt;

  if (player.x < WALL_L) {
    player.x = WALL_L;
    if (!player.grounded && !player.onSlope && player.vx < -25) onWallBounce(1, WALL_L);
    else player.vx = 0;
  } else if (player.x + PW > WALL_R) {
    player.x = WALL_R - PW;
    if (!player.grounded && !player.onSlope && player.vx > 25) onWallBounce(-1, WALL_R);
    else player.vx = 0;
  }

  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (p.type === 'slopeL' || p.type === 'slopeR') continue;
    if (player.y > p.y + 3 && (player.y - PH) < (p.y + p.h - 2)) {
      if (player.x + PW > p.x && player.x < p.x + p.w) {
        if (player.vx > 0 && prevX + PW <= p.x + 6) {
          player.x = p.x - PW;
          if (!player.grounded && !player.onSlope && player.vx > 25) onWallBounce(-1, p.x);
          else player.vx = 0;
        } else if (player.vx < 0 && prevX >= p.x + p.w - 6) {
          player.x = p.x + p.w;
          if (!player.grounded && !player.onSlope && player.vx < -25) onWallBounce(1, p.x + p.w);
          else player.vx = 0;
        }
      }
    }
  }

  // 3. Vertical movement & floor / ceiling / slope resolution
  if (player.onSlope) {
    const sl = player.onSlope;
    const cx = player.x + PW * 0.5;
    if (cx < sl.x - 2 || cx > sl.x + sl.w + 2) {
      player.onSlope = null;
      player.grounded = false;
      player.vy = 110;
      player.fallStartY = player.y;
    } else {
      player.y = slopeSurfaceY(sl, cx);
      player.vy = 0;
      player.fallStartY = player.y;
    }
  } else {
    player.y += player.vy * dt;
    let landed = false;

    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (p.type === 'slopeL' || p.type === 'slopeR') continue;
      if (player.x + PW > p.x + 1 && player.x < p.x + p.w - 1) {
        if (player.vy >= 0 && prevY <= p.y + 6 && player.y >= p.y) {
          handleLanding(p.y, p.type);
          landed = true;
          break;
        }
        if (player.vy < 0 && (prevY - PH) >= (p.y + p.h - 6) && (player.y - PH) <= (p.y + p.h)) {
          player.y = p.y + p.h + PH;
          player.vy = Math.max(95, Math.abs(player.vy) * CEIL_BOUNCE_FACTOR);
          player.vx *= 0.84;
          player.fallStartY = player.y;
          player.bonkTimer = 0.24;
          player.bonkDir = 2;
          player.bumpTimer = 1.6;
          player.sx = 1.32;
          player.sy = 0.72;
          triggerShake(3.2, 0.14);
          spawnBonkSparks(player.x + PW * 0.5, p.y + p.h);
          spawnStarburst(player.x + PW * 0.5, p.y + p.h - 8, CEIL_WORDS[Math.floor(Math.random() * CEIL_WORDS.length)], 0.85);
          audio.playWallBonk(true);
          break;
        }
      }
    }

    if (!landed && player.vy >= 0) {
      const cx = player.x + PW * 0.5;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (p.type !== 'slopeL' && p.type !== 'slopeR') continue;
        if (cx >= p.x && cx <= p.x + p.w) {
          const surfY = slopeSurfaceY(p, cx);
          if (prevY <= surfY + 12 && player.y >= surfY) {
            player.y = surfY;
            player.vy = 0;
            player.grounded = false;
            player.onSlope = p;
            player.charging = false;
            player.chargeTime = 0;
            player.fallStartY = surfY;
            player.playedWhistle = false;
            const sdir = p.type === 'slopeL' ? -1 : 1;
            player.vx = sdir * Math.max(120, Math.abs(player.vx) * 0.65);
            audio.playSlide();
            spawnDustBurst(cx, surfY, 5, 0.7, '#fde047');
            landed = true;
            break;
          }
        }
      }
    }

    if (player.grounded && !landed) {
      let stillOnFloor = false;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (p.type === 'slopeL' || p.type === 'slopeR') continue;
        if (player.x + PW > p.x + 1 && player.x < p.x + p.w - 1 && Math.abs(player.y - p.y) <= 3) {
          stillOnFloor = true;
          player.groundType = p.type;
          player.y = p.y;
          break;
        }
      }
      if (!stillOnFloor) {
        player.grounded = false;
        player.charging = false;
        player.chargeTime = 0;
        player.fallStartY = player.y;
        player.fallDist = 0;
        player.playedWhistle = false;
      }
    }
  }

  if (player.y > 0) handleLanding(0, 'normal');

  const alt = Math.max(0, -player.y);
  if (alt > game.bestAltPx) game.bestAltPx = alt;
}

// Animation State Machine, Spring Squash/Stretch, Scarf & Loose Crown
function updateAnimation(dt) {
  player.stateTimer += dt;

  player.blinkTimer -= dt;
  if (player.blinkTimer <= 0) {
    if (player.blinking) {
      player.blinking = false;
      player.blinkTimer = 1.9 + Math.random() * 2.4;
    } else {
      player.blinking = true;
      player.blinkTimer = 0.11;
    }
  }

  if (game.mode === 'victory_anim' || game.mode === 'clear') {
    player.animState = 'victory';
  } else if (player.onSlope) {
    player.animState = 'slope_slide';
  } else if (player.grounded) {
    if (player.landType === 'splat' && player.stunTimer > 0) {
      player.animState = player.stunTimer < 0.28 ? 'recover' : 'splat';
    } else if (player.landType === 'heavy' && player.landTimer > 0) {
      player.animState = 'land_heavy';
    } else if (player.charging) {
      player.animState = 'charge';
    } else if (player.landType === 'soft' && player.landTimer > 0) {
      player.animState = 'land_soft';
    } else if (Math.abs(player.vx) > 8) {
      player.animState = 'walk';
    } else {
      player.animState = 'idle';
    }
  } else {
    if (player.bonkTimer > 0) {
      player.animState = 'wall_bonk';
    } else if (player.vy < -115) {
      player.animState = player.stateTimer < 0.08 && player.animState === 'takeoff' ? 'takeoff' : 'jump_rise';
    } else if (Math.abs(player.vy) <= 115) {
      player.animState = 'apex';
    } else if (player.fallDist >= TUMBLE_FALL_DIST && player.vy > 680) {
      player.animState = 'fall_tumble';
      player.tumbleAngle += dt * (player.vx >= 0 ? 11.5 : -11.5);
      if (Math.random() < dt * 16) {
        spawnSweat(player.x + PW * 0.5 + (Math.random() - 0.5) * 16, player.y - PH * 0.5, (Math.random() - 0.5) * 2);
      }
    } else if (player.fallDist >= PANIC_FALL_DIST && player.vy > 430) {
      player.animState = 'fall_panic';
      player.tumbleAngle *= 0.85;
      if (Math.random() < dt * 10) {
        spawnSweat(player.x + PW * 0.5 + (Math.random() - 0.5) * 16, player.y - PH + 4, (Math.random() - 0.5) * 1.8);
      }
    } else {
      player.animState = 'fall_normal';
      player.tumbleAngle *= 0.85;
    }
  }

  let tsx = 1, tsy = 1;
  if (player.animState === 'charge') {
    const r = Math.min(1, player.chargeTime / MAX_CHARGE_TIME);
    tsx = 1 + r * 0.26;
    tsy = 1 - r * 0.34;
  } else if (player.animState === 'jump_rise' || player.animState === 'takeoff') {
    const stretch = Math.min(0.22, Math.abs(player.vy) / 3600);
    tsx = 1 - stretch * 0.7;
    tsy = 1 + stretch;
  } else if (player.animState === 'apex') {
    tsx = 1.07;
    tsy = 0.93;
  } else if (player.animState === 'fall_normal' || player.animState === 'fall_panic') {
    const stretch = Math.min(0.18, player.vy / 4600);
    tsx = 1 - stretch * 0.6;
    tsy = 1 + stretch;
  } else if (player.animState === 'splat') {
    tsx = 1.15;
    tsy = 0.82;
  }

  const k = 240, damp = 18;
  player.svx += ((tsx - player.sx) * k - player.svx * damp) * dt;
  player.svy += ((tsy - player.sy) * k - player.svy * damp) * dt;
  player.sx += player.svx * dt;
  player.sy += player.svy * dt;

  // Loose bouncing crown during splat & recovery
  if (player.crownLoose) {
    if (player.animState === 'recover') {
      const targetX = player.x + PW * 0.5;
      const targetY = player.y - PH - 2;
      player.crownX += (targetX - player.crownX) * Math.min(1, dt * 14);
      player.crownY += (targetY - player.crownY) * Math.min(1, dt * 14);
      player.crownAngle *= 0.82;
      if (Math.hypot(targetX - player.crownX, targetY - player.crownY) < 6) {
        player.crownLoose = false;
      }
    } else if (player.animState === 'splat') {
      player.crownVy += 920 * dt;
      player.crownX += player.crownVx * dt;
      player.crownY += player.crownVy * dt;
      player.crownAngle += player.crownSpin * dt;
      if (player.crownY > player.y - 4) {
        player.crownY = player.y - 4;
        player.crownVy = -Math.abs(player.crownVy) * 0.42;
        player.crownVx *= 0.68;
        player.crownSpin *= 0.55;
      }
    } else {
      player.crownLoose = false;
    }
  }

  // 6-node Red Hero Scarf physics
  const cx = player.x + PW * 0.5;
  let anchorX = cx - player.facing * 4;
  let anchorY = player.y - PH * 0.55;
  if (player.animState === 'charge') {
    anchorY += Math.min(1, player.chargeTime / MAX_CHARGE_TIME) * 8;
  } else if (player.animState === 'splat') {
    anchorX = cx - player.facing * 2;
    anchorY = player.y - 7;
  }
  player.scarf[0].x = anchorX;
  player.scarf[0].y = anchorY;

  const segLen = 5.2;
  const windPush = game.currentWind * 0.14;
  for (let i = 1; i < player.scarf.length; i++) {
    const prev = player.scarf[i - 1];
    const cur = player.scarf[i];
    const wave = Math.sin(game.worldTime * 11 + i * 0.9) * (1.2 + Math.abs(game.currentWind) * 0.008);
    cur.x += (-player.vx * 0.09 + windPush - player.facing * 22) * dt;
    cur.y += (-player.vy * 0.07 + 42 + wave * 18) * dt;
    if (cur.y > player.y - 2) cur.y = player.y - 2;

    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    if (dist > segLen) {
      cur.x = prev.x + (dx / dist) * segLen;
      cur.y = prev.y + (dy / dist) * segLen;
    }
  }
}

function update(dt) {
  game.worldTime += dt;
  const stage = STAGES[game.stageIdx];

  for (let i = 0; i < game.bgClouds.length; i++) {
    const c = game.bgClouds[i];
    c.x += (c.spd + game.currentWind * 0.18) * dt;
    if (c.x > WORLD_W + 70) c.x = -70;
    if (c.x < -70) c.x = WORLD_W + 70;
  }
  if (stage.theme === 'rain' || stage.theme === 'storm') {
    for (let i = 0; i < game.bgRain.length; i++) {
      const r = game.bgRain[i];
      r.y += r.spd * dt;
      r.x += (game.currentWind * 0.55 - 45) * dt;
      if (r.y > VIEW_H + 20) { r.y = -20; r.x = Math.random() * WORLD_W; }
      if (r.x < -20) r.x += WORLD_W + 40;
      if (r.x > WORLD_W + 20) r.x -= WORLD_W + 40;
    }
  }
  if (stage.windZones.length > 0) {
    for (let i = 0; i < game.bgWindStreaks.length; i++) {
      const w = game.bgWindStreaks[i];
      w.x += game.currentWind * 1.65 * w.spd * dt;
      if (w.x > WORLD_W + 90) { w.x = -90; w.y = Math.random() * VIEW_H; }
      if (w.x < -90) { w.x = WORLD_W + 90; w.y = Math.random() * VIEW_H; }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    if (p.kind === 'ring') {
      p.r += ((p.maxR - p.r) * 11) * dt;
    } else {
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  for (let i = starbursts.length - 1; i >= 0; i--) {
    const s = starbursts[i];
    s.life -= dt;
    s.y -= 26 * dt;
    if (s.life <= 0) starbursts.splice(i, 1);
  }

  if (game.shakeTimer > 0) {
    game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    if (game.shakeTimer === 0) game.shakeMag = 0;
  }

  if (game.mode === 'victory_anim') {
    game.victoryTimer -= dt;
    updateAnimation(dt);
    if (Math.random() < dt * 4.5) {
      spawnFirework(100 + Math.random() * (WORLD_W - 200), player.y - 40 - Math.random() * 140);
    }
    if (game.victoryTimer <= 0) finishClearModal();
    return;
  }

  if (game.mode !== 'playing') return;

  game.elapsed += dt;

  if (game.hitstop > 0) {
    game.hitstop = Math.max(0, game.hitstop - dt);
    return;
  }

  const MAX_SUB = 1 / 120;
  let rem = dt;
  while (rem > 0.00001) {
    const step = Math.min(rem, MAX_SUB);
    stepPhysics(step);
    rem -= step;
    if (game.mode !== 'playing') break;
  }

  updateAnimation(dt);

  const fallLookAhead = player.vy > 360 ? Math.min(72, (player.vy - 360) * 0.14) : 0;
  const targetCamY = (player.y - PH * 0.5) - VIEW_H * 0.58 + fallLookAhead;
  const minCamY = -stage.heightPx - 60;
  const maxCamY = -VIEW_H + 54;
  const clampedTarget = Math.max(minCamY, Math.min(maxCamY, targetCamY));
  const camLerp = 1 - Math.exp(-8.5 * dt);
  game.cameraY += (clampedTarget - game.cameraY) * camLerp;

  updateHUD(false);
}
