const DEFAULT_MODEL = 'gemini-2.5-pro';
const FALLBACK_MODEL = 'gemini-2.5-flash';
const BOARD_SIZE = 60;

function normalizeModelName(raw) {
  return String(raw || '')
    .trim()
    .replace(/^models\//i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '');
}

// Đọc danh sách model ưu tiên từ biến môi trường GEMINI_MODEL (hỗ trợ 1 model hoặc nhiều model cách nhau bằng dấu phẩy)
function resolveModelChain(env) {
  const raw = String((env && env.GEMINI_MODEL) || '').trim();
  const list = raw
    ? raw.split(',').map(normalizeModelName).filter(Boolean)
    : [];

  if (list.length === 0) {
    list.push(DEFAULT_MODEL);
  }

  const fallback = normalizeModelName((env && env.GEMINI_FALLBACK_MODEL) || FALLBACK_MODEL);
  if (fallback && !list.includes(fallback)) {
    list.push(fallback);
  }

  return {
    fromEnv: Boolean(raw),
    primary: list[0],
    chain: list
  };
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const reqOrigin = new URL(request.url).origin;
  const allowedEnv = (env.ALLOWED_ORIGIN || '').trim();
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

  let allowOrigin = reqOrigin;
  if (origin && (origin === reqOrigin || (allowedEnv && origin === allowedEnv) || isLocal)) {
    allowOrigin = origin;
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
    'Cache-Control': 'no-store'
  };
}

function isOriginAllowed(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return true; // Same-origin or server-side call without Origin header
  const reqOrigin = new URL(request.url).origin;
  const allowedEnv = (env.ALLOWED_ORIGIN || '').trim();
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return origin === reqOrigin || (allowedEnv && origin === allowedEnv) || isLocal;
}

export async function onRequestOptions({ request, env }) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(request, env)
  });
}

// Healthcheck endpoint: GET /api/caro-move (không tốn token Gemini)
export async function onRequestGet({ request, env }) {
  const headers = getCorsHeaders(request, env);
  const models = resolveModelChain(env);
  return Response.json(
    {
      ok: true,
      service: 'caro-gemini-ai',
      configured: Boolean(env.GEMINI_API_KEY),
      modelFromEnv: models.fromEnv,
      model: models.primary,
      fallbackChain: models.chain
    },
    { status: 200, headers }
  );
}

export async function onRequestPost({ request, env }) {
  const headers = getCorsHeaders(request, env);

  if (!isOriginAllowed(request, env)) {
    return Response.json({ ok: false, error: 'forbidden_origin' }, { status: 403, headers });
  }

  if (!env.GEMINI_API_KEY) {
    return Response.json(
      { ok: false, error: 'missing_api_key', message: 'Chưa cấu hình GEMINI_API_KEY trên Cloudflare Pages.' },
      { status: 503, headers }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400, headers });
  }

  const { boardText, candidates, lastMove, moveCount, playerName } = body || {};
  if (typeof boardText !== 'string' || !Array.isArray(candidates) || candidates.length === 0) {
    return Response.json({ ok: false, error: 'invalid_payload' }, { status: 400, headers });
  }

  // Lọc sạch danh sách ô ứng viên hợp lệ (chỉ chấp nhận tọa độ 0..59)
  const safeCandidates = [];
  const candidateKeySet = new Set();
  for (let i = 0; i < Math.min(candidates.length, 15); i++) {
    const pt = candidates[i];
    const r = Number(pt && pt.r);
    const c = Number(pt && pt.c);
    if (!Number.isInteger(r) || !Number.isInteger(c)) continue;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue;
    const key = `${r},${c}`;
    if (candidateKeySet.has(key)) continue;
    candidateKeySet.add(key);
    safeCandidates.push({
      r,
      c,
      tag: String(pt.tag || '').slice(0, 24),
      atk: Math.round(Number(pt.atk) || 0),
      def: Math.round(Number(pt.def) || 0),
      abScore: typeof pt.abScore === 'number' ? Math.round(pt.abScore) : undefined
    });
  }

  if (safeCandidates.length === 0) {
    return Response.json({ ok: false, error: 'no_valid_candidates' }, { status: 400, headers });
  }

  const cleanPlayer = String(playerName || 'Đối thủ').replace(/[^\p{L}\p{N}\s_#-]/gu, '').trim().slice(0, 16) || 'Đối thủ';
  const safeMoveCount = Math.max(0, Math.min(3600, Math.floor(Number(moveCount) || 0)));
  const lastMoveLine =
    lastMove && Number.isInteger(Number(lastMove.r)) && Number.isInteger(Number(lastMove.c))
      ? `Nước vừa đánh của X (${cleanPlayer}): r=${lastMove.r}, c=${lastMove.c}`
      : 'Chưa có nước đi trước đó.';

  const systemPrompt = [
    'Bạn là "Kỳ Thủ Cờ Caro Xóm Trọ" siêu đẳng, cầm quân O đấu với người chơi cầm quân X.',
    'Luật Cờ Caro Việt Nam (bàn 60x60): Đủ 5 quân liên tiếp theo ngang/dọc/chéo và KHÔNG bị quân đối thủ chặn cả 2 đầu thì thắng.',
    'Nhiệm vụ: Phân tích thế cờ thu gọn và chọn ĐÚNG 1 tọa độ (r, c) tốt nhất từ danh sách ứng viên để thắng nhanh, tạo thế đôi (double-three / 4 mở), hoặc chặn đòn hiểm của X (kể cả thế cách 1 ô như X X . X).',
    'Yêu cầu bắt buộc: Tọa độ (r, c) PHẢI nằm trong danh sách ứng viên được cung cấp.',
    'Trường "taunt": viết 1 câu bình luận hoặc cà khịa duyên dáng kiểu quán trà đá vỉa hè Việt Nam (tối đa 12 từ, có thể thêm 1 emoji).'
  ].join(' ');

  const userPrompt = [
    `Tổng số quân đã đi: ${safeMoveCount}`,
    lastMoveLine,
    'Bản đồ khu vực đang giao tranh (. là ô trống, X là người chơi, O là bạn):',
    boardText.slice(0, 2600),
    'Danh sách ô ứng viên trống kèm điểm tham khảo (atk=công của O, def=nguy hiểm của X nếu X đánh vào đó):',
    JSON.stringify(safeCandidates)
  ].join('\n');

  const models = resolveModelChain(env);
  const primaryModel = models.primary;
  const modelsToTry = models.chain;

  async function callGeminiModel(modelName) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
    const lower = modelName.toLowerCase();
    const isPro = lower.includes('pro');
    const isLite = lower.includes('lite');
    const isGemini25 = lower.startsWith('gemini-2.5');
    const isGemini3 = lower.startsWith('gemini-3');

    const payload = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: (isPro || isGemini3) ? 3072 : 1536,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            r: { type: 'INTEGER' },
            c: { type: 'INTEGER' },
            taunt: { type: 'STRING' }
          },
          required: ['r', 'c', 'taunt']
        }
      }
    };

    // Chỉ gắn thinkingBudget cho dòng Gemini 2.5 (tránh lỗi tham số trên Gemini 2.0 / Gemini 3+)
    if (isGemini25 && !isLite) {
      payload.generationConfig.thinkingConfig = { thinkingBudget: isPro ? 1024 : 512 };
    }

    return fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY
      },
      body: JSON.stringify(payload)
    });
  }

  let geminiRes = null;
  let usedModel = primaryModel;
  let lastErrSnippet = '';
  let lastStatus = 502;

  for (let i = 0; i < modelsToTry.length; i++) {
    usedModel = modelsToTry[i];
    try {
      geminiRes = await callGeminiModel(usedModel);
    } catch {
      lastStatus = 502;
      lastErrSnippet = 'upstream_unreachable';
      continue;
    }

    if (geminiRes.ok) break;
    lastStatus = geminiRes.status === 429 ? 429 : 502;
    lastErrSnippet = (await geminiRes.text().catch(() => '')).slice(0, 220);
  }

  if (!geminiRes || !geminiRes.ok) {
    return Response.json(
      { ok: false, error: lastStatus === 429 ? 'quota_exceeded' : 'gemini_error', detail: lastErrSnippet },
      { status: lastStatus, headers }
    );
  }

  const model = usedModel;

  const data = await geminiRes.json().catch(() => null);
  const parts = data?.candidates?.[0]?.content?.parts || [];
  let rawText = '';
  for (let i = parts.length - 1; i >= 0; i--) {
    if (parts[i] && typeof parts[i].text === 'string' && !parts[i].thought) {
      rawText = parts[i].text;
      break;
    }
  }

  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) {
      try { parsed = JSON.parse(match[0]); } catch {}
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return Response.json({ ok: false, error: 'malformed_model_output' }, { status: 502, headers });
  }

  const r = Number(parsed.r);
  const c = Number(parsed.c);
  const isValidCandidate = Number.isInteger(r) && Number.isInteger(c) && candidateKeySet.has(`${r},${c}`);

  // Nếu model trả tọa độ ngoài danh sách ứng viên, rơi về ứng viên tốt nhất trong danh sách
  const finalMove = isValidCandidate ? { r, c } : { r: safeCandidates[0].r, c: safeCandidates[0].c };
  const taunt = String(parsed.taunt || '').replace(/\s+/g, ' ').trim().slice(0, 90);

  return Response.json(
    {
      ok: true,
      r: finalMove.r,
      c: finalMove.c,
      taunt,
      model,
      requestedModel: primaryModel,
      fallbackUsed: model !== primaryModel,
      snapped: !isValidCandidate
    },
    { status: 200, headers }
  );
}
