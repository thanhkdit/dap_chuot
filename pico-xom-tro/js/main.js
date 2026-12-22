'use strict';

/* =========================================================================
   PICO XÓM TRỌ — UI EVENTS, PICO HUB CLICK/NAV, INPUTS & SAFE 60FPS LOOP
   ========================================================================= */
function updateSoundUI() {
  if (!dom.soundIcon || !dom.btnSound) return;
  dom.soundIcon.textContent = audio.muted ? '🔇' : '🔊';
  dom.btnSound.classList.toggle('muted', audio.muted);
}

function renderLobbyUI() {
  dom.playerNameInput.value = state.myName;

  const prog = getProgressSummary();
  dom.lobbyProgressBadge.textContent = `⭐ ${prog.stars}/${prog.maxStars} • Đã qua ${prog.cleared}/${prog.total} màn`;

  let skHtml = '';
  for (let i = 0; i < PLAYER_SKINS.length; i++) {
    const sk = PLAYER_SKINS[i];
    const active = i === state.mySkinIdx ? ' active' : '';
    skHtml += `<button class="skin-dot${active}" data-skin="${i}" type="button" title="${sk.name}" style="background:${sk.shirt}; border-color:${sk.badgeBorder};"><span>${i + 1}</span></button>`;
  }
  dom.skinPicker.innerHTML = skHtml;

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

  if (typeof window.Peer === 'function') {
    dom.p2pBadge.textContent = '🟢 WebRTC P2P sẵn sàng (2–3 Người)';
  } else {
    dom.p2pBadge.textContent = '🟡 Đang Offline (Chơi Chung Máy / Tự Chơi)';
  }
}

/* -------------------------------------------------------------------------
   QUICK 18-STAGE PICKER MODAL (3 WORLDS x 6 BIG CARDS)
   ------------------------------------------------------------------------- */
function renderStageModal() {
  const canControl = state.mode !== 'online' || state.net.isHost;

  let tabsHtml = '';
  for (let w = 0; w < WORLDS_META.length; w++) {
    const wm = WORLDS_META[w];
    const active = w === state.stageModalWorld ? ' active' : '';
    tabsHtml += `<button class="sm-tab${active}" data-world="${w}" type="button">${wm.icon} ${wm.code}: ${wm.name}</button>`;
  }
  dom.stageModalTabs.innerHTML = tabsHtml;

  const start = state.stageModalWorld * 6;
  let cardsHtml = '';
  for (let i = 0; i < 6; i++) {
    const idx = start + i;
    const lv = LEVELS_META[idx];
    const rec = state.records[String(idx)];
    const stars = rec ? ('★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars)) : '☆☆☆';
    const isCurrent = state.phase !== 'hub' && state.levelIndex === idx;
    cardsHtml += `
      <button class="sm-card${rec ? ' cleared' : ''}${isCurrent ? ' current' : ''}" data-level="${idx}" type="button" ${canControl ? '' : 'disabled'}>
        <div class="sm-card-top">
          <span class="sm-code">${lv.icon} ${lv.code}</span>
          <span class="sm-stars">${stars}</span>
        </div>
        <div class="sm-name">${lv.name}</div>
        <div class="sm-sub">${lv.subtitle}</div>
      </button>
    `;
  }
  dom.stageModalGrid.innerHTML = cardsHtml;
  dom.btnGoHub.style.display = canControl ? 'inline-flex' : 'none';
}

function openStageModal() {
  if (state.view !== 'play' || state.phase === 'waiting') return;
  audio.playUI();
  state.stageModalWorld = state.hubWorldIndex || 0;
  renderStageModal();
  dom.overlayStages.classList.remove('hidden');
}

function closeStageModal() {
  dom.overlayStages.classList.add('hidden');
}

function jumpToHubWorld(worldIdx) {
  if (state.mode === 'online' && !state.net.isHost) {
    showToast('👑 Chỉ Chủ phòng mới có thể chuyển Khu nhanh (hoặc cả đội chạy vào cổng 2 bên)!', 2.6);
    return;
  }
  audio.playUI();
  closeStageModal();
  loadHub(worldIdx);
  if (state.mode === 'online' && state.net.isHost) {
    broadcastHubLoad(worldIdx);
  }
}

function jumpToLevel(levelIdx) {
  if (state.mode === 'online' && !state.net.isHost) return;
  audio.playJoin();
  closeStageModal();
  loadLevel(levelIdx, true);
  if (state.mode === 'online' && state.net.isHost) {
    broadcastLevelLoad(levelIdx);
  }
}

function tryEnterReadyHubDoor() {
  if (state.view !== 'play' || state.phase !== 'hub' || !state.hubDoors) return false;
  let readyDoor = null;
  for (let i = 0; i < state.hubDoors.length; i++) {
    if (state.hubDoors[i].readyCount >= state.players.length) {
      readyDoor = state.hubDoors[i];
      break;
    }
  }
  if (!readyDoor) {
    const anyAtDoor = state.hubDoors.some((d) => d.readyCount > 0);
    if (anyAtDoor) {
      showToast(`⏳ Cần đủ ${state.players.length} người đứng chung trước cửa rồi bấm Enter!`, 2.4);
    }
    return false;
  }

  if (state.mode === 'online' && !state.net.isHost) {
    sendToHost({ type: 'hub_enter' });
    return true;
  }
  jumpToLevel(readyDoor.levelIndex);
  return true;
}

function enterPlayView(pillLabel) {
  state.view = 'play';
  dom.lobbyView.classList.add('hidden');
  dom.playView.classList.remove('hidden');
  dom.roomPill.textContent = pillLabel || 'PICO CO-OP • 18 MÀN';
  dom.btnChat.style.display = 'inline-flex';
  dom.btnStages.style.display = 'inline-flex';
  dom.btnLobby.style.display = 'inline-flex';
  dom.btnRestart.style.display = 'inline-flex';
  dom.btnCopyInvite.style.display = state.mode === 'online' ? 'inline-flex' : 'none';

  toggleChatPanel(false);
  if (dom.chatTitle) {
    dom.chatTitle.textContent = state.mode === 'online'
      ? `PHÒNG CHAT • PHÒNG ${state.net.roomKey}`
      : 'PHÒNG CHAT NHANH (CỤC BỘ)';
  }
  clearRoomChat(
    state.mode === 'online'
      ? `💬 Đã mở phòng chat cho Phòng ${state.net.roomKey}! Nhấn phím T để mở/đóng nhanh.`
      : '💬 Chat thử hoặc nhắn ghi chú trên đầu nhân vật (Online P2P sẽ gửi trực tiếp tới bạn bè)!'
  );

  dom.touchSwitch.style.display = state.mode === 'solo' ? 'inline-flex' : 'none';
  dom.touchLock.style.display = state.mode === 'solo' ? 'inline-flex' : 'none';

  if (state.mode === 'local2p') {
    dom.footerControls.innerHTML = '<span><b>P1:</b> W A S D</span> • <span><b>P2:</b> ↑ ← ↓ →</span> • <span><b>R:</b> Lại</span>';
  } else if (state.mode === 'solo') {
    dom.footerControls.innerHTML = '<span><b>WASD/↑←↓→:</b> Đi & Nhảy</span> • <span><b>Tab:</b> Đổi người</span> • <span><b>F:</b> Khóa đẩy</span> • <span><b>R:</b> Lại</span>';
  } else {
    dom.footerControls.innerHTML = '<span><b>WASD/↑←↓→/Space:</b> Đi & Nhảy</span> • <span><b>1–5:</b> Gọi team</span> • <span><b>R:</b> Lại</span>';
  }

  requestAnimationFrame(() => resizeCanvas());
}

function returnToLobby() {
  cleanupP2P();
  audio.playUI();
  state.view = 'lobby';
  state.phase = 'lobby';
  hideAllOverlays();
  dom.playView.classList.add('hidden');
  dom.lobbyView.classList.remove('hidden');
  dom.roomPill.textContent = '18 MÀN • ONLINE 2–3 NGƯỜI';
  toggleChatPanel(false);
  dom.btnChat.style.display = 'none';
  dom.btnStages.style.display = 'none';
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
  const lv = state.level && state.level.meta ? state.level.meta : LEVELS_META[state.levelIndex];
  const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

  dom.clearBanner.textContent = isAllClear
    ? '👑 PHÁ ĐẢO TRỌN BỘ 18 MÀN!!'
    : `🎉 QUA MÀN ${lv.code} (${lv.id}/${LEVELS_META.length}) THÀNH CÔNG!`;
  dom.clearTitle.textContent = isAllClear
    ? 'HUYỀN THOẠI PICO XÓM TRỌ!'
    : `${lv.icon} ${lv.name.toUpperCase()}!`;
  dom.clearStars.textContent = starStr;
  dom.clearSub.textContent = isAllClear
    ? 'Đỉnh cao đồng đội! Cả nhóm đã chinh phục toàn bộ 18 màn chơi qua 3 Khu của Pico Xóm Trọ!'
    : `Phối hợp quá ăn ý! Sẵn sàng chinh phục Màn ${LEVELS_META[state.levelIndex + 1].code}: ${LEVELS_META[state.levelIndex + 1].name}!`;

  dom.statTime.textContent = formatTime(state.levelTime);
  dom.statDeaths.textContent = String(state.deaths);
  dom.statMode.textContent = state.mode === 'online'
    ? `Online ${state.players.length}P`
    : (state.mode === 'local2p' ? '2P Chung Máy' : `Tự Chơi ${state.players.length}P`);

  const canControl = state.mode !== 'online' || state.net.isHost;
  dom.btnNextLevel.style.display = (!isAllClear && canControl) ? 'inline-flex' : 'none';
  dom.btnClearHub.style.display = canControl ? 'inline-flex' : 'none';
  dom.btnReplayLevel.style.display = canControl ? 'inline-flex' : 'none';

  if (state.mode === 'online' && !state.net.isHost) {
    dom.clearSub.textContent += ' (Chờ Chủ phòng bấm chuyển màn tiếp theo hoặc về Sảnh chọn màn!)';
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
  // Enter Playable Pico Park Stage Hub directly!
  loadHub(state.hubWorldIndex || 0);
}

function restartCurrentLevel() {
  if (state.view !== 'play' || state.phase === 'waiting') return;
  if (state.phase === 'hub') {
    jumpToHubWorld(state.hubWorldIndex);
    return;
  }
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
    jumpToHubWorld(0);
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
  if (typeof targetSlot === 'number') state.activeSoloSlot = ((targetSlot % n) + n) % n;
  else state.activeSoloSlot = (state.activeSoloSlot + 1) % n;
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
   CANVAS INTERACTION IN PICO HUB (HOVER + 1-CLICK TO ENTER ANY DOOR!)
   ------------------------------------------------------------------------- */
function hitTestHubDoor(wx, wy) {
  if (state.phase !== 'hub' || !state.hubDoors) return -1;
  for (let i = 0; i < state.hubDoors.length; i++) {
    const d = state.hubDoors[i];
    if (wx >= d.x - 10 && wx <= d.x + d.w + 10 && wy >= d.y - d.h - 62 && wy <= d.y + 4) {
      return i;
    }
  }
  return -1;
}

function bindCanvasHubPointer() {
  if (!dom.canvas) return;
  dom.canvas.addEventListener('pointermove', (e) => {
    if (state.phase !== 'hub') {
      state.hoveredHubDoor = -1;
      dom.canvas.style.cursor = 'default';
      return;
    }
    const canClick = state.mode !== 'online' || state.net.isHost;
    if (!canClick) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    const hit = hitTestHubDoor(pt.x, pt.y);
    state.hoveredHubDoor = hit;

    const pPrev = state.level && state.level.prevPortal;
    const pNext = state.level && state.level.nextPortal;
    const hitPortal = (pPrev && rectsOverlap(pt.x, pt.y, 1, 1, pPrev.x, pPrev.y, pPrev.w, pPrev.h)) ||
                      (pNext && rectsOverlap(pt.x, pt.y, 1, 1, pNext.x, pNext.y, pNext.w, pNext.h));
    dom.canvas.style.cursor = (hit >= 0 || hitPortal) ? 'pointer' : 'default';
  });

  dom.canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'hub' || !state.level || !state.level.isHub) return;
    audio.unlock();
    const pt = clientToWorld(e.clientX, e.clientY);
    const hitDoor = hitTestHubDoor(pt.x, pt.y);

    // Online Guests can tap a ready door (same as pressing Enter!)
    const canClick = state.mode !== 'online' || state.net.isHost;
    if (!canClick) {
      if (hitDoor >= 0 && state.hubDoors[hitDoor] && state.hubDoors[hitDoor].readyCount >= state.players.length) {
        tryEnterReadyHubDoor();
      }
      return;
    }

    if (hitDoor >= 0 && state.hubDoors[hitDoor]) {
      jumpToLevel(state.hubDoors[hitDoor].levelIndex);
      return;
    }
    const pPrev = state.level.prevPortal;
    if (pPrev && rectsOverlap(pt.x, pt.y, 1, 1, pPrev.x, pPrev.y, pPrev.w, pPrev.h)) {
      jumpToHubWorld(pPrev.targetWorld);
      return;
    }
    const pNext = state.level.nextPortal;
    if (pNext && rectsOverlap(pt.x, pt.y, 1, 1, pNext.x, pNext.y, pNext.w, pNext.h)) {
      jumpToHubWorld(pNext.targetWorld);
    }
  });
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
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (e.code === 'Escape' && state.chatOpen) {
      e.preventDefault();
      toggleChatPanel(false);
    }
    return;
  }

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
    if (code === 'Escape') {
      if (state.chatOpen) { toggleChatPanel(false); return; }
      if (!dom.overlayStages.classList.contains('hidden')) { closeStageModal(); return; }
    }
    if (state.view === 'play') {
      if ((code === 'Enter' || code === 'NumpadEnter') && state.phase === 'hub') {
        e.preventDefault();
        tryEnterReadyHubDoor();
        return;
      }
      if (code === 'KeyT') { e.preventDefault(); toggleChatPanel(); return; }
      if (code === 'KeyR') { restartCurrentLevel(); return; }
      if (code === 'Tab' && state.mode === 'solo') { switchSoloSlot(); return; }
      if (code === 'KeyF' && state.mode === 'solo') { toggleSoloPushLock(); return; }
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
  dom.playerNameInput.addEventListener('input', () => {
    state.myName = dom.playerNameInput.value.trim().slice(0, 14) || 'Thanh Niên';
    saveProfile();
  });

  dom.skinPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.skin-dot');
    if (!btn) return;
    state.mySkinIdx = parseInt(btn.dataset.skin, 10) || 0;
    saveProfile();
    audio.unlock();
    audio.playUI();
    renderLobbyUI();
  });

  dom.roomsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.room-card');
    if (!card) return;
    joinOnlineRoom(card.dataset.room);
  });

  dom.btnJoinCustom.addEventListener('click', () => {
    const raw = dom.customRoomInput.value.trim();
    if (!raw) {
      showToast('⚠️ Hãy nhập mã phòng (VD: XOM99) hoặc bấm Mã ngẫu nhiên!', 2.8);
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

  dom.btnLocal2P.addEventListener('click', () => startLocalOrSolo('local2p', 2));
  dom.btnSolo2P.addEventListener('click', () => startLocalOrSolo('solo', 2));
  dom.btnSolo3P.addEventListener('click', () => startLocalOrSolo('solo', 3));

  // Topbar actions
  dom.btnChat.addEventListener('click', () => {
    audio.unlock();
    audio.playUI();
    toggleChatPanel();
  });
  dom.btnCloseChat.addEventListener('click', () => {
    audio.playUI();
    toggleChatPanel(false);
  });
  dom.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = dom.chatInput.value;
    if (!val.trim()) return;
    dom.chatInput.value = '';
    sendRoomChat(val);
  });
  dom.chatQuickBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.cq-btn');
    if (!btn) return;
    sendRoomChat(btn.dataset.text || '');
  });

  dom.btnStages.addEventListener('click', openStageModal);
  dom.btnLobby.addEventListener('click', returnToLobby);
  dom.btnCopyInvite.addEventListener('click', copyInviteLink);
  dom.btnRestart.addEventListener('click', restartCurrentLevel);
  dom.btnSound.addEventListener('click', () => {
    audio.toggleMute();
    updateSoundUI();
  });

  // Hub World Switch Bar (Khu 1 / Khu 2 / Khu 3)
  dom.hubWorldBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.hub-world-btn');
    if (!btn) return;
    jumpToHubWorld(parseInt(btn.dataset.world, 10) || 0);
  });

  // Quick 18-Stage Modal
  dom.stageModalTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.sm-tab');
    if (!tab) return;
    state.stageModalWorld = parseInt(tab.dataset.world, 10) || 0;
    audio.playUI();
    renderStageModal();
  });
  dom.stageModalGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.sm-card');
    if (!card || card.disabled) return;
    jumpToLevel(parseInt(card.dataset.level, 10) || 0);
  });
  dom.btnGoHub.addEventListener('click', () => jumpToHubWorld(state.stageModalWorld));
  dom.btnCloseStages.addEventListener('click', closeStageModal);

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

  // Stage Clear & Alert buttons
  dom.btnNextLevel.addEventListener('click', goNextLevel);
  dom.btnClearHub.addEventListener('click', () => jumpToHubWorld(state.hubWorldIndex));
  dom.btnReplayLevel.addEventListener('click', restartCurrentLevel);
  dom.btnAlertLobby.addEventListener('click', returnToLobby);

  // Solo Switch Bar
  dom.soloSwitchBar.addEventListener('click', (e) => {
    const lockBtn = e.target.closest('#btnSoloPushLock');
    if (lockBtn) { toggleSoloPushLock(); return; }
    const pill = e.target.closest('.solo-pill');
    if (pill) switchSoloSlot(parseInt(pill.dataset.slot, 10) || 0);
  });

  // Emotes & footer quick chat button
  dom.emoteRow.addEventListener('click', (e) => {
    if (e.target.closest('#btnFooterChat')) {
      audio.unlock();
      audio.playUI();
      toggleChatPanel();
      return;
    }
    const btn = e.target.closest('.emote-btn');
    if (!btn || btn.dataset.emote === undefined) return;
    sendEmote(parseInt(btn.dataset.emote, 10) || 0);
  });

  // Touch Pad
  bindTouchHold(dom.touchLeft, 'left', false);
  bindTouchHold(dom.touchRight, 'right', false);
  bindTouchHold(dom.touchJump, 'jumpHeld', true);
  bindTouchHold(dom.touchDown, 'down', false);
  dom.touchSwitch.addEventListener('pointerdown', (e) => { e.preventDefault(); switchSoloSlot(); });
  dom.touchLock.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleSoloPushLock(); });

  bindCanvasHubPointer();
  window.addEventListener('resize', resizeCanvas);
}

/* -------------------------------------------------------------------------
   SAFE 60FPS ANIMATION LOOP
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
        state.net.inpAccum += dt;
        sendGuestInput(false);
        interpolateGuestFrame(dt);
      } else if (state.phase === 'hub' || state.phase === 'playing' || state.phase === 'resetting') {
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

function init() {
  updateSoundUI();
  bindAllUI();
  renderLobbyUI();
  resizeCanvas();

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
