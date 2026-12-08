'use strict';

/* =======================================================================
   6. GAME FLOW & ACTIONS
   ======================================================================= */
function showToast(msg, isGood, duration) {
  statusToast.textContent = msg;
  statusToast.classList.toggle('good', !!isGood);
  statusToast.classList.add('show');
  state.toastTimer = duration || 2.2;
}

function hideToast() {
  statusToast.classList.remove('show');
  state.toastTimer = 0;
}

function updateHUD(force) {
  const diff = DIFFICULTIES[state.diffKey];
  const st = stats[state.diffKey];
  const done = countSolvedTubes(state.tubes);
  const key = `${state.diffKey}|${st.level}|${state.moves}|${done}|${diff.colors}|${st.cleared}|${state.history.length}|${state.hintsLeft}|${state.extraLeft}`;
  if (!force && key === state.lastHudKey) return;
  state.lastHudKey = key;

  hudLevel.textContent = `Màn ${st.level}`;
  hudMoves.textContent = String(state.moves);
  hudDone.textContent = `${done} / ${diff.colors}`;
  hudBest.textContent = `${st.cleared} màn`;

  undoCount.textContent = String(state.history.length);
  hintCount.textContent = String(state.hintsLeft);
  extraCount.textContent = String(state.extraLeft);

  btnUndo.disabled = state.history.length === 0 || !!state.pour || state.mode !== 'playing';
  btnHint.disabled = state.hintsLeft <= 0 || !!state.pour || state.mode !== 'playing';
  btnAddTube.disabled = state.extraLeft <= 0 || !!state.pour || state.mode !== 'playing';
}

function startNewBoard(keepInitial) {
  const diff = DIFFICULTIES[state.diffKey];
  state.pour = null;
  state.selectedIdx = -1;
  state.hintPair = null;
  state.moves = 0;
  state.elapsedSec = 0;
  state.hintsLeft = 3;
  state.extraLeft = 1;
  state.history = [];
  state.particles.length = 0;
  state.bubbles.length = 0;
  state.popups.length = 0;
  hideToast();

  if (keepInitial && state.initialTubes.length > 0) {
    state.tubes = cloneTubes(state.initialTubes);
  } else {
    state.tubes = generateSolvableBoard(diff.colors, diff.empty);
    state.initialTubes = cloneTubes(state.tubes);
  }

  initTubeVisuals();
  computeLayout();
  winOverlay.classList.add('hidden');
  if (state.mode === 'won') state.mode = 'playing';
  updateHUD(true);
}

function setDifficulty(diffKey) {
  if (!DIFFICULTIES[diffKey]) return;
  state.diffKey = diffKey;
  diffPills.forEach(p => p.classList.toggle('active', p.dataset.diff === diffKey));
  audio.playGlassClink(680);
  startNewBoard(false);
}

function spawnParticles(x, y, color, count, speedMul) {
  const cap = 120;
  const sp = speedMul || 1;
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= cap) break;
    const ang = Math.random() * Math.PI * 2;
    const spd = (55 + Math.random() * 145) * sp;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65 * sp,
      r: 2.5 + Math.random() * 4,
      color,
      life: 0,
      maxLife: 0.42 + Math.random() * 0.35
    });
  }
}

function spawnPopup(x, y, text, color) {
  if (state.popups.length >= 10) state.popups.shift();
  state.popups.push({
    x,
    y,
    text,
    color: color || '#ffe600',
    life: 0,
    maxLife: 1.05
  });
}

function spawnBubble(tubeIdx, colorHex) {
  if (state.bubbles.length >= 55) return;
  const slot = state.slots[tubeIdx];
  if (!slot) return;
  const tube = state.tubes[tubeIdx];
  const fillRatio = Math.max(0.12, tube.length / CAPACITY);
  const topY = slot.cy + state.tubeH * 0.48 - fillRatio * (state.tubeH * 0.84);
  state.bubbles.push({
    x: slot.cx + (Math.random() - 0.5) * state.tubeW * 0.52,
    y: topY + 6 + Math.random() * 18,
    vy: -(24 + Math.random() * 34),
    r: 1.8 + Math.random() * 2.8,
    minY: topY + 2,
    color: colorHex || '#ffffff',
    life: 0,
    maxLife: 0.55 + Math.random() * 0.35
  });
}

function beginPour(fromIdx, toIdx) {
  const src = state.tubes[fromIdx];
  const dst = state.tubes[toIdx];
  const amt = getPourAmount(src, dst);
  if (amt <= 0) return false;

  const colorId = src[src.length - 1];
  const srcStartCount = src.length;
  const dstStartCount = dst.length;

  // Save snapshot for Undo before mutating
  state.history.push(cloneTubes(state.tubes));

  const srcSlot = state.slots[fromIdx];
  const dstSlot = state.slots[toIdx];
  // Determine which side to lean from: if source is left of target (or same X and left half), lean right (+1)
  const dir = srcSlot.cx <= dstSlot.cx ? 1 : -1;

  // Pour anchor right above target tube's rim (clamped so it never clips top of canvas)
  const pourX = dstSlot.cx - dir * (state.tubeW * 0.72);
  const pourY = Math.max(state.tubeH * 0.32, dstSlot.cy - state.tubeH * 0.56);

  // Pour duration scales slightly with amount poured (snappy 0.32s–0.52s)
  const pourDur = 0.24 + amt * 0.085;

  state.pour = {
    fromIdx,
    toIdx,
    colorId,
    amt,
    srcStartCount,
    dstStartCount,
    srcStartX: srcSlot.cx,
    srcStartY: srcSlot.cy - 22,
    pourX,
    pourY,
    dir,
    phase: 'move', // 'move' -> 'pouring' -> 'return'
    t: 0,
    moveDur: 0.16,
    pourDur,
    returnDur: 0.16,
    pouredFloat: 0,
    committed: false
  };

  state.selectedIdx = -1;
  state.hintPair = null;
  state.moves++;
  hideToast();
  updateHUD(true);
  return true;
}

function commitPourLogicalState(p) {
  if (p.committed) return;
  p.committed = true;
  const src = state.tubes[p.fromIdx];
  const dst = state.tubes[p.toIdx];
  for (let k = 0; k < p.amt; k++) {
    if (src.length > 0 && dst.length < CAPACITY) {
      dst.push(src.pop());
    }
  }
  // Check if target tube just became solved!
  if (isTubeSolved(dst)) {
    const vis = state.tubeVis[p.toIdx];
    if (vis) {
      vis.corkPop = 0.01;
      vis.doneGlow = 1;
    }
    const slot = state.slots[p.toIdx];
    const col = LIQUID_COLORS[dst[0]];
    audio.playTubeComplete();
    if (slot) {
      spawnParticles(slot.cx, slot.cy - state.tubeH * 0.45, col.light, 22, 1.25);
      spawnParticles(slot.cx, slot.cy - state.tubeH * 0.45, '#fde047', 14, 1.1);
      const word = TUBE_DONE_WORDS[Math.floor(Math.random() * TUBE_DONE_WORDS.length)];
      spawnPopup(slot.cx, slot.cy - state.tubeH * 0.62, word, '#ffe600');
    }
  }
  updateHUD(true);
}

function checkPostMoveState() {
  if (isBoardSolved(state.tubes)) {
    handleWin();
    return;
  }
  if (!hasAnyValidMove(state.tubes)) {
    audio.playError();
    showToast('Hết đường rót rồi! Bấm Hoàn Tác (Z), +1 Bình (E) hoặc Xếp Lại (R) nhé!', false, 4.5);
  }
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function handleWin() {
  state.mode = 'won';
  state.selectedIdx = -1;
  state.hintPair = null;

  const diff = DIFFICULTIES[state.diffKey];
  const st = stats[state.diffKey];
  const clearedLevel = st.level;
  st.cleared++;
  st.level++;
  saveStats();
  updateHUD(true);

  audio.playWinFanfare();

  // Confetti burst across canvas
  for (let i = 0; i < 5; i++) {
    const cx = state.width * (0.18 + i * 0.16);
    const cy = state.height * 0.38;
    const col = LIQUID_COLORS[i % LIQUID_COLORS.length].base;
    spawnParticles(cx, cy, col, 18, 1.35);
  }

  const stars = state.moves <= diff.parMoves ? '⭐⭐⭐' : (state.moves <= diff.parMoves + 12 ? '⭐⭐' : '⭐');
  winRibbon.textContent = `HOÀN THÀNH MÀN ${clearedLevel} (${diff.label.toUpperCase()})!`;
  winTitle.textContent = `THÁNH PHA CHẾ MÀN ${clearedLevel}!`;
  winJoke.textContent = WIN_JOKES[Math.floor(Math.random() * WIN_JOKES.length)];
  winMoves.textContent = String(state.moves);
  winTime.textContent = formatTime(state.elapsedSec);
  winStars.textContent = stars;

  setTimeout(() => {
    if (state.mode === 'won') {
      winOverlay.classList.remove('hidden');
    }
  }, 420);
}

function handleTubeClick(idx) {
  if (state.mode !== 'playing') return;
  if (idx < 0 || idx >= state.tubes.length) return;
  if (state.pour) return; // Wait for snappy pour animation to finish

  audio.unlock();
  const clickedTube = state.tubes[idx];
  const vis = state.tubeVis[idx];

  // No tube selected yet
  if (state.selectedIdx === -1) {
    if (clickedTube.length === 0) {
      if (vis) vis.shake = 0.25;
      audio.playError();
      showToast('Ống này đang rỗng, chọn ống có nước trước nhé!', false, 1.6);
      return;
    }
    if (isTubeSolved(clickedTube)) {
      if (vis) vis.shake = 0.22;
      audio.playGlassClink(1080);
      showToast('Ống này đã đầy 1 màu chuẩn đét rồi!', true, 1.6);
      return;
    }
    state.selectedIdx = idx;
    audio.playGlassClink(820);
    return;
  }

  // Clicked same tube => put it back down
  if (state.selectedIdx === idx) {
    state.selectedIdx = -1;
    audio.playPutDown();
    return;
  }

  // Attempt to pour from selectedIdx -> idx
  if (canPour(state.tubes[state.selectedIdx], clickedTube)) {
    beginPour(state.selectedIdx, idx);
  } else {
    // Invalid target: shake target + gentle error sound + deselect
    if (vis) vis.shake = 0.34;
    audio.playError();
    if (clickedTube.length >= CAPACITY) {
      showToast('Ống này đầy nước rồi, không rót thêm được!', false, 1.8);
    } else {
      showToast('Màu trên cùng không khớp! Chỉ rót được cùng màu nhé!', false, 1.8);
    }
    state.selectedIdx = -1;
  }
}

function actionUndo() {
  if (state.mode !== 'playing' || state.pour || state.history.length === 0) return;
  audio.unlock();
  state.tubes = state.history.pop();
  state.selectedIdx = -1;
  state.hintPair = null;
  state.moves = Math.max(0, state.moves - 1);
  initTubeVisuals();
  computeLayout();
  audio.playPutDown();
  hideToast();
  updateHUD(true);
}

function actionHint() {
  if (state.mode !== 'playing' || state.pour || state.hintsLeft <= 0) return;
  audio.unlock();
  const mv = findSolutionFirstMove(state.tubes, 9000);
  if (!mv) {
    audio.playError();
    showToast('Bàn này bị kẹt rồi! Bấm Hoàn Tác (Z) hoặc +1 Bình (E) để gỡ nhé!', false, 3.0);
    return;
  }
  state.hintsLeft--;
  state.selectedIdx = -1;
  state.hintPair = { from: mv.from, to: mv.to, timer: 4.0 };
  audio.playGlassClink(980);
  showToast(`💡 Gợi ý: Rót từ bình số ${mv.from + 1} sang bình số ${mv.to + 1}!`, true, 3.2);
  updateHUD(true);
}

function actionAddTube() {
  if (state.mode !== 'playing' || state.pour || state.extraLeft <= 0) return;
  audio.unlock();
  state.extraLeft--;
  state.tubes.push([]);
  // Keep the unlocked extra tube available even if player undoes earlier moves
  for (let i = 0; i < state.history.length; i++) {
    state.history[i].push([]);
  }
  state.tubeVis.push({ lift: 0, shake: 0, waveAmp: 0, corkPop: 0, doneGlow: 0 });
  state.selectedIdx = -1;
  state.hintPair = null;
  computeLayout();
  audio.playTubeComplete();
  const lastSlot = state.slots[state.slots.length - 1];
  if (lastSlot) {
    spawnParticles(lastSlot.cx, lastSlot.cy, '#7ee6ff', 18, 1.0);
    spawnPopup(lastSlot.cx, lastSlot.cy - state.tubeH * 0.55, '+1 BÌNH!', '#38bdf8');
  }
  showToast('🧪 Đã tiếp viện thêm 1 ống nghiệm rỗng!', true, 2.2);
  updateHUD(true);
}
