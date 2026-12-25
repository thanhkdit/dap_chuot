'use strict';

/* =========================================================================
   MAIN ENTRYPOINT, INPUT BINDING & ANTI-FREEZE 60FPS LOOP — THÁNH ĂN XIN
   ========================================================================= */
(function () {
  let lastTime = 0;

  function resizeCanvas() {
    const rect = DOM.stageWrap.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width));
    const cssH = Math.max(200, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    DOM.canvas.width = Math.floor(cssW * dpr);
    DOM.canvas.height = Math.floor(cssH * dpr);

    state.viewW = cssW;
    state.viewH = cssH;

    // Fit 1000x560 virtual stage cleanly with seamless sky/road bleed!
    const scaleX = cssW / CFG.STAGE_W;
    const scaleY = cssH / CFG.STAGE_H;
    state.scale = Math.min(scaleX, scaleY);
    state.offX = (cssW - CFG.STAGE_W * state.scale) * 0.5;
    state.offY = (cssH - CFG.STAGE_H * state.scale) * 0.5;
  }

  function clientToVirtual(clientX, clientY) {
    const rect = DOM.canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    return {
      x: (cx - state.offX) / state.scale,
      y: (cy - state.offY) / state.scale
    };
  }

  /* -----------------------------------------------------------------------
     MODAL & OVERLAY CONTROLS
     ----------------------------------------------------------------------- */
  function hideAllModals() {
    DOM.startOverlay.classList.add('hidden');
    DOM.pauseOverlay.classList.add('hidden');
    DOM.qrOverlay.classList.add('hidden');
    DOM.gagsOverlay.classList.add('hidden');
  }

  function startGame() {
    SFX.unlock();
    SFX.click();
    hideAllModals();
    state.mode = 'playing';
    updatePauseBtn();
  }

  function togglePause() {
    if (state.mode === 'menu') return;
    SFX.unlock();
    SFX.click();
    if (state.mode === 'playing') {
      state.mode = 'paused';
      hideAllModals();
      DOM.pauseOverlay.classList.remove('hidden');
    } else {
      state.mode = 'playing';
      hideAllModals();
    }
    updatePauseBtn();
  }

  function updatePauseBtn() {
    const paused = state.mode === 'paused';
    DOM.pauseIcon.textContent = paused ? '▶️' : '⏸️';
    DOM.pauseText.textContent = paused ? 'Tiếp Tục' : 'Tạm Dừng';
  }

  function openQRModal() {
    SFX.unlock();
    SFX.click();
    if (state.mode === 'playing') state.mode = 'paused';
    hideAllModals();
    DOM.qrOverlay.classList.remove('hidden');
    updatePauseBtn();
  }
  // Expose for Canvas QR Standee tap
  window.openQRModal = openQRModal;

  function closeQRModal() {
    SFX.click();
    DOM.qrOverlay.classList.add('hidden');
    if (DOM.startOverlay.classList.contains('hidden')) {
      state.mode = 'playing';
      updatePauseBtn();
    }
  }

  function openGagsModal() {
    SFX.unlock();
    SFX.click();
    if (state.mode === 'playing') state.mode = 'paused';
    renderGagsModal();
    hideAllModals();
    DOM.gagsOverlay.classList.remove('hidden');
    updatePauseBtn();
  }

  function closeGagsModal() {
    SFX.click();
    DOM.gagsOverlay.classList.add('hidden');
    state.mode = 'playing';
    updatePauseBtn();
  }

  function toggleMute() {
    const next = !SFX.isMuted();
    SFX.setMuted(next);
    DOM.soundIcon.textContent = next ? '🔇' : '🔊';
    DOM.btnSound.classList.toggle('muted', next);
    if (!next) {
      SFX.unlock();
      SFX.click();
    }
  }

  /* -----------------------------------------------------------------------
     EVENT LISTENERS
     ----------------------------------------------------------------------- */
  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);

    // Canvas Pointer Events (instant response on desktop & touch)
    DOM.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      DOM.canvas.setPointerCapture && DOM.canvas.setPointerCapture(e.pointerId);
      const pt = clientToVirtual(e.clientX, e.clientY);
      Game.onPointerDown(pt.x, pt.y);
    });

    DOM.canvas.addEventListener('pointermove', (e) => {
      const pt = clientToVirtual(e.clientX, e.clientY);
      Game.onPointerMove(pt.x, pt.y);
      if (state.dragging) {
        DOM.canvas.style.cursor = 'grabbing';
      } else if (state.tool === 'hand' && (state.hoverTarget === 'bucket' || state.hoverTarget === 'cloud' || state.hoverTarget === 'poop' || state.hoverTarget === 'qrsign')) {
        DOM.canvas.style.cursor = 'grab';
      } else {
        DOM.canvas.style.cursor = 'pointer';
      }
    });

    const handleUp = (e) => {
      const pt = clientToVirtual(e.clientX, e.clientY);
      Game.onPointerUp(pt.x, pt.y);
      DOM.canvas.style.cursor = 'pointer';
    };
    DOM.canvas.addEventListener('pointerup', handleUp);
    DOM.canvas.addEventListener('pointercancel', handleUp);

    // Tool dock delegation
    DOM.toolSlots.addEventListener('click', (e) => {
      const btn = e.target.closest('.tool-btn');
      if (!btn || !btn.dataset.tool) return;
      SFX.unlock();
      SFX.click();
      selectTool(btn.dataset.tool);
      if (btn.dataset.tool === 'qrwave' && state.mode === 'playing') {
        Game.waveQRSign();
      }
    });

    // Topbar & modal buttons
    DOM.btnStartPlay.addEventListener('click', startGame);
    DOM.btnStartQR.addEventListener('click', openQRModal);

    DOM.btnQRModal.addEventListener('click', openQRModal);
    DOM.btnCloseQR.addEventListener('click', closeQRModal);
    DOM.btnQRBack.addEventListener('click', closeQRModal);
    DOM.btnFakeDonate.addEventListener('click', () => {
      SFX.unlock();
      DOM.qrOverlay.classList.add('hidden');
      state.mode = 'playing';
      updatePauseBtn();
      Game.triggerQRDonation(500000, 'Hảo Tâm Quét VietQR');
    });

    DOM.btnGags.addEventListener('click', openGagsModal);
    DOM.btnCloseGags.addEventListener('click', closeGagsModal);
    DOM.btnGagsDone.addEventListener('click', closeGagsModal);

    DOM.btnPause.addEventListener('click', togglePause);
    DOM.btnResume.addEventListener('click', togglePause);
    DOM.btnPauseQR.addEventListener('click', openQRModal);
    DOM.btnPauseReset.addEventListener('click', () => {
      SFX.click();
      hideAllModals();
      state.mode = 'playing';
      updatePauseBtn();
      Game.resetScene(false);
    });

    DOM.btnReset.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hideAllModals();
      state.mode = 'playing';
      updatePauseBtn();
      Game.resetScene(false);
    });

    DOM.btnSound.addEventListener('click', toggleMute);

    // Keyboard shortcuts using e.code (Vietnamese IME safe!)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') { toggleMute(); return; }
      if (e.code === 'KeyQ') {
        if (!DOM.qrOverlay.classList.contains('hidden')) closeQRModal();
        else openQRModal();
        return;
      }
      if (e.code === 'KeyJ') {
        if (!DOM.gagsOverlay.classList.contains('hidden')) closeGagsModal();
        else openGagsModal();
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!DOM.qrOverlay.classList.contains('hidden')) { closeQRModal(); return; }
        if (!DOM.gagsOverlay.classList.contains('hidden')) { closeGagsModal(); return; }
        if (state.mode !== 'menu') togglePause();
        return;
      }
      if (e.code === 'KeyR' && state.mode === 'playing') {
        Game.resetScene(false);
        return;
      }

      const toolKeys = {
        Digit1: 'hand',
        Digit2: 'punch',
        Digit3: 'kick',
        Digit4: 'slipper',
        Digit5: 'money',
        Digit6: 'noodle',
        Digit7: 'qrwave'
      };
      if (toolKeys[e.code]) {
        SFX.unlock();
        SFX.click();
        selectTool(toolKeys[e.code]);
        if (e.code === 'Digit7' && state.mode === 'playing') Game.waveQRSign();
      }
    });
  }

  /* -----------------------------------------------------------------------
     ANTI-FREEZE 60FPS GAME LOOP
     ----------------------------------------------------------------------- */
  function loop(now) {
    requestAnimationFrame(loop);
    try {
      if (!lastTime) lastTime = now;
      const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;

      if (state.mode === 'playing') {
        Game.update(dt);
      } else {
        // Gentle idle sky/animation preview even on Start Menu!
        state.time += dt * 0.6;
      }
      Renderer.render();
    } catch (err) {
      console.error('[AnXin loop error]', err);
    }
  }

  /* -----------------------------------------------------------------------
     BOOTSTRAP
     ----------------------------------------------------------------------- */
  function init() {
    loadProgress();
    Renderer.init(DOM.canvas);
    resizeCanvas();
    selectTool('hand');
    Game.resetScene(false);
    bindEvents();
    requestAnimationFrame(loop);
  }

  init();
})();
