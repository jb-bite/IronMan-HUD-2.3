import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Keyboard,
  Loader2,
  Mic,
  MicOff,
  Scan,
  Send,
  Settings,
  SwitchCamera,
  WifiOff,
  X,
  ImageUp,
} from 'lucide-react';
import { VisorOverlay } from './components/VisorOverlay';
import { HudErrorBanner, JarvisDataPanel, ScanDataPanel } from './components/DataPanel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { useJarvisVoice } from './hooks/useJarvisVoice';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  CameraStatus,
  DEFAULT_HUD_SETTINGS,
  HudSettings,
  JarvisEntry,
  ScanResult,
  TelemetryData,
} from './types/hud';
import { captureCrosshairCrop, captureFullFrame } from './utils/captureFrame';
import {
  playHudBoot,
  playHudError,
  playHudTap,
  playMicOff,
  playMicOn,
  playScanComplete,
  playScanStart,
} from './utils/hudAudio';

const FALLBACK_BACKDROP = '/src/assets/images/visor_fallback_bg_1798400628625.jpg';
const SETTINGS_STORAGE_KEY = 'mark_lxxxv_settings_v1';

function loadSettings(): HudSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_HUD_SETTINGS;
    return { ...DEFAULT_HUD_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HUD_SETTINGS;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [settings, setSettings] = useState<HudSettings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('initializing');
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const [jarvisOpen, setJarvisOpen] = useState(false);
  const [jarvisThinking, setJarvisThinking] = useState(false);
  const [jarvisEntry, setJarvisEntry] = useState<JarvisEntry | null>(null);

  const [textCommandOpen, setTextCommandOpen] = useState(false);
  const [textCommand, setTextCommand] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    altitudeMeters: 14.2,
    powerPercent: 98.4,
    headingDeg: 284,
    pitchDeg: 0.4,
    tempCelsius: 36.2,
  });

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackImgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const bootedRef = useRef(false);

  const {
    voices,
    isListening,
    isSpeaking,
    interimTranscript,
    speechSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useJarvisVoice({
    voiceEnabled: settings.voiceEnabled,
    selectedVoiceURI: settings.selectedVoiceURI,
    voicePitch: settings.voicePitch,
    voiceRate: settings.voiceRate,
  });

  const updateSettings = useCallback((patch: Partial<HudSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Subtle boot audio cue on very first user gesture
  useEffect(() => {
    const handleFirstTap = () => {
      if (bootedRef.current) return;
      bootedRef.current = true;
      playHudBoot(settings.sfxEnabled);
    };
    window.addEventListener('pointerdown', handleFirstTap, { once: true });
    return () => window.removeEventListener('pointerdown', handleFirstTap);
  }, [settings.sfxEnabled]);

  // Manage live rear/front camera feed
  useEffect(() => {
    if (uploadedImageUrl) return;

    let cancelled = false;
    const stopCurrentStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) setCameraStatus('unavailable');
        return;
      }

      setCameraStatus('initializing');
      stopCurrentStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: settings.facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('live');
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraStatus('denied');
        } else {
          setCameraStatus('unavailable');
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCurrentStream();
    };
  }, [settings.facingMode, uploadedImageUrl, retryCounter]);

  // Subtle live simulated telemetry oscillation
  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      const t = (Date.now() - start) / 1000;
      setTelemetry({
        altitudeMeters: 14.2 + Math.sin(t * 0.45) * 0.8 + Math.cos(t * 0.19) * 0.3,
        powerPercent: 98.4 + Math.sin(t * 0.28) * 0.25,
        headingDeg: 284 + Math.sin(t * 0.22) * 3.2,
        pitchDeg: 0.4 + Math.sin(t * 0.55) * 1.1,
        tempCelsius: 36.2 + Math.sin(t * 0.17) * 0.2,
      });
    }, 850);
    return () => window.clearInterval(timer);
  }, []);

  // Gentle gyroscope parallax on phones (falls back quietly on desktop)
  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 60) / 35));
      setTilt({ x: nx, y: ny });
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const showError = useCallback(
    (msg: string) => {
      setErrorMessage(msg);
      playHudError(settings.sfxEnabled);
    },
    [settings.sfxEnabled]
  );

  const getActiveMediaSource = useCallback((): {
    element: HTMLVideoElement | HTMLImageElement | null;
    mirror: boolean;
  } => {
    if (!uploadedImageUrl && cameraStatus === 'live' && videoRef.current) {
      return {
        element: videoRef.current,
        mirror: settings.facingMode === 'user',
      };
    }
    return {
      element: fallbackImgRef.current,
      mirror: false,
    };
  }, [uploadedImageUrl, cameraStatus, settings.facingMode]);

  // 1. Crosshair Target Scanner
  const handleScanTarget = useCallback(async () => {
    if (isScanning) return;
    setErrorMessage(null);
    stopSpeaking();
    playScanStart(settings.sfxEnabled);
    setIsScanning(true);

    try {
      const { element, mirror } = getActiveMediaSource();
      const reticleRect = reticleRef.current?.getBoundingClientRect() || null;
      const viewportRect = viewportRef.current?.getBoundingClientRect() || null;
      const captured = captureCrosshairCrop(element, reticleRect, viewportRect, mirror, 640);

      if (!captured) {
        throw new Error('Optical feed is not ready yet. Please try again in a moment.');
      }

      const res = await fetch('/api/scan-target', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: captured.base64,
          mimeType: captured.mimeType,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as Partial<ScanResult> & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Optical scan failed (${res.status}).`);
      }

      const result: ScanResult = {
        objectName: data.objectName || 'Unidentified Target',
        materialType: data.materialType || 'Unknown Composition',
        fact: data.fact || '',
        tacticalSummary: data.tacticalSummary || '',
        scannedAt: data.scannedAt || new Date().toISOString(),
        thumbnailDataUrl: captured.dataUrl,
      };

      setJarvisOpen(false);
      setScanResult(result);
      playScanComplete(settings.sfxEnabled);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to scan target.');
    } finally {
      setIsScanning(false);
    }
  }, [isScanning, settings.sfxEnabled, getActiveMediaSource, stopSpeaking, showError]);

  // 2. Ask J.A.R.V.I.S. (Voice or text query + current camera frame)
  const submitJarvisQuestion = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim();
      if (!question) return;

      setErrorMessage(null);
      setScanResult(null);
      setJarvisOpen(true);
      setJarvisThinking(true);
      setJarvisEntry({
        question,
        reply: '',
        respondedAt: new Date().toISOString(),
      });

      try {
        const { element, mirror } = getActiveMediaSource();
        const frame = captureFullFrame(element, mirror, 960);

        const res = await fetch('/api/jarvis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question,
            imageBase64: frame?.base64,
            mimeType: frame?.mimeType,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          respondedAt?: string;
          error?: string;
        };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || `J.A.R.V.I.S. uplink error (${res.status}).`);
        }

        const entry: JarvisEntry = {
          question,
          reply: data.reply,
          respondedAt: data.respondedAt || new Date().toISOString(),
        };
        setJarvisEntry(entry);
        playScanComplete(settings.sfxEnabled);
        speak(data.reply);
      } catch (err) {
        setJarvisOpen(false);
        showError(err instanceof Error ? err.message : 'J.A.R.V.I.S. link interrupted.');
      } finally {
        setJarvisThinking(false);
      }
    },
    [getActiveMediaSource, settings.sfxEnabled, speak, showError]
  );

  const handleJarvisMicToggle = useCallback(() => {
    if (isListening) {
      playMicOff(settings.sfxEnabled);
      stopListening();
      return;
    }

    if (!speechSupported) {
      playHudTap(settings.sfxEnabled);
      setTextCommandOpen(true);
      return;
    }

    setErrorMessage(null);
    setScanResult(null);
    setTextCommandOpen(false);
    setJarvisOpen(true);
    playMicOn(settings.sfxEnabled);

    startListening({
      onFinal: (transcript) => {
        void submitJarvisQuestion(transcript);
      },
      onError: (msg) => {
        showError(msg);
        if (!jarvisEntry) setJarvisOpen(false);
      },
    });
  }, [
    isListening,
    speechSupported,
    settings.sfxEnabled,
    stopListening,
    startListening,
    submitJarvisQuestion,
    showError,
    jarvisEntry,
  ]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textCommand.trim() || jarvisThinking) return;
    playHudTap(settings.sfxEnabled);
    const q = textCommand;
    setTextCommand('');
    setTextCommandOpen(false);
    void submitJarvisQuestion(q);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImageUrl(reader.result);
        setScanResult(null);
        setErrorMessage(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const isFallbackVisible = Boolean(uploadedImageUrl) || cameraStatus !== 'live';

  return (
    <div
      ref={viewportRef}
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#03070D]"
    >
      {/* Hidden image uploader for camera-less fallback testing */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Live Camera Feed */}
      <video
        ref={videoRef}
        playsInline
        autoPlay
        muted
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          !isFallbackVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } ${settings.facingMode === 'user' ? '-scale-x-100' : ''}`}
      />

      {/* Graceful Workshop Fallback Backdrop or User-Loaded Photo */}
      <img
        ref={fallbackImgRef}
        src={uploadedImageUrl || FALLBACK_BACKDROP}
        alt={uploadedImageUrl ? 'Loaded inspection frame' : 'Mark LXXXV workshop standby view'}
        referrerPolicy="no-referrer"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          isFallbackVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Animated Glowing Visor HUD Overlay */}
      <VisorOverlay
        reticleRef={reticleRef}
        telemetry={telemetry}
        isScanning={isScanning}
        isListening={isListening}
        isSpeaking={isSpeaking}
        showGrid={settings.showGrid}
        reticleScale={settings.reticleScale}
        tilt={tilt}
      />

      {/* Compact Top Bar (Safe-area aware) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-safe pt-safe">
        <div className="pointer-events-auto flex items-center gap-2.5 px-2 py-1">
          <div className="flex flex-col leading-none">
            <span className="font-display text-sm sm:text-base font-bold tracking-[0.14em] text-[#E6F7FF] hud-text-glow-cyan whitespace-nowrap">
              MARK LXXXV
            </span>
            <span className="mt-1 font-mono text-[9px] tracking-[0.18em] text-[#00F0FF]/90 whitespace-nowrap">
              MARK LXXXV ONLINE
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {cameraStatus === 'live' && !uploadedImageUrl && (
            <button
              type="button"
              onClick={() => {
                playHudTap(settings.sfxEnabled);
                updateSettings({
                  facingMode:
                    settings.facingMode === 'environment' ? 'user' : 'environment',
                });
              }}
              aria-label="Switch camera lens"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00F0FF]/35 bg-[#04101D]/65 text-[#00F0FF] backdrop-blur-md transition active:scale-95 hover:bg-[#00F0FF]/18"
            >
              <SwitchCamera className="h-5 w-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playHudTap(settings.sfxEnabled);
              setSettingsOpen(true);
            }}
            aria-label="Open visor settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00F0FF]/35 bg-[#04101D]/65 text-[#E6F7FF] backdrop-blur-md transition active:scale-95 hover:bg-[#00F0FF]/18"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Camera Standby Recovery Bar (only when camera denied/unavailable & no uploaded image) */}
      {(cameraStatus === 'denied' || cameraStatus === 'unavailable') && !uploadedImageUrl && (
        <div className="fixed top-[92px] left-1/2 z-30 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-[#FFB800]/35 bg-[#0B1018]/82 px-3 py-1.5 backdrop-blur-md shadow-lg whitespace-nowrap">
          <span className="text-[11px] text-[#FFE199]">
            {cameraStatus === 'denied' ? 'Camera access denied' : 'No rear camera found'}
          </span>
          <button
            type="button"
            onClick={() => {
              playHudTap(settings.sfxEnabled);
              setRetryCounter((n) => n + 1);
            }}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#00F0FF]/40 bg-[#00F0FF]/12 px-2 text-[11px] font-medium text-[#BCEEFF] hover:bg-[#00F0FF]/22"
          >
            <Camera className="h-3 w-3" />
            Retry
          </button>
          <button
            type="button"
            onClick={() => {
              playHudTap(settings.sfxEnabled);
              fileInputRef.current?.click();
            }}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#FFB800]/40 bg-[#FFB800]/12 px-2 text-[11px] font-medium text-[#FFD369] hover:bg-[#FFB800]/22"
          >
            <ImageUp className="h-3 w-3" />
            Photo
          </button>
        </div>
      )}

      {/* Active Still Photo Pill when testing an uploaded image */}
      {uploadedImageUrl && (
        <div className="fixed top-[92px] left-1/2 z-30 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-[#00F0FF]/35 bg-[#05111D]/82 px-3 py-1.5 backdrop-blur-md whitespace-nowrap">
          <span className="text-[11px] text-[#BCEEFF]">Still image loaded</span>
          <button
            type="button"
            onClick={() => {
              playHudTap(settings.sfxEnabled);
              setUploadedImageUrl(null);
            }}
            className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-[#FFB800]/40 px-2 text-[11px] font-medium text-[#FFD369] hover:bg-[#FFB800]/15"
          >
            Use Camera
          </button>
        </div>
      )}

      {/* Offline Status Toast */}
      {!isOnline && (
        <div className="fixed top-[134px] left-1/2 z-30 -translate-x-1/2 flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#241604]/92 px-3 py-1.5 text-[11px] font-medium text-amber-100 backdrop-blur-md">
          <WifiOff className="h-3.5 w-3.5 text-[#FFB800]" />
          Offline — reconnect for AI scan &amp; voice
        </div>
      )}

      {/* Floating Data Readout & Voice Dialogue Region */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[102px] sm:bottom-[108px] z-30 px-safe">
        <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col gap-2.5">
          {errorMessage && (
            <HudErrorBanner
              message={errorMessage}
              onDismiss={() => setErrorMessage(null)}
            />
          )}

          {scanResult && (
            <ScanDataPanel
              result={scanResult}
              onClose={() => {
                playHudTap(settings.sfxEnabled);
                setScanResult(null);
              }}
              onSpeak={(text) => {
                playHudTap(settings.sfxEnabled);
                speak(text, true);
              }}
              onAskJarvis={(question) => {
                playHudTap(settings.sfxEnabled);
                void submitJarvisQuestion(question);
              }}
            />
          )}

          {jarvisOpen && (
            <JarvisDataPanel
              entry={jarvisEntry}
              isListening={isListening}
              isThinking={jarvisThinking}
              isSpeaking={isSpeaking}
              interimTranscript={interimTranscript}
              onStopSpeaking={() => {
                playHudTap(settings.sfxEnabled);
                stopSpeaking();
              }}
              onReplay={() => {
                if (jarvisEntry?.reply) {
                  playHudTap(settings.sfxEnabled);
                  speak(jarvisEntry.reply, true);
                }
              }}
              onClose={() => {
                playHudTap(settings.sfxEnabled);
                stopListening();
                stopSpeaking();
                setJarvisOpen(false);
              }}
            />
          )}

          {textCommandOpen && (
            <form
              onSubmit={handleTextSubmit}
              className="hud-panel-gold animate-hud-enter flex items-center gap-2 rounded-xl border border-[#FFB800]/50 p-2"
            >
              <input
                type="text"
                autoFocus
                value={textCommand}
                onChange={(e) => setTextCommand(e.target.value)}
                placeholder="Ask J.A.R.V.I.S. about what's in view…"
                className="h-10 flex-1 min-w-0 bg-transparent px-2 text-sm text-[#FFF6DE] placeholder:text-[#D5BC84]/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!textCommand.trim() || jarvisThinking}
                aria-label="Send question"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFB800]/22 text-[#FFD369] border border-[#FFB800]/45 transition hover:bg-[#FFB800]/32 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playHudTap(settings.sfxEnabled);
                  setTextCommandOpen(false);
                }}
                aria-label="Close text input"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#E6CFA0] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Ergonomic Thumb Action Bar */}
      <footer className="fixed inset-x-0 bottom-0 z-30 px-safe pb-safe">
        <div className="mx-auto flex w-full max-w-md items-center gap-2.5">
          {/* Primary Action 1: Crosshair Scanner */}
          <button
            type="button"
            disabled={isScanning}
            onClick={() => void handleScanTarget()}
            className="flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#00F0FF]/65 bg-[#041827]/82 px-3 font-display text-sm font-bold tracking-[0.08em] text-[#E6FFFF] backdrop-blur-md shadow-[0_0_24px_rgba(0,240,255,0.22)] transition active:scale-[0.97] hover:bg-[#00F0FF]/20 disabled:opacity-65 whitespace-nowrap"
          >
            {isScanning ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#00F0FF]" />
            ) : (
              <Scan className="h-5 w-5 text-[#00F0FF]" />
            )}
            <span>{isScanning ? 'SCANNING' : 'SCAN TARGET'}</span>
          </button>

          {/* Primary Action 2: J.A.R.V.I.S. Voice Mic */}
          <button
            type="button"
            disabled={jarvisThinking}
            onClick={handleJarvisMicToggle}
            className={`flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl border px-3 font-display text-sm font-bold tracking-[0.08em] backdrop-blur-md transition active:scale-[0.97] disabled:opacity-65 whitespace-nowrap ${
              isListening
                ? 'border-[#FFB800] bg-[#FFB800]/28 text-[#FFF8E6] shadow-[0_0_28px_rgba(255,184,0,0.4)]'
                : 'border-[#FFB800]/65 bg-[#1B1304]/82 text-[#FFE5A3] shadow-[0_0_22px_rgba(255,184,0,0.2)] hover:bg-[#FFB800]/20'
            }`}
          >
            {jarvisThinking ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#FFB800]" />
            ) : isListening ? (
              <MicOff className="h-5 w-5 text-[#FFB800]" />
            ) : (
              <Mic className="h-5 w-5 text-[#FFB800]" />
            )}
            <span>{isListening ? 'STOP MIC' : 'ASK J.A.R.V.I.S.'}</span>
          </button>

          {/* Compact Keyboard Fallback Trigger */}
          <button
            type="button"
            onClick={() => {
              playHudTap(settings.sfxEnabled);
              setTextCommandOpen((v) => !v);
            }}
            aria-label="Type question to J.A.R.V.I.S."
            className="flex h-[56px] w-[48px] shrink-0 items-center justify-center rounded-2xl border border-[#FFB800]/35 bg-[#141008]/80 text-[#FFD369] backdrop-blur-md transition active:scale-95 hover:bg-[#FFB800]/16"
          >
            <Keyboard className="h-5 w-5" />
          </button>
        </div>
      </footer>

      {/* Visor Settings Sheet */}
      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        voices={voices}
        cameraStatus={cameraStatus}
        usingUploadedImage={Boolean(uploadedImageUrl)}
        onClose={() => setSettingsOpen(false)}
        onUpdate={updateSettings}
        onTestVoice={() =>
          speak(
            'All systems are online and calibrated, Sir. Ready for visual reconnaissance whenever you are.',
            true
          )
        }
        onUploadImageClick={() => fileInputRef.current?.click()}
        onResetToCamera={() => setUploadedImageUrl(null)}
        onTapSfx={() => playHudTap(settings.sfxEnabled)}
      />
    </div>
  );
}
