import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Automatically suppress install UI when running as an installed standalone PWA / WebAPK
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          compact
            ? 'pixel-btn bg-sky-700 hover:bg-sky-600 text-white border-sky-300 font-pixel text-xs px-3 py-2 cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap'
            : 'pixel-btn bg-sky-700 hover:bg-sky-600 text-white border-sky-300 font-pixel text-xs sm:text-sm px-4 py-3 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap'
        }
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 fill-none stroke-current shrink-0"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"
          />
        </svg>
        <span>{isIOS ? 'Install on iOS' : isInstallable ? 'Install App (Offline)' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c11]/85 p-4 pointer-events-auto">
          <div className="pixel-panel w-full max-w-sm p-5 text-left">
            <h3 className="font-pixel text-base text-amber-300">
              {isIOS ? 'Install on iPhone / iPad' : 'Install as Offline App (APK)'}
            </h3>
            {isIOS ? (
              <ol className="mt-3 space-y-2 text-xs sm:text-sm text-slate-200 list-decimal list-inside">
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Launch Manila 3D from your home screen anytime — even offline!</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-xs sm:text-sm text-slate-200 list-decimal list-inside">
                <li>Open your deployed HTTPS link (e.g. Vercel) directly in <strong>Chrome</strong>.</li>
                <li>Tap the <strong>⋮ menu</strong> (top-right) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>Chrome automatically packages and installs Manila 3D as a standalone Android WebAPK that plays offline!</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs py-2.5 cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 pixel-panel-warm px-3 py-1 flex items-center gap-2 text-[11px] font-pixel text-amber-200 pointer-events-none"
    >
      <span className="h-2 w-2 rounded-full bg-amber-300 animate-pulse" />
      <span>OFFLINE MODE · PLAYING FROM CACHE</span>
    </div>
  );
};
