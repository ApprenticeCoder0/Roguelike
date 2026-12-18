import crypto from 'node:crypto';

export const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const CLOCK_SKEW_SECONDS = 60;
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface VerifiedFirebaseIdentity {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  signInProvider: string | null;
  isAnonymous: boolean;
  authTime: number;
  expiresAt: number;
}

export interface VerifyFirebaseTokenOptions {
  projectId: string;
  nowMs?: number;
  requireRegisteredAccount?: boolean;
  getCerts?: () => Promise<Record<string, string>>;
}

export type VerifyFirebaseTokenResult =
  | { ok: true; identity: VerifiedFirebaseIdentity }
  | { ok: false; status: 401 | 403 | 500; error: string };

interface JwtHeader {
  alg?: unknown;
  kid?: unknown;
  typ?: unknown;
}

interface JwtPayload {
  iss?: unknown;
  aud?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  firebase?: {
    sign_in_provider?: unknown;
  };
}

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

function parseMaxAgeMs(cacheControl: string | null): number {
  if (!cacheControl) return DEFAULT_CACHE_TTL_MS;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return DEFAULT_CACHE_TTL_MS;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return DEFAULT_CACHE_TTL_MS;
  return Math.min(seconds * 1000, 6 * 60 * 60 * 1000);
}

export async function fetchGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(FIREBASE_CERTS_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Cert fetch failed with status ${res.status}`);
    }
    const data = (await res.json()) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Invalid certificate payload');
    }
    const certs: Record<string, string> = {};
    for (const [k, v] of Object.entries(data)) {
      if (typeof k === 'string' && typeof v === 'string' && v.includes('BEGIN CERTIFICATE')) {
        certs[k] = v;
      }
    }
    if (Object.keys(certs).length === 0) {
      throw new Error('No valid public certificates returned');
    }
    cachedCerts = certs;
    cachedCertsExpiresAt = now + parseMaxAgeMs(res.headers.get('cache-control'));
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

function decodeBase64UrlToBuffer(segment: string): Buffer | null {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) return null;
  try {
    return Buffer.from(segment, 'base64url');
  } catch {
    return null;
  }
}

function parseJsonSegment<T>(segment: string): T | null {
  const buf = decodeBase64UrlToBuffer(segment);
  if (!buf) return null;
  try {
    const parsed = JSON.parse(buf.toString('utf8')) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function extractBearerTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.length > 8192) return null;
  return token;
}

/**
 * Verifies a Firebase Authentication ID Token strictly using Google's public
 * x509 certificates (RS256). Requires ZERO Firebase Admin SDK, ZERO IAM roles,
 * and NEVER calls checkRevoked=true (safe for Firebase Spark / Starter Tier).
 */
export async function verifyFirebaseIdToken(
  token: string | null,
  options: VerifyFirebaseTokenOptions
): Promise<VerifyFirebaseTokenResult> {
  const projectId = (options.projectId || '').trim();
  if (!projectId) {
    return { ok: false, status: 500, error: 'FIREBASE_PROJECT_ID não configurado no servidor.' };
  }
  if (!token || typeof token !== 'string' || token.length > 8192) {
    return { ok: false, status: 401, error: 'Token de autenticação ausente ou inválido.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Formato de token inválido.' };
  }
  const [headerB64, payloadB64, signatureB64] = parts;

  const header = parseJsonSegment<JwtHeader>(headerB64);
  if (!header || header.alg !== 'RS256') {
    return { ok: false, status: 401, error: 'Algoritmo de token não permitido.' };
  }
  if (typeof header.kid !== 'string' || header.kid.length === 0 || header.kid.length > 128) {
    return { ok: false, status: 401, error: 'Identificador de chave ausente no token.' };
  }

  const payload = parseJsonSegment<JwtPayload>(payloadB64);
  if (!payload) {
    return { ok: false, status: 401, error: 'Payload do token inválido.' };
  }

  const sigBuf = decodeBase64UrlToBuffer(signatureB64);
  if (!sigBuf) {
    return { ok: false, status: 401, error: 'Assinatura do token malformada.' };
  }

  let certs: Record<string, string>;
  try {
    certs = await (options.getCerts ?? fetchGoogleSecureTokenCerts)();
  } catch {
    return { ok: false, status: 500, error: 'Falha ao consultar certificados públicos do Firebase.' };
  }

  const certPem = certs[header.kid];
  if (!certPem) {
    return { ok: false, status: 401, error: 'Chave pública do token não reconhecida.' };
  }

  let signatureValid = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    signatureValid = verifier.verify(certPem, sigBuf);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return { ok: false, status: 401, error: 'Assinatura do token Firebase inválida.' };
  }

  const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.iss !== expectedIssuer) {
    return { ok: false, status: 401, error: 'Emissor do token inválido.' };
  }
  if (payload.aud !== projectId) {
    return { ok: false, status: 401, error: 'Audiência do token inválida.' };
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    return { ok: false, status: 401, error: 'UID ausente no token.' };
  }
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= nowSec - CLOCK_SKEW_SECONDS) {
    return { ok: false, status: 401, error: 'Token expirado.' };
  }
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat > nowSec + CLOCK_SKEW_SECONDS) {
    return { ok: false, status: 401, error: 'Data de emissão do token inválida.' };
  }
  const authTime =
    typeof payload.auth_time === 'number' && Number.isFinite(payload.auth_time)
      ? payload.auth_time
      : payload.iat;
  if (authTime > nowSec + CLOCK_SKEW_SECONDS) {
    return { ok: false, status: 401, error: 'Horário de autenticação inválido.' };
  }

  const signInProvider =
    payload.firebase && typeof payload.firebase.sign_in_provider === 'string'
      ? payload.firebase.sign_in_provider
      : null;
  const isAnonymous = signInProvider === 'anonymous';

  if (options.requireRegisteredAccount && isAnonymous) {
    return {
      ok: false,
      status: 403,
      error: 'Faça login com uma conta registrada para usar carteira, compras e ranking.',
    };
  }

  const email = typeof payload.email === 'string' ? payload.email : null;
  const emailVerified = payload.email_verified === true;
  const name = typeof payload.name === 'string' ? payload.name.trim().slice(0, 40) : null;

  return {
    ok: true,
    identity: {
      uid: payload.sub,
      email,
      emailVerified,
      name: name || null,
      signInProvider,
      isAnonymous,
      authTime,
      expiresAt: payload.exp,
    },
  };
}
