'use strict';

/* =========================================================================
   PICO XÓM TRỌ — UI EVENTS, INPUTS (e.code), TOUCH PAD & SAFE 60FPS LOOP
   ========================================================================= */
function updateSoundUI() {
  if (!dom.soundIcon || !dom.btnSound) return;
  dom.soundIcon.textContent = audio.muted ? '🔇' : '🔊';
  dom.btnSound.classList.toggle('muted', audio.muted);
}

function renderLobbyUI() {
  dom.playerNameInput.value = state.myName;

  // Skin picker pills
  let skHtml = '';
  for (let i = 0; i < PLAYER_SKINS.length; i++) {
    const sk = PLAYER_SKINS[i];
    const active = i === state.mySkinIdx ? ' active' : '';
    skHtml += `<button class="skin-dot${active}" data-skin="${i}" type="button" title="${sk.name}" style="background:${sk.shirt}; border-color:${sk.badgeBorder};"><span>${i + 1}</span></button>`;
  }
  dom.skinPicker.innerHTML = skHtml;

  // 6 Default Online Rooms
  let roomsHtml = '';
  for (let i = 0; i < DEFAULT_ROOMS.length; i++) {
    const r = DEFAULT_ROOMS[i];
    roomsHtml += `
      <button class="room-card" data-room="${r.id}" type="button">
        <div class="room-card-top">
          <span class="room-card-icon">${r.icon}</span>
          <span class="room-card-title">${r.name}</span>
        </div>
        <div class="room-card-sub">${r.desc} • 2–3 Người</div>
      </button>
    `;
  }
  dom.roomsGrid.innerHTML = roomsHtml;

  // 6 Level Selector cards
  let stgHtml = '';
  for (let i = 0; i < LEVELS_META.length; i++) {
    const lv = LEVELS_META[i];
    const rec = state.records[String(i)];
    const stars = rec ? ('★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars)) : '☆☆☆';
    const active = i === state.selectedStartLevel ? ' active' : '';
    stgHtml += `
      <button class="stage-chip${active}" data-level="${i}" type="button">
        <div class="stage-chip-top"><span>${lv.icon} Màn ${lv.id}</span><span class="chip-stars">${stars}</span></div>
        <div class="stage-chip-name">${lv.name}</div>
      </button>
    `;
  }
  dom.lobbyStageGrid.innerHTML = stgHtml;

  // Populate room level select dropdown
  if (dom.roomLevelSelect.options.length === 0) {
    for (let i = 0; i < LEVELS_META.length; i++) {
      const lv = LEVELS_META[i];
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `Màn ${lv.id}: ${lv.name}`;
      dom.roomLevelSelect.appendChild(opt);
    }
  }
  dom.roomLevelSelect.value = String(state.selectedStartLevel);

  // P2P status badge
  if (typeof window.Peer === 'function') {
    dom.p2pBadge.textContent = '🟢 WebRTC P2P sẵn sàng (2–3 Người)';
  } else {
    dom.p2pBadge.textContent = '🟡 Đang Offline (Chơi Chung Máy / Tự Điều Khiển)';
  }
}

function enterPlayView(pillLabel) {
  state.view = 'play';
  dom.lobbyView.classList.add('hidden');
  dom.playView.classList.remove('hidden');
  dom.roomPill.textContent = pillLabel || 'PICO CO-OP';
  dom.btnLobby.style.display = 'inline-flex';
  dom.btnRestart.style.display = 'inline-flex';
  dom.btnCopyInvite.style.display = state.mode === 'online' ? 'inline-flex' : 'none';

  // Show Solo extra buttons on mobile touch pad only in Solo mode
  dom.touchSwitch.style.display = state.mode === 'solo' ? 'inline-flex' : 'none';
  dom.touchLock.style.display = state.mode === 'solo' ? 'inline-flex' : 'none';

  // Footer control instructions tailored to mode
  if (state.mode === 'local2p') {
    dom.footerControls.innerHTML = '<span><b>P1:</b> W A S D</span> • <span><b>P2:</b> ↑ ← ↓ →</span> • <span><b>R:</b> Chơi lại</span>';
  } else if (state.mode === 'solo') {
    dom.footerControls.innerHTML = '<span><b>WASD/↑←↓→:</b> Đi & Nhảy</span> • <span><b>Tab:</b> Đổi người</span> • <span><b>F:</b> Khóa đẩy</span> • <span><b>R:</b> Lại</span>';
  } else {
    dom.footerControls.innerHTML = '<span><b>WASD/↑←↓→/Space:</b> Đi & Nhảy</span> • <span><b>1–5:</b> Gọi đồng đội</span> • <span><b>R:</b> Lại màn</span>';
  }

  requestAnimationFrame(() => {
    resizeCanvas();
  });
}

function returnToLobby() {
  cleanupP2P();
  audio.playUI();
  state.view = 'lobby';
  state.phase = 'lobby';
  hideAllOverlays();
  dom.playView.classList.add('hidden');
  dom.lobbyView.classList.remove('hidden');
  dom.roomPill.textContent = 'SẢNH 6 MÀN • 2–3 NGƯỜI';
  dom.btnLobby.style.display = 'none';
  dom.btnCopyInvite.style.display = 'none';
  dom.btnRestart.style.display = 'none';
  renderLobbyUI();
}

function showAlertOverlay(banner, title, subHtml) {
  hideAllOverlays();
  dom.alertBanner.textContent = banner;
  dom.alertTitle.textContent = title;
  dom.alertSub.innerHTML = subHtml;
  dom.overlayAlert.classList.remove('hidden');
}

function showClearOverlay(stars, isAllClear) {
  hideAllOverlays();
  const lv = state.level ? state.level.meta : LEVELS_META[state.levelIndex];
  const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

  dom.clearBanner.textContent = isAllClear ? '👑 PHÁ ĐẢO CẢ 6 MÀN!!' : `🎉 QUA MÀN ${lv.id}/6 THÀNH CÔNG!`;
  dom.clearTitle.textContent = isAllClear ? 'BIỆT ĐỘI XÓM TRỌ VÔ ĐỊCH!' : `${lv.icon} ${lv.name.toUpperCase()}!`;
  dom.clearStars.textContent = starStr;
  dom.clearSub.textContent = isAllClear
    ? 'Tuyệt vời! Cả đội đã chinh phục toàn bộ 6 thử thách Pico Xóm Trọ một cách ăn ý đỉnh cao!'
    : `Phối hợp quá đỉnh! Chuẩn bị bước vào Màn ${lv.id + 1}: ${LEVELS_META[state.levelIndex + 1].name}!`;

  dom.statTime.textContent = formatTime(state.levelTime);
  dom.statDeaths.textContent = String(state.deaths);
  dom.statMode.textContent = state.mode === 'online' ? `Online ${state.players.length}P` : (state.mode === 'local2p' ? '2P Chung Máy' : `Tự Chơi ${state.players.length}P`);

  const canControl = state.mode !== 'online' || state.net.isHost;
  dom.btnNextLevel.style.display = (!isAllClear && canControl) ? 'inline-flex' : 'none';
  dom.btnReplayLevel.style.display = canControl ? 'inline-flex' : 'none';

  if (state.mode === 'online' && !state.net.isHost) {
    dom.clearSub.textContent += ' (Chờ Chủ phòng bấm chuyển màn tiếp theo!)';
  }
  dom.overlayClear.classList.remove('hidden');
}

function startLocalOrSolo(mode, playerCount) {
  saveProfile();
  cleanupP2P();
  audio.unlock();
  audio.playJoin();

  state.mode = mode;
  state.targetPlayers = playerCount === 3 ? 3 : 2;
  state.totalDeaths = 0;
  state.totalTime = 0;

  const pill = mode === 'local2p' ? '👥 2P CHUNG MÁY' : `🧠 TỰ CHƠI ${state.targetPlayers}P`;
  enterPlayView(pill);
  loadLevel(state.selectedStartLevel, true);
}

function restartCurrentLevel() {
  if (state.view !== 'play') return;
  if (state.phase === 'waiting') return;
  if (state.mode === 'online' && !state.net.isHost) {
    sendToHost({ type: 'restart_req' });
    showToast('📢 Đã nhắn Chủ phòng xin chơi lại màn!', 2.5);
    return;
  }
  audio.playUI();
  loadLevel(state.levelIndex, false);
  if (state.mode === 'online' && state.net.isHost) {
    broadcastLevelLoad(state.levelIndex);
  }
}

function goNextLevel() {
  if (state.mode === 'online' && !state.net.isHost) return;
  const next = state.levelIndex + 1;
  if (next >= LEVELS_META.length) {
    returnToLobby();
    return;
  }
  audio.playJoin();
  loadLevel(next, true);
  if (state.mode === 'online' && state.net.isHost) {
    broadcastLevelLoad(next);
  }
}

function switchSoloSlot(targetSlot) {
  if (state.mode !== 'solo' || state.view !== 'play') return;
  const n = state.players.length || 2;
  if (typeof targetSlot === 'number') {
    state.activeSoloSlot = ((targetSlot % n) + n) % n;
  } else {
    state.activeSoloSlot = (state.activeSoloSlot + 1) % n;
  }
  // Clear push-lock on the newly focused character so player has direct control
  state.soloPushLock[state.activeSoloSlot] = 0;
  audio.playUI();
  renderSoloSwitchBar();
}

function toggleSoloPushLock() {
  if (state.mode !== 'solo' || state.view !== 'play') return;
  const idx = state.activeSoloSlot;
  const p = state.players[idx];
  if (!p) return;
  if (state.soloPushLock[idx]) {
    state.soloPushLock[idx] = 0;
    showToast(`🔓 Đã bỏ khóa đẩy cho P${idx + 1}`, 1.8);
  } else {
    state.soloPushLock[idx] = p.facing || 1;
    showToast(`🔒 P${idx + 1} đang giữ đẩy ${p.facing === 1 ? 'PHẢI ➡' : 'TRÁI ⬅'} — bấm Tab đổi người phụ!`, 2.6);
  }
  audio.playUI();
  renderSoloSwitchBar();
}

/* -------------------------------------------------------------------------
   KEYBOARD (e.code — IMMUNE TO VIETNAMESE IME!) & MOBILE TOUCH PAD
   ------------------------------------------------------------------------- */
function syncKeyboardInputs(jumpTriggeredP1, jumpTriggeredP2) {
  const k = state.keysDown;
  const t = state.touchInput;

  if (state.mode === 'local2p') {
    state.p1Input.left = !!k.KeyA || t.left;
    state.p1Input.right = !!k.KeyD || t.right;
    state.p1Input.jumpHeld = !!k.KeyW || !!k.Space || t.jumpHeld;
    state.p1Input.down = !!k.KeyS || t.down;

    state.p2Input.left = !!k.ArrowLeft;
    state.p2Input.right = !!k.ArrowRight;
    state.p2Input.jumpHeld = !!k.ArrowUp;
    state.p2Input.down = !!k.ArrowDown;
  } else {
    state.p1Input.left = !!k.KeyA || !!k.ArrowLeft || t.left;
    state.p1Input.right = !!k.KeyD || !!k.ArrowRight || t.right;
    state.p1Input.jumpHeld = !!k.KeyW || !!k.ArrowUp || !!k.Space || t.jumpHeld;
    state.p1Input.down = !!k.KeyS || !!k.ArrowDown || t.down;
  }

  if (jumpTriggeredP1) state.p1Input.jumpSeq++;
  if (jumpTriggeredP2) state.p2Input.jumpSeq++;

  if (state.mode === 'online' && !state.net.isHost) {
    sendGuestInput(jumpTriggeredP1);
  }
}

window.addEventListener('keydown', (e) => {
  // Ignore typing inside input fields
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  const code = e.code;
  if (
    code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' ||
    code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Tab'
  ) {
    e.preventDefault();
  }

  audio.unlock();
  const isRepeat = !!state.keysDown[code];
  state.keysDown[code] = true;

  if (!isRepeat) {
    if (code === 'KeyM') {
      audio.toggleMute();
      updateSoundUI();
      return;
    }
    if (state.view === 'play') {
      if (code === 'KeyR') {
        restartCurrentLevel();
        return;
      }
      if (code === 'Tab' && state.mode === 'solo') {
        switchSoloSlot();
        return;
      }
      if (code === 'KeyF' && state.mode === 'solo') {
        toggleSoloPushLock();
        return;
      }
      // Quick Emotes 1..5
      if (code === 'Digit1') { sendEmote(0); return; }
      if (code === 'Digit2') { sendEmote(1); return; }
      if (code === 'Digit3') { sendEmote(2); return; }
      if (code === 'Digit4') { sendEmote(3); return; }
      if (code === 'Digit5') { sendEmote(4); return; }
    }
  }

  const jumpP1 = !isRepeat && (
    state.mode === 'local2p'
      ? (code === 'KeyW' || code === 'Space')
      : (code === 'KeyW' || code === 'ArrowUp' || code === 'Space')
  );
  const jumpP2 = !isRepeat && state.mode === 'local2p' && code === 'ArrowUp';
  syncKeyboardInputs(jumpP1, jumpP2);
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (state.keysDown[code]) {
    state.keysDown[code] = false;
    syncKeyboardInputs(false, false);
  }
});

window.addEventListener('blur', () => {
  for (const k of Object.keys(state.keysDown)) state.keysDown[k] = false;
  state.touchInput.left = false;
  state.touchInput.right = false;
  state.touchInput.jumpHeld = false;
  state.touchInput.down = false;
  syncKeyboardInputs(false, false);
});

function bindTouchHold(btn, prop, isJump) {
  if (!btn) return;
  const down = (e) => {
    e.preventDefault();
    audio.unlock();
    const prev = state.touchInput[prop];
    state.touchInput[prop] = true;
    btn.classList.add('pressed');
    syncKeyboardInputs(isJump && !prev, false);
  };
  const up = (e) => {
    e.preventDefault();
    state.touchInput[prop] = false;
    btn.classList.remove('pressed');
    syncKeyboardInputs(false, false);
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
}

/* -------------------------------------------------------------------------
   DOM EVENT LISTENERS
   ------------------------------------------------------------------------- */
function bindAllUI() {
  // Player name input
  dom.playerNameInput.addEventListener('input', () => {
    state.myName = dom.playerNameInput.value.trim().slice(0, 14) || 'Thanh Niên';
    saveProfile();
  });

  // Skin picker (event delegation)
  dom.skinPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.skin-dot');
    if (!btn) return;
    state.mySkinIdx = parseInt(btn.dataset.skin, 10) || 0;
    saveProfile();
    audio.unlock();
    audio.playUI();
    renderLobbyUI();
  });

  // 6 Default rooms (event delegation)
  dom.roomsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.room-card');
    if (!card) return;
    joinOnlineRoom(card.dataset.room);
  });

  // Custom room join & random code generator
  dom.btnJoinCustom.addEventListener('click', () => {
    const raw = dom.customRoomInput.value.trim();
    if (!raw) {
      showToast('⚠️ Hãy nhập mã phòng (ví dụ: XOM99) hoặc bấm Mã ngẫu nhiên!', 2.8);
      dom.customRoomInput.focus();
      return;
    }
    joinOnlineRoom(raw);
  });
  dom.customRoomInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') dom.btnJoinCustom.click();
  });
  dom.btnRandomCode.addEventListener('click', () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    dom.customRoomInput.value = code;
    joinOnlineRoom(code);
  });

  // Level selector in lobby
  dom.lobbyStageGrid.addEventListener('click', (e) => {
    const chip = e.target.closest('.stage-chip');
    if (!chip) return;
    state.selectedStartLevel = parseInt(chip.dataset.level, 10) || 0;
    audio.unlock();
    audio.playUI();
    renderLobbyUI();
  });

  // Offline / Local / Solo mode buttons
  dom.btnLocal2P.addEventListener('click', () => startLocalOrSolo('local2p', 2));
  dom.btnSolo2P.addEventListener('click', () => startLocalOrSolo('solo', 2));
  dom.btnSolo3P.addEventListener('click', () => startLocalOrSolo('solo', 3));

  // Topbar actions
  dom.btnLobby.addEventListener('click', returnToLobby);
  dom.btnCopyInvite.addEventListener('click', copyInviteLink);
  dom.btnRestart.addEventListener('click', restartCurrentLevel);
  dom.btnSound.addEventListener('click', () => {
    audio.toggleMute();
    updateSoundUI();
  });

  // Online Room Overlay buttons
  dom.btnCount2.addEventListener('click', () => {
    if (!state.net.isHost || getConnectedSlotCount() > 2) return;
    state.targetPlayers = 2;
    audio.playUI();
    broadcastFromHost(buildLobbyPayload());
    syncRoomOverlayUI();
  });
  dom.btnCount3.addEventListener('click', () => {
    if (!state.net.isHost) return;
    state.targetPlayers = 3;
    audio.playUI();
    broadcastFromHost(buildLobbyPayload());
    syncRoomOverlayUI();
  });
  dom.roomLevelSelect.addEventListener('change', () => {
    if (!state.net.isHost) return;
    state.selectedStartLevel = parseInt(dom.roomLevelSelect.value, 10) || 0;
    audio.playUI();
    broadcastFromHost(buildLobbyPayload());
  });
  dom.btnStartOnline.addEventListener('click', hostStartOnlineMatch);
  dom.btnRoomCopy.addEventListener('click', copyInviteLink);
  dom.btnRoomLeave.addEventListener('click', returnToLobby);
  dom.btnRoomSkin.addEventListener('click', () => {
    state.mySkinIdx = (state.mySkinIdx + 1) % PLAYER_SKINS.length;
    saveProfile();
    audio.playUI();
    if (state.net.isHost) {
      if (state.net.slots[0]) state.net.slots[0].skinIdx = state.mySkinIdx;
      broadcastFromHost(buildLobbyPayload());
      syncRoomOverlayUI();
    } else {
      sendToHost({ type: 'profile', name: state.myName, skinIdx: state.mySkinIdx });
    }
  });

  // Clear & Alert overlay buttons
  dom.btnNextLevel.addEventListener('click', goNextLevel);
  dom.btnReplayLevel.addEventListener('click', restartCurrentLevel);
  dom.btnClearLobby.addEventListener('click', returnToLobby);
  dom.btnAlertLobby.addEventListener('click', returnToLobby);

  // Solo Switch Bar (event delegation)
  dom.soloSwitchBar.addEventListener('click', (e) => {
    const lockBtn = e.target.closest('#btnSoloPushLock');
    if (lockBtn) {
      toggleSoloPushLock();
      return;
    }
    const pill = e.target.closest('.solo-pill');
    if (pill) {
      switchSoloSlot(parseInt(pill.dataset.slot, 10) || 0);
    }
  });

  // Emote Bar (event delegation)
  dom.emoteRow.addEventListener('click', (e) => {
    const btn = e.target.closest('.emote-btn');
    if (!btn) return;
    sendEmote(parseInt(btn.dataset.emote, 10) || 0);
  });

  // Mobile touch pad
  bindTouchHold(dom.touchLeft, 'left', false);
  bindTouchHold(dom.touchRight, 'right', false);
  bindTouchHold(dom.touchJump, 'jumpHeld', true);
  bindTouchHold(dom.touchDown, 'down', false);
  dom.touchSwitch.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    switchSoloSlot();
  });
  dom.touchLock.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    toggleSoloPushLock();
  });

  window.addEventListener('resize', resizeCanvas);
}

/* -------------------------------------------------------------------------
   SAFE 60FPS ANIMATION LOOP (ANTI-FREEZE + FIXED TIMESTEP PHYSICS)
   ------------------------------------------------------------------------- */
let lastFrameTime = performance.now();

function gameLoop(now) {
  requestAnimationFrame(gameLoop);
  const dt = Math.max(0, Math.min(0.05, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  try {
    updateLocalEffects(dt);

    if (state.view === 'play' && state.level) {
      if (state.mode === 'online' && !state.net.isHost) {
        // Guest: 60FPS interpolation + heartbeat input
        state.net.inpAccum += dt;
        sendGuestInput(false);
        interpolateGuestFrame(dt);
      } else if (state.phase === 'playing' || state.phase === 'resetting') {
        // Authoritative 60Hz fixed-timestep physics (Host / Local2P / Solo)
        state.physAccum = Math.min(0.1, state.physAccum + dt);
        let substeps = 0;
        while (state.physAccum >= FIXED_DT && substeps < 4) {
          stepPhysics(FIXED_DT);
          state.physAccum -= FIXED_DT;
          substeps++;
        }
        updateHUD(false);

        if (state.mode === 'online' && state.net.isHost) {
          state.net.syncAccum += dt;
          sendHostSnapshot(false);
        }
      }
      renderGame();
    }
  } catch (err) {
    console.error('[Pico Xom Tro Loop Error]', err);
  }
}

/* -------------------------------------------------------------------------
   INIT & AUTO-JOIN INVITE LINK (?room=XXX)
   ------------------------------------------------------------------------- */
function init() {
  updateSoundUI();
  bindAllUI();
  renderLobbyUI();
  resizeCanvas();

  // Check invite URL param ?room=
  try {
    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom && inviteRoom.trim()) {
      setTimeout(() => joinOnlineRoom(inviteRoom.trim()), 180);
    }
  } catch (e) { /* ignore */ }

  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
}

init();
