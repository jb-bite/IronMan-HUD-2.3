import React from 'react';
import { TelemetryData } from '../types/hud';

interface VisorOverlayProps {
  reticleRef: React.RefObject<HTMLDivElement | null>;
  telemetry: TelemetryData;
  isScanning: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  showGrid: boolean;
  reticleScale: number;
  tilt: { x: number; y: number };
}

function formatHeading(deg: number): string {
  const normalized = ((Math.round(deg) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const label = dirs[Math.round(normalized / 45) % 8];
  return `${normalized.toString().padStart(3, '0')}° ${label}`;
}

export const VisorOverlay: React.FC<VisorOverlayProps> = ({
  reticleRef,
  telemetry,
  isScanning,
  isListening,
  isSpeaking,
  showGrid,
  reticleScale,
  tilt,
}) => {
  const ringFast = isScanning || isListening;
  const ringAccentColor = isListening || isSpeaking ? '#FFB800' : '#00F0FF';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Subtle visor optical vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(2, 8, 16, 0.42) 78%, rgba(2, 6, 12, 0.82) 100%)',
        }}
      />

      {/* Optional subtle tactical optical grid */}
      {showGrid && <div className="hud-grid-bg absolute inset-0 opacity-65" />}

      {/* Corner Armor Brackets (SVG for razor-sharp neon glow on all DPRs) */}
      <div className="absolute inset-0 px-safe pt-safe pb-safe">
        <div className="relative h-full w-full">
          {/* Top-Left Cyan & Gold Bracket */}
          <svg
            className="absolute top-0 left-0 h-16 w-16 sm:h-20 sm:w-20 hud-glow-cyan"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M4 52V18L18 4H54" stroke="#00F0FF" strokeWidth="2.2" />
            <path d="M10 38V21L21 10H38" stroke="#FFB800" strokeWidth="1.4" strokeOpacity="0.9" />
            <circle cx="18" cy="18" r="2" fill="#00F0FF" />
            <path d="M46 4H66" stroke="#00F0FF" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.7" />
          </svg>

          {/* Top-Right Cyan & Gold Bracket */}
          <svg
            className="absolute top-0 right-0 h-16 w-16 sm:h-20 sm:w-20 hud-glow-cyan"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M76 52V18L62 4H26" stroke="#00F0FF" strokeWidth="2.2" />
            <path d="M70 38V21L59 10H42" stroke="#FFB800" strokeWidth="1.4" strokeOpacity="0.9" />
            <circle cx="62" cy="18" r="2" fill="#00F0FF" />
            <path d="M14 4H34" stroke="#00F0FF" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.7" />
          </svg>

          {/* Bottom-Left Bracket */}
          <svg
            className="absolute bottom-0 left-0 h-14 w-14 sm:h-20 sm:w-20 hud-glow-gold"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M4 28V62L18 76H52" stroke="#FFB800" strokeWidth="2" strokeOpacity="0.9" />
            <path d="M11 40V59L21 69H40" stroke="#00F0FF" strokeWidth="1.2" strokeOpacity="0.75" />
          </svg>

          {/* Bottom-Right Bracket */}
          <svg
            className="absolute bottom-0 right-0 h-14 w-14 sm:h-20 sm:w-20 hud-glow-gold"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M76 28V62L62 76H28" stroke="#FFB800" strokeWidth="2" strokeOpacity="0.9" />
            <path d="M69 40V59L59 69H40" stroke="#00F0FF" strokeWidth="1.2" strokeOpacity="0.75" />
          </svg>

          {/* Left Edge Horizon Pitch Scale (visible nicely on wider screens / side rail on mobile) */}
          <div
            className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 flex flex-col items-start gap-2.5 transition-transform duration-150 ease-out"
            style={{ transform: `translate(${tilt.x * 4}px, calc(-50% + ${tilt.y * 6}px))` }}
          >
            <div className="hidden sm:flex flex-col font-mono tabular-nums text-[10px] tracking-wider text-[#00F0FF]/80">
              <span>ALT</span>
              <span className="text-sm font-semibold text-[#E6F7FF] hud-text-glow-cyan">
                {telemetry.altitudeMeters.toFixed(1)}m
              </span>
            </div>
            <div className="flex flex-col gap-1.5 py-2">
              {[-2, -1, 0, 1, 2].map((tick) => (
                <div key={tick} className="flex items-center gap-1.5">
                  <span
                    className={`block h-[1.5px] ${
                      tick === 0
                        ? 'w-5 bg-[#FFB800] shadow-[0_0_6px_rgba(255,184,0,0.8)]'
                        : 'w-2.5 bg-[#00F0FF]/55'
                    }`}
                  />
                  {tick === 0 && (
                    <span className="hidden sm:inline font-mono tabular-nums text-[9px] text-[#FFB800]">
                      {telemetry.pitchDeg >= 0 ? '+' : ''}
                      {telemetry.pitchDeg.toFixed(1)}°
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right Edge Power Core Meter */}
          <div
            className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 flex flex-col items-end gap-2 transition-transform duration-150 ease-out"
            style={{ transform: `translate(${tilt.x * -4}px, calc(-50% + ${tilt.y * 6}px))` }}
          >
            <div className="hidden sm:flex flex-col items-end font-mono tabular-nums text-[10px] tracking-wider text-[#FFB800]/90">
              <span>ARC PWR</span>
              <span className="text-sm font-semibold text-[#FFB800] hud-text-glow-gold">
                {telemetry.powerPercent.toFixed(1)}%
              </span>
            </div>
            <div className="flex flex-col gap-1 items-end">
              {Array.from({ length: 8 }).map((_, i) => {
                const filled = i >= 1;
                return (
                  <span
                    key={i}
                    className={`block h-[3px] rounded-[1px] transition-opacity ${
                      i === 0
                        ? 'w-2 bg-[#00F0FF]/25'
                        : filled
                        ? 'w-3.5 sm:w-4 bg-[#00F0FF]/80 shadow-[0_0_6px_rgba(0,240,255,0.65)]'
                        : 'w-3 bg-[#00F0FF]/25'
                    }`}
                  />
                );
              })}
            </div>
            <span className="hidden sm:block font-mono tabular-nums text-[10px] text-[#00F0FF]/70">
              {telemetry.tempCelsius.toFixed(1)}°C
            </span>
          </div>

          {/* Compact Mobile Telemetry Strip right under Top Bar */}
          <div className="absolute top-[60px] left-1/2 -translate-x-1/2 flex items-center gap-3 font-mono tabular-nums text-[10px] sm:text-[11px] tracking-[0.12em] whitespace-nowrap">
            <span className="text-[#00F0FF]/90">
              ALT <strong className="text-[#E6F7FF] font-semibold">{telemetry.altitudeMeters.toFixed(0)}m</strong>
            </span>
            <span className="text-[#00F0FF]/35" aria-hidden="true">/</span>
            <span className="text-[#FFB800]/95">
              PWR <strong className="text-[#FFB800] font-semibold">{telemetry.powerPercent.toFixed(1)}%</strong>
            </span>
            <span className="text-[#00F0FF]/35" aria-hidden="true">/</span>
            <span className="text-[#00F0FF]/90">{formatHeading(telemetry.headingDeg)}</span>
          </div>
        </div>
      </div>

      {/* Center Rotating Targeting Reticle (exact crop zone measured via reticleRef) */}
      <div
        className="absolute inset-0 flex items-center justify-center pb-14 sm:pb-12 transition-transform duration-150 ease-out"
        style={{ transform: `translate(${tilt.x * 10}px, ${tilt.y * 8}px)` }}
      >
        <div
          className="relative flex items-center justify-center transition-transform duration-200 ease-out"
          style={{
            width: `clamp(210px, 60vw, 290px)`,
            height: `clamp(210px, 60vw, 290px)`,
            transform: `scale(${reticleScale})`,
          }}
        >
          {/* Exact capture bounding box matching inner crosshair aperture */}
          <div
            ref={reticleRef}
            className="absolute inset-[16%] rounded-sm overflow-hidden"
            aria-hidden="true"
          >
            {/* Active laser scan sweep during optical target analysis */}
            {isScanning && (
              <div className="absolute inset-0 bg-[#00F0FF]/10">
                <div
                  className="animate-hud-scan absolute inset-x-0 top-0 h-full"
                  style={{
                    background:
                      'linear-gradient(180deg, transparent 0%, rgba(0,240,255,0.08) 42%, rgba(0,240,255,0.65) 50%, rgba(0,240,255,0.08) 58%, transparent 100%)',
                  }}
                />
              </div>
            )}
          </div>

          {/* Rotating Outer Precision Ring (SVG) */}
          <svg
            className={`absolute inset-0 h-full w-full ${
              ringFast ? 'animate-hud-cw-fast' : 'animate-hud-cw'
            } ${isListening || isSpeaking ? 'hud-glow-gold' : 'hud-glow-cyan'}`}
            viewBox="0 0 260 260"
            fill="none"
          >
            <circle
              cx="130"
              cy="130"
              r="118"
              stroke={ringAccentColor}
              strokeWidth="1.5"
              strokeDasharray="48 16 12 16 74 22"
              strokeOpacity="0.82"
            />
            <circle
              cx="130"
              cy="130"
              r="109"
              stroke="#FFB800"
              strokeWidth="1.2"
              strokeDasharray="3 11"
              strokeOpacity="0.65"
            />
            {/* Three structural arc tabs */}
            <path
              d="M130 8 L130 18 M236 190 L227 185 M24 190 L33 185"
              stroke="#FFB800"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Counter-Rotating Inner Segmented Ring */}
          <svg
            className={`absolute inset-[11%] h-[78%] w-[78%] ${
              ringFast ? 'animate-hud-ccw-fast' : 'animate-hud-ccw'
            }`}
            viewBox="0 0 200 200"
            fill="none"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              stroke="#FFB800"
              strokeWidth="2"
              strokeDasharray="34 26 8 26 42 26"
              strokeOpacity="0.85"
            />
            <circle
              cx="100"
              cy="100"
              r="79"
              stroke="#00F0FF"
              strokeWidth="1.3"
              strokeDasharray="18 10"
              strokeOpacity="0.65"
            />
          </svg>

          {/* Static Precision Crosshair & Aperture Brackets */}
          <svg
            className="absolute inset-[16%] h-[68%] w-[68%] hud-glow-cyan"
            viewBox="0 0 180 180"
            fill="none"
          >
            {/* Four tight crop-zone lock corners */}
            <path d="M4 32V4H32" stroke="#00F0FF" strokeWidth="2.2" />
            <path d="M148 4H176V32" stroke="#00F0FF" strokeWidth="2.2" />
            <path d="M176 148V176H148" stroke="#00F0FF" strokeWidth="2.2" />
            <path d="M32 176H4V148" stroke="#00F0FF" strokeWidth="2.2" />

            {/* Crosshair cardinal lines */}
            <line x1="90" y1="22" x2="90" y2="66" stroke="#00F0FF" strokeWidth="1.2" strokeOpacity="0.7" />
            <line x1="90" y1="114" x2="90" y2="158" stroke="#00F0FF" strokeWidth="1.2" strokeOpacity="0.7" />
            <line x1="22" y1="90" x2="66" y2="90" stroke="#00F0FF" strokeWidth="1.2" strokeOpacity="0.7" />
            <line x1="114" y1="90" x2="158" y2="90" stroke="#00F0FF" strokeWidth="1.2" strokeOpacity="0.7" />

            {/* Inner diamond pip */}
            <circle
              cx="90"
              cy="90"
              r="14"
              stroke={isScanning ? '#FFB800' : '#00F0FF'}
              strokeWidth="1.5"
              strokeOpacity="0.9"
            />
            <circle
              cx="90"
              cy="90"
              r="2.8"
              fill={isListening || isSpeaking ? '#FFB800' : '#00F0FF'}
            />
          </svg>

          {/* Subtle status caption directly beneath reticle */}
          <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] tracking-[0.2em] text-[#00F0FF]/85 hud-text-glow-cyan">
            {isScanning
              ? 'ANALYZING TARGET...'
              : isListening
              ? 'LISTENING...'
              : isSpeaking
              ? 'J.A.R.V.I.S. SPEAKING'
              : 'ALIGN TARGET'}
          </div>
        </div>
      </div>
    </div>
  );
};
