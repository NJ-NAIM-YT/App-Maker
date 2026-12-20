import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import { downloadArtifactFile } from '../utils/download';
import type { BuildJob } from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface BuildModalProps {
  job: BuildJob | null;
  onClose: () => void;
  onRetry: () => void;
  t: TranslationStrings;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BuildModal({ job, onClose, onRetry, t }: BuildModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (!job) return null;

  async function handleDownload() {
    if (!job?.downloadUrl || !job.artifactFileName) return;
    setDownloading(true);
    setDownloadError(null);
    const result = await downloadArtifactFile(job.downloadUrl, job.artifactFileName);
    setDownloading(false);
    if (!result.ok) {
      setDownloadError(result.error);
    }
  }

  const isDone = job.status === 'done';
  const isFailed = job.status === 'failed';
  const isQueued = job.status === 'queued';
  const isApk = job.artifactExt === 'apk';

  const statusLabel = isQueued
    ? t.buildModal.queued
    : job.status === 'building'
    ? t.buildModal.building
    : isDone
    ? t.buildModal.done
    : t.buildModal.failed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="build-modal-title"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2
              id="build-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {t.buildModal.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-code">
              {job.appName} · {job.packageId} · v{job.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Status & progress bar */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {isQueued && <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
                {job.status === 'building' && (
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600 dark:text-emerald-400" />
                )}
                {isDone && <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                {isFailed && <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
                <span className="text-slate-900 dark:text-slate-100">{statusLabel}</span>
                {isQueued && job.queuePosition > 0 && (
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-mono-code">
                    · {t.buildModal.queuePos} #{job.queuePosition}
                  </span>
                )}
              </div>
              <span className="font-mono-code text-xs font-semibold text-slate-600 dark:text-slate-300">
                {job.progress}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  isFailed ? 'bg-rose-600' : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.max(4, job.progress)}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{job.step}</p>
          </div>

          {/* Failed error message */}
          {isFailed && job.error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
              {job.error}
            </div>
          )}

          {/* Done artifact card with Download + QR Code */}
          {isDone && job.downloadUrl && (
            <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-5 sm:grid-cols-12 items-center">
              <div className="sm:col-span-7 space-y-3">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {isApk
                    ? t.buildModal.localApkNotice
                    : job.mode === 'github-actions'
                    ? t.buildModal.githubNotice
                    : t.buildModal.bundleNotice}
                </p>

                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-code">
                  {job.artifactFileName} · {formatBytes(job.artifactSizeBytes)}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void handleDownload()}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {downloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>{isApk ? t.actions.downloadApk : t.actions.downloadBundle}</span>
                  </button>

                  {job.githubRunUrl && (
                    <a
                      href={job.githubRunUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.buildModal.openGithub}</span>
                    </a>
                  )}
                </div>

                {downloadError && (
                  <p className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
                    {downloadError}
                  </p>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.buildModal.expiresIn}
                </p>
              </div>

              {/* Real QR code */}
              {job.qrDataUrl && (
                <div className="sm:col-span-5 flex flex-col items-center text-center">
                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
                    <img
                      src={job.qrDataUrl}
                      alt={t.buildModal.qrTitle}
                      className="h-36 w-36 block"
                    />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t.buildModal.qrTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 max-w-[180px]">
                    {t.buildModal.qrHint}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Security scan notes if any */}
          {job.securityFindings.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>{t.buildModal.scanTitle}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-amber-900/90 dark:text-amber-200/90">
                {job.securityFindings.map((f, idx) => (
                  <li key={`${f.rule}-${idx}`} className="font-mono-code">
                    [{f.severity.toUpperCase()}] {f.file}
                    {f.line ? `:${f.line}` : ''} — {f.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Build logs */}
          <div>
            <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.buildModal.logsTitle}
            </h3>
            <div className="font-mono-code max-h-44 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3.5 text-[11px] leading-relaxed text-slate-200">
              {job.logs.map((line, i) => (
                <div key={i} className="break-words">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.buildModal.closeHint}</p>
          <div className="flex items-center gap-2">
            {isFailed && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                {t.actions.retry}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {t.actions.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
