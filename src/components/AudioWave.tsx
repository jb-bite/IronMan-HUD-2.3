import React from 'react';

interface AudioWaveProps {
  active: boolean;
  color?: 'cyan' | 'gold';
  bars?: number;
}

export const AudioWave: React.FC<AudioWaveProps> = ({
  active,
  color = 'gold',
  bars = 7,
}) => {
  const barClass =
    color === 'gold'
      ? 'bg-[#FFB800] shadow-[0_0_6px_rgba(255,184,0,0.75)]'
      : 'bg-[#00F0FF] shadow-[0_0_6px_rgba(0,240,255,0.75)]';

  return (
    <div className="flex h-5 items-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: bars }).map((_, idx) => {
        const delay = `${(idx * 90) % 450}ms`;
        const duration = `${520 + (idx % 3) * 140}ms`;
        return (
          <span
            key={idx}
            className={`w-[2.5px] rounded-full transition-transform ${barClass}`}
            style={{
              height: active ? '100%' : '26%',
              animation: active
                ? `hud-eq ${duration} ease-in-out ${delay} infinite`
                : 'none',
            }}
          />
        );
      })}
    </div>
  );
};
