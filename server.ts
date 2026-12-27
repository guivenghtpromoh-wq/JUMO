import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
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

// Ensure upload directory exists
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Initialize Firebase Admin solely for stateless ID token verification (zero IAM needed)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const ALLOWED_VIDEO_MIME: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const ALL_ALLOWED_MIME = { ...ALLOWED_IMAGE_MIME, ...ALLOWED_VIDEO_MIME };
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB max

const MAGIC_BYTES_CHECK = (buffer: Buffer, mimeType: string): boolean => {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/gif') {
    const header = buffer.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mimeType === 'video/mp4' || mimeType === 'video/quicktime') {
    return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (mimeType === 'video/webm') {
    return buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
  }
  return false;
};

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALL_ALLOWED_MIME[file.mimetype]) {
      cb(new Error('Format de fichier non autorisé. Utilisez JPG, PNG, WebP, GIF, MP4, WebM ou MOV.'));
      return;
    }
    cb(null, true);
  },
});

interface AuthenticatedRequest extends express.Request {
  authUser?: { uid: string; email?: string; email_verified?: boolean };
}

// Simple in-memory rate limiter for upload/webhook endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const checkRateLimit = (key: string, max: number, windowMs: number): boolean => {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
};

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

// Capture raw body for webhook signature verification
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '2mb' }));
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'JUMO' });
});

// Honest payment provider configuration check (never simulates paid transactions)
app.get('/api/payments/providers', (_req, res) => {
  const providers = [
    {
      id: 'cod',
      label: 'Paiement à la livraison',
      description: 'Réglez en espèces ou par terminal à la réception de votre commande.',
      configured: true,
      mode: 'manual',
    },
    {
      id: 'bank_transfer',
      label: 'Virement bancaire',
      description: 'Commande réservée en attente de confirmation du virement côté administration.',
      configured: true,
      mode: 'manual',
    },
    {
      id: 'stripe',
      label: 'Carte bancaire (Stripe)',
      description: 'Nécessite STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET sur le serveur.',
      configured: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
      mode: process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') ? 'live' : 'unconfigured',
    },
    {
      id: 'paypal',
      label: 'PayPal',
      description: 'Nécessite PAYPAL_CLIENT_ID et PAYPAL_CLIENT_SECRET sur le serveur.',
      configured: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
      mode: process.env.PAYPAL_CLIENT_ID ? 'configured' : 'unconfigured',
    },
    {
      id: 'moncash',
      label: 'MonCash',
      description: 'Nécessite MONCASH_CLIENT_ID et MONCASH_CLIENT_SECRET sur le serveur.',
      configured: Boolean(process.env.MONCASH_CLIENT_ID && process.env.MONCASH_CLIENT_SECRET),
      mode: process.env.MONCASH_CLIENT_ID ? (process.env.MONCASH_MODE || 'sandbox') : 'unconfigured',
    },
  ];
  res.json({ providers });
});

// Webhook endpoint scaffold with strict signature verification gate
app.post('/api/payments/webhook/:provider', (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const rawBody = req.body instanceof Buffer ? req.body : Buffer.from('');

  if (provider === 'stripe') {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      res.status(501).json({ error: 'Stripe webhook secret not configured.' });
      return;
    }
    const sigHeader = String(req.headers['stripe-signature'] || '');
    if (!sigHeader || rawBody.length === 0) {
      res.status(400).json({ error: 'Missing signature or payload.' });
      return;
    }
    // Parse t and v1 signature parts and verify HMAC-SHA256
    const parts = Object.fromEntries(sigHeader.split(',').map((kv) => kv.split('=')));
    if (!parts.t || !parts.v1) {
      res.status(400).json({ error: 'Invalid stripe-signature header.' });
      return;
    }
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${parts.t}.${rawBody.toString('utf8')}`)
      .digest('hex');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(parts.v1, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(400).json({ error: 'Webhook signature verification failed.' });
      return;
    }
    res.json({ received: true, provider: 'stripe' });
    return;
  }

  res.status(501).json({ error: `Webhook handler for ${provider} is not configured.` });
});

// Native Admin Media Upload (Android / iOS / Desktop)
app.post(
  '/api/media',
  requireAdminAuth,
  (req: AuthenticatedRequest, res, next) => {
    const key = `upload:${req.authUser?.uid || req.ip}`;
    if (!checkRateLimit(key, 30, 60_000)) {
      res.status(429).json({ error: 'Trop de téléversements. Réessayez dans une minute.' });
      return;
    }
    next();
  },
  upload.single('file'),
  (req: AuthenticatedRequest, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Aucun fichier reçu.' });
      return;
    }
    const ext = ALL_ALLOWED_MIME[file.mimetype];
    if (!ext) {
      res.status(400).json({ error: 'Type de fichier non supporté.' });
      return;
    }
    if (!MAGIC_BYTES_CHECK(file.buffer, file.mimetype)) {
      res.status(400).json({ error: 'Le contenu du fichier ne correspond pas à son format déclaré.' });
      return;
    }
    const id = `${Date.now()}-${crypto.randomUUID()}`;
    const safeFilename = `${id}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Chemin de fichier invalide.' });
      return;
    }
    fs.writeFileSync(targetPath, file.buffer);
    const kind = ALLOWED_VIDEO_MIME[file.mimetype] ? 'video' : 'image';
    res.status(201).json({
      id: safeFilename,
      url: `/api/media/${safeFilename}`,
      kind,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      originalName: file.originalname.replace(/[^a-zA-Z0-9._\- ]/g, '').slice(0, 120),
    });
  },
);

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

// Multer error handler
app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Fichier trop volumineux (limite : 50 Mo).' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  if (err instanceof Error && err.message.startsWith('Format de fichier')) {
    res.status(400).json({ error: err.message });
    return;
  }
  next(err);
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
