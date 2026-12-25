'use strict';

/* =========================================================================
   MAIN ENTRYPOINT — CHÚ KHỈ BUỒN XÓM TRỌ
   Pointer/Touch/Keyboard bindings (e.code), Level Map, Monkey Customizer,
   and safe Anti-Freeze 60FPS requestAnimationFrame loop.
   ========================================================================= */

(function () {
  /* ---------------------------------------------------------------------
     COORDINATE MAPPING (DOM client -> Logical 960×540)
     --------------------------------------------------------------------- */
  function clientToLogical(clientX, clientY) {
    const rect = DOM.canvas.getBoundingClientRect();
    const L = state.layout;
    const lx = (clientX - rect.left - L.ox) / L.scale;
    const ly = (clientY - rect.top - L.oy) / L.scale;
    const inside = lx >= 0 && lx <= STAGE_W && ly >= 0 && ly <= STAGE_H;
    return { x: lx, y: ly, inside };
  }

  /* ---------------------------------------------------------------------
     LEVEL SELECT MAP MODAL (15 LEVELS IN 3 CHAPTERS)
     --------------------------------------------------------------------- */
  function openMapModal() {
    audio.playClick();
    DOM.mapClearedStat.textContent = getTotalClearedCount() + '/' + LEVELS.length;
    DOM.mapMinisStat.textContent = getTotalMinisFoundAll() + '/' + (LEVELS.length * 3);
    DOM.btnUnlockAll.textContent = state.progress.unlockAll
      ? '✅ Đã Mở Tự Do 15 Màn'
      : '🔓 Mở Tự Do Cả 15 Màn';

    let html = '';
    CHAPTERS.forEach(ch => {
      const chLevels = LEVELS.filter(l => l.chapter === ch.id);
      html += `<div class="chapter-block">`;
      html += `<div class="chapter-title">${ch.title} • ${ch.badge}</div>`;
      html += `<div class="level-grid">`;
      chLevels.forEach(lvl => {
        const rec = state.progress.cleared[lvl.id];
        const unlocked = state.progress.unlockAll || lvl.id <= state.progress.unlockedMax || Boolean(rec);
        const isCurrent = lvl.id === getCurrentLevel().id;
        const cls = 'lvl-card' + (isCurrent ? ' current' : '') + (rec ? ' cleared' : '') + (!unlocked ? ' locked' : '');
        const stars = rec ? '⭐'.repeat(rec.stars) : (unlocked ? 'Chưa qua' : '🔒 Khóa');
        const miniTxt = rec ? ('🐒' + rec.minis + '/3') : '';
        html += `
          <button class="${cls}" data-level-id="${lvl.id}" type="button" ${!unlocked ? 'disabled' : ''}>
            <span class="lvl-num">Màn ${lvl.id}</span>
            <span class="lvl-ico">${unlocked ? lvl.icon : '🔒'}</span>
            <span class="lvl-name">${lvl.title}</span>
            <span class="lvl-meta">${stars} ${miniTxt}</span>
          </button>
        `;
      });
      html += `</div></div>`;
    });

    DOM.mapChaptersWrap.innerHTML = html;
    DOM.mapOverlay.classList.remove('hidden');
  }

  /* ---------------------------------------------------------------------
     MONKEY & HAT CUSTOMIZER MODAL
     --------------------------------------------------------------------- */
  function refreshDressUI() {
    const skin = getCurrentSkin();
    const hat = getCurrentHat();
    DOM.dressPreviewName.textContent = skin.name + ' • ' + hat.name;

    DOM.monkeySkinGrid.innerHTML = MONKEY_SKINS.map(s => `
      <button class="dress-chip${s.id === skin.id ? ' active' : ''}" data-skin-id="${s.id}" type="button">
        <span>${s.icon}</span><span>${s.name}</span>
      </button>
    `).join('');

    DOM.monkeyHatGrid.innerHTML = MONKEY_HATS.map(h => `
      <button class="dress-chip${h.id === hat.id ? ' active' : ''}" data-hat-id="${h.id}" type="button">
        <span>${h.icon}</span><span>${h.name}</span>
      </button>
    `).join('');

    renderer.renderDressPreview();
  }

  function openDressModal() {
    audio.playClick();
    refreshDressUI();
    DOM.dressOverlay.classList.remove('hidden');
  }

  /* ---------------------------------------------------------------------
     EVENT LISTENERS
     --------------------------------------------------------------------- */
  DOM.canvas.addEventListener('pointermove', (e) => {
    const p = clientToLogical(e.clientX, e.clientY);
    game.handleCanvasPointerMove(p.x, p.y, p.inside);
  });

  DOM.canvas.addEventListener('pointerleave', () => {
    game.handleCanvasPointerMove(480, 270, false);
  });

  DOM.canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) {
      // Right-click deselects held item cleanly
      if (state.selectedItem) {
        state.selectedItem = null;
        audio.playClick();
        renderInventory();
      }
      return;
    }
    const p = clientToLogical(e.clientX, e.clientY);
    if (p.inside) {
      game.handleCanvasClick(p.x, p.y);
    }
  });

  DOM.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Event delegation on Inventory Slots
  DOM.invSlots.addEventListener('click', (e) => {
    const slot = e.target.closest('.inv-slot.filled');
    if (!slot) return;
    const itemId = slot.dataset.itemId;
    if (itemId) game.selectInventoryItem(itemId);
  });

  DOM.btnDeselect.addEventListener('click', () => {
    state.selectedItem = null;
    audio.playClick();
    renderInventory();
  });

  // Topbar buttons
  DOM.btnMap.addEventListener('click', openMapModal);
  DOM.btnDress.addEventListener('click', openDressModal);
  DOM.btnHint.addEventListener('click', () => game.showSmartHint());
  DOM.btnRestart.addEventListener('click', () => {
    audio.playClick();
    game.loadLevel(state.levelIndex, false);
  });
  DOM.btnSound.addEventListener('click', () => {
    const on = audio.toggle();
    DOM.soundIcon.textContent = on ? '🔊' : '🔇';
    DOM.btnSound.classList.toggle('muted', !on);
  });

  DOM.btnCloseHint.addEventListener('click', () => {
    DOM.hintToast.classList.add('hidden');
    state.hintTarget = null;
  });

  // Start Overlay buttons
  DOM.btnStartPlay.addEventListener('click', () => {
    audio.unlock();
    audio.playPickup();
    DOM.startOverlay.classList.add('hidden');
    state.phase = 'playing';
  });
  DOM.btnStartDress.addEventListener('click', () => {
    audio.unlock();
    openDressModal();
  });
  DOM.btnStartMap.addEventListener('click', () => {
    audio.unlock();
    openMapModal();
  });

  // Close-up Puzzle buttons
  DOM.btnClosePuzzle.addEventListener('click', () => {
    audio.playClick();
    game.closePuzzleModal();
  });
  DOM.btnPuzzleBack.addEventListener('click', () => {
    audio.playClick();
    game.closePuzzleModal();
  });

  // Victory Modal buttons
  DOM.btnNextLevel.addEventListener('click', () => {
    audio.playClick();
    const nextIdx = (state.levelIndex + 1) % LEVELS.length;
    game.loadLevel(nextIdx, false);
  });
  DOM.btnReplayWin.addEventListener('click', () => {
    audio.playClick();
    game.loadLevel(state.levelIndex, false);
  });
  DOM.btnWinMap.addEventListener('click', () => {
    DOM.winOverlay.classList.add('hidden');
    openMapModal();
  });

  // Level Map Modal delegation
  DOM.btnCloseMap.addEventListener('click', () => {
    audio.playClick();
    DOM.mapOverlay.classList.add('hidden');
  });
  DOM.btnUnlockAll.addEventListener('click', () => {
    audio.playUnlock();
    state.progress.unlockAll = !state.progress.unlockAll;
    saveProgress();
    openMapModal();
  });
  DOM.mapChaptersWrap.addEventListener('click', (e) => {
    const card = e.target.closest('.lvl-card');
    if (!card || card.disabled) return;
    const id = Number(card.dataset.levelId);
    if (id >= 1 && id <= LEVELS.length) {
      audio.playPickup();
      DOM.mapOverlay.classList.add('hidden');
      game.loadLevel(id - 1, false);
    }
  });

  // Dress Modal delegation
  DOM.monkeySkinGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.dress-chip');
    if (!btn) return;
    audio.playClick();
    state.progress.skin = btn.dataset.skinId;
    saveProgress();
    refreshDressUI();
  });
  DOM.monkeyHatGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.dress-chip');
    if (!btn) return;
    audio.playClick();
    state.progress.hat = btn.dataset.hatId;
    saveProgress();
    refreshDressUI();
  });
  function closeDressModal() {
    audio.playClick();
    DOM.dressOverlay.classList.add('hidden');
    if (state.phase === 'start' && DOM.startOverlay.classList.contains('hidden')) {
      state.phase = 'playing';
    }
  }
  DOM.btnCloseDress.addEventListener('click', closeDressModal);
  DOM.btnDressDone.addEventListener('click', () => {
    DOM.startOverlay.classList.add('hidden');
    state.phase = 'playing';
    closeDressModal();
  });

  // Keyboard shortcuts using e.code (Unikey/Telex safe!)
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (!DOM.puzzleOverlay.classList.contains('hidden')) {
        game.closePuzzleModal();
      } else if (!DOM.mapOverlay.classList.contains('hidden')) {
        DOM.mapOverlay.classList.add('hidden');
      } else if (!DOM.dressOverlay.classList.contains('hidden')) {
        DOM.dressOverlay.classList.add('hidden');
      } else if (state.selectedItem) {
        state.selectedItem = null;
        renderInventory();
      }
      return;
    }

    if (isModalOpen()) return;

    if (e.code === 'KeyH') {
      game.showSmartHint();
    } else if (e.code === 'KeyR') {
      audio.playClick();
      game.loadLevel(state.levelIndex, false);
    } else if (e.code === 'KeyM') {
      const on = audio.toggle();
      DOM.soundIcon.textContent = on ? '🔊' : '🔇';
      DOM.btnSound.classList.toggle('muted', !on);
    } else if (e.code === 'KeyL') {
      openMapModal();
    } else if (e.code === 'KeyC') {
      openDressModal();
    } else if (e.code.startsWith('Digit')) {
      const num = parseInt(e.code.slice(5), 10);
      if (num >= 1 && num <= state.inventory.length) {
        game.selectInventoryItem(state.inventory[num - 1]);
      }
    }
  });

  // Responsive resize
  window.addEventListener('resize', () => renderer.resize());

  /* ---------------------------------------------------------------------
     INITIALIZATION & SAFE 60FPS GAME LOOP
     --------------------------------------------------------------------- */
  const startIndex = Math.max(0, Math.min(LEVELS.length - 1, (state.progress.lastLevel || 1) - 1));
  game.loadLevel(startIndex, true);
  renderer.resize();

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    try {
      const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;
      game.update(dt);
      renderer.render();
      if (!DOM.dressOverlay.classList.contains('hidden')) {
        renderer.renderDressPreview();
      }
    } catch (err) {
      console.error('[ChuKhiBuon loop error]', err);
    }
  }
  requestAnimationFrame(loop);
})();
