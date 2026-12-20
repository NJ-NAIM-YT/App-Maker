import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Globe,
  Hammer,
  Moon,
  Save,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { APP_TEMPLATES } from './data/templates';
import { TRANSLATIONS } from './i18n/translations';
import { AppInfoPanel } from './components/AppInfoPanel';
import { BuildModal } from './components/BuildModal';
import { BuildsView } from './components/BuildsView';
import { CodeEditor } from './components/CodeEditor';
import { GuideView } from './components/GuideView';
import { PhonePreview } from './components/PhonePreview';
import { ProjectsView } from './components/ProjectsView';
import { TemplatesView } from './components/TemplatesView';
import type {
  AppView,
  BuildCapabilities,
  BuildJob,
  CodeTab,
  Language,
  MobilePane,
  ProjectItem,
  SecurityFinding,
  TemplateItem,
  ThemeMode,
} from './types';

const PROJECTS_KEY = 'apk_maker_saved_projects_v1';
const THEME_KEY = 'apk_maker_theme_v1';
const LANG_KEY = 'apk_maker_lang_v1';

const DEFAULT_TEMPLATE = APP_TEMPLATES[0];

function loadSavedProjects(): ProjectItem[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const t = TRANSLATIONS[lang];

  const [view, setView] = useState<AppView>('builder');
  const [mobilePane, setMobilePane] = useState<MobilePane>('code');
  const [codeTab, setCodeTab] = useState<CodeTab>('html');

  // Active workspace project state
  const [projectId, setProjectId] = useState<string>('draft-default');
  const [appName, setAppName] = useState<string>(DEFAULT_TEMPLATE.name.en);
  const [packageId, setPackageId] = useState<string>(DEFAULT_TEMPLATE.packageId);
  const [version, setVersion] = useState<string>('1.0.0');
  const [html, setHtml] = useState<string>(DEFAULT_TEMPLATE.html);
  const [css, setCss] = useState<string>(DEFAULT_TEMPLATE.css);
  const [js, setJs] = useState<string>(DEFAULT_TEMPLATE.js);
  const [iconDataUrl, setIconDataUrl] = useState<string | undefined>(undefined);
  const [iconFile, setIconFile] = useState<File | null>(null);

  const [savedProjects, setSavedProjects] = useState<ProjectItem[]>(loadSavedProjects);
  const [justSaved, setJustSaved] = useState(false);
  const [zipUploading, setZipUploading] = useState(false);
  const [uploadedZipFile, setUploadedZipFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const [capabilities, setCapabilities] = useState<BuildCapabilities | null>(null);
  const [scanFindings, setScanFindings] = useState<SecurityFinding[]>([]);
  const [scanning, setScanning] = useState(false);

  const [builds, setBuilds] = useState<BuildJob[]>([]);
  const [buildsLoading, setBuildsLoading] = useState(false);
  const [activeBuild, setActiveBuild] = useState<BuildJob | null>(null);
  const [submittingBuild, setSubmittingBuild] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((kind: 'ok' | 'error', text: string) => {
    setToast({ kind, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Sync html lang attribute for Bengali typography
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  // Fetch backend capabilities
  useEffect(() => {
    fetch('/api/capabilities')
      .then((res) => res.json())
      .then((data: BuildCapabilities) => setCapabilities(data))
      .catch(() => {
        // Ignore offline capability check
      });
  }, []);

  const refreshBuilds = useCallback(async () => {
    setBuildsLoading(true);
    try {
      const res = await fetch('/api/builds');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.builds)) {
          setBuilds(data.builds);
        }
      }
    } catch {
      // Ignore transient error
    } finally {
      setBuildsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view === 'builds') {
      void refreshBuilds();
    }
  }, [view, refreshBuilds]);

  // Poll active build job while queued or building
  useEffect(() => {
    if (!activeBuild) return;
    if (activeBuild.status !== 'queued' && activeBuild.status !== 'building') return;

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/builds/${activeBuild.id}`);
        if (!res.ok) return;
        const updated: BuildJob = await res.json();
        setActiveBuild(updated);
        setBuilds((prev) => {
          const exists = prev.some((b) => b.id === updated.id);
          return exists
            ? prev.map((b) => (b.id === updated.id ? updated : b))
            : [updated, ...prev];
        });
      } catch {
        // Ignore polling hiccup
      }
    }, 900);

    return () => window.clearInterval(timer);
  }, [activeBuild]);

  const activeCode = codeTab === 'html' ? html : codeTab === 'css' ? css : js;
  const activeStats = useMemo(() => {
    const lines = activeCode ? activeCode.split('\n').length : 1;
    const chars = activeCode.length;
    return { lines, chars };
  }, [activeCode]);

  function setActiveCode(nextVal: string) {
    if (codeTab === 'html') setHtml(nextVal);
    else if (codeTab === 'css') setCss(nextVal);
    else setJs(nextVal);
    if (uploadedZipFile) setUploadedZipFile(null);
  }

  function persistProjects(next: ProjectItem[]) {
    setSavedProjects(next);
    try {
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
    } catch {
      showToast('error', 'Browser storage quota reached; try removing old icons.');
    }
  }

  function handleSaveProject() {
    const id = projectId.startsWith('draft-') ? `proj-${Date.now()}` : projectId;
    const entry: ProjectItem = {
      id,
      appName: appName.trim() || 'Untitled App',
      packageId: packageId.trim() || 'com.apkmaker.app',
      version: version.trim() || '1.0.0',
      html,
      css,
      js,
      iconDataUrl,
      updatedAt: new Date().toISOString(),
    };

    setProjectId(id);
    const exists = savedProjects.some((p) => p.id === id);
    const next = exists
      ? savedProjects.map((p) => (p.id === id ? entry : p))
      : [entry, ...savedProjects];
    persistProjects(next);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
    showToast('ok', `${t.actions.saved}: ${entry.appName}`);
  }

  function handleOpenProject(proj: ProjectItem) {
    setProjectId(proj.id);
    setAppName(proj.appName);
    setPackageId(proj.packageId);
    setVersion(proj.version);
    setHtml(proj.html);
    setCss(proj.css);
    setJs(proj.js);
    setIconDataUrl(proj.iconDataUrl);
    setIconFile(null);
    setUploadedZipFile(null);
    setScanFindings([]);
    setValidationError(undefined);
    setView('builder');
  }

  function handleDuplicateProject(proj: ProjectItem) {
    const copy: ProjectItem = {
      ...proj,
      id: `proj-${Date.now()}`,
      appName: `${proj.appName} Copy`,
      updatedAt: new Date().toISOString(),
    };
    persistProjects([copy, ...savedProjects]);
  }

  function handleDeleteProject(id: string) {
    persistProjects(savedProjects.filter((p) => p.id !== id));
    if (projectId === id) {
      setProjectId(`draft-${Date.now()}`);
    }
  }

  function handleLoadTemplate(tpl: TemplateItem) {
    setProjectId(`draft-${tpl.id}-${Date.now()}`);
    setAppName(tpl.name[lang]);
    setPackageId(tpl.packageId);
    setVersion('1.0.0');
    setHtml(tpl.html);
    setCss(tpl.css);
    setJs(tpl.js);
    setIconDataUrl(undefined);
    setIconFile(null);
    setUploadedZipFile(null);
    setScanFindings([]);
    setValidationError(undefined);
    setView('builder');
  }

  function handleNewProject() {
    setProjectId(`draft-${Date.now()}`);
    setAppName('My Web App');
    setPackageId('com.yourname.webapp');
    setVersion('1.0.0');
    setHtml('<main class="box">\n  <h1>Hello Android</h1>\n  <p>Edit HTML, CSS, and JS to build your app.</p>\n  <button id="btn">Tap me</button>\n</main>');
    setCss('body {\n  font-family: sans-serif;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n  background: #f8fafc;\n}\n.box {\n  text-align: center;\n  padding: 24px;\n}\nbutton {\n  background: #059669;\n  color: #fff;\n  border: 0;\n  padding: 12px 20px;\n  border-radius: 10px;\n  font-size: 15px;\n  font-weight: 600;\n}');
    setJs('let count = 0;\ndocument.getElementById("btn").addEventListener("click", (e) => {\n  count++;\n  e.target.textContent = "Tapped " + count + " times";\n});');
    setIconDataUrl(undefined);
    setIconFile(null);
    setUploadedZipFile(null);
    setScanFindings([]);
    setValidationError(undefined);
    setView('builder');
  }

  function handleIconSelect(file: File | null) {
    if (!file) {
      setIconFile(null);
      setIconDataUrl(undefined);
      return;
    }
    if (file.type !== 'image/png') {
      showToast('error', 'App icon must be a PNG file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('error', 'App icon must be under 2 MB.');
      return;
    }
    setIconFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setIconDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleZipSelect(file: File) {
    setZipUploading(true);
    setValidationError(undefined);
    try {
      const formData = new FormData();
      formData.append('projectZip', file);
      const res = await fetch('/api/upload-zip', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not extract ZIP file.');
      }

      setHtml(data.html || '');
      setCss(data.css || '');
      setJs(data.js || '');
      setUploadedZipFile(file);
      if (data.iconDataUrl) {
        setIconDataUrl(data.iconDataUrl);
      }
      if (Array.isArray(data?.security?.findings)) {
        setScanFindings(data.security.findings);
      }
      setCodeTab('html');
      showToast('ok', `Imported ${data.fileCount} files from ${file.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ZIP upload failed.';
      showToast(
        'error',
        msg === 'Failed to fetch'
          ? 'Could not reach the build server. Please wait a second and try again.'
          : msg
      );
    } finally {
      setZipUploading(false);
    }
  }

  async function handleRunScan() {
    setScanning(true);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, css, js }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.findings)) {
        setScanFindings(data.findings);
        showToast(
          data.findings.length === 0 ? 'ok' : 'error',
          data.findings.length === 0
            ? t.editor.scanClean
            : `${data.findings.length} ${t.editor.scanIssues}`
        );
      }
    } catch {
      showToast('error', 'Unable to run security scan right now.');
    } finally {
      setScanning(false);
    }
  }

  async function handleBuildApk() {
    setValidationError(undefined);
    const trimmedName = appName.trim();
    const trimmedPkg = packageId.trim().toLowerCase();
    const trimmedVer = version.trim();

    if (trimmedName.length < 2) {
      setValidationError('App name must be at least 2 characters.');
      setView('builder');
      setMobilePane('config');
      return;
    }
    if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(trimmedPkg)) {
      setValidationError('Package ID must look like com.yourname.app');
      setView('builder');
      setMobilePane('config');
      return;
    }
    if (!/^\d+\.\d+\.\d+$/.test(trimmedVer)) {
      setValidationError('Version must look like 1.0.0');
      setView('builder');
      setMobilePane('config');
      return;
    }

    setSubmittingBuild(true);
    try {
      const formData = new FormData();
      formData.append('appName', trimmedName);
      formData.append('packageId', trimmedPkg);
      formData.append('version', trimmedVer);
      formData.append('html', html);
      formData.append('css', css);
      formData.append('js', js);
      if (iconFile) formData.append('icon', iconFile);
      if (uploadedZipFile) formData.append('projectZip', uploadedZipFile);

      const res = await fetch('/api/builds', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        if (Array.isArray(data?.securityFindings)) {
          setScanFindings(data.securityFindings);
        }
        throw new Error(data?.error || 'Could not start APK build.');
      }

      setActiveBuild(data as BuildJob);
      setBuilds((prev) => [data as BuildJob, ...prev]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Build request failed.';
      showToast(
        'error',
        msg === 'Failed to fetch'
          ? lang === 'bn'
            ? 'বিল্ড সার্ভারের সাথে সংযোগ পাওয়া যায়নি। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।'
            : 'Could not reach the build server. Please wait a second and try again.'
          : msg
      );
    } finally {
      setSubmittingBuild(false);
    }
  }

  const engineLabel =
    capabilities?.activeMode === 'local-gradle'
      ? t.toolbar.engineLocal
      : capabilities?.activeMode === 'github-actions'
      ? t.toolbar.engineCloud
      : t.toolbar.engineBundle;

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'builder', label: t.nav.builder },
    { id: 'templates', label: t.nav.templates },
    { id: 'projects', label: t.nav.projects },
    { id: 'builds', label: t.nav.builds },
    { id: 'guide', label: t.nav.guide },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (5 single-line nav links) — Zone 3 (1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setView('builder')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  view === item.id
                    ? 'text-emerald-700 dark:text-emerald-400 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            disabled={submittingBuild}
            onClick={() => void handleBuildApk()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Hammer className="h-3.5 w-3.5" />
            <span>{submittingBuild ? t.actions.building : t.actions.buildApk}</span>
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-100 dark:border-slate-900 px-3 py-1.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === item.id
                  ? 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Secondary workspace utility toolbar (theme, language, save, engine info) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
              {appName || 'Untitled'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-code text-[11px] truncate max-w-[160px] sm:max-w-none">{engineLabel}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveProject}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{justSaved ? t.actions.saved : t.actions.saveProject}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'bn' : 'en'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{t.toolbar.langLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? t.toolbar.themeLight : t.toolbar.themeDark}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {theme === 'dark' ? t.toolbar.themeLight : t.toolbar.themeDark}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline toast banner */}
      {toast && (
        <div className="mx-auto mt-3 max-w-[1440px] px-4 sm:px-6 w-full">
          <div
            className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
              toast.kind === 'error'
                ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Main content area */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {view === 'builder' && (
          <>
            {/* Mobile pane selector */}
            <div className="mb-4 flex lg:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1">
              {(['config', 'code', 'preview'] as MobilePane[]).map((pane) => (
                <button
                  key={pane}
                  type="button"
                  onClick={() => setMobilePane(pane)}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mobilePane === pane
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {pane === 'config'
                    ? t.editor.mobileConfig
                    : pane === 'code'
                    ? t.editor.mobileCode
                    : t.editor.mobilePreview}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              {/* Left column: App Info + Code Editor */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-5">
                <div className={mobilePane === 'config' ? 'block' : 'hidden lg:block'}>
                  <AppInfoPanel
                    appName={appName}
                    packageId={packageId}
                    version={version}
                    iconDataUrl={iconDataUrl}
                    onChangeMeta={(patch) => {
                      if (patch.appName !== undefined) setAppName(patch.appName);
                      if (patch.packageId !== undefined) setPackageId(patch.packageId);
                      if (patch.version !== undefined) setVersion(patch.version);
                      setValidationError(undefined);
                    }}
                    onIconSelect={handleIconSelect}
                    onZipSelect={(file) => void handleZipSelect(file)}
                    zipUploading={zipUploading}
                    validationError={validationError}
                    t={t}
                  />
                </div>

                {/* Tabbed syntax-highlighted code editor */}
                <div className={mobilePane === 'code' ? 'block' : 'hidden lg:block'}>
                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    {/* Editor tabs + scan action */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2">
                      <div className="flex items-center gap-1">
                        {(['html', 'css', 'js'] as CodeTab[]).map((tabKey) => (
                          <button
                            key={tabKey}
                            type="button"
                            onClick={() => setCodeTab(tabKey)}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              codeTab === tabKey
                                ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs border border-slate-200 dark:border-slate-700'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                            }`}
                          >
                            {tabKey === 'html'
                              ? t.editor.html
                              : tabKey === 'css'
                              ? t.editor.css
                              : t.editor.js}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono-code">
                        <span>
                          {activeStats.lines} {t.editor.lines} · {activeStats.chars} {t.editor.chars}
                        </span>
                        <button
                          type="button"
                          disabled={scanning}
                          onClick={() => void handleRunScan()}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-sans text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {scanFindings.length > 0 ? (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                          <span>{scanning ? '…' : t.actions.runScan}</span>
                        </button>
                      </div>
                    </div>

                    <CodeEditor
                      tab={codeTab}
                      value={activeCode}
                      onChange={setActiveCode}
                      ariaLabel={`${codeTab.toUpperCase()} code editor`}
                    />

                    {/* Security findings strip when present */}
                    {scanFindings.length > 0 && (
                      <div className="border-t border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                        <div className="font-semibold mb-1">
                          {scanFindings.length} {t.editor.scanIssues}
                        </div>
                        <ul className="space-y-0.5 font-mono-code text-[11px]">
                          {scanFindings.map((f, idx) => (
                            <li key={`${f.rule}-${idx}`}>
                              {f.file}
                              {f.line ? `:${f.line}` : ''} ({f.severity}) — {f.message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right column: Sticky Phone Preview */}
              <div
                className={`lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 ${
                  mobilePane === 'preview' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <PhonePreview
                    appName={appName}
                    html={html}
                    css={css}
                    js={js}
                    iconDataUrl={iconDataUrl}
                    t={t}
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {view === 'templates' && (
          <TemplatesView
            lang={lang}
            onSelectTemplate={handleLoadTemplate}
            t={t}
          />
        )}

        {view === 'projects' && (
          <ProjectsView
            projects={savedProjects}
            onOpen={handleOpenProject}
            onDuplicate={handleDuplicateProject}
            onDelete={handleDeleteProject}
            onCreateNew={handleNewProject}
            t={t}
          />
        )}

        {view === 'builds' && (
          <BuildsView
            builds={builds}
            loading={buildsLoading}
            onRefresh={() => void refreshBuilds()}
            onInspect={(job) => setActiveBuild(job)}
            t={t}
          />
        )}

        {view === 'guide' && (
          <GuideView
            appName={appName}
            packageId={packageId}
            version={version}
            t={t}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
          <span>APK Maker · Capacitor &amp; Gradle Android Packaging</span>
          <button
            type="button"
            onClick={() => setView('guide')}
            className="hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-4 cursor-pointer"
          >
            {t.nav.guide}
          </button>
        </div>
      </footer>

      <BuildModal
        job={activeBuild}
        onClose={() => setActiveBuild(null)}
        onRetry={() => {
          setActiveBuild(null);
          void handleBuildApk();
        }}
        t={t}
      />
    </div>
  );
}
