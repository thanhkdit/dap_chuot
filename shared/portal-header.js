(function () {
  'use strict';

  // Tự động chuyển hướng mọi đường dẫn từ GitHub Pages cũ sang Cloudflare Pages mới (giữ nguyên đường dẫn game & ?room=)
  if ((window.location.hostname || '').toLowerCase() === 'thanhkdit.github.io') {
    let subPath = (window.location.pathname || '/').replace(/^\/dap_chuot(?=\/|$)/i, '');
    if (!subPath || subPath.charAt(0) !== '/') subPath = '/' + subPath;
    window.location.replace('https://game2000s.pages.dev' + subPath + (window.location.search || '') + (window.location.hash || ''));
    return;
  }

  const GAMES = [
    { id: 'dap-chuot',        icon: '🔨', label: 'Đập Chuột',  path: '../dap-chuot/index.html' },
    { id: 'flappy-boy',       icon: '⚡', label: 'Cột Điện',   path: '../flappy-boy/index.html' },
    { id: 'pikachu',          icon: '🧩', label: 'Pikachu',    path: '../pikachu/index.html' },
    { id: 'bomberman',        icon: '💣', label: 'Đặt Bom',    path: '../bomberman/index.html' },
    { id: 'dao-vang',         icon: '🩴', label: 'Đào Vàng',   path: '../dao-vang/index.html' },
    { id: 'ban-ga',           icon: '🐔', label: 'Bắn Gà',     path: '../ban-ga/index.html' },
    { id: 'do-min',           icon: '💩', label: 'Dò Mìn',     path: '../do-min/index.html' },
    { id: 'ca-lon-nuot-ca-be', icon: '🐟', label: 'Cá Lớn',    path: '../ca-lon-nuot-ca-be/index.html' },
    { id: 'co-caro',          icon: '⭕', label: 'Cờ Caro',    path: '../co-caro/index.html' },
    { id: 'do-nuoc',          icon: '🧪', label: 'Đổ Nước',    path: '../do-nuoc/index.html' },
    { id: 'di-chua',          icon: '🏮', label: 'Đi Chùa',    path: '../di-chua/index.html' },
    { id: 'vua-nhay',         icon: '👑', label: 'Vua Nhảy',   path: '../vua-nhay/index.html' },
    { id: 'keo-ngot',         icon: '🍬', label: 'Kẹo Ngọt',   path: '../keo-ngot/index.html' },
    { id: 'pico-xom-tro',     icon: '🔑', label: 'Pico Co-op', path: '../pico-xom-tro/index.html' },
    { id: 'san-nhay',          icon: '💃', label: 'Sàn Nhảy',   path: '../san-nhay/index.html' },
    { id: 'tiem-banh-tra-sua', icon: '🧋', label: 'Tiệm Bánh', path: '../tiem-banh-tra-sua/index.html' },
    { id: 'khu-vuon-tren-may', icon: '☁️', label: 'Vườn Mây',  path: '../khu-vuon-tren-may/index.html' },
    { id: 'co-tuong',          icon: '🏯', label: 'Cờ Tướng',  path: '../co-tuong/index.html' },
    { id: 'co-up',             icon: '🎭', label: 'Cờ Úp',     path: '../co-up/index.html' },
    { id: 'co-vua',            icon: '♛',  label: 'Cờ Vua',    path: '../co-vua/index.html' },
    { id: 'co-vay',            icon: '⚫', label: 'Cờ Vây',    path: '../co-vay/index.html' },
    { id: 'co-ca-ngua',        icon: '🐴', label: 'Cá Ngựa',   path: '../co-ca-ngua/index.html' },
    { id: 'chu-khi-buon',      icon: '🐵', label: 'Khỉ Buồn',  path: '../chu-khi-buon/index.html' },
    { id: 'an-xin',            icon: '🥣', label: 'Ăn Xin',    path: '../an-xin/index.html' }
  ];

  function detectCurrentGameId() {
    const pathname = (window.location.pathname || '').replace(/\\/g, '/').toLowerCase();
    for (const g of GAMES) {
      if (pathname.includes('/' + g.id + '/')) return g.id;
    }
    return '';
  }

  function mountPortalHeader() {
    if (document.getElementById('portalSharedHeader')) return;

    const currentId = detectCurrentGameId();
    document.body.classList.add('has-portal-header');

    const header = document.createElement('nav');
    header.id = 'portalSharedHeader';
    header.className = 'portal-shared-header';
    header.setAttribute('aria-label', 'Điều hướng Kho Game 2000');

    const pillsHtml = GAMES.map(g => {
      const isActive = g.id === currentId;
      return `<a href="${g.path}" class="psh-pill${isActive ? ' active' : ''}"${isActive ? ' aria-current="page"' : ''}>${g.icon} <span>${g.label}</span></a>`;
    }).join('');

    header.innerHTML = `
      <div class="psh-left">
        <a href="../index.html" class="psh-menu-btn" title="Quay về Menu Kho Game 2000">
          ⬅️ <span>Menu Chính</span>
        </a>
        <a href="../index.html" class="psh-brand" title="Về trang chủ Kho Game 2000">
          <span class="psh-brand-dot" aria-hidden="true">🕹️</span>
          <span>KHO GAME 2000</span>
        </a>
      </div>
      <div class="psh-nav">
        ${pillsHtml}
      </div>
    `;

    document.body.insertBefore(header, document.body.firstChild);

    // Tự động bật báo danh người đang chơi cho sảnh menu chính
    if (currentId) {
      const startPresence = () => {
        if (window.KhoGamePresence && typeof window.KhoGamePresence.start === 'function') {
          window.KhoGamePresence.start({ gameId: currentId });
          return;
        }
        const script = document.createElement('script');
        script.src = '../shared/presence.js';
        script.async = true;
        script.onload = () => {
          if (window.KhoGamePresence && typeof window.KhoGamePresence.start === 'function') {
            window.KhoGamePresence.start({ gameId: currentId });
          }
        };
        document.head.appendChild(script);
      };
      setTimeout(startPresence, 250);
    }

    // Auto-center active game pill in horizontal mobile nav bar
    const activePill = header.querySelector('.psh-pill.active');
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      requestAnimationFrame(() => {
        try {
          activePill.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
        } catch (e) {
          activePill.scrollIntoView({ inline: 'center', block: 'nearest' });
        }
      });
    }

    // Notify games with dynamic canvas sizing after header mounts and on mobile viewport changes
    const triggerResize = () => {
      window.dispatchEvent(new Event('resize'));
    };
    requestAnimationFrame(() => {
      triggerResize();
      setTimeout(triggerResize, 120);
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(triggerResize, 150);
      setTimeout(triggerResize, 350);
    });
    if (window.visualViewport) {
      let vpTimer = null;
      window.visualViewport.addEventListener('resize', () => {
        clearTimeout(vpTimer);
        vpTimer = setTimeout(triggerResize, 60);
      });
    }
  }

  if (document.body) {
    mountPortalHeader();
  } else {
    document.addEventListener('DOMContentLoaded', mountPortalHeader);
  }
})();
