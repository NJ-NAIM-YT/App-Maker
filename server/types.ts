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

export interface BuildRequestPayload {
  appName: string;
  packageId: string;
  version: string;
  html: string;
  css: string;
  js: string;
  extraFiles?: Record<string, Buffer>;
  iconBuffer?: Buffer | null;
  preferredMode?: 'auto' | 'github-actions' | 'capacitor-bundle';
}

export interface BuildJobRecord {
  id: string;
  appName: string;
  packageId: string;
  version: string;
  status: BuildStatus;
  mode: BuildMode;
  progress: number;
  step: string;
  logs: string[];
  securityFindings: SecurityFinding[];
  error?: string;
  artifactPath?: string;
  artifactFileName?: string;
  artifactMime?: string;
  artifactExt?: 'apk' | 'zip';
  artifactSizeBytes?: number;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  expiresAt: string;
  githubRunUrl?: string;
}

export interface PublicBuildJob {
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
