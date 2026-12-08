'use strict';

/* =======================================================================
   5. 35-STAGE WAVE, 12 CHICKEN TYPES & 14 BOSSES SPAWNER
   ======================================================================= */
function makeChicken(type, homeX, homeY, enterDelay = 0) {
  const cfg = DIFFICULTIES[state.difficulty];
  const loopBoost = 1 + (state.loopCount - 1) * 0.45;
  const baseStats = {
    normal:  { hp: 16,  r: 22, score: 120, fireCD: 3.2 },
    shades:  { hp: 30,  r: 24, score: 220, fireCD: 2.7 }, // Gà Kính Râm: bắn 2 trứng
    taser:   { hp: 28,  r: 23, score: 250, fireCD: 2.8 }, // Gà Trích Điện: tia điện & lao xuống
    armored: { hp: 58,  r: 26, score: 340, fireCD: 2.9 }, // Gà Giáp Nồi Cơm: 3 hướng
    ninja:   { hp: 26,  r: 22, score: 260, fireCD: 2.4 }, // Gà Ninja phóng phi tiêu trứng
    poop:    { hp: 36,  r: 25, score: 280, fireCD: 3.1 }, // Gà Đau Bụng thả bom shit tách 3
    cyborg:  { hp: 52,  r: 25, score: 370, fireCD: 2.6 }, // Gà Cyborg bắn đôi laser đỏ
    toxic:   { hp: 38,  r: 24, score: 310, fireCD: 2.9 }, // Gà Phù Thủy bắn Lọ Thuốc Độc giảm đạn
    pyro:    { hp: 46,  r: 24, score: 330, fireCD: 2.65 }, // MỚI: Gà Phun Lửa Ớt Hiểm bắn cầu lửa tăng tốc
    frost:   { hp: 44,  r: 24, score: 320, fireCD: 2.85 }, // MỚI: Gà Băng Giá bắn tinh thể băng tách 4 mảnh
    shield:  { hp: 48,  r: 26, score: 380, fireCD: 2.85 }, // MỚI: Gà Khiên Nồi có giáp năng lượng trước mặt
    bomber:  { hp: 34,  r: 23, score: 340, fireCD: 2.9 }   // MỚI: Gà Pháo Hoa Cảm Tử thích lao & nổ 4 tia pháo!
  };
  const st = baseStats[type] || baseStats.normal;
  const hp = Math.round(st.hp * cfg.hpMult * loopBoost);
  const shieldHp = type === 'shield' ? Math.round(32 * cfg.hpMult * loopBoost) : 0;
  return {
    type,
    homeX,
    homeY,
    x: homeX + (Math.random() - 0.5) * 260,
    y: -60 - enterDelay * 120,
    r: st.r,
    hp,
    maxHp: hp,
    shieldHp,
    maxShieldHp: shieldHp,
    score: st.score,
    fireTimer: (0.85 + Math.random() * st.fireCD) / cfg.fireRateMult,
    baseFireCD: st.fireCD,
    phase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    diveState: 'form', // 'form' | 'warn' | 'dive' | 'return'
    diveTimer: 0,
    vx: 0,
    vy: 0,
    alive: true
  };
}

function addAllyDrone() {
  const MAX_DRONES = 2;
  if (state.drones.length < MAX_DRONES) {
    const slot = state.drones.length === 0 ? -1 : 1;
    state.drones.push({
      slot,
      x: state.player.x + slot * 48,
      y: state.player.y + 8,
      fireCD: 0.45,
      life: 32,
      maxLife: 32
    });
  } else {
    for (let i = 0; i < state.drones.length; i++) state.drones[i].life = state.drones[i].maxLife;
  }
  state.hudDirty = true;
}

function renderCampaignSelector() {
  const unlocked = state.unlockedStage;
  const chapObj = CHAPTERS[state.selectedChapter - 1] || CHAPTERS[0];
  chapterTitleLbl.textContent = `2. ${chapObj.name} (ĐÃ MỞ: ${unlocked}/${MAX_STAGES})`;
  btnUnlockAll.style.display = unlocked >= MAX_STAGES ? 'none' : 'inline-block';

  chapterTabs.innerHTML = CHAPTERS.map(ch => {
    const isActive = ch.id === state.selectedChapter;
    return `<button class="chap-btn${isActive ? ' active' : ''}" data-chap="${ch.id}" type="button">${ch.short}</button>`;
  }).join('');

  const startS = (state.selectedChapter - 1) * 5 + 1;
  let html = '';
  for (let s = startS; s < startS + 5; s++) {
    const meta = STAGES_META[s];
    const isLocked = s > unlocked;
    const isActive = s === state.selectedStartStage;
    const cls = `stg-btn${meta.isBoss ? ' boss-stg' : ''}${isActive ? ' active' : ''}${isLocked ? ' locked' : ''}`;
    html += `
      <button class="${cls}" data-stg="${s}" type="button" ${isLocked ? 'disabled' : ''}>
        <span>${isLocked ? '🔒' : (meta.isBoss ? '👑' : '🎯')} ${s}</span>
        <span class="stg-sub">${meta.tag}</span>
      </button>
    `;
  }
  stageGrid.innerHTML = html;

  const chosenChap = getChapterForStage(state.selectedStartStage);
  btnStartEl.textContent = `🚀 CHIẾN MÀN ${state.selectedStartStage} (CHƯƠNG ${chosenChap})!`;
}

function startStage(stageNum) {
  state.stage = stageNum;
  saveUnlocked(stageNum);
  state.enemies = [];
  state.boss = null;
  state.rocks = [];
  state.eBullets = [];
  state.fxArcs = [];
  state.fxRings = [];
  state.waveTimer = 0;
  state.stageClearTimer = 0;
  state.diveTimer = Math.max(0.95, (2.2 - stageNum * 0.03) / DIFFICULTIES[state.difficulty].diveFreq);
  state.rockSpawnTimer = 1.65;

  const chap = getChapterForStage(stageNum);
  const meta = STAGES_META[stageNum] || STAGES_META[1];
  // Hiện banner giới thiệu gọn gàng — chờ text ẩn đi hẳn rồi gà mới bay ra!
  state.waveBanner = { text: `${CHAPTERS[chap - 1].short} — ${meta.title}`, sub: meta.sub, timer: 1.75, maxTimer: 1.75 };
  state.pendingStageNum = stageNum;
  flushHUD();
}

function spawnStageEntities(stageNum) {
  const chap = getChapterForStage(stageNum);
  const cfg = DIFFICULTIES[state.difficulty];
  const chapHpBoost = 1 + (chap - 1) * 0.11;

  function makeBoss(kind, name, baseHp, r, targetY, speed) {
    const hp = Math.round(baseHp * cfg.hpMult * (1 + (state.loopCount - 1) * 0.45));
    return {
      kind, name, x: W / 2, y: -125, targetY, r, hp, maxHp: hp,
      dir: 1, speed, hitFlash: 0,
      attackTimer: 1.0, specialTimer: 3.2, summonTimer: 6.0,
      spiralAng: 0, laserWarn: 0, laserActive: 0, laserXs: [W / 2],
      dashState: 'idle', dashTimer: 5.0, dashTx: W / 2, dashTy: H - 205,
      alive: true
    };
  }

  function scaleChicken(en) {
    en.hp = Math.round(en.hp * chapHpBoost);
    en.maxHp = en.hp;
    if (en.shieldHp > 0) {
      en.shieldHp = Math.round(en.shieldHp * chapHpBoost);
      en.maxShieldHp = en.shieldHp;
    }
    return en;
  }

  function spawnGrid(rows, cols, picker) {
    const stepX = Math.min(92, (W - 200) / Math.max(1, cols - 1));
    const startX = (W - stepX * (cols - 1)) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const type = picker(r, c);
        if (!type) continue;
        const en = makeChicken(type, startX + c * stepX, 72 + r * 56, r * 0.22 + c * 0.04);
        state.enemies.push(scaleChicken(en));
      }
    }
  }

  function spawnSwirl(innerN, outerN, innerPicker, outerPicker) {
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? innerN : outerN;
      const rx = ring === 0 ? 185 : 325;
      const ry = ring === 0 ? 82 : 138;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const type = ring === 0 ? innerPicker(i) : outerPicker(i);
        const en = scaleChicken(makeChicken(type, W / 2 + Math.cos(ang) * rx, 195 + Math.sin(ang) * ry, i * 0.05));
        en.orbitRing = ring;
        en.orbitAng = ang;
        en.orbitRx = rx;
        en.orbitRy = ry;
        state.enemies.push(en);
      }
    }
  }

  // 35 Distinct Stages across 7 Chapters (14 Boss Stages + 21 Varied Formation Stages!)
  if (stageNum === 1) {
    spawnGrid(4, 8, (r, c) => (r === 0 && (c === 2 || c === 5)) ? 'poop' : (r === 0 || (r === 1 && (c === 1 || c === 6))) ? 'shades' : 'normal');
  } else if (stageNum === 2) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        const vOff = Math.abs(c - 4) * 15;
        const type = r === 0 ? (c % 2 === 0 ? 'ninja' : 'taser') : (r === 1 && (c === 2 || c === 6)) ? 'toxic' : (r === 1 && c % 2 === 0) ? 'taser' : (r === 2 && (c === 1 || c === 4 || c === 7)) ? 'poop' : 'normal';
        state.enemies.push(makeChicken(type, 110 + c * 85, 70 + r * 56 + vOff, r * 0.24 + c * 0.04));
      }
    }
  } else if (stageNum === 3) {
    state.boss = makeBoss('miniboss', '🤖 GÀ MÁY NỒI CƠM', 820, 62, 128, 145);
    state.enemies.push(makeChicken('ninja', 165, 175, 0.2), makeChicken('toxic', W - 165, 175, 0.2));
  } else if (stageNum === 4) {
    spawnGrid(4, 8, (r, c) => r === 3 && c % 2 === 0 ? 'armored' : r === 0 ? (c % 2 === 0 ? 'toxic' : 'poop') : r === 1 ? 'shades' : 'normal');
  } else if (stageNum === 5) {
    state.boss = makeBoss('king', '🐔 ĐẠI CA GÀ TRỐNG', 1350, 74, 132, 148);
    state.enemies.push(makeChicken('taser', 150, 172, 0.2), makeChicken('taser', W - 150, 172, 0.2));
  } else if (stageNum === 6) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        const vOff = (4 - Math.abs(c - 4)) * 16;
        const type = r === 0 ? (c % 2 === 0 ? 'cyborg' : 'taser') : r === 1 ? 'taser' : (r === 2 && c % 2 === 1) ? 'shades' : 'normal';
        state.enemies.push(scaleChicken(makeChicken(type, 108 + c * 85, 68 + r * 54 + vOff, r * 0.22 + c * 0.04)));
      }
    }
  } else if (stageNum === 7) {
    spawnGrid(4, 9, (r, c) => (r === 1 && (c === 2 || c === 6)) ? 'bomber' : (r === 1 && c % 3 === 1) ? 'toxic' : (r + c) % 3 === 0 ? 'ninja' : (r === 0 || r === 2) && c % 2 === 0 ? 'poop' : 'taser');
  } else if (stageNum === 8) {
    state.boss = makeBoss('volt_boss', '⚡ GÀ CỘT ĐIỆN CAO THẾ', 1580, 68, 126, 165);
    state.enemies.push(makeChicken('taser', 145, 170, 0.2), makeChicken('cyborg', W / 2, 215, 0.3), makeChicken('taser', W - 145, 170, 0.2));
  } else if (stageNum === 9) {
    spawnSwirl(10, 16, i => i % 2 === 0 ? 'cyborg' : 'taser', i => i % 3 === 0 ? 'armored' : i % 2 === 0 ? 'taser' : 'ninja');
  } else if (stageNum === 10) {
    state.boss = makeBoss('tesla_boss', '🔌 TRÙM TRẠM BIẾN ÁP', 1980, 74, 128, 168);
    state.enemies.push(makeChicken('cyborg', 140, 170, 0.2), makeChicken('cyborg', W - 140, 170, 0.2));
  } else if (stageNum === 11) {
    spawnGrid(4, 8, (r, c) => r === 3 ? (c % 2 === 0 ? 'armored' : 'poop') : r === 0 ? (c % 2 === 0 ? 'toxic' : 'poop') : r === 1 ? 'ninja' : 'shades');
  } else if (stageNum === 12) {
    spawnGrid(4, 9, (r, c) => r === 3 && c % 2 === 0 ? 'shield' : (r === 0 || r === 2) ? (c % 2 === 0 ? 'cyborg' : 'armored') : (c % 3 === 0 ? 'toxic' : c % 2 === 0 ? 'ninja' : 'taser'));
  } else if (stageNum === 13) {
    state.boss = makeBoss('hotpot_boss', '🍲 NỒI LẨU GÀ BÀ TƯ', 2250, 72, 130, 152);
    state.enemies.push(makeChicken('toxic', 155, 175, 0.2), makeChicken('poop', W - 155, 175, 0.2));
  } else if (stageNum === 14) {
    const pool = ['cyborg', 'toxic', 'shield', 'bomber', 'armored', 'poop', 'ninja', 'taser', 'shades'];
    const rows = [3, 5, 7, 9, 5];
    let idx = 0;
    for (let r = 0; r < rows.length; r++) {
      const cnt = rows[r];
      const stepX = 82;
      const startX = W / 2 - ((cnt - 1) * stepX) / 2;
      for (let c = 0; c < cnt; c++) {
        state.enemies.push(scaleChicken(makeChicken(pool[idx++ % pool.length], startX + c * stepX, 66 + r * 52, r * 0.2 + c * 0.04)));
      }
    }
  } else if (stageNum === 15) {
    state.boss = makeBoss('shogun_boss', '🥷 NHẪN GIẢ GÀ ĐỎ ĐẠI CA', 2650, 74, 126, 185);
    state.enemies.push(makeChicken('ninja', 140, 170, 0.2), makeChicken('ninja', W - 140, 170, 0.2));
  } else if (stageNum === 16) {
    const elite = ['cyborg', 'armored', 'ninja', 'taser', 'poop', 'bomber'];
    spawnSwirl(14, 18, i => i % 2 === 0 ? 'cyborg' : 'shield', i => elite[i % elite.length]);
  } else if (stageNum === 17) {
    spawnGrid(4, 10, (r, c) => (c === 4 || c === 5) ? null : r === 0 ? 'cyborg' : r === 1 ? (c % 2 === 0 ? 'toxic' : 'poop') : r === 2 ? 'ninja' : (c % 2 === 0 ? 'shield' : 'armored'));
  } else if (stageNum === 18) {
    state.boss = makeBoss('fortress_boss', '🛡️ PHÁO ĐÀI TRỨNG THÉP', 3050, 78, 130, 158);
    state.enemies.push(makeChicken('shield', 145, 180, 0.2), makeChicken('toxic', 240, 210, 0.3), makeChicken('cyborg', W - 240, 210, 0.3), makeChicken('shield', W - 145, 180, 0.2));
  } else if (stageNum === 19) {
    const guard = ['cyborg', 'toxic', 'shield', 'bomber', 'armored', 'poop', 'ninja', 'taser'];
    spawnGrid(4, 9, (r, c) => guard[(r * 3 + c) % guard.length]);
  } else if (stageNum === 20) {
    state.boss = makeBoss('emperor', '👑 HOÀNG ĐẾ GÀ VŨ TRỤ', 3850, 82, 128, 178);
    state.enemies.push(
      makeChicken('cyborg', 135, 170, 0.2),
      makeChicken('poop', 235, 210, 0.35),
      makeChicken('ninja', W - 235, 210, 0.35),
      makeChicken('cyborg', W - 135, 170, 0.2)
    );
  } else if (stageNum === 21) {
    // Chapter 5: Lò Nướng Than Hoa — X-Formation featuring Gà Phun Lửa!
    spawnGrid(4, 9, (r, c) => (r === c || r + c === 8 || c === 4) ? 'pyro' : r === 3 ? 'armored' : (c % 2 === 0 ? 'bomber' : 'shades'));
  } else if (stageNum === 22) {
    // Fire & Ice Clash!
    spawnGrid(4, 9, (r, c) => c < 4 ? (r % 2 === 0 ? 'pyro' : 'bomber') : c > 4 ? (r % 2 === 0 ? 'frost' : 'taser') : 'shield');
  } else if (stageNum === 23) {
    state.boss = makeBoss('grill_boss', '🔥 LÒ NƯỚNG GÀ THAN HOA', 4050, 76, 128, 162);
    state.enemies.push(
      scaleChicken(makeChicken('pyro', 150, 175, 0.2)),
      scaleChicken(makeChicken('bomber', 250, 210, 0.3)),
      scaleChicken(makeChicken('pyro', W - 150, 175, 0.2))
    );
  } else if (stageNum === 24) {
    // Kamikaze & Shield Wall
    spawnGrid(4, 9, (r, c) => r === 3 ? (c % 2 === 0 ? 'shield' : 'armored') : r === 0 ? 'pyro' : r === 1 ? 'bomber' : (c % 3 === 0 ? 'toxic' : 'poop'));
  } else if (stageNum === 25) {
    state.boss = makeBoss('chili_boss', '🌶️ VUA GÀ NƯỚNG MUỐI ỚT', 4550, 78, 126, 184);
    state.enemies.push(
      scaleChicken(makeChicken('pyro', 140, 172, 0.2)),
      scaleChicken(makeChicken('bomber', W / 2, 216, 0.3)),
      scaleChicken(makeChicken('pyro', W - 140, 172, 0.2))
    );
  } else if (stageNum === 26) {
    // Chapter 6: Tủ Lạnh Đông Đá — Snowflake Formation!
    const rows = [3, 7, 9, 7, 3];
    for (let r = 0; r < rows.length; r++) {
      const cnt = rows[r];
      const stepX = 80;
      const startX = W / 2 - ((cnt - 1) * stepX) / 2;
      for (let c = 0; c < cnt; c++) {
        const type = (r === 4 || c === 0 || c === cnt - 1) ? 'shield' : (r % 2 === 0 ? 'frost' : (c % 2 === 0 ? 'frost' : 'cyborg'));
        state.enemies.push(scaleChicken(makeChicken(type, startX + c * stepX, 64 + r * 52, r * 0.2 + c * 0.04)));
      }
    }
  } else if (stageNum === 27) {
    // Mirror Shield & Cyber Phalanx
    spawnGrid(4, 9, (r, c) => r === 3 ? 'shield' : r === 2 ? (c % 2 === 0 ? 'frost' : 'taser') : r === 1 ? 'cyborg' : (c % 2 === 0 ? 'toxic' : 'frost'));
  } else if (stageNum === 28) {
    state.boss = makeBoss('fridge_boss', '🧊 TỦ LẠNH GÀ ĐÔNG ĐÁ', 4950, 78, 128, 164);
    state.enemies.push(
      scaleChicken(makeChicken('frost', 145, 176, 0.2)),
      scaleChicken(makeChicken('shield', 240, 212, 0.3)),
      scaleChicken(makeChicken('shield', W - 240, 212, 0.3)),
      scaleChicken(makeChicken('frost', W - 145, 176, 0.2))
    );
  } else if (stageNum === 29) {
    // Blizzard 36-Chicken Twin Swirl!
    const blizz = ['frost', 'bomber', 'cyborg', 'taser', 'ninja'];
    spawnSwirl(14, 22, i => i % 2 === 0 ? 'frost' : 'shield', i => blizz[i % blizz.length]);
  } else if (stageNum === 30) {
    state.boss = makeBoss('frost_boss', '❄️ NỮ HOÀNG GÀ KEM ĐÁ', 5450, 80, 126, 182);
    state.enemies.push(
      scaleChicken(makeChicken('frost', 140, 170, 0.2)),
      scaleChicken(makeChicken('toxic', 235, 212, 0.3)),
      scaleChicken(makeChicken('frost', W - 235, 212, 0.3)),
      scaleChicken(makeChicken('frost', W - 140, 170, 0.2))
    );
  } else if (stageNum === 31) {
    // Chapter 7: Thiên Hà Gà Đại Đế — Arrowhead All 12 Types!
    const all12 = ['pyro', 'frost', 'shield', 'bomber', 'cyborg', 'toxic', 'armored', 'poop', 'ninja', 'taser', 'shades', 'normal'];
    let k = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        const vOff = Math.abs(c - 4) * 14;
        state.enemies.push(scaleChicken(makeChicken(all12[k++ % all12.length], 106 + c * 86, 64 + r * 52 + vOff, r * 0.2 + c * 0.04)));
      }
    }
  } else if (stageNum === 32) {
    // Kamikaze & Witch Chaos!
    spawnGrid(4, 10, (r, c) => (c === 4 || c === 5) && r === 3 ? null : r === 0 ? (c % 2 === 0 ? 'pyro' : 'frost') : r === 1 ? (c % 2 === 0 ? 'bomber' : 'toxic') : r === 2 ? 'cyborg' : 'shield');
  } else if (stageNum === 33) {
    state.boss = makeBoss('titan_boss', '🛸 CHIẾN HẠM NỒI CƠM TITAN', 5950, 82, 128, 174);
    state.enemies.push(
      scaleChicken(makeChicken('shield', 140, 176, 0.2)),
      scaleChicken(makeChicken('pyro', 235, 210, 0.3)),
      scaleChicken(makeChicken('frost', W - 235, 210, 0.3)),
      scaleChicken(makeChicken('shield', W - 140, 176, 0.2))
    );
  } else if (stageNum === 34) {
    // 40-Chicken Final Gauntlet Swirl!
    const elites = ['pyro', 'frost', 'shield', 'bomber', 'cyborg', 'toxic', 'ninja', 'poop'];
    spawnSwirl(16, 24, i => i % 2 === 0 ? 'shield' : 'cyborg', i => elites[i % elites.length]);
  } else {
    // STAGE 35 ULTIMATE BOSS: GÀ ĐẠI ĐẾ VÔ CỰC!
    state.boss = makeBoss('omega_boss', '🌟 GÀ ĐẠI ĐẾ VÔ CỰC', 6950, 86, 126, 190);
    state.enemies.push(
      scaleChicken(makeChicken('shield', 130, 172, 0.2)),
      scaleChicken(makeChicken('pyro', 225, 210, 0.32)),
      scaleChicken(makeChicken('frost', W - 225, 210, 0.32)),
      scaleChicken(makeChicken('shield', W - 130, 172, 0.2))
    );
  }
}

/* =======================================================================
   6. GAMEPLAY ACTIONS (START, FIRE, BATTERY BOMB, DAMAGE, DROPS)
   ======================================================================= */
function startNewGame(keepLoop = false, startAtStage = state.selectedStartStage) {
  audio.unlock();
  audio.playPickup(true);

  const targetStage = keepLoop ? 1 : Math.max(1, Math.min(state.unlockedStage, startAtStage || 1));

  if (!keepLoop) {
    state.loopCount = 1;
    state.score = 0;
    state.player.hp = state.player.maxHp;
    state.player.weaponType = 'spread';
    // Cho cấp súng khởi đầu tương ứng khi vào thẳng các Chương sau!
    state.player.weaponLevel = targetStage >= 26 ? 5 : targetStage >= 16 ? 4 : targetStage >= 11 ? 3 : targetStage >= 6 ? 2 : 1;
    state.player.bombs = 3;
  } else {
    state.loopCount++;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 45);
    state.player.bombs = Math.min(5, state.player.bombs + 1);
  }

  state.player.x = W / 2;
  state.player.y = H - 64;
  state.player.targetX = W / 2;
  state.player.targetY = H - 64;
  state.player.heat = 0;
  state.player.overheated = false;
  state.player.doubleTimer = 0;
  state.player.invuln = 1.4;
  state.player.shockTimer = 0;

  state.pBullets = [];
  state.eBullets = [];
  state.drops = [];
  state.drones = [];
  state.particles = [];
  state.starbursts = [];
  state.popups = [];
  state.fxArcs = [];
  state.fxRings = [];
  state.batteryBomb = null;
  state.pendingStageNum = null;

  // Tặng sẵn 1 Bot Drone trợ thủ khi xuất kích!
  addAllyDrone();

  state.phase = 'playing';
  overlayMenu.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayEnd.classList.add('hidden');
  canvas.classList.remove('show-cursor');
  refreshCanvasMap();

  startStage(targetStage);
}

// Static weapon pattern tables (allocated once, ZERO per-shot allocations!)
const SPREAD_PATTERNS = {
  1: [{ dx: 0, vx: 0, dmg: 9 }],
  2: [{ dx: -10, vx: -28, dmg: 7.5 }, { dx: 10, vx: 28, dmg: 7.5 }],
  3: [{ dx: 0, vx: 0, dmg: 8 }, { dx: -12, vx: -90, dmg: 6.5 }, { dx: 12, vx: 90, dmg: 6.5 }],
  4: [
    { dx: 0, vx: 0, dmg: 8 },
    { dx: -10, vx: -68, dmg: 6.5 }, { dx: 10, vx: 68, dmg: 6.5 },
    { dx: -16, vx: -145, dmg: 6 }, { dx: 16, vx: 145, dmg: 6 }
  ],
  5: [
    { dx: -7, vx: -22, dmg: 7.5 }, { dx: 7, vx: 22, dmg: 7.5 },
    { dx: -14, vx: -88, dmg: 6.5 }, { dx: 14, vx: 88, dmg: 6.5 },
    { dx: -20, vx: -165, dmg: 6 }, { dx: 20, vx: 165, dmg: 6 }
  ]
};
const LASER_OFFSETS = { 1: [0], 2: [-11, 11], 3: [-16, 0, 16], 4: [-20, -7, 7, 20], 5: [-26, -13, 0, 13, 26] };
const PLASMA_OFFSETS = { 1: [0], 2: [-13, 13], 3: [-18, 0, 18], 4: [-22, -8, 8, 22], 5: [-28, -14, 0, 14, 28] };
const LIGHTNING_OFFSETS = { 1: [0], 2: [-12, 12], 3: [-18, 0, 18], 4: [-22, -8, 8, 22], 5: [-26, -13, 0, 13, 26] };
const FLAME_VXS = { 1: [0], 2: [-42, 42], 3: [-78, 0, 78], 4: [-108, -36, 36, 108], 5: [-130, -65, 0, 65, 130] };
const HOMING_SPECS = {
  1: [{ dx: 0, vx: 0, dmg: 8.5 }],
  2: [{ dx: -14, vx: -95, dmg: 7 }, { dx: 14, vx: 95, dmg: 7 }],
  3: [{ dx: 0, vx: 0, dmg: 7 }, { dx: -16, vx: -135, dmg: 6.5 }, { dx: 16, vx: 135, dmg: 6.5 }],
  4: [{ dx: -10, vx: -60, dmg: 6.5 }, { dx: 10, vx: 60, dmg: 6.5 }, { dx: -20, vx: -165, dmg: 6 }, { dx: 20, vx: 165, dmg: 6 }],
  5: [{ dx: 0, vx: 0, dmg: 6.5 }, { dx: -12, vx: -80, dmg: 6 }, { dx: 12, vx: 80, dmg: 6 }, { dx: -22, vx: -180, dmg: 5.8 }, { dx: 22, vx: 180, dmg: 5.8 }]
};
const SANDAL_SPECS = {
  1: [{ dx: 0, phase: 0, amp: 130, dmg: 9.5 }],
  2: [{ dx: -12, phase: 0, amp: 150, dmg: 7.5 }, { dx: 12, phase: Math.PI, amp: 150, dmg: 7.5 }],
  3: [{ dx: 0, phase: 0, amp: 85, dmg: 7.5 }, { dx: -14, phase: 0, amp: 185, dmg: 7 }, { dx: 14, phase: Math.PI, amp: 185, dmg: 7 }],
  4: [
    { dx: -8, phase: 0, amp: 110, dmg: 6.5 }, { dx: 8, phase: Math.PI, amp: 110, dmg: 6.5 },
    { dx: -18, phase: 0.7, amp: 215, dmg: 6 }, { dx: 18, phase: Math.PI + 0.7, amp: 215, dmg: 6 }
  ],
  5: [
    { dx: 0, phase: 0, amp: 70, dmg: 6.5 },
    { dx: -12, phase: 0.4, amp: 150, dmg: 6 }, { dx: 12, phase: Math.PI + 0.4, amp: 150, dmg: 6 },
    { dx: -22, phase: 1.0, amp: 230, dmg: 5.8 }, { dx: 22, phase: Math.PI + 1.0, amp: 230, dmg: 5.8 }
  ]
};
const VCD_SPECS = {
  2: [{ dx: -12, vx: -155, dmg: 7.8 }, { dx: 12, vx: 155, dmg: 7.8 }],
  3: [{ dx: 0, vx: 0, dmg: 7.5 }, { dx: -14, vx: -195, dmg: 7.2 }, { dx: 14, vx: 195, dmg: 7.2 }],
  4: [{ dx: -8, vx: -95, dmg: 7 }, { dx: 8, vx: 95, dmg: 7 }, { dx: -18, vx: -230, dmg: 6.5 }, { dx: 18, vx: 230, dmg: 6.5 }],
  5: [{ dx: 0, vx: 0, dmg: 7 }, { dx: -10, vx: -125, dmg: 6.5 }, { dx: 10, vx: 125, dmg: 6.5 }, { dx: -20, vx: -245, dmg: 6.2 }, { dx: 20, vx: 245, dmg: 6.2 }]
};
const WEAPON_CD = { spread: 0.16, laser: 0.145, plasma: 0.215, homing: 0.195, sandal_shot: 0.18, lightning: 0.175, flame: 0.215, boomerang: 0.19 };
const WEAPON_HEAT = { spread: 4.3, laser: 4.8, plasma: 5.4, homing: 5.0, sandal_shot: 4.5, lightning: 4.7, flame: 5.2, boomerang: 4.6 };

function firePlayerWeapon() {
  const pl = state.player;
  if (pl.overheated || pl.fireCooldown > 0) return;

  const wType = pl.weaponType;
  const lvl = pl.weaponLevel;
  pl.fireCooldown = WEAPON_CD[wType] || 0.16;
  pl.heat = Math.min(100, pl.heat + (WEAPON_HEAT[wType] || 4.4));
  if (pl.heat >= 100) {
    pl.overheated = true;
    audio.playOverheat();
    addPopup(pl.x, pl.y - 36, '🔥 QUÁ NHIỆT!', '#ff5252', true);
    state.hudDirty = true;
  }

  audio.playShoot(wType === 'laser' || wType === 'plasma' || wType === 'lightning');

  const isX2 = pl.doubleTimer > 0;
  const fireVolley = (yOff, spreadBonus) => {
    if (wType === 'spread') {
      const list = SPREAD_PATTERNS[lvl] || SPREAD_PATTERNS[5];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        state.pBullets.push({
          x: pl.x + p.dx, y: pl.y - 26 + yOff, vx: p.vx + spreadBonus, vy: -680, r: 6, dmg: p.dmg, kind: 'spread'
        });
      }
    } else if (wType === 'laser') {
      const offsets = LASER_OFFSETS[lvl] || LASER_OFFSETS[5];
      const dmg = lvl === 1 ? 10.5 : lvl === 2 ? 8.5 : lvl === 3 ? 7.5 : lvl === 4 ? 6.5 : 6;
      for (let i = 0; i < offsets.length; i++) {
        state.pBullets.push({
          x: pl.x + offsets[i], y: pl.y - 28 + yOff, vx: spreadBonus * 0.4, vy: -880, r: 5.5, dmg, kind: 'laser'
        });
      }
    } else if (wType === 'plasma') {
      const offsets = PLASMA_OFFSETS[lvl] || PLASMA_OFFSETS[5];
      const dmg = lvl === 1 ? 9 : lvl === 2 ? 7.5 : lvl === 3 ? 7 : lvl === 4 ? 6.5 : 6;
      const pierce = lvl >= 3 ? 3 : 2;
      for (let i = 0; i < offsets.length; i++) {
        state.pBullets.push({
          x: pl.x + offsets[i], y: pl.y - 28 + yOff, vx: spreadBonus * 0.5, vy: -580, r: 9.5, dmg, kind: 'plasma',
          pierce, hitList: null
        });
      }
    } else if (wType === 'homing') {
      const specs = HOMING_SPECS[lvl] || HOMING_SPECS[5];
      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        state.pBullets.push({
          x: pl.x + sp.dx, y: pl.y - 24 + yOff, vx: sp.vx + spreadBonus, vy: -480, r: 6.5, dmg: sp.dmg,
          kind: 'homing', target: null, retargetCD: 0
        });
      }
    } else if (wType === 'lightning') {
      // MỚI 1: ĐẠN SÉT LAN (bắn nhanh + giật điện nhảy sang 1-2 gà kế bên!)
      const offsets = LIGHTNING_OFFSETS[lvl] || LIGHTNING_OFFSETS[5];
      const dmg = lvl === 1 ? 9.5 : lvl === 2 ? 7.8 : lvl === 3 ? 7.0 : lvl === 4 ? 6.2 : 5.8;
      const chainMax = lvl >= 3 ? 2 : 1;
      for (let i = 0; i < offsets.length; i++) {
        state.pBullets.push({
          x: pl.x + offsets[i], y: pl.y - 28 + yOff, vx: spreadBonus * 0.45, vy: -820, r: 6, dmg,
          kind: 'lightning', chainMax
        });
      }
    } else if (wType === 'flame') {
      // MỚI 2: ĐẠN CẦU LỬA (nổ lan diện rộng AoE thiêu đốt đàn gà!)
      const vxs = FLAME_VXS[lvl] || FLAME_VXS[5];
      const dmg = lvl === 1 ? 11 : lvl === 2 ? 8.8 : lvl === 3 ? 7.8 : lvl === 4 ? 7.0 : 6.5;
      const aoeR = 48 + lvl * 6;
      for (let i = 0; i < vxs.length; i++) {
        state.pBullets.push({
          x: pl.x + vxs[i] * 0.11, y: pl.y - 26 + yOff, vx: vxs[i] + spreadBonus, vy: -590, r: 9, dmg,
          kind: 'flame', aoeR
        });
      }
    } else if (wType === 'boomerang') {
      // MỚI 3: ĐĨA VCD 2000 (xuyên gà & dội tường bật lại càn quét sân chơi!)
      const pierce = lvl >= 4 ? 3 : 2;
      const bounces = lvl >= 3 ? 2 : 1;
      if (lvl === 1) {
        state.vcdSide = -state.vcdSide;
        state.pBullets.push({
          x: pl.x, y: pl.y - 26 + yOff, vx: state.vcdSide * 125 + spreadBonus, vy: -560, r: 9.5, dmg: 9.5,
          kind: 'boomerang', pierce, bounces, hitList: null, rot: 0
        });
      } else {
        const specs = VCD_SPECS[lvl] || VCD_SPECS[5];
        for (let i = 0; i < specs.length; i++) {
          const sp = specs[i];
          state.pBullets.push({
            x: pl.x + sp.dx, y: pl.y - 26 + yOff, vx: sp.vx + spreadBonus, vy: -560, r: 9.5, dmg: sp.dmg,
            kind: 'boomerang', pierce, bounces, hitList: null, rot: i * 1.1
          });
        }
      }
    } else {
      const specs = SANDAL_SPECS[lvl] || SANDAL_SPECS[5];
      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        state.pBullets.push({
          x: pl.x + sp.dx, y: pl.y - 24 + yOff, vx: 0, vy: -610, r: 8.5, dmg: sp.dmg,
          kind: 'sandal_shot', age: 0, phase: sp.phase + (yOff ? 0.9 : 0), amp: sp.amp
        });
      }
    }
  };

  if (isX2) {
    fireVolley(0, -18);
    fireVolley(-18, 18);
  } else {
    fireVolley(0, 0);
  }
  // Giới hạn tổng số đạn người chơi tránh tụt FPS khi Cấp 5 + x2!
  if (state.pBullets.length > 135) {
    state.pBullets.splice(0, state.pBullets.length - 135);
  }
}

function useBatteryBomb() {
  if (state.phase !== 'playing') return;
  const pl = state.player;
  if (pl.bombs <= 0 || state.batteryBomb) return;

  pl.bombs--;
  pl.heat = Math.max(0, pl.heat - 50);
  pl.overheated = false;
  audio.playBatteryThrow();

  // Ném bình Ắc Quy 12V bay vút lên giữa đàn gà rồi phát điện giật toàn màn!
  const tx = Math.max(120, Math.min(W - 120, pl.x));
  const ty = Math.max(145, Math.min(pl.y - 110, H * 0.38));
  state.batteryBomb = {
    phase: 'fly',
    startX: pl.x,
    startY: pl.y - 18,
    x: pl.x,
    y: pl.y - 18,
    tx,
    ty,
    t: 0,
    flyDur: 0.24,
    rot: 0,
    zapTimer: 0,
    zapDur: 0.72,
    ringR: 22,
    targets: []
  };
  spawnParticles(pl.x, pl.y - 16, '#38e8ff', 6, 130);
  flushHUD();
}

function spawnDrop(x, y, forcePower = false) {
  const roll = Math.random();
  let hasX2OnScreen = false;
  for (let i = 0; i < state.drops.length; i++) {
    if (state.drops[i].kind === 'double_shot') { hasX2OnScreen = true; break; }
  }
  if (forcePower || roll < 0.026) {
    state.drops.push({ x, y, vy: 112, kind: 'powerup', r: 17 });
  } else if (roll < 0.038 && !hasX2OnScreen && state.player.doubleTimer < 4) {
    state.drops.push({ x, y, vy: 110, kind: 'double_shot', r: 17 });
  } else if (roll < 0.081) {
    state.drops.push({ x, y, vy: 108, kind: 'medkit', r: 16 });
  } else if (roll < 0.145) {
    const wType = Math.random() < 0.18
      ? state.player.weaponType
      : WEAPON_KEYS[Math.floor(Math.random() * WEAPON_KEYS.length)];
    state.drops.push({ x, y, vy: 115, kind: wType, r: 16 });
  } else if (roll < 0.172) {
    state.drops.push({ x, y, vy: 112, kind: 'drone', r: 16 });
  } else if (roll < 0.194) {
    state.drops.push({ x, y, vy: 110, kind: 'battery', r: 17 });
  } else if (roll < 0.302) {
    state.drops.push({ x, y, vy: 126, kind: 'drumstick', r: 14 });
  }
}

function triggerFlameAoE(x, y, aoeR, dmg, skipTarget) {
  const rSq = aoeR * aoeR;
  const splashDmg = dmg * 0.52;
  if (state.fxRings.length < 14) {
    state.fxRings.push({ x, y, r: 10, maxR: aoeR, color: '#fb923c', life: 0.2, maxLife: 0.2 });
  }
  audio.playFlamePop();
  spawnParticles(x, y, '#fb923c', 4, 150);
  for (let i = 0; i < state.enemies.length; i++) {
    const en = state.enemies[i];
    if (!en.alive || en === skipTarget) continue;
    const dx = en.x - x, dy = en.y - y;
    if (dx * dx + dy * dy <= rSq) {
      damageEnemy(en, splashDmg, false);
    }
  }
  for (let i = 0; i < state.rocks.length; i++) {
    const rk = state.rocks[i];
    if (!rk.alive || rk === skipTarget) continue;
    const dx = rk.x - x, dy = rk.y - y;
    if (dx * dx + dy * dy <= rSq) {
      rk.hp -= splashDmg;
      if (rk.hp <= 0) {
        rk.alive = false;
        addScore(rk.kind === 'trash_barrel' ? 160 : 95);
      }
    }
  }
}

function triggerChainLightning(srcEn, dmg, chainMax) {
  const rangeSq = 148 * 148;
  let prevX = srcEn.x, prevY = srcEn.y;
  let lastHit = srcEn;
  let secondHit = null;
  for (let c = 0; c < chainMax; c++) {
    let best = null, bestSq = rangeSq;
    for (let i = 0; i < state.enemies.length; i++) {
      const en = state.enemies[i];
      if (!en.alive || en === srcEn || en === lastHit || en === secondHit) continue;
      const dx = en.x - prevX, dy = en.y - prevY;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestSq) { bestSq = dSq; best = en; }
    }
    if (!best) break;
    if (state.fxArcs.length < 16) {
      state.fxArcs.push({ x1: prevX, y1: prevY, x2: best.x, y2: best.y, life: 0.14, maxLife: 0.14 });
    }
    audio.playChainZap();
    damageEnemy(best, dmg * 0.58, false);
    prevX = best.x; prevY = best.y;
    if (c === 0) secondHit = best;
    lastHit = best;
  }
}

function damageEnemy(en, dmg, ignoreShield = false) {
  if (!en.alive) return;
  // Gà Khiên Nồi: hấp thụ đòn đánh vào lớp khiên năng lượng trước!
  if (!ignoreShield && en.shieldHp > 0) {
    en.shieldHp -= dmg;
    en.hitFlash = 0.06;
    audio.playHitArmor();
    spawnParticles(en.x, en.y + en.r * 0.5, '#38e8ff', 3, 120);
    if (en.shieldHp <= 0) {
      en.shieldHp = 0;
      spawnParticles(en.x, en.y, '#38e8ff', 9, 190);
      addPopup(en.x, en.y - 16, '💥 VỠ KHIÊN!', '#67e8f9');
    }
    return;
  }
  en.hp -= dmg;
  en.hitFlash = 0.08;
  if (en.hp <= 0) {
    en.alive = false;
    audio.playChickenCluck();
    addScore(en.score);
    spawnParticles(en.x, en.y, '#ffffff', 6, 165);
    spawnParticles(en.x, en.y, '#facc15', 4, 125);
    // Gà Pháo Hoa Cảm Tử: nổ 4 tia pháo chéo khi bị hạ ở khoảng cách an toàn!
    if (en.type === 'bomber' && en.y < state.player.y - 95 && state.eBullets.length < 88) {
      const sp = 148 * DIFFICULTIES[state.difficulty].bulletSpeedMult;
      state.eBullets.push(
        { x: en.x, y: en.y, vx: -sp, vy: sp, r: 7, kind: 'spark_e' },
        { x: en.x, y: en.y, vx: sp, vy: sp, r: 7, kind: 'spark_e' },
        { x: en.x, y: en.y, vx: -sp, vy: -sp * 0.7, r: 7, kind: 'spark_e' },
        { x: en.x, y: en.y, vx: sp, vy: -sp * 0.7, r: 7, kind: 'spark_e' }
      );
      spawnParticles(en.x, en.y, '#fb7185', 6, 180);
    }
    const isTough = en.type === 'armored' || en.type === 'cyborg' || en.type === 'shield';
    spawnDrop(en.x, en.y, isTough && Math.random() < 0.06);
    state.hudDirty = true;
  } else if (en.type === 'armored' || en.type === 'cyborg' || en.type === 'shield') {
    audio.playHitArmor();
  }
}

const BOSS_SCORE_MAP = {
  miniboss: 1800, king: 2400, volt_boss: 2600, tesla_boss: 3500,
  hotpot_boss: 3500, shogun_boss: 4500, fortress_boss: 4500, emperor: 6200,
  grill_boss: 5600, chili_boss: 6800, fridge_boss: 7400, frost_boss: 8400,
  titan_boss: 9500, omega_boss: 15000
};
const BOSS_BOOM_MAP = {
  miniboss: 'NỔ NỒI CƠM!!', king: 'NƯỚNG CHÍN BOSS!!', volt_boss: 'CHẬP MẠCH CỘT ĐIỆN!!',
  tesla_boss: 'NỔ TRẠM BIẾN ÁP!!', hotpot_boss: 'TẮT BẾP NỒI LẨU!!', shogun_boss: 'GÃY KIẾM NHẪN GIẢ!!',
  fortress_boss: 'VỠ PHÁO ĐÀI TRỨNG!!', emperor: 'HẠ GỤC HOÀNG ĐẾ!!',
  grill_boss: 'DẬP TẮT LÒ THAN!!', chili_boss: 'CHÁY XÉM MUỐI ỚT!!',
  fridge_boss: 'RÃ ĐÔNG TỦ LẠNH!!', frost_boss: 'TAN CHẢY NỮ HOÀNG!!',
  titan_boss: 'CHÌM CHIẾN HẠM!!', omega_boss: 'PHÁ ĐẢO ĐẠI ĐẾ!!'
};

function damageBoss(dmg) {
  const b = state.boss;
  if (!b || !b.alive) return;
  b.hp -= dmg;
  b.hitFlash = 0.07;
  if (b.hp <= 0) {
    b.hp = 0;
    b.alive = false;
    audio.playSuperSandal();
    triggerShake(0.65, 14);
    addScore(BOSS_SCORE_MAP[b.kind] || 3000);
    for (let i = 0; i < 6; i++) {
      spawnParticles(
        b.x + (Math.random() - 0.5) * 110,
        b.y + (Math.random() - 0.5) * 90,
        i % 2 === 0 ? '#ffe600' : '#ff5722',
        10,
        230
      );
    }
    addStarburst(b.x, b.y, BOSS_BOOM_MAP[b.kind] || 'NƯỚNG CHÍN BOSS!!', '#ffe600', '#dc2626');
    // Intermediate bosses drop a Bot Drone + Medkit +HP reward!
    if (b.kind !== 'omega_boss') {
      state.drops.push({ x: b.x - 28, y: b.y, vy: 95, kind: 'drone', r: 16 });
      state.drops.push({ x: b.x + 28, y: b.y, vy: 95, kind: 'medkit', r: 16 });
    }
    state.eBullets.length = 0;
    state.enemies.length = 0;
    state.rocks.length = 0;
    state.stageClearTimer = 1.55;
    flushHUD();
  }
}

function hitPlayerPoison() {
  const pl = state.player;
  if (state.phase !== 'playing') return;
  audio.playPoisonHit();
  triggerShake(0.22, 6);
  state.flashAlpha = 0.32;
  state.flashColor = '#84cc16';
  spawnParticles(pl.x, pl.y, '#84cc16', 12, 160);
  spawnParticles(pl.x, pl.y, '#a855f7', 8, 140);

  const hadX2 = pl.doubleTimer > 0;
  const prevLvl = pl.weaponLevel;
  if (hadX2) pl.doubleTimer = 0;
  if (pl.weaponLevel > 1) pl.weaponLevel--;
  pl.heat = Math.min(95, pl.heat + 26);

  if (hadX2 && prevLvl > 1) {
    addStarburst(pl.x, pl.y - 24, '🧪 MẤT x2 & -1 ĐẠN!', '#a3e635', '#581c87');
  } else if (hadX2) {
    addStarburst(pl.x, pl.y - 24, '🧪 MẤT HIỆU ỨNG x2!', '#a3e635', '#581c87');
  } else if (prevLvl > 1) {
    addStarburst(pl.x, pl.y - 24, `🧪 GIẢM ĐẠN CẤP ${pl.weaponLevel}!`, '#a3e635', '#581c87');
  } else {
    addStarburst(pl.x, pl.y - 24, '🧪 DÍNH ĐỘC NÓNG SÚNG!', '#a3e635', '#581c87');
  }
  state.hudDirty = true;
}

function hitPlayer(dmg = 17) {
  const pl = state.player;
  if (pl.invuln > 0 || state.phase !== 'playing') return;

  pl.hp = Math.max(0, pl.hp - dmg);
  pl.invuln = 1.25;
  pl.shockTimer = 0.55;
  pl.heat = Math.max(0, pl.heat - 25);
  pl.overheated = false;
  audio.playPlayerShock();
  triggerShake(0.36, 10);
  state.flashAlpha = 0.42;
  state.flashColor = '#38e8ff';
  spawnParticles(pl.x, pl.y, '#38e8ff', 12, 200);
  spawnParticles(pl.x, pl.y, '#fff04d', 8, 160);
  addStarburst(pl.x, pl.y - 20, `-${dmg} HP!`, '#ff5252', '#ffffff');

  // Clear nearby lethal bullets IN-PLACE (zero array allocation, safe with outer break!)
  const clearSq = 145 * 145;
  for (let i = state.eBullets.length - 1; i >= 0; i--) {
    const eb = state.eBullets[i];
    const dx = eb.x - pl.x, dy = eb.y - pl.y;
    if (dx * dx + dy * dy <= clearSq) swapPop(state.eBullets, i);
  }
  state.hudDirty = true;

  if (pl.hp <= 0) {
    showEndScreen(false);
  }
}

function showEndScreen(isVictory) {
  state.phase = isVictory ? 'victory' : 'gameover';
  canvas.classList.add('show-cursor');
  if (isVictory) {
    audio.playStageClear();
    endBanner.textContent = `🏆 PHÁ ĐẢO VÒNG ${state.loopCount} THÀNH CÔNG!`;
    endBanner.style.background = 'linear-gradient(180deg,#22c55e,#15803d)';
    endTitle.textContent = 'GÀ ĐẠI ĐẾ ĐÃ THÀNH GÀ NƯỚNG!';
    endSub.textContent = '35 Màn Xóm Trọ đã bình yên! Thử thách Vòng Mới (siêu khó hơn) để cày kỷ lục không?';
    btnEndPrimary.textContent = `🔥 CHIẾN VÒNG ${state.loopCount + 1} (KHÓ HƠN!)`;
  } else {
    audio.playGameOver();
    endBanner.textContent = '💀 RỤNG PHI THUYỀN RỒI!';
    endBanner.style.background = '#ff4757';
    endTitle.textContent = 'GÀ XÓM TRỌ THẮNG THẾ!';
    endSub.textContent = `Dừng bước ở Màn ${state.stage}/${MAX_STAGES} (${DIFFICULTIES[state.difficulty].label}). Nhớ né gà lao và đừng để súng quá nhiệt nha!`;
    btnEndPrimary.textContent = '🔄 PHỤC THÙ NGAY';
  }
  endStage.textContent = `${state.stage} / ${MAX_STAGES}`;
  endScore.textContent = state.score.toLocaleString('en-US');
  endBest.textContent = state.best.toLocaleString('en-US');
  overlayEnd.classList.remove('hidden');
  flushHUD();
}

/* =======================================================================
   7. 60FPS UPDATE LOOP (OPTIMIZED ZERO-GC HOT PATH!)
   ======================================================================= */
function update(dt) {
  state.time += dt;

  // Scrolling twinkling stars
  for (let i = 0; i < state.stars.length; i++) {
    const s = state.stars[i];
    s.y += s.speed * dt;
    if (s.y > H - 40) { s.y = -4; s.x = Math.random() * W; }
  }

  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.5);

  // Visual FX updates (O(1) swap-pop removal!)
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 180 * dt; p.life -= dt;
    if (p.life <= 0) swapPop(state.particles, i);
  }
  for (let i = state.starbursts.length - 1; i >= 0; i--) {
    state.starbursts[i].life -= dt;
    if (state.starbursts[i].life <= 0) swapPop(state.starbursts, i);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pp = state.popups[i];
    pp.y -= 42 * dt; pp.life -= dt;
    if (pp.life <= 0) swapPop(state.popups, i);
  }
  for (let i = state.fxArcs.length - 1; i >= 0; i--) {
    state.fxArcs[i].life -= dt;
    if (state.fxArcs[i].life <= 0) swapPop(state.fxArcs, i);
  }
  for (let i = state.fxRings.length - 1; i >= 0; i--) {
    const rg = state.fxRings[i];
    rg.life -= dt;
    const frac = 1 - Math.max(0, rg.life / rg.maxLife);
    rg.r = 10 + (rg.maxR - 10) * frac;
    if (rg.life <= 0) swapPop(state.fxRings, i);
  }

  if (state.batteryBomb) {
    const bb = state.batteryBomb;
    if (bb.phase === 'fly') {
      bb.t += dt;
      const p = Math.min(1, bb.t / bb.flyDur);
      const ease = 1 - (1 - p) * (1 - p);
      bb.x = bb.startX + (bb.tx - bb.startX) * ease;
      bb.y = bb.startY + (bb.ty - bb.startY) * ease - Math.sin(p * Math.PI) * 32;
      bb.rot += 16 * dt;
      if (Math.random() < 0.5) {
        spawnParticles(bb.x, bb.y, Math.random() < 0.5 ? '#38e8ff' : '#fff04d', 1, 75);
      }
      if (p >= 1) {
        bb.phase = 'zap';
        bb.zapTimer = bb.zapDur;
        bb.ringR = 26;
        bb.targets = [];
        audio.playBatteryZap();
        triggerShake(0.45, 13);
        state.flashAlpha = 0.42;
        state.flashColor = '#38e8ff';

        for (let i = 0; i < state.eBullets.length; i++) {
          if (i < 24) spawnParticles(state.eBullets[i].x, state.eBullets[i].y, '#38e8ff', 2, 95);
        }
        state.eBullets.length = 0;
        for (let i = 0; i < state.rocks.length; i++) {
          spawnParticles(state.rocks[i].x, state.rocks[i].y, '#fff04d', 5, 145);
        }
        state.rocks.length = 0;

        // Giật điện xuyên khiên toàn đàn gà & Boss!
        for (let i = 0; i < state.enemies.length; i++) {
          const en = state.enemies[i];
          if (!en.alive) continue;
          en.shockTimer = 0.72;
          bb.targets.push({ x: en.x, y: en.y, en });
          spawnParticles(en.x, en.y, '#38e8ff', 3, 150);
          damageEnemy(en, 66, true);
        }
        if (state.boss && state.boss.alive) {
          state.boss.shockTimer = 0.72;
          bb.targets.push({ x: state.boss.x, y: state.boss.y, boss: state.boss });
          spawnParticles(state.boss.x, state.boss.y, '#fff04d', 10, 200);
          damageBoss(130);
        }

        addStarburst(bb.x, bb.y, '⚡ GIẬT CHÁY LÔNG!!', '#38e8ff', '#0f172a');
        state.hudDirty = true;
      }
    } else {
      bb.zapTimer -= dt;
      bb.ringR += 1080 * dt;
      for (let i = 0; i < bb.targets.length; i++) {
        const tg = bb.targets[i];
        if (tg.en && tg.en.alive) { tg.x = tg.en.x; tg.y = tg.en.y; }
        else if (tg.boss && tg.boss.alive) { tg.x = tg.boss.x; tg.y = tg.boss.y; }
      }
      if (bb.zapTimer <= 0) {
        state.batteryBomb = null;
        state.hudDirty = true;
      }
    }
  }

  if (state.phase !== 'playing') return;

  // Banner giới thiệu màn chơi: ẩn hẳn đi rồi gà & Boss mới bay ra!
  if (state.waveBanner.timer > 0) {
    state.waveBanner.timer = Math.max(0, state.waveBanner.timer - dt);
    if (state.waveBanner.timer === 0 && state.pendingStageNum !== null) {
      const toSpawn = state.pendingStageNum;
      state.pendingStageNum = null;
      state.waveTimer = 0;
      spawnStageEntities(toSpawn);
    }
  } else if (state.pendingStageNum !== null) {
    const toSpawn = state.pendingStageNum;
    state.pendingStageNum = null;
    state.waveTimer = 0;
    spawnStageEntities(toSpawn);
  }

  const cfg = DIFFICULTIES[state.difficulty];
  const pl = state.player;
  if (state.pendingStageNum === null) state.waveTimer += dt;

  // Player movement (Keyboard & Mobile Virtual Joystick override mouse smoothly)
  let kx = 0, ky = 0;
  if (state.keys.ArrowLeft || state.keys.KeyA) kx -= 1;
  if (state.keys.ArrowRight || state.keys.KeyD) kx += 1;
  if (state.keys.ArrowUp || state.keys.KeyW) ky -= 1;
  if (state.keys.ArrowDown || state.keys.KeyS) ky += 1;
  if (state.joy && (state.joy.x !== 0 || state.joy.y !== 0)) {
    kx += state.joy.x;
    ky += state.joy.y;
  }

  if (kx !== 0 || ky !== 0) {
    pl.usingMouse = false;
    const mag = Math.hypot(kx, ky);
    const scale = mag > 1 ? (1 / mag) : 1;
    const spd = 470 * scale * dt;
    pl.x += kx * spd;
    pl.y += ky * spd;
  } else if (pl.usingMouse) {
    const lerp = Math.min(1, dt * 22);
    pl.x += (pl.targetX - pl.x) * lerp;
    pl.y += (pl.targetY - pl.y) * lerp;
  }
  pl.x = Math.max(28, Math.min(W - 28, pl.x));
  pl.y = Math.max(110, Math.min(H - 36, pl.y));

  if (pl.invuln > 0) pl.invuln = Math.max(0, pl.invuln - dt);
  if (pl.shockTimer > 0) pl.shockTimer = Math.max(0, pl.shockTimer - dt);
  if (pl.fireCooldown > 0) pl.fireCooldown = Math.max(0, pl.fireCooldown - dt);
  if (pl.doubleTimer > 0) {
    const prevSec = Math.ceil(pl.doubleTimer);
    pl.doubleTimer = Math.max(0, pl.doubleTimer - dt);
    if (Math.ceil(pl.doubleTimer) !== prevSec) state.hudDirty = true;
  }

  // Firing & Heat cooling
  const wantsFire = state.pointerDown || state.keys.Space || state.touchFire || state.autoFire;
  if (wantsFire && !pl.overheated) {
    firePlayerWeapon();
  }
  const coolRate = pl.overheated ? 65 : (wantsFire ? 26 : 62);
  pl.heat = Math.max(0, pl.heat - coolRate * dt);
  if (pl.overheated && pl.heat <= 18) {
    pl.overheated = false;
    state.hudDirty = true;
  }
  const heatPct = Math.round(pl.heat);
  if (heatPct !== state.lastHeatPct) {
    state.lastHeatPct = heatPct;
    heatFill.style.width = heatPct + '%';
  }
  if (pl.overheated !== state.lastOverheated) {
    state.lastOverheated = pl.overheated;
    heatFill.classList.toggle('overheated', pl.overheated);
    state.hudDirty = true;
  }

  // Ally Wingman Bot Drones orbiting player & auto-firing (fast squared-dist search!)
  for (let i = state.drones.length - 1; i >= 0; i--) {
    const dr = state.drones[i];
    dr.life -= dt;
    if (dr.life <= 0) {
      spawnParticles(dr.x, dr.y, '#38bdf8', 7, 120);
      state.drones.splice(i, 1);
      state.hudDirty = true;
      continue;
    }
    const bob = Math.sin(state.time * 6 + dr.slot) * 6;
    const lerp = Math.min(1, dt * 14);
    dr.x += (pl.x + dr.slot * 48 - dr.x) * lerp;
    dr.y += (pl.y + 8 + bob - dr.y) * lerp;

    dr.fireCD -= dt;
    if (dr.fireCD <= 0) {
      let target = null, bestSq = 540 * 540;
      for (let ei = 0; ei < state.enemies.length; ei++) {
        const en = state.enemies[ei];
        if (!en.alive) continue;
        const dx = en.x - dr.x, dy = en.y - dr.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestSq) { bestSq = dSq; target = en; }
      }
      if (!target && state.boss && state.boss.alive) {
        target = state.boss;
      }
      if (!target) {
        for (let ri = 0; ri < state.rocks.length; ri++) {
          const rk = state.rocks[ri];
          if (!rk.alive) continue;
          const dx = rk.x - dr.x, dy = rk.y - dr.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestSq) { bestSq = dSq; target = rk; }
        }
      }
      if (target) {
        dr.fireCD = 0.56;
        const dx = target.x - dr.x, dy = target.y - dr.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        state.pBullets.push({
          x: dr.x, y: dr.y - 12,
          vx: (dx / d) * 660, vy: (dy / d) * 660,
          r: 4.5, dmg: 4.5, kind: 'bot_bolt'
        });
      }
    }
  }

  // Player Bullets (8 weapon types + ally bot bolts — O(1) swap-pop + target cache!)
  for (let i = state.pBullets.length - 1; i >= 0; i--) {
    const b = state.pBullets[i];
    if (b.kind === 'homing') {
      b.retargetCD -= dt;
      if (!b.target || !b.target.alive || b.retargetCD <= 0) {
        b.retargetCD = 0.14;
        let bestT = null, bestSq = 480 * 480;
        for (let ei = 0; ei < state.enemies.length; ei++) {
          const en = state.enemies[ei];
          if (!en.alive) continue;
          const dx = en.x - b.x, dy = en.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestSq) { bestSq = dSq; bestT = en; }
        }
        if (!bestT && state.boss && state.boss.alive) bestT = state.boss;
        b.target = bestT;
      }
      if (b.target && b.target.alive) {
        const dx = b.target.x - b.x, dy = b.target.y - b.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const turn = Math.min(1, dt * 7.5);
        b.vx += ((dx / d) * 560 - b.vx) * turn;
        b.vy += ((dy / d) * 560 - b.vy) * turn;
      } else {
        b.vy = Math.min(-340, b.vy - 240 * dt);
      }
    } else if (b.kind === 'sandal_shot') {
      b.age += dt;
      b.vx = Math.cos(b.age * 11 + b.phase) * b.amp;
    } else if (b.kind === 'boomerang') {
      b.rot += 20 * dt;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Đĩa VCD dội tường (trái / phải / trên)!
    if (b.kind === 'boomerang' && b.bounces > 0) {
      let bounced = false;
      if (b.x < 14 && b.vx < 0) { b.x = 14; b.vx = -b.vx; bounced = true; }
      else if (b.x > W - 14 && b.vx > 0) { b.x = W - 14; b.vx = -b.vx; bounced = true; }
      if (b.y < 14 && b.vy < 0) { b.y = 14; b.vy = -b.vy; bounced = true; }
      if (bounced) {
        b.bounces--;
        if (b.hitList) b.hitList.length = 0;
        spawnParticles(b.x, b.y, '#f472b6', 3, 110);
      }
    }

    if (b.y < -32 || b.y > H + 32 || b.x < -32 || b.x > W + 32) {
      swapPop(state.pBullets, i);
      continue;
    }

    let removeBullet = false;
    const pColor = b.kind === 'laser' ? '#38bdf8'
      : b.kind === 'plasma' ? '#c084fc'
      : b.kind === 'homing' ? '#4ade80'
      : b.kind === 'lightning' ? '#67e8f9'
      : b.kind === 'flame' ? '#fb923c'
      : b.kind === 'boomerang' ? '#f472b6'
      : '#fde047';

    // Hit chickens (squared-distance collision)
    for (let ei = 0; ei < state.enemies.length; ei++) {
      const en = state.enemies[ei];
      if (!en.alive) continue;
      if (b.hitList && b.hitList.indexOf(en) !== -1) continue;
      const dx = b.x - en.x, dy = b.y - en.y;
      const rr = en.r + b.r;
      if (dx * dx + dy * dy <= rr * rr) {
        damageEnemy(en, b.dmg, false);
        spawnParticles(b.x, b.y, pColor, 2, 90);
        if (b.kind === 'lightning') {
          triggerChainLightning(en, b.dmg, b.chainMax || 1);
        } else if (b.kind === 'flame') {
          triggerFlameAoE(b.x, b.y, b.aoeR || 54, b.dmg, en);
        }
        if (b.pierce && b.pierce > 1) {
          b.pierce--;
          if (!b.hitList) b.hitList = [en];
          else b.hitList.push(en);
        } else {
          removeBullet = true;
          break;
        }
      }
    }
    // Hit obstacles
    if (!removeBullet) {
      for (let ri = 0; ri < state.rocks.length; ri++) {
        const rk = state.rocks[ri];
        if (!rk.alive) continue;
        if (b.hitList && b.hitList.indexOf(rk) !== -1) continue;
        const dx = b.x - rk.x, dy = b.y - rk.y;
        const rr = rk.r + b.r;
        if (dx * dx + dy * dy <= rr * rr) {
          rk.hp -= b.dmg;
          spawnParticles(b.x, b.y, rk.kind === 'electric_pole' ? '#38e8ff' : '#cbd5e1', 2, 100);
          if (b.kind === 'flame') triggerFlameAoE(b.x, b.y, b.aoeR || 54, b.dmg, rk);
          if (rk.hp <= 0) {
            rk.alive = false;
            addScore(rk.kind === 'trash_barrel' ? 160 : 95);
            spawnParticles(rk.x, rk.y, rk.kind === 'trash_barrel' ? '#ef4444' : '#94a3b8', 7, 155);
            if (rk.kind === 'trash_barrel' && Math.random() < 0.25) {
              spawnDrop(rk.x, rk.y, false);
            }
          } else {
            audio.playHitArmor();
          }
          if (b.pierce && b.pierce > 1) {
            b.pierce--;
            if (!b.hitList) b.hitList = [rk];
            else b.hitList.push(rk);
          } else {
            removeBullet = true;
            break;
          }
        }
      }
    }
    // Hit boss
    if (!removeBullet && state.boss && state.boss.alive) {
      if (!(b.hitList && b.hitList.indexOf(state.boss) !== -1)) {
        const dx = b.x - state.boss.x, dy = b.y - state.boss.y;
        const rr = state.boss.r + b.r;
        if (dx * dx + dy * dy <= rr * rr) {
          damageBoss(b.dmg);
          spawnParticles(b.x, b.y, pColor, 2, 110);
          if (b.kind === 'flame') triggerFlameAoE(b.x, b.y, b.aoeR || 54, b.dmg, null);
          removeBullet = true;
        }
      }
    }

    if (removeBullet) swapPop(state.pBullets, i);
  }

  // Count alive enemies once (ZERO .filter() allocations!)
  let aliveCount = 0;
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    if (!state.enemies[i].alive) swapPop(state.enemies, i);
    else aliveCount++;
  }

  // 4 Xóm Trọ Obstacles across 35 stages (only when wave has spawned!)
  const stageHasAction = state.pendingStageNum === null && (aliveCount > 0 || (state.boss && state.boss.alive));
  const isObstacleStage = state.stage >= 2 && state.stage !== 5;
  if (isObstacleStage && stageHasAction && state.rocks.length < 5) {
    state.rockSpawnTimer -= dt;
    if (state.rockSpawnTimer <= 0) {
      const chap = getChapterForStage(state.stage);
      const baseRockCD = Math.max(1.4, 2.55 - chap * 0.16);
      state.rockSpawnTimer = (baseRockCD + Math.random() * 1.05) / cfg.fireRateMult;

      let kind = 'concrete';
      if (chap === 1) {
        kind = state.stage === 2 ? (Math.random() < 0.7 ? 'ufo_pot' : 'concrete')
          : state.stage === 3 ? 'electric_pole'
          : (Math.random() < 0.5 ? 'trash_barrel' : 'concrete');
      } else if (chap === 2) {
        kind = Math.random() < 0.6 ? 'electric_pole' : (Math.random() < 0.5 ? 'ufo_pot' : 'concrete');
      } else if (chap === 3 || chap === 5) {
        kind = Math.random() < 0.45 ? 'ufo_pot' : (Math.random() < 0.6 ? 'trash_barrel' : 'concrete');
      } else {
        const r4 = Math.random();
        kind = r4 < 0.25 ? 'concrete' : r4 < 0.5 ? 'electric_pole' : r4 < 0.75 ? 'ufo_pot' : 'trash_barrel';
      }

      if (kind === 'ufo_pot') {
        const fromLeft = Math.random() < 0.5;
        state.rocks.push({
          kind, x: fromLeft ? -30 : W + 30, y: 165 + Math.random() * 230,
          vx: (fromLeft ? 1 : -1) * (170 + Math.random() * 65) * cfg.bulletSpeedMult,
          vy: 35 + Math.random() * 45, r: 23, hp: Math.round(34 * cfg.hpMult),
          rot: 0, vrot: 8.5, alive: true
        });
      } else if (kind === 'electric_pole') {
        state.rocks.push({
          kind, x: 65 + Math.random() * (W - 130), y: -36,
          vx: (Math.random() - 0.5) * 28, vy: (120 + Math.random() * 55) * cfg.bulletSpeedMult,
          r: 22, hp: Math.round(48 * cfg.hpMult), rot: 0, vrot: (Math.random() - 0.5) * 1.2, alive: true
        });
      } else if (kind === 'trash_barrel') {
        state.rocks.push({
          kind, x: 60 + Math.random() * (W - 120), y: -38,
          vx: (Math.random() - 0.5) * 42, vy: (108 + Math.random() * 52) * cfg.bulletSpeedMult,
          r: 26, hp: Math.round(66 * cfg.hpMult), rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 2.4, alive: true
        });
      } else {
        state.rocks.push({
          kind: 'concrete', x: 55 + Math.random() * (W - 110), y: -35,
          vx: (Math.random() - 0.5) * 55, vy: (132 + Math.random() * 78) * cfg.bulletSpeedMult,
          r: 22, hp: Math.round(44 * cfg.hpMult), rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 3.4, alive: true
        });
      }
    }
  }
  for (let i = state.rocks.length - 1; i >= 0; i--) {
    const rk = state.rocks[i];
    if (!rk.alive) { swapPop(state.rocks, i); continue; }
    rk.x += rk.vx * dt; rk.y += rk.vy * dt; rk.rot += rk.vrot * dt;
    const dx = rk.x - pl.x, dy = rk.y - pl.y;
    const rr = rk.r + 11;
    if (dx * dx + dy * dy < rr * rr) {
      rk.alive = false;
      hitPlayer(18);
      swapPop(state.rocks, i);
      continue;
    }
    if (rk.y > H + 50 || rk.x < -60 || rk.x > W + 60) swapPop(state.rocks, i);
  }

  // Dive-bomber trigger (zero-allocation candidate pool!)
  if (aliveCount > 0 && state.waveTimer > 2.4) {
    state.diveTimer -= dt;
    if (state.diveTimer <= 0) {
      const baseInterval = state.stage === 1 ? 4.8 : state.stage === 2 ? 3.2 : Math.max(1.7, 2.7 - getChapterForStage(state.stage) * 0.14);
      state.diveTimer = Math.max(1.05, baseInterval / cfg.diveFreq);
      diverCandidates.length = 0;
      let prefCount = 0;
      for (let i = 0; i < state.enemies.length; i++) {
        const en = state.enemies[i];
        if (en.alive && en.diveState === 'form' && en.y > 40) {
          diverCandidates.push(en);
          if (en.type === 'taser' || en.type === 'bomber') prefCount++;
        }
      }
      if (diverCandidates.length > 0) {
        let diver = null;
        if (prefCount > 0 && Math.random() < 0.68) {
          let pick = Math.floor(Math.random() * prefCount);
          for (let i = 0; i < diverCandidates.length; i++) {
            const t = diverCandidates[i].type;
            if (t === 'taser' || t === 'bomber') {
              if (pick === 0) { diver = diverCandidates[i]; break; }
              pick--;
            }
          }
        }
        if (!diver) diver = diverCandidates[Math.floor(Math.random() * diverCandidates.length)];
        diver.diveState = 'warn';
        diver.diveTimer = 0.72;
      }
    }
  }

  // Update Enemies (12 Chicken Types!)
  const swayX = Math.sin(state.time * (1.2 + (state.stage % 5) * 0.14)) * 48;
  const swayY = Math.cos(state.time * 1.9) * 10;
  const swarmScale = Math.max(0.45, Math.min(1.5, aliveCount / 16));
  const chapNow = getChapterForStage(state.stage);

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const en = state.enemies[i];
    if (!en.alive) { swapPop(state.enemies, i); continue; }
    if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
    if (en.shockTimer > 0) en.shockTimer = Math.max(0, en.shockTimer - dt);

    let tx = en.homeX + swayX;
    let ty = en.homeY + swayY;
    if (en.orbitRing !== undefined) {
      en.orbitAng += (en.orbitRing === 0 ? 0.95 : -0.68) * dt;
      tx = W / 2 + Math.cos(en.orbitAng) * en.orbitRx;
      ty = 200 + Math.sin(en.orbitAng) * en.orbitRy;
    }

    if (en.diveState === 'form') {
      en.x += (tx - en.x) * Math.min(1, dt * 4.5);
      en.y += (ty - en.y) * Math.min(1, dt * 4.2);
    } else if (en.diveState === 'warn') {
      en.diveTimer -= dt;
      en.x += (Math.random() - 0.5) * 6;
      if (en.diveTimer <= 0) {
        en.diveState = 'dive';
        const dx = pl.x - en.x;
        const dy = Math.max(120, pl.y - en.y);
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const spd = (en.type === 'bomber' ? 320 : en.type === 'taser' ? 300 : 255) * cfg.bulletSpeedMult;
        en.vx = (dx / d) * spd;
        en.vy = (dy / d) * spd;
      }
    } else if (en.diveState === 'dive') {
      en.x += en.vx * dt;
      en.y += en.vy * dt;
      if (en.y > H + 35 || en.x < -40 || en.x > W + 40) {
        en.y = -45;
        en.x = tx;
        en.diveState = 'form';
      }
    }

    // Enemy Firing (12 chicken types + bullet cap)
    if (!(en.shockTimer > 0)) en.fireTimer -= dt;
    if (!(en.shockTimer > 0) && en.fireTimer <= 0 && en.y > 24 && en.y < H - 150 && state.eBullets.length < 90) {
      en.fireTimer = ((en.baseFireCD * swarmScale) + Math.random() * 1.4) / cfg.fireRateMult;
      const bSpd = 195 * cfg.bulletSpeedMult;

      if (en.type === 'normal') {
        const rDrop = Math.random();
        const kind = (state.stage >= 2 && rDrop < 0.09) ? 'poison_vial' : (rDrop < 0.30 ? 'poop' : 'egg');
        state.eBullets.push({ x: en.x, y: en.y + 18, vx: 0, vy: bSpd, r: kind === 'poison_vial' ? 11 : (kind === 'poop' ? 10 : 8), kind });
      } else if (en.type === 'shades') {
        state.eBullets.push({ x: en.x - 8, y: en.y + 18, vx: -52, vy: bSpd * 1.05, r: 8, kind: 'egg' });
        state.eBullets.push({ x: en.x + 8, y: en.y + 18, vx: 52, vy: bSpd * 1.05, r: 8, kind: 'egg' });
      } else if (en.type === 'taser') {
        const dx = pl.x - en.x, dy = pl.y - en.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const spd = bSpd * 1.3;
        state.eBullets.push({ x: en.x, y: en.y + 16, vx: (dx / d) * spd, vy: (dy / d) * spd, r: 8.5, kind: 'volt' });
      } else if (en.type === 'armored') {
        state.eBullets.push(
          { x: en.x, y: en.y + 20, vx: -95, vy: bSpd * 1.05, r: 9, kind: 'egg' },
          { x: en.x, y: en.y + 20, vx: 0,   vy: bSpd * 1.05, r: 9, kind: 'poop' },
          { x: en.x, y: en.y + 20, vx: 95,  vy: bSpd * 1.05, r: 9, kind: 'egg' }
        );
      } else if (en.type === 'ninja') {
        const side = Math.random() < 0.5 ? -1 : 1;
        state.eBullets.push(
          { x: en.x, y: en.y + 16, vx: side * 95, vy: bSpd * 1.28, r: 8, kind: 'shuriken', rot: 0 },
          { x: en.x, y: en.y + 16, vx: -side * 95, vy: bSpd * 1.28, r: 8, kind: 'shuriken', rot: 0 }
        );
      } else if (en.type === 'poop') {
        state.eBullets.push({ x: en.x, y: en.y + 18, vx: 0, vy: bSpd * 0.92, r: 12, kind: 'poop_bomb', splitY: H * (0.48 + Math.random() * 0.14) });
      } else if (en.type === 'cyborg') {
        const dx = pl.x - en.x, dy = pl.y - en.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const spd = bSpd * 1.38;
        state.eBullets.push(
          { x: en.x - 10, y: en.y + 18, vx: (dx / d) * spd, vy: (dy / d) * spd, r: 7, kind: 'laser_e' },
          { x: en.x + 10, y: en.y + 18, vx: (dx / d) * spd, vy: (dy / d) * spd, r: 7, kind: 'laser_e' }
        );
      } else if (en.type === 'toxic') {
        const dx = pl.x - en.x, dy = Math.max(120, pl.y - en.y);
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const spd = bSpd * 1.08;
        state.eBullets.push({ x: en.x, y: en.y + 18, vx: (dx / d) * spd * 0.65, vy: (dy / d) * spd, r: 11, kind: 'poison_vial' });
      } else if (en.type === 'pyro') {
        // Gà Phun Lửa: bắn cầu lửa tăng tốc!
        if (chapNow >= 5) {
          state.eBullets.push(
            { x: en.x - 8, y: en.y + 18, vx: -58, vy: bSpd * 0.95, r: 9.5, kind: 'fire_orb' },
            { x: en.x + 8, y: en.y + 18, vx: 58,  vy: bSpd * 0.95, r: 9.5, kind: 'fire_orb' }
          );
        } else {
          state.eBullets.push({ x: en.x, y: en.y + 18, vx: 0, vy: bSpd * 1.05, r: 10, kind: 'fire_orb' });
        }
      } else if (en.type === 'frost') {
        // Gà Băng Giá: bắn tinh thể băng tách 4 mảnh chéo!
        state.eBullets.push({ x: en.x, y: en.y + 18, vx: 0, vy: bSpd * 0.96, r: 11, kind: 'ice_crystal', splitY: H * (0.44 + Math.random() * 0.14), rot: 0 });
      } else if (en.type === 'shield') {
        // Gà Khiên Nồi: bắn 3 vòng năng lượng tỏa!
        state.eBullets.push(
          { x: en.x, y: en.y + 20, vx: -88, vy: bSpd * 1.12, r: 8.5, kind: 'ring_e' },
          { x: en.x, y: en.y + 20, vx: 0,   vy: bSpd * 1.18, r: 8.5, kind: 'ring_e' },
          { x: en.x, y: en.y + 20, vx: 88,  vy: bSpd * 1.12, r: 8.5, kind: 'ring_e' }
        );
      } else if (en.type === 'bomber') {
        // Gà Pháo Hoa Cảm Tử: bắn pháo cầu lửa nhanh về phía người chơi!
        const dx = pl.x - en.x, dy = Math.max(110, pl.y - en.y);
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const spd = bSpd * 1.24;
        state.eBullets.push({ x: en.x, y: en.y + 18, vx: (dx / d) * spd, vy: (dy / d) * spd, r: 9, kind: 'fire_orb' });
      }
    }

    // Direct body collision with player core hitbox (squared dist!)
    const cdx = en.x - pl.x, cdy = en.y - pl.y;
    const crr = en.r + 11;
    if (cdx * cdx + cdy * cdy < crr * crr) {
      damageEnemy(en, 60, true);
      hitPlayer(18);
    }
  }

  // Update BOSS (14 distinct Bosses across 7 Chapters!)
  if (state.boss && state.boss.alive) {
    const b = state.boss;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.shockTimer > 0) b.shockTimer = Math.max(0, b.shockTimer - dt);
    const hpPct = b.hp / b.maxHp;
    const phase = hpPct < 0.32 ? 3 : hpPct < 0.66 ? 2 : 1;
    const bk = b.kind;
    const isOmega = bk === 'omega_boss';
    const isTitan = bk === 'titan_boss';
    const isFrostBoss = bk === 'frost_boss';
    const isFridge = bk === 'fridge_boss';
    const isChili = bk === 'chili_boss';
    const isGrill = bk === 'grill_boss';
    const isEmperor = bk === 'emperor';
    const isFortress = bk === 'fortress_boss';
    const isShogun = bk === 'shogun_boss';
    const isHotpot = bk === 'hotpot_boss';
    const isTesla = bk === 'tesla_boss';
    const isVoltBoss = bk === 'volt_boss';
    const canDash = (isOmega && phase >= 2) || (isChili && phase >= 2) || (isEmperor && phase === 3) || (isShogun && phase >= 2);

    if (b.dashState === 'warn') {
      b.dashTimer -= dt;
      b.x += (Math.random() - 0.5) * 9;
      if (b.dashTimer <= 0) {
        b.dashState = 'swoop';
        b.dashTx = Math.max(120, Math.min(W - 120, pl.x));
        b.dashTy = H - 205;
        audio.playSuperSandal();
      }
    } else if (b.dashState === 'swoop') {
      const dx = b.dashTx - b.x, dy = b.dashTy - b.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const dSpd = (isOmega ? 590 : (isShogun || isChili) ? 560 : 520) * cfg.bulletSpeedMult;
      if (d < 24) {
        b.dashState = 'return';
        const spd = 225 * cfg.bulletSpeedMult;
        const ringCount = isOmega ? 12 : isEmperor ? 10 : 8;
        for (let k = 0; k < ringCount; k++) {
          const a = (k / ringCount) * Math.PI * 2;
          if (state.eBullets.length < 95) {
            const rKind = isChili ? 'fire_orb' : isOmega ? (k % 2 === 0 ? 'fire_orb' : 'ice_shard') : isShogun ? 'shuriken' : (k % 2 === 0 ? 'volt' : 'shuriken');
            state.eBullets.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8.5, kind: rKind, rot: 0 });
          }
        }
        triggerShake(0.32, 9);
      } else {
        b.x += (dx / d) * dSpd * dt;
        b.y += (dy / d) * dSpd * dt;
      }
    } else if (b.dashState === 'return') {
      b.y += (b.targetY - b.y) * Math.min(1, dt * 5.2);
      if (Math.abs(b.y - b.targetY) < 8) {
        b.y = b.targetY;
        b.dashState = 'idle';
        b.dashTimer = (isOmega || isShogun ? 4.6 : 5.4) / cfg.fireRateMult;
      }
    } else if (b.y < b.targetY) {
      b.y += 145 * dt;
    } else {
      const baseSpd = b.speed || 145;
      const moveSpd = (phase === 3 ? baseSpd * 1.65 : phase === 2 ? baseSpd * 1.3 : baseSpd) * cfg.bulletSpeedMult;
      b.x += b.dir * moveSpd * dt;
      if (b.x > W - 118) { b.x = W - 118; b.dir = -1; }
      if (b.x < 118) { b.x = 118; b.dir = 1; }
      b.y = b.targetY + Math.sin(state.time * (phase === 3 ? 4.4 : 2.4)) * 22;

      if (canDash && b.laserWarn <= 0 && b.laserActive <= 0) {
        b.dashTimer -= dt;
        if (b.dashTimer <= 0) {
          b.dashState = 'warn';
          b.dashTimer = 0.82;
          const warnTxt = isOmega ? '🌟 ĐẠI ĐẾ LAO VÔ CỰC!' : isChili ? '🌶️ LAO LỬA MUỐI ỚT!' : isShogun ? '🥷 NHẪN GIẢ LAO CHÉM!' : '⚠️ HOÀNG ĐẾ LAO TỚI!';
          addPopup(b.x, b.y + 65, warnTxt, '#ff3b30', true);
        }
      }
    }

    // Primary Attack Patterns (all 14 Bosses!)
    b.attackTimer -= dt;
    if (b.attackTimer <= 0 && b.y >= b.targetY - 10 && b.dashState === 'idle' && state.eBullets.length < 88) {
      const speedUp = isOmega ? 0.72 : (isTitan || isFrostBoss || isChili || isEmperor) ? 0.76 : (isFridge || isGrill || isFortress || isShogun) ? 0.82 : (isTesla || isHotpot) ? 0.86 : isVoltBoss ? 0.90 : 1.0;
      b.attackTimer = ((phase === 3 ? 0.84 : phase === 2 ? 1.06 : 1.36) * speedUp) / cfg.fireRateMult;
      const spd = (isOmega ? 250 : (isTitan || isFrostBoss || isChili || isEmperor) ? 240 : (isFortress || isShogun || isGrill || isFridge) ? 232 : 218) * cfg.bulletSpeedMult;

      if (isOmega) {
        // TRÙM CUỐI MÀN 35: Bão Băng + Lửa + Laser Đôi!
        if (phase === 1) {
          const baseAng = Math.atan2(pl.y - b.y, pl.x - b.x);
          state.eBullets.push(
            { x: b.x - 62, y: b.y + 26, vx: Math.cos(baseAng) * spd * 1.25, vy: Math.sin(baseAng) * spd * 1.25, r: 8, kind: 'laser_e' },
            { x: b.x + 62, y: b.y + 26, vx: Math.cos(baseAng) * spd * 1.25, vy: Math.sin(baseAng) * spd * 1.25, r: 8, kind: 'laser_e' }
          );
          for (let k = -2; k <= 2; k++) {
            const a = Math.PI / 2 + k * 0.24;
            const kind = k === 0 ? 'ice_crystal' : (k % 2 === 0 ? 'fire_orb' : 'ring_e');
            state.eBullets.push({ x: b.x, y: b.y + 46, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: k === 0 ? 11 : 8.5, kind, splitY: H * 0.54, rot: 0 });
          }
        } else if (phase === 2) {
          b.spiralAng += 0.4;
          for (let k = 0; k < 8; k++) {
            const a = b.spiralAng + (k / 8) * Math.PI * 2;
            const kind = k % 3 === 0 ? 'fire_orb' : k % 3 === 1 ? 'ice_shard' : 'ring_e';
            state.eBullets.push({ x: b.x, y: b.y + 24, vx: Math.cos(a) * spd * 1.05, vy: Math.sin(a) * spd * 1.05, r: 8.5, kind });
          }
        } else {
          b.spiralAng += 0.34;
          for (let k = 0; k < 10; k++) {
            const a = b.spiralAng + (k / 10) * Math.PI * 2;
            const kind = k % 2 === 0 ? 'laser_e' : 'fire_orb';
            state.eBullets.push({ x: b.x, y: b.y + 24, vx: Math.cos(a) * spd * 1.08, vy: Math.sin(a) * spd * 1.08, r: 8.5, kind });
          }
        }
      } else if (isTitan) {
        // Chiến Hạm Nồi Cơm Titan: Pháo 3 nòng + vòng năng lượng!
        const baseAng = Math.atan2(pl.y - b.y, pl.x - b.x);
        for (let ox = -62; ox <= 62; ox += 62) {
          state.eBullets.push({ x: b.x + ox, y: b.y + 30, vx: Math.cos(baseAng) * spd * 1.22, vy: Math.sin(baseAng) * spd * 1.22, r: 8, kind: ox === 0 ? 'ring_e' : 'laser_e' });
        }
        if (phase >= 2) {
          for (let k = -2; k <= 2; k++) {
            const a = Math.PI / 2 + k * 0.25;
            state.eBullets.push({ x: b.x, y: b.y + 44, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8.5, kind: k % 2 === 0 ? 'volt' : 'ring_e' });
          }
        }
      } else if (isFridge || isFrostBoss) {
        // Tủ Lạnh & Nữ Hoàng Băng Giá: Tinh thể băng tách 4 + quạt băng!
        const cCount = phase === 3 ? 3 : 2;
        for (let k = 0; k < cCount; k++) {
          const off = (k - (cCount - 1) / 2) * 76;
          state.eBullets.push({ x: b.x + off, y: b.y + 42, vx: off * 0.75, vy: spd * 0.92, r: 11, kind: 'ice_crystal', splitY: H * (0.44 + Math.random() * 0.14), rot: 0 });
        }
        if (isFrostBoss || phase >= 2) {
          const half = isFrostBoss && phase === 3 ? 3 : 2;
          const baseAng = phase >= 2 ? Math.atan2(pl.y - b.y, pl.x - b.x) : Math.PI / 2;
          for (let k = -half; k <= half; k++) {
            const a = baseAng + k * 0.21;
            state.eBullets.push({ x: b.x, y: b.y + 38, vx: Math.cos(a) * spd * 1.1, vy: Math.sin(a) * spd * 1.1, r: 8, kind: 'ice_shard' });
          }
        }
      } else if (isGrill || isChili) {
        // Lò Nướng Than Hoa & Vua Muối Ớt: Mưa cầu lửa & xoáy lửa!
        if (phase <= 2) {
          const half = isChili ? 3 : 2;
          for (let k = -half; k <= half; k++) {
            const a = Math.PI / 2 + k * 0.22;
            state.eBullets.push({ x: b.x, y: b.y + 42, vx: Math.cos(a) * spd * 1.04, vy: Math.sin(a) * spd * 1.04, r: 9.5, kind: k === 0 && isGrill ? 'poop_bomb' : 'fire_orb', splitY: H * 0.54 });
          }
        } else {
          b.spiralAng += 0.42;
          const n = isChili ? 8 : 6;
          for (let k = 0; k < n; k++) {
            const a = b.spiralAng + (k / n) * Math.PI * 2;
            state.eBullets.push({ x: b.x, y: b.y + 24, vx: Math.cos(a) * spd * 1.06, vy: Math.sin(a) * spd * 1.06, r: 9, kind: k % 2 === 0 ? 'fire_orb' : 'spark_e' });
          }
        }
      } else if (isEmperor || isFortress) {
        if (phase === 1) {
          const baseAng = Math.atan2(pl.y - b.y, pl.x - b.x);
          state.eBullets.push(
            { x: b.x - 56, y: b.y + 28, vx: Math.cos(baseAng) * spd * 1.25, vy: Math.sin(baseAng) * spd * 1.25, r: 7.5, kind: 'laser_e' },
            { x: b.x + 56, y: b.y + 28, vx: Math.cos(baseAng) * spd * 1.25, vy: Math.sin(baseAng) * spd * 1.25, r: 7.5, kind: 'laser_e' }
          );
          for (let k = -2; k <= 2; k++) {
            const ang = Math.PI / 2 + k * 0.24;
            const kind = k === 0 ? 'poop_bomb' : 'egg';
            state.eBullets.push({ x: b.x, y: b.y + 48, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: k === 0 ? 11 : 8.5, kind, splitY: H * 0.56 });
          }
        } else if (phase === 2) {
          b.spiralAng += 0.42;
          const n = isEmperor ? 7 : 6;
          for (let k = 0; k < n; k++) {
            const a = b.spiralAng + (k / n) * Math.PI * 2;
            state.eBullets.push({ x: b.x, y: b.y + 24, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8.5, kind: k % 2 === 0 ? 'volt' : 'shuriken', rot: 0 });
          }
        } else {
          b.spiralAng += 0.36;
          const n = isEmperor ? 9 : 7;
          for (let k = 0; k < n; k++) {
            const a = b.spiralAng + (k / n) * Math.PI * 2;
            state.eBullets.push({ x: b.x, y: b.y + 24, vx: Math.cos(a) * spd * 1.05, vy: Math.sin(a) * spd * 1.05, r: 8.5, kind: k % 2 === 0 ? 'laser_e' : 'volt' });
          }
        }
      } else if (isHotpot) {
        const bombCount = phase === 3 ? 3 : 2;
        for (let k = 0; k < bombCount; k++) {
          const offset = (k - (bombCount - 1) / 2) * 70;
          state.eBullets.push({ x: b.x + offset, y: b.y + 42, vx: offset * 0.85, vy: spd * 0.88, r: 12, kind: 'poop_bomb', splitY: H * (0.45 + Math.random() * 0.14) });
        }
        if (Math.random() < 0.45) {
          state.eBullets.push({ x: b.x, y: b.y + 44, vx: (pl.x - b.x) * 0.25, vy: spd * 0.95, r: 11, kind: 'poison_vial' });
        }
        if (phase >= 2) {
          for (let k = -2; k <= 2; k++) {
            const ang = Math.PI / 2 + k * 0.25;
            state.eBullets.push({ x: b.x, y: b.y + 40, vx: Math.cos(ang) * spd * 1.1, vy: Math.sin(ang) * spd * 1.1, r: 8, kind: 'shuriken', rot: 0 });
          }
        }
      } else if (isShogun) {
        const half = phase === 3 ? 3 : 2;
        const baseAng = phase >= 2 ? Math.atan2(pl.y - b.y, pl.x - b.x) : Math.PI / 2;
        for (let k = -half; k <= half; k++) {
          const a = baseAng + k * 0.19;
          state.eBullets.push({ x: b.x, y: b.y + 34, vx: Math.cos(a) * spd * 1.18, vy: Math.sin(a) * spd * 1.18, r: 8.5, kind: k === 0 ? 'laser_e' : 'shuriken', rot: 0 });
        }
      } else if (isVoltBoss || isTesla) {
        if (phase === 1) {
          for (let k = -2; k <= 2; k++) {
            const ang = Math.PI / 2 + k * 0.24;
            state.eBullets.push({ x: b.x, y: b.y + 42, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 8.5, kind: k % 2 === 0 ? 'volt' : 'shuriken', rot: 0 });
          }
        } else if (phase === 2) {
          const baseAng = Math.atan2(pl.y - b.y, pl.x - b.x);
          for (let k = -2; k <= 2; k++) {
            const a = baseAng + k * 0.20;
            state.eBullets.push({ x: b.x, y: b.y + 38, vx: Math.cos(a) * spd * 1.15, vy: Math.sin(a) * spd * 1.15, r: 8.5, kind: 'volt' });
          }
        } else {
          b.spiralAng += 0.48;
          const n = isTesla ? 7 : 6;
          for (let k = 0; k < n; k++) {
            const a = b.spiralAng + (k / n) * Math.PI * 2;
            state.eBullets.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * spd * 1.08, vy: Math.sin(a) * spd * 1.08, r: 8.5, kind: k % 2 === 0 ? 'volt' : 'laser_e' });
          }
        }
      } else {
        if (phase === 1) {
          for (let k = -1; k <= 1; k++) {
            const ang = Math.PI / 2 + k * 0.28;
            state.eBullets.push({ x: b.x, y: b.y + 44, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 9, kind: 'egg' });
          }
        } else if (phase === 2) {
          const baseAng = Math.atan2(pl.y - b.y, pl.x - b.x);
          for (let k = -1; k <= 1; k++) {
            const a = baseAng + k * 0.24;
            state.eBullets.push({ x: b.x, y: b.y + 38, vx: Math.cos(a) * spd * 1.12, vy: Math.sin(a) * spd * 1.12, r: 8.5, kind: 'volt' });
          }
        } else {
          b.spiralAng += 0.45;
          for (let k = 0; k < 5; k++) {
            const a = b.spiralAng + (k / 5) * Math.PI * 2;
            state.eBullets.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8.5, kind: k % 2 === 0 ? 'volt' : 'poop' });
          }
        }
      }
    }

    // Special Boss Attack: Multi-Beam High-Voltage Cage (1 / 2 / 3 beams!)
    const isHeavyBoss = isOmega || isTitan || isFrostBoss || isChili || isEmperor || isFortress || isTesla;
    const canBeam = isHeavyBoss || isFridge || isGrill || isVoltBoss || isShogun || phase >= 2;
    if (canBeam && b.dashState === 'idle') {
      if (b.laserWarn > 0) {
        b.laserWarn -= dt;
        if (b.laserWarn <= 0) {
          b.laserActive = (isOmega || isTitan || isEmperor || isFortress) ? 0.8 : 0.7;
          audio.playPlayerShock();
          triggerShake(0.32, 7);
        }
      } else if (b.laserActive > 0) {
        b.laserActive -= dt;
        for (let bi = 0; bi < b.laserXs.length; bi++) {
          if (Math.abs(pl.x - b.laserXs[bi]) < 28 && pl.y > b.y) {
            hitPlayer(21);
            break;
          }
        }
      } else {
        b.specialTimer -= dt;
        if (b.specialTimer <= 0) {
          b.specialTimer = (isOmega ? 3.5 : isHeavyBoss ? 3.9 : 4.7) / cfg.fireRateMult;
          if (isHeavyBoss && phase >= 2) {
            const cx = Math.max(210, Math.min(W - 210, pl.x));
            b.laserXs = [cx - 190, cx, cx + 190];
            b.laserWarn = 1.16;
            const lbl = isFrostBoss ? '❄️ LỒNG SÉT BĂNG 3 TIA!' : isChili ? '🔥 LỒNG LỬA 3 TIA!' : '⚡ LỒNG SÉT 3 TIA!';
            addPopup(W / 2, 220, lbl, isFrostBoss ? '#67e8f9' : '#ff3b30', true);
          } else if (isHeavyBoss || isFridge || isGrill || isVoltBoss || isShogun) {
            const cx = Math.max(150, Math.min(W - 150, pl.x));
            b.laserXs = [cx - 95, cx + 95];
            b.laserWarn = 1.12;
            addPopup(cx, 220, '⚡ SONG TIA CAO ÁP!', '#38e8ff', true);
          } else {
            b.laserXs = [pl.x];
            b.laserWarn = 1.1;
            addPopup(pl.x, 220, '⚠️ NÉ SÉT CAO ÁP!', '#38e8ff', true);
          }
        }
      }
    }

    // Summon Chicken escorts periodically
    b.summonTimer -= dt;
    if (b.summonTimer <= 0 && state.enemies.length < (isOmega || isEmperor ? 5 : 4)) {
      b.summonTimer = (isOmega ? 5.2 : isHeavyBoss ? 5.8 : 6.7) / cfg.fireRateMult;
      const escortType = isOmega ? (Math.random() < 0.5 ? 'pyro' : 'frost')
        : isTitan ? 'shield'
        : (isFrostBoss || isFridge) ? 'frost'
        : (isChili || isGrill) ? 'pyro'
        : isEmperor ? (Math.random() < 0.5 ? 'cyborg' : 'poop')
        : isFortress ? 'armored'
        : isShogun ? 'ninja'
        : isHotpot ? 'poop'
        : (isVoltBoss || isTesla) ? 'taser'
        : bk === 'miniboss' ? 'ninja'
        : 'cyborg';
      state.enemies.push(makeChicken(escortType, 145, 160, 0));
      state.enemies.push(makeChicken(escortType, W - 145, 160, 0));
    }

    const bdx = b.x - pl.x, bdy = b.y - pl.y;
    const brr = b.r + 12;
    if (bdx * bdx + bdy * bdy < brr * brr) {
      hitPlayer(21);
    }
  }

  // Enemy Bullets (move + split poop_bomb & ice_crystal using reusable scratch array!)
  splitScratch.length = 0;
  for (let i = state.eBullets.length - 1; i >= 0; i--) {
    const eb = state.eBullets[i];
    if (eb.kind === 'fire_orb') eb.vy += 95 * dt; // Cầu lửa tăng tốc nhẹ!
    eb.x += eb.vx * dt;
    eb.y += eb.vy * dt;
    if (eb.kind === 'shuriken' || eb.kind === 'ice_crystal') eb.rot = (eb.rot || 0) + 11 * dt;
    if (eb.kind === 'poop_bomb' && eb.y >= eb.splitY) {
      spawnParticles(eb.x, eb.y, '#84cc16', 5, 110);
      const sSpd = 190 * cfg.bulletSpeedMult;
      splitScratch.push(
        { x: eb.x, y: eb.y, vx: -85, vy: sSpd, r: 7.5, kind: 'poop' },
        { x: eb.x, y: eb.y, vx: 0,   vy: sSpd * 1.08, r: 7.5, kind: 'poop' },
        { x: eb.x, y: eb.y, vx: 85,  vy: sSpd, r: 7.5, kind: 'poop' }
      );
      swapPop(state.eBullets, i);
      continue;
    }
    if (eb.kind === 'ice_crystal' && eb.y >= eb.splitY) {
      spawnParticles(eb.x, eb.y, '#67e8f9', 5, 120);
      const iSpd = 172 * cfg.bulletSpeedMult;
      splitScratch.push(
        { x: eb.x, y: eb.y, vx: -iSpd * 0.72, vy: iSpd * 0.95, r: 7.5, kind: 'ice_shard' },
        { x: eb.x, y: eb.y, vx: iSpd * 0.72,  vy: iSpd * 0.95, r: 7.5, kind: 'ice_shard' },
        { x: eb.x, y: eb.y, vx: -iSpd * 0.92, vy: -iSpd * 0.45, r: 7.5, kind: 'ice_shard' },
        { x: eb.x, y: eb.y, vx: iSpd * 0.92,  vy: -iSpd * 0.45, r: 7.5, kind: 'ice_shard' }
      );
      swapPop(state.eBullets, i);
      continue;
    }
    if (eb.y > H + 28 || eb.y < -32 || eb.x < -32 || eb.x > W + 32) {
      swapPop(state.eBullets, i);
    }
  }
  for (let i = 0; i < splitScratch.length; i++) {
    if (state.eBullets.length < 95) state.eBullets.push(splitScratch[i]);
  }
  for (let i = state.eBullets.length - 1; i >= 0; i--) {
    const eb = state.eBullets[i];
    const dx = eb.x - pl.x, dy = eb.y - pl.y;
    if (eb.kind === 'poison_vial') {
      const rr = eb.r + 14;
      if (dx * dx + dy * dy < rr * rr) {
        swapPop(state.eBullets, i);
        hitPlayerPoison();
      }
      continue;
    }
    const rr = eb.r + 8;
    if (pl.invuln <= 0 && dx * dx + dy * dy < rr * rr) {
      const dmg = (eb.kind === 'poop_bomb' || eb.kind === 'fire_orb') ? 18 : (eb.kind === 'volt' || eb.kind === 'laser_e' || eb.kind === 'ice_crystal') ? 16 : 14;
      swapPop(state.eBullets, i);
      hitPlayer(dmg);
      break;
    }
  }

  // Pickups / Drops (fast squared-dist collision + swapPop!)
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const dr = state.drops[i];
    dr.y += dr.vy * dt;
    if (dr.y > H + 30) { swapPop(state.drops, i); continue; }
    const dx = dr.x - pl.x, dy = dr.y - pl.y;
    const rr = dr.r + 24;
    if (dx * dx + dy * dy < rr * rr) {
      if (dr.kind === 'drumstick') {
        addScore(150);
        pl.heat = Math.max(0, pl.heat - 28);
        pl.overheated = false;
        audio.playPickup(false);
        addPopup(dr.x, dr.y - 10, '🍗 +150 & MÁT SÚNG!', '#fde047');
      } else if (dr.kind === 'battery') {
        pl.bombs = Math.min(5, pl.bombs + 1);
        audio.playPickup(true);
        addPopup(dr.x, dr.y - 12, '🔋 +1 ẮC QUY ĐIỆN!', '#38e8ff', true);
      } else if (dr.kind === 'medkit') {
        if (pl.hp < pl.maxHp) {
          const healed = Math.min(30, pl.maxHp - pl.hp);
          pl.hp = Math.min(pl.maxHp, pl.hp + 30);
          state.flashAlpha = 0.25;
          state.flashColor = '#4ade80';
          addPopup(dr.x, dr.y - 12, `❤️ +${Math.round(healed)} HP!`, '#4ade80', true);
        } else {
          addScore(350);
          addPopup(dr.x, dr.y - 12, '❤️ ĐẦY MÁU (+350Đ)!', '#fde047', true);
        }
        audio.playPickup(true);
      } else if (dr.kind === 'powerup') {
        if (pl.weaponLevel < 5) {
          pl.weaponLevel++;
          addPopup(dr.x, dr.y - 12, `⬆️ +1 TIA ĐẠN (CẤP ${pl.weaponLevel})!`, '#76ff03', true);
        } else {
          addScore(500);
          addPopup(dr.x, dr.y - 12, '🔥 MAX CẤP 5 (+500Đ)!', '#fde047', true);
        }
        audio.playPickup(true);
      } else if (dr.kind === 'double_shot') {
        pl.doubleTimer = 12;
        audio.playPickup(true);
        addPopup(dr.x, dr.y - 12, '🔥 x2 VIÊN ĐẠN (12 GIÂY)!', '#ff9f1c', true);
      } else if (dr.kind === 'drone') {
        const prevCount = state.drones.length;
        addAllyDrone();
        audio.playPickup(true);
        addPopup(dr.x, dr.y - 12, prevCount < 2 ? '🤖 +1 BOT TRỢ THỦ!' : '🤖 NẠP PIN 2 BOT!', '#38e8ff', true);
      } else {
        // 8 Weapon Upgrade Boxes!
        const wm = WEAPON_META[dr.kind] || WEAPON_META.spread;
        if (pl.weaponType === dr.kind) {
          if (pl.weaponLevel < 5) {
            pl.weaponLevel++;
            addPopup(dr.x, dr.y - 12, `⬆️ ${wm.label} CẤP ${pl.weaponLevel}!`, '#76ff03', true);
          } else {
            addScore(400);
            addPopup(dr.x, dr.y - 12, '🔥 MAX CẤP +400!', '#fde047', true);
          }
        } else {
          pl.weaponType = dr.kind;
          addPopup(dr.x, dr.y - 12, `${wm.icon} ĐỔI ĐẠN ${wm.label}!`, wm.color, true);
        }
        audio.playPickup(true);
      }
      swapPop(state.drops, i);
      state.hudDirty = true;
    }
  }

  // Check Stage Clear (ONLY after stage entities have actually spawned!)
  const allClear = state.pendingStageNum === null && state.enemies.length === 0 && (!state.boss || !state.boss.alive) && state.rocks.length === 0;
  if (allClear) {
    if (state.stageClearTimer === 0) {
      state.stageClearTimer = 1.25;
      audio.playStageClear();
      if (state.stage < MAX_STAGES) {
        addPopup(W / 2, H / 2 - 20, `🎉 QUA MÀN ${state.stage}!`, '#76ff03', true);
      }
    } else {
      state.stageClearTimer -= dt;
      if (state.stageClearTimer <= 0) {
        state.stageClearTimer = 0;
        if (state.stage < MAX_STAGES) {
          startStage(state.stage + 1);
        } else {
          showEndScreen(true);
        }
      }
    }
  }

  // Flush DOM HUD at most ONCE per frame when dirty!
  if (state.hudDirty) flushHUD();
}
