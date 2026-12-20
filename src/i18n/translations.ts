import type { Language } from '../types';

export interface TranslationStrings {
  brand: string;
  nav: {
    builder: string;
    templates: string;
    projects: string;
    builds: string;
    guide: string;
  };
  actions: {
    buildApk: string;
    building: string;
    saveProject: string;
    saved: string;
    newProject: string;
    uploadZip: string;
    uploadIcon: string;
    removeIcon: string;
    downloadApk: string;
    downloadBundle: string;
    openTemplate: string;
    openProject: string;
    duplicate: string;
    delete: string;
    resetCode: string;
    refreshPreview: string;
    copyYaml: string;
    copied: string;
    runScan: string;
    close: string;
    viewLogs: string;
    retry: string;
    clearFilter: string;
  };
  toolbar: {
    themeLight: string;
    themeDark: string;
    langLabel: string;
    engineLocal: string;
    engineCloud: string;
    engineBundle: string;
  };
  form: {
    heading: string;
    appName: string;
    appNamePlaceholder: string;
    packageId: string;
    packageIdHint: string;
    version: string;
    iconLabel: string;
    iconHint: string;
    zipHint: string;
  };
  editor: {
    html: string;
    css: string;
    js: string;
    lines: string;
    chars: string;
    scanClean: string;
    scanIssues: string;
    mobileConfig: string;
    mobileCode: string;
    mobilePreview: string;
  };
  preview: {
    heading: string;
    liveLabel: string;
    rotate: string;
    reset: string;
    sandboxNote: string;
  };
  buildModal: {
    title: string;
    queued: string;
    building: string;
    done: string;
    failed: string;
    queuePos: string;
    scanTitle: string;
    qrTitle: string;
    qrHint: string;
    bundleNotice: string;
    localApkNotice: string;
    githubNotice: string;
    expiresIn: string;
    openGithub: string;
    logsTitle: string;
    closeHint: string;
  };
  templates: {
    heading: string;
    subheading: string;
    useTemplate: string;
  };
  projects: {
    heading: string;
    subheading: string;
    emptyTitle: string;
    emptyDesc: string;
    lastEdited: string;
    searchPlaceholder: string;
  };
  builds: {
    heading: string;
    subheading: string;
    emptyTitle: string;
    emptyDesc: string;
    colApp: string;
    colMode: string;
    colStatus: string;
    colSize: string;
    colExpires: string;
    colAction: string;
  };
  guide: {
    heading: string;
    subheading: string;
    installTitle: string;
    installSteps: Array<{ title: string; body: string }>;
    cloudTitle: string;
    cloudDesc: string;
    deployTitle: string;
    deployDesc: string;
    troubleshootTitle: string;
    troubleshootItems: Array<{ issue: string; fix: string }>;
  };
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    brand: 'APK Maker',
    nav: {
      builder: 'Builder',
      templates: 'Templates',
      projects: 'Projects',
      builds: 'Builds',
      guide: 'Guide',
    },
    actions: {
      buildApk: 'Build APK',
      building: 'Building…',
      saveProject: 'Save',
      saved: 'Saved',
      newProject: 'New Project',
      uploadZip: 'Upload ZIP',
      uploadIcon: 'Upload PNG Icon',
      removeIcon: 'Remove',
      downloadApk: 'Download APK',
      downloadBundle: 'Download Android Project',
      openTemplate: 'Load Template',
      openProject: 'Open',
      duplicate: 'Duplicate',
      delete: 'Delete',
      resetCode: 'Reset',
      refreshPreview: 'Reload Preview',
      copyYaml: 'Copy Workflow',
      copied: 'Copied',
      runScan: 'Scan Code',
      close: 'Close',
      viewLogs: 'Build Log',
      retry: 'Try Again',
      clearFilter: 'Clear Search',
    },
    toolbar: {
      themeLight: 'Light',
      themeDark: 'Dark',
      langLabel: 'বাংলা',
      engineLocal: 'Android APK Builder',
      engineCloud: 'GitHub Actions Cloud',
      engineBundle: 'SDK Missing',
    },
    form: {
      heading: 'App Identity',
      appName: 'App Name',
      appNamePlaceholder: 'Daily Tasks',
      packageId: 'Package ID',
      packageIdHint: 'Reverse domain format, e.g. com.yourname.app',
      version: 'Version',
      iconLabel: 'App Icon (PNG)',
      iconHint: 'Square 512×512 PNG recommended · Max 2 MB',
      zipHint: 'Upload a .zip containing index.html, CSS, and JS files (max 10 MB).',
    },
    editor: {
      html: 'HTML',
      css: 'CSS',
      js: 'JavaScript',
      lines: 'lines',
      chars: 'chars',
      scanClean: 'No security warnings detected',
      scanIssues: 'warning(s) found in code',
      mobileConfig: 'App Info',
      mobileCode: 'Code',
      mobilePreview: 'Preview',
    },
    preview: {
      heading: 'Live Phone Preview',
      liveLabel: 'Updates instantly',
      rotate: 'Resize',
      reset: 'Restart',
      sandboxNote: 'Isolated sandbox preview',
    },
    buildModal: {
      title: 'Android Build Pipeline',
      queued: 'Queued',
      building: 'Building',
      done: 'Done',
      failed: 'Failed',
      queuePos: 'Queue position',
      scanTitle: 'Security Scan Advisory',
      qrTitle: 'Scan on Android',
      qrHint: 'Point your phone camera at this QR code to download directly.',
      bundleNotice:
        'This host does not have Android SDK/Gradle installed, so we generated a complete, ready-to-compile Capacitor Android project with a GitHub Actions workflow inside (.github/workflows/build-apk.yml). Run it locally with Gradle or push to GitHub to produce your signed debug APK.',
      localApkNotice:
        'Your signed, installable Android APK is ready. Tap Download APK or scan the QR code with your phone camera.',
      githubNotice:
        'GitHub Actions workflow was triggered in the cloud. A matching Capacitor project backup is also ready for download below.',
      expiresIn: 'Auto-deletes after 24 hours',
      openGithub: 'Open GitHub Actions',
      logsTitle: 'Build Output',
      closeHint: 'Keep working while builds run in the queue.',
    },
    templates: {
      heading: 'Starter Templates',
      subheading: 'Choose a mobile-ready HTML, CSS, and JavaScript template to customize and package.',
      useTemplate: 'Open in Builder',
    },
    projects: {
      heading: 'Saved Projects',
      subheading: 'Projects are stored locally in your browser so you can reopen, duplicate, and edit anytime.',
      emptyTitle: 'No saved projects yet',
      emptyDesc: 'Edit a template or write your own code in the Builder, then click Save.',
      lastEdited: 'Updated',
      searchPlaceholder: 'Search by app name or package ID…',
    },
    builds: {
      heading: 'Build Queue & History',
      subheading: 'Sequential FIFO worker queue. Generated files are automatically deleted after 24 hours.',
      emptyTitle: 'No builds yet',
      emptyDesc: 'Click Build APK from the toolbar to enqueue your first Android build.',
      colApp: 'App',
      colMode: 'Engine',
      colStatus: 'Status',
      colSize: 'Size',
      colExpires: 'Expires',
      colAction: 'Action',
    },
    guide: {
      heading: 'Install & Cloud Build Guide',
      subheading: 'Step-by-step instructions for installing APKs on Android, using GitHub Actions, and hosting.',
      installTitle: 'How to Install the APK on Android',
      installSteps: [
        {
          title: 'Download the APK file',
          body: 'Tap "Download APK" or scan the QR code using your phone camera. Wait until the download completes in your browser notifications.',
        },
        {
          title: 'Open the downloaded file',
          body: 'Open your Files app or tap the browser download notification. Android will prompt you that installing unknown apps is restricted.',
        },
        {
          title: 'Enable "Install unknown apps"',
          body: 'Tap Settings on the prompt → toggle "Allow from this source" for your browser (Chrome, Firefox, or Files). You can turn it back off after installing.',
        },
        {
          title: 'Confirm and launch',
          body: 'Return and tap Install. If Play Protect displays an unrecognized developer notice for your own debug APK, choose "More details" → "Install anyway".',
        },
      ],
      cloudTitle: 'Cloud APK Builds with GitHub Actions',
      cloudDesc:
        'Prefer not to install Android Studio locally? Every project bundle includes this workflow file at .github/workflows/build-apk.yml. Push the extracted folder to GitHub, open the Actions tab, and download the compiled app-debug.apk artifact.',
      deployTitle: 'Deploy APK Maker on Free Hosting',
      deployDesc:
        'Deploy this Node.js + Vite server directly to Render or Railway. Set NODE_ENV=production, PORT=3000, APK_TTL_HOURS=24, build with "npm run build", and start with "npm start". For real server-side APK compilation, attach a Docker image containing OpenJDK 17 and the Android SDK or configure GITHUB_TOKEN and GITHUB_REPO for cloud dispatch.',
      troubleshootTitle: 'Common Problems & Solutions',
      troubleshootItems: [
        {
          issue: '"App not installed as package appears to be invalid"',
          fix: 'Ensure the package ID uses lowercase reverse-domain syntax (com.name.app) and has at least two segments with no hyphens or spaces.',
        },
        {
          issue: 'Gradle fails with OutOfMemoryError on small servers',
          fix: 'Pass org.gradle.jvmargs=-Xmx1024m in android/gradle.properties and run with --no-daemon, or use GitHub Actions free ubuntu-latest runners.',
        },
        {
          issue: 'Older version conflicts during reinstall',
          fix: 'Uninstall the previous debug APK from Android Settings → Apps, or bump the version string (e.g. 1.0.1) before rebuilding.',
        },
        {
          issue: 'Uploaded ZIP shows "index.html not found"',
          fix: 'Place index.html at the root of the ZIP archive or inside a single top-level project folder, avoiding nested build output directories.',
        },
      ],
    },
  },
  bn: {
    brand: 'APK Maker',
    nav: {
      builder: 'বিল্ডার',
      templates: 'টেমপ্লেট',
      projects: 'প্রজেক্ট',
      builds: 'বিল্ড কিউ',
      guide: 'গাইড',
    },
    actions: {
      buildApk: 'APK তৈরি করুন',
      building: 'তৈরি হচ্ছে…',
      saveProject: 'সেভ',
      saved: 'সেভ হয়েছে',
      newProject: 'নতুন প্রজেক্ট',
      uploadZip: 'ZIP আপলোড',
      uploadIcon: 'PNG আইকন দিন',
      removeIcon: 'সরান',
      downloadApk: 'APK ডাউনলোড',
      downloadBundle: 'Android প্রজেক্ট ডাউনলোড',
      openTemplate: 'টেমপ্লেট লোড',
      openProject: 'খুলুন',
      duplicate: 'কপি করুন',
      delete: 'মুছুন',
      resetCode: 'রিসেট',
      refreshPreview: 'প্রিভিউ রিলোড',
      copyYaml: 'Workflow কপি',
      copied: 'কপি হয়েছে',
      runScan: 'কোড স্ক্যান',
      close: 'বন্ধ করুন',
      viewLogs: 'বিল্ড লগ',
      retry: 'আবার চেষ্টা',
      clearFilter: 'সার্চ মুছুন',
    },
    toolbar: {
      themeLight: 'লাইট',
      themeDark: 'ডার্ক',
      langLabel: 'English',
      engineLocal: 'অ্যান্ড্রয়েড APK বিল্ডার',
      engineCloud: 'GitHub Actions ক্লাউড',
      engineBundle: 'SDK নেই',
    },
    form: {
      heading: 'অ্যাপের তথ্য',
      appName: 'অ্যাপের নাম',
      appNamePlaceholder: 'আমার টাস্ক অ্যাপ',
      packageId: 'প্যাকেজ আইডি',
      packageIdHint: 'রিভার্স ডোমেইন ফরম্যাট, যেমন com.yourname.app',
      version: 'ভার্সন',
      iconLabel: 'অ্যাপ আইকন (PNG)',
      iconHint: '৫১২×৫১২ PNG ভালো হয় · সর্বোচ্চ ২ MB',
      zipHint: 'index.html, CSS ও JS সহ একটি .zip ফাইল আপলোড করুন (সর্বোচ্চ ১০ MB)।',
    },
    editor: {
      html: 'HTML',
      css: 'CSS',
      js: 'JavaScript',
      lines: 'লাইন',
      chars: 'অক্ষর',
      scanClean: 'কোনো নিরাপত্তা সতর্কতা পাওয়া যায়নি',
      scanIssues: 'টি সতর্কতা পাওয়া গেছে',
      mobileConfig: 'তথ্য',
      mobileCode: 'কোড',
      mobilePreview: 'প্রিভিউ',
    },
    preview: {
      heading: 'লাইভ ফোন প্রিভিউ',
      liveLabel: 'তাৎক্ষণিক আপডেট',
      rotate: 'সাইজ বদল',
      reset: 'রিস্টার্ট',
      sandboxNote: 'সুরক্ষিত স্যান্ডবক্স প্রিভিউ',
    },
    buildModal: {
      title: 'অ্যান্ড্রয়েড বিল্ড প্রসেস',
      queued: 'কিউতে আছে',
      building: 'তৈরি হচ্ছে',
      done: 'সম্পন্ন',
      failed: 'ব্যর্থ',
      queuePos: 'কিউ অবস্থান',
      scanTitle: 'নিরাপত্তা স্ক্যান পরামর্শ',
      qrTitle: 'ফোনে স্ক্যান করুন',
      qrHint: 'ফোনের ক্যামেরা দিয়ে QR কোড স্ক্যান করে সরাসরি ডাউনলোড করুন।',
      bundleNotice:
        'এই সার্ভারে Android SDK/Gradle ইনস্টল করা নেই, তাই আমরা সম্পূর্ণ Capacitor Android প্রজেক্ট ও GitHub Actions ফাইল (.github/workflows/build-apk.yml) তৈরি করে দিয়েছি। এটি GitHub-এ পুশ করে বা লোকালি Gradle দিয়ে APK তৈরি করতে পারবেন।',
      localApkNotice:
        'আপনার সাইন করা আসল ইনস্টলযোগ্য Android APK ফাইলটি তৈরি হয়েছে। নিচের বাটন থেকে ডাউনলোড করুন অথবা ফোনে QR কোড স্ক্যান করুন।',
      githubNotice:
        'GitHub Actions ক্লাউড বিল্ড শুরু হয়েছে। পাশাপাশি Capacitor প্রজেক্ট ব্যাকআপটি নিচে ডাউনলোডের জন্য প্রস্তুত।',
      expiresIn: '২৪ ঘণ্টা পর অটো-ডিলিট হবে',
      openGithub: 'GitHub Actions দেখুন',
      logsTitle: 'বিল্ড লগ',
      closeHint: 'বিল্ড চলাকালীন আপনি অন্য কাজ চালিয়ে যেতে পারবেন।',
    },
    templates: {
      heading: 'রেডিমেড টেমপ্লেট',
      subheading: 'যেকোনো মোবাইল-ফ্রেন্ডলি HTML, CSS ও JavaScript টেমপ্লেট বেছে নিয়ে সহজে এডিট করুন।',
      useTemplate: 'বিল্ডারে খুলুন',
    },
    projects: {
      heading: 'সেভ করা প্রজেক্ট',
      subheading: 'আপনার ব্রাউজারে সেভ করা প্রজেক্টগুলো যেকোনো সময় খুলে আবার এডিট করতে পারবেন।',
      emptyTitle: 'এখনো কোনো প্রজেক্ট সেভ করা হয়নি',
      emptyDesc: 'বিল্ডারে কোড লিখে বা টেমপ্লেট খুলে "সেভ" বাটনে ক্লিক করুন।',
      lastEdited: 'আপডেট',
      searchPlaceholder: 'নাম বা প্যাকেজ আইডি দিয়ে খুঁজুন…',
    },
    builds: {
      heading: 'বিল্ড কিউ ও ইতিহাস',
      subheading: 'একটির পর একটি বিল্ড সম্পন্ন হয়। তৈরি হওয়া ফাইল ২৪ ঘণ্টা পর স্বয়ংক্রিয়ভাবে মুছে ফেলা হয়।',
      emptyTitle: 'এখনো কোনো বিল্ড নেই',
      emptyDesc: 'প্রথম অ্যান্ড্রয়েড বিল্ড শুরু করতে "APK তৈরি করুন" বাটনে ক্লিক করুন।',
      colApp: 'অ্যাপ',
      colMode: 'ইঞ্জিন',
      colStatus: 'অবস্থা',
      colSize: 'সাইজ',
      colExpires: 'মেয়াদ',
      colAction: 'অ্যাকশন',
    },
    guide: {
      heading: 'ইনস্টল ও ক্লাউড বিল্ড গাইড',
      subheading: 'অ্যান্ড্রয়েডে APK ইনস্টল, GitHub Actions এবং ফ্রি হোস্টিংয়ে ডিপ্লয়ের সম্পূর্ণ নিয়ম।',
      installTitle: 'অ্যান্ড্রয়েড ফোনে APK ইনস্টল করার নিয়ম',
      installSteps: [
        {
          title: 'APK ফাইলটি ডাউনলোড করুন',
          body: '"APK ডাউনলোড" বাটনে চাপ দিন অথবা ফোনের ক্যামেরা দিয়ে QR কোড স্ক্যান করে ফাইলটি নামিয়ে নিন।',
        },
        {
          title: 'ডাউনলোড করা ফাইলটি খুলুন',
          body: 'ফাইল ম্যানেজার বা ব্রাউজারের নোটিফিকেশন থেকে APK ফাইলে ট্যাপ করুন।',
        },
        {
          title: '"Install unknown apps" চালু করুন',
          body: 'Settings এ গিয়ে আপনার ব্রাউজার বা Files অ্যাপের জন্য "Allow from this source" চালু করে দিন। ইনস্টলের পর আবার বন্ধ করতে পারবেন।',
        },
        {
          title: 'ইনস্টল নিশ্চিত করুন',
          body: 'ফিরে এসে Install চাপুন। নিজের তৈরি ডিবাগ APK-তে Play Protect সতর্কতা দেখালে "More details" → "Install anyway" নির্বাচন করুন।',
        },
      ],
      cloudTitle: 'GitHub Actions দিয়ে ক্লাউডে APK তৈরি',
      cloudDesc:
        'পিসিতে Android Studio ছাড়াই APK বানাতে প্রতিটি বান্ডেলে .github/workflows/build-apk.yml ফাইল যুক্ত থাকে। প্রজেক্টটি GitHub-এ আপলোড করে Actions ট্যাব থেকে Run করলেই app-debug.apk তৈরি হবে।',
      deployTitle: 'ফ্রি হোস্টিংয়ে (Render / Railway) ডিপ্লয়',
      deployDesc:
        'এই Node.js + Vite সার্ভারটি সরাসরি Render বা Railway-তে ডিপ্লয় করা যাবে। বিল্ড কমান্ড "npm run build" এবং স্টার্ট কমান্ড "npm start" দিন। রিয়েল APK বিল্ডের জন্য Dockerfile-এ OpenJDK 17 ও Android SDK যুক্ত করুন অথবা GITHUB_TOKEN ও GITHUB_REPO সেট করুন।',
      troubleshootTitle: 'সাধারণ সমস্যা ও সমাধান',
      troubleshootItems: [
        {
          issue: '"App not installed as package appears to be invalid"',
          fix: 'প্যাকেজ আইডি ছোট হাতের অক্ষরে (যেমন com.name.app) লিখুন এবং হাইফেন বা স্পেস ব্যবহার করবেন না।',
        },
        {
          issue: 'ছোট সার্ভারে Gradle OutOfMemoryError দেখায়',
          fix: 'android/gradle.properties ফাইলে org.gradle.jvmargs=-Xmx1024m যোগ করুন অথবা GitHub Actions ব্যবহার করুন।',
        },
        {
          issue: 'আগের ভার্সনের কারণে আপডেট ইনস্টল হয় না',
          fix: 'ফোন থেকে আগের ডিবাগ অ্যাপটি আনইনস্টল করুন অথবা ভার্সন নম্বর (যেমন 1.0.1) বাড়িয়ে আবার বিল্ড করুন।',
        },
        {
          issue: 'ZIP আপলোডে "index.html not found" দেখায়',
          fix: 'ZIP ফাইলের মূল ফোল্ডারে index.html রাখুন যাতে সহজেই শনাক্ত করা যায়।',
        },
      ],
    },
  },
};
