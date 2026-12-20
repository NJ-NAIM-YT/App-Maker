import { ArrowUpRight } from 'lucide-react';
import { APP_TEMPLATES } from '../data/templates';
import type { Language, TemplateItem } from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface TemplatesViewProps {
  lang: Language;
  onSelectTemplate: (template: TemplateItem) => void;
  t: TranslationStrings;
}

export function TemplatesView({ lang, onSelectTemplate, t }: TemplatesViewProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.templates.heading}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {t.templates.subheading}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {APP_TEMPLATES.map((tpl, index) => (
          <article
            key={tpl.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                <span className="font-mono-code">0{index + 1}</span>
                <span aria-hidden="true">·</span>
                <span>{tpl.category[lang]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-code">{tpl.packageId}</span>
              </div>

              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {tpl.name[lang]}
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {tpl.description[lang]}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
              <span className="font-mono-code text-xs text-slate-500 dark:text-slate-400">
                HTML · CSS · JS
              </span>
              <button
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.templates.useTemplate}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
