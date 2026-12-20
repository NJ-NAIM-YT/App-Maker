import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import { executeApkBuildJob, detectBuildCapabilities } from './builder.ts';
import { APK_TTL_MS, startCleanupScheduler } from './cleanup.ts';
import type { BuildJobRecord, BuildRequestPayload, PublicBuildJob, SecurityFinding } from './types.ts';

interface PendingTask {
  jobId: string;
  payload: BuildRequestPayload;
}

export class BuildQueueManager {
  private readonly jobs = new Map<string, BuildJobRecord>();
  private readonly pending: PendingTask[] = [];
  private isProcessing = false;
  private readonly jobsFilePath: string;
  public readonly artifactsDir: string;
  public readonly workspacesDir: string;

  constructor(baseTmpDir: string) {
    this.artifactsDir = path.resolve(baseTmpDir, 'artifacts');
    this.workspacesDir = path.resolve(baseTmpDir, 'workspaces');
    this.jobsFilePath = path.resolve(baseTmpDir, 'jobs.json');
    fs.mkdirSync(this.artifactsDir, { recursive: true });
    fs.mkdirSync(this.workspacesDir, { recursive: true });
    this.loadJobsFromDisk();
    startCleanupScheduler(this.jobs, this.artifactsDir, this.workspacesDir);
  }

  private loadJobsFromDisk(): void {
    try {
      if (!fs.existsSync(this.jobsFilePath)) return;
      const raw = fs.readFileSync(this.jobsFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const now = Date.now();
      for (const item of parsed as BuildJobRecord[]) {
        if (!item?.id || !item?.expiresAt) continue;
        const expiresMs = new Date(item.expiresAt).getTime();
        if (Number.isNaN(expiresMs) || expiresMs <= now) continue;
        // Skip stale in-progress jobs interrupted by restart
        if (item.status === 'queued' || item.status === 'building') {
          item.status = 'failed';
          item.step = 'Interrupted by server restart';
          item.error = 'Server restarted while this build was running. Please rebuild.';
        }
        // Verify completed artifact is an APK and still exists
        if (item.status === 'done') {
          if (item.artifactExt !== 'apk') continue;
          if (item.artifactPath && !fs.existsSync(item.artifactPath)) continue;
        }
        this.jobs.set(item.id, item);
      }
    } catch {
      // Ignore corrupt index file
    }
  }

  private saveJobsToDisk(): void {
    try {
      const list = Array.from(this.jobs.values());
      const tmpPath = `${this.jobsFilePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.jobsFilePath);
    } catch {
      // Ignore disk write issues
    }
  }

  public enqueue(payload: BuildRequestPayload, securityFindings: SecurityFinding[]): BuildJobRecord {
    const id = crypto.randomUUID();
    const now = new Date();
    const expires = new Date(now.getTime() + APK_TTL_MS);
    const caps = detectBuildCapabilities();

    const job: BuildJobRecord = {
      id,
      appName: payload.appName,
      packageId: payload.packageId,
      version: payload.version,
      status: 'queued',
      mode: caps.activeMode,
      progress: 4,
      step: 'Queued — waiting for build worker',
      logs: [`[${now.toISOString()}] Job ${id} added to build queue.`],
      securityFindings,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };

    if (securityFindings.length > 0) {
      job.logs.push(
        `[${now.toISOString()}] Security scan flagged ${securityFindings.length} advisory note(s).`
      );
    }

    this.jobs.set(id, job);
    this.saveJobsToDisk();
    this.pending.push({ jobId: id, payload });
    void this.processNext();
    return job;
  }

  public getJob(id: string): BuildJobRecord | undefined {
    return this.jobs.get(id);
  }

  public listRecentJobs(limit = 15): BuildJobRecord[] {
    return Array.from(this.jobs.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  public getQueuePosition(jobId: string): number {
    const idx = this.pending.findIndex((t) => t.jobId === jobId);
    return idx === -1 ? 0 : idx + 1;
  }

  public async toPublicJob(job: BuildJobRecord, baseUrl: string): Promise<PublicBuildJob> {
    const isDone = job.status === 'done' && Boolean(job.artifactFileName);
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const relativeDownloadUrl = isDone ? `/api/builds/${job.id}/download` : undefined;
    const qrUrl = isDone ? `${cleanBase}/api/builds/${job.id}/download` : undefined;
    let qrDataUrl: string | undefined;

    if (qrUrl) {
      try {
        qrDataUrl = await QRCode.toDataURL(qrUrl, {
          width: 240,
          margin: 1,
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        });
      } catch {
        qrDataUrl = undefined;
      }
    }

    return {
      id: job.id,
      appName: job.appName,
      packageId: job.packageId,
      version: job.version,
      status: job.status,
      mode: job.mode,
      progress: job.progress,
      step: job.step,
      queuePosition: this.getQueuePosition(job.id),
      logs: job.logs,
      securityFindings: job.securityFindings,
      error: job.error,
      artifactFileName: job.artifactFileName,
      artifactExt: job.artifactExt,
      artifactSizeBytes: job.artifactSizeBytes,
      downloadUrl: relativeDownloadUrl,
      qrUrl,
      qrDataUrl,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      expiresAt: job.expiresAt,
      githubRunUrl: job.githubRunUrl,
    };
  }

  private async processNext(): Promise<void> {
    if (this.isProcessing) return;
    const task = this.pending.shift();
    if (!task) return;

    const job = this.jobs.get(task.jobId);
    if (!job) {
      void this.processNext();
      return;
    }

    this.isProcessing = true;
    job.status = 'building';
    job.startedAt = new Date().toISOString();
    job.progress = 8;
    job.step = 'Initializing build worker';

    try {
      const result = await executeApkBuildJob(
        job,
        task.payload,
        this.workspacesDir,
        this.artifactsDir,
        {
          update: (patch) => {
            if (patch.mode) job.mode = patch.mode;
            if (typeof patch.progress === 'number') job.progress = patch.progress;
            if (patch.step) job.step = patch.step;
            if (patch.githubRunUrl) job.githubRunUrl = patch.githubRunUrl;
            if (patch.log) {
              job.logs.push(`[${new Date().toISOString()}] ${patch.log}`);
              if (job.logs.length > 80) {
                job.logs = job.logs.slice(-80);
              }
            }
          },
        }
      );

      job.status = 'done';
      job.progress = 100;
      job.mode = result.mode;
      job.step =
        result.artifactExt === 'apk'
          ? 'Debug APK ready to install'
          : 'Capacitor Android bundle ready';
      job.artifactPath = result.artifactPath;
      job.artifactFileName = result.artifactFileName;
      job.artifactMime = result.artifactMime;
      job.artifactExt = result.artifactExt;
      job.artifactSizeBytes = result.artifactSizeBytes;
      job.finishedAt = new Date().toISOString();
      job.logs.push(
        `[${job.finishedAt}] Build completed successfully. Expires at ${job.expiresAt}.`
      );
      this.saveJobsToDisk();
    } catch (err) {
      job.status = 'failed';
      job.error = err instanceof Error ? err.message : 'Unexpected build error.';
      job.step = 'Build failed';
      job.finishedAt = new Date().toISOString();
      job.logs.push(`[${job.finishedAt}] ERROR: ${job.error}`);
      this.saveJobsToDisk();
    } finally {
      this.isProcessing = false;
      void this.processNext();
    }
  }
}
