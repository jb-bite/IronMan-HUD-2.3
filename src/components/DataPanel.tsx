import React from 'react';
import { Volume2, VolumeX, X, MessageSquare, AlertTriangle } from 'lucide-react';
import { JarvisEntry, ScanResult } from '../types/hud';
import { AudioWave } from './AudioWave';

interface ScanPanelProps {
  result: ScanResult;
  onClose: () => void;
  onSpeak: (text: string) => void;
  onAskJarvis: (contextQuestion: string) => void;
}

export const ScanDataPanel: React.FC<ScanPanelProps> = ({
  result,
  onClose,
  onSpeak,
  onAskJarvis,
}) => {
  return (
    <div className="hud-panel animate-hud-enter relative rounded-xl border border-[#00F0FF]/40 p-3.5 sm:p-4 text-[#E6F7FF]">
      <div className="flex items-start gap-3">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#00F0FF]/45 bg-black/60">
          <img
            src={result.thumbnailDataUrl}
            alt={`Scanned crop of ${result.objectName}`}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#00F0FF]/25" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[10px] tracking-[0.14em] text-[#FFB800]">
                {result.materialType}
              </div>
              <h2 className="font-display text-lg font-bold leading-tight text-[#E6F7FF] hud-text-glow-cyan truncate">
                {result.objectName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close scan readout"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#00F0FF]/25 text-[#9EEFFF] transition hover:bg-[#00F0FF]/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#D8F2FF]/95">
            {result.tacticalSummary}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#00F0FF]/15 pt-2.5">
        <button
          type="button"
          onClick={() => onSpeak(`${result.objectName}. ${result.tacticalSummary}`)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#00F0FF]/30 px-3 text-xs font-medium text-[#9EEFFF] transition hover:bg-[#00F0FF]/15 whitespace-nowrap"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Read Out
        </button>
        <button
          type="button"
          onClick={() => onAskJarvis(`Tell me more about this ${result.objectName}.`)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#FFB800]/45 bg-[#FFB800]/12 px-3 text-xs font-medium text-[#FFD369] transition hover:bg-[#FFB800]/22 whitespace-nowrap"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Ask J.A.R.V.I.S.
        </button>
      </div>
    </div>
  );
};

interface JarvisPanelProps {
  entry: JarvisEntry | null;
  isListening: boolean;
  isThinking: boolean;
  isSpeaking: boolean;
  interimTranscript: string;
  onStopSpeaking: () => void;
  onReplay: () => void;
  onClose: () => void;
}

export const JarvisDataPanel: React.FC<JarvisPanelProps> = ({
  entry,
  isListening,
  isThinking,
  isSpeaking,
  interimTranscript,
  onStopSpeaking,
  onReplay,
  onClose,
}) => {
  return (
    <div className="hud-panel-gold animate-hud-enter relative rounded-xl border border-[#FFB800]/45 p-3.5 sm:p-4 text-[#FFF6DE]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <AudioWave active={isListening || isSpeaking || isThinking} color="gold" />
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold tracking-wider text-[#FFB800] hud-text-glow-gold">
              J.A.R.V.I.S.
            </div>
            <div className="font-mono text-[10px] tracking-[0.12em] text-[#FFE199]/75">
              {isListening
                ? 'Listening to voice link'
                : isThinking
                ? 'Analyzing visual frame'
                : isSpeaking
                ? 'Transmitting audio reply'
                : 'Response ready'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {entry && !isListening && !isThinking && (
            <button
              type="button"
              onClick={isSpeaking ? onStopSpeaking : onReplay}
              aria-label={isSpeaking ? 'Stop speaking' : 'Replay reply'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#FFB800]/30 text-[#FFD369] transition hover:bg-[#FFB800]/15"
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close J.A.R.V.I.S. panel"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#FFB800]/25 text-[#FFE199] transition hover:bg-[#FFB800]/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isListening && (
        <p className="mt-2.5 font-sans text-[13px] italic text-[#FFE7AD]/90">
          {interimTranscript ? `“${interimTranscript}”` : 'Speak your question, Sir…'}
        </p>
      )}

      {!isListening && isThinking && entry?.question && (
        <p className="mt-2 text-xs text-[#FFE199]/70 truncate">
          You asked: “{entry.question}”
        </p>
      )}

      {!isListening && !isThinking && entry && (
        <div className="mt-2 space-y-1.5">
          <p className="text-xs text-[#FFE199]/70">“{entry.question}”</p>
          <p className="text-[13.5px] leading-relaxed text-[#FFF9EB]">{entry.reply}</p>
        </div>
      )}
    </div>
  );
};

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export const HudErrorBanner: React.FC<ErrorBannerProps> = ({ message, onDismiss }) => (
  <div className="animate-hud-enter flex items-center gap-2.5 rounded-xl border border-amber-400/55 bg-[#1B1105]/92 px-3.5 py-2.5 text-xs text-amber-100 backdrop-blur-md shadow-xl">
    <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFB800]" />
    <span className="flex-1 leading-snug">{message}</span>
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Dismiss alert"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-amber-200 hover:bg-amber-400/15"
    >
      <X className="h-3.5 w-3.5" />
    </button>
  </div>
);
