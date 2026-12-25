'use strict';

/* =======================================================================
   MULTI-MODE COMPETITION CHESS CLOCK ENGINE (CỜ VUA)
   Modes:
     - unlimited : Không giới hạn thời gian
     - sudden    : Đếm ngược cơ bản (Sudden Death)
     - fischer   : Cộng giây sau mỗi nước (Fischer Increment)
     - bronstein : Hoàn giờ đã dùng tối đa X giây (Bronstein Delay)
     - delay     : Trì hoãn đầu lượt (Simple / US Delay)
     - byoyomi   : Đọc giây theo kỳ (Byo-yomi)
     - hourglass : Đồng hồ cát (bên đi giảm, đối thủ tăng!)
     - permove   : Giới hạn giây cho từng nước đi
   Zero-DOM-churn: exposes dirty-check display formatting!
   ======================================================================= */
const CV_CLOCK_KEY = 'covua_xom_tro_2000_clock_v1';

const CLOCK_MODE_META = {
  unlimited: { label: 'Không giới hạn',   short: '∞ Tự do',    desc: 'Chơi thoải mái không áp lực đồng hồ' },
  sudden:    { label: 'Đếm ngược chuẩn',  short: 'Đếm ngược',  desc: 'Tổng thời gian cố định — hết giờ là thua!' },
  fischer:   { label: 'Fischer (+giây)',  short: 'Fischer',    desc: 'Đi xong mỗi nước được cộng thêm giây thưởng' },
  bronstein: { label: 'Bronstein Delay',  short: 'Bronstein',  desc: 'Hoàn lại thời gian đã nghĩ của nước đó (tối đa X giây)' },
  delay:     { label: 'Simple Delay',     short: 'Trì hoãn',   desc: 'Đếm ngược X giây trì hoãn trước khi trừ giờ chính' },
  byoyomi:   { label: 'Byo-yomi (Kỳ)',    short: 'Byo-yomi',   desc: 'Hết giờ chính chuyển sang N kỳ đọc giây S giây/kỳ' },
  hourglass: { label: 'Đồng hồ cát',      short: 'Đồng hồ cát', desc: 'Bạn giảm 1 giây thì đối thủ tăng thêm 1 giây!' },
  permove:   { label: 'Mỗi nước X giây',  short: 'Từng nước',  desc: 'Mỗi lượt đi đều có đúng X giây, quá hạn là thua!' }
};

const CLOCK_PRESETS = [
  { id: 'unlimited',  cat: 'Tự do',      badge: '∞',        name: 'Không giới hạn',   mode: 'unlimited', mainSec: 0,    incSec: 0,  periods: 0 },
  { id: 'bullet_1_0', cat: 'Siêu chớp',  badge: '1+0',      name: 'Bullet 1 phút',    mode: 'sudden',    mainSec: 60,   incSec: 0,  periods: 0 },
  { id: 'bullet_1_1', cat: 'Siêu chớp',  badge: '1+1',      name: 'Fischer 1p + 1s',  mode: 'fischer',   mainSec: 60,   incSec: 1,  periods: 0 },
  { id: 'blitz_3_0',  cat: 'Chớp',       badge: '3+0',      name: 'Blitz 3 phút',     mode: 'sudden',    mainSec: 180,  incSec: 0,  periods: 0 },
  { id: 'blitz_3_2',  cat: 'Chớp',       badge: '3+2',      name: 'Fischer 3p + 2s',  mode: 'fischer',   mainSec: 180,  incSec: 2,  periods: 0 },
  { id: 'blitz_5_3',  cat: 'Chớp',       badge: '5+3',      name: 'Fischer 5p + 3s',  mode: 'fischer',   mainSec: 300,  incSec: 3,  periods: 0 },
  { id: 'rapid_10_0', cat: 'Nhanh',      badge: '10+0',     name: 'Rapid 10 phút',    mode: 'sudden',    mainSec: 600,  incSec: 0,  periods: 0 },
  { id: 'rapid_10_5', cat: 'Nhanh',      badge: '10+5',     name: 'Fischer 10p + 5s', mode: 'fischer',   mainSec: 600,  incSec: 5,  periods: 0 },
  { id: 'rapid_15_10',cat: 'Tiêu chuẩn', badge: '15+10',    name: 'Fischer 15p+10s',  mode: 'fischer',   mainSec: 900,  incSec: 10, periods: 0 },
  { id: 'bron_5_5',   cat: 'Trì hoãn',   badge: '5p B5s',   name: 'Bronstein 5p/5s',  mode: 'bronstein', mainSec: 300,  incSec: 5,  periods: 0 },
  { id: 'delay_5_5',  cat: 'Trì hoãn',   badge: '5p D5s',   name: 'US Delay 5p/5s',   mode: 'delay',     mainSec: 300,  incSec: 5,  periods: 0 },
  { id: 'byo_5_3x30', cat: 'Đọc giây',   badge: '5p+3×30s', name: 'Byo-yomi 5p 3×30s',mode: 'byoyomi',   mainSec: 300,  incSec: 30, periods: 3 },
  { id: 'hour_3',     cat: 'Đặc biệt',   badge: '⏳ 3p↔',   name: 'Đồng hồ cát 3p',   mode: 'hourglass', mainSec: 180,  incSec: 0,  periods: 0 },
  { id: 'permove_30', cat: 'Đặc biệt',   badge: '30s/nước', name: '30 giây / nước',   mode: 'permove',   mainSec: 30,   incSec: 0,  periods: 0 }
];

const ChessClock = (function () {
  const SIDES = ['W', 'B'];

  function normalizeConfig(raw) {
    const mode = CLOCK_MODE_META[raw && raw.mode] ? raw.mode : 'fischer';
    let mainSec = Math.max(0, Math.min(7200, Math.round(Number(raw && raw.mainSec) || 0)));
    let incSec = Math.max(0, Math.min(300, Math.round(Number(raw && raw.incSec) || 0)));
    let periods = Math.max(1, Math.min(10, Math.round(Number(raw && raw.periods) || 3)));

    if (mode === 'unlimited') {
      mainSec = 0; incSec = 0; periods = 0;
    } else if (mode === 'permove') {
      mainSec = Math.max(5, Math.min(300, mainSec || 30));
      incSec = 0; periods = 0;
    } else if (mode === 'byoyomi') {
      incSec = Math.max(5, Math.min(120, incSec || 30));
    } else {
      mainSec = Math.max(15, mainSec || 300);
      if (mode === 'sudden' || mode === 'hourglass') incSec = 0;
      if ((mode === 'bronstein' || mode === 'delay') && incSec <= 0) incSec = 5;
      periods = 0;
    }

    return {
      id: (raw && raw.id) || 'custom',
      mode,
      mainSec,
      incSec,
      periods
    };
  }

  function formatConfigSummary(cfg) {
    const c = normalizeConfig(cfg);
    if (c.mode === 'unlimited') return '∞ Tự do';
    const mins = Math.floor(c.mainSec / 60);
    const secs = c.mainSec % 60;
    const base = secs === 0 ? `${mins}p` : (mins > 0 ? `${mins}p${secs}s` : `${secs}s`);
    if (c.mode === 'sudden') return `${base} • Đếm ngược`;
    if (c.mode === 'fischer') return `${mins}+${c.incSec} • Fischer`;
    if (c.mode === 'bronstein') return `${base} B+${c.incSec}s`;
    if (c.mode === 'delay') return `${base} D${c.incSec}s`;
    if (c.mode === 'byoyomi') return `${base} + ${c.periods}×${c.incSec}s`;
    if (c.mode === 'hourglass') return `⏳ ${base} Đồng hồ cát`;
    if (c.mode === 'permove') return `${c.mainSec}s / nước`;
    return base;
  }

  function formatMs(ms, showTenths = false) {
    const clamped = Math.max(0, ms);
    if (showTenths && clamped < 20000) {
      const totalTenths = Math.ceil(clamped / 100);
      const sec = Math.floor(totalTenths / 10);
      const tenth = totalTenths % 10;
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      if (m > 0) return `${m}:${s < 10 ? '0' : ''}${s}.${tenth}`;
      return `0:${s < 10 ? '0' : ''}${s}.${tenth}`;
    }
    const totalSec = Math.ceil(clamped / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function createClock(config) {
    const cfg = normalizeConfig(config || CLOCK_PRESETS[5]); // default 5+3 Fischer
    const clk = {
      config: cfg,
      timeMs: { W: cfg.mainSec * 1000, B: cfg.mainSec * 1000 },
      elapsedMs: { W: 0, B: 0 },
      delayLeftMs: 0,
      turnElapsedMs: 0,
      inByo: { W: false, B: false },
      periodsLeft: { W: cfg.periods || 0, B: cfg.periods || 0 },
      byoLeftMs: { W: cfg.incSec * 1000, B: cfg.incSec * 1000 },
      paused: false,
      running: false,
      lastBeepSec: { W: -1, B: -1 }
    };
    reset(clk, cfg, 'W');
    return clk;
  }

  function reset(clk, newConfig, activeSide = 'W') {
    if (newConfig) clk.config = normalizeConfig(newConfig);
    const c = clk.config;
    const initMs = c.mainSec * 1000;
    clk.timeMs.W = initMs;
    clk.timeMs.B = initMs;
    clk.elapsedMs.W = 0;
    clk.elapsedMs.B = 0;
    clk.turnElapsedMs = 0;
    clk.paused = false;
    clk.running = true;
    clk.lastBeepSec.W = -1;
    clk.lastBeepSec.B = -1;

    if (c.mode === 'byoyomi') {
      for (const s of SIDES) {
        clk.periodsLeft[s] = c.periods;
        clk.byoLeftMs[s] = c.incSec * 1000;
        clk.inByo[s] = initMs <= 0;
      }
    } else {
      clk.inByo.W = false; clk.inByo.B = false;
      clk.periodsLeft.W = 0; clk.periodsLeft.B = 0;
      clk.byoLeftMs.W = 0; clk.byoLeftMs.B = 0;
    }

    clk.delayLeftMs = c.mode === 'delay' ? c.incSec * 1000 : 0;
    if (c.mode === 'permove') {
      clk.timeMs[activeSide] = c.mainSec * 1000;
    }
  }

  function onMoveCompleted(clk, moverSide, nextSide) {
    const c = clk.config;
    const spentSec = Math.round(clk.turnElapsedMs / 100) / 10;

    if (c.mode === 'fischer') {
      clk.timeMs[moverSide] += c.incSec * 1000;
    } else if (c.mode === 'bronstein') {
      const refund = Math.min(clk.turnElapsedMs, c.incSec * 1000);
      clk.timeMs[moverSide] += refund;
    } else if (c.mode === 'byoyomi') {
      if (clk.inByo[moverSide]) {
        clk.byoLeftMs[moverSide] = c.incSec * 1000;
      }
    } else if (c.mode === 'permove') {
      clk.timeMs[nextSide] = c.mainSec * 1000;
    }

    clk.turnElapsedMs = 0;
    clk.delayLeftMs = c.mode === 'delay' ? c.incSec * 1000 : 0;
    clk.lastBeepSec[moverSide] = -1;
    return spentSec;
  }

  // Advance clock by dtMs. Returns { flaggedSide: null|'W'|'B', beep: boolean, byoDrop: boolean }
  function tick(clk, activeSide, dtMs) {
    const res = { flaggedSide: null, beep: false, byoDrop: false };
    if (!clk.running || clk.paused || dtMs <= 0) return res;

    const c = clk.config;
    clk.turnElapsedMs += dtMs;
    clk.elapsedMs[activeSide] += dtMs;

    if (c.mode === 'unlimited') return res;

    // Simple / US Delay
    if (c.mode === 'delay' && clk.delayLeftMs > 0) {
      if (dtMs <= clk.delayLeftMs) {
        clk.delayLeftMs -= dtMs;
        return res;
      }
      dtMs -= clk.delayLeftMs;
      clk.delayLeftMs = 0;
    }

    // Hourglass: active drains, opponent fills!
    if (c.mode === 'hourglass') {
      const opp = activeSide === 'W' ? 'B' : 'W';
      const drain = Math.min(clk.timeMs[activeSide], dtMs);
      clk.timeMs[activeSide] -= drain;
      clk.timeMs[opp] += drain;
      if (clk.timeMs[activeSide] <= 0) {
        clk.timeMs[activeSide] = 0;
        res.flaggedSide = activeSide;
        return res;
      }
      checkLowBeep(clk, activeSide, clk.timeMs[activeSide], res);
      return res;
    }

    // Byo-yomi: main time then periods!
    if (c.mode === 'byoyomi') {
      if (!clk.inByo[activeSide]) {
        if (clk.timeMs[activeSide] > dtMs) {
          clk.timeMs[activeSide] -= dtMs;
          checkLowBeep(clk, activeSide, clk.timeMs[activeSide], res);
          return res;
        }
        dtMs -= clk.timeMs[activeSide];
        clk.timeMs[activeSide] = 0;
        clk.inByo[activeSide] = true;
        clk.byoLeftMs[activeSide] = c.incSec * 1000;
        res.byoDrop = true;
      }

      clk.byoLeftMs[activeSide] -= dtMs;
      while (clk.byoLeftMs[activeSide] <= 0) {
        clk.periodsLeft[activeSide]--;
        if (clk.periodsLeft[activeSide] <= 0) {
          clk.periodsLeft[activeSide] = 0;
          clk.byoLeftMs[activeSide] = 0;
          res.flaggedSide = activeSide;
          return res;
        }
        clk.byoLeftMs[activeSide] += c.incSec * 1000;
        res.byoDrop = true;
      }
      checkLowBeep(clk, activeSide, clk.byoLeftMs[activeSide], res);
      return res;
    }

    // Standard Sudden / Fischer / Bronstein / Delay (post-delay) / Per-move
    clk.timeMs[activeSide] -= dtMs;
    if (clk.timeMs[activeSide] <= 0) {
      clk.timeMs[activeSide] = 0;
      res.flaggedSide = activeSide;
      return res;
    }
    checkLowBeep(clk, activeSide, clk.timeMs[activeSide], res);
    return res;
  }

  function checkLowBeep(clk, side, remMs, res) {
    if (remMs > 0 && remMs <= 10000) {
      const secInt = Math.ceil(remMs / 1000);
      if (secInt !== clk.lastBeepSec[side]) {
        clk.lastBeepSec[side] = secInt;
        res.beep = true;
      }
    }
  }

  function getDisplay(clk, side, isActive) {
    const c = clk.config;
    if (c.mode === 'unlimited') {
      return {
        text: '∞',
        sub: formatMs(clk.elapsedMs[side], false),
        danger: false,
        inDelay: false,
        inByo: false
      };
    }

    if (c.mode === 'byoyomi') {
      if (clk.inByo[side]) {
        const ms = clk.byoLeftMs[side];
        return {
          text: formatMs(ms, true),
          sub: `Đọc giây ${clk.periodsLeft[side]}×${c.incSec}s`,
          danger: ms <= 10000,
          inDelay: false,
          inByo: true
        };
      }
      const ms = clk.timeMs[side];
      return {
        text: formatMs(ms, ms < 20000),
        sub: `+${clk.periodsLeft[side]}×${c.incSec}s`,
        danger: ms <= 15000,
        inDelay: false,
        inByo: false
      };
    }

    const ms = clk.timeMs[side];
    const inDelay = c.mode === 'delay' && isActive && clk.delayLeftMs > 0;
    let sub = '';
    if (inDelay) sub = `⏳ +${Math.ceil(clk.delayLeftMs / 1000)}s`;
    else if (c.mode === 'fischer' && c.incSec > 0) sub = `+${c.incSec}s`;
    else if (c.mode === 'bronstein') sub = `B+${c.incSec}s`;
    else if (c.mode === 'delay') sub = `D${c.incSec}s`;
    else if (c.mode === 'hourglass') sub = '⏳↔';
    else if (c.mode === 'permove') sub = `${c.mainSec}s/n`;

    return {
      text: formatMs(ms, ms < 20000),
      sub,
      danger: !inDelay && ms <= 20000,
      inDelay,
      inByo: false
    };
  }

  function exportSnapshot(clk) {
    return {
      config: { ...clk.config },
      timeMs: { W: Math.round(clk.timeMs.W), B: Math.round(clk.timeMs.B) },
      elapsedMs: { W: Math.round(clk.elapsedMs.W), B: Math.round(clk.elapsedMs.B) },
      delayLeftMs: Math.round(clk.delayLeftMs),
      inByo: { W: !!clk.inByo.W, B: !!clk.inByo.B },
      periodsLeft: { W: clk.periodsLeft.W, B: clk.periodsLeft.B },
      byoLeftMs: { W: Math.round(clk.byoLeftMs.W), B: Math.round(clk.byoLeftMs.B) }
    };
  }

  function applySnapshot(clk, snap) {
    if (!snap || typeof snap !== 'object') return;
    if (snap.config) clk.config = normalizeConfig(snap.config);
    if (snap.timeMs) {
      clk.timeMs.W = Math.max(0, Number(snap.timeMs.W) || 0);
      clk.timeMs.B = Math.max(0, Number(snap.timeMs.B) || 0);
    }
    if (snap.elapsedMs) {
      clk.elapsedMs.W = Math.max(0, Number(snap.elapsedMs.W) || 0);
      clk.elapsedMs.B = Math.max(0, Number(snap.elapsedMs.B) || 0);
    }
    if (typeof snap.delayLeftMs === 'number') clk.delayLeftMs = Math.max(0, snap.delayLeftMs);
    if (snap.inByo) {
      clk.inByo.W = !!snap.inByo.W;
      clk.inByo.B = !!snap.inByo.B;
    }
    if (snap.periodsLeft) {
      clk.periodsLeft.W = Math.max(0, Number(snap.periodsLeft.W) || 0);
      clk.periodsLeft.B = Math.max(0, Number(snap.periodsLeft.B) || 0);
    }
    if (snap.byoLeftMs) {
      clk.byoLeftMs.W = Math.max(0, Number(snap.byoLeftMs.W) || 0);
      clk.byoLeftMs.B = Math.max(0, Number(snap.byoLeftMs.B) || 0);
    }
    clk.turnElapsedMs = 0;
  }

  function saveConfig(cfg) {
    try { localStorage.setItem(CV_CLOCK_KEY, JSON.stringify(normalizeConfig(cfg))); } catch (e) {}
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CV_CLOCK_KEY);
      if (raw) return normalizeConfig(JSON.parse(raw));
    } catch (e) {}
    return normalizeConfig(CLOCK_PRESETS[5]); // Default: 5+3 Fischer
  }

  return {
    normalizeConfig,
    formatConfigSummary,
    formatMs,
    createClock,
    reset,
    onMoveCompleted,
    tick,
    getDisplay,
    exportSnapshot,
    applySnapshot,
    saveConfig,
    loadConfig
  };
})();
