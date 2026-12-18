const MAX_JSON_BODY_BYTES = 16 * 1024; // 16 KB

function parseAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  const raw = [
    process.env.ALLOWED_ORIGINS || '',
    process.env.URL || '',
    process.env.DEPLOY_PRIME_URL || '',
  ].join(',');

  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        set.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origin entry
    }
  }
  return set;
}

function getCorsHeaders(req: Request, allowPublicWildcard: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Idempotency-Key',
  };

  const origin = req.headers.get('origin');
  if (!origin) {
    if (allowPublicWildcard) {
      headers['Access-Control-Allow-Origin'] = '*';
    }
    return headers;
  }

  // Same-origin match via Host / X-Forwarded-Host
  const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let isSameOrigin = false;
  if (forwardedHost) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      isSameOrigin = originHost === forwardedHost.split(',')[0].trim().toLowerCase();
    } catch {
      isSameOrigin = false;
    }
  }

  const allowed = parseAllowedOrigins();
  if (isSameOrigin || allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  } else if (allowPublicWildcard) {
    headers['Access-Control-Allow-Origin'] = '*';
  }

  return headers;
}

export function jsonResponse(
  req: Request,
  status: number,
  body: Record<string, unknown>,
  options?: { allowPublicWildcard?: boolean }
): Response {
  const headers = getCorsHeaders(req, options?.allowPublicWildcard === true);
  return new Response(JSON.stringify(body), { status, headers });
}

export function preflightResponse(
  req: Request,
  options?: { allowPublicWildcard?: boolean }
): Response {
  const headers = getCorsHeaders(req, options?.allowPublicWildcard === true);
  return new Response(null, { status: 204, headers });
}

export async function readJsonBodySafe<T = Record<string, unknown>>(
  req: Request
): Promise<{ ok: true; data: T } | { ok: false; status: 400 | 413; error: string }> {
  const contentLength = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Payload excede o limite permitido.' };
  }

  let text = '';
  try {
    text = await req.text();
  } catch {
    return { ok: false, status: 400, error: 'Não foi possível ler o corpo da requisição.' };
  }

  if (text.length > MAX_JSON_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Payload excede o limite permitido.' };
  }
  if (!text.trim()) {
    return { ok: true, data: {} as T };
  }

  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'O corpo JSON deve ser um objeto válido.' };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, status: 400, error: 'JSON inválido.' };
  }
}
