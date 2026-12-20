import fs from 'fs';
import path from 'path';
import type { BuildJobRecord } from './types.ts';

const parsedTtlHours = Number.parseInt((process.env.APK_TTL_HOURS || '').trim(), 10);
export const APK_TTL_HOURS =
  Number.isFinite(parsedTtlHours) && parsedTtlHours >= 1 ? Math.min(parsedTtlHours, 168) : 24;
export const APK_TTL_MS = APK_TTL_HOURS * 60 * 60 * 1000;

export function cleanupExpiredBuilds(
  jobs: Map<string, BuildJobRecord>,
  artifactsDir: string,
  workspacesDir: string
): number {
  const now = Date.now();
  let removed = 0;

  for (const [id, job] of jobs.entries()) {
    const expiresMs = new Date(job.expiresAt).getTime();
    if (Number.isNaN(expiresMs) || expiresMs > now) continue;

    if (job.artifactPath && fs.existsSync(job.artifactPath)) {
      try {
        fs.unlinkSync(job.artifactPath);
      } catch {
        // Ignore cleanup errors for locked/missing files
      }
    }

    const workDir = path.resolve(workspacesDir, id);
    if (workDir.startsWith(path.resolve(workspacesDir) + path.sep) && fs.existsSync(workDir)) {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch {
        // Ignore cleanup errors
      }
    }

    jobs.delete(id);
    removed++;
  }

  // Sweep orphaned files older than TTL in artifactsDir
  if (fs.existsSync(artifactsDir)) {
    for (const entry of fs.readdirSync(artifactsDir)) {
      const fullPath = path.resolve(artifactsDir, entry);
      if (!fullPath.startsWith(path.resolve(artifactsDir) + path.sep)) continue;
      try {
        const stat = fs.statSync(fullPath);
        if (now - stat.mtimeMs > APK_TTL_MS) {
          fs.rmSync(fullPath, { recursive: true, force: true });
        }
      } catch {
        // Ignore
      }
    }
  }

  return removed;
}

export function startCleanupScheduler(
  jobs: Map<string, BuildJobRecord>,
  artifactsDir: string,
  workspacesDir: string
): NodeJS.Timeout {
  const intervalMs = 15 * 60 * 1000; // Every 15 minutes
  const timer = setInterval(() => {
    cleanupExpiredBuilds(jobs, artifactsDir, workspacesDir);
  }, intervalMs);
  timer.unref();
  return timer;
}
