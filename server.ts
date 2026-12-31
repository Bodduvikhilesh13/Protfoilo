import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Load public Firebase web config for projectId / audience verification
const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as { projectId?: string })
  : {};
const PROJECT_ID = firebaseConfig.projectId || process.env.FIREBASE_PROJECT_ID || '';

// Admin allowlist (verified Google accounts)
const DEFAULT_ADMIN_EMAILS = ['vikkysai25@gmail.com', 'bodduvikhilesh@gmail.com'];
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .concat(DEFAULT_ADMIN_EMAILS)
);

// File upload storage directory with safe confinement
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads'));
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Google's official JWK endpoint for Firebase ID tokens (RS256)
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface AuthedRequest extends Request {
  adminEmail?: string;
  adminUid?: string;
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Authentication required. Please sign in as admin.' });
      return;
    }
    if (!PROJECT_ID) {
      res.status(500).json({ error: 'Firebase project configuration is missing on the server.' });
      return;
    }

    const token = match[1].trim();
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
      algorithms: ['RS256'],
      clockTolerance: 30,
    });

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';

    if (!uid || !email || !emailVerified || !ADMIN_EMAILS.has(email)) {
      res.status(403).json({
        error: `Access denied for ${email || 'this account'}. Please sign in with a verified administrator Google account.`,
      });
      return;
    }

    req.adminEmail = email;
    req.adminUid = uid;
    next();
  } catch (err) {
    console.warn('Admin token verification failed:', err instanceof Error ? err.message : err);
    res.status(401).json({ error: 'Invalid or expired authentication token. Please sign out and sign in again.' });
  }
}

// Allowed upload types with magic-byte verification
type AllowedFileMeta = {
  ext: 'pdf' | 'jpg' | 'png' | 'webp' | 'gif' | 'avif' | 'mp4' | 'webm';
  mime: string;
  fileType: 'pdf' | 'image' | 'video';
};

const MP4_BRANDS = new Set(['isom', 'iso2', 'mp41', 'mp42', 'M4V ', 'avc1', 'qt  ', 'MSNV', 'dash', 'mp71']);
const AVIF_BRANDS = new Set(['avif', 'avis']);
const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1']);

function detectAllowedFileType(buffer: Buffer): AllowedFileMeta | { unsupportedHeic: true } | null {
  if (buffer.length < 12) return null;

  // PDF: %PDF-
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { ext: 'pdf', mime: 'application/pdf', fileType: 'pdf' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png', fileType: 'image' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg', fileType: 'image' };
  }

  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { ext: 'gif', mime: 'image/gif', fileType: 'image' };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp', fileType: 'image' };
  }

  // ISO BMFF (ftyp at offset 4) — check major brand to distinguish MP4 vs AVIF vs HEIC
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (AVIF_BRANDS.has(brand)) {
      return { ext: 'avif', mime: 'image/avif', fileType: 'image' };
    }
    if (HEIC_BRANDS.has(brand)) {
      return { unsupportedHeic: true };
    }
    if (MP4_BRANDS.has(brand)) {
      return { ext: 'mp4', mime: 'video/mp4', fileType: 'video' };
    }
  }

  // WebM: EBML header 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { ext: 'webm', mime: 'video/webm', fileType: 'video' };
  }

  return null;
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

const SAFE_STORED_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp|gif|avif|mp4|webm)$/i;

function resolveConfinedPath(filename: string): string | null {
  if (!SAFE_STORED_FILENAME.test(filename)) return null;
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return null;
  return resolved;
}

function sanitizeDisplayFileName(raw: string, ext: string): string {
  const base = path.basename(raw || `file.${ext}`).replace(/[^a-zA-Z0-9._\- ]+/g, '_').trim();
  const sliced = base.slice(0, 120) || `file.${ext}`;
  return sliced;
}

// Multer memory storage (35 MB max for video, checked in route for docs/images)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 35 * 1024 * 1024,
    files: 1,
  },
});

// Simple in-memory rate limiter for contact notifications
const contactHits = new Map<string, number[]>();
const CONTACT_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_MAX_PER_WINDOW = 6;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (contactHits.get(ip) || []).filter((ts) => now - ts < CONTACT_WINDOW_MS);
  if (recent.length >= CONTACT_MAX_PER_WINDOW) {
    contactHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  contactHits.set(ip, recent);
  return false;
}

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(3000),
  companyWebsite: z.string().max(100).optional(), // honeypot
});

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (compatible with AI Studio iframe embedding)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL) });
  });

  // Upload certificate PDF/image, resume PDF, profile photo, or project screenshot
  app.post('/api/uploads', requireAdmin, (req: AuthedRequest, res: Response) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error && err.message.includes('File too large')
          ? 'File exceeds the maximum upload size (35 MB for demo videos).'
          : 'Failed to process uploaded file.';
        res.status(400).json({ error: message });
        return;
      }

      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'No file received.' });
        return;
      }

      const detected = detectAllowedFileType(req.file.buffer);
      if (detected && 'unsupportedHeic' in detected) {
        res.status(400).json({
          error: 'HEIC/HEIF photos are not supported by all browsers. Please export or save the photo as JPG or PNG and upload again.',
        });
        return;
      }
      if (!detected) {
        res.status(400).json({
          error: 'Unsupported file format. Upload a valid JPG, PNG, WebP, GIF, AVIF, PDF, MP4, or WebM file.',
        });
        return;
      }

      if (detected.fileType !== 'video' && req.file.size > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'Documents and images must be 10 MB or smaller.' });
        return;
      }

      const storedFilename = `${crypto.randomUUID()}.${detected.ext}`;
      const targetPath = resolveConfinedPath(storedFilename);
      if (!targetPath) {
        res.status(500).json({ error: 'Invalid storage path.' });
        return;
      }

      try {
        fs.writeFileSync(targetPath, req.file.buffer);
        const safeName = sanitizeDisplayFileName(req.file.originalname, detected.ext);
        res.status(201).json({
          url: `/api/files/${storedFilename}`,
          storedFilename,
          fileName: safeName,
          fileType: detected.fileType,
          mimeType: detected.mime,
          size: req.file.size,
        });
      } catch {
        res.status(500).json({ error: 'Unable to save file to storage.' });
      }
    });
  });

  const PUBLIC_UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'api', 'files');

  // Serve uploaded files safely (checks runtime UPLOAD_DIR first, then bundled public/api/files)
  app.get('/api/files/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    const resolvedRuntime = resolveConfinedPath(filename);
    const resolvedPublic = SAFE_STORED_FILENAME.test(filename)
      ? path.resolve(PUBLIC_UPLOAD_DIR, filename)
      : null;
    const isPublicConfined =
      resolvedPublic !== null && resolvedPublic.startsWith(PUBLIC_UPLOAD_DIR + path.sep);

    const resolved =
      resolvedRuntime && fs.existsSync(resolvedRuntime)
        ? resolvedRuntime
        : isPublicConfined && resolvedPublic && fs.existsSync(resolvedPublic)
          ? resolvedPublic
          : null;

    if (!resolved) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
    const download = req.query.download === '1';
    const rawDownloadName = typeof req.query.name === 'string' ? req.query.name : filename;
    const safeDownloadName = sanitizeDisplayFileName(rawDownloadName, ext);

    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (download) {
      res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${safeDownloadName}"`);
    }
    res.sendFile(resolved);
  });

  // Delete uploaded file (admin only)
  app.delete('/api/uploads/:filename', requireAdmin, (req: AuthedRequest, res: Response) => {
    const filename = String(req.params.filename || '');
    const resolved = resolveConfinedPath(filename);
    if (!resolved) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    try {
      fs.unlinkSync(resolved);
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete file.' });
    }
  });

  // Optional real email notification for contact submissions (via Resend when configured)
  app.post('/api/contact/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many messages sent recently. Please try again shortly.' });
      return;
    }

    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all contact fields with valid details.' });
      return;
    }

    // Quietly ignore honeypot bot submissions
    if (parsed.data.companyWebsite && parsed.data.companyWebsite.trim().length > 0) {
      res.json({ ok: true, emailConfigured: false, delivered: false });
      return;
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim();
    const toEmail = (process.env.CONTACT_TO_EMAIL || 'bodduvikhilesh@gmail.com').trim();

    if (!apiKey || !fromEmail) {
      res.json({ ok: true, emailConfigured: false, delivered: false });
      return;
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: parsed.data.email,
          subject: `[Portfolio Inquiry] ${parsed.data.subject}`,
          text: [
            `New portfolio message from ${parsed.data.name} <${parsed.data.email}>`,
            `Subject: ${parsed.data.subject}`,
            '',
            parsed.data.message,
          ].join('\n'),
        }),
      });

      if (!response.ok) {
        res.status(502).json({ ok: false, emailConfigured: true, delivered: false, error: 'Email relay rejected the request.' });
        return;
      }

      res.json({ ok: true, emailConfigured: true, delivered: true });
    } catch {
      res.status(502).json({ ok: false, emailConfigured: true, delivered: false, error: 'Unable to reach email service.' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
