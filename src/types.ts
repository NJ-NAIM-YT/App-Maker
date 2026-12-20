export type Language = 'en' | 'bn';

export type ThemeMode = 'light' | 'dark';

export type AppView = 'builder' | 'templates' | 'projects' | 'builds' | 'guide';

export type CodeTab = 'html' | 'css' | 'js';

export type MobilePane = 'config' | 'code' | 'preview';

export interface ProjectItem {
  id: string;
  appName: string;
  packageId: string;
  version: string;
  html: string;
  css: string;
  js: string;
  iconDataUrl?: string;
  templateId?: string;
  updatedAt: string;
}

export interface TemplateItem {
  id: string;
  name: { en: string; bn: string };
  category: { en: string; bn: string };
  description: { en: string; bn: string };
  packageId: string;
  accentColor: string;
  html: string;
  css: string;
  js: string;
}

export type BuildStatus = 'queued' | 'building' | 'done' | 'failed';
export type BuildMode = 'local-gradle' | 'github-actions' | 'capacitor-bundle';
export type SecuritySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface SecurityFinding {
  severity: SecuritySeverity;
  file: string;
  rule: string;
  message: string;
  line?: number;
}

export interface BuildCapabilities {
  javaAvailable: boolean;
  androidSdkAvailable: boolean;
  gradleAvailable: boolean;
  githubActionsConfigured: boolean;
  activeMode: BuildMode;
  apkTtlHours: number;
  maxZipMb: number;
  maxIconMb: number;
  maxCodeKb: number;
}

export interface BuildJob {
  id: string;
  appName: string;
  packageId: string;
  version: string;
  status: BuildStatus;
  mode: BuildMode;
  progress: number;
  step: string;
  queuePosition: number;
  logs: string[];
  securityFindings: SecurityFinding[];
  error?: string;
  artifactFileName?: string;
  artifactExt?: 'apk' | 'zip';
  artifactSizeBytes?: number;
  downloadUrl?: string;
  qrUrl?: string;
  qrDataUrl?: string;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  expiresAt: string;
  githubRunUrl?: string;
}
