import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ADMIN_EMAIL = 'guivenghtpromo@gmail.com';
const UPLOADS_DIR = path.resolve(__dirname, 'data', 'uploads');

// Initialize Firebase Admin solely for stateless ID token verification (zero IAM needed)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

interface AuthenticatedRequest extends express.Request {
  authUser?: { uid: string; email?: string; email_verified?: boolean };
}

const requireAdminAuth = async (
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Jeton manquant.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const isVerifiedAdmin = decoded.email === ADMIN_EMAIL && decoded.email_verified === true;
    if (!isVerifiedAdmin) {
      res.status(403).json({ error: 'Accès administrateur requis.' });
      return;
    }
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Jeton invalide ou expiré.' });
  }
};

const app = express();
app.disable('x-powered-by');

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'JUMO' });
});

// New uploads are handled by the Firebase-authenticated Supabase Edge Function.
app.post('/api/media', requireAdminAuth, (_req, res) => {
  res.status(410).json({ error: 'Les nouveaux médias doivent être téléversés vers Supabase Storage.' });
});

// Serve uploaded media safely
app.get('/api/media/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9\-]+\.(jpg|png|webp|gif|mp4|webm|mov)$/.test(filename)) {
    res.status(400).json({ error: 'Nom de fichier invalide.' });
    return;
  }
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Média introuvable.' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(targetPath);
});

// Delete uploaded media (admin only)
app.delete('/api/media/:filename', requireAdminAuth, (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9\-]+\.(jpg|png|webp|gif|mp4|webm|mov)$/.test(filename)) {
    res.status(400).json({ error: 'Nom de fichier invalide.' });
    return;
  }
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Chemin invalide.' });
    return;
  }
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  res.json({ deleted: true });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JUMO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JUMO server:', err);
  process.exit(1);
});
