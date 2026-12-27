export type CameraStatus = 'initializing' | 'live' | 'denied' | 'unavailable';

export type FacingMode = 'environment' | 'user';

export interface ScanResult {
  objectName: string;
  materialType: string;
  fact: string;
  tacticalSummary: string;
  scannedAt: string;
  thumbnailDataUrl: string;
}

export interface JarvisEntry {
  question: string;
  reply: string;
  respondedAt: string;
}

export interface HudSettings {
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  selectedVoiceURI: string;
  voicePitch: number;
  voiceRate: number;
  showGrid: boolean;
  reticleScale: number;
  facingMode: FacingMode;
}

export const DEFAULT_HUD_SETTINGS: HudSettings = {
  sfxEnabled: true,
  voiceEnabled: true,
  selectedVoiceURI: '',
  voicePitch: 0.86,
  voiceRate: 0.96,
  showGrid: true,
  reticleScale: 1,
  facingMode: 'environment',
};

export interface TelemetryData {
  altitudeMeters: number;
  powerPercent: number;
  headingDeg: number;
  pitchDeg: number;
  tempCelsius: number;
}
