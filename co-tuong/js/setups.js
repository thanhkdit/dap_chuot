'use strict';

/* =======================================================================
   CỜ TƯỚNG — XIANGQI FEN PARSER/SERIALIZER, VALIDATOR & KHAI CUỘC / CỜ THẾ
   ======================================================================= */
const XiangqiSetups = (function () {
  // Maps internal piece types <-> standard WXF/UCCI FEN letters
  const TO_FEN = { K: 'K', A: 'A', E: 'B', H: 'N', R: 'R', C: 'C', P: 'P' };
  const FROM_FEN = { K: 'K', A: 'A', B: 'E', E: 'E', N: 'H', H: 'H', R: 'R', C: 'C', P: 'P' };

  const PRESETS = [
    {
      id: 'standard',
      cat: 'standard',
      catLabel: 'Chuẩn',
      icon: '🏯',
      name: 'Bàn Chuẩn Cờ Tướng',
      desc: 'Đội hình xuất phát 32 quân chuẩn truyền thống.',
      fen: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR r'
    },
    {
      id: 'phao_dau_bpm',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🔥',
      name: 'Pháo Đầu vs Bình Phong Mã',
      desc: 'Thế trận kinh điển số 1 Cờ Tướng — Đỏ công trung lộ, Đen phòng thủ phản công!',
      fen: 'r1bakab1r/9/1cn3nc1/p1p1p3p/6p2/9/P1P1P1P1P/1C2C1N2/9/RNBAKABR1 r'
    },
    {
      id: 'thuan_phao',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '⚔️',
      name: 'Pháo Đầu đối Thuận Pháo',
      desc: 'Cả hai bên cùng đóng Pháo đầu — đôi công rực lửa ngay từ nước 3!',
      fen: 'rnbakab1r/9/1c2c1n2/p1p1p1p1p/9/9/P1P1P1P1P/1C2C1N2/9/RNBAKAB1R r'
    },
    {
      id: 'phan_cung_ma',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🐴',
      name: 'Pháo Đầu vs Phản Cung Mã',
      desc: 'Trận hình linh hoạt biến hóa, kìm hãm cánh Xe Pháo Đỏ cực khó chịu!',
      fen: 'r1bakab1r/9/1cn2cn2/p1p1p1p1p/9/9/P1P1P1P1P/1C2C1N2/9/RNBAKAB1R r'
    },
    {
      id: 'tien_nhan',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🧭',
      name: 'Tiên Nhân Chỉ Lộ',
      desc: 'Binh 7 tiến 1 thăm dò đối thủ vs Tốt Để Pháo — khai cuộc của đại cao thủ!',
      fen: 'rnbakabnr/9/2c4c1/p1p1p1p1p/9/2P6/P3P1P1P/1C5C1/9/RNBAKABNR r'
    },
    {
      id: 'phi_tuong',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🛡️',
      name: 'Phi Tượng Cục',
      desc: 'Tượng 3 tiến 5 vững như bàn thạch, chờ đối thủ sơ hở tung đòn phản công!',
      fen: 'rnbakabnr/9/1c2c4/p1p1p1p1p/9/9/P1P1P1P1P/1C2B2C1/9/RNBAKA1NR r'
    },
    {
      id: 'qua_cung_phao',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🎯',
      name: 'Quá Cung Pháo',
      desc: 'Pháo 2 bình 6 điều quân sang cánh trái, bố cục mềm dẻo khôn lường!',
      fen: 'rnbakab1r/9/1c4nc1/p1p1p1p1p/9/9/P1P1P1P1P/1C1C5/9/RNBAKABNR r'
    },
    {
      id: 'song_xa',
      cat: 'puzzle',
      catLabel: 'Cờ thế',
      icon: '💥',
      name: 'Thế Song Xa Đoạt Soái',
      desc: 'Đỏ đi trước! Phối hợp Song Xe & Mặt Tướng sát cục trong 2 nước cực đẹp!',
      fen: '3ak4/2R1a4/6R2/9/9/9/9/9/4p2r1/5K3 r'
    },
    {
      id: 'ma_ngoa_tao',
      cat: 'puzzle',
      catLabel: 'Cờ thế',
      icon: '🐎',
      name: 'Thế Mã Ngọa Tào',
      desc: 'Đỏ đi! Tung đòn Mã nhảy Ngọa Tào kết hợp Xe Pháo vây kín Tướng Đen!',
      fen: '3ak4/4a4/8R/5N3/9/9/5C3/4c4/3r5/4K4 r'
    },
    {
      id: 'trung_phao',
      cat: 'puzzle',
      catLabel: 'Cờ thế',
      icon: '🧨',
      name: 'Thế Trùng Pháo Công Cung',
      desc: 'Đỏ đi! Điều Song Pháo vào trung lộ tạo thế Trùng Pháo kết hợp Xe áp sát!',
      fen: '3aka3/9/4b4/2R6/2C6/2C6/9/9/3r1p3/4K4 r'
    },
    {
      id: 'xe_tot_tan',
      cat: 'puzzle',
      catLabel: 'Tàn cuộc',
      icon: '⚔️',
      name: 'Tàn Cuộc Xe Tốt Phá Bền',
      desc: 'Đỏ đi! Luyện kỹ thuật Xe Tốt công phá Sĩ Tượng bền kinh điển!',
      fen: '2baka3/9/4b4/3P5/1R7/9/9/9/9/4K4 r'
    }
  ];

  function boardToFEN(board, turn = 'R') {
    const rows = [];
    for (let r = 0; r < 10; r++) {
      let empty = 0;
      let line = '';
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (!p) {
          empty++;
        } else {
          if (empty > 0) { line += empty; empty = 0; }
          const rev = XiangqiEngine.revealPiece(p);
          const ch = TO_FEN[rev[1]] || rev[1];
          line += rev[0] === 'r' ? ch.toUpperCase() : ch.toLowerCase();
        }
      }
      if (empty > 0) line += empty;
      rows.push(line);
    }
    return `${rows.join('/')} ${turn === 'B' ? 'b' : 'r'}`;
  }

  function parseFEN(fenStr) {
    const clean = String(fenStr || '').trim();
    if (!clean) return { ok: false, error: 'Chuỗi FEN trống!' };
    const parts = clean.split(/\s+/);
    const ranks = parts[0].split('/');
    if (ranks.length !== 10) return { ok: false, error: 'FEN Cờ Tướng phải có đủ 10 hàng!' };

    const board = Array.from({ length: 10 }, () => Array(9).fill(null));
    for (let r = 0; r < 10; r++) {
      let c = 0;
      const rowStr = ranks[r];
      for (let i = 0; i < rowStr.length; i++) {
        const ch = rowStr[i];
        if (ch >= '1' && ch <= '9') {
          c += parseInt(ch, 10);
        } else {
          const upper = ch.toUpperCase();
          const mapped = FROM_FEN[upper];
          if (!mapped) return { ok: false, error: `Ký tự quân không hợp lệ: "${ch}"` };
          if (c >= 9) return { ok: false, error: `Hàng ${r + 1} vượt quá 9 cột!` };
          const sidePrefix = ch === upper ? 'r' : 'b';
          board[r][c] = sidePrefix + mapped;
          c++;
        }
      }
      if (c !== 9) return { ok: false, error: `Hàng ${r + 1} không đủ 9 cột (chỉ có ${c})!` };
    }

    const turnToken = (parts[1] || 'r').toLowerCase();
    const turn = turnToken === 'b' ? 'B' : 'R';
    const check = validateBoard(board, turn);
    if (!check.ok) return check;
    return { ok: true, board, turn };
  }

  function validateBoard(board, turn = 'R') {
    let rKings = 0, bKings = 0;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (!p) continue;
        if (p === 'rK') {
          rKings++;
          if (!XiangqiEngine.inPalace(r, c, 'R')) return { ok: false, error: 'Soái Đỏ phải đứng trong Cung Đỏ!' };
        } else if (p === 'bK') {
          bKings++;
          if (!XiangqiEngine.inPalace(r, c, 'B')) return { ok: false, error: 'Tướng Đen phải đứng trong Cung Đen!' };
        } else if (p === 'rA' && !XiangqiEngine.inPalace(r, c, 'R')) {
          return { ok: false, error: 'Sĩ Đỏ phải đứng trong Cung Đỏ!' };
        } else if (p === 'bA' && !XiangqiEngine.inPalace(r, c, 'B')) {
          return { ok: false, error: 'Sĩ Đen phải đứng trong Cung Đen!' };
        } else if (p === 'rE' && r < 5) {
          return { ok: false, error: 'Tượng Đỏ không được vượt sông!' };
        } else if (p === 'bE' && r > 4) {
          return { ok: false, error: 'Tịnh Đen không được vượt sông!' };
        } else if (p === 'rP' && r >= 7) {
          return { ok: false, error: 'Binh Đỏ không thể đứng ở 3 hàng đáy nhà mình!' };
        } else if (p === 'bP' && r <= 2) {
          return { ok: false, error: 'Tốt Đen không thể đứng ở 3 hàng đáy nhà mình!' };
        }
      }
    }

    if (rKings !== 1) return { ok: false, error: 'Bắt buộc có đúng 1 Soái Đỏ!' };
    if (bKings !== 1) return { ok: false, error: 'Bắt buộc có đúng 1 Tướng Đen!' };
    if (XiangqiEngine.kingsFacing(board)) return { ok: false, error: 'Hai Tướng không được lộ mặt trực tiếp!' };

    const waitingSide = XiangqiEngine.oppSide(turn);
    if (XiangqiEngine.isInCheck(board, waitingSide, 'classic')) {
      return {
        ok: false,
        error: `${waitingSide === 'R' ? 'Soái Đỏ' : 'Tướng Đen'} đang bị chiếu dù chưa tới lượt — hãy đổi bên đi!`
      };
    }
    return { ok: true, error: '' };
  }

  function createKingsOnlyBoard() {
    const board = Array.from({ length: 10 }, () => Array(9).fill(null));
    board[0][4] = 'bK';
    board[9][4] = 'rK';
    board[4][4] = 'rP'; // Keeps generals from facing right away until user edits!
    return board;
  }

  return {
    PRESETS,
    boardToFEN,
    parseFEN,
    validateBoard,
    createKingsOnlyBoard
  };
})();
