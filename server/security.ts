import path from 'path';
import AdmZip from 'adm-zip';
import type { SecurityFinding } from './types.ts';

function parseSizeToBytes(
  raw: string | undefined,
  defaultUnit: 'MB' | 'KB' | 'B',
  fallbackBytes: number,
  minBytes: number,
  maxBytes: number
): number {
  if (!raw) return fallbackBytes;
  const trimmed = raw.trim();
  const match = /^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i.exec(trimmed);
  if (!match) return fallbackBytes;

  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return fallbackBytes;

  const unit = (match[2] || defaultUnit).toUpperCase();
  const multiplier =
    unit === 'GB'
      ? 1024 * 1024 * 1024
      : unit === 'MB'
      ? 1024 * 1024
      : unit === 'KB'
      ? 1024
      : 1;

  const bytes = Math.floor(num * multiplier);
  if (!Number.isSafeInteger(bytes) || bytes < minBytes) return fallbackBytes;
  return Math.min(bytes, maxBytes);
}

export const MAX_ZIP_BYTES = parseSizeToBytes(
  process.env.MAX_ZIP_MB,
  'MB',
  10 * 1024 * 1024,
  1024 * 1024,
  100 * 1024 * 1024
);
export const MAX_ICON_BYTES = parseSizeToBytes(
  process.env.MAX_ICON_MB,
  'MB',
  2 * 1024 * 1024,
  512 * 1024,
  20 * 1024 * 1024
);
export const MAX_CODE_BYTES = parseSizeToBytes(
  process.env.MAX_CODE_KB,
  'KB',
  500 * 1024,
  10 * 1024,
  10 * 1024 * 1024
);
export const MAX_ZIP_MB = Math.max(1, Math.round(MAX_ZIP_BYTES / (1024 * 1024)));
export const MAX_ICON_MB = Math.max(1, Math.round(MAX_ICON_BYTES / (1024 * 1024)));
export const MAX_CODE_KB = Math.max(10, Math.round(MAX_CODE_BYTES / 1024));
export const MAX_UPLOAD_FILE_BYTES = Math.max(1024 * 1024, MAX_ZIP_BYTES, MAX_ICON_BYTES);
export const MAX_ZIP_ENTRIES = 150;
export const MAX_ZIP_UNCOMPRESSED_BYTES = 25 * 1024 * 1024;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const PACKAGE_ID_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const VERSION_REGEX = /^\d+\.\d+\.\d+$/;
const JOB_ID_REGEX = /^[a-f0-9-]{16,40}$/;

export function isValidJobId(id: string): boolean {
  return JOB_ID_REGEX.test(id);
}

export function validateAppMeta(input: {
  appName: unknown;
  packageId: unknown;
  version: unknown;
}): { ok: true; appName: string; packageId: string; version: string } | { ok: false; error: string } {
  const appName = typeof input.appName === 'string' ? input.appName.trim() : '';
  const packageId = typeof input.packageId === 'string' ? input.packageId.trim().toLowerCase() : '';
  const version = typeof input.version === 'string' ? input.version.trim() : '';

  if (!appName || appName.length < 2 || appName.length > 48) {
    return { ok: false, error: 'App name must be between 2 and 48 characters.' };
  }
  if (!/^[\p{L}\p{N}\s._-]+$/u.test(appName)) {
    return { ok: false, error: 'App name contains unsupported characters.' };
  }
  if (!PACKAGE_ID_REGEX.test(packageId) || packageId.length > 80) {
    return {
      ok: false,
      error: 'Package ID must follow reverse-domain format, e.g. com.yourname.app',
    };
  }
  if (!VERSION_REGEX.test(version)) {
    return { ok: false, error: 'Version must follow semver format, e.g. 1.0.0' };
  }

  return { ok: true, appName, packageId, version };
}

export function isValidPng(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 24) return false;
  return buffer.subarray(0, 8).equals(PNG_SIGNATURE);
}

export function safeResolveInside(baseDir: string, targetRelative: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, targetRelative);
  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(resolvedBase + path.sep)
  ) {
    throw new Error('Path traversal attempt blocked.');
  }
  return resolvedTarget;
}

export function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'apk-app';
}

interface ScanRule {
  severity: SecurityFinding['severity'];
  rule: string;
  message: string;
  regex: RegExp;
}

const SCAN_RULES: ScanRule[] = [
  {
    severity: 'critical',
    rule: 'crypto-miner',
    message: 'Possible browser crypto-mining library reference detected.',
    regex: /\b(coinhive|cryptonight|webminepool|minero\.cc|coin-hive)\b/i,
  },
  {
    severity: 'critical',
    rule: 'binary-executable',
    message: 'Embedded shell command or Node.js process execution detected.',
    regex: /\b(child_process|require\(\s*['"]fs['"]\s*\)|ActiveXObject|WScript\.Shell)\b/i,
  },
  {
    severity: 'high',
    rule: 'dynamic-eval',
    message: 'Dynamic code execution (eval or Function constructor) detected.',
    regex: /\b(eval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"`]|setInterval\s*\(\s*['"`])/i,
  },
  {
    severity: 'high',
    rule: 'cookie-exfiltration',
    message: 'Reading document.cookie alongside network requests may expose session data.',
    regex: /document\.cookie/i,
  },
  {
    severity: 'medium',
    rule: 'obfuscated-payload',
    message: 'Large base64/hex string or atob() decoding detected; verify the source is trusted.',
    regex: /atob\s*\(\s*['"`][A-Za-z0-9+/=]{120,}['"`]\s*\)/i,
  },
  {
    severity: 'medium',
    rule: 'inline-javascript-uri',
    message: 'javascript: URI found inside markup or script.',
    regex: /(?:href|src)\s*=\s*['"]?\s*javascript:/i,
  },
  {
    severity: 'low',
    rule: 'external-http-script',
    message: 'Insecure plain HTTP external resource detected; prefer HTTPS.',
    regex: /(?:src|href)\s*=\s*['"]http:\/\/(?!localhost|127\.0\.0\.1)/i,
  },
];

export function scanCodeSecurity(files: Array<{ name: string; content: string }>): {
  findings: SecurityFinding[];
  blocked: boolean;
} {
  const findings: SecurityFinding[] = [];

  for (const file of files) {
    const lines = file.content.split(/\r?\n/);
    for (const rule of SCAN_RULES) {
      for (let idx = 0; idx < lines.length; idx++) {
        if (rule.regex.test(lines[idx])) {
          findings.push({
            severity: rule.severity,
            file: file.name,
            rule: rule.rule,
            message: rule.message,
            line: idx + 1,
          });
          break;
        }
      }
    }
  }

  const blocked = findings.some((f) => f.severity === 'critical');
  return { findings, blocked };
}

const ALLOWED_ZIP_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.txt',
  '.md',
]);

export interface ExtractedZipProject {
  html: string;
  css: string;
  js: string;
  extraFiles: Record<string, Buffer>;
  fileCount: number;
  iconBuffer?: Buffer;
}

export function extractAndValidateZip(zipBuffer: Buffer): ExtractedZipProject {
  if (zipBuffer.length > MAX_ZIP_BYTES) {
    throw new Error(`ZIP file exceeds the ${MAX_ZIP_MB} MB limit.`);
  }

  const zip = new AdmZip(zipBuffer);
  const entries = zip.getEntries();

  if (entries.length === 0) {
    throw new Error('The uploaded ZIP archive is empty.');
  }
  if (entries.length > MAX_ZIP_ENTRIES) {
    throw new Error(`ZIP archive has too many files (max ${MAX_ZIP_ENTRIES}).`);
  }

  let totalBytes = 0;
  let html = '';
  let css = '';
  let js = '';
  let iconBuffer: Buffer | undefined;
  const extraFiles: Record<string, Buffer> = {};
  const validFiles: Array<{ relPath: string; data: Buffer }> = [];

  for (const entry of entries) {
    if (entry.isDirectory) continue;

    const rawName = entry.entryName.replace(/\\/g, '/');
    if (
      rawName.startsWith('/') ||
      rawName.startsWith('__MACOSX/') ||
      rawName.includes('../') ||
      rawName.includes('..\\') ||
      /^[a-zA-Z]:/.test(rawName)
    ) {
      if (rawName.startsWith('__MACOSX/')) continue;
      throw new Error(`Unsafe path detected inside ZIP: ${rawName}`);
    }

    const normalized = path.posix.normalize(rawName).replace(/^(\.\/)+/, '');
    if (normalized.startsWith('..') || path.posix.isAbsolute(normalized)) {
      throw new Error(`Unsafe path detected inside ZIP: ${rawName}`);
    }

    const ext = path.posix.extname(normalized).toLowerCase();
    if (!ALLOWED_ZIP_EXTENSIONS.has(ext)) {
      continue;
    }

    const data = entry.getData();
    totalBytes += data.length;
    if (totalBytes > MAX_ZIP_UNCOMPRESSED_BYTES) {
      throw new Error('ZIP uncompressed content exceeds the 25 MB safety limit.');
    }

    validFiles.push({ relPath: normalized, data });
  }

  if (validFiles.length === 0) {
    throw new Error('No supported web files (HTML, CSS, JS, images) found in the ZIP.');
  }

  // Strip a shared single top-level folder if present (e.g. my-app/index.html)
  const firstSegments = new Set(
    validFiles
      .map((f) => (f.relPath.includes('/') ? f.relPath.split('/')[0] : ''))
      .filter(Boolean)
  );
  const allInsideSingleDir =
    firstSegments.size === 1 && validFiles.every((f) => f.relPath.includes('/'));
  const prefixToStrip = allInsideSingleDir ? `${Array.from(firstSegments)[0]}/` : '';

  for (const file of validFiles) {
    const cleanPath = prefixToStrip ? file.relPath.slice(prefixToStrip.length) : file.relPath;
    if (!cleanPath) continue;

    const lower = cleanPath.toLowerCase();
    if (lower === 'index.html' || lower === 'index.htm') {
      html = file.data.toString('utf8');
    } else if (
      !css &&
      (lower === 'style.css' || lower === 'styles.css' || lower === 'css/style.css' || lower === 'css/styles.css')
    ) {
      css = file.data.toString('utf8');
    } else if (
      !js &&
      (lower === 'app.js' || lower === 'script.js' || lower === 'main.js' || lower === 'js/app.js' || lower === 'js/script.js')
    ) {
      js = file.data.toString('utf8');
    } else if (!iconBuffer && (lower === 'icon.png' || lower === 'assets/icon.png') && isValidPng(file.data)) {
      iconBuffer = file.data;
    } else {
      extraFiles[cleanPath] = file.data;
    }
  }

  // If no root index.html was found, pick the first .html file
  if (!html) {
    const fallbackHtmlKey = Object.keys(extraFiles).find((k) => /\.html?$/i.test(k));
    if (fallbackHtmlKey) {
      html = extraFiles[fallbackHtmlKey].toString('utf8');
      delete extraFiles[fallbackHtmlKey];
    } else {
      throw new Error('ZIP archive must contain an index.html file.');
    }
  }

  return {
    html,
    css,
    js,
    extraFiles,
    fileCount: validFiles.length,
    iconBuffer,
  };
}
