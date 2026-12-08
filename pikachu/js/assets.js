'use strict';

/* =======================================================================
   2. AUTO-DISCOVER ALL PHOTOS IN ../images/ + FALLBACK POKEMON ICONS
   Works automatically on local dev servers, GitHub Pages, and file://
   without editing code when new images (user_18, user_19, ...) are added!
   ======================================================================= */
const PHOTO_PALETTE = [
  { bg: '#fce7f3', border: '#ec4899' },
  { bg: '#cffafe', border: '#06b6d4' },
  { bg: '#dcfce7', border: '#16a34a' },
  { bg: '#fef3c7', border: '#f59e0b' },
  { bg: '#dbeafe', border: '#2563eb' },
  { bg: '#fee2e2', border: '#ef4444' },
  { bg: '#f3e8ff', border: '#9333ea' },
  { bg: '#ccfbf1', border: '#0d9488' },
  { bg: '#ffedd5', border: '#ea580c' },
  { bg: '#fae8ff', border: '#d946ef' },
  { bg: '#ecfccb', border: '#65a30d' },
  { bg: '#e0e7ff', border: '#4f46e5' },
  { bg: '#fef9c3', border: '#ca8a04' },
  { bg: '#e0f2fe', border: '#0284c7' },
  { bg: '#ffe4e6', border: '#e11d48' },
  { bg: '#d1fae5', border: '#059669' },
  { bg: '#ede9fe', border: '#7c3aed' },
  { bg: '#ffedd5', border: '#f97316' },
  { bg: '#cffafe', border: '#0891b2' },
  { bg: '#fce7f3', border: '#db2777' }
];

// Optional framing tweaks for specific early portraits; all new photos default cleanly to 'center 28%'
const CUSTOM_OBJECT_POS = {
  'user_1.png': '70% center',
  'user_6.jpg': 'center 38%',
  'user_9.jpg': 'center 45%'
};

const POKEMON_ICONS = [
  // 1. Electric Yellow Mouse (Pikachu)
  { bg: '#fef08a', svg: `<svg viewBox="0 0 48 48"><polygon points="10,20 4,4 18,14" fill="#facc15" stroke="#1b2438" stroke-width="2.4"/><polygon points="4,4 9,10 12,8" fill="#1b2438"/><polygon points="38,20 44,4 30,14" fill="#facc15" stroke="#1b2438" stroke-width="2.4"/><polygon points="44,4 39,10 36,8" fill="#1b2438"/><circle cx="24" cy="28" r="15" fill="#fde047" stroke="#1b2438" stroke-width="2.6"/><circle cx="18" cy="25" r="2.5" fill="#1b2438"/><circle cx="30" cy="25" r="2.5" fill="#1b2438"/><circle cx="13" cy="31" r="3.6" fill="#ef4444"/><circle cx="35" cy="31" r="3.6" fill="#ef4444"/><path d="M21 31 Q24 34 27 31" fill="none" stroke="#1b2438" stroke-width="2.2" stroke-linecap="round"/></svg>` },
  // 2. Fire Lizard (Charmander)
  { bg: '#fed7aa', svg: `<svg viewBox="0 0 48 48"><path d="M36 36 Q44 28 40 18 Q46 22 44 12 Q36 18 35 28" fill="#ef4444" stroke="#1b2438" stroke-width="2"/><circle cx="22" cy="26" r="14" fill="#fb923c" stroke="#1b2438" stroke-width="2.6"/><ellipse cx="22" cy="32" rx="9" ry="7" fill="#fef08a"/><circle cx="16" cy="22" r="2.6" fill="#1b2438"/><circle cx="28" cy="22" r="2.6" fill="#1b2438"/><path d="M17 29 Q22 33 27 29" fill="none" stroke="#1b2438" stroke-width="2.2" stroke-linecap="round"/></svg>` },
  // 3. Water Turtle (Squirtle)
  { bg: '#bae6fd', svg: `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="32" rx="14" ry="10" fill="#b45309" stroke="#1b2438" stroke-width="2.5"/><circle cx="24" cy="21" r="12" fill="#38bdf8" stroke="#1b2438" stroke-width="2.6"/><circle cx="19" cy="19" r="2.4" fill="#1b2438"/><circle cx="29" cy="19" r="2.4" fill="#1b2438"/><path d="M19 25 Q24 28 29 25" fill="none" stroke="#1b2438" stroke-width="2.2" stroke-linecap="round"/></svg>` },
  // 4. Leaf Bulb Dino (Bulbasaur)
  { bg: '#bbf7d0', svg: `<svg viewBox="0 0 48 48"><path d="M14 22 Q24 4 34 22 Z" fill="#16a34a" stroke="#1b2438" stroke-width="2.4"/><ellipse cx="24" cy="30" rx="15" ry="12" fill="#4ade80" stroke="#1b2438" stroke-width="2.6"/><circle cx="17" cy="28" r="2.6" fill="#dc2626"/><circle cx="31" cy="28" r="2.6" fill="#dc2626"/><path d="M18 34 Q24 37 30 34" fill="none" stroke="#1b2438" stroke-width="2.2" stroke-linecap="round"/></svg>` },
  // 5. Pink Singing Puff (Jigglypuff)
  { bg: '#fbcfe8', svg: `<svg viewBox="0 0 48 48"><polygon points="10,18 9,8 19,13" fill="#f472b6" stroke="#1b2438" stroke-width="2.4"/><polygon points="38,18 39,8 29,13" fill="#f472b6" stroke="#1b2438" stroke-width="2.4"/><circle cx="24" cy="27" r="15" fill="#f9a8d4" stroke="#1b2438" stroke-width="2.6"/><circle cx="17" cy="26" r="4.2" fill="#0d9488" stroke="#1b2438" stroke-width="1.8"/><circle cx="31" cy="26" r="4.2" fill="#0d9488" stroke="#1b2438" stroke-width="1.8"/><circle cx="16" cy="24.5" r="1.4" fill="#fff"/><circle cx="30" cy="24.5" r="1.4" fill="#fff"/><path d="M21 16 Q24 11 27 16" fill="none" stroke="#1b2438" stroke-width="2.2"/></svg>` },
  // 6. Sleepy Blue Bear (Snorlax)
  { bg: '#cbd5e1', svg: `<svg viewBox="0 0 48 48"><polygon points="12,18 10,8 20,13" fill="#0f766e" stroke="#1b2438" stroke-width="2.4"/><polygon points="36,18 38,8 28,13" fill="#0f766e" stroke="#1b2438" stroke-width="2.4"/><circle cx="24" cy="27" r="15" fill="#115e59" stroke="#1b2438" stroke-width="2.6"/><ellipse cx="24" cy="30" rx="11" ry="9" fill="#fef3c7"/><path d="M16 26 L21 26 M27 26 L32 26" stroke="#1b2438" stroke-width="2.5" stroke-linecap="round"/><path d="M20 33 Q24 36 28 33" fill="none" stroke="#1b2438" stroke-width="2.2"/></svg>` },
  // 7. Purple Grinning Ghost (Gengar)
  { bg: '#e9d5ff', svg: `<svg viewBox="0 0 48 48"><path d="M9 38 L12 16 L18 22 L24 10 L30 22 L36 16 L39 38 Q32 34 24 38 Q16 34 9 38 Z" fill="#9333ea" stroke="#1b2438" stroke-width="2.6"/><polygon points="15,24 21,26 16,28" fill="#ef4444"/><polygon points="33,24 27,26 32,28" fill="#ef4444"/><path d="M16 32 Q24 37 32 32 Z" fill="#ffffff" stroke="#1b2438" stroke-width="1.8"/></svg>` },
  // 8. Cute Fox (Eevee)
  { bg: '#fde68a', svg: `<svg viewBox="0 0 48 48"><polygon points="12,20 7,6 21,15" fill="#d97706" stroke="#1b2438" stroke-width="2.4"/><polygon points="36,20 41,6 27,15" fill="#d97706" stroke="#1b2438" stroke-width="2.4"/><ellipse cx="24" cy="28" rx="14" ry="13" fill="#f59e0b" stroke="#1b2438" stroke-width="2.6"/><ellipse cx="24" cy="34" rx="11" ry="6" fill="#fef3c7"/><circle cx="18" cy="26" r="2.4" fill="#1b2438"/><circle cx="30" cy="26" r="2.4" fill="#1b2438"/><circle cx="24" cy="31" r="2" fill="#1b2438"/></svg>` },
  // 9. Lucky Cat (Meowth)
  { bg: '#fef3c7', svg: `<svg viewBox="0 0 48 48"><polygon points="11,18 9,8 20,14" fill="#fef9c3" stroke="#1b2438" stroke-width="2.4"/><polygon points="37,18 39,8 28,14" fill="#fef9c3" stroke="#1b2438" stroke-width="2.4"/><circle cx="24" cy="27" r="14" fill="#fffbeb" stroke="#1b2438" stroke-width="2.6"/><ellipse cx="24" cy="18" rx="3.5" ry="5" fill="#facc15" stroke="#1b2438" stroke-width="1.8"/><circle cx="18" cy="27" r="2.3" fill="#1b2438"/><circle cx="30" cy="27" r="2.3" fill="#1b2438"/><path d="M12 29 L6 28 M12 32 L6 33 M36 29 L42 28 M36 32 L42 33" stroke="#1b2438" stroke-width="1.8"/></svg>` },
  // 10. Psychedelic Duck (Psyduck)
  { bg: '#fef08a', svg: `<svg viewBox="0 0 48 48"><path d="M24 12 L21 5 M24 12 L24 4 M24 12 L27 5" stroke="#1b2438" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="26" r="14" fill="#facc15" stroke="#1b2438" stroke-width="2.6"/><circle cx="18" cy="22" r="3.8" fill="#fff" stroke="#1b2438" stroke-width="1.8"/><circle cx="30" cy="22" r="3.8" fill="#fff" stroke="#1b2438" stroke-width="1.8"/><circle cx="18" cy="22" r="1.4" fill="#1b2438"/><circle cx="30" cy="22" r="1.4" fill="#1b2438"/><ellipse cx="24" cy="32" rx="9" ry="5" fill="#fde68a" stroke="#1b2438" stroke-width="2"/></svg>` },
  // 11. Star Creature (Starmie)
  { bg: '#fde047', svg: `<svg viewBox="0 0 48 48"><polygon points="24,5 29,18 43,18 32,27 36,41 24,33 12,41 16,27 5,18 19,18" fill="#fb923c" stroke="#1b2438" stroke-width="2.6" stroke-linejoin="round"/><circle cx="24" cy="24" r="6" fill="#ef4444" stroke="#fde047" stroke-width="2.4"/></svg>` },
  // 12. Red-White Capture Orb (Pokeball)
  { bg: '#fecaca', svg: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="#ffffff" stroke="#1b2438" stroke-width="2.8"/><path d="M8 24 A16 16 0 0 1 40 24 Z" fill="#ef4444" stroke="#1b2438" stroke-width="2.6"/><line x1="8" y1="24" x2="40" y2="24" stroke="#1b2438" stroke-width="3.2"/><circle cx="24" cy="24" r="5.5" fill="#ffffff" stroke="#1b2438" stroke-width="2.8"/><circle cx="24" cy="24" r="2" fill="#1b2438"/></svg>` },
  // 13. Golden Lightning Bolt
  { bg: '#fef9c3', svg: `<svg viewBox="0 0 48 48"><polygon points="28,4 11,26 22,26 18,44 37,20 26,20" fill="#facc15" stroke="#1b2438" stroke-width="2.8" stroke-linejoin="round"/></svg>` },
  // 14. Cute Chick (Torchic)
  { bg: '#ffedd5', svg: `<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="14" fill="#fde047" stroke="#1b2438" stroke-width="2.6"/><path d="M21 12 Q24 6 27 12" fill="#fb923c" stroke="#1b2438" stroke-width="2"/><circle cx="18" cy="24" r="2.4" fill="#1b2438"/><circle cx="30" cy="24" r="2.4" fill="#1b2438"/><polygon points="21,28 27,28 24,34" fill="#f97316" stroke="#1b2438" stroke-width="1.8"/></svg>` },
  // 15. Ice Penguin (Piplup)
  { bg: '#cffafe', svg: `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="26" rx="14" ry="16" fill="#0284c7" stroke="#1b2438" stroke-width="2.6"/><ellipse cx="24" cy="29" rx="9" ry="11" fill="#ffffff"/><circle cx="19" cy="22" r="2.3" fill="#1b2438"/><circle cx="29" cy="22" r="2.3" fill="#1b2438"/><polygon points="21,25 27,25 24,30" fill="#facc15" stroke="#1b2438" stroke-width="1.8"/></svg>` },
  // 16. Dragonfly (Yanma)
  { bg: '#d9f99d', svg: `<svg viewBox="0 0 48 48"><ellipse cx="14" cy="18" rx="9" ry="5" transform="rotate(-20 14 18)" fill="#bae6fd" stroke="#1b2438" stroke-width="2"/><ellipse cx="34" cy="18" rx="9" ry="5" transform="rotate(20 34 18)" fill="#bae6fd" stroke="#1b2438" stroke-width="2"/><ellipse cx="15" cy="28" rx="8" ry="4" transform="rotate(15 15 28)" fill="#e0f2fe" stroke="#1b2438" stroke-width="2"/><ellipse cx="33" cy="28" rx="8" ry="4" transform="rotate(-15 33 28)" fill="#e0f2fe" stroke="#1b2438" stroke-width="2"/><rect x="21" y="12" width="6" height="28" rx="3" fill="#22c55e" stroke="#1b2438" stroke-width="2.4"/><circle cx="24" cy="12" r="5" fill="#16a34a" stroke="#1b2438" stroke-width="2.2"/></svg>` },
  // 17. Pink Flower (Bellossom)
  { bg: '#fce7f3', svg: `<svg viewBox="0 0 48 48"><circle cx="24" cy="12" r="7" fill="#ec4899" stroke="#1b2438" stroke-width="2.2"/><circle cx="35" cy="20" r="7" fill="#ec4899" stroke="#1b2438" stroke-width="2.2"/><circle cx="31" cy="33" r="7" fill="#ec4899" stroke="#1b2438" stroke-width="2.2"/><circle cx="17" cy="33" r="7" fill="#ec4899" stroke="#1b2438" stroke-width="2.2"/><circle cx="13" cy="20" r="7" fill="#ec4899" stroke="#1b2438" stroke-width="2.2"/><circle cx="24" cy="24" r="7.5" fill="#fde047" stroke="#1b2438" stroke-width="2.4"/></svg>` },
  // 18. Blue Whale (Wailmer)
  { bg: '#bfdbfe', svg: `<svg viewBox="0 0 48 48"><path d="M24 14 Q20 6 15 9 M24 14 Q28 6 33 9" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="24" cy="28" rx="16" ry="12" fill="#3b82f6" stroke="#1b2438" stroke-width="2.6"/><path d="M12 34 Q24 39 36 34" fill="#dbeafe"/><circle cx="17" cy="26" r="2.4" fill="#1b2438"/><circle cx="31" cy="26" r="2.4" fill="#1b2438"/></svg>` },
  // 19. Green Frog (Politoed)
  { bg: '#dcfce7', svg: `<svg viewBox="0 0 48 48"><circle cx="14" cy="16" r="6" fill="#22c55e" stroke="#1b2438" stroke-width="2.4"/><circle cx="34" cy="16" r="6" fill="#22c55e" stroke="#1b2438" stroke-width="2.4"/><circle cx="14" cy="16" r="2.5" fill="#1b2438"/><circle cx="34" cy="16" r="2.5" fill="#1b2438"/><ellipse cx="24" cy="29" rx="16" ry="12" fill="#4ade80" stroke="#1b2438" stroke-width="2.6"/><path d="M15 31 Q24 37 33 31" fill="none" stroke="#1b2438" stroke-width="2.4" stroke-linecap="round"/></svg>` },
  // 20. Orange Crab (Krabby)
  { bg: '#ffedd5', svg: `<svg viewBox="0 0 48 48"><circle cx="11" cy="14" r="6" fill="#ea580c" stroke="#1b2438" stroke-width="2.4"/><circle cx="37" cy="14" r="6" fill="#ea580c" stroke="#1b2438" stroke-width="2.4"/><ellipse cx="24" cy="29" rx="15" ry="11" fill="#f97316" stroke="#1b2438" stroke-width="2.6"/><circle cx="18" cy="26" r="2.4" fill="#1b2438"/><circle cx="30" cy="26" r="2.4" fill="#1b2438"/><path d="M19 33 Q24 36 29 33" fill="none" stroke="#1b2438" stroke-width="2.2"/></svg>` },
  // 21. Purple Bat (Zubat)
  { bg: '#ddd6fe', svg: `<svg viewBox="0 0 48 48"><path d="M6 22 Q12 12 18 22 L15 32 Q10 26 6 22 Z" fill="#6d28d9" stroke="#1b2438" stroke-width="2.2"/><path d="M42 22 Q36 12 30 22 L33 32 Q38 26 42 22 Z" fill="#6d28d9" stroke="#1b2438" stroke-width="2.2"/><circle cx="24" cy="26" r="11" fill="#7c3aed" stroke="#1b2438" stroke-width="2.6"/><circle cx="20" cy="24" r="2.2" fill="#fde047"/><circle cx="28" cy="24" r="2.2" fill="#fde047"/><path d="M20 30 L22 33 L24 30 L26 33 L28 30" fill="#ffffff"/></svg>` },
  // 22. Yellow Bee (Combee)
  { bg: '#fef08a', svg: `<svg viewBox="0 0 48 48"><ellipse cx="17" cy="14" rx="7" ry="5" fill="#e0f2fe" stroke="#1b2438" stroke-width="2"/><ellipse cx="31" cy="14" rx="7" ry="5" fill="#e0f2fe" stroke="#1b2438" stroke-width="2"/><ellipse cx="24" cy="28" rx="15" ry="12" fill="#facc15" stroke="#1b2438" stroke-width="2.6"/><rect x="19" y="17" width="4" height="22" fill="#1b2438"/><rect x="27" y="17" width="4" height="22" fill="#1b2438"/><circle cx="14" cy="26" r="2.2" fill="#1b2438"/></svg>` },
  // 23. White Cloud Sheep (Mareep)
  { bg: '#e2e8f0', svg: `<svg viewBox="0 0 48 48"><circle cx="14" cy="22" r="8" fill="#ffffff" stroke="#1b2438" stroke-width="2.2"/><circle cx="34" cy="22" r="8" fill="#ffffff" stroke="#1b2438" stroke-width="2.2"/><circle cx="24" cy="15" r="8" fill="#ffffff" stroke="#1b2438" stroke-width="2.2"/><circle cx="24" cy="31" r="10" fill="#ffffff" stroke="#1b2438" stroke-width="2.2"/><ellipse cx="24" cy="27" rx="9" ry="8" fill="#fde68a" stroke="#1b2438" stroke-width="2.2"/><circle cx="20" cy="26" r="2" fill="#1b2438"/><circle cx="28" cy="26" r="2" fill="#1b2438"/></svg>` },
  // 24. Brown Bear (Teddiursa)
  { bg: '#fed7aa', svg: `<svg viewBox="0 0 48 48"><circle cx="12" cy="14" r="6" fill="#92400e" stroke="#1b2438" stroke-width="2.4"/><circle cx="36" cy="14" r="6" fill="#92400e" stroke="#1b2438" stroke-width="2.4"/><circle cx="24" cy="27" r="14" fill="#b45309" stroke="#1b2438" stroke-width="2.6"/><ellipse cx="24" cy="31" rx="7" ry="5.5" fill="#fde68a"/><circle cx="18" cy="24" r="2.3" fill="#1b2438"/><circle cx="30" cy="24" r="2.3" fill="#1b2438"/><circle cx="24" cy="29" r="2.2" fill="#1b2438"/></svg>` }
];

const ICONS = [];
const USER_ICON_IDS = [];
const POKEMON_ICON_IDS = [];
const PRELOADED_IMAGES = [];
let imagesDiscoveryDone = false;

// Seed Pokemon icons immediately so ICONS is always valid even before async scan completes
for (let i = 0; i < POKEMON_ICONS.length; i++) {
  ICONS.push(POKEMON_ICONS[i]);
  POKEMON_ICON_IDS.push(ICONS.length);
}

function registerUserImageUrls(urls) {
  USER_ICON_IDS.length = 0;
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    const fname = decodeURIComponent(url.split('/').pop().split('?')[0]);
    const pal = PHOTO_PALETTE[i % PHOTO_PALETTE.length];
    const entry = {
      img: url,
      alt: fname.replace(/\.[^.]+$/, ''),
      bg: pal.bg,
      border: pal.border,
      pos: CUSTOM_OBJECT_POS[fname] || 'center 28%'
    };
    ICONS.push(entry);
    USER_ICON_IDS.push(ICONS.length);

    const pre = new Image();
    pre.src = url;
    if (pre.decode) pre.decode().catch(() => {});
    PRELOADED_IMAGES.push(pre);
  }
}

function naturalSortNames(names) {
  return names.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}

// Strategy 1: Parse HTTP directory listing (instant & zero-404 on python http.server / Live Server / Nginx)
async function tryFetchDirectoryListing() {
  if (!/^https?:$/i.test(window.location.protocol)) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch('../images/', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html')) return null;
    const html = await res.text();
    const hrefRegex = /href=["']([^"'?#]+)["']/gi;
    const set = new Set();
    let m;
    while ((m = hrefRegex.exec(html)) !== null) {
      const raw = decodeURIComponent(m[1]).replace(/\/+$/, '');
      const base = raw.split('/').pop();
      if (base && /\.(png|jpe?g|webp|gif)$/i.test(base) && !raw.startsWith('..')) {
        set.add(base);
      }
    }
    const files = naturalSortNames(Array.from(set));
    return files.length > 0 ? files.map(f => '../images/' + encodeURIComponent(f)) : null;
  } catch (e) {
    return null;
  }
}

// Strategy 2: GitHub Pages Contents API (discovers all files in /images on *.github.io with zero 404s)
async function tryFetchGitHubPagesImages() {
  if (!/\.github\.io$/i.test(window.location.hostname)) return null;
  try {
    const owner = window.location.hostname.split('.')[0];
    const segs = window.location.pathname.split('/').filter(Boolean);
    const repo = segs[0];
    if (!owner || !repo) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2000);
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/images`, {
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data)) return null;
    const files = naturalSortNames(
      data
        .filter(it => it && it.type === 'file' && /\.(png|jpe?g|webp|gif)$/i.test(it.name))
        .map(it => it.name)
    );
    return files.length > 0 ? files.map(f => '../images/' + encodeURIComponent(f)) : null;
  } catch (e) {
    return null;
  }
}

// Strategy 3: Universal sequential probe (user_1, user_2, ... across .jpg/.png/.jpeg/.webp — works on file:// & everywhere!)
function probeImageUrl(url) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function probeUserIndex(n) {
  // Probe .jpg and .png first in parallel (covers >99% of photos cleanly)
  const primary = await Promise.all([
    probeImageUrl(`../images/user_${n}.jpg`),
    probeImageUrl(`../images/user_${n}.png`)
  ]);
  if (primary[0] || primary[1]) return primary[0] || primary[1];

  // Fallback extensions (.jpeg, .webp)
  const secondary = await Promise.all([
    probeImageUrl(`../images/user_${n}.jpeg`),
    probeImageUrl(`../images/user_${n}.webp`)
  ]);
  return secondary[0] || secondary[1] || null;
}

async function probeSequentialUserImages() {
  const found = [];
  const BATCH = 8;
  let consecutiveMisses = 0;
  let startIdx = 1;

  while (consecutiveMisses < 4 && startIdx <= 300) {
    const promises = [];
    for (let i = 0; i < BATCH; i++) {
      promises.push(probeUserIndex(startIdx + i));
    }
    const results = await Promise.all(promises);
    for (let i = 0; i < results.length; i++) {
      if (results[i]) {
        found.push(results[i]);
        consecutiveMisses = 0;
      } else {
        consecutiveMisses++;
        if (consecutiveMisses >= 4) break;
      }
    }
    startIdx += BATCH;
  }
  return found;
}

const imagesReadyPromise = (async function discoverAllUserImages() {
  let urls = await tryFetchDirectoryListing();
  if (!urls || urls.length === 0) {
    urls = await tryFetchGitHubPagesImages();
  }
  if (!urls || urls.length === 0) {
    urls = await probeSequentialUserImages();
  }
  if (urls && urls.length > 0) {
    registerUserImageUrls(urls);
  }
  imagesDiscoveryDone = true;
  if (typeof syncDifficultyUI === 'function' && startDiffInfo) {
    syncDifficultyUI();
  }
})();
