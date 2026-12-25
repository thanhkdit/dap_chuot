'use strict';

/* =======================================================================
   AVATAR CATALOG LOADER FROM ../images/
   - Instant manifest of all photos in ../images/ (works on file://, localhost, GitHub Pages)
   - Async auto-discovery merges any newly added images automatically
   - Preloads HTMLImageElement objects so Canvas piece rendering is 60FPS!
   ======================================================================= */
const AvatarCatalog = (function () {
  const BUILTIN_FILES = [
    'user_1.png', 'user_2.png', 'user_3.jpg', 'user_4.jpg', 'user_5.jpg',
    'user_6.jpg', 'user_7.jpg', 'user_9.jpg', 'user_10.jpg', 'user_11.jpg',
    'user_12.jpg', 'user_13.jpg', 'user_14.jpg', 'user_15.jpg', 'user_16.jpg',
    'user_17.jpg', 'user_18.png'
  ];

  const avatars = [];      // [{ id, file, url, label, img, loaded }]
  const byId = new Map();
  let onUpdateCb = null;

  function naturalSort(list) {
    return list.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }

  function makeLabel(file) {
    const base = file.replace(/\.[^.]+$/, '');
    const m = base.match(/user_(\d+)/i);
    if (m) return `Ảnh #${m[1]}`;
    return base.slice(0, 12);
  }

  function registerFile(file) {
    if (!file || byId.has(file)) return false;
    const url = '../images/' + encodeURIComponent(file);
    const entry = {
      id: file,
      file,
      url,
      label: makeLabel(file),
      img: null,
      loaded: false
    };
    const img = new Image();
    img.onload = () => {
      entry.loaded = true;
      if (typeof LudoPieces !== 'undefined' && LudoPieces.clearCache) {
        LudoPieces.clearCache();
      }
    };
    img.src = url;
    entry.img = img;
    avatars.push(entry);
    byId.set(file, entry);
    return true;
  }

  function initBuiltin() {
    naturalSort(BUILTIN_FILES).forEach(registerFile);
  }

  async function tryDiscoverDirectory() {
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
      const re = /href=["']([^"'?#]+)["']/gi;
      const found = new Set();
      let m;
      while ((m = re.exec(html)) !== null) {
        const raw = decodeURIComponent(m[1]).replace(/\/+$/, '');
        const base = raw.split('/').pop();
        if (base && /\.(png|jpe?g|webp|gif)$/i.test(base) && !raw.startsWith('..')) {
          found.add(base);
        }
      }
      return found.size > 0 ? naturalSort(Array.from(found)) : null;
    } catch (e) {
      return null;
    }
  }

  async function tryDiscoverGitHub() {
    if (!/\.github\.io$/i.test(window.location.hostname)) return null;
    try {
      const owner = window.location.hostname.split('.')[0];
      const segs = window.location.pathname.split('/').filter(Boolean);
      const repo = segs[0];
      if (!owner || !repo) return null;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2000);
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/images`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      if (!Array.isArray(data)) return null;
      return naturalSort(
        data
          .filter(it => it && it.type === 'file' && /\.(png|jpe?g|webp|gif)$/i.test(it.name))
          .map(it => it.name)
      );
    } catch (e) {
      return null;
    }
  }

  async function discoverExtra(cb) {
    onUpdateCb = cb || null;
    const discovered = (await tryDiscoverDirectory()) || (await tryDiscoverGitHub());
    if (!discovered) return;
    let added = false;
    for (let i = 0; i < discovered.length; i++) {
      if (registerFile(discovered[i])) added = true;
    }
    if (added) {
      avatars.sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true, sensitivity: 'base' }));
      if (onUpdateCb) onUpdateCb(avatars);
    }
  }

  function getList() {
    return avatars;
  }

  function getById(id) {
    return id ? (byId.get(id) || null) : null;
  }

  initBuiltin();

  return { getList, getById, discoverExtra };
})();
