'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — EVENT HANDLERS, LOBBY UI, HIDPI CANVAS & 60FPS LOOP
   ========================================================================= */

let canvasScaleX = 1;
let canvasScaleY = 1;
let visibleLeftX = 0;

/* -------------------------------------------------------------------------
   RESPONSIVE HIDPI CANVAS SIZING (Clamped DPR <= 2 per performance guide)
   ------------------------------------------------------------------------- */
function resizeCanvas() {
  const rect = DOM.stageWrap.getBoundingClientRect();
  const cssW = Math.max(240, Math.floor(rect.width));
  const cssH = Math.max(180, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  DOM.canvas.width = Math.round(cssW * dpr);
  DOM.canvas.height = Math.round(cssH * dpr);

  // On narrow mobile portrait viewports, trim only the far outer speaker margins (effective width 760px)
  // so all 3 dancers, Beat Bar + LV/BPM pills, and arrows render ~26% larger with zero clipping!
  const aspect = DOM.canvas.width / Math.max(1, DOM.canvas.height);
  const targetW = aspect < 1.05 ? 760 : VIEW_W;
  const scale = Math.min(DOM.canvas.width / targetW, DOM.canvas.height / VIEW_H);
  canvasScaleX = scale;
  canvasScaleY = scale;
  visibleLeftX = Math.max(0, Math.round((VIEW_W - DOM.canvas.width / scale) * 0.5));
}

function renderFittedFrame() {
  const cw = DOM.canvas.width;
  const ch = DOM.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Seamless dark club gradient fill behind fitted stage so portrait padding feels cohesive
  const bg = ctx.createLinearGradient(0, 0, 0, ch);
  bg.addColorStop(0, '#10082c');
  bg.addColorStop(0.55, '#12183b');
  bg.addColorStop(1, '#060a18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  const drawW = VIEW_W * canvasScaleX;
  const drawH = VIEW_H * canvasScaleY;
  const offX = Math.floor((cw - drawW) * 0.5);
  const offY = Math.floor((ch - drawH) * 0.5);

  ctx.translate(offX, offY);
  ctx.scale(canvasScaleX, canvasScaleY);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();

  renderGame();
  ctx.restore();
}

/* -------------------------------------------------------------------------
   LOBBY UI RENDERING (6 Songs, 4 Characters, Mode, Battle, Calibration)
   ------------------------------------------------------------------------- */
function renderLobbyUI() {
  const activeSong = getSongById(saveData.selectedSongId);
  const activeChar = getCharById(saveData.selectedCharId);

  DOM.lobbyBpmHint.textContent = activeSong.bpm + ' BPM • ' + activeSong.diffLabel;
  DOM.charNameHint.textContent = activeChar.name + ' (' + activeChar.role + ')';
  DOM.calibVal.textContent = (saveData.calibrationMs > 0 ? '+' : '') + saveData.calibrationMs + 'ms';

  // Render 6 Songs
  DOM.songList.innerHTML = SONGS.map(function (s) {
    const sel = s.id === saveData.selectedSongId;
    const best = saveData.best[s.id];
    const grade = best ? best.grade : '—';
    const gClass = best ? ('g-' + best.grade.toLowerCase()) : '';
    const bestTxt = best ? ('Kỷ lục: ' + best.score.toLocaleString('vi-VN')) : s.stageName;
    return (
      '<button type="button" class="song-item' + (sel ? ' selected' : '') + '" data-song="' + s.id + '" role="option" aria-selected="' + sel + '">' +
        '<div class="song-left">' +
          '<div class="song-icon" style="background:' + s.iconBg + '">' + s.icon + '</div>' +
          '<div class="song-info">' +
            '<div class="song-name">' + s.title + '</div>' +
            '<div class="song-meta"><span>' + s.stars + '</span> • <span>' + bestTxt + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="song-right">' +
          '<span class="bpm-chip ' + s.bpmClass + '">' + s.bpm + ' BPM</span>' +
          '<span class="grade-chip ' + gClass + '">' + grade + '</span>' +
        '</div>' +
      '</button>'
    );
  }).join('');

  // Render 4 Characters
  DOM.charGrid.innerHTML = CHARACTERS.map(function (ch) {
    const sel = ch.id === saveData.selectedCharId;
    return (
      '<button type="button" class="char-btn' + (sel ? ' selected' : '') + '" data-char="' + ch.id + '">' +
        ch.avatarSVG +
        '<span class="char-lbl">' + ch.shortName + '</span>' +
      '</button>'
    );
  }).join('');

  // Mode buttons
  const modeBtns = DOM.modeRow.querySelectorAll('.opt-btn');
  for (let i = 0; i < modeBtns.length; i++) {
    modeBtns[i].classList.toggle('active', modeBtns[i].dataset.mode === saveData.mode);
  }

  // Battle / Solo buttons
  const battleBtns = DOM.battleRow.querySelectorAll('.sub-opt-btn');
  for (let i = 0; i < battleBtns.length; i++) {
    battleBtns[i].classList.toggle('active', battleBtns[i].dataset.battle === saveData.battleMode);
  }

  // Touch pad visibility sync
  DOM.touchPad.classList.toggle('visible', !!saveData.touchForced);
  DOM.touchArrows.classList.toggle('mode-4k', saveData.mode !== '8k');

  // Lobby Tabs (Offline vs Online 3P)
  const isOnlineTab = game.lobbyTab === 'online';
  DOM.offlineTabView.classList.toggle('hidden', isOnlineTab);
  DOM.onlineTabView.classList.toggle('hidden', !isOnlineTab);
  const tabBtns = DOM.lobbyTabs.querySelectorAll('.ltab-btn');
  for (let i = 0; i < tabBtns.length; i++) {
    const active = tabBtns[i].dataset.tab === game.lobbyTab;
    tabBtns[i].classList.toggle('active', active);
    tabBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
  }

  // Online Tab Profile & 5 Quick Rooms
  if (DOM.playerNameInput && document.activeElement !== DOM.playerNameInput) {
    DOM.playerNameInput.value = saveData.playerName || '';
  }
  if (DOM.p2pStatusPill) {
    const ready = typeof window.Peer === 'function';
    DOM.p2pStatusPill.textContent = ready ? '🟢 WebRTC P2P sẵn sàng' : '🔴 Offline / Chưa tải PeerJS';
    DOM.p2pStatusPill.classList.toggle('offline', !ready);
  }
  if (DOM.onlineCharStrip) {
    DOM.onlineCharStrip.innerHTML = CHARACTERS.map(function (ch) {
      return (
        '<button type="button" class="mini-char-btn' + (ch.id === saveData.selectedCharId ? ' selected' : '') + '" data-char="' + ch.id + '" title="' + ch.name + '">' +
          ch.avatarSVG +
        '</button>'
      );
    }).join('');
  }
  if (DOM.onlineRoomsGrid && typeof PRESET_ONLINE_ROOMS !== 'undefined') {
    DOM.onlineRoomsGrid.innerHTML = PRESET_ONLINE_ROOMS.map(function (rm) {
      return (
        '<button type="button" class="room-pick-card" data-room="' + rm.key + '">' +
          '<span class="rpc-icon">' + rm.icon + '</span>' +
          '<span class="rpc-title">' + rm.name + '</span>' +
          '<span class="rpc-sub">' + rm.desc + '</span>' +
          '<span class="rpc-cap">Tối đa 3P</span>' +
        '</button>'
      );
    }).join('');
  }

  // Update background stage preview & HUD pills immediately!
  game.song = activeSong;
  game.charId = activeChar.id;
  game.mode = saveData.mode;
  game.chanceOn = saveData.mode === 'chance';
  game.battleMode = saveData.battleMode;
  buildDancersForStage();
  updateHUD(true);
}

function updateSoundButtonUI() {
  const m = SoundFX.isMuted();
  DOM.btnSound.textContent = m ? '🔇' : '🔊';
  DOM.btnSound.classList.toggle('muted', m);
}

function toggleSound() {
  SoundFX.unlock();
  const next = !SoundFX.isMuted();
  SoundFX.setMuted(next);
  saveData.muted = next;
  persistSaveData();
  updateSoundButtonUI();
  if (!next) SoundFX.playUiClick();
}

/* -------------------------------------------------------------------------
   EVENT DELEGATION FOR LOBBY, BUTTONS, KEYBOARD & ZERO-LATENCY TOUCH PAD
   ------------------------------------------------------------------------- */
function bindEvents() {
  // Song selection via event delegation
  DOM.songList.addEventListener('click', function (e) {
    const btn = e.target.closest('.song-item');
    if (!btn) return;
    SoundFX.unlock();
    saveData.selectedSongId = btn.dataset.song;
    persistSaveData();
    renderLobbyUI();
    SoundFX.playPreview(getSongById(saveData.selectedSongId));
  });

  // Character selection via event delegation
  DOM.charGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('.char-btn');
    if (!btn) return;
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.selectedCharId = btn.dataset.char;
    persistSaveData();
    renderLobbyUI();
  });

  // Mode selection (4K / 8K / Chance)
  DOM.modeRow.addEventListener('click', function (e) {
    const btn = e.target.closest('.opt-btn');
    if (!btn) return;
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.mode = btn.dataset.mode;
    persistSaveData();
    renderLobbyUI();
  });

  // Battle / Solo toggle
  DOM.battleRow.addEventListener('click', function (e) {
    const btn = e.target.closest('.sub-opt-btn');
    if (!btn) return;
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.battleMode = btn.dataset.battle;
    persistSaveData();
    renderLobbyUI();
  });

  // Timing calibration +/- 10ms
  DOM.btnCalibMinus.addEventListener('click', function () {
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.calibrationMs = Math.max(-100, (saveData.calibrationMs || 0) - 10);
    game.calibrationMs = saveData.calibrationMs;
    persistSaveData();
    DOM.calibVal.textContent = (saveData.calibrationMs > 0 ? '+' : '') + saveData.calibrationMs + 'ms';
  });

  DOM.btnCalibPlus.addEventListener('click', function () {
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.calibrationMs = Math.min(100, (saveData.calibrationMs || 0) + 10);
    game.calibrationMs = saveData.calibrationMs;
    persistSaveData();
    DOM.calibVal.textContent = (saveData.calibrationMs > 0 ? '+' : '') + saveData.calibrationMs + 'ms';
  });

  // Toggle Touch Pad on Desktop
  DOM.btnToggleTouchLobby.addEventListener('click', function () {
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.touchForced = !saveData.touchForced;
    persistSaveData();
    DOM.touchPad.classList.toggle('visible', !!saveData.touchForced);
    requestAnimationFrame(resizeCanvas);
  });

  // Lobby Tab Switcher (Offline vs Online 3P)
  DOM.lobbyTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.ltab-btn');
    if (!btn) return;
    SoundFX.unlock();
    SoundFX.playUiClick();
    game.lobbyTab = btn.dataset.tab === 'online' ? 'online' : 'offline';
    renderLobbyUI();
  });

  // Online Tab: Player Name, Mini Character Picker, Preset Rooms & Custom Room
  DOM.playerNameInput.addEventListener('change', function () {
    saveData.playerName = String(DOM.playerNameInput.value || '').trim().slice(0, 14) || 'Vũ Công';
    DOM.playerNameInput.value = saveData.playerName;
    persistSaveData();
  });

  DOM.onlineCharStrip.addEventListener('click', function (e) {
    const btn = e.target.closest('.mini-char-btn');
    if (!btn) return;
    SoundFX.unlock();
    SoundFX.playUiClick();
    saveData.selectedCharId = btn.dataset.char;
    persistSaveData();
    renderLobbyUI();
  });

  DOM.onlineRoomsGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('.room-pick-card');
    if (!btn) return;
    Online.joinRoom(btn.dataset.room);
  });

  DOM.btnJoinCustomRoom.addEventListener('click', function () {
    const raw = (DOM.customRoomInput.value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!raw) {
      showStageToast('🔐 Hãy nhập mã phòng (VD: NHAY99) hoặc bấm Mã Ngẫu Nhiên!', 2600);
      DOM.customRoomInput.focus();
      return;
    }
    Online.joinRoom(raw);
  });

  DOM.btnRandomRoomCode.addEventListener('click', function () {
    SoundFX.unlock();
    SoundFX.playUiClick();
    const code = 'AU' + (100 + Math.floor(Math.random() * 899));
    DOM.customRoomInput.value = code;
    Online.joinRoom(code);
  });

  DOM.customRoomInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      DOM.btnJoinCustomRoom.click();
    }
  });

  // Waiting Room Controls
  DOM.btnRoomCopy.addEventListener('click', function () {
    DOM.btnRoomCopy.blur();
    Online.copyInviteLink();
  });
  DOM.btnTopCopy.addEventListener('click', function () {
    DOM.btnTopCopy.blur();
    Online.copyInviteLink();
  });
  DOM.btnRoomLeave.addEventListener('click', function () {
    DOM.btnRoomLeave.blur();
    SoundFX.playUiClick();
    Online.leaveRoom();
  });
  DOM.btnRoomSongPrev.addEventListener('click', function () { Online.hostCycleSong(-1); });
  DOM.btnRoomSongNext.addEventListener('click', function () { Online.hostCycleSong(1); });

  DOM.roomModeRow.addEventListener('click', function (e) {
    const btn = e.target.closest('.opt-btn');
    if (!btn || btn.disabled) return;
    Online.hostSetMode(btn.dataset.mode);
  });

  DOM.roomCharGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('.char-btn');
    if (!btn) return;
    Online.selectMyChar(btn.dataset.char);
  });

  DOM.roomQuickEmotes.addEventListener('click', function (e) {
    const btn = e.target.closest('.rq-btn');
    if (!btn) return;
    SoundFX.playUiClick();
    Online.sendChat(btn.dataset.msg);
  });

  DOM.roomChatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const txt = DOM.roomChatInput.value;
    if (!txt.trim()) return;
    Online.sendChat(txt);
    DOM.roomChatInput.value = '';
  });

  DOM.btnRoomStart.addEventListener('click', function () {
    DOM.btnRoomStart.blur();
    Online.hostLaunchMatch();
  });
  DOM.btnRoomReady.addEventListener('click', function () {
    DOM.btnRoomReady.blur();
    Online.toggleGuestReady();
  });

  DOM.btnBackToRoom.addEventListener('click', function () {
    DOM.btnBackToRoom.blur();
    SoundFX.playUiClick();
    Online.returnToWaitingRoom(true);
  });

  DOM.btnAlertBack.addEventListener('click', function () {
    SoundFX.playUiClick();
    openLobby('online');
  });

  // Topbar & Overlay CTA buttons (blur after click so Enter/Space gameplay keys never re-trigger them!)
  DOM.btnStartDance.addEventListener('click', function () {
    DOM.btnStartDance.blur();
    startMatch();
  });
  DOM.btnLobby.addEventListener('click', function () {
    DOM.btnLobby.blur();
    SoundFX.playUiClick();
    if (game.isOnline && game.phase === 'playing') {
      Online.leaveRoom();
    } else if (game.isOnline) {
      Online.leaveRoom();
    } else {
      openLobby();
    }
  });
  DOM.btnRestart.addEventListener('click', function () {
    DOM.btnRestart.blur();
    SoundFX.playUiClick();
    if (game.isOnline) {
      showStageToast('🌐 Đang đấu Online! Kết thúc bài có thể Về Phòng Chờ đấu tiếp.', 2500);
      return;
    }
    startMatch();
  });
  DOM.btnPause.addEventListener('click', function () {
    DOM.btnPause.blur();
    SoundFX.playUiClick();
    if (game.phase === 'playing') pauseMatch();
    else if (game.phase === 'paused') resumeMatch();
  });
  DOM.btnSound.addEventListener('click', function () {
    DOM.btnSound.blur();
    toggleSound();
  });

  DOM.btnChanceToggle.addEventListener('click', function () {
    DOM.btnChanceToggle.blur();
    SoundFX.unlock();
    if (game.isOnline) {
      showStageToast('🌐 Trong trận Online, chế độ Phím Đỏ được đồng bộ theo Chủ Phòng!', 2400);
      return;
    }
    if (game.phase === 'playing' || game.phase === 'paused') {
      toggleChanceLive();
    } else {
      saveData.mode = saveData.mode === 'chance' ? '4k' : 'chance';
      game.chanceOn = saveData.mode === 'chance';
      persistSaveData();
      renderLobbyUI();
    }
  });

  DOM.btnResume.addEventListener('click', function () {
    SoundFX.playUiClick();
    resumeMatch();
  });
  DOM.btnPauseRestart.addEventListener('click', function () {
    SoundFX.playUiClick();
    startMatch();
  });
  DOM.btnPauseLobby.addEventListener('click', function () {
    SoundFX.playUiClick();
    openLobby();
  });

  DOM.btnReplay.addEventListener('click', function () {
    SoundFX.playUiClick();
    startMatch();
  });
  DOM.btnNextSong.addEventListener('click', function () {
    SoundFX.playUiClick();
    let idx = 0;
    for (let i = 0; i < SONGS.length; i++) {
      if (SONGS[i].id === saveData.selectedSongId) {
        idx = (i + 1) % SONGS.length;
        break;
      }
    }
    saveData.selectedSongId = SONGS[idx].id;
    persistSaveData();
    startMatch();
  });
  DOM.btnResultLobby.addEventListener('click', function () {
    SoundFX.playUiClick();
    openLobby();
  });

  // Zero-Latency Touch Pad (pointerdown for instant mobile & tablet rhythm response!)
  DOM.touchArrows.addEventListener('pointerdown', function (e) {
    const btn = e.target.closest('.t-key');
    if (!btn || !btn.dataset.dir) return;
    e.preventDefault();
    SoundFX.unlock();
    btn.classList.add('pressed');
    handleDirectionInput(btn.dataset.dir);
    setTimeout(function () { btn.classList.remove('pressed'); }, 110);
  });

  DOM.touchSpace.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    SoundFX.unlock();
    DOM.touchSpace.classList.add('pressed');
    handleSpaceInput();
    setTimeout(function () { DOM.touchSpace.classList.remove('pressed'); }, 110);
  });

  // Keyboard Controls (Strictly e.code so Vietnamese IME / Unikey never breaks input!)
  window.addEventListener('keydown', function (e) {
    // Never hijack typing inside text inputs (player name, room code, room chat)
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

    const code = e.code;

    // Prevent page scrolling or accidental focused-button clicks with rhythm keys
    if (
      code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' ||
      code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Tab' ||
      (code === 'Enter' && (game.phase === 'playing' || (game.phase === 'lobby' && game.lobbyTab === 'offline')))
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;

    // Global utility shortcuts
    if (code === 'KeyM') {
      toggleSound();
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (game.phase === 'playing') pauseMatch();
      else if (game.phase === 'paused') resumeMatch();
      return;
    }
    if (code === 'KeyR' && !game.isOnline && (game.phase === 'playing' || game.phase === 'paused' || game.phase === 'result')) {
      startMatch();
      return;
    }
    if ((code === 'Tab' || code === 'Delete') && game.phase === 'playing' && !game.isOnline) {
      toggleChanceLive();
      return;
    }

    // Start offline match with Enter from lobby
    if (game.phase === 'lobby' && game.lobbyTab === 'offline' && code === 'Enter') {
      startMatch();
      return;
    }

    if (game.phase !== 'playing') return;

    // Space / Enter / Control triggers the Audition Beat Hit!
    if (code === 'Space' || code === 'ControlLeft' || code === 'ControlRight' || code === 'Numpad0' || code === 'Enter') {
      handleSpaceInput();
      return;
    }

    // Arrow / WASD / 8K Numpad directional inputs
    const dir = CODE_TO_DIR[code];
    if (dir) {
      // Ignore diagonal keys if playing in 4K/Chance mode (prevent accidental Q/E/Z/C misfires)
      if (game.mode !== '8k' && dir.length === 2) return;
      handleDirectionInput(dir);
    }
  }, { passive: false });

  // Pause automatically if player switches browser tab mid-song (offline only — never freeze online match!)
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && game.phase === 'playing' && !game.isOnline) {
      pauseMatch();
    }
  });

  window.addEventListener('pagehide', function () {
    if (typeof Online !== 'undefined') Online.cleanup();
  });

  window.addEventListener('resize', resizeCanvas);
}

/* -------------------------------------------------------------------------
   SAFE 60FPS ANIMATION LOOP (Anti-Freeze + Clamped dt <= 0.05s)
   ------------------------------------------------------------------------- */
let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  try {
    updateGame(dt);
    renderFittedFrame();
  } catch (err) {
    console.error('[Sàn Nhảy Xóm Trọ] Frame error:', err);
  }
}

/* -------------------------------------------------------------------------
   BOOTSTRAP
   ------------------------------------------------------------------------- */
(function init() {
  SoundFX.setMuted(!!saveData.muted);
  updateSoundButtonUI();
  document.body.classList.add('overlay-open');
  initCrowd();
  bindEvents();
  renderLobbyUI();
  resizeCanvas();
  requestAnimationFrame(loop);

  // Auto-join invited Online room from URL ?room=CODE!
  try {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam && typeof Online !== 'undefined') {
      game.lobbyTab = 'online';
      renderLobbyUI();
      setTimeout(function () { Online.joinRoom(roomParam); }, 180);
    }
  } catch (e) {}
})();
