import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { WebSocketServer } from 'ws';
import { evaluateAdminClaims, getAdminAllowlist } from './src/server/adminPolicy.ts';
import { CoopDungeonManager } from './src/server/coopManager.ts';
import { ServerStatusController } from './src/server/serverStatusPolicy.ts';
import { UserProgressionManager } from './src/server/progressionManager.ts';
import {
  EMPTY_RACE_PROGRESS,
  evaluateAllClasses,
  evaluateAllRaces,
  STARTER_CLASS_IDS,
  STARTER_RACE_IDS,
  isAdminOnlyClass,
  isProgressionLockedClass,
  isSuperiorRace,
} from './src/game/raceProgression.ts';
import type { ClassId, SubjectId } from './src/game/types.ts';
import {
  GlobalRankingManager,
  isEligibleRegisteredAccount,
  type RankingSortField,
} from './src/server/rankingManager.ts';

export const COOP_ENABLED = false;

dotenv.config();

interface FirebaseConfigFile {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseProjectId(): string {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) {
    throw new Error('Missing firebase-applet-config.json in workspace root.');
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseConfigFile;
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase is not provisioned with a valid projectId.');
  }
  return parsed.projectId;
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseProjectId });
const adminAuth = getAuth(adminApp);

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

async function verifyCallerToken(req: Request): Promise<
  | { statusCode: 200; claims: DecodedIdToken }
  | { statusCode: 401; error: string }
> {
  const token = extractBearerToken(req);
  if (!token) {
    return { statusCode: 401, error: 'Token de autenticação ausente.' };
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return { statusCode: 200, claims: decoded };
  } catch {
    return { statusCode: 401, error: 'Token Firebase inválido ou expirado.' };
  }
}

async function verifyCallerAdminStatus(req: Request) {
  const authResult = await verifyCallerToken(req);
  if (authResult.statusCode === 401) {
    return { statusCode: 401 as const, error: authResult.error };
  }
  const decoded = authResult.claims;
  const allowlist = getAdminAllowlist(process.env.ADMIN_EMAILS);
  const decision = evaluateAdminClaims(
    {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
    },
    allowlist
  );
  return {
    statusCode: 200 as const,
    uid: decoded.uid,
    ...decision,
  };
}

function parseSortField(raw: unknown): RankingSortField {
  if (raw === 'totalDamageDealt' || raw === 'bestWave') return raw;
  return 'monstersSlain';
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const statusController = new ServerStatusController();
  const rankingManager = new GlobalRankingManager();
  const progressionManager = new UserProgressionManager();
  const coopManager = new CoopDungeonManager({
    isServerUpdating: () => !COOP_ENABLED || statusController.isCoopBlocked(),
    getServerStatusMessage: () =>
      !COOP_ENABLED
        ? 'Modo Co-op temporariamente desativado para manutenção.'
        : statusController.getStatus().message,
  });

  app.use(express.json({ limit: '48kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, coopEnabled: COOP_ENABLED, serverUpdating: statusController.isUpdating() });
  });

  // Bridge Netlify /api/neon/* functions into Express so local/preview runs never throw 404 console errors.
  const neonHandlerLoaders: Record<
    string,
    () => Promise<{ default: (req: globalThis.Request) => Promise<globalThis.Response> }>
  > = {
    health: () => import('./netlify/functions/health.ts'),
    catalog: () => import('./netlify/functions/catalog.ts'),
    rankings: () => import('./netlify/functions/rankings.ts'),
    wallet: () => import('./netlify/functions/wallet.ts'),
    inventory: () => import('./netlify/functions/inventory.ts'),
    rewards: () => import('./netlify/functions/rewards.ts'),
    purchase: () => import('./netlify/functions/purchase.ts'),
    consume: () => import('./netlify/functions/consume.ts'),
    'match-reward': () => import('./netlify/functions/match-reward.ts'),
  };

  app.all('/api/neon/:fn', async (req: Request, res: Response) => {
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    const fnName = String(req.params.fn || '').trim();
    const loader = Object.prototype.hasOwnProperty.call(neonHandlerLoaders, fnName)
      ? neonHandlerLoaders[fnName]
      : undefined;
    if (!loader) {
      res.status(404).json({ ok: false, error: 'Endpoint econômico desconhecido.' });
      return;
    }

    const dbUrl = (process.env.DATABASE_URL || '').trim();
    const hasNeonDb =
      dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');
    if (!hasNeonDb) {
      // Return HTTP 200 with ok:false so preview browsers do not emit red 404/503 console errors
      // while the UI accurately informs that Neon economy features run on Netlify.
      res.status(200).json({
        ok: false,
        code: 'NEON_NOT_CONFIGURED',
        dbConfigured: false,
        dbConnected: false,
        firebaseProjectConfigured: Boolean((process.env.FIREBASE_PROJECT_ID || '').trim()),
        error: 'API econômica (/api/neon) disponível no site publicado na Netlify.',
      });
      return;
    }

    try {
      const mod = await loader();
      const proto = req.protocol || 'http';
      const host = req.get('host') || `localhost:${port}`;
      const fullUrl = `${proto}://${host}${req.originalUrl}`;
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        const lower = key.toLowerCase();
        if (lower === 'host' || lower === 'content-length') continue;
        if (typeof value === 'string') headers.set(key, value);
        else if (Array.isArray(value)) headers.set(key, value.join(', '));
      }
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      const webReq = new globalThis.Request(fullUrl, {
        method: req.method,
        headers,
        body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
      });
      const webRes = await mod.default(webReq);
      res.status(webRes.status);
      webRes.headers.forEach((value, key) => {
        if (key.toLowerCase() !== 'content-length') {
          res.setHeader(key, value);
        }
      });
      const text = await webRes.text();
      res.send(text);
    } catch (err) {
      console.error(`[api/neon/${fnName}] failed:`, err instanceof Error ? err.message : err);
      res.status(500).json({ ok: false, error: 'Erro interno ao processar requisição econômica.' });
    }
  });

  app.get('/api/coop/status', (_req: Request, res: Response) => {
    res.status(COOP_ENABLED ? 200 : 403).json({
      enabled: COOP_ENABLED,
      reason: COOP_ENABLED
        ? undefined
        : 'Modo Co-op temporariamente desativado para manutenção e reestruturação.',
    });
  });

  app.get('/api/server/status', (_req: Request, res: Response) => {
    res.json(statusController.getStatus());
  });

  app.post('/api/admin/server-status', async (req: Request, res: Response) => {
    const result = await verifyCallerAdminStatus(req);
    if (result.statusCode === 401) {
      res.status(401).json({ ok: false, reason: result.error });
      return;
    }
    if (!result.authorized) {
      res.status(403).json({ ok: false, reason: result.reason });
      return;
    }

    const updating = Boolean(req.body?.updating);
    const customMessage =
      typeof req.body?.message === 'string' ? req.body.message : undefined;
    const nextState = statusController.setUpdating(
      updating,
      customMessage,
      result.email || result.uid
    );
    coopManager.broadcastServerStatus(nextState.updating, nextState.message);
    res.json({ ok: true, status: nextState });
  });

  app.get('/api/admin/status', async (req: Request, res: Response) => {
    const result = await verifyCallerAdminStatus(req);
    if (result.statusCode === 401) {
      res.status(401).json({
        authorized: false,
        canEvolveGodOfGuardians: false,
        canUseAdminSandbox: false,
        reason: result.error,
      });
      return;
    }

    res.json({
      authorized: result.authorized,
      canEvolveGodOfGuardians: result.authorized,
      canUseAdminSandbox: result.authorized,
      email: result.email,
      emailVerified: result.emailVerified,
      reason: result.reason,
    });
  });

  app.post('/api/admin/authorize-evolution', async (req: Request, res: Response) => {
    const targetClass = req.body?.targetClass;
    if (targetClass !== undefined && targetClass !== 'god_of_guardians') {
      res.status(400).json({
        authorized: false,
        canEvolveGodOfGuardians: false,
        canUseAdminSandbox: false,
        reason: 'Classe alvo inválida para autorização administrativa.',
      });
      return;
    }

    const result = await verifyCallerAdminStatus(req);
    if (result.statusCode === 401) {
      res.status(401).json({
        authorized: false,
        canEvolveGodOfGuardians: false,
        canUseAdminSandbox: false,
        reason: result.error,
      });
      return;
    }

    if (!result.authorized) {
      res.status(403).json({
        authorized: false,
        canEvolveGodOfGuardians: false,
        canUseAdminSandbox: false,
        email: result.email,
        emailVerified: result.emailVerified,
        reason: result.reason,
      });
      return;
    }

    res.json({
      authorized: true,
      canEvolveGodOfGuardians: true,
      canUseAdminSandbox: true,
      email: result.email,
      emailVerified: result.emailVerified,
    });
  });

  app.post('/api/admin/authorize-sandbox', async (req: Request, res: Response) => {
    const result = await verifyCallerAdminStatus(req);
    if (result.statusCode === 401) {
      res.status(401).json({
        authorized: false,
        canEvolveGodOfGuardians: false,
        canUseAdminSandbox: false,
        reason: result.error,
      });
      return;
    }

    if (!result.authorized) {
      res.status(403).json({
        authorized: false,
        canEvolveGodOfGuardians: false,
        canUseAdminSandbox: false,
        email: result.email,
        emailVerified: result.emailVerified,
        reason: result.reason,
      });
      return;
    }

    res.json({
      authorized: true,
      canEvolveGodOfGuardians: true,
      canUseAdminSandbox: true,
      email: result.email,
      emailVerified: result.emailVerified,
    });
  });

  app.get('/api/progression/me', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.json({
        ok: true,
        authenticated: false,
        isAdmin: false,
        metrics: EMPTY_RACE_PROGRESS,
        unlockedRaces: [...STARTER_RACE_IDS],
        unlockedClasses: [...STARTER_CLASS_IDS],
        newlyUnlocked: [],
        newlyUnlockedClasses: [],
        races: evaluateAllRaces(EMPTY_RACE_PROGRESS),
        classes: evaluateAllClasses(EMPTY_RACE_PROGRESS, false),
      });
      return;
    }

    const authResult = await verifyCallerToken(req);
    if (authResult.statusCode === 401) {
      res.status(401).json({ ok: false, reason: authResult.error });
      return;
    }

    const eligibility = isEligibleRegisteredAccount(authResult.claims);
    if (!eligibility.eligible) {
      res.json({
        ok: true,
        authenticated: false,
        eligible: false,
        isAdmin: false,
        reason: eligibility.reason,
        metrics: EMPTY_RACE_PROGRESS,
        unlockedRaces: [...STARTER_RACE_IDS],
        unlockedClasses: [...STARTER_CLASS_IDS],
        newlyUnlocked: [],
        newlyUnlockedClasses: [],
        races: evaluateAllRaces(EMPTY_RACE_PROGRESS),
        classes: evaluateAllClasses(EMPTY_RACE_PROGRESS, false),
      });
      return;
    }

    const allowlist = getAdminAllowlist(process.env.ADMIN_EMAILS);
    const isAdmin = evaluateAdminClaims(authResult.claims, allowlist).authorized;
    const prog = progressionManager.getUserProgression(authResult.claims.uid, isAdmin);
    res.json({
      ok: true,
      authenticated: true,
      eligible: true,
      ...prog,
    });
  });

  app.post('/api/match/authorize', async (req: Request, res: Response) => {
    const subjectId = (typeof req.body?.subjectId === 'string' ? req.body.subjectId : 'human') as SubjectId;
    const classId = (typeof req.body?.classId === 'string' ? req.body.classId : 'wizard') as ClassId;

    const token = extractBearerToken(req);
    if (!token) {
      const allowed =
        !isSuperiorRace(subjectId) &&
        !isAdminOnlyClass(classId) &&
        !isProgressionLockedClass(classId);
      if (!allowed) {
        res.status(403).json({
          ok: false,
          authorized: false,
          isAdmin: false,
          reason: 'Raça ou classe bloqueada para sessão de convidado.',
        });
        return;
      }
      res.json({ ok: true, authorized: true, isAdmin: false });
      return;
    }

    const authResult = await verifyCallerToken(req);
    if (authResult.statusCode === 401) {
      res.status(401).json({ ok: false, authorized: false, isAdmin: false, reason: authResult.error });
      return;
    }

    const allowlist = getAdminAllowlist(process.env.ADMIN_EMAILS);
    const isAdmin = evaluateAdminClaims(authResult.claims, allowlist).authorized;
    const raceOk = progressionManager.isRaceAllowedForUser(authResult.claims.uid, subjectId, isAdmin);
    const classOk = progressionManager.isClassAllowedForUser(authResult.claims.uid, classId, isAdmin);

    if (!raceOk || !classOk) {
      res.status(403).json({
        ok: false,
        authorized: false,
        isAdmin,
        reason: 'Seleção requer progressão verificada ou privilégio administrativo ativo.',
      });
      return;
    }

    res.json({ ok: true, authorized: true, isAdmin });
  });

  app.post('/api/progression/sync', async (req: Request, res: Response) => {
    const authResult = await verifyCallerToken(req);
    if (authResult.statusCode === 401) {
      res.status(401).json({ ok: false, reason: authResult.error });
      return;
    }
    const eligibility = isEligibleRegisteredAccount(authResult.claims);
    if (!eligibility.eligible) {
      res.status(403).json({ ok: false, reason: eligibility.reason });
      return;
    }
    if (req.body?.sandboxTainted === true) {
      res.status(403).json({
        ok: false,
        reason: 'Partidas com ferramentas ou classes de teste administrativo não alteram a progressão.',
      });
      return;
    }

    const allowlist = getAdminAllowlist(process.env.ADMIN_EMAILS);
    const isAdmin = evaluateAdminClaims(authResult.claims, allowlist).authorized;
    const metricsPayload =
      req.body?.metrics && typeof req.body.metrics === 'object' ? req.body.metrics : {};
    const prog = progressionManager.syncVerifiedMetrics(
      authResult.claims.uid,
      metricsPayload,
      isAdmin
    );
    res.json({
      ok: true,
      authenticated: true,
      eligible: true,
      ...prog,
    });
  });

  // Global Ranking Endpoints (Registered verified accounts only, zero PII)
  app.post('/api/ranking/session', async (req: Request, res: Response) => {
    const authResult = await verifyCallerToken(req);
    if (authResult.statusCode === 401) {
      res.status(401).json({ ok: false, reason: authResult.error });
      return;
    }
    const eligibility = isEligibleRegisteredAccount(authResult.claims);
    if (!eligibility.eligible) {
      res.status(403).json({ ok: false, reason: eligibility.reason });
      return;
    }
    const session = rankingManager.createSignedSession(authResult.claims.uid);
    res.json({ ok: true, ...session });
  });

  app.post('/api/ranking/submit', async (req: Request, res: Response) => {
    const authResult = await verifyCallerToken(req);
    if (authResult.statusCode === 401) {
      res.status(401).json({ ok: false, reason: authResult.error });
      return;
    }

    const body = req.body || {};
    if (body.sandboxTainted === true) {
      res.status(403).json({
        ok: false,
        reason: 'Partidas com recursos de teste administrativo não entram no Ranking Global.',
      });
      return;
    }

    const allowlist = getAdminAllowlist(process.env.ADMIN_EMAILS);
    const isAdmin = evaluateAdminClaims(authResult.claims, allowlist).authorized;

    const matchDetails =
      body.matchDetails && typeof body.matchDetails === 'object' ? body.matchDetails : undefined;
    const claimedSubject =
      matchDetails && typeof matchDetails.subject === 'string'
        ? (matchDetails.subject as SubjectId)
        : undefined;
    const claimedClass =
      matchDetails && typeof matchDetails.characterClass === 'string'
        ? (matchDetails.characterClass as ClassId)
        : undefined;

    if (
      claimedSubject &&
      isSuperiorRace(claimedSubject) &&
      !progressionManager.isRaceAllowedForUser(authResult.claims.uid, claimedSubject, isAdmin)
    ) {
      res.status(403).json({
        ok: false,
        reason: 'Raça Superior ainda não desbloqueada para esta conta verificada.',
      });
      return;
    }

    if (
      claimedClass &&
      (isAdminOnlyClass(claimedClass) || isProgressionLockedClass(claimedClass)) &&
      !progressionManager.isClassAllowedForUser(authResult.claims.uid, claimedClass, isAdmin)
    ) {
      res.status(403).json({
        ok: false,
        reason: 'Classe avançada ou exclusiva ainda não desbloqueada para esta conta verificada.',
      });
      return;
    }

    const result = rankingManager.submitMatch(
      authResult.claims,
      {
        runId: String(body.runId || ''),
        sessionToken: String(body.sessionToken || ''),
        issuedAt: Number(body.issuedAt || 0),
        monstersSlain: Number(body.monstersSlain || 0),
        totalDamageDealt: Number(body.totalDamageDealt || 0),
        bestWave: Number(body.bestWave || 0),
        durationSeconds: Number(body.durationSeconds || 0),
        mode: body.mode === 'dungeon' ? 'dungeon' : 'infinite',
        dungeonVictory: body.dungeonVictory === true,
        matchDetails,
      },
      typeof body.displayName === 'string' ? body.displayName : undefined
    );

    if (result.ok) {
      const updatedProgression = progressionManager.recordMatchOutcome(
        authResult.claims.uid,
        {
          waveReached: Number(body.bestWave || 1),
          monstersSlainAdd: Number(body.monstersSlain || 0),
          bossesSlainAdd: Number(matchDetails?.bossesSlain || 0),
          durationSeconds: Number(body.durationSeconds || 0),
          fusionsForgedAdd: Array.isArray(matchDetails?.fusedSpells)
            ? matchDetails.fusedSpells.length
            : 0,
          chestsOpenedAdd: Number(matchDetails?.chestsOpened || 0),
          deathWavesSurvivedAdd: Number(matchDetails?.deathWavesSurvived || 0),
          dungeonClearsAdd: body.mode === 'dungeon' && body.dungeonVictory === true ? 1 : 0,
        },
        isAdmin
      );
      res.status(result.statusCode).json({
        ...result,
        progression: updatedProgression,
      });
      return;
    }

    res.status(result.statusCode).json(result);
  });

  app.get('/api/ranking/leaderboard', async (req: Request, res: Response) => {
    const sortBy = parseSortField(req.query.sortBy);
    const limit = Number(req.query.limit || 50);
    let viewerUid: string | null = null;
    const token = extractBearerToken(req);
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        viewerUid = decoded.uid;
      } catch {
        viewerUid = null;
      }
    }

    const entries = rankingManager.getPublicLeaderboard(limit, sortBy, viewerUid);
    const totalPlayers = rankingManager.getCallerSummary(viewerUid || '__none__', sortBy).totalPlayers;
    res.json({ sortBy, entries, totalPlayers });
  });

  app.get('/api/ranking/player/:tag', async (req: Request, res: Response) => {
    const sortBy = parseSortField(req.query.sortBy);
    let viewerUid: string | null = null;
    const token = extractBearerToken(req);
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        viewerUid = decoded.uid;
      } catch {
        viewerUid = null;
      }
    }
    const profile = rankingManager.getPublicPlayerDetails(req.params.tag || '', sortBy, viewerUid);
    if (!profile) {
      res.status(404).json({ ok: false, reason: 'Jogador não encontrado no Ranking Global.' });
      return;
    }
    res.json({ ok: true, profile });
  });

  app.get('/api/ranking/me', async (req: Request, res: Response) => {
    const authResult = await verifyCallerToken(req);
    if (authResult.statusCode === 401) {
      res.status(401).json({ ok: false, reason: authResult.error });
      return;
    }
    const sortBy = parseSortField(req.query.sortBy);
    const eligibility = isEligibleRegisteredAccount(authResult.claims);
    const summary = rankingManager.getCallerSummary(authResult.claims.uid, sortBy);
    res.json({
      ok: true,
      eligible: eligibility.eligible,
      reason: eligibility.reason,
      sortBy,
      ...summary,
    });
  });

  const httpServer = http.createServer(app);

  const isProd = process.env.NODE_ENV === 'production';
  let viteServer: { close: () => Promise<void> } | null = null;
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        port,
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false } : { hmr: { server: httpServer } }),
      },
      appType: 'spa',
    });
    viteServer = vite;

    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = void 0; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {}
  };
}
function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== "." && url[0] !== "/")) return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
class ErrorOverlay extends HTMLElement {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });

  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', (request, socket, head) => {
    const reqPath = (request.url || '').split('?')[0];
    if (reqPath === '/ws/coop') {
      if (!COOP_ENABLED) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });
  wss.on('connection', (ws) => {
    coopManager.handleConnection(ws);
    const st = statusController.getStatus();
    if (st.updating && ws.readyState === 1) {
      ws.send(JSON.stringify({ type: 'server_status', updating: st.updating, message: st.message }));
    }
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    wss.close();
    httpServer.close(async () => {
      if (viteServer) {
        await viteServer.close().catch(() => {});
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
