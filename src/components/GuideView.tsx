import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface GuideViewProps {
  appName: string;
  packageId: string;
  version: string;
  t: TranslationStrings;
}

export function GuideView({ appName, packageId, version, t }: GuideViewProps) {
  const [workflowYaml, setWorkflowYaml] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      appName: appName || 'My Web App',
      packageId: packageId || 'com.example.webapp',
      version: version || '1.0.0',
    });

    fetch(`/api/workflow-template?${params.toString()}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.yaml === 'string') setWorkflowYaml(data.yaml);
      })
      .catch(() => {
        // Ignore abort errors
      });

    return () => controller.abort();
  }, [appName, packageId, version]);

  async function handleCopy() {
    if (!workflowYaml) return;
    try {
      await navigator.clipboard.writeText(workflowYaml);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10 py-2">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.guide.heading}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {t.guide.subheading}
        </p>
      </div>

      {/* Step-by-step install instructions */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mb-5">
          {t.guide.installTitle}
        </h2>
        <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {t.guide.installSteps.map((step, i) => (
            <li
              key={step.title}
              className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4"
            >
              <div className="font-mono-code text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                0{i + 1}.
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* GitHub Actions cloud build workflow */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.guide.cloudTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t.guide.cloudDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? t.actions.copied : t.actions.copyYaml}</span>
          </button>
        </div>

        <pre className="font-mono-code max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-[12px] leading-relaxed text-slate-200 border border-slate-800">
          <code>{workflowYaml || 'Loading workflow template…'}</code>
        </pre>
      </section>

      {/* Free hosting deployment */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.guide.deployTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {t.guide.deployDesc}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Build Command</div>
            <div className="font-mono-code mt-1 text-emerald-700 dark:text-emerald-400">npm run build</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Start Command</div>
            <div className="font-mono-code mt-1 text-emerald-700 dark:text-emerald-400">npm start</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Retention TTL</div>
            <div className="font-mono-code mt-1 text-emerald-700 dark:text-emerald-400">APK_TTL_HOURS=24</div>
          </div>
        </div>
      </section>

      {/* Common problems & solutions */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
          {t.guide.troubleshootTitle}
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {t.guide.troubleshootItems.map((item) => (
            <div key={item.issue} className="py-4 first:pt-0 last:pb-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.issue}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.fix}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
