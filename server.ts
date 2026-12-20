import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';
import { BuildQueueManager } from './server/queue.ts';
import { detectBuildCapabilities } from './server/builder.ts';
import {
  extractAndValidateZip,
  isValidJobId,
  isValidPng,
  MAX_CODE_BYTES,
  MAX_ICON_BYTES,
  MAX_UPLOAD_FILE_BYTES,
  safeResolveInside,
  scanCodeSecurity,
  validateAppMeta,
} from './server/security.ts';
import { generateGithubActionsWorkflow } from './server/templates/githubWorkflow.ts';

// In AI Studio dev preview, nginx occupies PORT (8080) and proxies to DEFAULT_APP_PORT (3000).
// On Render/Railway, NGINX_PORT is unset so Express binds process.env.PORT directly.
const rawPort =
  process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT
    ? process.env.DEFAULT_APP_PORT
    : process.env.PORT;
const parsedPort = Number.parseInt((rawPort || '').trim(), 10);
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 3000;
const isProduction = process.env.NODE_ENV === 'production';
const baseTmpDir = path.resolve(os.tmpdir(), 'apk-maker-builds');

const queue = new BuildQueueManager(baseTmpDir);

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '2mb' }));

// Security headers suitable for preview iframe embedding
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

const buildLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Build rate limit reached (max 10 builds per 10 minutes). Please try again later.' },
});

app.use('/api/', apiLimiter);

const safeFileSizeLimit =
  Number.isInteger(MAX_UPLOAD_FILE_BYTES) && MAX_UPLOAD_FILE_BYTES >= 0
    ? MAX_UPLOAD_FILE_BYTES
    : 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: safeFileSizeLimit,
    files: 2,
    fields: 12,
  },
});

function getRequestBaseUrl(req: Request): string {
  const configured = process.env.APP_URL;
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol;
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

app.get('/api/capabilities', (_req: Request, res: Response) => {
  res.json(detectBuildCapabilities());
});

app.post(
  '/api/scan',
  (req: Request, res: Response) => {
    const html = typeof req.body?.html === 'string' ? req.body.html : '';
    const css = typeof req.body?.css === 'string' ? req.body.css : '';
    const js = typeof req.body?.js === 'string' ? req.body.js : '';

    if (
      Buffer.byteLength(html, 'utf8') > MAX_CODE_BYTES ||
      Buffer.byteLength(css, 'utf8') > MAX_CODE_BYTES ||
      Buffer.byteLength(js, 'utf8') > MAX_CODE_BYTES
    ) {
      res.status(413).json({ error: 'One or more code tabs exceed the maximum size limit.' });
      return;
    }

    const result = scanCodeSecurity([
      { name: 'index.html', content: html },
      { name: 'styles.css', content: css },
      { name: 'app.js', content: js },
    ]);
    res.json(result);
  }
);

app.post(
  '/api/upload-zip',
  upload.single('projectZip'),
  (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select a .zip archive to upload.' });
        return;
      }
      if (!file.originalname.toLowerCase().endsWith('.zip')) {
        res.status(400).json({ error: 'Only .zip files are allowed.' });
        return;
      }

      const extracted = extractAndValidateZip(file.buffer);
      const scan = scanCodeSecurity([
        { name: 'index.html', content: extracted.html },
        { name: 'styles.css', content: extracted.css },
        { name: 'app.js', content: extracted.js },
      ]);

      res.json({
        html: extracted.html,
        css: extracted.css,
        js: extracted.js,
        fileCount: extracted.fileCount,
        hasIcon: Boolean(extracted.iconBuffer),
        iconDataUrl: extracted.iconBuffer
          ? `data:image/png;base64,${extracted.iconBuffer.toString('base64')}`
          : undefined,
        security: scan,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to parse ZIP file.';
      res.status(400).json({ error: msg });
    }
  }
);

app.get('/api/workflow-template', (req: Request, res: Response) => {
  const appName = typeof req.query.appName === 'string' ? req.query.appName.slice(0, 48) : 'My Web App';
  const packageId =
    typeof req.query.packageId === 'string' && /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(req.query.packageId)
      ? req.query.packageId
      : 'com.example.webapp';
  const version =
    typeof req.query.version === 'string' && /^\d+\.\d+\.\d+$/.test(req.query.version)
      ? req.query.version
      : '1.0.0';

  const yaml = generateGithubActionsWorkflow({ appName, packageId, version });
  res.json({ yaml });
});

app.post(
  '/api/builds',
  buildLimiter,
  upload.fields([
    { name: 'icon', maxCount: 1 },
    { name: 'projectZip', maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    try {
      const meta = validateAppMeta({
        appName: req.body?.appName,
        packageId: req.body?.packageId,
        version: req.body?.version,
      });

      if (!meta.ok) {
        res.status(400).json({ error: meta.error });
        return;
      }

      let html = typeof req.body?.html === 'string' ? req.body.html : '';
      let css = typeof req.body?.css === 'string' ? req.body.css : '';
      let js = typeof req.body?.js === 'string' ? req.body.js : '';
      let extraFiles: Record<string, Buffer> = {};
      let iconBuffer: Buffer | null = null;

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const zipFile = files?.projectZip?.[0];
      const iconFile = files?.icon?.[0];

      if (zipFile) {
        const extracted = extractAndValidateZip(zipFile.buffer);
        html = extracted.html;
        css = extracted.css;
        js = extracted.js;
        extraFiles = extracted.extraFiles;
        if (extracted.iconBuffer) iconBuffer = extracted.iconBuffer;
      }

      if (iconFile) {
        if (iconFile.size > MAX_ICON_BYTES) {
          res.status(413).json({ error: 'App icon exceeds the 2 MB limit.' });
          return;
        }
        if (!isValidPng(iconFile.buffer)) {
          res.status(400).json({ error: 'App icon must be a valid PNG image.' });
          return;
        }
        iconBuffer = iconFile.buffer;
      }

      if (!html.trim()) {
        res.status(400).json({ error: 'HTML code is required to build an app.' });
        return;
      }

      if (
        Buffer.byteLength(html, 'utf8') > MAX_CODE_BYTES ||
        Buffer.byteLength(css, 'utf8') > MAX_CODE_BYTES ||
        Buffer.byteLength(js, 'utf8') > MAX_CODE_BYTES
      ) {
        res.status(413).json({ error: 'Code tab exceeds the 500 KB limit.' });
        return;
      }

      const scan = scanCodeSecurity([
        { name: 'index.html', content: html },
        { name: 'styles.css', content: css },
        { name: 'app.js', content: js },
      ]);

      if (scan.blocked) {
        res.status(400).json({
          error: 'Build blocked by security scanner due to critical risk pattern.',
          securityFindings: scan.findings,
        });
        return;
      }

      const preferredRaw = typeof req.body?.preferredMode === 'string' ? req.body.preferredMode : 'auto';
      const preferredMode =
        preferredRaw === 'github-actions' || preferredRaw === 'capacitor-bundle'
          ? preferredRaw
          : 'auto';

      const job = queue.enqueue(
        {
          appName: meta.appName,
          packageId: meta.packageId,
          version: meta.version,
          html,
          css,
          js,
          extraFiles,
          iconBuffer,
          preferredMode,
        },
        scan.findings
      );

      const publicJob = await queue.toPublicJob(job, getRequestBaseUrl(req));
      res.status(202).json(publicJob);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to enqueue build.';
      res.status(400).json({ error: msg });
    }
  }
);

app.get('/api/builds', async (req: Request, res: Response) => {
  const baseUrl = getRequestBaseUrl(req);
  const recent = queue.listRecentJobs(12);
  const items = await Promise.all(recent.map((job) => queue.toPublicJob(job, baseUrl)));
  res.json({ builds: items });
});

app.get('/api/builds/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!isValidJobId(id)) {
    res.status(400).json({ error: 'Invalid build ID format.' });
    return;
  }

  const job = queue.getJob(id);
  if (!job) {
    res.status(404).json({ error: 'Build job not found or expired.' });
    return;
  }

  const publicJob = await queue.toPublicJob(job, getRequestBaseUrl(req));
  res.json(publicJob);
});

app.get('/api/builds/:id/download', (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  if (!isValidJobId(id)) {
    res.status(400).json({ error: 'Invalid build ID format.' });
    return;
  }

  const job = queue.getJob(id);
  if (!job || job.status !== 'done' || !job.artifactPath || !job.artifactFileName) {
    res.status(404).json({ error: 'Artifact not available or expired.' });
    return;
  }

  try {
    const safePath = safeResolveInside(queue.artifactsDir, path.basename(job.artifactPath));
    if (!fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Artifact file has already expired or been cleaned up.' });
      return;
    }

    res.setHeader(
      'Content-Type',
      job.artifactMime || 'application/octet-stream'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${job.artifactFileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(safePath);
  } catch {
    res.status(403).json({ error: 'Forbidden artifact path.' });
  }
});

// Ensure unknown API routes always return JSON, never SPA HTML
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Handle multer / JSON errors cleanly
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Uploaded file exceeds the maximum allowed size.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  if (err) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }
  next();
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APK Maker server listening on http://localhost:${PORT}`);
  });
}

void startServer();
