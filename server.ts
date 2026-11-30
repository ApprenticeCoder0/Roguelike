import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { WebSocketServer } from 'ws';
import { evaluateAdminClaims, getAdminAllowlist } from './src/server/adminPolicy.ts';
import { CoopDungeonManager } from './src/server/coopManager.ts';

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

async function verifyCallerAdminStatus(req: Request) {
  const token = extractBearerToken(req);
  if (!token) {
    return { statusCode: 401 as const, error: 'Token de autenticação ausente.' };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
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
  } catch {
    return { statusCode: 401 as const, error: 'Token Firebase inválido ou expirado.' };
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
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

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });

  const coopManager = new CoopDungeonManager();
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', (request, socket, head) => {
    const reqPath = (request.url || '').split('?')[0];
    if (reqPath === '/ws/coop') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });
  wss.on('connection', (ws) => {
    coopManager.handleConnection(ws);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
