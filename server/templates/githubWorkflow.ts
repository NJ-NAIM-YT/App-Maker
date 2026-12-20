export function generateGithubActionsWorkflow(options: {
  appName: string;
  packageId: string;
  version: string;
}): string {
  return `name: Build Android Debug APK

on:
  workflow_dispatch:
    inputs:
      app_name:
        description: "Android app display name"
        required: false
        default: "${options.appName.replace(/"/g, '')}"
      package_id:
        description: "Reverse-domain Android package ID"
        required: false
        default: "${options.packageId}"
      app_version:
        description: "App semantic version"
        required: false
        default: "${options.version}"

permissions:
  contents: read

jobs:
  build-apk:
    runs-on: ubuntu-latest
    timeout-minutes: 20

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Set up Android SDK
        uses: android-actions/setup-android@v3

      - name: Install Capacitor dependencies
        run: |
          npm install --no-audit --no-fund

      - name: Add or sync Android platform
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Build Debug APK with Gradle
        working-directory: android
        run: |
          chmod +x ./gradlew
          ./gradlew assembleDebug --no-daemon

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 1
`;
}

export function generateCapacitorConfig(options: {
  appName: string;
  packageId: string;
}): string {
  return JSON.stringify(
    {
      appId: options.packageId,
      appName: options.appName,
      webDir: 'www',
      bundledWebRuntime: false,
      server: {
        androidScheme: 'https',
      },
      android: {
        allowMixedContent: false,
        captureInput: true,
        webContentsDebuggingEnabled: false,
      },
    },
    null,
    2
  );
}

export function generateAndroidProjectPackageJson(options: {
  packageId: string;
  version: string;
}): string {
  const safeName = options.packageId.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  return JSON.stringify(
    {
      name: safeName || 'capacitor-web-app',
      version: options.version,
      private: true,
      scripts: {
        sync: 'npx cap sync android',
        build: 'npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug',
      },
      dependencies: {
        '@capacitor/android': '^6.2.0',
        '@capacitor/cli': '^6.2.0',
        '@capacitor/core': '^6.2.0',
      },
    },
    null,
    2
  );
}

export function generateBundleReadme(options: {
  appName: string;
  packageId: string;
  version: string;
}): string {
  return `# ${options.appName} (Capacitor Android Project)

- **Package ID:** \`${options.packageId}\`
- **Version:** \`${options.version}\`

## Build Debug APK Locally (Gradle + Android SDK)

1. Install **Node.js 20+**, **JDK 17**, and **Android Studio / Android SDK**.
2. Extract this ZIP and run:
   \`\`\`bash
   npm install
   npx cap add android
   npx cap sync android
   cd android && ./gradlew assembleDebug
   \`\`\`
3. Your installable APK will be generated at:
   \`android/app/build/outputs/apk/debug/app-debug.apk\`

## Build in the Cloud (GitHub Actions — No Local Android Studio Needed)

1. Push this extracted folder to a GitHub repository.
2. Open the **Actions** tab on GitHub.
3. Select **Build Android Debug APK** and click **Run workflow**.
4. Once finished (~3–5 minutes), download the \`app-debug-apk\` artifact.

## Optional App Icon

If you uploaded a PNG icon, it is saved at \`resources/icon.png\`.
To generate Android mipmap icons automatically:
\`\`\`bash
npm install -D @capacitor/assets
npx capacitor-assets generate --android
\`\`\`
`;
}

export function generateBuildGradleReference(options: {
  packageId: string;
  version: string;
}): string {
  return `// Reference android/app/build.gradle generated for ${options.packageId}
apply plugin: 'com.android.application'

android {
    namespace "${options.packageId}"
    compileSdk 34

    defaultConfig {
        applicationId "${options.packageId}"
        minSdk 22
        targetSdk 34
        versionCode 1
        versionName "${options.version}"
    }

    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
`;
}
