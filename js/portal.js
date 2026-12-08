'use strict';

/* =======================================================================
   3. RENDERING, FILTERING & SEARCH
   ======================================================================= */
const gamesGrid = document.getElementById('gamesGrid');
const filterTabs = Array.from(document.querySelectorAll('.tab-btn'));
const searchInput = document.getElementById('searchInput');
const btnRandom = document.getElementById('btnRandom');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundText = document.getElementById('soundText');
const totalGamesCount = document.getElementById('totalGamesCount');
const onlineTotalCount = document.getElementById('onlineTotalCount');
const onlineTotalPill = document.getElementById('onlineTotalPill');

let currentFilter = 'all';
let searchQuery = '';
let isSpinning = false;
let livePlayerCounts = {};
let lastTotalOnline = 1;

totalGamesCount.textContent = GAMES.length;

function normalizeText(str) {
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function renderGames() {
  const q = normalizeText(searchQuery.trim());

  const filtered = GAMES.filter(game => {
    const matchCat = currentFilter === 'all' || game.category === currentFilter;
    if (!matchCat) return false;
    if (!q) return true;
    const haystack = normalizeText(game.title + ' ' + game.description + ' ' + game.categoryLabel);
    return haystack.includes(q);
  });

  if (filtered.length === 0) {
    gamesGrid.innerHTML = `
      <div class="empty-state">
        😢 Không tìm thấy trò chơi nào khớp với "${searchQuery.replace(/</g, '&lt;')}"
      </div>
    `;
    return;
  }

  let html = '';
  filtered.forEach((game, index) => {
    const playingCount = livePlayerCounts[game.id] || 0;
    const activeCls = playingCount > 0 ? ' is-active' : '';
    html += `
      <article class="game-card" data-game-id="${game.id}" style="animation-delay:${index * 55}ms">
        <a href="${game.url}" class="thumb-wrap" aria-label="Chơi ${game.title}">
          <span class="ribbon-badge ${game.badge.className}">${game.badge.text}</span>
          <span class="players-badge${activeCls}" data-players-for="${game.id}">
            <span class="live-dot" aria-hidden="true"></span>
            <span><span class="players-num">${playingCount}</span> đang chơi</span>
          </span>
          ${game.thumbnailSVG}
        </a>
        <div class="card-body">
          <h2 class="card-title">${game.title}</h2>
          <div class="badge-row">
            <span class="mini-badge badge-cat">${game.categoryLabel}</span>
            <span class="mini-badge badge-ctrl">🎮 ${game.controls}</span>
          </div>
          <p class="card-desc">${game.description}</p>
          <a href="${game.url}" class="glossy-btn play-cta ${game.ctaClass} soft-shadow">
            CHƠI NGAY ▶
          </a>
        </div>
      </article>
    `;
  });

  gamesGrid.innerHTML = html;

  // Bind retro audio feedback to cards and launch buttons
  gamesGrid.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('mouseenter', () => audio.playHover());
  });
  gamesGrid.querySelectorAll('.play-cta, .thumb-wrap').forEach(link => {
    link.addEventListener('click', () => audio.playLaunch());
  });
}

/* =======================================================================
   4. INTERACTIVE EVENTS (FILTERS, SEARCH, RANDOM ROULETTE, SOUND)
   ======================================================================= */
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    if (isSpinning) return;
    audio.playClick();
    currentFilter = tab.dataset.filter;
    filterTabs.forEach(t => t.classList.toggle('active', t === tab));
    renderGames();
  });
  tab.addEventListener('mouseenter', () => audio.playHover());
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderGames();
});

// Random Game Roulette: briefly highlights/spins through cards then launches
btnRandom.addEventListener('click', () => {
  if (isSpinning) return;
  audio.unlock();

  // Reset filter & search so all games participate in the roulette
  if (currentFilter !== 'all' || searchQuery !== '') {
    currentFilter = 'all';
    searchQuery = '';
    searchInput.value = '';
    filterTabs.forEach(t => t.classList.toggle('active', t.dataset.filter === 'all'));
    renderGames();
  }

  const cards = Array.from(gamesGrid.querySelectorAll('.game-card'));
  if (cards.length === 0) return;

  isSpinning = true;
  const winnerIndex = Math.floor(Math.random() * GAMES.length);
  const totalSteps = 9 + winnerIndex;
  let step = 0;

  function spinStep() {
    cards.forEach(c => c.classList.remove('spin-highlight'));
    const idx = step % cards.length;
    cards[idx].classList.add('spin-highlight');
    audio.playSpinTick(step);

    if (step >= totalSteps) {
      audio.playLaunch();
      setTimeout(() => {
        isSpinning = false;
        window.location.href = GAMES[winnerIndex].url;
      }, 340);
      return;
    }

    step++;
    const delay = 85 + step * 18;
    setTimeout(spinStep, delay);
  }

  spinStep();
});
btnRandom.addEventListener('mouseenter', () => audio.playHover());

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundText.textContent = on ? 'Âm thanh' : 'Đã tắt';
  btnSound.classList.toggle('muted', !on);
});

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

function updatePresenceUI(snapshot) {
  if (!snapshot) return;
  livePlayerCounts = snapshot.counts || {};
  const total = Math.max(1, snapshot.total || 1);
  if (total !== lastTotalOnline) {
    lastTotalOnline = total;
    onlineTotalCount.textContent = total.toLocaleString('vi-VN');
  }
  onlineTotalPill.title = snapshot.mode === 'p2p'
    ? 'Số người đang online (Đồng bộ realtime P2P toàn sảnh)'
    : 'Số người đang online (Đồng bộ tab trình duyệt)';

  const badges = gamesGrid.querySelectorAll('.players-badge[data-players-for]');
  badges.forEach(badge => {
    const gid = badge.dataset.playersFor;
    const count = livePlayerCounts[gid] || 0;
    const numEl = badge.querySelector('.players-num');
    const nextText = String(count);
    if (numEl && numEl.textContent !== nextText) {
      numEl.textContent = nextText;
    }
    badge.classList.toggle('is-active', count > 0);
  });
}

// Initial render
renderGames();

// Start realtime lobby presence tracking
if (window.KhoGamePresence && typeof window.KhoGamePresence.start === 'function') {
  window.KhoGamePresence.start({
    gameId: 'lobby',
    onUpdate: updatePresenceUI
  });
}
