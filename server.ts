import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

interface DoctorVideoMeta {
  exists: boolean;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: number;
  url: string;
}

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = 'hussain.bravo@gmail.com';
const MAX_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB

const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

function resolveSafeUploadPath(fileName: string): string {
  const safeName = path.basename(fileName);
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  return resolved;
}

const VIDEO_FILE_PATH = resolveSafeUploadPath('dr-younis-english.mp4');
const TEMP_VIDEO_FILE_PATH = resolveSafeUploadPath('dr-younis-english.tmp.mp4');
const META_FILE_PATH = resolveSafeUploadPath('dr-younis-english.meta.json');

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

const firebaseConfig = loadFirebaseConfig();

async function verifyStaffAdminToken(authHeader: string | undefined): Promise<{
  uid: string;
  email: string;
} | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return null;
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!lookupRes.ok) {
    return null;
  }

  const lookupData = (await lookupRes.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
    }>;
  };

  const user = lookupData.users?.[0];
  if (!user || !user.localId || !user.email || user.emailVerified !== true) {
    return null;
  }

  if (user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return { uid: user.localId, email: user.email };
  }

  // Fallback check against /admins/{uid} collection matching firestore.rules
  const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
  const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${dbId}/documents/admins/${encodeURIComponent(user.localId)}`;

  const adminRes = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (adminRes.ok) {
    return { uid: user.localId, email: user.email };
  }

  return null;
}

function isLikelyMp4Buffer(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  // Standard ISO Base Media File Format (MP4/M4V) contains 'ftyp' box header at bytes 4..7
  return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
}

function sanitizeDisplayFileName(rawHeader: unknown): string {
  const raw = typeof rawHeader === 'string' ? rawHeader : '';
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  const base = path.basename(decoded).replace(/[^a-zA-Z0-9._ -]/g, '').trim();
  if (!base) return 'dr-younis-english.mp4';
  return base.slice(0, 120);
}

async function readVideoMeta(): Promise<DoctorVideoMeta | null> {
  try {
    const stat = await fsp.stat(VIDEO_FILE_PATH);
    if (!stat.isFile() || stat.size <= 0) {
      return null;
    }

    let fileName = 'dr-younis-english.mp4';
    let updatedAt = Math.round(stat.mtimeMs);

    try {
      const metaRaw = await fsp.readFile(META_FILE_PATH, 'utf8');
      const parsed = JSON.parse(metaRaw) as Partial<DoctorVideoMeta>;
      if (typeof parsed.fileName === 'string' && parsed.fileName.trim()) {
        fileName = parsed.fileName.trim();
      }
      if (typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)) {
        updatedAt = parsed.updatedAt;
      }
    } catch {
      // Metadata JSON is optional if file exists
    }

    return {
      exists: true,
      fileName,
      mimeType: 'video/mp4',
      sizeBytes: stat.size,
      updatedAt,
      url: `/api/doctor-video?v=${updatedAt}`,
    };
  } catch {
    return null;
  }
}

async function startServer() {
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });

  const app = express();
  app.set('trust proxy', true);

  app.get('/api/doctor-video/meta', async (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const meta = await readVideoMeta();
    if (!meta) {
      res.json({ exists: false });
      return;
    }
    res.json(meta);
  });

  app.get('/api/doctor-video', async (req: Request, res: Response) => {
    try {
      const stat = await fsp.stat(VIDEO_FILE_PATH);
      if (!stat.isFile() || stat.size <= 0) {
        res.status(404).json({ error: 'No uploaded clinic video found.' });
        return;
      }

      const fileSize = stat.size;
      const rangeHeader = req.headers.range;

      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

      if (rangeHeader) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
        if (!match) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }

        const startStr = match[1];
        const endStr = match[2];

        let start = startStr ? Number.parseInt(startStr, 10) : 0;
        let end = endStr ? Number.parseInt(endStr, 10) : fileSize - 1;

        if (!startStr && endStr) {
          // Suffix byte range: last N bytes
          const suffixLength = Number.parseInt(endStr, 10);
          start = Math.max(0, fileSize - suffixLength);
          end = fileSize - 1;
        }

        if (
          !Number.isFinite(start) ||
          !Number.isFinite(end) ||
          start < 0 ||
          start >= fileSize ||
          end < start
        ) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }

        end = Math.min(end, fileSize - 1);
        const chunkSize = end - start + 1;

        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', String(chunkSize));

        const stream = fs.createReadStream(VIDEO_FILE_PATH, { start, end });
        stream.on('error', () => {
          if (!res.headersSent) {
            res.status(500).end();
          } else {
            res.destroy();
          }
        });
        stream.pipe(res);
        return;
      }

      res.status(200);
      res.setHeader('Content-Length', String(fileSize));
      const stream = fs.createReadStream(VIDEO_FILE_PATH);
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).end();
        } else {
          res.destroy();
        }
      });
      stream.pipe(res);
    } catch {
      res.status(404).json({ error: 'No uploaded clinic video found.' });
    }
  });

  app.post(
    '/api/doctor-video',
    express.raw({
      type: ['video/mp4', 'application/octet-stream'],
      limit: MAX_VIDEO_BYTES,
    }),
    async (req: Request, res: Response) => {
      try {
        const admin = await verifyStaffAdminToken(req.headers.authorization);
        if (!admin) {
          res.status(401).json({ error: 'Verified clinic staff sign-in is required to upload videos.' });
          return;
        }

        const body = req.body;
        if (!Buffer.isBuffer(body) || body.length === 0) {
          res.status(400).json({ error: 'Empty video file received.' });
          return;
        }

        if (body.length > MAX_VIDEO_BYTES) {
          res.status(413).json({ error: 'Video exceeds the 150 MB upload limit.' });
          return;
        }

        if (!isLikelyMp4Buffer(body)) {
          res.status(400).json({ error: 'Please upload a valid .mp4 video file.' });
          return;
        }

        const fileName = sanitizeDisplayFileName(req.headers['x-file-name']);
        const updatedAt = Date.now();

        await fsp.mkdir(UPLOADS_DIR, { recursive: true });
        await fsp.writeFile(TEMP_VIDEO_FILE_PATH, body);
        await fsp.rename(TEMP_VIDEO_FILE_PATH, VIDEO_FILE_PATH);

        const meta: DoctorVideoMeta = {
          exists: true,
          fileName,
          mimeType: 'video/mp4',
          sizeBytes: body.length,
          updatedAt,
          url: `/api/doctor-video?v=${updatedAt}`,
        };

        await fsp.writeFile(META_FILE_PATH, JSON.stringify(meta, null, 2), 'utf8');
        res.status(200).json(meta);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save video file.';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.delete('/api/doctor-video', async (req: Request, res: Response) => {
    try {
      const admin = await verifyStaffAdminToken(req.headers.authorization);
      if (!admin) {
        res.status(401).json({ error: 'Verified clinic staff sign-in is required to remove videos.' });
        return;
      }

      await Promise.allSettled([
        fsp.unlink(VIDEO_FILE_PATH),
        fsp.unlink(META_FILE_PATH),
        fsp.unlink(TEMP_VIDEO_FILE_PATH),
      ]);

      res.json({ exists: false });
    } catch {
      res.status(500).json({ error: 'Failed to remove uploaded video.' });
    }
  });

  app.use((req: Request, res: Response, next) => {
    if (!req.path.startsWith('/api/')) {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
