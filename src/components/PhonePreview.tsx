import { useMemo, useState } from 'react';
import { RefreshCw, Smartphone } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface PhonePreviewProps {
  appName: string;
  html: string;
  css: string;
  js: string;
  iconDataUrl?: string;
  t: TranslationStrings;
}

export function PhonePreview({ appName, html, css, js, iconDataUrl, t }: PhonePreviewProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [compactFrame, setCompactFrame] = useState(false);

  const srcDoc = useMemo(() => {
    const trimmed = html.trim();
    const isFullDoc = /<!doctype\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);

    const safeStyle = `<style>${css.replace(/<\/style>/gi, '<\\/style>')}</style>`;
    const safeScript = `<script>${js.replace(/<\/script>/gi, '<\\/script>')}<\/script>`;

    if (isFullDoc) {
      let doc = trimmed;
      if (/<\/head>/i.test(doc)) {
        doc = doc.replace(/<\/head>/i, `${safeStyle}</head>`);
      } else {
        doc = `${safeStyle}${doc}`;
      }
      if (/<\/body>/i.test(doc)) {
        doc = doc.replace(/<\/body>/i, `${safeScript}</body>`);
      } else {
        doc = `${doc}${safeScript}`;
      }
      return doc;
    }

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${appName.replace(/[<>]/g, '')}</title>
${safeStyle}
</head>
<body>
${html}
${safeScript}
</body>
</html>`;
  }, [appName, html, css, js]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 flex w-full items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.preview.heading}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.preview.liveLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCompactFrame((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>{compactFrame ? '360×640' : '320×568'}</span>
          </button>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            aria-label={t.actions.refreshPreview}
            title={t.actions.refreshPreview}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Android phone hardware bezel */}
      <div
        className={`relative mx-auto rounded-[38px] border-[8px] border-slate-900 dark:border-slate-800 bg-slate-900 shadow-xl transition-[max-width] duration-200 ${
          compactFrame ? 'w-[308px]' : 'w-[344px]'
        } max-w-full`}
      >
        {/* Top status strip & camera punch hole */}
        <div className="relative flex h-7 items-center justify-between bg-slate-900 px-5 text-[10px] font-medium text-slate-300 font-mono-code">
          <span>12:00</span>
          <div className="h-3 w-3 rounded-full bg-slate-950 ring-1 ring-slate-700" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <span>100%</span>
          </div>
        </div>

        {/* Sandboxed live app viewport */}
        <div
          className={`relative w-full overflow-hidden bg-white ${
            compactFrame ? 'h-[500px]' : 'h-[572px]'
          }`}
        >
          <iframe
            key={reloadKey}
            title={`${appName || 'App'} live preview`}
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-forms allow-modals"
            className="h-full w-full border-0 bg-white"
          />
        </div>

        {/* Android gesture bar */}
        <div className="flex h-6 items-center justify-center bg-slate-900 rounded-b-[28px]">
          <div className="h-1 w-24 rounded-full bg-slate-600" aria-hidden="true" />
        </div>
      </div>

      {/* Quiet caption below device */}
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        {iconDataUrl && (
          <img
            src={iconDataUrl}
            alt={appName || 'App icon'}
            referrerPolicy="no-referrer"
            className="h-4 w-4 rounded object-cover"
          />
        )}
        <span className="truncate max-w-[200px]">{appName || 'Untitled App'}</span>
        <span aria-hidden="true">·</span>
        <span>{t.preview.sandboxNote}</span>
      </div>
    </div>
  );
}
