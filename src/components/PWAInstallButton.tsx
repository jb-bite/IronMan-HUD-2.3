import React, { useState } from 'react';
import { Download, Share2, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onTap?: () => void;
  variant?: 'full' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onTap,
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[#00F0FF]/25 bg-[#00F0FF]/8 px-3 py-2.5 text-xs text-[#9EEFFF]">
        <Check className="h-4 w-4 text-[#00F0FF]" />
        <span>Installed on your home screen</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          onTap?.();
          void install();
        }}
        className={
          variant === 'compact'
            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#00F0FF]/45 bg-[#00F0FF]/14 px-3 text-xs font-medium text-[#E6F7FF] transition hover:bg-[#00F0FF]/24 whitespace-nowrap'
            : 'flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#00F0FF]/55 bg-[#00F0FF]/16 px-4 text-sm font-medium text-[#E6F7FF] transition hover:bg-[#00F0FF]/26'
        }
      >
        <Download className="h-4 w-4 text-[#00F0FF]" />
        Add to Home Screen
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            onTap?.();
            setShowIOSGuide((v) => !v);
          }}
          className={
            variant === 'compact'
              ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#00F0FF]/35 px-3 text-xs font-medium text-[#9EEFFF] transition hover:bg-[#00F0FF]/15 whitespace-nowrap'
              : 'flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-4 text-sm font-medium text-[#9EEFFF] transition hover:bg-[#00F0FF]/20'
          }
        >
          <Share2 className="h-4 w-4 text-[#00F0FF]" />
          Install on iPhone / iPad
        </button>

        {showIOSGuide && (
          <div className="mt-2 rounded-lg border border-[#00F0FF]/25 bg-[#04101D]/90 p-3 text-xs leading-relaxed text-[#CDEEFF]">
            1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
            <br />
            2. Scroll down and tap <strong>Add to Home Screen</strong>.
            <br />
            3. Launch <strong>Mark LXXXV</strong> full screen like a native visor app.
          </div>
        )}
      </>
    );
  }

  if (variant === 'compact') return null;

  return (
    <div className="rounded-lg border border-[#00F0FF]/20 bg-[#04101D]/70 p-3 text-xs leading-relaxed text-[#9EC8DB]">
      Open your browser menu and select <strong>Install app</strong> or{' '}
      <strong>Add to Home screen</strong> for full-screen standalone visor launch.
    </div>
  );
};
