'use strict';

/* =======================================================================
   8. 60FPS UPDATE LOOP (Clamped Delta-Time + Anti-Freeze)
   ======================================================================= */
function isAnyModalOpen() {
  return (
    !profileOverlay.classList.contains('hidden') ||
    !prayerOverlay.classList.contains('hidden') ||
    !offeringOverlay.classList.contains('hidden') ||
    !fortuneOverlay.classList.contains('hidden') ||
    !historyOverlay.classList.contains('hidden')
  );
}

function update(dt) {
  state.time += dt;

  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) hideToast();
  }

  if (state.bellSwing > 0) state.bellSwing = Math.max(0, state.bellSwing - dt * 0.75);
  if (state.woodfishPop > 0) state.woodfishPop = Math.max(0, state.woodfishPop - dt * 5.2);
  if (state.dogExcited > 0) state.dogExcited = Math.max(0, state.dogExcited - dt);
  if (state.catExcited > 0) state.catExcited = Math.max(0, state.catExcited - dt);
  if (state.pondSplash > 0) state.pondSplash = Math.max(0, state.pondSplash - dt * 1.4);

  // Playful pigeons flutter slightly if player walks close!
  for (let i = 0; i < state.pigeons.length; i++) {
    const pg = state.pigeons[i];
    if (pg.hop > 0) {
      pg.hop = Math.max(0, pg.hop - dt * 2.2);
      pg.nx = Math.max(0.28, Math.min(0.68, pg.nx + pg.vx * dt));
      pg.ny = Math.max(0.64, Math.min(0.86, pg.ny + pg.vy * dt));
    } else {
      const dPlayer = Math.hypot(state.player.nx - pg.nx, state.player.ny - pg.ny);
      if (dPlayer < 0.085) {
        pg.hop = 1;
        const ang = Math.atan2(pg.ny - state.player.ny, pg.nx - state.player.nx);
        pg.vx = Math.cos(ang) * 0.18;
        pg.vy = Math.sin(ang) * 0.14;
        pg.facing = pg.vx >= 0 ? 1 : -1;
      }
    }
  }

  // Local Player Keyboard + Click-to-Walk Movement
  const p = state.player;
  let movedThisFrame = false;

  if (state.entered && !isAnyModalOpen()) {
    let kx = 0;
    let ky = 0;
    if (state.keys.KeyA || state.keys.ArrowLeft) kx -= 1;
    if (state.keys.KeyD || state.keys.ArrowRight) kx += 1;
    if (state.keys.KeyW || state.keys.ArrowUp) ky -= 1;
    if (state.keys.KeyS || state.keys.ArrowDown) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      const speed = 0.28;
      p.nx = Math.max(0.06, Math.min(0.94, p.nx + (kx / len) * speed * dt));
      p.ny = Math.max(0.53, Math.min(0.90, p.ny + (ky / len) * speed * dt));
      p.targetNx = p.nx;
      p.targetNy = p.ny;
      if (kx !== 0) p.facing = kx > 0 ? 1 : -1;
      p.walkPhase += dt * 13;
      movedThisFrame = true;
    } else {
      const dx = p.targetNx - p.nx;
      const dy = p.targetNy - p.ny;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.005) {
        const step = Math.min(dist, 0.30 * dt);
        p.nx += (dx / dist) * step;
        p.ny += (dy / dist) * step;
        if (Math.abs(dx) > 0.003) p.facing = dx > 0 ? 1 : -1;
        p.walkPhase += dt * 13;
        movedThisFrame = true;
      }
    }
  }

  if (p.bowTimer > 0) p.bowTimer = Math.max(0, p.bowTimer - dt);
  if (p.bubbleTimer > 0) p.bubbleTimer = Math.max(0, p.bubbleTimer - dt);

  // Throttled 10Hz P2P position broadcast while walking
  const nowMs = performance.now();
  if (movedThisFrame && nowMs - net.lastPosSent > 100) {
    net.lastPosSent = nowMs;
    sendToNetwork({
      type: 'peer_move',
      id: net.myPeerId,
      nickname: state.session.nickname,
      avatarId: state.session.avatarId,
      nx: Number(p.nx.toFixed(4)),
      ny: Number(p.ny.toFixed(4)),
      facing: p.facing
    });
  }

  // Smoothly interpolate all Remote Online Pilgrims
  state.remotePeers.forEach(rp => {
    const dx = rp.targetNx - rp.nx;
    const dy = rp.targetNy - rp.ny;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.003) {
      rp.nx += dx * Math.min(1, dt * 8.5);
      rp.ny += dy * Math.min(1, dt * 8.5);
      rp.walkPhase += dt * 12;
    }
    if (rp.bowTimer > 0) rp.bowTimer = Math.max(0, rp.bowTimer - dt);
    if (rp.bubbleTimer > 0) rp.bubbleTimer = Math.max(0, rp.bubbleTimer - dt);
  });

  // Update gentle wandering NPCs
  if (state.showNpcs) {
    for (let i = 0; i < state.npcs.length; i++) {
      const npc = state.npcs[i];
      const dx = npc.targetNx - npc.nx;
      const dy = npc.targetNy - npc.ny;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.008) {
        const step = Math.min(dist, 0.11 * dt);
        npc.nx += (dx / dist) * step;
        npc.ny += (dy / dist) * step;
        if (Math.abs(dx) > 0.003) npc.facing = dx > 0 ? 1 : -1;
        npc.walkPhase += dt * 9;
      } else {
        npc.waitTimer -= dt;
        if (npc.waitTimer <= 0) {
          if (Math.random() < 0.55) {
            const area = TEMPLE_AREAS[Math.floor(Math.random() * TEMPLE_AREAS.length)];
            npc.targetNx = Math.max(0.08, Math.min(0.92, area.standNx + (Math.random() - 0.5) * 0.10));
            npc.targetNy = Math.max(0.51, Math.min(0.86, area.standNy + (Math.random() - 0.5) * 0.08));
            npc.bowTimer = 1.1;
          } else {
            npc.targetNx = 0.14 + Math.random() * 0.72;
            npc.targetNy = 0.54 + Math.random() * 0.30;
          }
          npc.waitTimer = 3.5 + Math.random() * 5.0;
        }
      }
      if (npc.bowTimer > 0) npc.bowTimer = Math.max(0, npc.bowTimer - dt);
    }
  }

  // Spawn soft incense smoke wisps from lit altars
  if (state.smoke.length < 48 && Math.random() < dt * 11) {
    const area = TEMPLE_AREAS[Math.floor(Math.random() * 3)]; // first 3 altars have incense
    const aSt = state.altarState[area.id];
    if (aSt && aSt.incense > 0) {
      state.smoke.push({
        x: area.nx * state.width + (Math.random() - 0.5) * 14,
        y: area.ny * state.height - 6,
        vx: (Math.random() - 0.5) * 10,
        vy: -(16 + Math.random() * 14),
        r: 3 + Math.random() * 3.5,
        life: 0,
        maxLife: 1.5 + Math.random() * 0.9
      });
    }
  }

  // Update smoke, petals, bell rings, particles, popups
  for (let i = state.smoke.length - 1; i >= 0; i--) {
    const sm = state.smoke[i];
    sm.life += dt;
    sm.x += (sm.vx + Math.sin(state.time * 2.5 + i) * 6) * dt;
    sm.y += sm.vy * dt;
    sm.r += dt * 3.5;
    if (sm.life >= sm.maxLife) state.smoke.splice(i, 1);
  }

  for (let i = 0; i < state.petals.length; i++) {
    const pt = state.petals[i];
    pt.nx += (pt.vx + Math.sin(state.time + pt.phase) * 0.006) * dt;
    pt.ny += pt.vy * dt;
    if (pt.nx > 1.04) pt.nx = -0.04;
    if (pt.ny > 1.04) { pt.ny = -0.04; pt.nx = Math.random(); }
  }

  for (let i = state.bellRings.length - 1; i >= 0; i--) {
    const br = state.bellRings[i];
    br.life += dt;
    br.r = 14 + (br.life / br.maxLife) * br.maxR;
    if (br.life >= br.maxLife) state.bellRings.splice(i, 1);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life += dt;
    pt.vy += 260 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life >= pt.maxLife) state.particles.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life += dt;
    if (pop.life >= pop.maxLife) state.popups.splice(i, 1);
  }

  // Update HUD area name if player walked near an altar
  const near = getNearestArea(p.nx, p.ny);
  if (near) state.activeAreaId = near.id;
  updateHUD(false);
}

let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  try {
    update(dt);
    render();
  } catch (err) {
    console.error(err);
  }
}

/* =======================================================================
   9. CANVAS POINTER & KEYBOARD EVENTS (e.code Safe)
   ======================================================================= */
function hitTestArea(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const sc = getWorldScale();
  for (let i = 0; i < TEMPLE_AREAS.length; i++) {
    const a = TEMPLE_AREAS[i];
    const ax = a.nx * state.width;
    const ay = a.ny * state.height;
    const rx = (a.id === 'tam-bao' ? 118 : 68) * sc;
    const ry = (a.id === 'tam-bao' ? 84 : 64) * sc;
    if (Math.abs(x - ax) <= rx && Math.abs(y - ay) <= ry) {
      return a;
    }
  }
  return null;
}

function hitTestProp(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const sc = getWorldScale();
  const w = state.width;
  const h = state.height;
  const props = [
    { id: 'dog',  cx: w * 0.68,  cy: h * 0.85, rx: 32 * sc, ry: 24 * sc },
    { id: 'cat',  cx: w * 0.915, cy: h * 0.63, rx: 30 * sc, ry: 34 * sc },
    { id: 'pond', cx: w * 0.86,  cy: h * 0.84, rx: 52 * sc, ry: 30 * sc },
    { id: 'sign', cx: w * 0.065, cy: h * 0.62, rx: 30 * sc, ry: 30 * sc }
  ];
  for (let i = 0; i < props.length; i++) {
    const pr = props[i];
    if (Math.abs(x - pr.cx) <= pr.rx && Math.abs(y - pr.cy) <= pr.ry) {
      return pr.id;
    }
  }
  return null;
}

function handlePropClick(propId) {
  const w = state.width;
  const h = state.height;
  if (propId === 'dog') {
    state.dogExcited = 1.6;
    audio.playWoodblock(false);
    spawnParticles(w * 0.68, h * 0.82, '#f472b6', 10);
    spawnPopup(w * 0.68, h * 0.78, 'GÂU! CÓ LỘC!', '#fde047');
    showToast('🐶 Cậu Vàng vẫy đuôi mừng rối rít: "Gâu gâu! Chúc thí chủ phát tài!"', 2.8);
  } else if (propId === 'cat') {
    state.catExcited = 1.6;
    state.session.merit += 1;
    saveSession();
    updateHUD(true);
    audio.playBlessingChime();
    spawnParticles(w * 0.915, h * 0.58, '#fde047', 12);
    spawnPopup(w * 0.915, h * 0.55, 'MEO~ +1 LỘC!', '#fde047');
    showToast('🐱 Mèo Thần Tài vẫy tay lia lịa: "Meo~ Chúc ví lúc nào cũng rủng rỉnh!"', 2.8);
  } else if (propId === 'pond') {
    state.pondSplash = 1.0;
    audio.playWoodblock(false);
    spawnParticles(w * 0.86, h * 0.82, '#7dd3fc', 14);
    spawnPopup(w * 0.86, h * 0.76, 'KOI MỪNG LỘC!', '#38bdf8');
    showToast('🐟 Đàn Cá Koi & Cụ Rùa kính râm bơi vòng tròn chúc bạn may mắn!', 2.8);
  } else if (propId === 'sign') {
    audio.playWoodblock(false);
    const tip = FUNNY_SIGN_TIPS[state.signIdx % FUNNY_SIGN_TIPS.length];
    state.signIdx++;
    spawnPopup(w * 0.09, h * 0.54, 'HỢP LÝ!', '#ffe600');
    showToast(tip, 4.0);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (!state.entered || isAnyModalOpen()) return;
  audio.unlock();
  const propId = hitTestProp(e.clientX, e.clientY);
  if (propId) {
    handlePropClick(propId);
    return;
  }
  const area = hitTestArea(e.clientX, e.clientY);
  if (area) {
    state.activeAreaId = area.id;
    state.player.targetNx = area.standNx;
    state.player.targetNy = area.standNy;
    if (area.id === 'sam-hoi') {
      actionRingBell();
    } else {
      audio.playWoodblock();
      openPrayerModal(area.id);
    }
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const nx = (e.clientX - rect.left) / state.width;
  const ny = (e.clientY - rect.top) / state.height;
  state.player.targetNx = Math.max(0.06, Math.min(0.94, nx));
  state.player.targetNy = Math.max(0.53, Math.min(0.90, ny));
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const propId = hitTestProp(e.clientX, e.clientY);
  state.hoverPropId = propId;
  const area = propId ? null : hitTestArea(e.clientX, e.clientY);
  state.hoverAreaId = area ? area.id : null;
});

canvas.addEventListener('pointerleave', () => {
  state.hoverAreaId = null;
  state.hoverPropId = null;
});

window.addEventListener('keydown', (e) => {
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.code === 'Escape') {
      document.activeElement.blur();
    }
    return;
  }

  if (e.code === 'KeyM') {
    const on = audio.toggle();
    soundIcon.textContent = on ? '🔊' : '🔇';
    btnSound.classList.toggle('muted', !on);
    return;
  }

  if (e.code === 'Escape') {
    if (state.entered) {
      profileOverlay.classList.add('hidden');
      prayerOverlay.classList.add('hidden');
      offeringOverlay.classList.add('hidden');
      fortuneOverlay.classList.add('hidden');
      historyOverlay.classList.add('hidden');
    }
    return;
  }

  if (!state.entered || isAnyModalOpen()) return;

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  state.keys[e.code] = true;

  if (e.code === 'Space' && !e.repeat) actionWoodfish();
  if (e.code === 'KeyB' && !e.repeat) actionRingBell();
  if (e.code === 'KeyP' && !e.repeat) openPrayerModal(state.activeAreaId);
  if (e.code === 'KeyO' && !e.repeat) openOfferingModal(state.activeAreaId);
  if (e.code === 'KeyQ' && !e.repeat) {
    fortuneOverlay.classList.remove('hidden');
    drawRandomFortune();
  }
  if (e.code === 'KeyH' && !e.repeat) openHistoryModal();
});

window.addEventListener('keyup', (e) => {
  state.keys[e.code] = false;
});

/* =======================================================================
   10. BUTTON BINDINGS & INITIALIZATION
   ======================================================================= */
btnProfile.addEventListener('click', () => {
  audio.playWoodblock();
  openProfileModal(state.entered);
});

btnCloseProfile.addEventListener('click', () => {
  profileOverlay.classList.add('hidden');
});

btnRandomProfile.addEventListener('click', () => {
  audio.playWoodblock();
  state.draftAvatarId = generateRandomAvatarId();
  nicknameInput.value = generateRandomNickname();
  renderAvatarPicker();
});

btnEnterTemple.addEventListener('click', confirmProfileAndEnter);

btnInvite.addEventListener('click', () => {
  audio.playWoodblock();
  const url = `${window.location.origin}${window.location.pathname}?chua=${state.templeId}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      showToast('🔗 Đã chép link sảnh chùa! Gửi cho bạn bè vào lễ cùng nhé!', 2.8);
    }).catch(() => {
      showToast('🔗 Link sảnh: ' + url, 3.2);
    });
  } else {
    showToast('🔗 Link sảnh: ' + url, 3.2);
  }
});

btnNpcToggle.addEventListener('click', () => {
  audio.playWoodblock();
  state.showNpcs = !state.showNpcs;
  npcStateTxt.textContent = state.showNpcs ? 'Bật' : 'Tắt';
});

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  btnSound.classList.toggle('muted', !on);
});

// Bottom toolbar actions
btnOpenPrayer.addEventListener('click', () => {
  audio.playWoodblock();
  openPrayerModal(state.activeAreaId);
});
btnClosePrayer.addEventListener('click', () => prayerOverlay.classList.add('hidden'));
btnConfirmPrayer.addEventListener('click', performSelectedPrayer);

btnOpenOffering.addEventListener('click', () => {
  audio.playWoodblock();
  openOfferingModal(state.activeAreaId);
});
btnCloseOffering.addEventListener('click', () => offeringOverlay.classList.add('hidden'));
btnConfirmOffering.addEventListener('click', performSelectedOffering);

btnWoodfish.addEventListener('click', actionWoodfish);
btnBell.addEventListener('click', actionRingBell);

btnFortune.addEventListener('click', () => {
  fortuneOverlay.classList.remove('hidden');
  drawRandomFortune();
});
btnDrawFortune.addEventListener('click', drawRandomFortune);
btnCloseFortune.addEventListener('click', () => fortuneOverlay.classList.add('hidden'));
btnDoneFortune.addEventListener('click', () => fortuneOverlay.classList.add('hidden'));

btnHistory.addEventListener('click', () => {
  audio.playWoodblock();
  openHistoryModal();
});
btnCloseHistory.addEventListener('click', () => historyOverlay.classList.add('hidden'));
btnCloseHistory2.addEventListener('click', () => historyOverlay.classList.add('hidden'));
btnResetSession.addEventListener('click', () => {
  audio.playWoodblock();
  state.session = createFreshSession();
  saveSession();
  updateHUD(true);
  sendToNetwork({ type: 'peer_profile', peer: getMyPublicPayload() });
  openHistoryModal();
  showToast(`✨ Đã tạo phiên mới: ${state.session.nickname}!`, 2.5);
});

window.addEventListener('resize', resizeCanvas);
window.addEventListener('beforeunload', cleanupP2P);

// Boot up
renderHallPills();
resizeCanvas();
updateHUD(true);
openProfileModal(false);
requestAnimationFrame(loop);
