'use strict';

/* =======================================================================
   1. INLINE CARTOON SVGS (YELLOW DÉP TÔNG LÀO, CHEEKY POOP, HERO FACES!)
   ======================================================================= */
const SVG_SANDAL_FLAG = `
  <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(20, 20) rotate(22)">
      <path d="M0,-16 C9.5,-16 10.5,-6 8.5,3 C7,11 6,16 0,16 C-6,16 -7,11 -8,3 C-10,-6 -8.5,-16 0,-16 Z"
            fill="#facc15" stroke="#1b2234" stroke-width="2.6"/>
      <path d="M-7.5,2.5 Q-5,-5 0,-8.5 Q5,-5 7.5,2.5 M0,-8.5 L0,-10.5"
            fill="none" stroke="#1b2234" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-7.5,2.5 Q-5,-5 0,-8.5 Q5,-5 7.5,2.5 M0,-8.5 L0,-10.5"
            fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="0" cy="-8.5" r="2.2" fill="#fef08a" stroke="#1b2234" stroke-width="1.4"/>
    </g>
  </svg>
`;

const SVG_POOP_MINE = `
  <svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
    <path d="M14,10 Q16,5 13,2 M22,9 Q24,4 21,1 M30,10 Q32,5 29,2"
          fill="none" stroke="#84cc16" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="22" cy="33" rx="16" ry="7.5" fill="#78350f" stroke="#1b2234" stroke-width="2.6"/>
    <ellipse cx="22" cy="25" rx="12" ry="6.8" fill="#854d0e" stroke="#1b2234" stroke-width="2.5"/>
    <path d="M14,22 Q16,12 24,9 Q23,16 30,21 Z" fill="#92400e" stroke="#1b2234" stroke-width="2.4"/>
    <circle cx="17.5" cy="26" r="3.2" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
    <circle cx="26.5" cy="26" r="3.2" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
    <circle cx="18.2" cy="26" r="1.4" fill="#1b2234"/>
    <circle cx="27.2" cy="26" r="1.4" fill="#1b2234"/>
    <path d="M18,32 Q22,35 26,32" fill="none" stroke="#1b2234" stroke-width="2" stroke-linecap="round"/>
  </svg>
`;

const SVG_WRONG_FLAG = `
  <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
    ${SVG_SANDAL_FLAG.replace(/<\/?svg[^>]*>/g, '')}
    <line x1="7" y1="7" x2="33" y2="33" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="33" y1="7" x2="7" y2="33" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
  </svg>
`;

// Flappy-Boy Spiky-Haired Hero Face SVG for the Classic Center Reset Button!
function getHeroFaceSVG(mood) {
  const skin = mood === 'lose' ? '#bef264' : '#ffdbac';
  let eyes = `
    <circle cx="17" cy="24" r="3.5" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
    <circle cx="27" cy="24" r="3.5" fill="#ffffff" stroke="#1b2234" stroke-width="1.8"/>
    <circle cx="17.8" cy="24" r="1.6" fill="#1b2234"/>
    <circle cx="27.8" cy="24" r="1.6" fill="#1b2234"/>
  `;
  let mouth = `<path d="M17,31 Q22,35 27,31" fill="none" stroke="#1b2234" stroke-width="2.4" stroke-linecap="round"/>`;

  if (mood === 'nervous') {
    mouth = `<ellipse cx="22" cy="32" rx="3.4" ry="4.2" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>`;
  } else if (mood === 'lose') {
    eyes = `
      <path d="M14,21 L20,27 M20,21 L14,27 M24,21 L30,27 M30,21 L24,27" stroke="#1b2234" stroke-width="2.5" stroke-linecap="round"/>
    `;
    mouth = `<path d="M16,33 Q19,29 22,33 Q25,29 28,33" fill="none" stroke="#1b2234" stroke-width="2.3" stroke-linecap="round"/>`;
  } else if (mood === 'win') {
    eyes = `
      <rect x="11" y="20" width="10" height="7" rx="2" fill="#0f172a"/>
      <rect x="23" y="20" width="10" height="7" rx="2" fill="#0f172a"/>
      <line x1="21" y1="22.5" x2="23" y2="22.5" stroke="#0f172a" stroke-width="2.2"/>
      <rect x="13" y="21.5" width="4" height="2.5" fill="#38bdf8"/>
      <rect x="25" y="21.5" width="4" height="2.5" fill="#38bdf8"/>
    `;
    mouth = `<path d="M16,30 Q22,37 28,30 Z" fill="#ef4444" stroke="#1b2234" stroke-width="1.8"/>`;
  }

  return `
    <svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
      <circle cx="22" cy="25" r="15" fill="${skin}" stroke="#1b2234" stroke-width="2.8"/>
      <path d="M8,21 L5,9 L15,13 L21,4 L27,13 L36,9 L36,20 Q22,14 8,21 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2.2"/>
      ${eyes}
      ${mouth}
    </svg>
  `;
}
