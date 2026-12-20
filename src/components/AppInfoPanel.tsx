import { useRef } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface AppInfoPanelProps {
  appName: string;
  packageId: string;
  version: string;
  iconDataUrl?: string;
  onChangeMeta: (patch: { appName?: string; packageId?: string; version?: string }) => void;
  onIconSelect: (file: File | null) => void;
  onZipSelect: (file: File) => void;
  zipUploading: boolean;
  validationError?: string;
  t: TranslationStrings;
}

const PACKAGE_ID_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const VERSION_REGEX = /^\d+\.\d+\.\d+$/;

export function AppInfoPanel({
  appName,
  packageId,
  version,
  iconDataUrl,
  onChangeMeta,
  onIconSelect,
  onZipSelect,
  zipUploading,
  validationError,
  t,
}: AppInfoPanelProps) {
  const iconInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const packageInvalid = packageId.trim().length > 0 && !PACKAGE_ID_REGEX.test(packageId.trim());
  const versionInvalid = version.trim().length > 0 && !VERSION_REGEX.test(version.trim());

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t.form.heading}
        </h2>

        <button
          type="button"
          disabled={zipUploading}
          onClick={() => zipInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>{zipUploading ? '…' : t.actions.uploadZip}</span>
        </button>
        <input
          ref={zipInputRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onZipSelect(file);
            e.target.value = '';
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        {/* Icon uploader */}
        <div className="sm:col-span-3 flex flex-row sm:flex-col items-center sm:items-start gap-3">
          <button
            type="button"
            onClick={() => iconInputRef.current?.click()}
            className="group relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-emerald-600 transition-colors cursor-pointer"
            title={t.actions.uploadIcon}
          >
            {iconDataUrl ? (
              <img
                src={iconDataUrl}
                alt={appName || 'App icon'}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus className="h-5 w-5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
            )}
          </button>

          <div className="flex flex-col items-start gap-1">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.form.iconLabel}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => iconInputRef.current?.click()}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {t.actions.uploadIcon}
              </button>
              {iconDataUrl && (
                <button
                  type="button"
                  onClick={() => onIconSelect(null)}
                  className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{t.actions.removeIcon}</span>
                </button>
              )}
            </div>
          </div>

          <input
            ref={iconInputRef}
            type="file"
            accept="image/png"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onIconSelect(file);
              e.target.value = '';
            }}
          />
        </div>

        {/* App metadata fields */}
        <div className="sm:col-span-9 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label
              htmlFor="app-name-input"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.form.appName}
            </label>
            <input
              id="app-name-input"
              type="text"
              value={appName}
              maxLength={48}
              placeholder={t.form.appNamePlaceholder}
              onChange={(e) => onChangeMeta({ appName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="sm:col-span-6">
            <label
              htmlFor="version-input"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.form.version}
            </label>
            <input
              id="version-input"
              type="text"
              value={version}
              placeholder="1.0.0"
              onChange={(e) => onChangeMeta({ version: e.target.value })}
              className={`font-mono-code w-full rounded-lg border px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                versionInvalid
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 dark:border-slate-700 focus:border-emerald-600 focus:ring-emerald-600/20'
              }`}
            />
          </div>

          <div className="sm:col-span-12">
            <label
              htmlFor="package-id-input"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.form.packageId}
            </label>
            <input
              id="package-id-input"
              type="text"
              value={packageId}
              placeholder="com.yourname.app"
              onChange={(e) => onChangeMeta({ packageId: e.target.value.toLowerCase() })}
              className={`font-mono-code w-full rounded-lg border px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                packageInvalid
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 dark:border-slate-700 focus:border-emerald-600 focus:ring-emerald-600/20'
              }`}
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {validationError ? (
                <span className="text-rose-600 dark:text-rose-400">{validationError}</span>
              ) : (
                `${t.form.packageIdHint} · ${t.form.iconHint}`
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
