import { useState } from 'react';
import { Download, Eye, Loader2, RefreshCw } from 'lucide-react';
import { downloadArtifactFile } from '../utils/download';
import type { BuildJob } from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface BuildsViewProps {
  builds: BuildJob[];
  loading: boolean;
  onRefresh: () => void;
  onInspect: (job: BuildJob) => void;
  t: TranslationStrings;
}

function formatSize(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BuildsView({ builds, loading, onRefresh, onInspect, t }: BuildsViewProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleDownload(job: BuildJob) {
    if (!job.downloadUrl || !job.artifactFileName) return;
    setDownloadingId(job.id);
    setDownloadError(null);
    const res = await downloadArtifactFile(job.downloadUrl, job.artifactFileName);
    setDownloadingId(null);
    if (!res.ok) setDownloadError(res.error);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      {downloadError && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
          {downloadError}
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.builds.heading}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {t.builds.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.actions.refreshPreview.split(' ')[0]}</span>
        </button>
      </div>

      {builds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.builds.emptyTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t.builds.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3">{t.builds.colApp}</th>
                <th className="px-4 py-3">{t.builds.colMode}</th>
                <th className="px-4 py-3">{t.builds.colStatus}</th>
                <th className="px-4 py-3 text-right">{t.builds.colSize}</th>
                <th className="px-4 py-3">{t.builds.colExpires}</th>
                <th className="px-4 py-3 text-right">{t.builds.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {builds.map((job) => {
                const statusText =
                  job.status === 'queued'
                    ? t.buildModal.queued
                    : job.status === 'building'
                    ? `${t.buildModal.building} (${job.progress}%)`
                    : job.status === 'done'
                    ? t.buildModal.done
                    : t.buildModal.failed;

                const statusClass =
                  job.status === 'done'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : job.status === 'failed'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-700 dark:text-amber-400';

                return (
                  <tr
                    key={job.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {job.appName}
                      </div>
                      <div className="font-mono-code text-xs text-slate-500 dark:text-slate-400">
                        {job.packageId} · v{job.version}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 font-mono-code">
                      {job.mode}
                    </td>
                    <td className={`px-4 py-3 text-xs font-semibold ${statusClass}`}>
                      {statusText}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-code text-xs text-slate-600 dark:text-slate-400">
                      {formatSize(job.artifactSizeBytes)}
                    </td>
                    <td className="px-4 py-3 font-mono-code text-xs text-slate-500 dark:text-slate-400">
                      {new Date(job.expiresAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspect(job)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t.actions.viewLogs}</span>
                        </button>
                        {job.status === 'done' && job.downloadUrl && (
                          <button
                            type="button"
                            disabled={downloadingId === job.id}
                            onClick={() => void handleDownload(job)}
                            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
                            title={
                              job.artifactExt === 'apk'
                                ? t.actions.downloadApk
                                : t.actions.downloadBundle
                            }
                          >
                            {downloadingId === job.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
