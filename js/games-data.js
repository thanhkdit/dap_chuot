'use strict';

/* =======================================================================
   2. EASILY EXTENSIBLE GAMES LIST ARRAY
   ======================================================================= */
const GAMES = [
  {
    id: 'dap-chuot',
    title: 'Đập Chuột Siêu Tốc',
    url: './dap-chuot/',
    category: 'phan-xa',
    categoryLabel: '⚡ Phản xạ',
    badge: { text: 'HOT', className: 'ribbon-hot' },
    controls: 'D-F-J-K / Chuột',
    description: 'Đập chuột 4 cột tốc độ cao, 5 mức độ khó, né chuột bom TNT!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: 2000s cartoon hammer hitting cheeky mouse + "BỐP!" star
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gGrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#58e03c"/>
            <stop offset="100%" stop-color="#2da11f"/>
          </linearGradient>
          <linearGradient id="gDirt" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#c98542"/>
            <stop offset="50%" stop-color="#f0c484"/>
            <stop offset="100%" stop-color="#c98542"/>
          </linearGradient>
          <linearGradient id="gMallet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ff6b6b"/>
            <stop offset="100%" stop-color="#c81e1e"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#gGrass)"/>
        <rect x="0" y="0" width="320" height="32" fill="#8b4513"/>
        <line x1="0" y1="32" x2="320" y2="32" stroke="#1a243b" stroke-width="3"/>
        <rect x="20" y="32" width="60" height="168" fill="url(#gDirt)" stroke="#1a243b" stroke-width="3"/>
        <rect x="93" y="32" width="60" height="168" fill="url(#gDirt)" stroke="#1a243b" stroke-width="3"/>
        <rect x="166" y="32" width="60" height="168" fill="url(#gDirt)" stroke="#1a243b" stroke-width="3"/>
        <rect x="239" y="32" width="60" height="168" fill="url(#gDirt)" stroke="#1a243b" stroke-width="3"/>
        <!-- Mouse holes -->
        <path d="M32 32 A18 16 0 0 1 68 32 Z" fill="#1a120b"/>
        <path d="M105 32 A18 16 0 0 1 141 32 Z" fill="#1a120b"/>
        <path d="M178 32 A18 16 0 0 1 214 32 Z" fill="#1a120b"/>
        <path d="M251 32 A18 16 0 0 1 287 32 Z" fill="#1a120b"/>
        <!-- Cheeky gray mouse -->
        <g transform="translate(123, 108)">
          <circle cx="-13" cy="-9" r="8" fill="#9ca3af" stroke="#1a243b" stroke-width="2.5"/>
          <circle cx="-13" cy="-9" r="4" fill="#fda4af"/>
          <circle cx="13" cy="-9" r="8" fill="#9ca3af" stroke="#1a243b" stroke-width="2.5"/>
          <circle cx="13" cy="-9" r="4" fill="#fda4af"/>
          <ellipse cx="0" cy="4" rx="16" ry="20" fill="#cbd5e1" stroke="#1a243b" stroke-width="2.8"/>
          <circle cx="-6" cy="8" r="2.6" fill="#1a243b"/>
          <circle cx="6" cy="8" r="2.6" fill="#1a243b"/>
          <ellipse cx="0" cy="17" rx="4" ry="2.8" fill="#ef4444" stroke="#1a243b" stroke-width="1.8"/>
        </g>
        <!-- Swinging red-wood hammer -->
        <g transform="translate(168, 134) rotate(-32)">
          <rect x="-6" y="-4" width="12" height="58" rx="5" fill="#d97706" stroke="#1a243b" stroke-width="3"/>
          <rect x="-32" y="-34" width="64" height="34" rx="10" fill="url(#gMallet)" stroke="#1a243b" stroke-width="3.2"/>
          <rect x="-35" y="-36" width="12" height="38" rx="5" fill="#fde047" stroke="#1a243b" stroke-width="2.8"/>
          <rect x="23" y="-36" width="12" height="38" rx="5" fill="#fde047" stroke="#1a243b" stroke-width="2.8"/>
          <rect x="-18" y="-29" width="36" height="7" rx="3.5" fill="rgba(255,255,255,0.55)"/>
        </g>
        <!-- Comic "BỐP!" starburst -->
        <g transform="translate(256, 86)">
          <polygon points="0,-34 9,-15 30,-20 17,-3 34,12 13,13 16,33 0,19 -16,33 -13,13 -34,12 -17,-3 -30,-20 -9,-15" fill="#ffe600" stroke="#1a243b" stroke-width="3" stroke-linejoin="round"/>
          <text x="0" y="6" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="16" font-weight="800" fill="#dc2626">BỐP!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'flappy-boy',
    title: 'Bay Qua Cột Điện',
    url: './flappy-boy/',
    category: 'hai-huoc',
    categoryLabel: '😂 Hài hước',
    badge: { text: 'CỰC GẮT', className: 'ribbon-fire' },
    controls: 'Space / Click',
    description: 'Người bị trói bay lách qua cột điện cao thế, chạm là giật lộ xương!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: rope-tied character flying between utility poles with sparks
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2ea8ff"/>
            <stop offset="70%" stop-color="#9be4ff"/>
            <stop offset="100%" stop-color="#fff2b8"/>
          </linearGradient>
          <linearGradient id="gPole" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#7c8796"/>
            <stop offset="40%" stop-color="#d8dee6"/>
            <stop offset="100%" stop-color="#5e6775"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#gSky)"/>
        <g fill="rgba(255,255,255,0.92)">
          <circle cx="54" cy="42" r="16"/><circle cx="72" cy="36" r="20"/><circle cx="92" cy="42" r="15"/>
          <circle cx="242" cy="34" r="14"/><circle cx="258" cy="28" r="18"/><circle cx="276" cy="34" r="14"/>
        </g>
        <rect x="0" y="176" width="320" height="24" fill="#36cf38"/>
        <line x1="0" y1="176" x2="320" y2="176" stroke="#1a243b" stroke-width="3"/>
        <!-- Top & bottom electric utility poles -->
        <rect x="208" y="0" width="26" height="72" fill="url(#gPole)" stroke="#1a243b" stroke-width="3"/>
        <rect x="192" y="54" width="58" height="10" fill="#64748b" stroke="#1a243b" stroke-width="2.6"/>
        <rect x="197" y="64" width="8" height="10" fill="#9a3412" stroke="#1a243b" stroke-width="2"/>
        <rect x="237" y="64" width="8" height="10" fill="#9a3412" stroke="#1a243b" stroke-width="2"/>
        <rect x="208" y="128" width="26" height="48" fill="url(#gPole)" stroke="#1a243b" stroke-width="3"/>
        <rect x="192" y="136" width="58" height="10" fill="#64748b" stroke="#1a243b" stroke-width="2.6"/>
        <rect x="197" y="126" width="8" height="10" fill="#9a3412" stroke="#1a243b" stroke-width="2"/>
        <rect x="237" y="126" width="8" height="10" fill="#9a3412" stroke="#1a243b" stroke-width="2"/>
        <!-- Voltage warning triangle -->
        <polygon points="221,150 232,170 210,170" fill="#facc15" stroke="#1a243b" stroke-width="2"/>
        <polygon points="222,155 218,162 221,162 219,168 225,160 222,160" fill="#1a243b"/>
        <!-- Crackling yellow-blue electric sparks -->
        <polyline points="201,75 214,83 209,91 224,99" fill="none" stroke="#38e8ff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="241,125 229,116 236,108 223,101" fill="none" stroke="#fff04d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Rope-tied cartoon character -->
        <g transform="translate(110, 102) rotate(-12)">
          <circle cx="-30" cy="14" r="6" fill="rgba(255,255,255,0.85)"/>
          <circle cx="-42" cy="20" r="4.5" fill="rgba(255,255,255,0.7)"/>
          <rect x="-12" y="10" width="24" height="11" rx="4" fill="#2563eb" stroke="#1a243b" stroke-width="2.5"/>
          <ellipse cx="-6" cy="26" rx="6" ry="3.8" fill="#ef4444" stroke="#1a243b" stroke-width="2.2"/>
          <ellipse cx="8" cy="25" rx="6" ry="3.8" fill="#ef4444" stroke="#1a243b" stroke-width="2.2"/>
          <rect x="-14" y="-8" width="28" height="20" rx="8" fill="#ff6b2b" stroke="#1a243b" stroke-width="2.6"/>
          <path d="M-15,-2 Q0,2 15,-2 M-15,4 Q0,8 15,4 M-15,10 Q0,13 15,9" fill="none" stroke="#b45309" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="-15" cy="3" r="4.8" fill="#d97706" stroke="#1a243b" stroke-width="2.2"/>
          <circle cx="1" cy="-19" r="13.5" fill="#ffdbac" stroke="#1a243b" stroke-width="2.6"/>
          <path d="M-12,-22 L-14,-33 L-4,-29 L0,-38 L6,-30 L13,-34 L13,-24 Q1,-28 -12,-22 Z" fill="#1e293b" stroke="#1a243b" stroke-width="2"/>
          <ellipse cx="4" cy="-20" rx="3.4" ry="4.4" fill="#fff" stroke="#1a243b" stroke-width="1.8"/>
          <circle cx="5.2" cy="-20" r="1.6" fill="#1a243b"/>
          <ellipse cx="10.5" cy="-20" rx="3.4" ry="4.4" fill="#fff" stroke="#1a243b" stroke-width="1.8"/>
          <circle cx="11.7" cy="-20" r="1.6" fill="#1a243b"/>
          <ellipse cx="7.5" cy="-12" rx="2.8" ry="3.6" fill="#ef4444" stroke="#1a243b" stroke-width="1.6"/>
        </g>
      </svg>
    `
  },
  {
    id: 'pikachu',
    title: 'Pikachu Cổ Điển',
    url: './pikachu/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'KINH ĐIỂN', className: 'ribbon-hot' },
    controls: 'Chuột / H-R-P',
    description: 'Nối cặp thú cưng huyền thoại, 4 mức độ khó và đủ 9 màn dịch chuyển!',
    ctaClass: 'cta-blue',
    // Custom 16:10 inline SVG cover art: 3D cream mahjong tiles + electric yellow mouse + lightning path
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="pBoard" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stop-color="#15803d"/>
            <stop offset="100%" stop-color="#09331b"/>
          </radialGradient>
          <linearGradient id="pTile" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fffef5"/>
            <stop offset="100%" stop-color="#f5d996"/>
          </linearGradient>
        </defs>
        <!-- Classic green Pikachu felt board -->
        <rect width="320" height="200" fill="url(#pBoard)"/>
        <!-- Decorative background 3D tiles -->
        <g transform="translate(128, 30)">
          <rect x="0" y="5" width="58" height="62" rx="10" fill="#b4782c"/>
          <rect x="0" y="0" width="58" height="62" rx="10" fill="url(#pTile)" stroke="#78350f" stroke-width="2.5"/>
          <rect x="5" y="5" width="48" height="52" rx="7" fill="#bae6fd"/>
          <!-- Water turtle icon -->
          <circle cx="29" cy="27" r="13" fill="#38bdf8" stroke="#1a243b" stroke-width="2.4"/>
          <circle cx="24" cy="25" r="2.2" fill="#1a243b"/><circle cx="34" cy="25" r="2.2" fill="#1a243b"/>
          <path d="M24 31 Q29 34 34 31" fill="none" stroke="#1a243b" stroke-width="2" stroke-linecap="round"/>
        </g>
        <g transform="translate(128, 106)">
          <rect x="0" y="5" width="58" height="62" rx="10" fill="#b4782c"/>
          <rect x="0" y="0" width="58" height="62" rx="10" fill="url(#pTile)" stroke="#78350f" stroke-width="2.5"/>
          <rect x="5" y="5" width="48" height="52" rx="7" fill="#fecaca"/>
          <!-- Red-white orb icon -->
          <circle cx="29" cy="31" r="15" fill="#fff" stroke="#1a243b" stroke-width="2.5"/>
          <path d="M14 31 A15 15 0 0 1 44 31 Z" fill="#ef4444" stroke="#1a243b" stroke-width="2.4"/>
          <circle cx="29" cy="31" r="4.5" fill="#fff" stroke="#1a243b" stroke-width="2.4"/>
        </g>
        <!-- Matched Tile A (Left, glowing selected) -->
        <g transform="translate(36, 102)">
          <rect x="0" y="6" width="66" height="70" rx="11" fill="#c2410c"/>
          <rect x="0" y="0" width="66" height="70" rx="11" fill="#fff9c4" stroke="#ff5722" stroke-width="3.2"/>
          <rect x="6" y="6" width="54" height="58" rx="8" fill="#fef08a"/>
          <!-- Cute Yellow Electric Mouse -->
          <polygon points="18,28 11,11 27,21" fill="#facc15" stroke="#1a243b" stroke-width="2.2"/>
          <polygon points="48,28 55,11 39,21" fill="#facc15" stroke="#1a243b" stroke-width="2.2"/>
          <circle cx="33" cy="38" r="16" fill="#fde047" stroke="#1a243b" stroke-width="2.5"/>
          <circle cx="27" cy="35" r="2.4" fill="#1a243b"/><circle cx="39" cy="35" r="2.4" fill="#1a243b"/>
          <circle cx="21" cy="41" r="3.6" fill="#ef4444"/><circle cx="45" cy="41" r="3.6" fill="#ef4444"/>
          <path d="M29 42 Q33 45 37 42" fill="none" stroke="#1a243b" stroke-width="2" stroke-linecap="round"/>
        </g>
        <!-- Matched Tile B (Right, glowing selected) -->
        <g transform="translate(218, 28)">
          <rect x="0" y="6" width="66" height="70" rx="11" fill="#c2410c"/>
          <rect x="0" y="0" width="66" height="70" rx="11" fill="#fff9c4" stroke="#ff5722" stroke-width="3.2"/>
          <rect x="6" y="6" width="54" height="58" rx="8" fill="#fef08a"/>
          <!-- Cute Yellow Electric Mouse -->
          <polygon points="18,28 11,11 27,21" fill="#facc15" stroke="#1a243b" stroke-width="2.2"/>
          <polygon points="48,28 55,11 39,21" fill="#facc15" stroke="#1a243b" stroke-width="2.2"/>
          <circle cx="33" cy="38" r="16" fill="#fde047" stroke="#1a243b" stroke-width="2.5"/>
          <circle cx="27" cy="35" r="2.4" fill="#1a243b"/><circle cx="39" cy="35" r="2.4" fill="#1a243b"/>
          <circle cx="21" cy="41" r="3.6" fill="#ef4444"/><circle cx="45" cy="41" r="3.6" fill="#ef4444"/>
          <path d="M29 42 Q33 45 37 42" fill="none" stroke="#1a243b" stroke-width="2" stroke-linecap="round"/>
        </g>
        <!-- Glowing Blue-Yellow 3-Segment Lightning Bolt Connecting Both Tiles -->
        <polyline points="69,102 69,62 218,62" fill="none" stroke="#38e8ff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
        <polyline points="69,102 65,84 73,74 69,62 118,58 145,66 184,59 218,62" fill="none" stroke="#fff04d" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="69" cy="62" r="6" fill="#ffffff" stroke="#38e8ff" stroke-width="2.5"/>
      </svg>
    `
  },
  {
    id: 'bomberman',
    title: 'Đặt Bom Siêu Quậy',
    url: './bomberman/',
    category: 'hanh-dong',
    categoryLabel: '💣 Hành động',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'WASD / Space • P2P',
    description: 'Chơi đơn phá thùng mở cổng & Đấu Online P2P 5 ván — 5 map Xanh vs Đỏ cực gắt!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Bomberman hero, crates, bomb & fiery blast
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" fill="#4cc43b"/>
        <rect x="0" y="0" width="80" height="50" fill="#5ad648"/>
        <rect x="160" y="0" width="80" height="50" fill="#5ad648"/>
        <rect x="80" y="50" width="80" height="50" fill="#5ad648"/>
        <rect x="240" y="50" width="80" height="50" fill="#5ad648"/>
        <rect x="0" y="100" width="80" height="50" fill="#5ad648"/>
        <rect x="160" y="100" width="80" height="50" fill="#5ad648"/>
        <!-- Steel pillars -->
        <rect x="14" y="14" width="46" height="46" rx="6" fill="#94a3b8" stroke="#1a243b" stroke-width="3"/>
        <rect x="260" y="14" width="46" height="46" rx="6" fill="#94a3b8" stroke="#1a243b" stroke-width="3"/>
        <!-- Wooden crates -->
        <rect x="210" y="128" width="48" height="48" rx="6" fill="#e09a4b" stroke="#1a243b" stroke-width="3"/>
        <line x1="212" y1="144" x2="256" y2="144" stroke="#6b3410" stroke-width="2.5"/>
        <line x1="212" y1="160" x2="256" y2="160" stroke="#6b3410" stroke-width="2.5"/>
        <!-- Cross explosion -->
        <rect x="142" y="34" width="36" height="132" rx="10" fill="#ff5722"/>
        <rect x="94" y="82" width="132" height="36" rx="10" fill="#ff5722"/>
        <rect x="150" y="42" width="20" height="116" rx="6" fill="#ffeb3b"/>
        <rect x="102" y="90" width="116" height="20" rx="6" fill="#ffeb3b"/>
        <!-- Glowing bomb -->
        <circle cx="160" cy="100" r="22" fill="#1e293b" stroke="#1a243b" stroke-width="3"/>
        <circle cx="152" cy="92" r="5" fill="rgba(255,255,255,0.5)"/>
        <!-- Bomberman Hero -->
        <g transform="translate(76, 126)">
          <rect x="-15" y="0" width="30" height="20" rx="6" fill="#2563eb" stroke="#1a243b" stroke-width="3"/>
          <circle cx="0" cy="-10" r="18" fill="#ffffff" stroke="#1a243b" stroke-width="3"/>
          <circle cx="0" cy="-31" r="6" fill="#f43f5e" stroke="#1a243b" stroke-width="2.5"/>
          <rect x="-12" y="-17" width="24" height="14" rx="5" fill="#ffdbac" stroke="#1a243b" stroke-width="2.2"/>
          <rect x="-6" y="-13" width="4" height="7" fill="#1a243b"/>
          <rect x="3" y="-13" width="4" height="7" fill="#1a243b"/>
        </g>
      </svg>
    `
  },
  {
    id: 'dao-vang',
    title: 'Thánh Gắp Xóm Trọ',
    url: './dao-vang/',
    category: 'hai-huoc',
    categoryLabel: '😂 Hài hước',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Space / ↑-↓ / Chuột',
    description: 'Quay cần cẩu vớt Heo Đất, Cọc 500k, gắp nhầm Cục Shit thì ném Dép Tông Lào đập nát!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Flappy-boy hero cranking crane, flying Dép Tổ Ong, grinning poop & piggy bank
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="xSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2ea8ff"/>
            <stop offset="70%" stop-color="#8ee0ff"/>
            <stop offset="100%" stop-color="#fff1b8"/>
          </linearGradient>
          <linearGradient id="xEarth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d9934c"/>
            <stop offset="60%" stop-color="#a85c28"/>
            <stop offset="100%" stop-color="#693717"/>
          </linearGradient>
        </defs>
        <!-- Flappy-boy neighborhood sky + tube houses -->
        <rect width="320" height="60" fill="url(#xSky)"/>
        <rect x="16" y="26" width="28" height="34" fill="#689cc9"/>
        <rect x="48" y="34" width="24" height="26" fill="#74a9d8"/>
        <rect x="250" y="24" width="32" height="36" fill="#689cc9"/>
        <rect x="285" y="34" width="24" height="26" fill="#82b4de"/>
        <!-- Underground soil -->
        <rect x="0" y="72" width="320" height="128" fill="url(#xEarth)"/>
        <!-- Green grass & caution curb -->
        <rect x="0" y="58" width="320" height="9" fill="#3ad63c" stroke="#1b2234" stroke-width="2.2"/>
        <rect x="0" y="67" width="320" height="7" fill="#facc15" stroke="#1b2234" stroke-width="2.2"/>
        <rect x="20" y="67" width="18" height="7" fill="#1b2234"/>
        <rect x="64" y="67" width="18" height="7" fill="#1b2234"/>
        <rect x="236" y="67" width="18" height="7" fill="#1b2234"/>
        <rect x="280" y="67" width="18" height="7" fill="#1b2234"/>
        <!-- Crane & Flappy-boy Spiky-Haired Hero -->
        <g transform="translate(158, 58)">
          <rect x="-42" y="-5" width="84" height="8" rx="3" fill="#d97706" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-12" r="9" fill="#94a3b8" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-12" r="3.5" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
          <!-- Hero -->
          <g transform="translate(-24, -14)">
            <rect x="-9" y="-4" width="18" height="14" rx="5" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.2"/>
            <rect x="-8" y="1" width="16" height="3.5" fill="#fde047"/>
            <circle cx="0" cy="-14" r="10.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2.2"/>
            <path d="M-10,-16 L-12,-25 L-4,-22 L0,-29 L5,-22 L11,-26 L11,-17 Q0,-21 -10,-16 Z" fill="#1e293b" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="1.5" cy="-14.5" r="2.2" fill="#fff" stroke="#1b2234" stroke-width="1.4"/>
            <circle cx="6.5" cy="-14.5" r="2.2" fill="#fff" stroke="#1b2234" stroke-width="1.4"/>
          </g>
        </g>
        <!-- Steel cable & claw grabbing grinning cartoon poop -->
        <line x1="158" y1="60" x2="112" y2="132" stroke="#1b2234" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="158" y1="60" x2="112" y2="132" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,4"/>
        <!-- Flying Yellow Dép Tông Lào slapping down! -->
        <g transform="translate(142, 95) rotate(38)">
          <path d="M0,-18 C11,-18 12,-7 10,3 C8,12 7,18 0,18 C-7,18 -8,12 -9,3 C-12,-7 -10,-18 0,-18 Z" fill="#facc15" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-8.5,3 Q-6,-6 0,-9.5 Q6,-6 8.5,3 M0,-9.5 L0,-12" fill="none" stroke="#1b2234" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M-8.5,3 Q-6,-6 0,-9.5 Q6,-6 8.5,3 M0,-9.5 L0,-12" fill="none" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="0" cy="-9.5" r="2.5" fill="#fef08a" stroke="#1b2234" stroke-width="1.6"/>
        </g>
        <!-- Comic "CHÁT!" starburst -->
        <g transform="translate(198, 104)">
          <polygon points="0,-24 7,-10 22,-14 12,-2 24,9 9,10 11,24 0,13 -11,24 -9,10 -24,9 -12,-2 -22,-14 -7,-10" fill="#ffe600" stroke="#1b2234" stroke-width="2.5" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">CHÁT!</text>
        </g>
        <!-- Cheeky Cartoon Poop with stink waves -->
        <g transform="translate(94, 152)">
          <path d="M-8,-24 Q-5,-30 -9,-35 M0,-25 Q3,-31 -1,-36 M8,-24 Q11,-30 7,-35" fill="none" stroke="#a3e635" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="0" cy="10" rx="22" ry="10" fill="#78350f" stroke="#1b2234" stroke-width="2.8"/>
          <ellipse cx="0" cy="0" rx="16" ry="9" fill="#854d0e" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-10,-4 Q-7,-17 3,-21 Q2,-12 10,-5 Z" fill="#92400e" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="-5.5" cy="1" r="3.8" fill="#ffffff" stroke="#1b2234" stroke-width="2"/>
          <circle cx="5.5" cy="1" r="3.8" fill="#ffffff" stroke="#1b2234" stroke-width="2"/>
          <circle cx="-4.5" cy="1" r="1.7" fill="#1b2234"/><circle cx="6.5" cy="1" r="1.7" fill="#1b2234"/>
        </g>
        <!-- Chubby Pink Piggy Bank -->
        <g transform="translate(244, 156)">
          <ellipse cx="0" cy="0" rx="28" ry="22" fill="#f472b6" stroke="#1b2234" stroke-width="3"/>
          <ellipse cx="-16" cy="3" rx="8" ry="6" fill="#f9a8d4" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="-18.5" cy="3" r="1.6" fill="#831843"/><circle cx="-13.5" cy="3" r="1.6" fill="#831843"/>
          <circle cx="-8" cy="-6" r="2.8" fill="#1b2234"/>
          <text x="8" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="12" font-weight="800" fill="#fef08a">500k</text>
        </g>
      </svg>
    `
  },
  {
    id: 'ban-ga',
    title: 'Bắn Gà Xóm Trọ',
    url: './ban-ga/',
    category: 'hanh-dong',
    categoryLabel: '💣 Hành động',
    badge: { text: 'SIÊU GẮT', className: 'ribbon-fire' },
    controls: 'Chuột / WASD / E',
    description: 'Lái phi thuyền nồi cơm chiến 35 màn (7 Chương • 14 Boss), 12 loại gà xóm trọ, 8 loại đạn & Bot Drone!',
    ctaClass: 'cta-blue',
    // Custom 16:10 inline SVG cover art: Night sky, sunglasses & taser chickens, flaming hero craft & laser bolts
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bgSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#071430"/>
            <stop offset="65%" stop-color="#102b63"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#bgSky)"/>
        <!-- Stars & Moon -->
        <g fill="#fef9c3">
          <circle cx="34" cy="24" r="2"/><circle cx="112" cy="18" r="1.8"/><circle cx="212" cy="30" r="2.2"/>
          <circle cx="282" cy="84" r="1.8"/><circle cx="52" cy="112" r="2"/><circle cx="185" cy="108" r="1.5"/>
        </g>
        <circle cx="282" cy="34" r="16" fill="#fef08a"/>
        <circle cx="289" cy="30" r="14" fill="#091a3d"/>
        <!-- Distant rooftops -->
        <rect x="0" y="176" width="54" height="24" fill="#0f2247"/>
        <rect x="60" y="168" width="42" height="32" fill="#0f2247"/>
        <rect x="220" y="172" width="48" height="28" fill="#0f2247"/>
        <rect x="274" y="164" width="46" height="36" fill="#0f2247"/>
        <!-- Cool Sunglasses Chicken (Left) -->
        <g transform="translate(86, 56)">
          <ellipse cx="-20" cy="0" rx="9" ry="6" fill="#f1f5f9" stroke="#1b2234" stroke-width="2.4"/>
          <ellipse cx="20" cy="0" rx="9" ry="6" fill="#f1f5f9" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-20" r="5" fill="#ef4444" stroke="#1b2234" stroke-width="2"/>
          <ellipse cx="0" cy="0" rx="18" ry="19" fill="#fef08a" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-12" y="-7" width="10" height="6" rx="2" fill="#0f172a"/>
          <rect x="2" y="-7" width="10" height="6" rx="2" fill="#0f172a"/>
          <polygon points="-5,3 5,3 0,11" fill="#f97316" stroke="#1b2234" stroke-width="2"/>
        </g>
        <!-- Giant Boss Helmet Rooster (Center-Right) -->
        <g transform="translate(200, 62)">
          <ellipse cx="-30" cy="4" rx="14" ry="9" fill="#fef08a" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="30" cy="4" rx="14" ry="9" fill="#fef08a" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="0" cy="2" rx="28" ry="27" fill="#ffffff" stroke="#1b2234" stroke-width="3"/>
          <path d="M-26,-6 A26 24 0 0 1 26,-6 Z" fill="#facc15" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="-21" r="4.5" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="-17" y="-6" width="14" height="8" rx="2" fill="#0f172a"/>
          <rect x="3" y="-6" width="14" height="8" rx="2" fill="#0f172a"/>
          <rect x="-14" y="-4" width="6" height="3" fill="#38bdf8"/>
          <rect x="6" y="-4" width="6" height="3" fill="#38bdf8"/>
          <polygon points="-8,6 8,6 0,18" fill="#f97316" stroke="#1b2234" stroke-width="2.2"/>
        </g>
        <!-- Falling Egg & Electric Orb -->
        <ellipse cx="86" cy="106" rx="6" ry="8" fill="#fef9c3" stroke="#1b2234" stroke-width="2"/>
        <circle cx="200" cy="112" r="7" fill="#38e8ff" stroke="#1b2234" stroke-width="2"/>
        <circle cx="200" cy="112" r="3.2" fill="#fff04d"/>
        <!-- Twin Cyan Laser Bolts firing up -->
        <rect x="130" y="96" width="6" height="22" rx="3" fill="#38e8ff" stroke="#0369a1" stroke-width="1.8"/>
        <rect x="150" y="88" width="6" height="22" rx="3" fill="#38e8ff" stroke="#0369a1" stroke-width="1.8"/>
        <!-- Spiky-Haired Hero Pilot Craft -->
        <g transform="translate(143, 152)">
          <polygon points="-8,14 0,28 8,14" fill="#ff5722"/>
          <polygon points="-4,14 0,22 4,14" fill="#ffeb3b"/>
          <polygon points="-12,0 -28,14 -12,14" fill="#38bdf8" stroke="#1b2234" stroke-width="2.4"/>
          <polygon points="12,0 28,14 12,14" fill="#38bdf8" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-15" y="-5" width="30" height="21" rx="8" fill="#ffffff" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-14" y="3" width="28" height="6" fill="#ff6b2b"/>
          <circle cx="0" cy="-12" r="10.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2.4"/>
          <path d="M-10,-14 L-12,-23 L-4,-20 L0,-27 L5,-20 L11,-23 L11,-14 Q0,-18 -10,-14 Z" fill="#1e293b" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="-7.5" y="-15" width="6.5" height="5" rx="1.5" fill="#38bdf8" stroke="#1b2234" stroke-width="1.6"/>
          <rect x="1" y="-15" width="6.5" height="5" rx="1.5" fill="#38bdf8" stroke="#1b2234" stroke-width="1.6"/>
        </g>
      </svg>
    `
  },
  {
    id: 'do-min',
    title: 'Dò Bãi Mìn Xóm Trọ',
    url: './do-min/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Chuột trái / Phải / F',
    description: 'Dò mìn phiên bản sân cỏ xóm trọ: cắm Dép Tông Lào vàng đánh dấu, đừng dẫm bãi shit!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Glossy grass/dirt minesweeper tiles, numbers, yellow flip-flop flag & poop
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" fill="#1b5e20"/>
        <!-- 4x3 Cartoon Minesweeper Grid -->
        <g transform="translate(22, 12)">
          <!-- Row 1 -->
          <rect x="0" y="0" width="64" height="54" rx="8" fill="#5ad648" stroke="#1b2234" stroke-width="3"/>
          <rect x="70" y="0" width="64" height="54" rx="8" fill="#f5deb3" stroke="#1b2234" stroke-width="3"/>
          <text x="102" y="38" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="30" font-weight="800" fill="#2563eb">1</text>
          <rect x="140" y="0" width="64" height="54" rx="8" fill="#ebd09b" stroke="#1b2234" stroke-width="3"/>
          <text x="172" y="38" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="30" font-weight="800" fill="#16a34a">2</text>
          <rect x="210" y="0" width="64" height="54" rx="8" fill="#4cc43b" stroke="#1b2234" stroke-width="3"/>

          <!-- Row 2 -->
          <rect x="0" y="60" width="64" height="54" rx="8" fill="#4cc43b" stroke="#1b2234" stroke-width="3"/>
          <!-- Planted Yellow Dép Tông Lào Flag! -->
          <g transform="translate(32, 87) rotate(20)">
            <path d="M0,-18 C11,-18 12,-7 10,3 C8,12 7,18 0,18 C-7,18 -8,12 -9,3 C-12,-7 -10,-18 0,-18 Z" fill="#facc15" stroke="#1b2234" stroke-width="2.6"/>
            <path d="M-8.5,3 Q-6,-6 0,-9.5 Q6,-6 8.5,3 M0,-9.5 L0,-12" fill="none" stroke="#1b2234" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M-8.5,3 Q-6,-6 0,-9.5 Q6,-6 8.5,3 M0,-9.5 L0,-12" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </g>

          <rect x="70" y="60" width="64" height="54" rx="8" fill="#ebd09b" stroke="#1b2234" stroke-width="3"/>
          <text x="102" y="98" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="30" font-weight="800" fill="#dc2626">3</text>

          <!-- Triggered Poop Mine Tile -->
          <rect x="140" y="60" width="64" height="54" rx="8" fill="#ef4444" stroke="#1b2234" stroke-width="3"/>
          <g transform="translate(172, 92)">
            <path d="M-8,-20 Q-6,-25 -9,-29 M0,-21 Q2,-26 -1,-30 M8,-20 Q10,-25 7,-29" fill="none" stroke="#a3e635" stroke-width="2.2" stroke-linecap="round"/>
            <ellipse cx="0" cy="8" rx="18" ry="8" fill="#78350f" stroke="#1b2234" stroke-width="2.6"/>
            <ellipse cx="0" cy="0" rx="13" ry="7" fill="#854d0e" stroke="#1b2234" stroke-width="2.4"/>
            <path d="M-8,-3 Q-6,-14 2,-17 Q1,-10 8,-4 Z" fill="#92400e" stroke="#1b2234" stroke-width="2.4"/>
            <circle cx="-4.5" cy="1" r="3" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="4.5" cy="1" r="3" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="-3.8" cy="1" r="1.4" fill="#1b2234"/>
            <circle cx="5.2" cy="1" r="1.4" fill="#1b2234"/>
          </g>

          <rect x="210" y="60" width="64" height="54" rx="8" fill="#5ad648" stroke="#1b2234" stroke-width="3"/>

          <!-- Row 3 -->
          <rect x="0" y="120" width="64" height="54" rx="8" fill="#f5deb3" stroke="#1b2234" stroke-width="3"/>
          <text x="32" y="158" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="30" font-weight="800" fill="#2563eb">1</text>
          <rect x="70" y="120" width="64" height="54" rx="8" fill="#5ad648" stroke="#1b2234" stroke-width="3"/>
          <rect x="140" y="120" width="64" height="54" rx="8" fill="#4cc43b" stroke="#1b2234" stroke-width="3"/>
          <rect x="210" y="120" width="64" height="54" rx="8" fill="#f5deb3" stroke="#1b2234" stroke-width="3"/>
          <text x="242" y="158" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="30" font-weight="800" fill="#16a34a">2</text>
        </g>
        <!-- Comic "OẶC!" Starburst -->
        <g transform="translate(262, 54)">
          <polygon points="0,-28 8,-12 25,-16 14,-2 27,10 10,11 12,27 0,15 -12,27 -10,11 -27,10 -14,-2 -25,-16 -8,-12" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="12.5" font-weight="800" fill="#dc2626">OẶC!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'ca-lon-nuot-ca-be',
    title: 'Cá Lớn Nuốt Cá Bé',
    url: './ca-lon-nuot-ca-be/',
    category: 'hai-huoc',
    categoryLabel: '😂 Hài hước',
    badge: { text: 'SIÊU GẮT', className: 'ribbon-fire' },
    controls: 'Chuột / WASD / Space',
    description: 'Săn Tôm, Cua, Gà Đeo Phao, Cậu Vàng lặn ao tiến hóa 5 cấp — né Lưới Điện quăng từ thuyền trên bờ!',
    ctaClass: 'cta-blue',
    // Custom 16:10 inline SVG cover art: Pond water, spiky-haired orange hero fish chomping minnow & giant sunglasses shark
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="fPond" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22b8cf"/>
            <stop offset="55%" stop-color="#0c8599"/>
            <stop offset="100%" stop-color="#08334d"/>
          </linearGradient>
        </defs>
        <!-- Sunny surface & pond water -->
        <rect width="320" height="28" fill="#5ecaff"/>
        <rect x="0" y="26" width="320" height="174" fill="url(#fPond)"/>
        <path d="M0 28 Q40 23 80 28 T160 28 T240 28 T320 28" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="3.2"/>
        <!-- Sandy bottom & pondweed -->
        <path d="M0 182 Q120 172 220 186 Q280 192 320 180 L320 200 L0 200 Z" fill="#eab308" stroke="#78350f" stroke-width="2.4"/>
        <path d="M36 184 Q44 156 32 132 M288 184 Q278 152 292 126" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round"/>
        <!-- Bubbles -->
        <g fill="rgba(255,255,255,0.28)" stroke="rgba(224,242,254,0.7)" stroke-width="1.5">
          <circle cx="52" cy="70" r="5"/><circle cx="195" cy="54" r="4"/><circle cx="268" cy="96" r="6"/>
        </g>
        <!-- Giant Sunglasses Shark chasing on left -->
        <g transform="translate(76, 108)">
          <polygon points="-32,0 -54,-20 -46,0 -54,20" fill="#334155" stroke="#1b2234" stroke-width="2.8"/>
          <polygon points="-8,-22 4,-40 16,-20" fill="#334155" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="0" cy="0" rx="36" ry="25" fill="#64748b" stroke="#1b2234" stroke-width="3"/>
          <rect x="6" y="-12" width="18" height="9" rx="2" fill="#0f172a"/>
          <rect x="9" y="-10" width="7" height="4" fill="#38bdf8"/>
          <polygon points="14,8 20,17 25,8 30,16 34,7" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
        </g>
        <!-- Spiky-Haired Orange Hero Fish (Center) -->
        <g transform="translate(184, 114)">
          <polygon points="-24,0 -44,-16 -38,0 -44,16" fill="#f97316" stroke="#1b2234" stroke-width="2.8"/>
          <ellipse cx="0" cy="0" rx="28" ry="21" fill="#ff8c2b" stroke="#1b2234" stroke-width="3"/>
          <rect x="-7" y="-18" width="8" height="36" fill="#fde047" stroke="#1b2234" stroke-width="2"/>
          <path d="M-10,-19 L-13,-32 L-2,-25 L4,-35 L11,-25 L18,-29 L16,-17 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2"/>
          <circle cx="12" cy="-5" r="7.5" fill="#ffffff" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="14.5" cy="-5" r="3.4" fill="#1b2234"/>
          <polygon points="15,4 29,-1 27,12" fill="#dc2626" stroke="#1b2234" stroke-width="2"/>
        </g>
        <!-- Tiny Blue Minnow Prey fleeing right -->
        <g transform="translate(262, 118)">
          <polygon points="-12,0 -22,-8 -22,8" fill="#0284c7" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="0" cy="0" rx="13" ry="9" fill="#38bdf8" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="5" cy="-2" r="3.2" fill="#ffffff" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="6" cy="-2" r="1.4" fill="#1b2234"/>
        </g>
        <!-- Comic "ĐỚP!" Starburst -->
        <g transform="translate(248, 56)">
          <polygon points="0,-24 7,-10 22,-14 12,-2 24,9 9,10 11,24 0,13 -11,24 -9,10 -24,9 -12,-2 -22,-14 -7,-10" fill="#ffe600" stroke="#1b2234" stroke-width="2.5" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="12" font-weight="800" fill="#dc2626">ĐỚP!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'co-caro',
    title: 'Cờ Caro Xóm Trọ',
    url: './co-caro/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Kéo & Zoom • 5 Phòng Online',
    description: 'Bàn cờ vở ô ly 60×60 kéo thả & zoom, luật chặn 2 đầu, 5 phòng Online 2 người P2P, đấu máy AI & quân X/O hoặc Dép/Shit!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Vietnamese school notebook grid, X vs O with glowing 5-in-a-row & comic starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="caroPaper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fffef5"/>
            <stop offset="100%" stop-color="#fef3c7"/>
          </linearGradient>
        </defs>
        <!-- Notebook paper background -->
        <rect width="320" height="200" fill="url(#caroPaper)"/>
        <!-- Blue school notebook grid lines (32px cells) -->
        <g stroke="#93c5fd" stroke-width="1.6">
          <line x1="32" y1="0" x2="32" y2="200"/><line x1="64" y1="0" x2="64" y2="200"/>
          <line x1="96" y1="0" x2="96" y2="200"/><line x1="128" y1="0" x2="128" y2="200"/>
          <line x1="160" y1="0" x2="160" y2="200"/><line x1="192" y1="0" x2="192" y2="200"/>
          <line x1="224" y1="0" x2="224" y2="200"/><line x1="256" y1="0" x2="256" y2="200"/>
          <line x1="288" y1="0" x2="288" y2="200"/>
          <line x1="0" y1="32" x2="320" y2="32"/><line x1="0" y1="64" x2="320" y2="64"/>
          <line x1="0" y1="96" x2="320" y2="96"/><line x1="0" y1="128" x2="320" y2="128"/>
          <line x1="0" y1="160" x2="320" y2="160"/><line x1="0" y1="192" x2="320" y2="192"/>
        </g>
        <!-- Classic red notebook margin -->
        <line x1="32" y1="0" x2="32" y2="200" stroke="#f87171" stroke-width="2.6"/>
        <!-- Winning 5-in-a-row yellow highlight cells -->
        <g fill="#fde047" opacity="0.72">
          <rect x="65" y="161" width="30" height="30" rx="4"/>
          <rect x="97" y="129" width="30" height="30" rx="4"/>
          <rect x="129" y="97" width="30" height="30" rx="4"/>
          <rect x="161" y="65" width="30" height="30" rx="4"/>
          <rect x="193" y="33" width="30" height="30" rx="4"/>
        </g>
        <!-- Blue O pieces -->
        <g fill="none" stroke="#2563eb" stroke-width="5.5">
          <circle cx="80" cy="112" r="10"/>
          <circle cx="112" cy="80" r="10"/>
          <circle cx="144" cy="144" r="10"/>
          <circle cx="176" cy="112" r="10"/>
          <circle cx="208" cy="144" r="10"/>
          <circle cx="144" cy="48" r="10"/>
        </g>
        <!-- Red X winning diagonal 5-in-a-row -->
        <g stroke="#dc2626" stroke-width="5.5" stroke-linecap="round">
          <path d="M71 167 L89 185 M89 167 L71 185"/>
          <path d="M103 135 L121 153 M121 135 L103 153"/>
          <path d="M135 103 L153 121 M153 103 L135 121"/>
          <path d="M167 71 L185 89 M185 71 L167 89"/>
          <path d="M199 39 L217 57 M217 39 L199 57"/>
        </g>
        <!-- Golden winning strike line -->
        <line x1="72" y1="184" x2="216" y2="40" stroke="#f59e0b" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
        <!-- Mini 5-room online pill -->
        <g transform="translate(18, 160)">
          <rect x="0" y="0" width="104" height="26" rx="13" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.5"/>
          <text x="52" y="17" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#ffffff">5 PHÒNG P2P</text>
        </g>
        <!-- Comic "THẮNG!" starburst -->
        <g transform="translate(264, 72)">
          <polygon points="0,-32 9,-13 28,-18 16,-2 31,11 12,12 14,31 0,17 -14,31 -12,12 -31,11 -16,-2 -28,-18 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">THẮNG!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'do-nuoc',
    title: 'Đổ Nước Xóm Trọ',
    url: './do-nuoc/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Chuột / 1–0 / Z-H-E',
    description: 'Rót phân loại nước giải khát cùng màu giữa các ống nghiệm, 4 độ khó, có gợi ý thông minh & thêm bình cứu nguy!',
    ctaClass: 'cta-blue',
    // Custom 16:10 inline SVG cover art: Midnight lab with vibrant glossy test tubes pouring neon liquid + starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="wsLab" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stop-color="#18234a"/>
            <stop offset="100%" stop-color="#070b1a"/>
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="url(#wsLab)"/>
        <!-- Subtle sparkles -->
        <g fill="#bae6fd" opacity="0.65">
          <circle cx="32" cy="28" r="2"/><circle cx="110" cy="20" r="1.8"/><circle cx="230" cy="24" r="2.2"/>
          <circle cx="290" cy="54" r="1.8"/><circle cx="24" cy="148" r="1.6"/>
        </g>
        <!-- Tube 1 (Left - Cyan / Yellow / Blue) -->
        <g transform="translate(36, 48)">
          <rect x="4" y="6" width="38" height="122" rx="19" fill="#0d1633" stroke="#e2e8f0" stroke-width="2.8"/>
          <path d="M7 96 H39 V109 A16 16 0 0 1 7 109 Z" fill="#2b63ff"/>
          <rect x="7" y="66" width="32" height="31" fill="#ffe119"/>
          <path d="M7 36 Q15 31 23 36 T39 36 V67 H7 Z" fill="#1cc5ff"/>
          <rect x="0" y="2" width="46" height="7" rx="3.5" fill="#f8fafc" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="11" y="14" width="6" height="98" rx="3" fill="rgba(255,255,255,0.34)"/>
        </g>
        <!-- Tube 2 (Tilted Pouring Hot Pink into Tube 3!) -->
        <g transform="translate(122, 16) rotate(36)">
          <rect x="4" y="6" width="36" height="114" rx="18" fill="#0d1633" stroke="#fde047" stroke-width="3"/>
          <path d="M7 88 H37 V102 A15 15 0 0 1 7 102 Z" fill="#a824ff"/>
          <rect x="7" y="56" width="30" height="33" fill="#ff92f4"/>
          <rect x="7" y="26" width="30" height="31" fill="#ff1e6e"/>
          <rect x="0" y="2" width="44" height="7" rx="3.5" fill="#fef08a" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="11" y="14" width="5.5" height="90" rx="2.8" fill="rgba(255,255,255,0.38)"/>
        </g>
        <!-- Pouring Pink Liquid Stream -->
        <path d="M158 46 Q172 52 172 104" fill="none" stroke="#ff1e6e" stroke-width="8" stroke-linecap="round"/>
        <path d="M158 46 Q172 52 172 104" fill="none" stroke="#ff85b3" stroke-width="3" stroke-linecap="round"/>
        <!-- Tube 3 (Receiving Pink Liquid) -->
        <g transform="translate(150, 56)">
          <rect x="4" y="6" width="38" height="122" rx="19" fill="#0d1633" stroke="#e2e8f0" stroke-width="2.8"/>
          <path d="M7 96 H39 V109 A16 16 0 0 1 7 109 Z" fill="#ff1e6e"/>
          <path d="M7 66 Q15 61 23 66 T39 66 V97 H7 Z" fill="#ff1e6e"/>
          <rect x="0" y="2" width="46" height="7" rx="3.5" fill="#f8fafc" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="11" y="14" width="6" height="98" rx="3" fill="rgba(255,255,255,0.34)"/>
        </g>
        <!-- Tube 4 (Right - Completed Lime Green with Golden Cork!) -->
        <g transform="translate(226, 48)">
          <rect x="4" y="6" width="38" height="122" rx="19" fill="#0d1633" stroke="#fde047" stroke-width="3"/>
          <path d="M7 22 Q15 17 23 22 T39 22 V109 A16 16 0 0 1 7 109 Z" fill="#1ce02e"/>
          <rect x="0" y="2" width="46" height="7" rx="3.5" fill="#fef08a" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="11" y="14" width="6" height="98" rx="3" fill="rgba(255,255,255,0.34)"/>
          <!-- Golden Star Cork -->
          <polygon points="12,-12 34,-12 30,2 16,2" fill="#f59e0b" stroke="#1b2234" stroke-width="2.2"/>
          <text x="23" y="-2" text-anchor="middle" font-family="Coiny, sans-serif" font-size="11" fill="#fff9c4">★</text>
        </g>
        <!-- Comic "CHUẨN!" Starburst -->
        <g transform="translate(274, 52)">
          <polygon points="0,-28 8,-11 26,-16 14,-2 28,10 10,11 12,28 0,15 -12,28 -10,11 -28,10 -14,-2 -26,-16 -8,-11" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11" font-weight="800" fill="#dc2626">CHUẨN!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'di-chua',
    title: 'Đi Chùa Online 2000',
    url: './di-chua/',
    category: 'hai-huoc',
    categoryLabel: '😂 Hài hước',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Click / WASD / Space • P2P',
    description: 'Sảnh chùa đa người P2P không giới hạn! Chọn nhân vật, thắp hương, cầu duyên/tài/lộc, gõ mõ, đánh chuông & rút quẻ!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Sunny 2000s red-tiled Vietnamese temple, incense burner, pilgrims & TÂM AN starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="dcSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2ea8ff"/>
            <stop offset="68%" stop-color="#8ee0ff"/>
            <stop offset="100%" stop-color="#fff1b8"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#dcSky)"/>
        <!-- Clouds -->
        <g fill="rgba(255,255,255,0.9)">
          <circle cx="48" cy="34" r="14"/><circle cx="64" cy="29" r="18"/><circle cx="82" cy="34" r="13"/>
          <circle cx="248" cy="30" r="12"/><circle cx="264" cy="25" r="16"/><circle cx="280" cy="30" r="12"/>
        </g>
        <!-- Courtyard floor -->
        <rect x="0" y="132" width="320" height="68" fill="#e8b37d"/>
        <rect x="0" y="126" width="320" height="8" fill="#36cf38" stroke="#1b2234" stroke-width="2.2"/>
        <!-- Peach blossom tree left -->
        <rect x="28" y="92" width="12" height="40" fill="#78350f" stroke="#1b2234" stroke-width="2.4"/>
        <circle cx="34" cy="80" r="24" fill="#f9a8d4" stroke="#1b2234" stroke-width="2.6"/>
        <!-- Main Red-Tiled Pagoda -->
        <g transform="translate(160, 108)">
          <rect x="-66" y="-22" width="132" height="50" rx="6" fill="#991b1b" stroke="#1b2234" stroke-width="2.8"/>
          <rect x="-38" y="-14" width="76" height="36" fill="#f59e0b" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-2" r="13" fill="#fff799" stroke="#b45309" stroke-width="2"/>
          <ellipse cx="0" cy="11" rx="18" ry="5.5" fill="#f472b6" stroke="#1b2234" stroke-width="2"/>
          <!-- Curved Pagoda Roof -->
          <path d="M0,-58 Q48,-32 82,-24 L-82,-24 Q-48,-32 0,-58 Z" fill="#dc2626" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M0,-76 Q32,-58 54,-52 L-54,-52 Q-32,-58 0,-76 Z" fill="#dc2626" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <circle cx="0" cy="-79" r="5.5" fill="#facc15" stroke="#1b2234" stroke-width="2"/>
          <!-- Altar & Incense burner -->
          <rect x="-40" y="18" width="80" height="16" rx="4" fill="#b45309" stroke="#1b2234" stroke-width="2.4"/>
          <ellipse cx="0" cy="18" rx="10" ry="6" fill="#eab308" stroke="#1b2234" stroke-width="2"/>
          <line x1="-3" y1="15" x2="-4" y2="3" stroke="#9a3412" stroke-width="2"/>
          <line x1="0" y1="15" x2="0" y2="2" stroke="#9a3412" stroke-width="2"/>
          <line x1="3" y1="15" x2="4" y2="3" stroke="#9a3412" stroke-width="2"/>
        </g>
        <!-- Cute 2000s Pilgrim Character (Spiky Boy) -->
        <g transform="translate(114, 174)">
          <rect x="-10" y="-24" width="20" height="16" rx="6" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-8" y="-17" width="16" height="3.5" fill="#fde047"/>
          <circle cx="0" cy="-34" r="10.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2.4"/>
          <path d="M-10,-36 L-12,-45 L-4,-41 L0,-49 L5,-42 L11,-45 L10,-36 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2"/>
          <circle cx="-3" cy="-34" r="1.7" fill="#1b2234"/><circle cx="4" cy="-34" r="1.7" fill="#1b2234"/>
        </g>
        <!-- Cute 2000s Pilgrim Character (Áo Dài Hồng) -->
        <g transform="translate(206, 176)">
          <rect x="-10" y="-24" width="20" height="16" rx="6" fill="#f472b6" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-34" r="10.5" fill="#ffe0bd" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-46" r="4.5" fill="#1e293b" stroke="#1b2234" stroke-width="2"/>
          <path d="M-10,-35 A10.5 10.5 0 0 1 10,-35 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2"/>
          <circle cx="-3" cy="-34" r="1.7" fill="#1b2234"/><circle cx="4" cy="-34" r="1.7" fill="#1b2234"/>
        </g>
        <!-- Comic "TÂM AN!" Starburst -->
        <g transform="translate(268, 74)">
          <polygon points="0,-29 8,-12 26,-16 14,-2 28,10 10,11 12,28 0,15 -12,28 -10,11 -28,10 -14,-2 -26,-16 -8,-12" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="10.5" font-weight="800" fill="#dc2626">TÂM AN!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'vua-nhay',
    title: 'Vua Nhảy Xóm Trọ',
    url: './vua-nhay/',
    category: 'hanh-dong',
    categoryLabel: '💣 Hành động',
    badge: { text: 'CỰC GẮT', className: 'ribbon-fire' },
    controls: 'WASD / Space / Cảm ứng',
    description: 'Chuẩn Jump King 5 màn leo đỉnh cao dần (35m → 150m)! Gồng lực nhảy, băng trơn, mái dốc, gió bão & hoạt ảnh ngã sấp mặt cực chi tiết!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Jump King spiky hero with golden crown & red scarf leaping toward summit flag
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="vnSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1d4ed8"/>
            <stop offset="52%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#fef08a"/>
          </linearGradient>
          <linearGradient id="vnGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
          <linearGradient id="vnIce" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e0f2fe"/>
            <stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#vnSky)"/>
        <g fill="rgba(255,255,255,0.85)">
          <circle cx="52" cy="40" r="14"/><circle cx="70" cy="34" r="18"/><circle cx="88" cy="40" r="13"/>
          <circle cx="240" cy="128" r="13"/><circle cx="258" cy="122" r="16"/><circle cx="276" cy="128" r="12"/>
        </g>
        <rect x="0" y="0" width="16" height="200" fill="#b45309" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="304" y="0" width="16" height="200" fill="#b45309" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="32" y="160" width="96" height="18" rx="5" fill="#d97706" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="34" y="161" width="92" height="5" rx="3" fill="#4ade80"/>
        <rect x="148" y="122" width="76" height="16" rx="5" fill="url(#vnIce)" stroke="#1b2234" stroke-width="2.6"/>
        <polygon points="224,122 266,148 224,148" fill="#dc2626" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="176" y="54" width="108" height="20" rx="6" fill="url(#vnGold)" stroke="#1b2234" stroke-width="2.8"/>
        <line x1="258" y1="54" x2="258" y2="14" stroke="#1b2234" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M258,15 Q276,10 292,22 Q276,30 258,28 Z" fill="#ef4444" stroke="#1b2234" stroke-width="2.2"/>
        <path d="M84,154 Q112,62 184,74" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-dasharray="6,6" stroke-linecap="round" opacity="0.88"/>
        <g transform="translate(128, 92) rotate(14)">
          <path d="M-8,2 Q-28,12 -40,26" fill="none" stroke="#1b2234" stroke-width="8" stroke-linecap="round"/>
          <path d="M-8,2 Q-28,12 -40,26" fill="none" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round"/>
          <rect x="-10" y="10" width="20" height="9" rx="3.5" fill="#2563eb" stroke="#1b2234" stroke-width="2.4"/>
          <ellipse cx="-8" cy="23" rx="6" ry="3.8" fill="#dc2626" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="9" cy="19" rx="6" ry="3.8" fill="#ef4444" stroke="#1b2234" stroke-width="2.2"/>
          <rect x="-11" y="-8" width="22" height="19" rx="6" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-9" y="-1" width="18" height="4" fill="#fde047"/>
          <rect x="7" y="-22" width="6" height="14" rx="3" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="10" cy="-24" r="3.8" fill="#ffdbac" stroke="#1b2234" stroke-width="2"/>
          <circle cx="0" cy="-19" r="11.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2.5"/>
          <path d="M-11,-21 L-13,-31 L-4,-27 L0,-36 L5,-28 L12,-32 L11,-22 Q0,-26 -11,-21 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2"/>
          <polygon points="-7,-31 -8,-40 -3,-36 0,-43 3,-36 8,-40 7,-31" fill="#fde047" stroke="#1b2234" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="2" cy="-20" r="2.7" fill="#ffffff" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="3" cy="-21" r="1.2" fill="#1b2234"/>
          <circle cx="7.5" cy="-20" r="2.5" fill="#ffffff" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="8.5" cy="-21" r="1.2" fill="#1b2234"/>
        </g>
        <g transform="translate(64, 72)">
          <polygon points="0,-28 8,-11 26,-15 14,-2 28,10 10,11 12,27 0,14 -12,27 -10,11 -28,10 -14,-2 -26,-15 -8,-11" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">5 MÀN!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'keo-ngot',
    title: 'Kẹo Ngọt Xóm Trọ',
    url: './keo-ngot/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Kéo thả / Click / H-B',
    description: 'Ghép kẹo Match-3 chuẩn Candy Crush 24 màn tăng độ khó cực gắt! Sô-cô-la Lan Rộng, Bánh Quy Băng 3 lớp, Lồng Đường, Thạch Hoàng Kim 3 lớp & Siêu Combo!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Candy Crush board, glossy candies, chocolate rainbow bomb, laser blast & NGỌT LỊM! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="knBg" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stop-color="#7e22ce"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="url(#knBg)"/>
        <!-- Subtle candy grid tiles -->
        <g fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.16)" stroke-width="1.5">
          <rect x="26" y="24" width="48" height="48" rx="9"/>
          <rect x="80" y="24" width="48" height="48" rx="9"/>
          <rect x="134" y="24" width="48" height="48" rx="9"/>
          <rect x="188" y="24" width="48" height="48" rx="9"/>
          <rect x="26" y="78" width="48" height="48" rx="9"/>
          <rect x="80" y="78" width="48" height="48" rx="9" fill="rgba(56,189,248,0.45)" stroke="#bae6fd"/>
          <rect x="134" y="78" width="48" height="48" rx="9" fill="rgba(244,114,182,0.52)" stroke="#fef08a"/>
          <rect x="188" y="78" width="48" height="48" rx="9"/>
          <rect x="26" y="132" width="48" height="48" rx="9"/>
          <rect x="80" y="132" width="48" height="48" rx="9"/>
          <rect x="134" y="132" width="48" height="48" rx="9"/>
          <rect x="188" y="132" width="48" height="48" rx="9"/>
        </g>
        <!-- Glowing Horizontal Striped Candy Laser Blast -->
        <line x1="16" y1="102" x2="296" y2="102" stroke="#fde047" stroke-width="12" stroke-linecap="round" opacity="0.82"/>
        <line x1="16" y1="102" x2="296" y2="102" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
        <!-- Glossy Red Strawberry Candy -->
        <g transform="translate(50, 48)">
          <path d="M0,17 C-20,5 -18,-16 0,-13 C18,-16 20,5 0,17 Z" fill="#ef4444" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="-5" cy="-4" rx="5" ry="2.6" transform="rotate(-25 -5 -4)" fill="rgba(255,255,255,0.72)"/>
          <ellipse cx="0" cy="-14" rx="6" ry="3" fill="#4ade80" stroke="#1b2234" stroke-width="1.8"/>
        </g>
        <!-- Glossy Green Mint Square -->
        <g transform="translate(104, 48)">
          <rect x="-15" y="-15" width="30" height="30" rx="8" fill="#22c55e" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="-5" cy="-6" rx="5" ry="2.6" transform="rotate(-25 -5 -6)" fill="rgba(255,255,255,0.72)"/>
        </g>
        <!-- Striped Orange Candy (Blasting!) -->
        <g transform="translate(104, 102)">
          <ellipse cx="0" cy="0" rx="18" ry="14" fill="#f97316" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-15" y="-6" width="30" height="4" rx="2" fill="#ffffff"/>
          <rect x="-15" y="2" width="30" height="4" rx="2" fill="#ffffff"/>
        </g>
        <!-- Chocolate Rainbow Color Bomb! -->
        <g transform="translate(158, 102)">
          <circle cx="0" cy="0" r="20" fill="rgba(253,224,71,0.45)"/>
          <circle cx="0" cy="0" r="16" fill="#451a03" stroke="#1b2234" stroke-width="2.8"/>
          <circle cx="-7" cy="-5" r="2.8" fill="#ef4444"/><circle cx="6" cy="-7" r="2.8" fill="#facc15"/>
          <circle cx="9" cy="4" r="2.8" fill="#22c55e"/><circle cx="-1" cy="8" r="2.8" fill="#38bdf8"/>
          <circle cx="-8" cy="5" r="2.8" fill="#f472b6"/><circle cx="1" cy="-1" r="3" fill="#ffffff"/>
        </g>
        <!-- Purple Diamond Candy -->
        <g transform="translate(158, 48)">
          <polygon points="0,-17 16,0 0,17 -16,0" fill="#a855f7" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <ellipse cx="-4" cy="-5" rx="4.5" ry="2.2" transform="rotate(-30 -4 -5)" fill="rgba(255,255,255,0.72)"/>
        </g>
        <!-- Blue Sphere Candy -->
        <g transform="translate(212, 156)">
          <circle cx="0" cy="0" r="15" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="-5" cy="-5" rx="5" ry="2.6" transform="rotate(-30 -5 -5)" fill="rgba(255,255,255,0.72)"/>
        </g>
        <!-- Yellow Lemon Drop Candy -->
        <g transform="translate(50, 156)">
          <path d="M0,-17 Q18,-2 13,11 Q0,19 -13,11 Q-18,-2 0,-17 Z" fill="#facc15" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="-4" cy="-3" rx="4.5" ry="2.4" transform="rotate(-25 -4 -3)" fill="rgba(255,255,255,0.75)"/>
        </g>
        <!-- Comic "NGỌT LỊM!" Starburst -->
        <g transform="translate(262, 62)">
          <polygon points="0,-32 9,-13 28,-17 15,-2 30,11 11,12 13,30 0,16 -13,30 -11,12 -30,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="10.5" font-weight="800" fill="#dc2626">NGỌT LỊM!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'pico-xom-tro',
    title: 'Pico Xóm Trọ (Co-op)',
    url: './pico-xom-tro/',
    category: 'hanh-dong',
    categoryLabel: '💣 Hành động',
    badge: { text: 'SIÊU GẮT', className: 'ribbon-fire' },
    controls: 'WASD / ↑←↓→ • Online 2–3P',
    description: 'Game đồng đội chuẩn Pico Park 18 màn SIÊU KHÓ (Không gợi ý — Không hướng dẫn)! Online P2P 2–3 người, tự tìm đường vượt bẫy điện, gạch vỡ, sàn băng & đại tháp!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: 3-player Xóm Trọ tower grabbing golden key, heavy safe [3], red button, exit door & starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2ea8ff"/>
            <stop offset="68%" stop-color="#9be4ff"/>
            <stop offset="100%" stop-color="#fff2b8"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#pkSky)"/>
        <g fill="rgba(255,255,255,0.88)">
          <circle cx="44" cy="36" r="14"/><circle cx="62" cy="30" r="18"/><circle cx="80" cy="36" r="13"/>
          <circle cx="242" cy="30" r="13"/><circle cx="258" cy="24" r="17"/><circle cx="276" cy="30" r="12"/>
        </g>
        <!-- Ground yard with grass & caution curb -->
        <rect x="0" y="166" width="320" height="34" fill="#c47a37" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="0" y="166" width="320" height="10" fill="#3ad63c" stroke="#1b2234" stroke-width="2.4"/>
        <rect x="0" y="176" width="320" height="6" fill="#facc15"/>
        <!-- High Brick Ledge for Golden Key -->
        <rect x="174" y="68" width="124" height="18" rx="4" fill="#d97706" stroke="#1b2234" stroke-width="2.6"/>
        <!-- Glowing Golden Key on high ledge -->
        <g transform="translate(226, 48) rotate(-10)">
          <circle cx="0" cy="0" r="16" fill="rgba(253,224,71,0.45)"/>
          <rect x="-2" y="-3" width="18" height="6" rx="2" fill="#facc15" stroke="#1b2234" stroke-width="2.2"/>
          <rect x="9" y="3" width="4" height="6" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
          <circle cx="-8" cy="0" r="8" fill="#facc15" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="-8" cy="0" r="3" fill="#78350f"/>
        </g>
        <!-- Heavy Safe [3] & Red Floor Button -->
        <g transform="translate(184, 124)">
          <rect x="0" y="0" width="46" height="42" rx="6" fill="#475569" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="5" y="5" width="36" height="32" rx="3" fill="none" stroke="#facc15" stroke-width="1.8"/>
          <circle cx="23" cy="21" r="11" fill="#0f172a" stroke="#ffffff" stroke-width="2"/>
          <text x="23" y="26" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#fde047">3</text>
        </g>
        <!-- Exit Door (Right) -->
        <g transform="translate(254, 108)">
          <rect x="0" y="0" width="44" height="58" rx="9" fill="#f59e0b" stroke="#1b2234" stroke-width="2.8"/>
          <rect x="5" y="6" width="34" height="50" rx="6" fill="#38bdf8" stroke="#1b2234" stroke-width="2.2"/>
          <rect x="10" y="-16" width="24" height="14" rx="5" fill="#16a34a" stroke="#1b2234" stroke-width="2"/>
          <text x="22" y="-6" text-anchor="middle" font-family="Coiny, sans-serif" font-size="9" font-weight="800" fill="#fef08a">3/3</text>
        </g>
        <!-- 3-PLAYER HUMAN TOWER (P1 Orange -> P2 Sky -> P3 Pink)! -->
        <!-- P1 Orange (Bottom) -->
        <g transform="translate(124, 166)">
          <rect x="-10" y="-22" width="20" height="15" rx="5" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-9" y="-16" width="18" height="3.5" fill="#fde047"/>
          <circle cx="0" cy="-31" r="9.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2.4"/>
          <path d="M-9,-33 L-11,-41 L-3,-38 L0,-44 L4,-38 L10,-41 L9,-33 Z" fill="#1e293b" stroke="#1b2234" stroke-width="1.8"/>
          <circle cx="3" cy="-31" r="2" fill="#1b2234"/>
        </g>
        <!-- P2 Sky Blue (Middle, standing on P1!) -->
        <g transform="translate(124, 125)">
          <rect x="-10" y="-22" width="20" height="15" rx="5" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-9" y="-16" width="18" height="3.5" fill="#ffffff"/>
          <circle cx="0" cy="-31" r="9.5" fill="#ffe0bd" stroke="#1b2234" stroke-width="2.4"/>
          <path d="M-9.5,-33 A9.5 9.5 0 0 1 9.5,-33 Z" fill="#0f172a" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="-9.5" y="-36" width="19" height="4" fill="#ef4444" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="3" cy="-31" r="2" fill="#1b2234"/>
        </g>
        <!-- P3 Pink (Top, leaping toward Golden Key!) -->
        <g transform="translate(148, 82) rotate(12)">
          <rect x="-10" y="-22" width="20" height="15" rx="5" fill="#ec4899" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-9" y="-16" width="18" height="3.5" fill="#fef08a"/>
          <circle cx="0" cy="-31" r="9.5" fill="#ffe4c4" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="-8" cy="-40" r="4.2" fill="#1e1b4b" stroke="#1b2234" stroke-width="1.8"/>
          <circle cx="8" cy="-40" r="4.2" fill="#1e1b4b" stroke="#1b2234" stroke-width="1.8"/>
          <circle cx="3" cy="-31" r="2" fill="#1b2234"/>
        </g>
        <!-- Comic "2–3P!" Starburst -->
        <g transform="translate(56, 86)">
          <polygon points="0,-30 8,-12 27,-16 14,-2 29,11 11,12 13,29 0,15 -13,29 -11,12 -29,11 -14,-2 -27,-16 -8,-12" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">2–3P!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'san-nhay',
    title: 'Sàn Nhảy Xóm Trọ (Audition)',
    url: './san-nhay/',
    category: 'phan-xa',
    categoryLabel: '⚡ Phản xạ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: '▲▼◀▶ / Space • Online 3P',
    description: 'Nhảy vũ đạo chuẩn Audition 2000 hỗ trợ Solo Online tối đa 3 người/phòng P2P! 9 bài nhạc synth (76–158 BPM, có 2 bài Siêu Dễ & 2 bài Dễ), 4 vũ công, 4K/8K/Phím Đỏ, Finish Move & Fever x2!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Disco stage, mirror ball, dancing spiky hero with headphones, Audition beat bar & arrow strip + PERFECT! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="auSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#14052e"/>
            <stop offset="55%" stop-color="#4c1d95"/>
            <stop offset="100%" stop-color="#be185d"/>
          </linearGradient>
          <linearGradient id="auFloor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1b4b"/>
            <stop offset="100%" stop-color="#070b1a"/>
          </linearGradient>
        </defs>
        <!-- Club backdrop -->
        <rect width="320" height="122" fill="url(#auSky)"/>
        <rect x="0" y="120" width="320" height="80" fill="url(#auFloor)"/>
        <!-- Sweeping spotlights -->
        <polygon points="48,0 12,132 108,132" fill="#38e8ff" opacity="0.18"/>
        <polygon points="272,0 212,132 308,132" fill="#ffe600" opacity="0.18"/>
        <!-- Neon equalizer bars -->
        <g opacity="0.58">
          <rect x="34" y="84" width="12" height="36" rx="3" fill="#ff3d8b"/>
          <rect x="50" y="68" width="12" height="52" rx="3" fill="#ffe600"/>
          <rect x="66" y="78" width="12" height="42" rx="3" fill="#38e8ff"/>
          <rect x="242" y="74" width="12" height="46" rx="3" fill="#38e8ff"/>
          <rect x="258" y="64" width="12" height="56" rx="3" fill="#ffe600"/>
          <rect x="274" y="82" width="12" height="38" rx="3" fill="#ff3d8b"/>
        </g>
        <!-- Mirror Disco Ball -->
        <line x1="160" y1="0" x2="160" y2="18" stroke="#cbd5e1" stroke-width="2.5"/>
        <circle cx="160" cy="30" r="14" fill="#e2e8f0" stroke="#1b2234" stroke-width="2.4"/>
        <rect x="153" y="23" width="5" height="5" fill="#ffffff"/>
        <rect x="162" y="26" width="5" height="5" fill="#38e8ff"/>
        <rect x="155" y="32" width="5" height="5" fill="#fde047"/>
        <!-- Stage horizon neon stripe & perspective grid -->
        <line x1="0" y1="120" x2="320" y2="120" stroke="#38e8ff" stroke-width="3"/>
        <ellipse cx="160" cy="144" rx="54" ry="12" fill="rgba(255,230,0,0.34)" stroke="#ffe600" stroke-width="2"/>
        <!-- Dancing Spiky-Haired Hero (Tý Tóc Dựng with Cyan Headphones doing Disco Point!) -->
        <g transform="translate(160, 140)">
          <!-- Legs -->
          <line x1="-8" y1="-22" x2="-18" y2="2" stroke="#1b2234" stroke-width="11" stroke-linecap="round"/>
          <line x1="-8" y1="-22" x2="-18" y2="2" stroke="#2563eb" stroke-width="6.5" stroke-linecap="round"/>
          <line x1="8" y1="-22" x2="18" y2="0" stroke="#1b2234" stroke-width="11" stroke-linecap="round"/>
          <line x1="8" y1="-22" x2="18" y2="0" stroke="#2563eb" stroke-width="6.5" stroke-linecap="round"/>
          <ellipse cx="-19" cy="4" rx="8" ry="4.5" fill="#ef4444" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="19" cy="2" rx="8" ry="4.5" fill="#ef4444" stroke="#1b2234" stroke-width="2.2"/>
          <!-- Left arm on hip & Right arm pointing to sky! -->
          <line x1="-12" y1="-44" x2="-26" y2="-30" stroke="#1b2234" stroke-width="10" stroke-linecap="round"/>
          <line x1="-12" y1="-44" x2="-26" y2="-30" stroke="#ff6b2b" stroke-width="5.8" stroke-linecap="round"/>
          <line x1="12" y1="-44" x2="32" y2="-70" stroke="#1b2234" stroke-width="10" stroke-linecap="round"/>
          <line x1="12" y1="-44" x2="32" y2="-70" stroke="#ff6b2b" stroke-width="5.8" stroke-linecap="round"/>
          <circle cx="33" cy="-72" r="4.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2"/>
          <!-- Hoodie Torso -->
          <rect x="-13" y="-50" width="26" height="29" rx="8" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-12" y="-39" width="24" height="6" fill="#fde047"/>
          <!-- Head + Headphones + Spiky Hair -->
          <path d="M-16,-64 C-16,-82 16,-82 16,-64" fill="none" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
          <rect x="-19" y="-68" width="6" height="12" rx="3" fill="#0ea5e9" stroke="#1b2234" stroke-width="2"/>
          <rect x="13" y="-68" width="6" height="12" rx="3" fill="#0ea5e9" stroke="#1b2234" stroke-width="2"/>
          <circle cx="0" cy="-64" r="14" fill="#ffdbac" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-14,-68 L-16,-78 L-7,-74 L0,-85 L7,-74 L16,-78 L14,-68 Q0,-73 -14,-68 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="-5" cy="-64" r="2.6" fill="#1b2234"/><circle cx="5" cy="-64" r="2.6" fill="#1b2234"/>
          <path d="M-5,-57 Q0,-53 5,-57" fill="none" stroke="#1b2234" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <!-- Audition Beat Bar + Glowing Sweet Spot -->
        <rect x="44" y="150" width="232" height="14" rx="7" fill="#091229" stroke="#38e8ff" stroke-width="2.4"/>
        <circle cx="226" cy="157" r="7" fill="rgba(255,230,0,0.45)" stroke="#ffe600" stroke-width="2"/>
        <circle cx="222" cy="157" r="5" fill="#ffffff" stroke="#f59e0b" stroke-width="1.8"/>
        <!-- Audition Glossy Arrow Key Strip (3 Green Done, 1 Blue, 1 Red Reverse!) -->
        <g transform="translate(76, 168)">
          <rect x="0" y="0" width="26" height="24" rx="6" fill="#22c55e" stroke="#1b2234" stroke-width="2.2"/>
          <text x="13" y="16" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#ffffff">◀</text>
          <rect x="34" y="0" width="26" height="24" rx="6" fill="#22c55e" stroke="#1b2234" stroke-width="2.2"/>
          <text x="47" y="16" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#ffffff">▲</text>
          <rect x="68" y="0" width="26" height="24" rx="6" fill="#0ea5e9" stroke="#fef08a" stroke-width="2.4"/>
          <text x="81" y="16" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#ffffff">▶</text>
          <rect x="102" y="0" width="26" height="24" rx="6" fill="#f43f5e" stroke="#1b2234" stroke-width="2.2"/>
          <text x="115" y="16" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#ffffff">▼</text>
          <rect x="136" y="0" width="26" height="24" rx="6" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.2"/>
          <text x="149" y="16" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#ffffff">▲</text>
        </g>
        <!-- Comic "PERFECT!" Starburst -->
        <g transform="translate(254, 68)">
          <polygon points="0,-31 9,-13 28,-16 15,-2 30,11 11,12 13,30 0,16 -13,30 -11,12 -30,11 -15,-2 -28,-16 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="4" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="9.2" font-weight="800" fill="#dc2626">PERFECT!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'tiem-banh-tra-sua',
    title: 'Tiệm Bánh & Trà Sữa Xóm Trọ',
    url: './tiem-banh-tra-sua/',
    category: 'phan-xa',
    categoryLabel: '⚡ Phản xạ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Chuột / Kéo thả / 1-4 • A-G',
    description: 'Rót 4 vị Trà Sữa canh Vạch Vàng, rắc Trân Châu/Kem Cheese/Pudding rồi lắc nắp! Nướng 5 loại Bánh (Bông Lan Trứng Muối, Tart Trứng, Donut...) & nâng cấp tiệm!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Striped red-cream bakery awning, boba milk tea, salted-egg cake, cupcake & NGON XỈU! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="tbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="65%" stop-color="#bae6fd"/>
            <stop offset="100%" stop-color="#fef3c7"/>
          </linearGradient>
          <linearGradient id="tbTea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e7b57c"/>
            <stop offset="100%" stop-color="#a8642b"/>
          </linearGradient>
          <linearGradient id="tbCounter" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fcd34d"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
        </defs>
        <!-- Sunny café window sky -->
        <rect width="320" height="156" fill="url(#tbSky)"/>
        <g fill="rgba(255,255,255,0.9)">
          <circle cx="48" cy="60" r="14"/><circle cx="66" cy="54" r="18"/><circle cx="84" cy="60" r="13"/>
          <circle cx="246" cy="52" r="13"/><circle cx="264" cy="46" r="17"/><circle cx="282" cy="52" r="12"/>
        </g>
        <!-- Striped red & cream bakery awning -->
        <g stroke="#1b2234" stroke-width="2.4">
          <path d="M0,0 H40 V22 A20,14 0 0 1 0,22 Z" fill="#ef4444"/>
          <path d="M40,0 H80 V22 A20,14 0 0 1 40,22 Z" fill="#fffbeb"/>
          <path d="M80,0 H120 V22 A20,14 0 0 1 80,22 Z" fill="#ef4444"/>
          <path d="M120,0 H160 V22 A20,14 0 0 1 120,22 Z" fill="#fffbeb"/>
          <path d="M160,0 H200 V22 A20,14 0 0 1 160,22 Z" fill="#ef4444"/>
          <path d="M200,0 H240 V22 A20,14 0 0 1 200,22 Z" fill="#fffbeb"/>
          <path d="M240,0 H280 V22 A20,14 0 0 1 240,22 Z" fill="#ef4444"/>
          <path d="M280,0 H320 V22 A20,14 0 0 1 280,22 Z" fill="#fffbeb"/>
        </g>
        <!-- Warm Oak Bakery Counter -->
        <rect x="0" y="146" width="320" height="54" fill="url(#tbCounter)"/>
        <line x1="0" y1="146" x2="320" y2="146" stroke="#1b2234" stroke-width="3.2"/>
        <rect x="0" y="150" width="320" height="6" fill="rgba(255,255,255,0.35)"/>
        <!-- Happy Tý Tóc Dựng peeking behind counter with chef energy -->
        <g transform="translate(164, 146)">
          <rect x="-24" y="-36" width="48" height="36" rx="12" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-22" y="-18" width="44" height="7" fill="#fde047"/>
          <circle cx="0" cy="-58" r="22" fill="#ffdbac" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-21,-64 L-25,-81 L-10,-75 L-2,-92 L7,-76 L20,-83 L21,-64 Q0,-72 -21,-64 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2.2"/>
          <path d="M-12,-58 Q-8,-64 -4,-58 M4,-58 Q8,-64 12,-58" fill="none" stroke="#1b2234" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M-7,-48 Q0,-40 7,-48 Z" fill="#ef4444" stroke="#1b2234" stroke-width="2"/>
        </g>
        <!-- Glossy Tiger-Stripe Brown Sugar Boba Milk Tea Cup (Left) -->
        <g transform="translate(76, 128)">
          <!-- Striped boba straw -->
          <g transform="translate(10, -48) rotate(12)">
            <rect x="-5" y="-22" width="10" height="44" rx="4" fill="#ffffff" stroke="#1b2234" stroke-width="2.4"/>
            <line x1="-4" y1="-12" x2="4" y2="-16" stroke="#f43f5e" stroke-width="4"/>
            <line x1="-4" y1="-2" x2="4" y2="-6" stroke="#f43f5e" stroke-width="4"/>
            <line x1="-4" y1="8" x2="4" y2="4" stroke="#f43f5e" stroke-width="4"/>
          </g>
          <!-- Cup body -->
          <path d="M-26,-34 L26,-34 L19,36 Q0,41 -19,36 Z" fill="url(#tbTea)" stroke="#1b2234" stroke-width="2.8"/>
          <!-- Cheese foam crown -->
          <path d="M-25,-34 H25 V-20 Q14,-12 5,-20 Q-4,-12 -14,-20 Q-20,-14 -25,-19 Z" fill="#fffdf0"/>
          <!-- Tiger sugar stripes -->
          <path d="M-18,-8 Q-8,5 -15,24 M17,-10 Q7,4 14,22" fill="none" stroke="#4e260c" stroke-width="3.6" stroke-linecap="round" opacity="0.65"/>
          <!-- Glossy boba pearls -->
          <g fill="#231815">
            <circle cx="-11" cy="31" r="4.2"/><circle cx="-2" cy="33" r="4.2"/><circle cx="8" cy="32" r="4.2"/>
            <circle cx="-7" cy="24" r="4"/><circle cx="3" cy="25" r="4"/><circle cx="12" cy="24" r="3.8"/>
          </g>
          <!-- Dome lid & rim -->
          <path d="M-26,-34 A26,24 0 0 1 26,-34 Z" fill="rgba(255,255,255,0.48)" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-29" y="-38" width="58" height="7" rx="3.5" fill="#fef08a" stroke="#1b2234" stroke-width="2.4"/>
        </g>
        <!-- Salted Egg Sponge Cake & Strawberry Cupcake on Plates (Right) -->
        <g transform="translate(232, 148)">
          <ellipse cx="0" cy="18" rx="44" ry="13" fill="#ffffff" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-28,-8 V12 Q0,22 28,12 V-8 Z" fill="#d97706" stroke="#1b2234" stroke-width="2.5"/>
          <ellipse cx="0" cy="-8" rx="28" ry="12" fill="#fbbf24" stroke="#1b2234" stroke-width="2.5"/>
          <!-- Molten cheese & chà bông + salted egg yolk -->
          <path d="M-22,-9 Q0,-20 22,-9 Q16,2 8,-3 Q0,6 -8,-3 Q-16,2 -22,-9 Z" fill="#facc15" stroke="#1b2234" stroke-width="2"/>
          <ellipse cx="0" cy="-12" rx="16" ry="6.5" fill="#b45309" stroke="#78350f" stroke-width="1.6"/>
          <circle cx="0" cy="-16" r="8.5" fill="#f97316" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="-2.5" cy="-18.5" r="2.5" fill="#fed7aa"/>
        </g>
        <!-- Mini Pink Strawberry Cupcake -->
        <g transform="translate(154, 162)">
          <ellipse cx="0" cy="14" rx="26" ry="8" fill="#ffffff" stroke="#1b2234" stroke-width="2.2"/>
          <path d="M-15,-2 L15,-2 L11,14 Q0,17 -11,14 Z" fill="#f472b6" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="0" cy="-4" rx="16" ry="7" fill="#f9a8d4" stroke="#1b2234" stroke-width="2"/>
          <ellipse cx="0" cy="-11" rx="10" ry="5.5" fill="#f9a8d4" stroke="#1b2234" stroke-width="2"/>
          <circle cx="0" cy="-19" r="6" fill="#ef4444" stroke="#1b2234" stroke-width="2"/>
          <ellipse cx="0" cy="-24" rx="4.5" ry="2" fill="#22c55e"/>
        </g>
        <!-- Comic "NGON XỈU!" Starburst -->
        <g transform="translate(254, 78)">
          <polygon points="0,-32 10,-14 30,-17 17,-2 33,11 12,13 14,31 0,17 -14,31 -12,13 -33,11 -17,-2 -30,-17 -10,-14" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="3.5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="8.2" font-weight="800" fill="#dc2626">NGON XỈU!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'khu-vuon-tren-may',
    title: 'Khu Vườn Trên Mây',
    url: './khu-vuon-tren-may/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Giữ tưới chuẩn • Xếp lai tạo • F',
    description: 'Giữ-thả tưới đúng Vùng Xanh, xếp cặp hoa lai tạo 8 Hoa Đột Biến x4, đuổi Quạ Đen trộm hoa, canh vạch cường hóa chậu ★+5 & hứng mưa xu Giờ Nắng Vàng x3!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Sky rainbow, twisting giant beanstalk, fluffy cloud deck, pots, blooms & hot air balloon
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="kvSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2499ff"/>
            <stop offset="60%" stop-color="#7cd8ff"/>
            <stop offset="100%" stop-color="#fff3c4"/>
          </linearGradient>
          <linearGradient id="kvCloud" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="70%" stop-color="#e0f2fe"/>
            <stop offset="100%" stop-color="#bae6fd"/>
          </linearGradient>
          <linearGradient id="kvGoldPot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#kvSky)"/>
        <!-- Soft Rainbow Arc -->
        <g fill="none" stroke-width="5" opacity="0.55">
          <path d="M18,175 A145,125 0 0 1 302,175" stroke="#ef4444"/>
          <path d="M23,175 A140,120 0 0 1 297,175" stroke="#facc15"/>
          <path d="M28,175 A135,115 0 0 1 292,175" stroke="#22c55e"/>
          <path d="M33,175 A130,110 0 0 1 287,175" stroke="#38bdf8"/>
        </g>
        <!-- Sun -->
        <circle cx="54" cy="40" r="20" fill="#fef08a" stroke="#f59e0b" stroke-width="2.2"/>
        <!-- Giant Central Beanstalk -->
        <path d="M156,200 Q144,150 162,102 Q176,55 154,0" fill="none" stroke="#1b2234" stroke-width="19" stroke-linecap="round"/>
        <path d="M156,200 Q144,150 162,102 Q176,55 154,0" fill="none" stroke="#16a34a" stroke-width="13" stroke-linecap="round"/>
        <path d="M164,200 Q176,150 156,102 Q144,55 166,0" fill="none" stroke="#1b2234" stroke-width="15" stroke-linecap="round"/>
        <path d="M164,200 Q176,150 156,102 Q144,55 166,0" fill="none" stroke="#4ade80" stroke-width="9" stroke-linecap="round"/>
        <!-- Beanstalk leaves -->
        <path d="M148,74 Q124,58 112,72 Q128,88 148,74 Z" fill="#22c55e" stroke="#1b2234" stroke-width="2.2"/>
        <path d="M170,46 Q194,30 206,44 Q190,60 170,46 Z" fill="#4ade80" stroke="#1b2234" stroke-width="2.2"/>
        <!-- Floating Hot Air Balloon (Top Right) -->
        <g transform="translate(268, 52)">
          <line x1="-6" y1="8" x2="-5" y2="18" stroke="#1b2234" stroke-width="1.8"/>
          <line x1="6" y1="8" x2="5" y2="18" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="-7" y="17" width="14" height="9" rx="2.5" fill="#d97706" stroke="#1b2234" stroke-width="2"/>
          <circle cx="0" cy="-7" r="18" fill="#ef4444" stroke="#1b2234" stroke-width="2.4"/>
          <ellipse cx="0" cy="-7" rx="9" ry="17.5" fill="#fde047" stroke="#1b2234" stroke-width="2"/>
          <ellipse cx="0" cy="-7" rx="3.2" ry="17.5" fill="#38bdf8"/>
        </g>
        <!-- Fluffy Cloud Deck -->
        <g fill="#1b2234">
          <circle cx="52" cy="166" r="24"/><circle cx="96" cy="162" r="27"/><circle cx="144" cy="164" r="28"/>
          <circle cx="192" cy="164" r="28"/><circle cx="240" cy="162" r="27"/><circle cx="276" cy="166" r="23"/>
        </g>
        <g fill="url(#kvCloud)">
          <circle cx="52" cy="164" r="22"/><circle cx="96" cy="160" r="25"/><circle cx="144" cy="162" r="26"/>
          <circle cx="192" cy="162" r="26"/><circle cx="240" cy="160" r="25"/><circle cx="276" cy="164" r="21"/>
          <rect x="46" y="143" width="234" height="24" rx="12" fill="#ffffff"/>
        </g>
        <!-- Left Pot (Porcelain) + Sunflower -->
        <g transform="translate(82, 146)">
          <path d="M0,-14 Q-4,-34 0,-48" fill="none" stroke="#15803d" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(0, -52)">
            <circle cx="0" cy="-12" r="5" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="10" cy="-6" r="5" fill="#fbbf24" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="10" cy="6" r="5" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="0" cy="12" r="5" fill="#fbbf24" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="-10" cy="6" r="5" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="-10" cy="-6" r="5" fill="#fbbf24" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="0" cy="0" r="9" fill="#713f12" stroke="#1b2234" stroke-width="2.2"/>
          </g>
          <polygon points="-18,-14 18,-14 13,10 -13,10" fill="#bae6fd" stroke="#1b2234" stroke-width="2.4"/>
          <rect x="-21" y="-19" width="42" height="7" rx="3.5" fill="#38bdf8" stroke="#1b2234" stroke-width="2.2"/>
        </g>
        <!-- Center-Right Golden Dragon Pot (+5 Stars) + Red Rose -->
        <g transform="translate(212, 146)">
          <path d="M0,-14 Q4,-34 0,-48" fill="none" stroke="#16a34a" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(0, -52)">
            <circle cx="0" cy="0" r="14" fill="#be123c" stroke="#1b2234" stroke-width="2.2"/>
            <circle cx="-5" cy="-4" r="7" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="5" cy="-4" r="7" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>
            <circle cx="0" cy="3" r="7.5" fill="#fb7185" stroke="#1b2234" stroke-width="1.8"/>
          </g>
          <polygon points="-19,-14 19,-14 14,10 -14,10" fill="url(#kvGoldPot)" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="-2" r="4.5" fill="#ef4444" stroke="#1b2234" stroke-width="1.6"/>
          <rect x="-22" y="-19" width="44" height="7" rx="3.5" fill="#fbbf24" stroke="#1b2234" stroke-width="2.2"/>
          <text x="0" y="-24" text-anchor="middle" font-family="Coiny, sans-serif" font-size="10" fill="#fde047">★★★</text>
        </g>
        <!-- Pink Lotus Pot (Far Right) -->
        <g transform="translate(270, 148)">
          <path d="M0,-12 L0,-40" stroke="#10b981" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="0" cy="-42" rx="14" ry="8" fill="#f472b6" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="0" cy="-45" rx="8" ry="10" fill="#fbcfe8" stroke="#1b2234" stroke-width="2"/>
          <polygon points="-15,-12 15,-12 11,8 -11,8" fill="#e07a47" stroke="#1b2234" stroke-width="2.2"/>
          <rect x="-18" y="-17" width="36" height="6" rx="3" fill="#f59e6c" stroke="#1b2234" stroke-width="2"/>
        </g>
        <!-- Comic "NỞ RỘ!" Starburst -->
        <g transform="translate(156, 118)">
          <polygon points="0,-24 7,-10 22,-13 12,-2 24,9 9,10 11,24 0,13 -11,24 -9,10 -24,9 -12,-2 -22,-13 -7,-10" fill="#ffe600" stroke="#1b2234" stroke-width="2.4" stroke-linejoin="round"/>
          <text x="0" y="4.5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="10.2" font-weight="800" fill="#dc2626">NỞ RỘ!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'co-tuong',
    title: 'Cờ Tướng Xóm Trọ',
    url: './co-tuong/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU GẮT', className: 'ribbon-fire' },
    controls: 'Chuột / Chạm • 5 Phòng P2P',
    description: 'Cờ Tướng chuẩn luật Chiếu bí & Lộ mặt Tướng — vẽ mũi tên chiến thuật, đặt trước nước đi (Premove), thư viện Khai cuộc/Cờ Thế + xếp bàn FEN & 8 loại đồng hồ bấm giờ!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Carved Xiangqi board, glowing Sở Hà river, octagonal Ruby-Gold vs Obsidian-Cyan tokens & CHIẾU! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ctWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fdf2d6"/>
            <stop offset="100%" stop-color="#e5bd78"/>
          </linearGradient>
          <linearGradient id="ctRiver" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0ea5e9"/>
            <stop offset="100%" stop-color="#0369a1"/>
          </linearGradient>
          <linearGradient id="ctRedGem" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ff6b6b"/>
            <stop offset="100%" stop-color="#991b1b"/>
          </linearGradient>
          <linearGradient id="ctBlkGem" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="100%" stop-color="#091124"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="#27153b"/>
        <rect x="14" y="10" width="292" height="180" rx="12" fill="url(#ctWood)" stroke="#1b2234" stroke-width="3.2"/>
        <!-- Glowing Sở Hà - Hán Giới River -->
        <rect x="16" y="84" width="288" height="32" fill="url(#ctRiver)"/>
        <path d="M22 96 Q40 91 58 96 T94 96 T130 96 T166 96 T202 96 T238 96 T274 96" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="2"/>
        <text x="90" y="105" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#fef08a">SỞ HÀ</text>
        <text x="230" y="105" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="14" font-weight="800" fill="#fef08a">HÁN GIỚI</text>
        <!-- Xiangqi Grid & Palace -->
        <g stroke="#5c2d16" stroke-width="2">
          <line x1="36" y1="22" x2="284" y2="22"/><line x1="36" y1="53" x2="284" y2="53"/><line x1="36" y1="84" x2="284" y2="84"/>
          <line x1="36" y1="116" x2="284" y2="116"/><line x1="36" y1="147" x2="284" y2="147"/><line x1="36" y1="178" x2="284" y2="178"/>
          <line x1="36" y1="22" x2="36" y2="178"/><line x1="98" y1="22" x2="98" y2="84"/><line x1="98" y1="116" x2="98" y2="178"/>
          <line x1="160" y1="22" x2="160" y2="84"/><line x1="160" y1="116" x2="160" y2="178"/>
          <line x1="222" y1="22" x2="222" y2="84"/><line x1="222" y1="116" x2="222" y2="178"/>
          <line x1="284" y1="22" x2="284" y2="178"/>
          <line x1="98" y1="22" x2="222" y2="84" stroke="rgba(185,28,28,0.45)"/>
          <line x1="222" y1="22" x2="98" y2="84" stroke="rgba(185,28,28,0.45)"/>
        </g>
        <!-- Octagonal Black General (Obsidian-Cyan) -->
        <g transform="translate(104, 54)">
          <polygon points="-14,-32 14,-32 32,-14 32,14 14,32 -14,32 -32,14 -32,-14" fill="url(#ctBlkGem)" stroke="#1b2234" stroke-width="3"/>
          <polygon points="-11,-25 11,-25 25,-11 25,11 11,25 -11,25 -25,11 -25,-11" fill="#0f213d" stroke="#22d3ee" stroke-width="2.5"/>
          <polygon points="-12,4 -14,-10 -6,-4 0,-16 6,-4 14,-10 12,4" fill="#67e8f9" stroke="#1b2234" stroke-width="2" stroke-linejoin="round"/>
          <rect x="-12" y="10" width="24" height="13" rx="6.5" fill="#083344" stroke="#67e8f9" stroke-width="1.6"/>
          <text x="0" y="20" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="11" font-weight="800" fill="#ecfeff">將</text>
        </g>
        <!-- Octagonal Red Cannon Firing (Ruby-Gold) -->
        <g transform="translate(178, 146)">
          <polygon points="-14,-32 14,-32 32,-14 32,14 14,32 -14,32 -32,14 -32,-14" fill="url(#ctRedGem)" stroke="#1b2234" stroke-width="3"/>
          <polygon points="-11,-25 11,-25 25,-11 25,11 11,25 -11,25 -25,11 -25,-11" fill="#fffbeb" stroke="#facc15" stroke-width="2.5"/>
          <g transform="translate(-2, -4) rotate(-25)">
            <rect x="-11" y="-5" width="22" height="10" rx="4" fill="#dc2626" stroke="#1b2234" stroke-width="2.2"/>
            <rect x="-2" y="-5" width="4" height="10" fill="#facc15"/>
          </g>
          <circle cx="-5" cy="4" r="5" fill="#facc15" stroke="#1b2234" stroke-width="2"/>
          <rect x="-12" y="10" width="24" height="13" rx="6.5" fill="#b91c1c" stroke="#fef08a" stroke-width="1.6"/>
          <text x="0" y="20" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="11" font-weight="800" fill="#fffbeb">炮</text>
        </g>
        <!-- Octagonal Red Chariot (Left Bottom) -->
        <g transform="translate(72, 148)">
          <polygon points="-12,-27 12,-27 27,-12 27,12 12,27 -12,27 -27,12 -27,-12" fill="url(#ctRedGem)" stroke="#1b2234" stroke-width="2.8"/>
          <polygon points="-9,-21 9,-21 21,-9 21,9 9,21 -9,21 -21,9 -21,-9" fill="#fffbeb" stroke="#facc15" stroke-width="2.2"/>
          <circle cx="0" cy="-4" r="10" fill="#dc2626" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="0" cy="-4" r="4.5" fill="#facc15" stroke="#1b2234" stroke-width="1.6"/>
          <rect x="-11" y="8" width="22" height="12" rx="6" fill="#b91c1c" stroke="#fef08a" stroke-width="1.5"/>
          <text x="0" y="17.5" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="10" font-weight="800" fill="#fffbeb">俥</text>
        </g>
        <!-- Comic "CHIẾU!" Starburst -->
        <g transform="translate(256, 56)">
          <polygon points="0,-32 9,-13 28,-17 15,-2 31,11 12,12 14,30 0,16 -14,30 -12,12 -31,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">CHIẾU!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'co-up',
    title: 'Cờ Úp Xóm Trọ',
    url: './co-up/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU HOT', className: 'ribbon-fire' },
    controls: 'Lật Quân • 5 Phòng P2P',
    description: '15 quân úp ngẫu nhiên mỗi bên — đi nước đầu là lật quân bất ngờ, Sĩ & Tượng qua sông tự do! 3 bộ quân giữ chữ siêu nét, 5 phòng Online P2P, Chat & AI công bằng 3 cấp!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Mystic Xiangqi board with face-down ? tokens, glowing mid-flip Xe reveal, crossing Advisor & LẬT QUÂN! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cuWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f7dca0"/>
            <stop offset="100%" stop-color="#dfb165"/>
          </linearGradient>
          <linearGradient id="cuRiver" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0369a1"/>
          </linearGradient>
          <radialGradient id="cuRedBack" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#f87171"/>
            <stop offset="65%" stop-color="#b91c1c"/>
            <stop offset="100%" stop-color="#7f1d1d"/>
          </radialGradient>
          <radialGradient id="cuBlkBack" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="65%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </radialGradient>
          <radialGradient id="cuIvory" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#fffef7"/>
            <stop offset="70%" stop-color="#f9e3b4"/>
            <stop offset="100%" stop-color="#d49d51"/>
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="#2e1065"/>
        <rect x="14" y="10" width="292" height="180" rx="12" fill="url(#cuWood)" stroke="#1b2234" stroke-width="3.2"/>
        <!-- Flowing Sở Hà - Hán Giới River -->
        <rect x="16" y="84" width="288" height="32" fill="url(#cuRiver)"/>
        <path d="M22 96 Q40 91 58 96 T94 96 T130 96 T166 96 T202 96 T238 96 T274 96" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="2"/>
        <text x="86" y="104" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="13.5" font-weight="800" fill="#fff8dc">楚河 · SỞ HÀ</text>
        <text x="234" y="104" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="13.5" font-weight="800" fill="#fff8dc">HÁN GIỚI · 漢界</text>
        <!-- Grid lines -->
        <g stroke="#4a2109" stroke-width="2">
          <line x1="36" y1="22" x2="284" y2="22"/><line x1="36" y1="53" x2="284" y2="53"/><line x1="36" y1="84" x2="284" y2="84"/>
          <line x1="36" y1="116" x2="284" y2="116"/><line x1="36" y1="147" x2="284" y2="147"/><line x1="36" y1="178" x2="284" y2="178"/>
          <line x1="36" y1="22" x2="36" y2="178"/><line x1="98" y1="22" x2="98" y2="84"/><line x1="98" y1="116" x2="98" y2="178"/>
          <line x1="160" y1="22" x2="160" y2="84"/><line x1="160" y1="116" x2="160" y2="178"/>
          <line x1="222" y1="22" x2="222" y2="84"/><line x1="222" y1="116" x2="222" y2="178"/>
          <line x1="284" y1="22" x2="284" y2="178"/>
        </g>
        <!-- Face-down Black Mystery Pieces (?) on top -->
        <g transform="translate(98, 52)">
          <circle cx="1.5" cy="4" r="24" fill="rgba(15,23,42,0.35)"/>
          <circle cx="0" cy="0" r="24" fill="url(#cuBlkBack)" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="19" fill="none" stroke="#94a3b8" stroke-width="2"/>
          <text x="0" y="9" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="26" font-weight="800" fill="#e2e8f0">?</text>
        </g>
        <g transform="translate(160, 52)">
          <circle cx="1.5" cy="4" r="24" fill="rgba(15,23,42,0.35)"/>
          <circle cx="0" cy="0" r="24" fill="url(#cuIvory)" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="19" fill="none" stroke="#142430" stroke-width="2.2"/>
          <text x="0" y="8" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="25" font-weight="800" fill="#142430">將</text>
        </g>
        <!-- Face-down Red Mystery Piece (?) bottom left -->
        <g transform="translate(72, 148)">
          <circle cx="1.5" cy="4" r="24" fill="rgba(15,23,42,0.35)"/>
          <circle cx="0" cy="0" r="24" fill="url(#cuRedBack)" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="19" fill="none" stroke="#fde68a" stroke-width="2"/>
          <text x="0" y="9" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="26" font-weight="800" fill="#fef3c7">?</text>
        </g>
        <!-- Glowing Golden Flip Arc & Just-Revealed Red Chariot (俥)!! -->
        <path d="M98 148 Q138 118 176 138" fill="none" stroke="#fde047" stroke-width="4" stroke-dasharray="6,5" stroke-linecap="round"/>
        <g transform="translate(184, 142)">
          <circle cx="0" cy="0" r="34" fill="rgba(253,224,71,0.45)"/>
          <circle cx="2" cy="5" r="27" fill="rgba(15,23,42,0.38)"/>
          <circle cx="0" cy="0" r="27" fill="url(#cuIvory)" stroke="#1b2234" stroke-width="3"/>
          <circle cx="0" cy="0" r="21.5" fill="none" stroke="#c81e1e" stroke-width="2.4"/>
          <text x="0" y="9" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="28" font-weight="800" fill="#c81e1e">俥</text>
        </g>
        <!-- Comic "LẬT QUÂN!" Starburst -->
        <g transform="translate(256, 56)">
          <polygon points="0,-32 9,-13 28,-17 15,-2 31,11 12,12 14,30 0,16 -14,30 -12,12 -31,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="4.5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="9.5" font-weight="800" fill="#dc2626">LẬT QUÂN!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'co-vua',
    title: 'Cờ Vua Xóm Trọ',
    url: './co-vua/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU GẮT', className: 'ribbon-fire' },
    controls: 'Chuột / Chạm • 5 Phòng Online',
    description: 'Cờ Vua chuẩn FIDE — vẽ mũi tên chiến thuật, đặt trước nước đi (Premove), thư viện Khai cuộc/Cờ Thế + xếp bàn FEN, 8 loại đồng hồ, 3 bộ quân & 5 phòng P2P!',
    ctaClass: 'cta-blue',
    // Custom 16:10 inline SVG cover art: Cyber-Royal chess board with Pearl-Gold Sovereign King vs Obsidian-Neon Knight & CHIẾU BÍ! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cvBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1b4b"/>
            <stop offset="100%" stop-color="#090d1f"/>
          </linearGradient>
          <linearGradient id="cvWhite" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#94a3b8"/>
          </linearGradient>
          <linearGradient id="cvBlack" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#4338ca"/>
            <stop offset="100%" stop-color="#090b1a"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#cvBg)"/>
        <!-- Stylized 6x4 Cyber Chess Board -->
        <g transform="translate(20, 14)">
          <rect x="-4" y="-4" width="288" height="176" rx="12" fill="#312e81" stroke="#1b2234" stroke-width="3.2"/>
          <g>
            <rect x="0" y="0" width="46.6" height="42" fill="#e2f1ff"/><rect x="46.6" y="0" width="46.6" height="42" fill="#3b6ea5"/>
            <rect x="93.2" y="0" width="46.6" height="42" fill="#e2f1ff"/><rect x="139.8" y="0" width="46.6" height="42" fill="#3b6ea5"/>
            <rect x="186.4" y="0" width="46.6" height="42" fill="#e2f1ff"/><rect x="233" y="0" width="47" height="42" fill="#3b6ea5"/>

            <rect x="0" y="42" width="46.6" height="42" fill="#3b6ea5"/><rect x="46.6" y="42" width="46.6" height="42" fill="#e2f1ff"/>
            <rect x="93.2" y="42" width="46.6" height="42" fill="#fde047"/><rect x="139.8" y="42" width="46.6" height="42" fill="#e2f1ff"/>
            <rect x="186.4" y="42" width="46.6" height="42" fill="#3b6ea5"/><rect x="233" y="42" width="47" height="42" fill="#e2f1ff"/>

            <rect x="0" y="84" width="46.6" height="42" fill="#e2f1ff"/><rect x="46.6" y="84" width="46.6" height="42" fill="#3b6ea5"/>
            <rect x="93.2" y="84" width="46.6" height="42" fill="#e2f1ff"/><rect x="139.8" y="84" width="46.6" height="42" fill="#3b6ea5"/>
            <rect x="186.4" y="84" width="46.6" height="42" fill="#fde047"/><rect x="233" y="84" width="47" height="42" fill="#3b6ea5"/>

            <rect x="0" y="126" width="46.6" height="42" fill="#3b6ea5"/><rect x="46.6" y="126" width="46.6" height="42" fill="#e2f1ff"/>
            <rect x="93.2" y="126" width="46.6" height="42" fill="#3b6ea5"/><rect x="139.8" y="126" width="46.6" height="42" fill="#e2f1ff"/>
            <rect x="186.4" y="126" width="46.6" height="42" fill="#3b6ea5"/><rect x="233" y="126" width="47" height="42" fill="#e2f1ff"/>
          </g>
        </g>
        <!-- Cyberpunk White Sovereign King (Left-Center) -->
        <g transform="translate(106, 114)">
          <ellipse cx="0" cy="40" rx="34" ry="7" fill="rgba(10,15,32,0.4)"/>
          <polygon points="-32,36 -27,27 27,27 32,36 25,40 -25,40" fill="url(#cvWhite)" stroke="#1b2234" stroke-width="3"/>
          <rect x="-22" y="30" width="44" height="5" rx="2.5" fill="#facc15" stroke="#1b2234" stroke-width="1.6"/>
          <polygon points="-24,27 -17,2 -26,-15 -11,-24 0,-18 11,-24 26,-15 17,2 24,27" fill="url(#cvWhite)" stroke="#1b2234" stroke-width="3" stroke-linejoin="round"/>
          <rect x="-20" y="0" width="40" height="7" rx="3.5" fill="#facc15" stroke="#1b2234" stroke-width="2.2"/>
          <polygon points="0,-13 8,-5 0,3 -8,-5" fill="#38bdf8" stroke="#1b2234" stroke-width="2.2"/>
          <polygon points="-4,-44 4,-44 4,-36 11,-36 11,-28 4,-28 4,-21 -4,-21 -4,-28 -11,-28 -11,-36 -4,-36" fill="#facc15" stroke="#1b2234" stroke-width="2.4"/>
        </g>
        <!-- Cyberpunk Black Neon-Mane Knight (Right-Center) -->
        <g transform="translate(206, 116)">
          <ellipse cx="0" cy="38" rx="32" ry="7" fill="rgba(10,15,32,0.4)"/>
          <polygon points="-30,34 -25,25 25,25 30,34 23,38 -23,38" fill="url(#cvBlack)" stroke="#1b2234" stroke-width="3"/>
          <rect x="-20" y="28" width="40" height="5" rx="2.5" fill="#f43f5e" stroke="#1b2234" stroke-width="1.6"/>
          <polygon points="4,-35 23,-26 15,-16 28,-7 18,3 25,13 15,25 3,22" fill="#f43f5e" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="-20,25 -13,6 -2,1 -13,3 -26,-3 -28,-12 -14,-24 -9,-37 2,-28 14,-22 16,-3 11,11 19,25" fill="url(#cvBlack)" stroke="#1b2234" stroke-width="3" stroke-linejoin="round"/>
          <polygon points="-15,-15 -3,-18 -6,-11" fill="#e879f9" stroke="#1b2234" stroke-width="1.8"/>
        </g>
        <!-- Comic "CHIẾU BÍ!" Starburst -->
        <g transform="translate(262, 50)">
          <polygon points="0,-32 9,-13 28,-17 15,-2 31,11 12,12 14,30 0,16 -14,30 -12,12 -31,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="4" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="9.5" font-weight="800" fill="#dc2626">CHIẾU BÍ!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'co-vay',
    title: 'Cờ Vây Xóm Trọ',
    url: './co-vay/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU GẮT', className: 'ribbon-fire' },
    controls: '9×9 / 13×13 / 19×19 • 5 Phòng P2P',
    description: 'Đấu Cờ Vây chuẩn luật Khí, Bốc quân, Cướp cờ (Ko), Komi & Bản đồ xem đất! 3 bộ quân phá cách (Ngọc Quang, Trân Châu/Bánh Bao, Sò & Đá), 5 phòng Online P2P & AI 3 cấp!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Kaya Goban with glowing Obsidian-Cyan & Pearl-Gold Go stones surrounding an Atari group + VÂY GỌN! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gvWood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f7d892"/>
            <stop offset="55%" stop-color="#e5b35c"/>
            <stop offset="100%" stop-color="#c98e38"/>
          </linearGradient>
          <radialGradient id="gvBlk" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#4f46e5"/>
            <stop offset="45%" stop-color="#1e1b4b"/>
            <stop offset="100%" stop-color="#060814"/>
          </radialGradient>
          <radialGradient id="gvWht" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="65%" stop-color="#fefce8"/>
            <stop offset="100%" stop-color="#cbd5e1"/>
          </radialGradient>
        </defs>
        <!-- Deep emerald tabletop & carved Kaya goban -->
        <rect width="320" height="200" fill="#1e1b4b"/>
        <rect x="14" y="10" width="292" height="180" rx="12" fill="url(#gvWood)" stroke="#1b2234" stroke-width="3.2"/>
        <!-- Go Grid Lines -->
        <g stroke="#451a03" stroke-width="2">
          <line x1="42" y1="28" x2="278" y2="28"/><line x1="42" y1="64" x2="278" y2="64"/>
          <line x1="42" y1="100" x2="278" y2="100"/><line x1="42" y1="136" x2="278" y2="136"/>
          <line x1="42" y1="172" x2="278" y2="172"/>
          <line x1="42" y1="28" x2="42" y2="172"/><line x1="89" y1="28" x2="89" y2="172"/>
          <line x1="136" y1="28" x2="136" y2="172"/><line x1="183" y1="28" x2="183" y2="172"/>
          <line x1="230" y1="28" x2="230" y2="172"/><line x1="278" y1="28" x2="278" y2="172"/>
        </g>
        <!-- Hoshi Star dots -->
        <circle cx="89" cy="64" r="3.5" fill="#1b2234"/>
        <circle cx="230" cy="136" r="3.5" fill="#1b2234"/>
        <!-- Glowing Cyan Territory Markers (Left side) -->
        <g fill="rgba(15,23,42,0.72)" stroke="#38bdf8" stroke-width="1.8">
          <rect x="36" y="22" width="12" height="12" transform="rotate(45 42 28)"/>
          <rect x="36" y="58" width="12" height="12" transform="rotate(45 42 64)"/>
        </g>
        <!-- Surrounded White Pearl Stones (Atari pulse!) -->
        <g transform="translate(136, 100)">
          <circle cx="0" cy="0" r="22" fill="none" stroke="#ef4444" stroke-width="3.2" stroke-dasharray="5,4"/>
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.3)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvWht)" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="13" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="#ffffff"/>
        </g>
        <g transform="translate(183, 100)">
          <circle cx="0" cy="0" r="22" fill="none" stroke="#ef4444" stroke-width="3.2" stroke-dasharray="5,4"/>
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.3)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvWht)" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="13" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="#ffffff"/>
        </g>
        <!-- Surrounding Obsidian-Cyan Gem Stones! -->
        <g transform="translate(136, 64)">
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.34)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvBlk)" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-12,9 A14,14 0 0 0 13,-4" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="rgba(186,230,253,0.55)"/>
        </g>
        <g transform="translate(183, 64)">
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.34)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvBlk)" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-12,9 A14,14 0 0 0 13,-4" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="rgba(186,230,253,0.55)"/>
        </g>
        <g transform="translate(89, 100)">
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.34)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvBlk)" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-12,9 A14,14 0 0 0 13,-4" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="rgba(186,230,253,0.55)"/>
        </g>
        <g transform="translate(136, 136)">
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.34)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvBlk)" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-12,9 A14,14 0 0 0 13,-4" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="rgba(186,230,253,0.55)"/>
        </g>
        <g transform="translate(183, 136)">
          <circle cx="2" cy="4" r="18" fill="rgba(15,23,42,0.34)"/>
          <circle cx="0" cy="0" r="18" fill="url(#gvBlk)" stroke="#1b2234" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="6" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
          <ellipse cx="-6" cy="-7" rx="5.5" ry="3" transform="rotate(-30 -6 -7)" fill="rgba(186,230,253,0.55)"/>
        </g>
        <!-- Extra Pearl Stone on right -->
        <g transform="translate(230, 172)">
          <circle cx="0" cy="0" r="16" fill="url(#gvWht)" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="11" fill="none" stroke="#f59e0b" stroke-width="1.6"/>
        </g>
        <!-- Comic "VÂY GỌN!" Starburst -->
        <g transform="translate(260, 56)">
          <polygon points="0,-32 9,-13 28,-17 15,-2 31,11 12,12 14,30 0,16 -14,30 -12,12 -31,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="4.5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="9.5" font-weight="800" fill="#dc2626">VÂY GỌN!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'co-ca-ngua',
    title: 'Cờ Cá Ngựa Xóm Trọ',
    url: './co-ca-ngua/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU HOT', className: 'ribbon-fire' },
    controls: '2–4P Online • Chọn Avatar',
    description: 'Đua ngựa tuổi thơ 2–4 người Online P2P, Chung máy hoặc đấu Bot! Chọn Avatar ảnh làm quân cờ đầu trận (ai chọn trước được trước) hoặc bàn cờ thường, 3 giao diện quân, tung 1/6 ra chuồng, đá bay đối thủ!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: 4-corner Ludo board, glossy Red horse + framed Avatar token, tumbling red-6 die & ĐÁ BAY! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ccnBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="ccnBoard" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fffef5"/>
            <stop offset="100%" stop-color="#fef3c7"/>
          </linearGradient>
          <linearGradient id="ccnRedHorse" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ff6b6b"/>
            <stop offset="55%" stop-color="#ef4444"/>
            <stop offset="100%" stop-color="#991b1b"/>
          </linearGradient>
          <linearGradient id="ccnBlueAv" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#60a5fa"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
          <linearGradient id="ccnDie" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#e2e8f0"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#ccnBg)"/>
        <!-- 4-corner Ludo Board -->
        <g transform="translate(22, 10)">
          <rect x="0" y="0" width="276" height="180" rx="14" fill="url(#ccnBoard)" stroke="#1b2234" stroke-width="3.2"/>
          <!-- 4 Colored Stables -->
          <rect x="10" y="10" width="96" height="62" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="2.6"/>
          <rect x="170" y="10" width="96" height="62" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2.6"/>
          <rect x="10" y="108" width="96" height="62" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2.6"/>
          <rect x="170" y="108" width="96" height="62" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="2.6"/>
          <!-- Paddock circles -->
          <g fill="#ffffff" stroke="#1b2234" stroke-width="1.8" opacity="0.9">
            <circle cx="38" cy="31" r="8"/><circle cx="78" cy="31" r="8"/><circle cx="38" cy="53" r="8"/><circle cx="78" cy="53" r="8"/>
            <circle cx="198" cy="31" r="8"/><circle cx="238" cy="31" r="8"/><circle cx="198" cy="53" r="8"/><circle cx="238" cy="53" r="8"/>
            <circle cx="38" cy="129" r="8"/><circle cx="78" cy="129" r="8"/><circle cx="38" cy="151" r="8"/><circle cx="78" cy="151" r="8"/>
            <circle cx="198" cy="129" r="8"/><circle cx="238" cy="129" r="8"/><circle cx="198" cy="151" r="8"/><circle cx="238" cy="151" r="8"/>
          </g>
          <!-- Cross Track + Colored Ladders -->
          <rect x="114" y="10" width="48" height="160" rx="6" fill="#fffbeb" stroke="#cbd5e1" stroke-width="1.8"/>
          <rect x="10" y="76" width="256" height="28" rx="6" fill="#fffbeb" stroke="#cbd5e1" stroke-width="1.8"/>
          <!-- Finish Ladder Stripes -->
          <rect x="130" y="16" width="16" height="58" rx="4" fill="#22c55e" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="130" y="106" width="16" height="58" rx="4" fill="#3b82f6" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="18" y="83" width="96" height="14" rx="4" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>
          <rect x="162" y="83" width="96" height="14" rx="4" fill="#eab308" stroke="#1b2234" stroke-width="1.8"/>
          <!-- Central Trophy Star Hub -->
          <polygon points="116,74 160,74 138,90" fill="#22c55e" stroke="#1b2234" stroke-width="1.8"/>
          <polygon points="160,74 160,106 138,90" fill="#eab308" stroke="#1b2234" stroke-width="1.8"/>
          <polygon points="116,106 160,106 138,90" fill="#3b82f6" stroke="#1b2234" stroke-width="1.8"/>
          <polygon points="116,74 116,106 138,90" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>
          <circle cx="138" cy="90" r="11" fill="#fde047" stroke="#1b2234" stroke-width="2.2"/>
          <text x="138" y="94.5" text-anchor="middle" font-family="Coiny, sans-serif" font-size="11" fill="#b45309">★</text>
        </g>
        <!-- Glossy 3D Red Horse Piece (Left-Center) -->
        <g transform="translate(108, 102)">
          <ellipse cx="0" cy="34" rx="26" ry="7" fill="rgba(15,23,42,0.34)"/>
          <ellipse cx="0" cy="30" rx="22" ry="9" fill="#991b1b" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="0" cy="25" rx="20" ry="7.5" fill="#ef4444" stroke="#1b2234" stroke-width="2.4"/>
          <path d="M-12,24 C-13,4 -16,-11 -5,-23 L2,-34 L7,-23 C14,-21 20,-12 19,-4 C18,1 12,1 9,-2 C9,8 13,18 14,24 Z" fill="url(#ccnRedHorse)" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M-8,-20 Q-16,-9 -12,6" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
          <circle cx="7" cy="-14" r="3.4" fill="#ffffff" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="8" cy="-14" r="1.5" fill="#1b2234"/>
        </g>
        <!-- Framed Avatar Token Piece (Right-Center, showing custom avatar mode!) -->
        <g transform="translate(198, 114)">
          <ellipse cx="0" cy="28" rx="25" ry="6.5" fill="rgba(15,23,42,0.34)"/>
          <circle cx="0" cy="4" r="24" fill="url(#ccnBlueAv)" stroke="#1b2234" stroke-width="2.8"/>
          <circle cx="0" cy="4" r="20" fill="#fde047" stroke="#1b2234" stroke-width="1.8"/>
          <circle cx="0" cy="4" r="17" fill="#dbeafe" stroke="#1b2234" stroke-width="1.6"/>
          <!-- Mini Cartoon Avatar Portrait inside frame -->
          <circle cx="0" cy="6" r="10.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2"/>
          <path d="M-10,3 L-11,-5 L-3,-2 L1,-9 L5,-2 L11,-5 L10,3 Q0,-1 -10,3 Z" fill="#1e293b" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="-3.5" cy="5.5" r="1.8" fill="#1b2234"/>
          <circle cx="3.5" cy="5.5" r="1.8" fill="#1b2234"/>
          <path d="M-4,10 Q0,13.5 4,10" fill="none" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>
          <rect x="-15" y="-23" width="30" height="12" rx="6" fill="#2563eb" stroke="#1b2234" stroke-width="1.8"/>
          <text x="0" y="-14" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="8" font-weight="800" fill="#fef08a">AVATAR</text>
        </g>
        <!-- Tumbling 3D Die showing 6! -->
        <g transform="translate(64, 150) rotate(-14)">
          <rect x="-18" y="-18" width="36" height="36" rx="8" fill="url(#ccnDie)" stroke="#1b2234" stroke-width="2.8"/>
          <circle cx="-8" cy="-9" r="3.4" fill="#dc2626"/><circle cx="8" cy="-9" r="3.4" fill="#dc2626"/>
          <circle cx="-8" cy="0" r="3.4" fill="#dc2626"/><circle cx="8" cy="0" r="3.4" fill="#dc2626"/>
          <circle cx="-8" cy="9" r="3.4" fill="#dc2626"/><circle cx="8" cy="9" r="3.4" fill="#dc2626"/>
        </g>
        <!-- Comic "ĐÁ BAY!" Starburst -->
        <g transform="translate(262, 50)">
          <polygon points="0,-31 9,-13 28,-17 15,-2 31,11 12,12 14,30 0,16 -14,30 -12,12 -31,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="4.5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="10.5" font-weight="800" fill="#dc2626">ĐÁ BAY!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'chu-khi-buon',
    title: 'Chú Khỉ Buồn Xóm Trọ',
    url: './chu-khi-buon/',
    category: 'tri-tue',
    categoryLabel: '🧩 Trí tuệ',
    badge: { text: 'SIÊU VUI', className: 'ribbon-fire' },
    controls: 'Chuột / Chạm • 15 Màn',
    description: '15 màn giải đố Point & Click 3 chương siêu cuốn! Soi manh mối, ghép đồ, phá khóa mật mã, săn 45 Khỉ Con lẩn trốn & thay 4 kiểu Khỉ + 6 mũ hài hước!',
    ctaClass: 'cta-green',
    // Custom 16:10 inline SVG cover art: Crying Nón Lá Monkey, golden banana, 3-digit padlock, sneaky mini-monkey & VUI RỒI! starburst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ckbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2ea8ff"/>
            <stop offset="68%" stop-color="#93e0ff"/>
            <stop offset="100%" stop-color="#fff1b8"/>
          </linearGradient>
          <linearGradient id="ckbGrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4ade80"/>
            <stop offset="100%" stop-color="#16a34a"/>
          </linearGradient>
        </defs>
        <rect width="320" height="148" fill="url(#ckbSky)"/>
        <rect x="0" y="146" width="320" height="54" fill="url(#ckbGrass)"/>
        <line x1="0" y1="146" x2="320" y2="146" stroke="#1b2234" stroke-width="3"/>
        <!-- Cloud & peeking Mini-Monkey -->
        <g fill="rgba(255,255,255,0.92)">
          <circle cx="48" cy="36" r="15"/><circle cx="66" cy="30" r="19"/><circle cx="86" cy="36" r="14"/>
        </g>
        <g transform="translate(66, 36)">
          <circle cx="-11" cy="-2" r="5" fill="#92400e" stroke="#1b2234" stroke-width="2"/>
          <circle cx="11" cy="-2" r="5" fill="#92400e" stroke="#1b2234" stroke-width="2"/>
          <circle cx="0" cy="0" r="11" fill="#92400e" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="0" cy="2.5" rx="8" ry="6" fill="#fde68a"/>
          <circle cx="-3.5" cy="-1" r="2" fill="#1b2234"/><circle cx="3.5" cy="-1" r="2" fill="#1b2234"/>
        </g>
        <!-- Locked Mystery Chest with 3-color code right -->
        <g transform="translate(194, 108)">
          <rect x="0" y="10" width="96" height="54" rx="10" fill="#d97706" stroke="#1b2234" stroke-width="3"/>
          <rect x="-4" y="4" width="104" height="18" rx="6" fill="#f59e0b" stroke="#1b2234" stroke-width="2.8"/>
          <rect x="18" y="28" width="60" height="24" rx="6" fill="#1e293b" stroke="#1b2234" stroke-width="2.4"/>
          <circle cx="32" cy="40" r="5.5" fill="#ef4444" stroke="#fff" stroke-width="1.5"/>
          <circle cx="48" cy="40" r="5.5" fill="#facc15" stroke="#fff" stroke-width="1.5"/>
          <circle cx="64" cy="40" r="5.5" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>
        </g>
        <!-- Golden Banana & Key floating clue -->
        <text x="192" y="88" font-size="30">🍌</text>
        <text x="242" y="96" font-size="24">🔑</text>
        <!-- Sad Nón Lá Cartoon Monkey (Center-Left) -->
        <g transform="translate(106, 128)">
          <ellipse cx="0" cy="36" rx="28" ry="8" fill="rgba(15,23,42,0.25)"/>
          <ellipse cx="0" cy="14" rx="24" ry="24" fill="#92400e" stroke="#1b2234" stroke-width="3"/>
          <ellipse cx="0" cy="17" rx="14" ry="16" fill="#fde68a"/>
          <circle cx="-30" cy="-24" r="12" fill="#92400e" stroke="#1b2234" stroke-width="2.8"/>
          <circle cx="-30" cy="-24" r="6" fill="#fde68a"/>
          <circle cx="30" cy="-24" r="12" fill="#92400e" stroke="#1b2234" stroke-width="2.8"/>
          <circle cx="30" cy="-24" r="6" fill="#fde68a"/>
          <circle cx="0" cy="-24" r="29" fill="#92400e" stroke="#1b2234" stroke-width="3"/>
          <ellipse cx="0" cy="-17" rx="21" ry="17" fill="#fde68a"/>
          <circle cx="-10" cy="-30" r="10" fill="#fde68a"/>
          <circle cx="10" cy="-30" r="10" fill="#fde68a"/>
          <!-- Sad watery eyes -->
          <ellipse cx="-10" cy="-27" rx="6.5" ry="7.8" fill="#ffffff" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="10" cy="-27" rx="6.5" ry="7.8" fill="#ffffff" stroke="#1b2234" stroke-width="2.2"/>
          <circle cx="-9" cy="-26" r="3.4" fill="#1b2234"/><circle cx="9" cy="-26" r="3.4" fill="#1b2234"/>
          <circle cx="-11" cy="-29" r="1.8" fill="#ffffff"/><circle cx="7" cy="-29" r="1.8" fill="#ffffff"/>
          <!-- Shooting teardrops -->
          <path d="M-19,-22 Q-34,-26 -40,-12 Q-31,-10 -19,-22 Z" fill="#38bdf8" stroke="#1b2234" stroke-width="1.8"/>
          <path d="M19,-22 Q34,-26 40,-12 Q31,-10 19,-22 Z" fill="#38bdf8" stroke="#1b2234" stroke-width="1.8"/>
          <path d="M-9,-9 Q0,-17 9,-9" fill="none" stroke="#1b2234" stroke-width="2.8" stroke-linecap="round"/>
          <!-- Nón Lá Hat -->
          <polygon points="0,-72 -35,-44 35,-44" fill="#fde047" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <line x1="-22" y1="-54" x2="22" y2="-54" stroke="#b45309" stroke-width="2"/>
        </g>
        <!-- Comic "15 MÀN!" Starburst -->
        <g transform="translate(268, 44)">
          <polygon points="0,-31 9,-13 28,-17 15,-2 31,11 12,12 14,30 0,16 -14,30 -12,12 -31,11 -15,-2 -28,-17 -9,-13" fill="#ffe600" stroke="#1b2234" stroke-width="2.8" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11" font-weight="800" fill="#dc2626">15 MÀN!</text>
        </g>
      </svg>
    `
  },
  {
    id: 'an-xin',
    title: 'Thánh Ăn Xin Xóm Trọ',
    url: './an-xin/',
    category: 'hai-huoc',
    categoryLabel: '😂 Hài hước',
    badge: { text: 'MỚI!', className: 'ribbon-new' },
    controls: 'Kéo thả / Chuột • Phím 1–7',
    description: 'Tương tác vỉa hè siêu lầy: gắn mã VietQR 4.0 thật, kéo xô nước dội đầu, đấm đá, phi dép, gọi sét X-Ray, 8 loại NPC & 12 trò lầy!',
    ctaClass: 'cta-orange',
    // Custom 16:10 inline SVG cover art: Sidewalk beggar on mat, splashing water bucket, cardboard VietQR standee & TING! burst
    thumbnailSVG: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="axSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2ea8ff"/>
            <stop offset="72%" stop-color="#8ee0ff"/>
            <stop offset="100%" stop-color="#fff1b8"/>
          </linearGradient>
        </defs>
        <rect width="320" height="122" fill="url(#axSky)"/>
        <!-- Street buildings backdrop -->
        <rect x="8" y="34" width="96" height="88" fill="#fde68a" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="16" y="42" width="80" height="16" rx="4" fill="#dc2626" stroke="#1b2234" stroke-width="2"/>
        <rect x="110" y="24" width="124" height="98" fill="#d1fae5" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="240" y="38" width="72" height="84" fill="#fed7aa" stroke="#1b2234" stroke-width="2.6"/>
        <!-- Sidewalk & yellow-black curb & road -->
        <rect x="0" y="122" width="320" height="46" fill="#e7d8b1" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="0" y="168" width="320" height="9" fill="#facc15" stroke="#1b2234" stroke-width="2.2"/>
        <rect x="18" y="168" width="24" height="9" fill="#1b2234"/>
        <rect x="74" y="168" width="24" height="9" fill="#1b2234"/>
        <rect x="130" y="168" width="24" height="9" fill="#1b2234"/>
        <rect x="186" y="168" width="24" height="9" fill="#1b2234"/>
        <rect x="242" y="168" width="24" height="9" fill="#1b2234"/>
        <rect x="0" y="177" width="320" height="23" fill="#475569"/>
        <!-- Straw Mat -->
        <polygon points="88,136 218,136 232,162 74,162" fill="#eab308" stroke="#1b2234" stroke-width="2.6"/>
        <!-- Red Begging Bowl with coins -->
        <g transform="translate(104, 150)">
          <circle cx="-6" cy="-4" r="5" fill="#facc15" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="4" cy="-5" r="5" fill="#4ade80" stroke="#1b2234" stroke-width="1.6"/>
          <path d="M-18,-2 Q-14,12 0,12 Q14,12 18,-2 Z" fill="#ef4444" stroke="#1b2234" stroke-width="2.4"/>
          <ellipse cx="0" cy="-2" rx="18" ry="4.5" fill="#fca5a5" stroke="#1b2234" stroke-width="2"/>
        </g>
        <!-- Spiky-Haired Beggar getting splashed! -->
        <g transform="translate(154, 144)">
          <rect x="-15" y="-30" width="30" height="28" rx="9" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-14" y="-17" width="28" height="6" fill="#fde047" stroke="#1b2234" stroke-width="1.6"/>
          <circle cx="0" cy="-44" r="18" fill="#ffdbac" stroke="#1b2234" stroke-width="2.6"/>
          <path d="M-17,-47 L-19,-61 L-8,-56 L-4,-69 L3,-59 L12,-68 L17,-54 L17,-47 Q0,-54 -17,-47 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2.2"/>
          <ellipse cx="-6.5" cy="-45" rx="4.5" ry="5.5" fill="#ffffff" stroke="#1b2234" stroke-width="2"/>
          <ellipse cx="6.5" cy="-45" rx="4.5" ry="5.5" fill="#ffffff" stroke="#1b2234" stroke-width="2"/>
          <circle cx="-5.5" cy="-45" r="2.2" fill="#1b2234"/><circle cx="7.5" cy="-45" r="2.2" fill="#1b2234"/>
          <ellipse cx="0" cy="-35" rx="4.5" ry="5.5" fill="#dc2626" stroke="#1b2234" stroke-width="1.8"/>
        </g>
        <!-- Tilted Blue Water Bucket splashing from above left! -->
        <g transform="translate(106, 56) rotate(42)">
          <polygon points="-16,-14 16,-14 12,16 -12,16" fill="#38bdf8" stroke="#1b2234" stroke-width="2.6"/>
          <ellipse cx="0" cy="-14" rx="16" ry="5" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.2"/>
        </g>
        <path d="M124,62 Q144,74 148,100" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
        <circle cx="136" cy="82" r="4" fill="#bae6fd"/>
        <circle cx="158" cy="88" r="3.5" fill="#7dd3fc"/>
        <!-- Cardboard VietQR Standee (Right of beggar) -->
        <g transform="translate(230, 128)">
          <rect x="-26" y="-42" width="52" height="62" rx="5" fill="#d99b52" stroke="#1b2234" stroke-width="2.6"/>
          <rect x="-20" y="-30" width="40" height="42" rx="3" fill="#ffffff" stroke="#7c2d12" stroke-width="1.6"/>
          <!-- Mini stylized QR pattern -->
          <rect x="-15" y="-24" width="10" height="10" fill="#1b2234"/><rect x="5" y="-24" width="10" height="10" fill="#1b2234"/>
          <rect x="-15" y="-4" width="10" height="10" fill="#1b2234"/><rect x="-2" y="-14" width="8" height="8" fill="#7e22ce"/>
          <rect x="6" y="-8" width="9" height="4" fill="#1b2234"/><rect x="6" y="-2" width="6" height="8" fill="#1b2234"/>
          <text x="0" y="-33" text-anchor="middle" font-family="Coiny, sans-serif" font-size="7" font-weight="800" fill="#7f1d1d">QUÉT QR</text>
        </g>
        <!-- Comic "TING!" Starburst -->
        <g transform="translate(270, 50)">
          <polygon points="0,-30 9,-12 27,-16 14,-2 30,10 11,11 13,29 0,16 -13,29 -11,11 -30,10 -14,-2 -27,-16 -9,-12" fill="#ffe600" stroke="#1b2234" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="0" y="5" text-anchor="middle" font-family="Coiny, Baloo 2, sans-serif" font-size="11.5" font-weight="800" fill="#dc2626">TING!</text>
        </g>
      </svg>
    `
  }
];
