'use strict';

/* =========================================================================
   GAMEPLAY ENGINE, PHYSICS, NPC AI & COMEDY INTERACTIONS — THÁNH ĂN XIN
   Safe reverse-loop array management, capped particles, 60FPS delta-time.
   ========================================================================= */
const Game = (function () {
  let npcIdSeq = 1;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  /* -----------------------------------------------------------------------
     VISUAL FX SPAWNERS (Capped for 60FPS stability)
     ----------------------------------------------------------------------- */
  function addShake(mag) {
    state.shakeMag = Math.min(22, Math.max(state.shakeMag, mag));
  }

  function addFlash(color, alpha) {
    state.flashColor = color || '#ffffff';
    state.flashAlpha = Math.max(state.flashAlpha, alpha || 0.45);
  }

  function addPopup(x, y, text, color, size) {
    if (state.popups.length >= CFG.MAX_POPUPS) {
      state.popups.shift();
    }
    state.popups.push({
      x: x,
      y: y,
      vx: rand(-18, 18),
      vy: rand(-78, -52),
      text: text,
      color: color || '#fef08a',
      size: size || 20,
      life: 1.25,
      maxLife: 1.25
    });
  }

  function addStarburst(x, y, text, scale) {
    if (state.starbursts.length >= CFG.MAX_STARBURSTS) {
      state.starbursts.shift();
    }
    state.starbursts.push({
      x: x,
      y: y,
      text: text,
      scale: scale || 1,
      rot: rand(-0.22, 0.22),
      life: 0.62,
      maxLife: 0.62
    });
  }

  function addParticles(x, y, count, opts) {
    const o = opts || {};
    const allow = Math.min(count, CFG.MAX_PARTICLES - state.particles.length);
    for (let i = 0; i < allow; i++) {
      const ang = o.angMin !== undefined ? rand(o.angMin, o.angMax) : rand(0, Math.PI * 2);
      const spd = rand(o.spdMin || 45, o.spdMax || 190);
      state.particles.push({
        x: x + rand(-(o.spread || 6), o.spread || 6),
        y: y + rand(-(o.spread || 6), o.spread || 6),
        vx: Math.cos(ang) * spd + (o.vxBias || 0),
        vy: Math.sin(ang) * spd + (o.vyBias || 0),
        size: rand(o.sizeMin || 3.5, o.sizeMax || 8),
        color: Array.isArray(o.colors) ? pick(o.colors) : (o.color || '#fde047'),
        shape: o.shape || 'circle', // 'circle' | 'drop' | 'bill' | 'note' | 'spark' | 'smoke' | 'heart'
        gravity: o.gravity !== undefined ? o.gravity : 380,
        rot: rand(0, Math.PI * 2),
        vrot: rand(-7, 7),
        life: rand(o.lifeMin || 0.45, o.lifeMax || 0.95),
        maxLife: 1
      });
      state.particles[state.particles.length - 1].maxLife = state.particles[state.particles.length - 1].life;
    }
  }

  function addMoney(amount, x, y, isQR) {
    if (amount <= 0) return;
    state.money += amount;
    state.bowl.fill = Math.min(1, state.bowl.fill + Math.min(0.18, amount / 300000));
    state.bowl.shake = 0.35;
    addPopup(x || CFG.BOWL_X, (y || CFG.BOWL_Y) - 24, '+' + formatVND(amount) + (isQR ? ' QR!' : ''), isQR ? '#a855f7' : '#76ff03', isQR ? 24 : 20);
    addParticles(x || CFG.BOWL_X, (y || CFG.BOWL_Y) - 10, isQR ? 16 : 8, {
      shape: isQR ? 'bill' : 'circle',
      colors: isQR ? ['#4ade80', '#38bdf8', '#fde047', '#c084fc'] : ['#fde047', '#facc15', '#fff9c4'],
      spdMin: 70, spdMax: 210, vyBias: -120, gravity: 320, lifeMin: 0.6, lifeMax: 1.1
    });
    updateHUD();
    saveProgress();
  }

  function addChaos(pts) {
    state.combo++;
    state.comboTimer = 3.2;
    const mult = Math.min(4, 1 + Math.floor(state.combo / 4));
    state.chaos += pts * mult;
    updateHUD();
  }

  function setBeggarSpeech(moodOrText, customDur) {
    const b = state.beggar;
    if (CFG.BEGGAR_QUIPS[moodOrText]) {
      b.speech = pick(CFG.BEGGAR_QUIPS[moodOrText]);
    } else {
      b.speech = moodOrText;
    }
    b.speechTimer = customDur || 2.8;
    b.mouthOpen = 0.5;
  }

  /* -----------------------------------------------------------------------
     BEGGAR REACTIONS & COMEDY TRIGGERS
     ----------------------------------------------------------------------- */
  function punchBeggar(fromX, isKick) {
    const b = state.beggar;
    const dir = fromX < b.x ? 1 : -1;
    b.idleTime = 0;
    b.hitFlash = 0.25;
    b.bumps = Math.min(3, b.bumps + 1);
    b.bumpDecay = 7.5;
    b.sunglasses = 0;

    state.hitStreak++;
    state.hitStreakTimer = 3.6;

    if (isKick) {
      b.mood = 'kicked';
      b.moodTimer = 1.65;
      b.vx = dir * 340;
      b.vy = -210;
      b.vrot = dir * 11;
      b.scaleX = 1.32;
      b.scaleY = 0.72;
      SFX.kick();
      addShake(11);
      addStarburst(b.x, b.y - 45, pick(['BỐP!!', 'Á ĐÙ!!', 'BAY LUÔN!']), 1.18);
      setBeggarSpeech('kicked', 2.4);
      setBanner('🦶', 'Cú đá xoay tiễn Thánh Ăn Xin trượt dài khỏi tấm chiếu!', 'warn');
      addChaos(22);
    } else {
      b.mood = 'punched';
      b.moodTimer = 1.15;
      b.vx = dir * 135;
      b.vy = -95;
      b.vrot = dir * 4.5;
      b.scaleX = 0.78;
      b.scaleY = 1.24;
      SFX.punch();
      addShake(7.5);
      addStarburst(b.x + rand(-18, 18), b.y - 52 + rand(-12, 12), pick(['BỐP!', 'HỰ!', 'CHÁT!', 'VỠ MỒM!']), 0.96);
      setBeggarSpeech('punched', 2.2);
      setBanner('🥊', state.hitStreak >= 3 ? ('Combo đấm x' + state.hitStreak + '! Thánh Ăn Xin thấy sao quay tít!') : 'BỐP! Một cú đấm làm bay mất gói mì tôm!', 'warn');
      addChaos(15);
    }

    addParticles(b.x, b.y - 46, 12, {
      colors: ['#fde047', '#ef4444', '#ffffff', '#fb923c'],
      spdMin: 80, spdMax: 240, gravity: 240
    });

    if (state.hitStreak >= 5) {
      unlockGag('punch_combo');
    }
  }

  function slapBeggarWithSlipper(fromX) {
    const b = state.beggar;
    const dir = fromX < b.x ? 1 : -1;
    b.idleTime = 0;
    b.hitFlash = 0.3;
    b.mood = 'punched';
    b.moodTimer = 1.35;
    b.vx = dir * 180;
    b.vy = -125;
    b.vrot = dir * 6;
    b.scaleX = 1.28;
    b.scaleY = 0.74;
    b.bumps = Math.min(3, b.bumps + 1);
    b.bumpDecay = 7.5;
    state.hitStreak++;
    state.hitStreakTimer = 3.6;

    SFX.slipper();
    addShake(9);
    addStarburst(b.x, b.y - 55, pick(['CHÁT!!', 'DÉP LÀO!', 'TÉ NGỬA!']), 1.1);
    setBeggarSpeech('Á!! Dép Tông Lào chính hãng đau điếng luôn!!', 2.6);
    setBanner('🩴', 'CHÁT!! Tuyệt kỹ Dép Tông Lào màu vàng chính xác 100%!', 'warn');
    addParticles(b.x, b.y - 50, 14, {
      colors: ['#facc15', '#fef08a', '#f97316', '#ffffff'],
      spdMin: 90, spdMax: 250, gravity: 280
    });
    addChaos(20);
    if (state.hitStreak >= 5) unlockGag('punch_combo');
  }

  function soakBeggar() {
    const b = state.beggar;
    b.idleTime = 0;
    b.wetness = 1;
    b.charred = Math.max(0, b.charred - 0.65);
    b.stink = Math.max(0, b.stink - 0.65);
    b.birdPoop = 0;
    b.mood = 'soaked';
    b.moodTimer = 3.2;
    b.fishOnHead = 3.0;
    b.scaleX = 1.26;
    b.scaleY = 0.76;
    SFX.splash();
    addShake(6);
    addStarburst(b.x, b.y - 72, 'ÀO ÀO!!', 1.05);
    setBeggarSpeech('soaked', 3.0);
    setBanner('🪣', 'Xô nước đá dội ướt sũng — còn tặng kèm con cá vàng nhảy trên đầu!', 'electric');
    addParticles(b.x, b.y - 52, 24, {
      shape: 'drop',
      colors: ['#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff'],
      spdMin: 80, spdMax: 240, vyBias: -90, gravity: 460
    });
    addChaos(28);
    unlockGag('bucket_pour');
  }

  function electrocuteBeggar(source) {
    const b = state.beggar;
    b.idleTime = 0;
    b.mood = 'electrocuted';
    b.moodTimer = 2.6;
    b.xrayTimer = 0.95;
    b.charred = 1;
    b.wetness = 0;
    b.sunglasses = 0;
    b.scaleX = 0.85;
    b.scaleY = 1.2;
    SFX.zap();
    if (source === 'storm') SFX.thunder();
    addShake(15);
    addFlash('#38e8ff', 0.42);
    addStarburst(b.x, b.y - 78, source === 'storm' ? 'SÉT ĐÁNH!' : 'GIẬT 220V!', 1.25);
    setBeggarSpeech('electrocuted', 3.2);
    setBanner('⚡', source === 'storm' ? 'ĐÙNG!! Sét đánh thẳng đầu lộ khung xương X-Ray, tóc xù Afro!' : 'XẸT XẸT!! Gạt cầu dao điện giật lộ xương X-Ray cực mạnh!', 'electric');
    addParticles(b.x, b.y - 44, 24, {
      shape: 'spark',
      colors: ['#38e8ff', '#fff04d', '#ffffff', '#60a5fa'],
      spdMin: 110, spdMax: 300, gravity: 120, lifeMin: 0.35, lifeMax: 0.75
    });
    addChaos(38);
    if (source === 'storm') {
      unlockGag('storm_strike');
    } else {
      unlockGag('xray_breaker');
    }
  }

  function stinkBeggar() {
    const b = state.beggar;
    b.idleTime = 0;
    b.stink = 1;
    b.mood = 'stinky';
    b.moodTimer = 3.8;
    b.scaleX = 1.22;
    b.scaleY = 0.8;
    SFX.squish();
    addShake(7);
    addStarburst(b.x, b.y - 68, 'OẶC!!', 1.1);
    setBeggarSpeech('stinky', 3.2);
    setBanner('💩', 'OẶC!! Cục Shit đáp trúng đỉnh đầu — mùi bốc tận nóc xóm trọ!', 'warn');
    addParticles(b.x, b.y - 50, 18, {
      colors: ['#854d0e', '#a3e635', '#78350f', '#bef264'],
      spdMin: 60, spdMax: 180, vyBias: -70, gravity: 280
    });
    addChaos(30);
    unlockGag('poop_trap');
  }

  function birdPoopBeggar() {
    const b = state.beggar;
    b.idleTime = 0;
    b.birdPoop = 1;
    b.mood = 'bird_pooped';
    b.moodTimer = 2.6;
    b.scaleX = 1.16;
    b.scaleY = 0.86;
    SFX.squish();
    addShake(4);
    addStarburst(b.x, b.y - 76, 'TÓP!!', 0.92);
    setBeggarSpeech('bird_pooped', 2.8);
    setBanner('🐦', 'Chim bồ câu trên dây điện vừa gửi "quà trời ban" chuẩn không cần chỉnh!', 'warn');
    addParticles(b.x, b.y - 76, 12, {
      colors: ['#ffffff', '#e2e8f0', '#cbd5e1'],
      spdMin: 40, spdMax: 130, vyBias: -50, gravity: 320
    });
    addChaos(24);
    unlockGag('pigeon_bomb');
  }

  function feedNoodleToBeggar() {
    const b = state.beggar;
    b.idleTime = 0;
    b.mood = 'eating';
    b.moodTimer = 2.4;
    b.wetness = 0;
    b.charred = 0;
    b.stink = 0;
    b.birdPoop = 0;
    b.bumps = 0;
    b.fishOnHead = 0;
    b.scaleX = 1.18;
    b.scaleY = 1.14;
    SFX.noodle();
    addStarburst(b.x, b.y - 68, 'NGON QUÁ!', 1.0);
    setBeggarSpeech('eating', 2.8);
    setBanner('🍜', 'Hảo Hảo tôm chua cay hồi sinh 100% nội lực cho Thánh Ăn Xin!', 'good');
    addParticles(b.x, b.y - 40, 14, {
      shape: 'heart',
      colors: ['#ef4444', '#f472b6', '#fde047', '#fb923c'],
      spdMin: 50, spdMax: 140, vyBias: -90, gravity: 80
    });
    addChaos(20);
    unlockGag('noodle_feast');
  }

  function triggerQRDonation(amount, donorName) {
    const b = state.beggar;
    b.idleTime = 0;
    b.mood = 'rich_flex';
    b.moodTimer = 3.2;
    b.sunglasses = 3.6;
    b.scaleX = 1.15;
    b.scaleY = 1.15;
    state.qrSign.glow = 1.6;

    SFX.tingTing();
    addFlash('#fde047', 0.25);
    addShake(5);
    addMoney(amount, CFG.QR_SIGN_X, CFG.QR_SIGN_Y - 35, true);
    addStarburst(CFG.QR_SIGN_X, CFG.QR_SIGN_Y - 72, 'TING TING!', 1.16);
    setBeggarSpeech('rich_flex', 3.2);
    setBanner('📱', (donorName || 'Đại Gia') + ' vừa quét VietQR TPBank chuyển nóng +' + formatVND(amount) + '!!', 'good');
    addChaos(35);
    unlockGag('qr_scan');
  }

  function waveQRSign() {
    const b = state.beggar;
    b.idleTime = 0;
    state.qrSign.glow = 2.2;
    state.qrSign.waveTimer = 1.6;
    if (b.mood === 'idle' || b.mood === 'sleeping') {
      b.mood = 'begging';
      b.moodTimer = 2.0;
    }
    SFX.click();
    setBeggarSpeech('Quét QR TPBank không mất phí cô bác ơi!! 📱✨', 2.4);
    setBanner('📱', 'Vẫy tấm bìa VietQR phát sóng WiFi thu hút Đại Gia đi ngang!', 'good');

    // Attract nearest eligible passerby to come scan QR!
    let attracted = false;
    for (let i = 0; i < state.npcs.length; i++) {
      const n = state.npcs[i];
      if (n.ai === 'walk' && (n.type.id === 'rich_guy' || n.type.id === 'tiktoker' || n.type.id === 'student' || n.type.id === 'auntie')) {
        if (Math.abs(n.x - CFG.QR_SIGN_X) < 340) {
          n.willDonate = true;
          n.willQR = true;
          n.stopX = CFG.QR_SIGN_X + (n.x < CFG.QR_SIGN_X ? -48 : 48);
          attracted = true;
          addPopup(n.x, n.y - 86, '📱 Ồ QR nè!', '#c084fc', 16);
          break;
        }
      }
    }
    if (!attracted && state.npcs.length < CFG.MAX_NPCS) {
      spawnNPC('rich_guy');
    }
  }

  /* -----------------------------------------------------------------------
     SCENE PROPS INTERACTIONS
     ----------------------------------------------------------------------- */
  function toggleSpeaker() {
    const sp = state.speaker;
    sp.on = !sp.on;
    sp.beatTimer = 0;
    if (sp.on) {
      state.beggar.idleTime = 0;
      state.beggar.mood = 'dancing';
      state.beggar.moodTimer = 99;
      setBeggarSpeech('dancing', 3.0);
      setBanner('📻', 'LÊN NHẠC! Loa Kẹo Kéo xóm trọ bật max volume — coi chừng Chú Dân Phòng!', 'good');
      addChaos(25);
      unlockGag('speaker_dance');
      SFX.speakerBeat(0);
    } else {
      if (state.beggar.mood === 'dancing') {
        state.beggar.mood = 'idle';
        state.beggar.moodTimer = 0;
      }
      SFX.click();
      setBanner('📻', 'Đã tắt Loa Kẹo Kéo cho xóm trọ nghỉ trưa.', '');
    }
  }

  function pullBreaker() {
    if (state.breaker.cooldown > 0) return;
    state.breaker.pulled = 0.85;
    state.breaker.cooldown = 1.4;
    state.breaker.arcTimer = 0.75;
    electrocuteBeggar('breaker');
  }

  function rummageTrash() {
    if (state.trash.cooldown > 0) return;
    state.trash.lidOpen = 0.8;
    state.trash.shake = 0.45;
    state.trash.cooldown = 0.9;
    SFX.rummage();
    addParticles(CFG.TRASH_X, CFG.TRASH_Y - 22, 10, {
      colors: ['#94a3b8', '#fde047', '#4ade80', '#a855f7'],
      spdMin: 60, spdMax: 160, vyBias: -110, gravity: 320
    });

    const roll = Math.random();
    if (roll < 0.42) {
      // Pop out a banana peel trap onto the sidewalk/road!
      const tx = rand(240, 780);
      const ty = rand(CFG.CURB_Y + 26, CFG.STAGE_H - 36);
      launchProjectile('banana', CFG.TRASH_X, CFG.TRASH_Y - 26, tx, ty);
      setBanner('🍌', 'Lục thùng rác văng ra Vỏ Chuối — gài bẫy NPC đi ngang!', '');
    } else if (roll < 0.72) {
      // Pop out a noodle cup flying right to beggar!
      launchProjectile('noodle', CFG.TRASH_X, CFG.TRASH_Y - 26, state.beggar.x, state.beggar.y - 35);
      setBanner('🍜', 'Ơ hên quá! Lục thùng rác nhặt được hộp Mì Tôm chưa bóc tem!', 'good');
    } else {
      // Pop out a lucky 50K bill!
      launchProjectile('money', CFG.TRASH_X, CFG.TRASH_Y - 26, CFG.BOWL_X, CFG.BOWL_Y - 10, 50000);
      setBanner('💸', 'TRÚNG MÁNH! Nhặt được tờ 50K ai bỏ quên cạnh thùng rác!', 'good');
    }
    addChaos(10);
  }

  function triggerPigeon(idx) {
    const p = state.pigeons[idx];
    if (!p || p.cooldown > 0) return;
    p.strain = 0.45;
    p.cooldown = 1.0;
    SFX.birdDrop();
    state.projectiles.push({
      kind: 'birdbomb',
      x: p.x,
      y: p.y + 12,
      vx: rand(-12, 12),
      vy: 40,
      rot: 0,
      vrot: 0,
      gravity: 560,
      targetY: CFG.BEGGAR_Y - 58,
      life: 2.2
    });
    addPopup(p.x, p.y - 20, 'Gù gù... 💩', '#ffffff', 14);
  }

  function cycleDayPhase() {
    state.dayPhase = (state.dayPhase + 1) % 3;
    SFX.click();
    const labels = [
      ['☀️', 'Trời sáng nắng đẹp — vỉa hè xóm trọ đông vui trở lại!'],
      ['🌇', 'Hoàng hôn chiều tà — giờ tan tầm cực nhiều Đại Gia đi ngang!'],
      ['🌙', 'Màn đêm buông xuống — đèn đường bật sáng lung linh!']
    ];
    setBanner(labels[state.dayPhase][0], labels[state.dayPhase][1], '');
  }

  /* -----------------------------------------------------------------------
     PROJECTILES & THROWN TOOLS
     ----------------------------------------------------------------------- */
  function launchProjectile(kind, startX, startY, targetX, targetY, value) {
    if (state.projectiles.length >= CFG.MAX_PROJECTILES) {
      state.projectiles.shift();
    }
    const flightTime = kind === 'punchglove' || kind === 'kickboot' ? 0.16 : 0.42;
    const grav = (kind === 'punchglove' || kind === 'kickboot') ? 0 : 780;
    const vx = (targetX - startX) / flightTime;
    const vy = (targetY - startY - 0.5 * grav * flightTime * flightTime) / flightTime;

    state.projectiles.push({
      kind: kind, // 'slipper' | 'money' | 'noodle' | 'banana' | 'birdbomb' | 'punchglove' | 'kickboot'
      x: startX,
      y: startY,
      startX: startX,
      startY: startY,
      targetX: targetX,
      targetY: targetY,
      vx: vx,
      vy: vy,
      gravity: grav,
      rot: 0,
      vrot: kind === 'slipper' ? 18 : (kind === 'banana' ? 11 : 6),
      value: value || 20000,
      life: flightTime,
      maxLife: flightTime
    });
  }

  function resolveProjectileImpact(pr) {
    const b = state.beggar;
    if (pr.kind === 'punchglove' || pr.kind === 'kickboot') {
      const isKick = pr.kind === 'kickboot';
      const hitNpc = findNPCAt(pr.targetX, pr.targetY, 44);
      if (hitNpc) {
        hitNPC(hitNpc, isKick ? 'kick' : 'punch', pr.startX);
        return;
      }
      if (isPointOnBeggar(pr.targetX, pr.targetY, 34)) {
        punchBeggar(pr.startX, isKick);
        return;
      }
      // Missed hit - funny puff on ground
      SFX.punch();
      addParticles(pr.targetX, pr.targetY, 6, { colors: ['#e2e8f0', '#cbd5e1'], spdMin: 40, spdMax: 110, gravity: 180 });
      addPopup(pr.targetX, pr.targetY - 12, 'HỤT!', '#ffffff', 16);
      return;
    }

    if (pr.kind === 'slipper') {
      const hitNpc = findNPCAt(pr.x, pr.y, 46);
      if (hitNpc) {
        hitNPC(hitNpc, 'slipper', pr.startX);
        return;
      }
      if (isPointOnBeggar(pr.x, pr.y, 38)) {
        slapBeggarWithSlipper(pr.startX);
        return;
      }
      SFX.slipper();
      addStarburst(pr.x, pr.y, 'CHÁT!', 0.78);
      addParticles(pr.x, pr.y, 8, { colors: ['#facc15', '#fef08a'], spdMin: 50, spdMax: 140 });
      return;
    }

    if (pr.kind === 'money') {
      SFX.coin();
      addMoney(pr.value, pr.x, pr.y, false);
      if (b.mood === 'idle' || b.mood === 'sleeping') {
        b.idleTime = 0;
        b.mood = 'begging';
        b.moodTimer = 1.2;
        b.scaleX = 1.12;
        b.scaleY = 0.9;
        setBeggarSpeech('Cảm ơn đại gia!! Em chụp được rồi!! 💸', 2.0);
      }
      return;
    }

    if (pr.kind === 'noodle') {
      if (Math.hypot(pr.x - b.x, pr.y - (b.y - 30)) < 140) {
        feedNoodleToBeggar();
      } else {
        // Bounce noodle over to beggar anyway!
        feedNoodleToBeggar();
      }
      return;
    }

    if (pr.kind === 'banana') {
      SFX.click();
      if (state.groundTraps.length >= 4) state.groundTraps.shift();
      state.groundTraps.push({
        kind: 'banana',
        x: clamp(pr.x, 120, 880),
        y: clamp(pr.y, CFG.CURB_Y + 18, CFG.STAGE_H - 28),
        life: 24
      });
      return;
    }
  }

  /* -----------------------------------------------------------------------
     NPC SYSTEM (8 lively street archetypes with comic AI!)
     ----------------------------------------------------------------------- */
  function pickWeightedNPCType(forceId) {
    if (forceId) {
      for (let i = 0; i < CFG.NPC_TYPES.length; i++) {
        if (CFG.NPC_TYPES[i].id === forceId) return CFG.NPC_TYPES[i];
      }
    }
    // If speaker is on and no officer present, boost officer chance!
    if (state.speaker.on && !state.npcs.some((n) => n.type.id === 'officer') && Math.random() < 0.42) {
      return pickWeightedNPCType('officer');
    }
    let total = 0;
    for (let i = 0; i < CFG.NPC_TYPES.length; i++) total += CFG.NPC_TYPES[i].weight;
    let r = Math.random() * total;
    for (let i = 0; i < CFG.NPC_TYPES.length; i++) {
      r -= CFG.NPC_TYPES[i].weight;
      if (r <= 0) return CFG.NPC_TYPES[i];
    }
    return CFG.NPC_TYPES[0];
  }

  function spawnNPC(forceId) {
    if (state.npcs.length >= CFG.MAX_NPCS) return null;
    const type = pickWeightedNPCType(forceId);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const laneY = type.id === 'dog'
      ? rand(CFG.ROAD_Y + 26, CFG.STAGE_H - 18)
      : rand(CFG.ROAD_Y + 34, CFG.STAGE_H - 18);
    const baseSpeed = rand(type.speed[0], type.speed[1]);
    const willDonate = Math.random() < type.donateChance + (state.speaker.on ? 0.22 : 0) + (state.qrSign.glow > 0 ? 0.25 : 0);
    const willQR = willDonate && (Math.random() < type.qrChance || state.qrSign.glow > 0.2);

    const npc = {
      id: npcIdSeq++,
      type: type,
      dir: dir,
      x: dir === 1 ? -65 : CFG.STAGE_W + 65,
      y: laneY,
      baseY: laneY,
      vx: dir * baseSpeed,
      vy: 0,
      speed: baseSpeed,
      walkPhase: rand(0, Math.PI * 2),
      ai: 'walk', // walk, stop_donate, scan_qr, film, sneak_steal, scold_speaker, flee, slipped, chase_beggar
      aiTimer: 0,
      willDonate: willDonate && state.beggar.stink < 0.25,
      willQR: willQR,
      hasActed: false,
      stopX: willQR
        ? CFG.QR_SIGN_X + rand(-36, 36)
        : CFG.BEGGAR_X + rand(-95, 95),
      wet: 0,
      rot: 0,
      speech: '',
      speechTimer: 0,
      flash: 0
    };

    if (type.id === 'thief') {
      npc.stopX = CFG.BOWL_X + (dir === 1 ? -28 : 28);
      npc.speech = 'Hehe... canh me cái bát!';
      npc.speechTimer = 2.6;
    } else if (type.id === 'officer' && state.speaker.on) {
      npc.stopX = CFG.SPEAKER_X + 35;
    }

    state.npcs.push(npc);
    return npc;
  }

  function findNPCAt(x, y, pad) {
    const p = pad || 22;
    // Check front-most (highest y) first
    let best = null;
    for (let i = 0; i < state.npcs.length; i++) {
      const n = state.npcs[i];
      const h = n.type.id === 'dog' ? 44 : 84;
      const w = n.type.id === 'dog' ? 42 : 34;
      if (Math.abs(x - n.x) <= w + p && y >= n.y - h - p && y <= n.y + 18 + p) {
        if (!best || n.y > best.y) best = n;
      }
    }
    return best;
  }

  function hitNPC(npc, reason, fromX) {
    const pushDir = fromX !== undefined ? (fromX < npc.x ? 1 : -1) : -npc.dir;
    npc.flash = 0.25;

    // Special case: Poking Cậu Vàng starts hilarious dog chase!
    if (npc.type.id === 'dog') {
      SFX.bark();
      npc.ai = 'chase_beggar';
      npc.aiTimer = 3.2;
      npc.speech = 'GÂU GÂU!! CẮN ĐÍT NÈ!!';
      npc.speechTimer = 2.8;
      state.beggar.mood = 'dog_chased';
      state.beggar.moodTimer = 3.2;
      state.beggar.idleTime = 0;
      setBeggarSpeech('dog_chased', 3.0);
      setBanner('🐕', 'Ôi xong! Chọc Cậu Vàng làm nó rượt Thánh Ăn Xin chạy vòng quanh!', 'warn');
      addStarburst(npc.x, npc.y - 36, 'GÂU GÂU!', 0.95);
      addChaos(30);
      unlockGag('dog_chaos');
      return;
    }

    // Special case: Busting the Thief!
    if (npc.type.id === 'thief' && npc.ai !== 'flee') {
      npc.ai = 'flee';
      npc.dir = pushDir;
      npc.vx = pushDir * 340;
      npc.vy = -170;
      npc.rot = pushDir * 0.4;
      npc.speech = 'Á Á EM CHỪA RỒI!! THA EM!!';
      npc.speechTimer = 2.4;
      if (reason === 'water') SFX.splash();
      else if (reason === 'slipper') SFX.slipper();
      else if (reason === 'kick') SFX.kick();
      else SFX.punch();
      addShake(10);
      addStarburst(npc.x, npc.y - 54, 'BẮT TRỘM!', 1.2);
      addMoney(100000, npc.x, npc.y - 40, false);
      setBanner('🥷', 'XUẤT SẮC! Đập bay Tên Trộm Bát Tiền — lụm lại +100K rơi từ túi hắn!', 'good');
      addChaos(45);
      unlockGag('thief_busted');
      return;
    }

    // Normal NPC reactions
    if (reason === 'water') {
      npc.wet = 1;
      npc.ai = 'flee';
      npc.dir = pushDir;
      npc.vx = pushDir * 280;
      npc.speech = 'Á ƯỚT HẾT ĐỒ HIỆU CỦA TUI RỒI!!';
      npc.speechTimer = 2.4;
      SFX.splash();
      addStarburst(npc.x, npc.y - 58, 'ƯỚT NHẸP!', 0.95);
      addParticles(npc.x, npc.y - 48, 16, { shape: 'drop', colors: ['#38bdf8', '#bae6fd', '#ffffff'], spdMin: 70, spdMax: 190 });
      addChaos(20);
      setBanner('🪣', npc.type.name + ' bị dội ướt nhẹp chạy bán sống bán chết!', 'electric');
    } else if (reason === 'slip' || reason === 'poop') {
      npc.ai = 'slipped';
      npc.aiTimer = 0.75;
      npc.vx = pushDir * 120;
      npc.vy = -180;
      npc.rot = pushDir * 1.1;
      npc.speech = reason === 'poop' ? 'OẶC!! DẪM PHẢI MÌN RỒI!!' : 'Á Á VỎ CHUỐI TRƠN QUÁ!!';
      npc.speechTimer = 2.5;
      SFX.squish();
      addShake(6);
      addStarburst(npc.x, npc.y - 42, 'OẶC!!', 1.05);
      // Drops funny loose change!
      addMoney(20000, npc.x, npc.y - 25, false);
      addChaos(26);
      if (reason === 'poop') unlockGag('poop_trap');
      setBanner(reason === 'poop' ? '💩' : '🍌', npc.type.name + ' trượt chân văng 20K lẻ lên trời!', 'warn');
    } else {
      npc.ai = 'flee';
      npc.dir = pushDir;
      npc.vx = pushDir * (reason === 'kick' ? 320 : 250);
      npc.vy = -120;
      npc.speech = pick(['Á ĐÙ! Xóm này gấu quá!', 'Ơ kìa sao đánh người đi đường?!', 'Chạy mau kẻo ăn dép!!']);
      npc.speechTimer = 2.2;
      if (reason === 'slipper') SFX.slipper();
      else if (reason === 'kick') SFX.kick();
      else SFX.punch();
      addShake(7);
      addStarburst(npc.x, npc.y - 52, reason === 'slipper' ? 'CHÁT!' : 'BỐP!', 0.95);
      addParticles(npc.x, npc.y - 46, 10, { colors: ['#fde047', '#ef4444', '#ffffff'], spdMin: 80, spdMax: 210 });
      addChaos(18);
    }
  }

  /* -----------------------------------------------------------------------
     HIT-TESTING HELPERS
     ----------------------------------------------------------------------- */
  function isPointOnBeggar(x, y, pad) {
    const p = pad || 12;
    const b = state.beggar;
    return Math.abs(x - b.x) <= 44 + p && y >= b.y - 96 - p && y <= b.y + 18 + p;
  }

  function hitTestScene(x, y) {
    // 1. Storm Cloud (draggable)
    if (Math.hypot(x - state.cloud.x, y - state.cloud.y) <= 58) return 'cloud';
    // 2. Water Bucket (draggable)
    if (Math.hypot(x - state.bucket.x, y - (state.bucket.y - 12)) <= 42) return 'bucket';
    // 3. Poop Prop (draggable)
    if (state.poop.respawnTimer <= 0 && Math.hypot(x - state.poop.x, y - (state.poop.y - 8)) <= 34) return 'poop';
    // 4. Large QR Cardboard Sign (click for modal / drag to wave)
    if (Math.abs(x - state.qrSign.x) <= 84 && y >= state.qrSign.y - 166 && y <= state.qrSign.y + 40) return 'qrsign';
    // 5. Pigeons on wire
    for (let i = 0; i < state.pigeons.length; i++) {
      if (Math.hypot(x - state.pigeons[i].x, y - state.pigeons[i].y) <= 28) return 'pigeon_' + i;
    }
    // 6. Electric Breaker Box
    if (Math.abs(x - state.breaker.x) <= 28 && Math.abs(y - state.breaker.y) <= 34) return 'breaker';
    // 7. Street Speaker
    if (Math.abs(x - state.speaker.x) <= 32 && Math.abs(y - (state.speaker.y - 8)) <= 42) return 'speaker';
    // 8. Trash Can
    if (Math.abs(x - state.trash.x) <= 34 && Math.abs(y - (state.trash.y - 6)) <= 44) return 'trash';
    // 9. Sun / Moon
    if (Math.hypot(x - CFG.SUN_X, y - CFG.SUN_Y) <= 44) return 'sun';
    // 10. Beggar
    if (isPointOnBeggar(x, y, 8)) return 'beggar';
    // 11. Any NPC
    const npc = findNPCAt(x, y, 12);
    if (npc) return 'npc_' + npc.id;
    return null;
  }

  /* -----------------------------------------------------------------------
     POINTER INPUT HANDLERS (Virtual 1000x560 coordinates)
     ----------------------------------------------------------------------- */
  function onPointerDown(vx, vy) {
    if (state.mode !== 'playing') return;
    SFX.unlock();
    state.pointer.x = vx;
    state.pointer.y = vy;
    state.pointer.down = true;
    state.pointer.downX = vx;
    state.pointer.downY = vy;
    state.pointer.downTime = performance.now();
    state.pointer.moved = false;

    const hit = hitTestScene(vx, vy);

    // Always allow grabbing draggable props in hand mode (or bucket/cloud directly!)
    if (state.tool === 'hand') {
      if (hit === 'bucket') {
        state.dragging = 'bucket';
        state.dragOffX = state.bucket.x - vx;
        state.dragOffY = state.bucket.y - vy;
        SFX.click();
        return;
      }
      if (hit === 'cloud') {
        state.dragging = 'cloud';
        state.dragOffX = state.cloud.x - vx;
        state.dragOffY = state.cloud.y - vy;
        SFX.click();
        return;
      }
      if (hit === 'poop') {
        state.dragging = 'poop';
        state.poop.placedOnRoad = false;
        state.dragOffX = state.poop.x - vx;
        state.dragOffY = state.poop.y - vy;
        SFX.click();
        return;
      }
      if (hit === 'qrsign') {
        state.dragging = 'qrsign';
        state.dragOffX = state.qrSign.x - vx;
        state.dragOffY = state.qrSign.y - vy;
        return;
      }
      // Immediate interactive clicks in hand mode
      if (hit === 'breaker') { pullBreaker(); return; }
      if (hit === 'speaker') { toggleSpeaker(); return; }
      if (hit === 'trash') { rummageTrash(); return; }
      if (hit === 'sun') { cycleDayPhase(); return; }
      if (hit && hit.indexOf('pigeon_') === 0) {
        triggerPigeon(parseInt(hit.slice(7), 10));
        return;
      }
      if (hit === 'beggar') {
        // Playful poke/slap on beggar!
        punchBeggar(vx < state.beggar.x ? vx - 40 : vx + 40, false);
        return;
      }
      if (hit && hit.indexOf('npc_') === 0) {
        const nid = parseInt(hit.slice(4), 10);
        const npc = state.npcs.find((n) => n.id === nid);
        if (npc) hitNPC(npc, 'punch', vx);
        return;
      }
      return;
    }

    // Active combat / item tools
    if (state.tool === 'punch') {
      const fromX = vx < CFG.STAGE_W * 0.5 ? vx - 120 : vx + 120;
      launchProjectile('punchglove', fromX, vy - 50, vx, vy);
      return;
    }
    if (state.tool === 'kick') {
      const fromX = vx < CFG.STAGE_W * 0.5 ? vx - 140 : vx + 140;
      launchProjectile('kickboot', fromX, vy - 20, vx, vy);
      return;
    }
    if (state.tool === 'slipper') {
      const fromX = vx < CFG.STAGE_W * 0.5 ? 60 : CFG.STAGE_W - 60;
      launchProjectile('slipper', fromX, CFG.STAGE_H - 40, vx, vy);
      return;
    }
    if (state.tool === 'money') {
      const amt = pick([5000, 10000, 20000, 50000]);
      launchProjectile('money', clamp(vx + rand(-40, 40), 80, 920), 60, vx, Math.max(vy, CFG.SIDEWALK_TOP + 30), amt);
      return;
    }
    if (state.tool === 'noodle') {
      const fromX = vx < CFG.STAGE_W * 0.5 ? 80 : CFG.STAGE_W - 80;
      launchProjectile('noodle', fromX, 120, state.beggar.x, state.beggar.y - 35);
      return;
    }
    if (state.tool === 'qrwave') {
      waveQRSign();
      return;
    }
  }

  function onPointerMove(vx, vy) {
    state.pointer.x = vx;
    state.pointer.y = vy;

    if (state.pointer.down && !state.pointer.moved) {
      if (Math.hypot(vx - state.pointer.downX, vy - state.pointer.downY) > 10) {
        state.pointer.moved = true;
      }
    }

    if (state.dragging === 'bucket') {
      state.bucket.x = clamp(vx + state.dragOffX, 45, CFG.STAGE_W - 45);
      state.bucket.y = clamp(vy + state.dragOffY, 65, CFG.STAGE_H - 40);
      return;
    }
    if (state.dragging === 'cloud') {
      state.cloud.x = clamp(vx + state.dragOffX, 70, CFG.STAGE_W - 70);
      state.cloud.y = clamp(vy + state.dragOffY, 58, 220);
      return;
    }
    if (state.dragging === 'poop') {
      state.poop.x = clamp(vx + state.dragOffX, 45, CFG.STAGE_W - 45);
      state.poop.y = clamp(vy + state.dragOffY, 80, CFG.STAGE_H - 28);
      return;
    }
    if (state.dragging === 'qrsign') {
      const nx = clamp(vx + state.dragOffX, 340, 780);
      const ny = clamp(vy + state.dragOffY, 240, 390);
      state.qrSign.rot = clamp((nx - state.qrSign.x) * 0.04, -0.35, 0.35);
      state.qrSign.x = nx;
      state.qrSign.y = ny;
      if (state.pointer.moved && state.qrSign.waveTimer <= 0.2) {
        waveQRSign();
      }
      return;
    }

    state.hoverTarget = hitTestScene(vx, vy);
  }

  function onPointerUp(vx, vy) {
    if (!state.pointer.down) return;
    state.pointer.down = false;

    const drag = state.dragging;
    state.dragging = null;

    if (drag === 'qrsign') {
      // Quick tap without dragging opens the crisp real VietQR Modal!
      if (!state.pointer.moved && (performance.now() - state.pointer.downTime) < 340) {
        if (typeof window.openQRModal === 'function') {
          window.openQRModal();
        }
      }
      return;
    }

    if (drag === 'poop') {
      // Dropped on Beggar?
      if (Math.hypot(state.poop.x - state.beggar.x, state.poop.y - (state.beggar.y - 40)) < 75) {
        stinkBeggar();
        state.poop.respawnTimer = 2.6;
        state.poop.x = CFG.POOP_HOME_X;
        state.poop.y = CFG.POOP_HOME_Y;
        return;
      }
      // Dropped directly on an NPC?
      const hitNpc = findNPCAt(state.poop.x, state.poop.y, 26);
      if (hitNpc) {
        hitNPC(hitNpc, 'poop', state.poop.x);
        state.poop.respawnTimer = 2.6;
        state.poop.x = CFG.POOP_HOME_X;
        state.poop.y = CFG.POOP_HOME_Y;
        return;
      }
      // Placed on sidewalk/road as a sneaky trap!
      if (state.poop.y >= CFG.CURB_Y - 12) {
        state.poop.placedOnRoad = true;
        state.poop.y = clamp(state.poop.y, CFG.CURB_Y + 14, CFG.STAGE_H - 24);
        SFX.squish();
        setBanner('💩', 'Đã gài Cục Shit ngay lối đi — chờ NPC đi ngang dẫm trúng!', '');
      }
    }
  }

  /* -----------------------------------------------------------------------
     MAIN 60FPS UPDATE LOOP
     ----------------------------------------------------------------------- */
  function update(dt) {
    state.time += dt;

    // Smooth sky color blend toward target dayPhase
    const targetSky = state.dayPhase;
    state.skyBlend += (targetSky - state.skyBlend) * Math.min(1, dt * 3.5);

    // Screen shake & flash decay
    if (state.shakeMag > 0.1) {
      state.shakeMag *= Math.pow(0.001, dt);
      state.shakeX = (Math.random() * 2 - 1) * state.shakeMag;
      state.shakeY = (Math.random() * 2 - 1) * state.shakeMag;
    } else {
      state.shakeMag = 0;
      state.shakeX = 0;
      state.shakeY = 0;
    }
    if (state.flashAlpha > 0) {
      state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.9);
    }

    // Combo & hit-streak timers
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.hitStreakTimer > 0) {
      state.hitStreakTimer -= dt;
      if (state.hitStreakTimer <= 0) state.hitStreak = 0;
    }

    // Ambient clouds
    for (let i = 0; i < state.ambientClouds.length; i++) {
      const c = state.ambientClouds[i];
      c.x += c.spd * dt;
      if (c.x > CFG.STAGE_W + 90) c.x = -90;
    }

    updateBeggar(dt);
    updateProps(dt);
    updateNPCs(dt);
    updateProjectiles(dt);
    updateFX(dt);
  }

  function updateBeggar(dt) {
    const b = state.beggar;

    // Spring physics returning to home mat
    if (b.mood === 'dog_chased') {
      b.x += b.dogChaseDir * 210 * dt;
      if (b.x > CFG.BEGGAR_X + 110) b.dogChaseDir = -1;
      if (b.x < CFG.BEGGAR_X - 110) b.dogChaseDir = 1;
      b.y = CFG.BEGGAR_Y - Math.abs(Math.sin(state.time * 18)) * 18;
      b.rot = Math.sin(state.time * 22) * 0.14;
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vrot * dt;

      if (b.y < CFG.BEGGAR_Y) {
        b.vy += 980 * dt;
      } else {
        b.y = CFG.BEGGAR_Y;
        b.vy = 0;
        b.vx *= Math.pow(0.008, dt);
        // Smooth crawl/slide back onto mat
        const dx = CFG.BEGGAR_X - b.x;
        if (Math.abs(dx) > 1.5 && b.mood !== 'kicked') {
          b.x += dx * Math.min(1, dt * 5.2);
        }
      }
      b.x = clamp(b.x, 120, CFG.STAGE_W - 120);
      b.rot *= Math.pow(0.015, dt);
      b.vrot *= Math.pow(0.01, dt);
    }

    // Squash & stretch elastic return
    b.scaleX += (1 - b.scaleX) * Math.min(1, dt * 11);
    b.scaleY += (1 - b.scaleY) * Math.min(1, dt * 11);

    // Status timers
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.xrayTimer > 0) b.xrayTimer = Math.max(0, b.xrayTimer - dt);
    if (b.sunglasses > 0) b.sunglasses = Math.max(0, b.sunglasses - dt);
    if (b.fishOnHead > 0) b.fishOnHead = Math.max(0, b.fishOnHead - dt);
    if (b.mouthOpen > 0) b.mouthOpen = Math.max(0, b.mouthOpen - dt);
    if (b.speechTimer > 0) b.speechTimer = Math.max(0, b.speechTimer - dt);

    if (b.wetness > 0) {
      b.wetness = Math.max(0, b.wetness - dt * 0.1);
      if (Math.random() < dt * 8) {
        addParticles(b.x + rand(-22, 22), b.y - rand(20, 68), 1, {
          shape: 'drop', color: '#38bdf8', spdMin: 5, spdMax: 20, gravity: 260, sizeMin: 3, sizeMax: 5, lifeMin: 0.35, lifeMax: 0.55
        });
      }
    }
    if (b.charred > 0) {
      b.charred = Math.max(0, b.charred - dt * 0.065);
      if (Math.random() < dt * 5.5) {
        addParticles(b.x + rand(-16, 16), b.y - 76, 1, {
          shape: 'smoke', color: '#334155', spdMin: 12, spdMax: 30, vyBias: -42, gravity: -12, sizeMin: 6, sizeMax: 12, lifeMin: 0.5, lifeMax: 0.9
        });
      }
    }
    if (b.stink > 0) {
      b.stink = Math.max(0, b.stink - dt * 0.08);
      if (Math.random() < dt * 5) {
        addParticles(b.x + rand(-22, 22), b.y - 62, 1, {
          shape: 'smoke', color: '#a3e635', spdMin: 10, spdMax: 24, vyBias: -36, gravity: -15, sizeMin: 5, sizeMax: 10, lifeMin: 0.5, lifeMax: 0.9
        });
      }
    }
    if (b.birdPoop > 0) {
      b.birdPoop = Math.max(0, b.birdPoop - dt * 0.09);
    }
    if (b.bumps > 0) {
      b.bumpDecay -= dt;
      if (b.bumpDecay <= 0) {
        b.bumps--;
        b.bumpDecay = 5.5;
      }
    }

    // Natural eye blink
    b.blinkTimer -= dt;
    if (b.blinkTimer <= 0) {
      b.isBlinking = !b.isBlinking;
      b.blinkTimer = b.isBlinking ? 0.13 : rand(2.2, 4.6);
    }

    // Mood decay back to idle / dancing
    if (b.moodTimer > 0 && b.mood !== 'dancing') {
      b.moodTimer -= dt;
      if (b.moodTimer <= 0) {
        b.mood = state.speaker.on ? 'dancing' : 'idle';
      }
    }

    // Sleep if idle for long time
    if (b.mood === 'idle') {
      b.idleTime += dt;
      if (b.idleTime > (state.dayPhase === 2 ? 7 : 15)) {
        b.mood = 'sleeping';
        setBeggarSpeech('sleeping', 3.5);
      }
    } else if (b.mood !== 'sleeping') {
      b.idleTime = 0;
    }

    // Random funny idle quips
    b.quipCooldown -= dt;
    if (b.quipCooldown <= 0 && b.speechTimer <= 0 && (b.mood === 'idle' || b.mood === 'dancing')) {
      setBeggarSpeech(b.mood, 2.8);
      b.quipCooldown = rand(5.2, 8.8);
    }
  }

  function updateProps(dt) {
    // 1. Bowl shake
    if (state.bowl.shake > 0) state.bowl.shake = Math.max(0, state.bowl.shake - dt);

    // 2. QR Sign spring back & glow
    const qr = state.qrSign;
    if (state.dragging !== 'qrsign') {
      qr.x += (CFG.QR_SIGN_X - qr.x) * Math.min(1, dt * 8);
      qr.y += (CFG.QR_SIGN_Y - qr.y) * Math.min(1, dt * 8);
      qr.rot *= Math.pow(0.01, dt);
    }
    if (qr.glow > 0) qr.glow = Math.max(0, qr.glow - dt);
    if (qr.waveTimer > 0) qr.waveTimer = Math.max(0, qr.waveTimer - dt);

    // 3. Water Bucket dragging, pouring & return
    const bk = state.bucket;
    if (state.dragging === 'bucket') {
      const overBeggar = Math.abs(bk.x - state.beggar.x) < 76 && bk.y < state.beggar.y - 30 && bk.y > 70;
      const underNpc = findNPCAt(bk.x, bk.y + 92, 30);
      const shouldPour = (overBeggar || !!underNpc) && bk.water > 0.05;

      const targetTilt = shouldPour ? (bk.x <= state.beggar.x ? 1.15 : -1.15) : 0.08;
      bk.tilt += (targetTilt - bk.tilt) * Math.min(1, dt * 12);
      bk.pouring = shouldPour;

      if (shouldPour) {
        bk.water = Math.max(0, bk.water - dt * 0.95);
        bk.pourTick -= dt;
        const spoutX = bk.x + (bk.tilt > 0 ? 22 : -22);
        addParticles(spoutX, bk.y + 8, 3, {
          shape: 'drop',
          colors: ['#38bdf8', '#7dd3fc', '#bae6fd'],
          spdMin: 20, spdMax: 75, vyBias: 150, gravity: 580, sizeMin: 4, sizeMax: 7, lifeMin: 0.35, lifeMax: 0.6
        });
        if (bk.pourTick <= 0) {
          bk.pourTick = 0.42;
          if (overBeggar) {
            soakBeggar();
          } else if (underNpc) {
            hitNPC(underNpc, 'water', bk.x);
          }
        }
      }
    } else {
      bk.pouring = false;
      bk.tilt += (0 - bk.tilt) * Math.min(1, dt * 10);
      bk.x += (CFG.BUCKET_HOME_X - bk.x) * Math.min(1, dt * 7);
      bk.y += (CFG.BUCKET_HOME_Y - bk.y) * Math.min(1, dt * 7);
      if (bk.water < 1 && Math.hypot(bk.x - CFG.BUCKET_HOME_X, bk.y - CFG.BUCKET_HOME_Y) < 16) {
        bk.water = Math.min(1, bk.water + dt * 0.55);
      }
    }

    // 4. Storm Cloud dragging, rain & lightning strike!
    const cl = state.cloud;
    if (cl.lightningTimer > 0) cl.lightningTimer = Math.max(0, cl.lightningTimer - dt);
    const cloudOverBeggar = Math.abs(cl.x - state.beggar.x) < 74 && cl.y < 230;
    if (state.dragging === 'cloud' || cloudOverBeggar) {
      cl.raining = true;
      // Spawn rain streaks underneath cloud
      if (Math.random() < dt * 36) {
        addParticles(cl.x + rand(-38, 38), cl.y + 24, 1, {
          shape: 'drop', color: '#7dd3fc', spdMin: 10, spdMax: 30, vyBias: 320, gravity: 480, sizeMin: 3, sizeMax: 5, lifeMin: 0.45, lifeMax: 0.72
        });
      }
      if (cloudOverBeggar) {
        cl.charge = Math.min(1, cl.charge + dt * 0.78);
        if (state.beggar.wetness < 0.7) {
          state.beggar.wetness = Math.min(0.7, state.beggar.wetness + dt * 0.35);
        }
        if (cl.charge >= 1) {
          cl.charge = 0;
          cl.lightningTimer = 0.45;
          cl.lightningX = state.beggar.x;
          electrocuteBeggar('storm');
        }
      } else {
        cl.charge = Math.max(0, cl.charge - dt * 0.45);
      }
    } else {
      cl.raining = false;
      cl.charge = Math.max(0, cl.charge - dt * 0.6);
      cl.x += (CFG.STORM_CLOUD_HOME_X - cl.x) * Math.min(1, dt * 1.4);
      cl.y += (CFG.STORM_CLOUD_HOME_Y - cl.y) * Math.min(1, dt * 1.8);
    }

    // 5. Poop Prop return & respawn
    const pp = state.poop;
    pp.fliesPhase += dt * 7;
    if (pp.respawnTimer > 0) {
      pp.respawnTimer = Math.max(0, pp.respawnTimer - dt);
    } else if (state.dragging !== 'poop' && !pp.placedOnRoad) {
      pp.x += (CFG.POOP_HOME_X - pp.x) * Math.min(1, dt * 7);
      pp.y += (CFG.POOP_HOME_Y - pp.y) * Math.min(1, dt * 7);
    }

    // 6. Street Speaker vinahouse beat loop!
    const sp = state.speaker;
    if (sp.pulse > 0) sp.pulse = Math.max(0, sp.pulse - dt * 4);
    if (sp.on) {
      sp.beatTimer -= dt;
      if (sp.beatTimer <= 0) {
        sp.beatTimer = 0.28;
        sp.pulse = 1;
        SFX.speakerBeat(sp.beatStep++);
        addParticles(sp.x + rand(-12, 12), sp.y - 34, 1, {
          shape: 'note', colors: ['#fde047', '#38bdf8', '#f472b6', '#4ade80'],
          spdMin: 24, spdMax: 65, vyBias: -65, gravity: -18, sizeMin: 12, sizeMax: 16, lifeMin: 0.7, lifeMax: 1.1
        });
      }
    }

    // 7. Breaker & Trash & Pigeons timers
    if (state.breaker.pulled > 0) state.breaker.pulled = Math.max(0, state.breaker.pulled - dt);
    if (state.breaker.cooldown > 0) state.breaker.cooldown = Math.max(0, state.breaker.cooldown - dt);
    if (state.breaker.arcTimer > 0) state.breaker.arcTimer = Math.max(0, state.breaker.arcTimer - dt);

    if (state.trash.lidOpen > 0) state.trash.lidOpen = Math.max(0, state.trash.lidOpen - dt);
    if (state.trash.shake > 0) state.trash.shake = Math.max(0, state.trash.shake - dt);
    if (state.trash.cooldown > 0) state.trash.cooldown = Math.max(0, state.trash.cooldown - dt);

    for (let i = 0; i < state.pigeons.length; i++) {
      const p = state.pigeons[i];
      p.bob += dt * 3.5;
      if (p.strain > 0) p.strain = Math.max(0, p.strain - dt);
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
    }

    // 8. Ground Banana Traps lifetime
    for (let i = state.groundTraps.length - 1; i >= 0; i--) {
      state.groundTraps[i].life -= dt;
      if (state.groundTraps[i].life <= 0) state.groundTraps.splice(i, 1);
    }
  }

  function updateNPCs(dt) {
    state.npcSpawnTimer -= dt;
    if (state.npcSpawnTimer <= 0) {
      spawnNPC();
      state.npcSpawnTimer = rand(1.9, 3.5);
    }

    for (let i = state.npcs.length - 1; i >= 0; i--) {
      const n = state.npcs[i];
      if (n.flash > 0) n.flash = Math.max(0, n.flash - dt);
      if (n.speechTimer > 0) n.speechTimer = Math.max(0, n.speechTimer - dt);

      // Check poop trap on road
      if (n.ai === 'walk' && state.poop.placedOnRoad && state.poop.respawnTimer <= 0) {
        if (Math.abs(n.x - state.poop.x) < 28 && Math.abs(n.y - state.poop.y) < 34) {
          state.poop.placedOnRoad = false;
          state.poop.respawnTimer = 2.8;
          state.poop.x = CFG.POOP_HOME_X;
          state.poop.y = CFG.POOP_HOME_Y;
          hitNPC(n, 'poop', n.x - n.dir * 20);
          continue;
        }
      }

      // Check banana peel trap on road
      if (n.ai === 'walk') {
        for (let t = state.groundTraps.length - 1; t >= 0; t--) {
          const trap = state.groundTraps[t];
          if (Math.abs(n.x - trap.x) < 26 && Math.abs(n.y - trap.y) < 30) {
            state.groundTraps.splice(t, 1);
            hitNPC(n, 'slip', n.x - n.dir * 20);
            break;
          }
        }
      }

      if (n.ai === 'walk') {
        n.x += n.vx * dt;
        n.walkPhase += dt * (n.speed * 0.11);

        // Stink repels passerby!
        if (!n.hasActed && state.beggar.stink > 0.3 && Math.abs(n.x - state.beggar.x) < 115 && n.type.id !== 'dog') {
          n.hasActed = true;
          n.ai = 'flee';
          n.dir = n.x < state.beggar.x ? -1 : 1;
          n.vx = n.dir * 235;
          n.speech = 'ỐI GIỜI ƠI MÙI GÌ KINH THẾ!! 🤢';
          n.speechTimer = 2.0;
          continue;
        }

        // Officer stops speaker if it's on
        if (!n.hasActed && n.type.id === 'officer' && state.speaker.on && Math.abs(n.x - CFG.SPEAKER_X) < 55) {
          n.hasActed = true;
          n.ai = 'scold_speaker';
          n.aiTimer = 1.6;
          n.speech = 'TOÉT TOÉT! Tắt loa kẹo kéo ngay!!';
          n.speechTimer = 2.4;
          SFX.whistle();
          addStarburst(n.x, n.y - 84, 'TOÉT!!', 0.9);
          continue;
        }

        // Thief sneaks to steal from bowl!
        if (!n.hasActed && n.type.id === 'thief' && Math.abs(n.x - n.stopX) < 26) {
          n.hasActed = true;
          n.ai = 'sneak_steal';
          n.aiTimer = 1.65;
          n.speech = 'Hehe... thó ít tiền lẻ nào! 🥷';
          n.speechTimer = 1.7;
          setBanner('🥷', 'CẢNH BÁO! Tên Trộm đang định cuỗm bát tiền — Đấm/Đá/Phi Dép hắn ngay!!', 'warn');
          continue;
        }

        // TikToker stops to livestream if beggar is doing something funny!
        if (!n.hasActed && n.type.id === 'tiktoker' && Math.abs(n.x - state.beggar.x) < 110) {
          const funnyMood = state.beggar.mood !== 'idle' && state.beggar.mood !== 'sleeping';
          if (funnyMood || state.speaker.on || state.beggar.charred > 0.2 || state.beggar.wetness > 0.2) {
            n.hasActed = true;
            n.ai = 'film';
            n.aiTimer = 2.6;
            n.speech = pick(n.type.lines);
            n.speechTimer = 2.6;
            setBanner('🤳', 'Hotgirl TikToker dừng lại LIVESTREAM! Độ Viral tăng vọt +50K QR!', 'good');
            unlockGag('viral_livestream');
            continue;
          }
        }

        // Regular donation / QR scan
        if (!n.hasActed && n.willDonate && Math.abs(n.x - n.stopX) < 22) {
          n.hasActed = true;
          n.ai = n.willQR ? 'scan_qr' : 'stop_donate';
          n.aiTimer = n.willQR ? 1.55 : 1.05;
          n.speech = pick(n.type.lines);
          n.speechTimer = 2.2;
        }
      } else if (n.ai === 'stop_donate') {
        n.aiTimer -= dt;
        if (n.aiTimer <= 0) {
          const amt = pick(n.type.amounts);
          if (amt > 0) {
            launchProjectile('money', n.x, n.y - 54, CFG.BOWL_X, CFG.BOWL_Y - 6, amt);
          }
          n.ai = 'walk';
          n.vx = n.dir * n.speed;
        }
      } else if (n.ai === 'scan_qr') {
        n.aiTimer -= dt;
        if (n.aiTimer <= 0) {
          const amt = pick(n.type.amounts);
          if (amt > 0) {
            triggerQRDonation(amt, n.type.name);
          }
          n.ai = 'walk';
          n.vx = n.dir * n.speed;
        }
      } else if (n.ai === 'film') {
        n.aiTimer -= dt;
        if (Math.random() < dt * 6) {
          addParticles(n.x, n.y - 78, 1, {
            shape: 'heart', colors: ['#ef4444', '#f472b6', '#38bdf8'],
            spdMin: 20, spdMax: 55, vyBias: -55, gravity: -10, sizeMin: 7, sizeMax: 11, lifeMin: 0.6, lifeMax: 1.0
          });
        }
        if (n.aiTimer <= 0) {
          triggerQRDonation(pick([50000, 100000]), n.type.name);
          n.ai = 'walk';
          n.vx = n.dir * n.speed;
        }
      } else if (n.ai === 'sneak_steal') {
        n.aiTimer -= dt;
        if (n.aiTimer <= 0) {
          // Thief succeeded in stealing a bit of money!
          const stolen = Math.min(state.money, 30000);
          if (stolen > 0) {
            state.money -= stolen;
            updateHUD();
            addPopup(CFG.BOWL_X, CFG.BOWL_Y - 30, '-' + formatVND(stolen) + ' 🥷', '#ef4444', 20);
          }
          n.ai = 'flee';
          n.vx = n.dir * 270;
          n.speech = 'Hê hê cảm ơn nha! Chuồn lẹ!!';
          n.speechTimer = 2.0;
          setBeggarSpeech('Á!! CƯỚP BÁT TIỀN!! BẮT NÓ LẠI!!', 2.4);
          setBanner('🥷', 'Tên Trộm cuỗm mất tiền lẻ rồi! Lần sau nhớ ném Dép Tông Lào ngay nhé!', 'warn');
        }
      } else if (n.ai === 'scold_speaker') {
        n.aiTimer -= dt;
        if (n.aiTimer <= 0) {
          if (state.speaker.on) {
            state.speaker.on = false;
            if (state.beggar.mood === 'dancing') state.beggar.mood = 'idle';
            setBanner('👮', 'Chú Dân Phòng đã tắt Loa Kẹo Kéo nhắc nhở trật tự xóm trọ!', '');
          }
          n.ai = 'walk';
          n.vx = n.dir * n.speed;
        }
      } else if (n.ai === 'chase_beggar') {
        n.aiTimer -= dt;
        n.walkPhase += dt * 18;
        const targetX = state.beggar.x - state.beggar.dogChaseDir * 58;
        n.x += (targetX - n.x) * Math.min(1, dt * 6);
        n.y += (CFG.BEGGAR_Y + 18 - n.y) * Math.min(1, dt * 6);
        n.dir = state.beggar.x >= n.x ? 1 : -1;
        if (n.aiTimer <= 0) {
          n.ai = 'flee';
          n.vx = n.dir * 260;
          n.y = n.baseY;
        }
      } else if (n.ai === 'slipped') {
        n.aiTimer -= dt;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.vy += 860 * dt;
        if (n.y > n.baseY) {
          n.y = n.baseY;
          n.vy = 0;
        }
        if (n.aiTimer <= 0) {
          n.rot = 0;
          n.ai = 'flee';
          n.vx = n.dir * 260;
        }
      } else if (n.ai === 'flee') {
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.y < n.baseY) {
          n.vy += 820 * dt;
        } else {
          n.y = n.baseY;
          n.vy = 0;
        }
        n.rot *= Math.pow(0.05, dt);
        n.walkPhase += dt * 17;
      }

      // Remove off-screen NPCs
      if (n.x < -140 || n.x > CFG.STAGE_W + 140) {
        state.npcs.splice(i, 1);
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.vy += pr.gravity * dt;
      pr.rot += pr.vrot * dt;
      pr.life -= dt;

      if (pr.kind === 'birdbomb') {
        // Check hit beggar head
        if (Math.hypot(pr.x - state.beggar.x, pr.y - (state.beggar.y - 68)) < 34) {
          state.projectiles.splice(i, 1);
          birdPoopBeggar();
          continue;
        }
        // Check hit NPC head
        const hitNpc = findNPCAt(pr.x, pr.y, 12);
        if (hitNpc && pr.y > hitNpc.y - 90) {
          state.projectiles.splice(i, 1);
          hitNPC(hitNpc, 'poop', pr.x);
          continue;
        }
        // Ground splat
        if (pr.y >= CFG.BEGGAR_Y + 12 || pr.life <= 0) {
          state.projectiles.splice(i, 1);
          SFX.squish();
          addParticles(pr.x, CFG.BEGGAR_Y + 10, 7, { colors: ['#ffffff', '#e2e8f0'], spdMin: 30, spdMax: 90 });
        }
        continue;
      }

      if (pr.life <= 0) {
        state.projectiles.splice(i, 1);
        resolveProjectileImpact(pr);
      }
    }
  }

  function updateFX(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.x += pop.vx * dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.25, dt);
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    for (let i = state.starbursts.length - 1; i >= 0; i--) {
      state.starbursts[i].life -= dt;
      if (state.starbursts[i].life <= 0) state.starbursts.splice(i, 1);
    }
  }

  function resetScene(clearSave) {
    state.beggar.x = CFG.BEGGAR_X;
    state.beggar.y = CFG.BEGGAR_Y;
    state.beggar.vx = 0;
    state.beggar.vy = 0;
    state.beggar.rot = 0;
    state.beggar.mood = 'idle';
    state.beggar.moodTimer = 0;
    state.beggar.idleTime = 0;
    state.beggar.wetness = 0;
    state.beggar.charred = 0;
    state.beggar.stink = 0;
    state.beggar.birdPoop = 0;
    state.beggar.bumps = 0;
    state.beggar.xrayTimer = 0;
    state.beggar.sunglasses = 0;
    state.beggar.fishOnHead = 0;
    state.beggar.speech = 'Cô bác ơi thương tình quét mã QR ủng hộ em ạ! 🥣';
    state.beggar.speechTimer = 3.2;

    state.bucket.x = CFG.BUCKET_HOME_X;
    state.bucket.y = CFG.BUCKET_HOME_Y;
    state.bucket.water = 1;
    state.bucket.tilt = 0;
    state.bucket.pouring = false;

    state.cloud.x = CFG.STORM_CLOUD_HOME_X;
    state.cloud.y = CFG.STORM_CLOUD_HOME_Y;
    state.cloud.charge = 0;
    state.cloud.raining = false;

    state.poop.x = CFG.POOP_HOME_X;
    state.poop.y = CFG.POOP_HOME_Y;
    state.poop.placedOnRoad = false;
    state.poop.respawnTimer = 0;

    state.speaker.on = false;
    state.dragging = null;
    state.npcs.length = 0;
    state.projectiles.length = 0;
    state.groundTraps.length = 0;
    state.particles.length = 0;
    state.popups.length = 0;
    state.starbursts.length = 0;
    state.npcSpawnTimer = 0.8;

    if (clearSave) {
      state.money = 0;
      state.chaos = 0;
      state.bowl.fill = 0;
    }

    // Spawn 2 initial friendly NPCs so the street feels alive immediately!
    spawnNPC('rich_guy');
    spawnNPC('auntie');
    updateHUD(true);
    setBanner('🥣', 'Sân khấu vỉa hè đã sẵn sàng — kéo Xô Nước, Mây Dông hoặc quậy tới bến!', '');
  }

  return {
    update,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    resetScene,
    triggerQRDonation,
    waveQRSign
  };
})();
