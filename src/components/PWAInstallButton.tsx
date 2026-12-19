import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card' | 'menu';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="text-sm text-emerald-700 font-medium">
          App is already installed on this device.
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS) {
    if (variant === 'card') {
      return (
        <div className="text-sm text-slate-600 leading-relaxed">
          Open this link in Chrome on Android, tap the menu (three dots), and choose{' '}
          <span className="font-semibold text-slate-900">Install app</span> or{' '}
          <span className="font-semibold text-slate-900">Add to Home screen</span>.
        </div>
      );
    }
    return null;
  }

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition whitespace-nowrap shrink-0"
        >
          {isIOS ? <Smartphone className="h-4 w-4" /> : <Download className="h-4 w-4" />}
          {isIOS ? 'Install on iPhone / iPad' : 'Install Mobile App'}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install</span>
        </button>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-sheet-in">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Install on iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
              <li>
                Tap the <span className="font-semibold text-slate-900">Share</span> button in the
                Safari toolbar.
              </li>
              <li>
                Scroll down and select{' '}
                <span className="font-semibold text-slate-900">Add to Home Screen</span>.
              </li>
              <li>
                Tap <span className="font-semibold text-slate-900">Add</span> to place Anjanadri
                on your home screen.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
