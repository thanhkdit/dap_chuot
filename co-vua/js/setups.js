'use strict';

/* =======================================================================
   CỜ VUA — FEN PARSER/SERIALIZER, VALIDATOR & FAMOUS OPENINGS / CỜ THẾ
   ======================================================================= */
const ChessSetups = (function () {
  const FILES = 'abcdefgh';

  const PRESETS = [
    {
      id: 'standard',
      cat: 'standard',
      catLabel: 'Chuẩn',
      icon: '♔',
      name: 'Bàn Chuẩn FIDE',
      desc: 'Đội hình xuất phát chuẩn quốc tế 32 quân.',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    },
    {
      id: 'italian',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🇮🇹',
      name: 'Khai Cuộc Ý (Italian)',
      desc: '1.e4 e5 2.Nf3 Nc6 3.Bc4 — Nhắm thẳng vào ô yếu f7 cực gắt!',
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3'
    },
    {
      id: 'sicilian',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '⚔️',
      name: 'Phòng Thủ Sicilia',
      desc: 'Khai cuộc phản công sắc bén nhất chống 1.e4 — đôi công nảy lửa!',
      fen: 'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 1 5'
    },
    {
      id: 'queens_gambit',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '👑',
      name: 'Gambit Hậu',
      desc: '1.d4 d5 2.c4 — Thí tốt cánh Hậu để làm chủ hoàn toàn trung tâm!',
      fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2'
    },
    {
      id: 'ruy_lopez',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🏰',
      name: 'Tây Ban Nha (Ruy Lopez)',
      desc: 'Khai cuộc kinh điển của các Đại Kiện Tướng thế giới!',
      fen: 'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 3 5'
    },
    {
      id: 'french',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🛡️',
      name: 'Phòng Thủ Pháp',
      desc: 'Chuỗi tốt vững như tường thành, phản công cánh Hậu lợi hại.',
      fen: 'rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - 2 4'
    },
    {
      id: 'london',
      cat: 'opening',
      catLabel: 'Khai cuộc',
      icon: '🧱',
      name: 'Hệ Thống London',
      desc: 'Kim tự tháp Tốt d4–e3–c3 + Tượng f4 dễ chơi, cực chắc chắn!',
      fen: 'rnbqkb1r/pp3ppp/4pn2/2pp4/3P1B2/2P1PN2/PP3PPP/RN1QKB1R b KQkq - 0 5'
    },
    {
      id: 'smothered_mate',
      cat: 'puzzle',
      catLabel: 'Cờ thế',
      icon: '🐴',
      name: 'Thế Sát Cục Thắt Cổ',
      desc: 'Trắng đi! Gợi ý: 1.Nh6++ Kh8 2.Qg8+ Rxg8 3.Nf7# — Kinh điển Philidor!',
      fen: 'r4rk1/pp3Npp/8/8/8/1Q6/PP3PPP/R5K1 w - - 0 1'
    },
    {
      id: 'back_rank',
      cat: 'puzzle',
      catLabel: 'Cờ thế',
      icon: '💥',
      name: 'Thế Chiếu Bí Hàng Đáy',
      desc: 'Trắng đi! Tận dụng hàng đáy yếu của Đen (Qxc8+ hoặc Rxe7!).',
      fen: '2r3k1/4qppp/8/8/8/8/2Q2PPP/4R1K1 w - - 0 1'
    },
    {
      id: 'endgame_kr',
      cat: 'puzzle',
      catLabel: 'Tàn cuộc',
      icon: '♜',
      name: 'Tàn Cuộc Vua + Xe',
      desc: 'Trắng đi! Luyện kỹ thuật ép Vua vào góc và chiếu bí bằng Xe.',
      fen: '4k3/8/8/8/8/8/7R/4K3 w - - 0 1'
    },
    {
      id: 'endgame_kp',
      cat: 'puzzle',
      catLabel: 'Tàn cuộc',
      icon: '♙',
      name: 'Tàn Cuộc Đối Vua',
      desc: 'Trắng đi! Chiếm ô chủ chốt để hộ tống Tốt e4 phong Hậu!',
      fen: '4k3/8/8/8/4P3/8/8/4K3 w - - 0 1'
    }
  ];

  function positionToFEN(pos, turn = 'W', halfMove = 0, fullMove = 1) {
    const rows = [];
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      let line = '';
      for (let c = 0; c < 8; c++) {
        const p = pos.board[r][c];
        if (!p) {
          empty++;
        } else {
          if (empty > 0) { line += empty; empty = 0; }
          line += p[0] === 'w' ? p[1].toUpperCase() : p[1].toLowerCase();
        }
      }
      if (empty > 0) line += empty;
      rows.push(line);
    }

    let castle = '';
    if (pos.castling.wK) castle += 'K';
    if (pos.castling.wQ) castle += 'Q';
    if (pos.castling.bK) castle += 'k';
    if (pos.castling.bQ) castle += 'q';
    if (!castle) castle = '-';

    let ep = '-';
    if (pos.enPassant && ChessEngine.inBounds(pos.enPassant.r, pos.enPassant.c)) {
      ep = FILES[pos.enPassant.c] + String(8 - pos.enPassant.r);
    }

    return `${rows.join('/')} ${turn === 'B' ? 'b' : 'w'} ${castle} ${ep} ${Math.max(0, halfMove)} ${Math.max(1, fullMove)}`;
  }

  function parseFEN(fenStr) {
    const clean = String(fenStr || '').trim();
    if (!clean) return { ok: false, error: 'Chuỗi FEN trống!' };
    const parts = clean.split(/\s+/);
    const ranks = parts[0].split('/');
    if (ranks.length !== 8) return { ok: false, error: 'FEN phải gồm đủ 8 hàng (ngăn cách bằng "/")!' };

    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    const validPieces = { K: 1, Q: 1, R: 1, B: 1, N: 1, P: 1 };

    for (let r = 0; r < 8; r++) {
      let c = 0;
      const rowStr = ranks[r];
      for (let i = 0; i < rowStr.length; i++) {
        const ch = rowStr[i];
        if (ch >= '1' && ch <= '8') {
          c += parseInt(ch, 10);
        } else {
          const upper = ch.toUpperCase();
          if (!validPieces[upper]) return { ok: false, error: `Ký tự quân không hợp lệ: "${ch}"` };
          if (c >= 8) return { ok: false, error: `Hàng ${8 - r} vượt quá 8 ô!` };
          const sidePrefix = ch === upper ? 'w' : 'b';
          board[r][c] = sidePrefix + upper;
          c++;
        }
      }
      if (c !== 8) return { ok: false, error: `Hàng ${8 - r} không đủ 8 ô (chỉ có ${c})!` };
    }

    const turn = (parts[1] && parts[1].toLowerCase() === 'b') ? 'B' : 'W';
    const castlePart = parts[2] || '-';
    const castling = {
      wK: castlePart.includes('K') && board[7][4] === 'wK' && board[7][7] === 'wR',
      wQ: castlePart.includes('Q') && board[7][4] === 'wK' && board[7][0] === 'wR',
      bK: castlePart.includes('k') && board[0][4] === 'bK' && board[0][7] === 'bR',
      bQ: castlePart.includes('q') && board[0][4] === 'bK' && board[0][0] === 'bR'
    };

    let enPassant = null;
    if (parts[3] && parts[3] !== '-' && parts[3].length === 2) {
      const fc = FILES.indexOf(parts[3][0].toLowerCase());
      const fr = 8 - parseInt(parts[3][1], 10);
      if (fc >= 0 && fr >= 0 && fr < 8) enPassant = { r: fr, c: fc };
    }

    const halfMove = Math.max(0, parseInt(parts[4] || '0', 10) || 0);
    const fullMove = Math.max(1, parseInt(parts[5] || '1', 10) || 1);
    const pos = { board, castling, enPassant };
    const check = validatePosition(pos, turn);
    if (!check.ok) return check;

    return { ok: true, pos, turn, halfMove, fullMove };
  }

  function validatePosition(pos, turn = 'W') {
    let wKings = 0, bKings = 0;
    let wkPos = null, bkPos = null;
    const b = pos.board;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        if (p === 'wK') { wKings++; wkPos = { r, c }; }
        else if (p === 'bK') { bKings++; bkPos = { r, c }; }
        else if (p[1] === 'P' && (r === 0 || r === 7)) {
          return { ok: false, error: 'Tốt không thể đứng ở hàng 1 hoặc hàng 8!' };
        }
      }
    }

    if (wKings !== 1) return { ok: false, error: 'Bắt buộc có đúng 1 Vua Trắng!' };
    if (bKings !== 1) return { ok: false, error: 'Bắt buộc có đúng 1 Vua Đen!' };
    if (Math.abs(wkPos.r - bkPos.r) <= 1 && Math.abs(wkPos.c - bkPos.c) <= 1) {
      return { ok: false, error: 'Hai Vua không được đứng sát cạnh nhau!' };
    }

    const waitingSide = ChessEngine.oppSide(turn);
    if (ChessEngine.isInCheck(b, waitingSide)) {
      return {
        ok: false,
        error: `Vua ${waitingSide === 'W' ? 'Trắng' : 'Đen'} đang bị chiếu dù chưa tới lượt — hãy đổi bên đi hoặc chỉnh lại!`
      };
    }

    return { ok: true, error: '' };
  }

  function createKingsOnlyPosition() {
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    board[0][4] = 'bK';
    board[7][4] = 'wK';
    return {
      board,
      castling: { wK: false, wQ: false, bK: false, bQ: false },
      enPassant: null
    };
  }

  return {
    PRESETS,
    positionToFEN,
    parseFEN,
    validatePosition,
    createKingsOnlyPosition
  };
})();
