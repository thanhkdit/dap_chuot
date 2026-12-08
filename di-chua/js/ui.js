'use strict';

/* =======================================================================
   5. UI HELPERS, FEED, MODALS & ACTIONS
   ======================================================================= */
function showToast(msg, duration) {
  statusToast.textContent = msg;
  statusToast.classList.add('show');
  state.toastTimer = duration || 2.4;
}

function hideToast() {
  statusToast.classList.remove('show');
  state.toastTimer = 0;
}

function pushFeed(text) {
  const el = document.createElement('div');
  el.className = 'feed-item';
  el.textContent = text;
  liveFeed.appendChild(el);
  while (liveFeed.children.length > 3) {
    liveFeed.removeChild(liveFeed.firstChild);
  }
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 5500);
}

function getCurrentTemple() {
  return TEMPLES.find(t => t.id === state.templeId) || TEMPLES[0];
}

function getAreaById(id) {
  return TEMPLE_AREAS.find(a => a.id === id) || TEMPLE_AREAS[0];
}

function getNearestArea(nx, ny) {
  let best = TEMPLE_AREAS[0];
  let bestDist = Infinity;
  for (let i = 0; i < TEMPLE_AREAS.length; i++) {
    const a = TEMPLE_AREAS[i];
    const d = Math.hypot(nx - a.standNx, ny - a.standNy);
    if (d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  return bestDist < 0.22 ? best : null;
}

function recordActivity(type, label, areaName, privateWish) {
  state.session.activities.unshift({
    type,
    label,
    areaName,
    wish: privateWish || '',
    time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  });
  if (state.session.activities.length > 60) state.session.activities.length = 60;
  saveSession();
  updateHUD(true);
}

function updateHUD(force) {
  const realCount = 1 + state.remotePeers.size;
  const nearArea = getNearestArea(state.player.nx, state.player.ny);
  const areaText = nearArea ? `${nearArea.icon} ${nearArea.name}` : '🌿 Sân Chùa';
  const key = `${state.session.nickname}|${state.session.merit}|${realCount}|${areaText}|${state.session.woodfishTaps}|${state.session.activities.length}`;
  if (!force && key === state.lastHudKey) return;
  state.lastHudKey = key;

  hudNickname.textContent = state.session.nickname;
  hudMerit.textContent = `${state.session.merit} điểm`;
  hudOnline.textContent = `${realCount} người`;
  hudArea.textContent = areaText;
  woodfishBadge.textContent = String(state.session.woodfishTaps);
  historyCount.textContent = String(state.session.activities.length);
}

// Generate small inline SVG portrait for the 6 selectable 2000s avatars
function buildAvatarThumbSVG(av) {
  let hairSvg = '';
  if (av.hairStyle === 'spiky') {
    hairSvg = `<path d="M12,18 L10,8 L18,12 L22,4 L27,12 L34,8 L33,18 Q22,14 12,18 Z" fill="${av.hairColor}" stroke="#1b2234" stroke-width="2"/>`;
  } else if (av.hairStyle === 'bun-bow') {
    hairSvg = `
      <circle cx="22" cy="8" r="5" fill="${av.hairColor}" stroke="#1b2234" stroke-width="2"/>
      <path d="M11,19 Q12,9 22,10 Q32,9 33,19 Q22,15 11,19 Z" fill="${av.hairColor}" stroke="#1b2234" stroke-width="2"/>
      <circle cx="22" cy="11" r="2.6" fill="#f43f5e" stroke="#1b2234" stroke-width="1.4"/>
    `;
  } else if (av.hairStyle === 'neat-glasses') {
    hairSvg = `
      <path d="M11,18 Q13,8 22,9 Q32,8 33,18 Q22,15 11,18 Z" fill="${av.hairColor}" stroke="#1b2234" stroke-width="2"/>
      <rect x="14" y="18" width="6.5" height="5" rx="1.5" fill="none" stroke="#1b2234" stroke-width="1.8"/>
      <rect x="23.5" y="18" width="6.5" height="5" rx="1.5" fill="none" stroke="#1b2234" stroke-width="1.8"/>
      <line x1="20.5" y1="20.5" x2="23.5" y2="20.5" stroke="#1b2234" stroke-width="1.6"/>
    `;
  } else if (av.hairStyle === 'non-la') {
    hairSvg = `<polygon points="22,4 4,18 40,18" fill="#fde047" stroke="#1b2234" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (av.hairStyle === 'granny-bun') {
    hairSvg = `
      <circle cx="22" cy="7" r="4.5" fill="${av.hairColor}" stroke="#1b2234" stroke-width="2"/>
      <path d="M11,18 Q12,9 22,10 Q32,9 33,18 Z" fill="${av.hairColor}" stroke="#1b2234" stroke-width="2"/>
    `;
  } else if (av.hairStyle === 'monk') {
    hairSvg = `<circle cx="19" cy="13" r="1.1" fill="#92400e"/><circle cx="22" cy="12" r="1.1" fill="#92400e"/><circle cx="25" cy="13" r="1.1" fill="#92400e"/>`;
  }

  return `
    <svg class="avatar-preview" viewBox="0 0 44 44" aria-hidden="true">
      <rect x="11" y="29" width="22" height="13" rx="6" fill="${av.shirt}" stroke="#1b2234" stroke-width="2.4"/>
      <rect x="13" y="34" width="18" height="3.5" fill="${av.accent}"/>
      <circle cx="22" cy="20" r="10.5" fill="${av.skin}" stroke="#1b2234" stroke-width="2.4"/>
      <circle cx="18" cy="20" r="1.8" fill="#1b2234"/>
      <circle cx="26" cy="20" r="1.8" fill="#1b2234"/>
      <path d="M19,25 Q22,27.5 25,25" fill="none" stroke="#1b2234" stroke-width="1.8" stroke-linecap="round"/>
      ${hairSvg}
    </svg>
  `;
}

function renderHallPills() {
  hallPillsWrap.innerHTML = TEMPLES.map(t =>
    `<button class="hall-pill${t.id === state.templeId ? ' active' : ''}" data-temple="${t.id}" type="button">${t.short}</button>`
  ).join('');
  hallPillsWrap.querySelectorAll('.hall-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.temple;
      if (tid === state.templeId) return;
      audio.playWoodblock();
      switchTempleHall(tid);
    });
  });
}

function switchTempleHall(templeId) {
  state.templeId = templeId;
  renderHallPills();
  resetAltarState();
  liveFeed.innerHTML = '';
  const t = getCurrentTemple();
  pushFeed(`🏮 Chào mừng bạn tới ${t.name}!`);
  if (window.history && window.history.replaceState) {
    window.history.replaceState({}, '', `${window.location.pathname}?chua=${templeId}`);
  }
  joinOnlineHall(templeId);
}

function renderAvatarPicker() {
  avatarGrid.innerHTML = AVATARS.map(av => `
    <button type="button" class="avatar-card${av.id === state.draftAvatarId ? ' selected' : ''}" data-avatar="${av.id}">
      ${buildAvatarThumbSVG(av)}
      <span class="avatar-name">${av.name}</span>
    </button>
  `).join('');

  avatarGrid.querySelectorAll('.avatar-card').forEach(card => {
    card.addEventListener('click', () => {
      audio.playWoodblock();
      state.draftAvatarId = card.dataset.avatar;
      avatarGrid.querySelectorAll('.avatar-card').forEach(c =>
        c.classList.toggle('selected', c.dataset.avatar === state.draftAvatarId)
      );
    });
  });
}

function openProfileModal(isEditing) {
  state.draftAvatarId = state.session.avatarId;
  nicknameInput.value = state.session.nickname;
  profileTitle.textContent = isEditing ? 'ĐỔI NHÂN VẬT & TÊN HIỂN THỊ' : 'CHÀO MỪNG ĐẾN CHÙA ONLINE!';
  btnEnterTemple.textContent = isEditing ? '✅ LƯU & QUAY LẠI SẢNH' : '🏮 VÀO SẢNH CHÙA NGAY!';
  btnCloseProfile.style.display = isEditing ? 'inline-block' : 'none';
  renderAvatarPicker();
  profileOverlay.classList.remove('hidden');
}

function confirmProfileAndEnter() {
  audio.unlock();
  audio.playBlessingChime();
  const typed = nicknameInput.value.trim();
  state.session.nickname = typed || generateRandomNickname();
  state.session.avatarId = state.draftAvatarId || state.session.avatarId;
  saveSession();
  profileOverlay.classList.add('hidden');
  updateHUD(true);

  if (!state.entered) {
    state.entered = true;
    const t = getCurrentTemple();
    pushFeed(`🏮 ${state.session.nickname} đã vào ${t.name}!`);
    joinOnlineHall(state.templeId);
  } else {
    sendToNetwork({ type: 'peer_profile', peer: getMyPublicPayload() });
    showToast(`✨ Đã đổi thành ${state.session.nickname}!`, 2.0);
  }
}

function openPrayerModal(areaId) {
  if (areaId) state.activeAreaId = areaId;
  const area = getAreaById(state.activeAreaId);
  prayerAreaBadge.textContent = `${area.icon} ${area.name.toUpperCase()}`;

  // Default to first prayer belonging to this area if current one isn't in it
  const areaMatch = PRAYER_ACTIVITIES.find(p => p.areaId === state.activeAreaId);
  if (areaMatch && PRAYER_ACTIVITIES.find(p => p.id === state.selectedPrayerId)?.areaId !== state.activeAreaId) {
    state.selectedPrayerId = areaMatch.id;
  }

  renderPrayerChoices();
  prayerInput.value = '';
  prayerOverlay.classList.remove('hidden');
}

function renderPrayerChoices() {
  prayerGrid.innerHTML = PRAYER_ACTIVITIES.map(p => `
    <button type="button" class="choice-btn${p.id === state.selectedPrayerId ? ' active' : ''}" data-pid="${p.id}">
      <span class="choice-ico">${p.icon}</span>
      <span>
        <div class="choice-txt-title">${p.name}</div>
        <div class="choice-txt-sub">${p.desc}</div>
      </span>
    </button>
  `).join('');

  prayerGrid.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.playWoodblock();
      state.selectedPrayerId = btn.dataset.pid;
      renderPrayerChoices();
    });
  });

  const sel = PRAYER_ACTIVITIES.find(p => p.id === state.selectedPrayerId) || PRAYER_ACTIVITIES[0];
  const targetArea = getAreaById(sel.areaId);
  prayerAreaBadge.textContent = `${targetArea.icon} ${targetArea.name.toUpperCase()}`;
  prayerGuide.textContent = `📖 Hướng dẫn (${sel.name}): ${sel.guide}`;
  prayerInput.placeholder = sel.placeholder;
}

function performSelectedPrayer() {
  const sel = PRAYER_ACTIVITIES.find(p => p.id === state.selectedPrayerId) || PRAYER_ACTIVITIES[0];
  const area = getAreaById(sel.areaId);
  const wishText = prayerInput.value.trim();

  prayerOverlay.classList.add('hidden');
  // Walk player to that area's altar & bow
  state.player.targetNx = area.standNx;
  state.player.targetNy = area.standNy;
  state.player.bowTimer = 1.8;
  state.player.bubbleText = `${sel.icon} ${sel.name}`;
  state.player.bubbleTimer = 3.2;

  state.session.merit += 10;
  recordActivity('prayer', `${sel.icon} ${sel.name}`, area.name, wishText);

  audio.playBlessingChime();
  triggerAltarBurst(area.id, sel.fxColor, sel.comic);

  const blessing = sel.blessings[Math.floor(Math.random() * sel.blessings.length)];
  showToast(`${sel.icon} ${blessing}`, 4.2);
  pushFeed(`${sel.icon} Bạn vừa ${sel.name} tại ${area.name}!`);

  // Broadcast ONLY activity category (NEVER private prayer content — NFR-05!)
  sendToNetwork({
    type: 'peer_action',
    actionKind: 'prayer',
    nickname: state.session.nickname,
    areaId: area.id,
    areaName: area.name,
    label: sel.name,
    icon: sel.icon,
    fxColor: sel.fxColor,
    comic: sel.comic,
    bow: true,
    bubble: `${sel.icon} ${sel.name}`
  });
}

function openOfferingModal(areaId) {
  if (areaId) state.activeAreaId = areaId;
  const area = getAreaById(state.activeAreaId);
  offeringAreaBadge.textContent = `${area.icon} DÂNG LỄ TẠI ${area.name.toUpperCase()}`;
  renderOfferingChoices();
  offeringOverlay.classList.remove('hidden');
}

function renderOfferingChoices() {
  offeringGrid.innerHTML = OFFERING_RITUALS.map(o => `
    <button type="button" class="choice-btn${o.id === state.selectedOfferingId ? ' active' : ''}" data-oid="${o.id}">
      <span class="choice-ico">${o.icon}</span>
      <span>
        <div class="choice-txt-title">${o.name}</div>
        <div class="choice-txt-sub">${o.desc}</div>
      </span>
    </button>
  `).join('');

  offeringGrid.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.playWoodblock();
      state.selectedOfferingId = btn.dataset.oid;
      renderOfferingChoices();
    });
  });

  const sel = OFFERING_RITUALS.find(o => o.id === state.selectedOfferingId) || OFFERING_RITUALS[0];
  offeringGuide.textContent = `📖 Nghi thức (${sel.name}): ${sel.guide}`;
}

function applyOfferingVisualToAltar(areaId, offeringId) {
  const aState = state.altarState[areaId];
  if (!aState) return;
  if (offeringId === 'thap-huong') aState.incense = Math.min(9, (aState.incense || 0) + 3);
  if (offeringId === 'dang-hoa') aState.flower = true;
  if (offeringId === 'dang-trai-cay') aState.fruit = true;
  if (offeringId === 'dang-nuoc') aState.water = true;
  if (offeringId === 'thap-nen') aState.candle = true;
  const off = OFFERING_RITUALS.find(o => o.id === offeringId);
  triggerAltarBurst(areaId, off ? off.fxColor : '#fde047', off ? off.comic : 'THÀNH TÂM!');
}

function performSelectedOffering() {
  const sel = OFFERING_RITUALS.find(o => o.id === state.selectedOfferingId) || OFFERING_RITUALS[0];
  const area = getAreaById(state.activeAreaId);

  offeringOverlay.classList.add('hidden');
  state.player.targetNx = area.standNx;
  state.player.targetNy = area.standNy;
  state.player.bowTimer = 1.6;
  state.player.bubbleText = `${sel.icon} ${sel.name}`;
  state.player.bubbleTimer = 3.0;

  state.session.merit += sel.merit;
  applyOfferingVisualToAltar(area.id, sel.id);
  recordActivity('offering', `${sel.icon} ${sel.name}`, area.name, '');

  audio.playBlessingChime();
  showToast(`${sel.icon} Đã hoàn thành ${sel.name} tại ${area.name}! (+${sel.merit} Công Đức)`, 3.2);
  pushFeed(`${sel.icon} Bạn vừa ${sel.name} tại ${area.name}!`);

  sendToNetwork({
    type: 'peer_action',
    actionKind: 'offering',
    nickname: state.session.nickname,
    areaId: area.id,
    areaName: area.name,
    offeringId: sel.id,
    label: sel.name,
    icon: sel.icon,
    bow: true,
    bubble: `${sel.icon} ${sel.name}`
  });
}

function actionWoodfish() {
  if (!state.entered) return;
  audio.unlock();
  audio.playWoodblock(false);
  state.session.woodfishTaps++;
  state.session.merit += 1;
  state.player.bowTimer = 0.28;
  state.woodfishPop = 1.0;
  saveSession();
  updateHUD(true);

  const px = state.player.nx * state.width;
  const py = state.player.ny * state.height;
  spawnPopup(px + (Math.random() - 0.5) * 24, py - 74, 'CÔNG ĐỨC +1!', '#ffe600');
  spawnParticles(px, py - 40, '#fde047', 6);

  sendToNetwork({
    type: 'peer_action',
    actionKind: 'woodfish',
    nickname: state.session.nickname,
    bow: false
  });
}

function triggerBellWave() {
  const bellArea = getAreaById('sam-hoi');
  state.bellSwing = 1.0;
  if (state.bellRings.length >= 8) state.bellRings.shift();
  state.bellRings.push({
    x: bellArea.nx * state.width,
    y: bellArea.ny * state.height - 28,
    r: 16,
    maxR: Math.max(state.width, state.height) * 0.58,
    life: 0,
    maxLife: 1.5
  });
}

function actionRingBell() {
  if (!state.entered) return;
  audio.unlock();
  audio.playTempleBell(false);
  const bellArea = getAreaById('sam-hoi');
  state.player.targetNx = bellArea.standNx;
  state.player.targetNy = bellArea.standNy;
  state.player.bubbleText = '🔔 Boong~';
  state.player.bubbleTimer = 2.2;
  state.session.merit += 3;
  triggerBellWave();
  recordActivity('bell', '🔔 Thỉnh Chuông Chùa', bellArea.name, '');
  spawnPopup(bellArea.nx * state.width, bellArea.ny * state.height - 46, 'BOONG~ TÂM AN!', '#38bdf8');
  showToast('🔔 Tiếng chuông chùa ngân vang khắp sân — chúc lòng bạn thanh thản!', 2.8);

  sendToNetwork({
    type: 'peer_action',
    actionKind: 'bell',
    nickname: state.session.nickname,
    bubble: '🔔 Boong~'
  });
}

function drawRandomFortune() {
  audio.unlock();
  audio.playShakeTube();
  fortuneRank.textContent = '🎋 ĐANG LẮC ỐNG XĂM...';
  fortunePoem.textContent = 'Cọc cọc cọc... chuẩn bị rớt thẻ quẻ!';
  setTimeout(() => {
    const f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    fortuneRank.textContent = f.rank;
    fortunePoem.textContent = f.poem;
    audio.playBlessingChime();
    state.session.merit += 3;
    recordActivity('fortune', `🎋 Xin Quẻ: ${f.rank.replace(/^[^\s]+\s/, '')}`, 'Lầu Chuông & Mõ', '');
    sendToNetwork({
      type: 'peer_action',
      actionKind: 'fortune',
      nickname: state.session.nickname,
      label: f.rank.replace(/^[^\s]+\s/, '')
    });
  }, 420);
}

function openHistoryModal() {
  const s = state.session;
  const createdStr = new Date(s.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  historySessionMeta.textContent = `Phiên ${s.sessionId} • ${s.nickname} • Bắt đầu lúc ${createdStr} • ${s.merit} Công Đức`;

  if (s.activities.length === 0) {
    historyList.innerHTML = `<div class="history-row" style="text-align:center;color:#64748b;">Chưa có nghi thức nào trong phiên này. Hãy thắp hương hoặc cầu nguyện nhé! 🪷</div>`;
  } else {
    historyList.innerHTML = s.activities.map(item => `
      <div class="history-row">
        <div class="history-meta">
          <span>${item.areaName}</span>
          <span>🕒 ${item.time}</span>
        </div>
        <div>${item.label}</div>
        ${item.wish ? `<div class="history-wish">💬 "${item.wish.replace(/</g, '&lt;')}"</div>` : ''}
      </div>
    `).join('');
  }
  historyOverlay.classList.remove('hidden');
}

/* =======================================================================
   6. VISUAL EFFECTS HELPERS (Capped Pools per Performance Guide)
   ======================================================================= */
function spawnParticles(x, y, color, count) {
  const cap = 110;
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= cap) break;
    const ang = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 115;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65,
      r: 2.5 + Math.random() * 3.8,
      color,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.4
    });
  }
}

function spawnPopup(x, y, text, color) {
  if (state.popups.length >= 12) state.popups.shift();
  state.popups.push({
    x,
    y,
    text,
    color: color || '#ffe600',
    life: 0,
    maxLife: 1.25
  });
}

function triggerAltarBurst(areaId, color, comicWord) {
  const area = getAreaById(areaId);
  const ax = area.nx * state.width;
  const ay = area.ny * state.height;
  spawnParticles(ax, ay - 12, color, 20);
  spawnParticles(ax, ay - 12, '#fde047', 12);
  spawnPopup(ax, ay - 48, comicWord, color);
}
