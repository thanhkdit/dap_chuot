'use strict';

/* =========================================================================
   CORE GAMEPLAY ENGINE — CHÚ KHỈ BUỒN XÓM TRỌ
   Level lifecycle, hit-testing, item pickup/combine, interactive puzzles,
   smart context-aware hints, particles & victory celebration.
   ========================================================================= */

const game = (function () {
  const MAX_PARTICLES = 150;
  const MAX_STARBURSTS = 14;
  const MAX_RIPPLES = 10;
  const MAX_TEARS = 26;

  function spawnParticles(x, y, count, colors, speed) {
    const palette = colors || ['#fde047', '#38bdf8', '#f472b6', '#76ff03', '#fb923c'];
    const spd = speed || 155;
    for (let i = 0; i < count; i++) {
      if (state.particles.length >= MAX_PARTICLES) {
        state.particles.shift();
      }
      const ang = Math.random() * Math.PI * 2;
      const mag = spd * (0.35 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag - 55,
        size: 4 + Math.random() * 6,
        color: palette[i % palette.length],
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        shape: Math.random() < 0.4 ? 'star' : 'rect'
      });
    }
  }

  function spawnStarburst(x, y, text, color) {
    if (state.starbursts.length >= MAX_STARBURSTS) {
      state.starbursts.shift();
    }
    state.starbursts.push({
      x: Math.max(95, Math.min(STAGE_W - 95, x)),
      y: Math.max(70, Math.min(STAGE_H - 60, y)),
      text: text || 'BỐP!',
      color: color || '#ffe600',
      life: 1.05,
      maxLife: 1.05
    });
  }

  function spawnRipple(x, y, color) {
    if (state.ripples.length >= MAX_RIPPLES) {
      state.ripples.shift();
    }
    state.ripples.push({
      x,
      y,
      color: color || '#fde047',
      life: 0.38,
      maxLife: 0.38
    });
  }

  function spawnTear(x, y, dir) {
    if (state.tears.length >= MAX_TEARS) {
      state.tears.shift();
    }
    state.tears.push({
      x,
      y,
      vx: dir * (48 + Math.random() * 44),
      vy: -65 - Math.random() * 45,
      life: 0.72,
      maxLife: 0.72,
      size: 5 + Math.random() * 2.5
    });
  }

  function loadLevel(index, keepStartOverlay) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[safeIdx];
    state.levelIndex = safeIdx;
    state.flags = lvl.initialFlags();
    state.inventory = [];
    state.selectedItem = null;
    state.foundMinis = {};
    state.elapsed = 0;
    state.clicks = 0;
    state.monkeyHappy = false;
    state.monkeyReactTimer = 0;
    state.winModalTimer = -1;
    state.hintTarget = null;
    state.activePuzzle = null;
    state.particles.length = 0;
    state.starbursts.length = 0;
    state.ripples.length = 0;
    state.tears.length = 0;
    state.hoveredHotspotId = null;
    state.hoveredMiniId = null;

    state.progress.lastLevel = lvl.id;
    saveProgress();

    DOM.topLevelSub.textContent = 'Chương ' + lvl.chapter + ' • Màn ' + lvl.id + '/' + LEVELS.length + ': ' + lvl.title;
    DOM.hintToast.classList.add('hidden');
    DOM.puzzleOverlay.classList.add('hidden');
    DOM.winOverlay.classList.add('hidden');

    if (!keepStartOverlay) {
      DOM.startOverlay.classList.add('hidden');
      state.phase = 'playing';
    } else {
      state.phase = 'start';
    }

    setStoryBanner('Màn ' + lvl.id + ': ' + lvl.monkeyWish, 'info');
    renderInventory();
    updateHUD(true);
  }

  function makeContext(hx, hy) {
    const lvl = getCurrentLevel();
    return {
      f: state.flags,
      inv: state.inventory,
      held: state.selectedItem,
      hx,
      hy,
      has(itemId) {
        return state.inventory.includes(itemId);
      },
      take(itemId, msg) {
        if (!state.inventory.includes(itemId)) {
          state.inventory.push(itemId);
        }
        audio.playPickup();
        spawnParticles(hx, hy, 18, ['#fde047', '#ffffff', '#38bdf8']);
        state.monkeyReactTimer = 1.4;
        if (msg) setStoryBanner(msg, 'good');
        renderInventory();
      },
      addItemSilent(itemId) {
        if (!state.inventory.includes(itemId)) {
          state.inventory.push(itemId);
        }
        renderInventory();
      },
      consume(itemId) {
        const idx = state.inventory.indexOf(itemId);
        if (idx !== -1) state.inventory.splice(idx, 1);
        if (state.selectedItem === itemId) state.selectedItem = null;
        renderInventory();
      },
      say(msg, mood) {
        setStoryBanner(msg, mood || 'info');
      },
      burst(x, y, text, color) {
        spawnStarburst(x, y, text, color);
        spawnParticles(x, y, 22);
      },
      sfx(name) {
        const map = {
          click: 'playClick',
          dial: 'playDial',
          pickup: 'playPickup',
          combine: 'playCombine',
          unlock: 'playUnlock',
          slap: 'playSlap',
          zap: 'playZap',
          pump: 'playPump',
          wrong: 'playWrong',
          note: 'playNote',
          firework: 'playFirework'
        };
        const fn = map[name];
        if (fn && typeof audio[fn] === 'function') {
          audio[fn](Math.floor(Math.random() * 5));
        }
      },
      monkeyReact() {
        state.monkeyReactTimer = 1.8;
      },
      openPuzzle(cfg) {
        openPuzzleModal(cfg);
      },
      win(customPunchline) {
        triggerWin(customPunchline || lvl.winPunchline);
      }
    };
  }

  function triggerWin(punchline) {
    if (state.phase === 'won') return;
    const lvl = getCurrentLevel();
    state.phase = 'won';
    state.monkeyHappy = true;
    state.selectedItem = null;
    state.hintTarget = null;
    DOM.hintToast.classList.add('hidden');
    DOM.puzzleOverlay.classList.add('hidden');
    state.activePuzzle = null;
    renderInventory();

    audio.playWin();
    const mp = lvl.monkeyPos;
    spawnStarburst(mp.x, mp.y - 75, 'VUI RỒI!! 🎉', '#ffe600');
    spawnParticles(mp.x, mp.y - 30, 50);
    spawnParticles(STAGE_W * 0.5, STAGE_H * 0.38, 45);
    setStoryBanner('🎉 ' + punchline, 'good');

    // Compute stars & persist record
    const minis = getFoundMiniCount();
    const stars = minis >= 3 ? 3 : (minis >= 1 ? 2 : 1);
    const prev = state.progress.cleared[lvl.id];
    state.progress.cleared[lvl.id] = {
      stars: Math.max(stars, prev ? prev.stars : 0),
      minis: Math.max(minis, prev ? prev.minis : 0),
      bestTime: prev ? Math.min(state.elapsed, prev.bestTime) : state.elapsed,
      bestClicks: prev ? Math.min(state.clicks, prev.bestClicks) : state.clicks
    };
    if (lvl.id + 1 > state.progress.unlockedMax && lvl.id < LEVELS.length) {
      state.progress.unlockedMax = lvl.id + 1;
    }
    saveProgress();
    updateHUD(true);

    // Prepare Win Modal content (opens after 1.55s of happy monkey dancing!)
    DOM.winRibbon.textContent = lvl.id === LEVELS.length
      ? '🏆 PHÁ ĐẢO TOÀN BỘ 15 MÀN CHÚ KHỈ BUỒN!! 🏆'
      : 'CHÚ KHỈ CƯỜI TÍT MẮT RỒI!!';
    DOM.winTitle.textContent = 'HOÀN THÀNH MÀN ' + lvl.id + ': ' + lvl.title.toUpperCase() + '!';
    DOM.winPunchline.textContent = punchline;
    DOM.winStarsBig.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    DOM.winMinis.textContent = '🐒 ' + minis + ' / 3';
    DOM.winTime.textContent = formatTime(state.elapsed);
    DOM.winClicks.textContent = String(state.clicks);
    DOM.winMiniTip.textContent = minis < 3
      ? '💡 Mẹo: Bạn tìm được ' + minis + '/3 Khỉ Con ẩn nấp! Chơi lại soi kỹ các góc để đạt đủ ⭐⭐⭐ nhé!'
      : '🌟 Đỉnh chóp! Bạn đã tìm sạch sẽ cả 3/3 Khỉ Con ẩn nấp của màn này!';

    if (lvl.id < LEVELS.length) {
      DOM.btnNextLevel.textContent = '▶ MÀN ' + (lvl.id + 1) + ': ' + LEVELS[lvl.id].title;
      DOM.btnNextLevel.classList.remove('hidden');
    } else {
      DOM.btnNextLevel.textContent = '🎉 CHƠI LẠI TỪ MÀN 1';
      DOM.btnNextLevel.classList.remove('hidden');
    }

    state.winModalTimer = 1.65;
    state.fireworkTimer = 0.25;
  }

  function findHitMini(lx, ly) {
    const lvl = getCurrentLevel();
    for (let i = 0; i < lvl.miniMonkeys.length; i++) {
      const m = lvl.miniMonkeys[i];
      if (state.foundMinis[m.id]) continue;
      if (m.visible && !m.visible(state.flags)) continue;
      const dx = lx - m.x;
      const dy = ly - m.y;
      const hitR = (m.r || 22) + 8;
      if (dx * dx + dy * dy <= hitR * hitR) {
        return m;
      }
    }
    return null;
  }

  function findHitHotspot(lx, ly) {
    const lvl = getCurrentLevel();
    let best = null;
    let bestArea = Infinity;
    for (let i = 0; i < lvl.hotspots.length; i++) {
      const h = lvl.hotspots[i];
      if (h.visible && !h.visible(state.flags)) continue;
      if (lx >= h.x && lx <= h.x + h.w && ly >= h.y && ly <= h.y + h.h) {
        const area = h.w * h.h;
        if (area < bestArea) {
          bestArea = area;
          best = h;
        }
      }
    }
    return best;
  }

  function handleCanvasPointerMove(lx, ly, inside) {
    state.pointer.x = lx;
    state.pointer.y = ly;
    state.pointer.inside = inside;

    if (!inside || state.phase !== 'playing' || isModalOpen()) {
      state.hoveredHotspotId = null;
      state.hoveredMiniId = null;
      DOM.canvas.style.cursor = 'default';
      return;
    }

    const isTutorial = getCurrentLevel().id === 1;
    const m = findHitMini(lx, ly);
    if (m) {
      state.hoveredMiniId = isTutorial ? m.id : null;
      state.hoveredHotspotId = null;
      DOM.canvas.style.cursor = isTutorial ? 'pointer' : (state.selectedItem ? 'crosshair' : 'default');
      return;
    }
    state.hoveredMiniId = null;

    const h = findHitHotspot(lx, ly);
    state.hoveredHotspotId = (isTutorial && h) ? h.id : null;
    DOM.canvas.style.cursor = (isTutorial && h) ? 'pointer' : (state.selectedItem ? 'crosshair' : 'default');
  }

  function handleCanvasClick(lx, ly) {
    if (state.phase !== 'playing' || isModalOpen()) return;
    audio.unlock();
    state.clicks++;
    spawnRipple(lx, ly, state.selectedItem ? '#38bdf8' : '#fde047');

    // 1. Check sneaky Mini-Monkeys first!
    const mini = findHitMini(lx, ly);
    if (mini) {
      state.foundMinis[mini.id] = true;
      audio.playMiniMonkey();
      const total = getFoundMiniCount();
      spawnStarburst(mini.x, mini.y - 14, 'KHỈ CON ' + total + '/3!', '#fde047');
      spawnParticles(mini.x, mini.y, 26, ['#fde047', '#fb923c', '#76ff03', '#ffffff']);
      state.monkeyReactTimer = 1.6;
      setStoryBanner('🐒 Á hà! Tìm thấy ' + mini.label + ' (' + total + '/3 Khỉ Con ẩn)!', 'good');
      updateHUD();
      return;
    }

    // 2. Check interactive hotspots (smallest-area priority)
    const hs = findHitHotspot(lx, ly);
    if (hs) {
      const ctx = makeContext(hs.x + hs.w * 0.5, hs.y + hs.h * 0.5);
      hs.onClick(ctx);
      updateHUD();
      return;
    }

    // 3. Clicked empty scenery
    audio.playClick();
    if (state.selectedItem) {
      const name = ITEMS[state.selectedItem] ? ITEMS[state.selectedItem].name : 'đồ vật';
      state.selectedItem = null;
      renderInventory();
      setStoryBanner('✋ Đã cất ' + name + ' lại vào Túi Đồ.', 'info');
    }
    updateHUD();
  }

  function selectInventoryItem(itemId) {
    if (state.phase !== 'playing') return;
    audio.unlock();
    if (!state.inventory.includes(itemId)) return;

    // Clicking the already selected item deselects it
    if (state.selectedItem === itemId) {
      state.selectedItem = null;
      audio.playClick();
      renderInventory();
      return;
    }

    // Check combine recipe if holding another item!
    if (state.selectedItem) {
      const recipe = findCombineRecipe(state.selectedItem, itemId);
      if (recipe) {
        const aIdx = state.inventory.indexOf(state.selectedItem);
        if (aIdx !== -1) state.inventory.splice(aIdx, 1);
        const bIdx = state.inventory.indexOf(itemId);
        if (bIdx !== -1) state.inventory.splice(bIdx, 1);
        if (!state.inventory.includes(recipe.result)) {
          state.inventory.push(recipe.result);
        }
        state.selectedItem = recipe.result;
        audio.playCombine();
        const mp = getCurrentLevel().monkeyPos;
        spawnStarburst(mp.x + 110, mp.y - 60, 'GHÉP ĐỒ!! ✨', '#76ff03');
        spawnParticles(mp.x + 110, mp.y - 40, 28);
        state.monkeyReactTimer = 1.8;
        setStoryBanner(recipe.msg, 'good');
        renderInventory();
        return;
      }
    }

    // Otherwise switch held item
    state.selectedItem = itemId;
    audio.playClick();
    const it = ITEMS[itemId];
    if (it) {
      setStoryBanner(it.icon + ' Đang cầm ' + it.name + ' — ' + it.desc, 'info');
    }
    renderInventory();
  }

  function showSmartHint() {
    if (state.phase !== 'playing') return;
    audio.unlock();
    audio.playHint();
    const lvl = getCurrentLevel();
    const h = lvl.getHint(state.flags, state.inventory);
    DOM.hintToastBody.textContent = h.text;
    DOM.hintToast.classList.remove('hidden');
    // Only show pulsing target hitbox ring on Tutorial Level 1!
    if (lvl.id === 1 && h.target) {
      state.hintTarget = { x: h.target.x, y: h.target.y, timer: 4.5 };
    } else {
      state.hintTarget = null;
    }
  }

  /* =====================================================================
     INTERACTIVE CLOSE-UP PUZZLE MODAL ENGINE (7 distinct puzzle types!)
     ===================================================================== */
  function openPuzzleModal(cfg) {
    audio.playClick();
    state.activePuzzle = cfg;
    DOM.puzzleRibbon.textContent = cfg.ribbon || 'CƠ QUAN BÍ MẬT';
    DOM.puzzleTitle.textContent = cfg.title || 'Giải Khóa';
    DOM.puzzleDesc.textContent = cfg.desc || '';
    DOM.puzzleFeedback.textContent = '';
    DOM.puzzleFeedback.classList.remove('ok');
    DOM.btnPuzzleConfirm.classList.add('hidden');
    DOM.puzzleStage.innerHTML = '';

    if (cfg.type === 'digits') {
      buildDigitsPuzzle(cfg);
    } else if (cfg.type === 'symbols') {
      buildSymbolsPuzzle(cfg);
    } else if (cfg.type === 'sequence') {
      buildSequencePuzzle(cfg);
    } else if (cfg.type === 'switches') {
      buildSwitchesPuzzle(cfg);
    } else if (cfg.type === 'wires') {
      buildWiresPuzzle(cfg);
    } else if (cfg.type === 'sliders') {
      buildSlidersPuzzle(cfg);
    } else if (cfg.type === 'mixer') {
      buildMixerPuzzle(cfg);
    } else if (cfg.type === 'clock') {
      buildClockPuzzle(cfg);
    }

    DOM.puzzleOverlay.classList.remove('hidden');
  }

  function closePuzzleModal() {
    DOM.puzzleOverlay.classList.add('hidden');
    state.activePuzzle = null;
  }

  function completePuzzle(cfg) {
    DOM.puzzleFeedback.textContent = '🎉 CHÍNH XÁC! ĐÃ MỞ KHÓA THÀNH CÔNG!';
    DOM.puzzleFeedback.classList.add('ok');
    setTimeout(() => {
      if (state.activePuzzle === cfg) {
        closePuzzleModal();
        cfg.onSolve();
        updateHUD();
      }
    }, 340);
  }

  function buildDigitsPuzzle(cfg) {
    const vals = cfg.answer.map(() => 0);
    const row = document.createElement('div');
    row.className = 'wheel-row';
    const faces = [];

    vals.forEach((_, idx) => {
      const col = document.createElement('div');
      col.className = 'wheel-col';
      if (cfg.colors && cfg.colors[idx]) {
        const tag = document.createElement('div');
        tag.className = 'wheel-tag';
        tag.style.background = cfg.colors[idx];
        col.appendChild(tag);
      }
      const up = document.createElement('button');
      up.className = 'wheel-btn';
      up.type = 'button';
      up.textContent = '▲';
      const face = document.createElement('div');
      face.className = 'wheel-face';
      face.textContent = '0';
      faces.push(face);
      const dn = document.createElement('button');
      dn.className = 'wheel-btn';
      dn.type = 'button';
      dn.textContent = '▼';

      function step(delta) {
        audio.playDial();
        vals[idx] = (vals[idx] + delta + 10) % 10;
        face.textContent = String(vals[idx]);
        if (vals.every((v, i) => v === cfg.answer[i])) {
          completePuzzle(cfg);
        }
      }
      up.addEventListener('click', () => step(1));
      face.addEventListener('click', () => step(1));
      dn.addEventListener('click', () => step(-1));

      col.appendChild(up);
      col.appendChild(face);
      col.appendChild(dn);
      row.appendChild(col);
    });
    DOM.puzzleStage.appendChild(row);
  }

  function buildSymbolsPuzzle(cfg) {
    const opts = cfg.options;
    // Start slightly offset from answer so player always rotates
    const vals = cfg.answer.map(a => (a + 1) % opts.length);
    const row = document.createElement('div');
    row.className = 'wheel-row';

    vals.forEach((initVal, idx) => {
      const col = document.createElement('div');
      col.className = 'wheel-col';
      const up = document.createElement('button');
      up.className = 'wheel-btn';
      up.type = 'button';
      up.textContent = '▲';
      const face = document.createElement('div');
      face.className = 'wheel-face';
      face.textContent = opts[initVal];
      const dn = document.createElement('button');
      dn.className = 'wheel-btn';
      dn.type = 'button';
      dn.textContent = '▼';

      function step(delta) {
        audio.playDial();
        vals[idx] = (vals[idx] + delta + opts.length) % opts.length;
        face.textContent = opts[vals[idx]];
        if (vals.every((v, i) => v === cfg.answer[i])) {
          completePuzzle(cfg);
        }
      }
      up.addEventListener('click', () => step(1));
      face.addEventListener('click', () => step(1));
      dn.addEventListener('click', () => step(-1));

      col.appendChild(up);
      col.appendChild(face);
      col.appendChild(dn);
      row.appendChild(col);
    });
    DOM.puzzleStage.appendChild(row);
  }

  function buildSequencePuzzle(cfg) {
    const entered = [];
    const disp = document.createElement('div');
    disp.className = 'seq-display';
    const dots = [];
    for (let i = 0; i < cfg.answer.length; i++) {
      const d = document.createElement('div');
      d.className = 'seq-dot';
      d.textContent = String(i + 1);
      dots.push(d);
      disp.appendChild(d);
    }

    const row = document.createElement('div');
    row.className = 'pad-btn-row';
    cfg.buttons.forEach((b, bIdx) => {
      const btn = document.createElement('button');
      btn.className = 'pad-btn';
      btn.type = 'button';
      btn.style.background = b.color;
      btn.textContent = b.label;
      btn.addEventListener('click', () => {
        if (entered.length >= cfg.answer.length) return;
        audio.playNote(bIdx);
        entered.push(b.id);
        const dot = dots[entered.length - 1];
        dot.style.background = b.color;
        dot.textContent = '●';
        DOM.puzzleFeedback.textContent = '';

        if (entered.length === cfg.answer.length) {
          const ok = entered.every((v, i) => v === cfg.answer[i]);
          if (ok) {
            completePuzzle(cfg);
          } else {
            audio.playWrong();
            DOM.puzzleFeedback.textContent = '❌ Sai thứ tự rồi! Bấm lại từ đầu nhé!';
            setTimeout(() => {
              entered.length = 0;
              dots.forEach((d, idx) => {
                d.style.background = '#334155';
                d.textContent = String(idx + 1);
              });
            }, 380);
          }
        }
      });
      row.appendChild(btn);
    });

    DOM.puzzleStage.appendChild(disp);
    DOM.puzzleStage.appendChild(row);
  }

  function buildSwitchesPuzzle(cfg) {
    const vals = cfg.answer.map(() => false);
    const row = document.createElement('div');
    row.className = 'switch-row';

    vals.forEach((_, idx) => {
      const unit = document.createElement('div');
      unit.className = 'switch-unit';
      const bulb = document.createElement('div');
      bulb.className = 'switch-bulb';
      const lever = document.createElement('button');
      lever.className = 'switch-lever';
      lever.type = 'button';
      lever.textContent = 'TẮT ↓';

      lever.addEventListener('click', () => {
        audio.playDial();
        vals[idx] = !vals[idx];
        bulb.classList.toggle('on', vals[idx]);
        lever.classList.toggle('on', vals[idx]);
        lever.textContent = vals[idx] ? 'BẬT ↑' : 'TẮT ↓';
        if (vals.every((v, i) => v === cfg.answer[i])) {
          completePuzzle(cfg);
        }
      });

      unit.appendChild(bulb);
      unit.appendChild(lever);
      row.appendChild(unit);
    });
    DOM.puzzleStage.appendChild(row);
  }

  function buildWiresPuzzle(cfg) {
    let stepIdx = 0;
    const list = document.createElement('div');
    list.className = 'wire-list';
    const btns = [];

    cfg.wires.forEach(w => {
      const btn = document.createElement('button');
      btn.className = 'wire-btn';
      btn.type = 'button';
      btn.style.background = w.color;
      btn.innerHTML = `<span>⚡ ${w.label}</span><span>✂️ CẮT</span>`;
      btns.push({ id: w.id, el: btn });

      btn.addEventListener('click', () => {
        if (btn.classList.contains('cut')) return;
        if (cfg.answer[stepIdx] === w.id) {
          audio.playSlap();
          btn.classList.add('cut');
          btn.innerHTML = `<span>⚡ ${w.label}</span><span>✅ ĐÃ CẮT</span>`;
          stepIdx++;
          DOM.puzzleFeedback.textContent = '';
          if (stepIdx >= cfg.answer.length) {
            completePuzzle(cfg);
          }
        } else {
          audio.playZap();
          DOM.puzzleFeedback.textContent = '⚡ TÉTTT! Cắt sai thứ tự dây rồi! Xem lại bảng hướng dẫn trong cảnh rồi cắt lại từ đầu nhé!';
          stepIdx = 0;
          btns.forEach(item => {
            item.el.classList.remove('cut');
            const wireObj = cfg.wires.find(x => x.id === item.id);
            item.el.innerHTML = `<span>⚡ ${wireObj.label}</span><span>✂️ CẮT</span>`;
          });
        }
      });
      list.appendChild(btn);
    });
    DOM.puzzleStage.appendChild(list);
  }

  function buildSlidersPuzzle(cfg) {
    const maxL = cfg.maxLevel || 4;
    const vals = cfg.answer.map(() => 1);
    const row = document.createElement('div');
    row.className = 'slider-row';

    vals.forEach((_, idx) => {
      const col = document.createElement('div');
      col.className = 'slider-col';
      const wrap = document.createElement('div');
      wrap.className = 'slider-bar-wrap';
      const segs = [];
      for (let s = 1; s <= maxL; s++) {
        const seg = document.createElement('div');
        seg.className = 'slider-seg' + (s <= vals[idx] ? ' lit' : '');
        segs.push(seg);
        wrap.appendChild(seg);
      }
      const lbl = document.createElement('div');
      lbl.className = 'slider-lbl';
      lbl.textContent = (cfg.labels[idx] || '#' + (idx + 1)) + ': 1';

      function cycle() {
        audio.playDial();
        vals[idx] = (vals[idx] % maxL) + 1;
        segs.forEach((sg, si) => sg.classList.toggle('lit', si < vals[idx]));
        lbl.textContent = (cfg.labels[idx] || '#' + (idx + 1)) + ': ' + vals[idx];
        if (vals.every((v, i) => v === cfg.answer[i])) {
          completePuzzle(cfg);
        }
      }
      wrap.addEventListener('click', cycle);

      const btn = document.createElement('button');
      btn.className = 'wheel-btn';
      btn.type = 'button';
      btn.textContent = '+1';
      btn.addEventListener('click', cycle);

      col.appendChild(wrap);
      col.appendChild(lbl);
      col.appendChild(btn);
      row.appendChild(col);
    });
    DOM.puzzleStage.appendChild(row);
  }

  function buildMixerPuzzle(cfg) {
    const picked = [];
    const cup = document.createElement('div');
    cup.className = 'mixer-cup';
    cup.textContent = 'TRỐNG';

    const row = document.createElement('div');
    row.className = 'pad-btn-row';
    const colors = [
      { id: 'red',    label: '🔴 ĐỎ',         hex: '#ef4444' },
      { id: 'yellow', label: '🟡 VÀNG',       hex: '#eab308' },
      { id: 'blue',   label: '🔵 XANH DƯƠNG', hex: '#2563eb' }
    ];

    function refreshCup() {
      if (picked.length === 0) {
        cup.style.background = '#1e293b';
        cup.textContent = 'TRỐNG';
      } else if (picked.length === 1) {
        const c = colors.find(x => x.id === picked[0]);
        cup.style.background = c.hex;
        cup.textContent = c.label.split(' ')[1];
      } else {
        const pair = [picked[0], picked[1]].sort().join('+');
        if (pair === 'blue+yellow') {
          cup.style.background = '#22c55e';
          cup.textContent = 'XANH LỤC!';
          completePuzzle(cfg);
        } else if (pair === 'red+yellow') {
          cup.style.background = '#f97316';
          cup.textContent = 'MÀU CAM';
          audio.playWrong();
          DOM.puzzleFeedback.textContent = '🟠 Ra màu CAM mất rồi! Alien thích XANH LỤC cơ, thử đổ đi pha lại!';
        } else if (pair === 'blue+red') {
          cup.style.background = '#9333ea';
          cup.textContent = 'MÀU TÍM';
          audio.playWrong();
          DOM.puzzleFeedback.textContent = '🟣 Ra màu TÍM mất rồi! Alien thích XANH LỤC cơ, thử đổ đi pha lại!';
        } else {
          const c = colors.find(x => x.id === picked[0]);
          cup.style.background = c.hex;
          cup.textContent = 'TRÙNG MÀU';
          audio.playWrong();
          DOM.puzzleFeedback.textContent = '😅 Pha 2 màu giống nhau không đổi màu đâu! Đổ đi pha lại nhé!';
        }
      }
    }

    colors.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.className = 'pad-btn';
      btn.type = 'button';
      btn.style.background = c.hex;
      btn.textContent = c.label;
      btn.addEventListener('click', () => {
        if (picked.length >= 2) {
          picked.length = 0;
          DOM.puzzleFeedback.textContent = '';
        }
        audio.playNote(idx);
        picked.push(c.id);
        refreshCup();
      });
      row.appendChild(btn);
    });

    const resetBtn = document.createElement('button');
    resetBtn.className = 'glossy-btn btn-pink btn-xs';
    resetBtn.type = 'button';
    resetBtn.textContent = '🗑️ Đổ đi pha lại';
    resetBtn.addEventListener('click', () => {
      audio.playClick();
      picked.length = 0;
      DOM.puzzleFeedback.textContent = '';
      refreshCup();
    });

    DOM.puzzleStage.appendChild(cup);
    DOM.puzzleStage.appendChild(row);
    DOM.puzzleStage.appendChild(resetBtn);
  }

  function buildClockPuzzle(cfg) {
    let hour = 12;
    let min = 0;

    const wrap = document.createElement('div');
    wrap.className = 'clock-ui';

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 140 140');
    svg.setAttribute('class', 'clock-svg');
    svg.innerHTML = `
      <circle cx="70" cy="70" r="64" fill="#fef3c7" stroke="#f59e0b" stroke-width="6"/>
      <circle cx="70" cy="70" r="56" fill="#fffef5" stroke="#1b2234" stroke-width="3"/>
      <text x="70" y="29" text-anchor="middle" font-family="Coiny,sans-serif" font-size="14" fill="#1b2234">12</text>
      <text x="115" y="75" text-anchor="middle" font-family="Coiny,sans-serif" font-size="14" fill="#1b2234">3</text>
      <text x="70" y="121" text-anchor="middle" font-family="Coiny,sans-serif" font-size="14" fill="#1b2234">6</text>
      <text x="25" y="75" text-anchor="middle" font-family="Coiny,sans-serif" font-size="14" fill="#1b2234">9</text>
      <line id="clkHourHand" x1="70" y1="70" x2="70" y2="38" stroke="#1b2234" stroke-width="6" stroke-linecap="round"/>
      <line id="clkMinHand" x1="70" y1="70" x2="70" y2="24" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
      <circle cx="70" cy="70" r="6" fill="#f59e0b" stroke="#1b2234" stroke-width="2"/>
    `;

    const ctrls = document.createElement('div');
    ctrls.className = 'clock-ctrls';

    const digital = document.createElement('div');
    digital.className = 'wheel-face';
    digital.style.width = '126px';
    digital.style.fontSize = '24px';

    const hRow = document.createElement('div');
    hRow.className = 'clock-ctrl-row';
    const hDec = document.createElement('button');
    hDec.className = 'wheel-btn'; hDec.type = 'button'; hDec.textContent = '-1g';
    const hInc = document.createElement('button');
    hInc.className = 'wheel-btn'; hInc.type = 'button'; hInc.textContent = '+1g';
    hRow.appendChild(hDec);
    hRow.appendChild(document.createTextNode('Giờ'));
    hRow.appendChild(hInc);

    const mRow = document.createElement('div');
    mRow.className = 'clock-ctrl-row';
    const mDec = document.createElement('button');
    mDec.className = 'wheel-btn'; mDec.type = 'button'; mDec.textContent = '-15p';
    const mInc = document.createElement('button');
    mInc.className = 'wheel-btn'; mInc.type = 'button'; mInc.textContent = '+15p';
    mRow.appendChild(mDec);
    mRow.appendChild(document.createTextNode('Phút'));
    mRow.appendChild(mInc);

    function syncClock() {
      const hStr = (hour < 10 ? '0' : '') + hour;
      const mStr = (min < 10 ? '0' : '') + min;
      digital.textContent = hStr + ':' + mStr;
      const hAng = ((hour % 12) + min / 60) * 30 * (Math.PI / 180) - Math.PI / 2;
      const mAng = (min * 6) * (Math.PI / 180) - Math.PI / 2;
      const hh = svg.querySelector('#clkHourHand');
      const mh = svg.querySelector('#clkMinHand');
      if (hh) {
        hh.setAttribute('x2', (70 + Math.cos(hAng) * 30).toFixed(1));
        hh.setAttribute('y2', (70 + Math.sin(hAng) * 30).toFixed(1));
      }
      if (mh) {
        mh.setAttribute('x2', (70 + Math.cos(mAng) * 44).toFixed(1));
        mh.setAttribute('y2', (70 + Math.sin(mAng) * 44).toFixed(1));
      }
      if (hour === cfg.targetHour && min === cfg.targetMin) {
        completePuzzle(cfg);
      }
    }

    hInc.addEventListener('click', () => { audio.playDial(); hour = (hour % 12) + 1; syncClock(); });
    hDec.addEventListener('click', () => { audio.playDial(); hour = ((hour - 2 + 12) % 12) + 1; syncClock(); });
    mInc.addEventListener('click', () => { audio.playDial(); min = (min + 15) % 60; syncClock(); });
    mDec.addEventListener('click', () => { audio.playDial(); min = (min + 45) % 60; syncClock(); });

    ctrls.appendChild(digital);
    ctrls.appendChild(hRow);
    ctrls.appendChild(mRow);
    wrap.appendChild(svg);
    wrap.appendChild(ctrls);
    DOM.puzzleStage.appendChild(wrap);
    syncClock();
  }

  /* =====================================================================
     FRAME UPDATE LOOP (Delta-time clamped <= 0.05s)
     ===================================================================== */
  function update(dt) {
    state.animTime += dt;

    if (state.phase === 'playing' && !isModalOpen()) {
      state.elapsed += dt;
      updateHUD();
    }

    if (state.monkeyReactTimer > 0) {
      state.monkeyReactTimer = Math.max(0, state.monkeyReactTimer - dt);
    }

    if (state.hintTarget) {
      state.hintTarget.timer -= dt;
      if (state.hintTarget.timer <= 0) state.hintTarget = null;
    }

    // Sad monkey periodic comic teardrop arcs!
    if (!state.monkeyHappy && state.monkeyReactTimer <= 0) {
      state.tearTimer -= dt;
      if (state.tearTimer <= 0) {
        state.tearTimer = 0.72 + Math.random() * 0.55;
        const mp = getCurrentLevel().monkeyPos;
        const s = mp.scale || 1;
        spawnTear(mp.x - 16 * s, mp.y - 34 * s, -1);
        spawnTear(mp.x + 16 * s, mp.y - 34 * s, 1);
      }
    }

    // Victory celebration fireworks + delayed Win Modal!
    if (state.phase === 'won') {
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 0.55;
        const fx = 160 + Math.random() * (STAGE_W - 320);
        const fy = 85 + Math.random() * 190;
        spawnParticles(fx, fy, 26);
        if (getCurrentLevel().id === 15) {
          audio.playFirework();
        }
      }
      if (state.winModalTimer > 0) {
        state.winModalTimer -= dt;
        if (state.winModalTimer <= 0) {
          state.winModalTimer = -1;
          DOM.winOverlay.classList.remove('hidden');
        }
      }
    }

    // Update particles (reverse loop, safe splice)
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    // Update tears
    for (let i = state.tears.length - 1; i >= 0; i--) {
      const t = state.tears[i];
      t.life -= dt;
      if (t.life <= 0) {
        state.tears.splice(i, 1);
        continue;
      }
      t.vy += 360 * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
    }

    // Update comic starbursts
    for (let i = state.starbursts.length - 1; i >= 0; i--) {
      const b = state.starbursts[i];
      b.life -= dt;
      b.y -= 18 * dt;
      if (b.life <= 0) state.starbursts.splice(i, 1);
    }

    // Update click ripples
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.life -= dt;
      if (r.life <= 0) state.ripples.splice(i, 1);
    }
  }

  return {
    loadLevel,
    handleCanvasPointerMove,
    handleCanvasClick,
    selectInventoryItem,
    showSmartHint,
    closePuzzleModal,
    update,
    spawnParticles,
    spawnStarburst
  };
})();
