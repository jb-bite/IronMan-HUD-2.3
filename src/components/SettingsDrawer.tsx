import React from 'react';
import {
  X,
  Volume2,
  VolumeX,
  SwitchCamera,
  ImageUp,
  Grid,
  Play,
  Smartphone,
} from 'lucide-react';
import { HudSettings } from '../types/hud';
import { getVoiceId } from '../hooks/useJarvisVoice';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsDrawerProps {
  open: boolean;
  settings: HudSettings;
  voices: SpeechSynthesisVoice[];
  cameraStatus: string;
  usingUploadedImage: boolean;
  onClose: () => void;
  onUpdate: (patch: Partial<HudSettings>) => void;
  onTestVoice: () => void;
  onUploadImageClick: () => void;
  onResetToCamera: () => void;
  onTapSfx: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  settings,
  voices,
  cameraStatus,
  usingUploadedImage,
  onClose,
  onUpdate,
  onTestVoice,
  onUploadImageClick,
  onResetToCamera,
  onTapSfx,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onTapSfx();
          onClose();
        }
      }}
    >
      <div className="hud-panel animate-hud-enter w-full sm:max-w-md max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#00F0FF]/35 pb-safe">
        {/* Grab Handle on mobile */}
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-[#00F0FF]/30 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#00F0FF]/15 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-[#E6F7FF]">
              Visor Settings
            </h2>
            <p className="text-xs text-[#8BB9CE]">
              Optics, J.A.R.V.I.S. voice synthesis, and app install
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onTapSfx();
              onClose();
            }}
            aria-label="Close settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00F0FF]/25 text-[#9EEFFF] transition hover:bg-[#00F0FF]/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Audio & Voice Section */}
          <section className="space-y-3">
            <h3 className="font-mono text-[11px] tracking-[0.14em] text-[#FFB800]">
              Audio &amp; Voice
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onUpdate({ sfxEnabled: !settings.sfxEnabled });
                  if (!settings.sfxEnabled) onTapSfx();
                }}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition ${
                  settings.sfxEnabled
                    ? 'border-[#00F0FF]/55 bg-[#00F0FF]/16 text-[#E6F7FF]'
                    : 'border-[#00F0FF]/18 bg-white/[0.02] text-[#7D9EB0]'
                }`}
              >
                {settings.sfxEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#00F0FF]" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                HUD SFX {settings.sfxEnabled ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => {
                  onTapSfx();
                  onUpdate({ voiceEnabled: !settings.voiceEnabled });
                }}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition ${
                  settings.voiceEnabled
                    ? 'border-[#FFB800]/55 bg-[#FFB800]/16 text-[#FFF4D4]'
                    : 'border-[#FFB800]/20 bg-white/[0.02] text-[#9A8A68]'
                }`}
              >
                {settings.voiceEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#FFB800]" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                Voice {settings.voiceEnabled ? 'On' : 'Off'}
              </button>
            </div>

            {voices.length > 0 && (
              <div className="space-y-1.5">
                <label
                  htmlFor="jarvis-voice-select"
                  className="block text-xs text-[#9AC2D5]"
                >
                  J.A.R.V.I.S. Voice Profile
                </label>
                <div className="flex gap-2">
                  <select
                    id="jarvis-voice-select"
                    value={settings.selectedVoiceURI}
                    onChange={(e) => {
                      onTapSfx();
                      onUpdate({ selectedVoiceURI: e.target.value });
                    }}
                    className="h-11 flex-1 min-w-0 rounded-xl border border-[#00F0FF]/25 bg-[#04101D] px-3 text-xs text-[#E6F7FF] focus:border-[#00F0FF] focus:outline-none"
                  >
                    <option value="">Auto (Best British Male)</option>
                    {voices.map((v, idx) => {
                      const voiceId = getVoiceId(v);
                      return (
                        <option key={`${voiceId}::${idx}`} value={voiceId}>
                          {v.name} ({v.lang})
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      onTapSfx();
                      onTestVoice();
                    }}
                    aria-label="Test J.A.R.V.I.S. voice"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FFB800]/45 bg-[#FFB800]/12 text-[#FFB800] transition hover:bg-[#FFB800]/22"
                  >
                    <Play className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between text-xs text-[#9AC2D5]">
                  <span>Pitch</span>
                  <span className="font-mono tabular-nums text-[#E6F7FF]">
                    {settings.voicePitch.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.15}
                  step={0.02}
                  value={settings.voicePitch}
                  onChange={(e) => onUpdate({ voicePitch: parseFloat(e.target.value) })}
                  className="mt-2 w-full accent-[#FFB800]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-[#9AC2D5]">
                  <span>Rate</span>
                  <span className="font-mono tabular-nums text-[#E6F7FF]">
                    {settings.voiceRate.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.78}
                  max={1.2}
                  step={0.02}
                  value={settings.voiceRate}
                  onChange={(e) => onUpdate({ voiceRate: parseFloat(e.target.value) })}
                  className="mt-2 w-full accent-[#00F0FF]"
                />
              </div>
            </div>
          </section>

          {/* Optics & HUD Section */}
          <section className="space-y-3 border-t border-[#00F0FF]/15 pt-4">
            <h3 className="font-mono text-[11px] tracking-[0.14em] text-[#00F0FF]">
              Optics &amp; Display
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onTapSfx();
                  onUpdate({
                    facingMode:
                      settings.facingMode === 'environment' ? 'user' : 'environment',
                  });
                }}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#00F0FF]/30 bg-[#00F0FF]/8 px-3 text-xs font-medium text-[#E6F7FF] transition hover:bg-[#00F0FF]/16"
              >
                <SwitchCamera className="h-4 w-4 text-[#00F0FF]" />
                {settings.facingMode === 'environment' ? 'Rear Lens' : 'Front Lens'}
              </button>

              <button
                type="button"
                onClick={() => {
                  onTapSfx();
                  onUpdate({ showGrid: !settings.showGrid });
                }}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition ${
                  settings.showGrid
                    ? 'border-[#00F0FF]/55 bg-[#00F0FF]/16 text-[#E6F7FF]'
                    : 'border-[#00F0FF]/18 bg-white/[0.02] text-[#7D9EB0]'
                }`}
              >
                <Grid className="h-4 w-4 text-[#00F0FF]" />
                Grid {settings.showGrid ? 'On' : 'Off'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#9AC2D5]">
                <span>Reticle Size</span>
                <span className="font-mono tabular-nums text-[#E6F7FF]">
                  {Math.round(settings.reticleScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.78}
                max={1.18}
                step={0.02}
                value={settings.reticleScale}
                onChange={(e) => onUpdate({ reticleScale: parseFloat(e.target.value) })}
                className="mt-2 w-full accent-[#00F0FF]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onTapSfx();
                  onUploadImageClick();
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#00F0FF]/25 bg-white/[0.03] px-3 text-xs font-medium text-[#BCEEFF] transition hover:bg-[#00F0FF]/12"
              >
                <ImageUp className="h-4 w-4 text-[#00F0FF]" />
                Load Still Image
              </button>
              {usingUploadedImage && (
                <button
                  type="button"
                  onClick={() => {
                    onTapSfx();
                    onResetToCamera();
                  }}
                  className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#FFB800]/40 px-3 text-xs font-medium text-[#FFD369] transition hover:bg-[#FFB800]/15"
                >
                  Use Camera
                </button>
              )}
            </div>
            {cameraStatus !== 'live' && !usingUploadedImage && (
              <p className="text-[11px] text-[#8BB9CE]">
                Camera feed is currently in workshop standby mode. You can still scan or question any still image.
              </p>
            )}
          </section>

          {/* Install PWA Section */}
          <section className="space-y-2.5 border-t border-[#00F0FF]/15 pt-4">
            <div className="flex items-center gap-2 text-xs text-[#9AC2D5]">
              <Smartphone className="h-4 w-4 text-[#00F0FF]" />
              <span>Home Screen App (PWA)</span>
            </div>
            <PWAInstallButton onTap={onTapSfx} />
          </section>
        </div>
      </div>
    </div>
  );
};
