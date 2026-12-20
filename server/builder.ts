import fs from 'fs';
import path from 'path';
import { execFileSync, spawn } from 'child_process';
import AdmZip from 'adm-zip';
import { generateDefaultAppIconPng } from './android-shell/defaultIcon.ts';
import {
  generateAndroidProjectPackageJson,
  generateBuildGradleReference,
  generateBundleReadme,
  generateCapacitorConfig,
  generateGithubActionsWorkflow,
} from './templates/githubWorkflow.ts';
import {
  MAX_CODE_KB,
  MAX_ICON_MB,
  MAX_ZIP_MB,
  safeResolveInside,
  sanitizeSlug,
} from './security.ts';
import { APK_TTL_HOURS } from './cleanup.ts';
import type { BuildCapabilities, BuildJobRecord, BuildMode, BuildRequestPayload } from './types.ts';

const SHELL_DEX_PATH = path.resolve(process.cwd(), 'server/android-shell/classes.dex');

interface AndroidTools {
  sdkRoot: string;
  androidJar: string;
  aapt2: string;
  zipalign: string;
  apksigner: string;
  keytool: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function semverToVersionCode(version: string): number {
  const parts = version.split('.').map((n) => parseInt(n, 10) || 0);
  const code = (parts[0] || 0) * 10000 + (parts[1] || 0) * 100 + (parts[2] || 0);
  return Math.max(1, Math.min(2100000000, code));
}

function findExecutable(name: string, candidates: string[]): string | null {
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  try {
    const out = execFileSync('which', [name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (out && fs.existsSync(out)) return out;
  } catch {
    // Ignore
  }
  return null;
}

function locateAndroidTools(): AndroidTools | null {
  const sdkCandidates = [
    process.env.ANDROID_HOME || '',
    process.env.ANDROID_SDK_ROOT || '',
    '/opt/android-sdk',
    '/usr/lib/android-sdk',
  ].filter(Boolean);

  for (const sdkRoot of sdkCandidates) {
    if (!fs.existsSync(sdkRoot)) continue;

    // Pick newest installed platform android.jar
    const platformsDir = path.join(sdkRoot, 'platforms');
    let androidJar: string | null = null;
    if (fs.existsSync(platformsDir)) {
      const dirs = fs.readdirSync(platformsDir).sort().reverse();
      for (const d of dirs) {
        const candidate = path.join(platformsDir, d, 'android.jar');
        if (fs.existsSync(candidate)) {
          androidJar = candidate;
          break;
        }
      }
    }

    // Pick newest build-tools directory containing aapt2, zipalign, apksigner
    const btDir = path.join(sdkRoot, 'build-tools');
    if (androidJar && fs.existsSync(btDir)) {
      const versions = fs.readdirSync(btDir).sort().reverse();
      for (const v of versions) {
        const dir = path.join(btDir, v);
        const aapt2 = path.join(dir, 'aapt2');
        const zipalign = path.join(dir, 'zipalign');
        const apksigner = path.join(dir, 'apksigner');
        const keytool = findExecutable('keytool', [
          process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin/keytool') : '',
          '/usr/bin/keytool',
        ]);
        if (
          fs.existsSync(aapt2) &&
          fs.existsSync(zipalign) &&
          fs.existsSync(apksigner) &&
          keytool
        ) {
          return { sdkRoot, androidJar, aapt2, zipalign, apksigner, keytool };
        }
      }
    }
  }
  return null;
}

function hasCommand(cmd: string, args: string[] = ['--version']): boolean {
  try {
    execFileSync(cmd, args, { stdio: 'ignore', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

export function detectBuildCapabilities(): BuildCapabilities {
  const javaAvailable = hasCommand('java', ['-version']);
  const tools = locateAndroidTools();
  const shellReady = fs.existsSync(SHELL_DEX_PATH);
  const directApkAvailable = Boolean(javaAvailable && tools && shellReady);
  const gradleAvailable = hasCommand('gradle', ['--version']);
  const androidSdkAvailable = Boolean(tools);

  const githubActionsConfigured = Boolean(
    process.env.GITHUB_TOKEN &&
      process.env.GITHUB_REPO &&
      /^[^/\s]+\/[^/\s]+$/.test(process.env.GITHUB_REPO)
  );

  let activeMode: BuildMode = 'capacitor-bundle';
  if (directApkAvailable) {
    activeMode = 'local-gradle';
  } else if (gradleAvailable && androidSdkAvailable) {
    activeMode = 'local-gradle';
  } else if (githubActionsConfigured) {
    activeMode = 'github-actions';
  }

  return {
    javaAvailable,
    androidSdkAvailable,
    gradleAvailable,
    githubActionsConfigured,
    activeMode,
    apkTtlHours: APK_TTL_HOURS,
    maxZipMb: MAX_ZIP_MB,
    maxIconMb: MAX_ICON_MB,
    maxCodeKb: MAX_CODE_KB,
  };
}

function buildFinalHtmlDocument(html: string, css: string, js: string, appName: string): string {
  const trimmed = html.trim();
  const hasFullDoc = /<!doctype\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);
  const hasCssLink = /styles?\.css/i.test(trimmed);
  const hasJsScript = /(?:app|script|main)\.js/i.test(trimmed);

  const styleTag = css.trim() && !hasCssLink ? '  <link rel="stylesheet" href="./styles.css" />\n' : '';
  const scriptTag = js.trim() && !hasJsScript ? '  <script src="./app.js" defer></script>\n' : '';

  if (hasFullDoc) {
    let doc = trimmed;
    if (styleTag) {
      doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, `${styleTag}</head>`) : `${styleTag}${doc}`;
    }
    if (scriptTag) {
      doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, `${scriptTag}</body>`) : `${doc}\n${scriptTag}`;
    }
    return doc;
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>${escapeXml(appName)}</title>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
${trimmed}
  <script src="./app.js" defer></script>
</body>
</html>
`;
}

function runCommandAsync(
  command: string,
  args: string[],
  cwd: string,
  onLog: (line: string) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      shell: false,
      env: process.env,
    });

    let lastError = '';

    child.stdout.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8').trim();
      if (text) {
        const last = text.split(/\r?\n/).slice(-1)[0];
        onLog(last);
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8').trim();
      if (text) {
        lastError = text.slice(0, 320);
        const last = text.split(/\r?\n/).slice(-1)[0];
        onLog(last);
      }
    });

    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(lastError || `Command ${path.basename(command)} exited with code ${code}`));
    });
  });
}

function ensureDebugKeystore(tools: AndroidTools, baseTmpDir: string): string {
  const keystorePath = path.resolve(baseTmpDir, 'debug.keystore');
  if (fs.existsSync(keystorePath)) return keystorePath;

  fs.mkdirSync(baseTmpDir, { recursive: true });
  execFileSync(
    tools.keytool,
    [
      '-genkeypair',
      '-v',
      '-keystore',
      keystorePath,
      '-storepass',
      'android',
      '-alias',
      'androiddebugkey',
      '-keypass',
      'android',
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '10000',
      '-dname',
      'CN=Android Debug,O=Android,C=US',
    ],
    { stdio: 'ignore' }
  );
  return keystorePath;
}

function generateAndroidManifestXml(options: {
  appName: string;
  packageId: string;
  version: string;
  versionCode: number;
}): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="${escapeXml(options.packageId)}"
    android:versionCode="${options.versionCode}"
    android:versionName="${escapeXml(options.version)}">

    <uses-sdk android:minSdkVersion="22" android:targetSdkVersion="34" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher"
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity
            android:name="app.apkmaker.shell.MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;
}

export interface BuildCallbacks {
  update: (patch: {
    progress?: number;
    step?: string;
    log?: string;
    mode?: BuildMode;
    githubRunUrl?: string;
  }) => void;
}

export async function executeApkBuildJob(
  job: BuildJobRecord,
  payload: BuildRequestPayload,
  workspacesDir: string,
  artifactsDir: string,
  callbacks: BuildCallbacks
): Promise<{
  artifactPath: string;
  artifactFileName: string;
  artifactMime: string;
  artifactExt: 'apk' | 'zip';
  artifactSizeBytes: number;
  mode: BuildMode;
}> {
  const workDir = safeResolveInside(workspacesDir, job.id);
  const assetsWwwDir = safeResolveInside(workDir, 'assets/www');
  const resValuesDir = safeResolveInside(workDir, 'res/values');
  const resDrawableDir = safeResolveInside(workDir, 'res/drawable');

  fs.mkdirSync(assetsWwwDir, { recursive: true });
  fs.mkdirSync(resValuesDir, { recursive: true });
  fs.mkdirSync(resDrawableDir, { recursive: true });

  const slug = sanitizeSlug(payload.appName);
  const finalHtml = buildFinalHtmlDocument(payload.html, payload.css, payload.js, payload.appName);

  // Populate web assets inside assets/www/
  fs.writeFileSync(safeResolveInside(assetsWwwDir, 'index.html'), finalHtml, 'utf8');
  fs.writeFileSync(safeResolveInside(assetsWwwDir, 'styles.css'), payload.css || '', 'utf8');
  fs.writeFileSync(safeResolveInside(assetsWwwDir, 'app.js'), payload.js || '', 'utf8');

  if (payload.extraFiles) {
    for (const [relPath, buf] of Object.entries(payload.extraFiles)) {
      const dest = safeResolveInside(assetsWwwDir, relPath);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
    }
  }

  // Write user PNG icon or crisp generated default PNG icon
  const iconPng = payload.iconBuffer || generateDefaultAppIconPng(192);
  fs.writeFileSync(safeResolveInside(resDrawableDir, 'ic_launcher.png'), iconPng);

  // Primary Path: Compile real, zipaligned, cryptographically signed Android APK with aapt2 + zipalign + apksigner
  const tools = locateAndroidTools();
  const hasShellDex = fs.existsSync(SHELL_DEX_PATH);

  if (tools && hasShellDex) {
    const versionCode = semverToVersionCode(payload.version);
    callbacks.update({
      mode: 'local-gradle',
      progress: 18,
      step: 'Generating AndroidManifest.xml and resources',
      log: `Building signed Android APK for ${payload.packageId} v${payload.version} (code ${versionCode})`,
    });

    const manifestPath = safeResolveInside(workDir, 'AndroidManifest.xml');
    fs.writeFileSync(
      manifestPath,
      generateAndroidManifestXml({
        appName: payload.appName,
        packageId: payload.packageId,
        version: payload.version,
        versionCode,
      }),
      'utf8'
    );

    fs.writeFileSync(
      safeResolveInside(resValuesDir, 'strings.xml'),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${escapeXml(payload.appName)}</string>\n</resources>\n`,
      'utf8'
    );

    const compiledResZip = safeResolveInside(workDir, 'compiled_res.zip');
    callbacks.update({
      progress: 34,
      step: 'Compiling Android resources and launcher icon',
      log: 'Running aapt2 compile',
    });
    await runCommandAsync(
      tools.aapt2,
      ['compile', '--dir', path.join(workDir, 'res'), '-o', compiledResZip],
      workDir,
      (line) => callbacks.update({ log: line })
    );

    const unalignedApk = safeResolveInside(workDir, 'unaligned.apk');
    callbacks.update({
      progress: 52,
      step: 'Linking AndroidManifest, assets, and resources',
      log: 'Running aapt2 link with android-34 platform SDK',
    });
    await runCommandAsync(
      tools.aapt2,
      [
        'link',
        '-I',
        tools.androidJar,
        '--manifest',
        manifestPath,
        '-A',
        path.join(workDir, 'assets'),
        '-o',
        unalignedApk,
        compiledResZip,
        '--auto-add-overlay',
      ],
      workDir,
      (line) => callbacks.update({ log: line })
    );

    callbacks.update({
      progress: 68,
      step: 'Packaging Android WebView runtime (classes.dex)',
      log: 'Injecting compiled classes.dex into APK archive',
    });
    const apkZip = new AdmZip(unalignedApk);
    apkZip.addLocalFile(SHELL_DEX_PATH, '', 'classes.dex');
    apkZip.writeZip(unalignedApk);

    const alignedApk = safeResolveInside(workDir, 'aligned.apk');
    callbacks.update({
      progress: 80,
      step: 'Aligning APK boundaries with zipalign',
      log: 'Running zipalign -f -p 4',
    });
    await runCommandAsync(
      tools.zipalign,
      ['-f', '-p', '4', unalignedApk, alignedApk],
      workDir,
      (line) => callbacks.update({ log: line })
    );

    const keystorePath = ensureDebugKeystore(tools, path.dirname(artifactsDir));
    const artifactFileName = `${slug}-v${payload.version}.apk`;
    const artifactPath = safeResolveInside(artifactsDir, `${job.id}-${artifactFileName}`);

    callbacks.update({
      progress: 90,
      step: 'Signing APK (v1 + v2 + v3 signature scheme)',
      log: 'Running apksigner sign',
    });
    await runCommandAsync(
      tools.apksigner,
      [
        'sign',
        '--ks',
        keystorePath,
        '--ks-key-alias',
        'androiddebugkey',
        '--ks-pass',
        'pass:android',
        '--key-pass',
        'pass:android',
        '--v1-signing-enabled',
        'true',
        '--v2-signing-enabled',
        'true',
        '--v3-signing-enabled',
        'true',
        '--out',
        artifactPath,
        alignedApk,
      ],
      workDir,
      (line) => callbacks.update({ log: line })
    );

    callbacks.update({
      progress: 96,
      step: 'Verifying APK cryptographic signature',
      log: 'Running apksigner verify',
    });
    await runCommandAsync(
      tools.apksigner,
      ['verify', artifactPath],
      workDir,
      (line) => callbacks.update({ log: line })
    );

    const stat = fs.statSync(artifactPath);
    callbacks.update({
      log: `Verified signed APK ready: ${artifactFileName} (${Math.round(stat.size / 1024)} KB)`,
    });

    return {
      artifactPath,
      artifactFileName,
      artifactMime: 'application/vnd.android.package-archive',
      artifactExt: 'apk',
      artifactSizeBytes: stat.size,
      mode: 'local-gradle',
    };
  }

  // Fallback only if server lacks Android SDK tools (writes Capacitor reference project)
  callbacks.update({
    mode: 'capacitor-bundle',
    progress: 40,
    step: 'Android build tools missing on server',
    log: 'Install OpenJDK 17 and Android SDK build-tools to enable direct APK compilation.',
  });

  const workflowDir = safeResolveInside(workDir, '.github/workflows');
  const androidRefDir = safeResolveInside(workDir, 'android-reference');
  fs.mkdirSync(workflowDir, { recursive: true });
  fs.mkdirSync(androidRefDir, { recursive: true });
  fs.writeFileSync(
    safeResolveInside(workDir, 'capacitor.config.json'),
    generateCapacitorConfig({ appName: payload.appName, packageId: payload.packageId }),
    'utf8'
  );
  fs.writeFileSync(
    safeResolveInside(workDir, 'package.json'),
    generateAndroidProjectPackageJson({ packageId: payload.packageId, version: payload.version }),
    'utf8'
  );
  fs.writeFileSync(
    safeResolveInside(workflowDir, 'build-apk.yml'),
    generateGithubActionsWorkflow({
      appName: payload.appName,
      packageId: payload.packageId,
      version: payload.version,
    }),
    'utf8'
  );
  fs.writeFileSync(
    safeResolveInside(androidRefDir, 'build.gradle'),
    generateBuildGradleReference({ packageId: payload.packageId, version: payload.version }),
    'utf8'
  );
  fs.writeFileSync(
    safeResolveInside(workDir, 'README.md'),
    generateBundleReadme({
      appName: payload.appName,
      packageId: payload.packageId,
      version: payload.version,
    }),
    'utf8'
  );

  throw new Error(
    'Android SDK build-tools (aapt2/zipalign/apksigner) are not installed on this host, so an APK binary could not be compiled.'
  );
}
