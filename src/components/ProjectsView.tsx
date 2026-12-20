import { useMemo, useState } from 'react';
import { Copy, FolderOpen, Search, Trash2 } from 'lucide-react';
import type { ProjectItem } from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface ProjectsViewProps {
  projects: ProjectItem[];
  onOpen: (project: ProjectItem) => void;
  onDuplicate: (project: ProjectItem) => void;
  onDelete: (id: string) => void;
  onCreateNew: () => void;
  t: TranslationStrings;
}

export function ProjectsView({
  projects,
  onOpen,
  onDuplicate,
  onDelete,
  onCreateNew,
  t,
}: ProjectsViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.appName.toLowerCase().includes(q) ||
        p.packageId.toLowerCase().includes(q)
    );
  }, [projects, query]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.projects.heading}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {t.projects.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.actions.newProject}
        </button>
      </div>

      {projects.length > 0 && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.projects.searchPlaceholder}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.projects.emptyTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t.projects.emptyDesc}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 rounded-lg bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            {t.actions.newProject}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            {t.actions.clearFilter}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((proj) => (
            <article
              key={proj.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-display text-base font-bold text-slate-700 dark:text-slate-200">
                  {proj.iconDataUrl ? (
                    <img
                      src={proj.iconDataUrl}
                      alt={proj.appName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (proj.appName || 'A').slice(0, 1).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {proj.appName}
                  </h2>
                  <p className="truncate font-mono-code text-xs text-slate-500 dark:text-slate-400">
                    {proj.packageId}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono-code">
                    v{proj.version} · {t.projects.lastEdited}{' '}
                    {new Date(proj.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3.5">
                <button
                  type="button"
                  onClick={() => onOpen(proj)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>{t.actions.openProject}</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDuplicate(proj)}
                    title={t.actions.duplicate}
                    aria-label={t.actions.duplicate}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(proj.id)}
                    title={t.actions.delete}
                    aria-label={t.actions.delete}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
