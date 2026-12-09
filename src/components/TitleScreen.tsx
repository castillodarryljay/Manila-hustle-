import React from 'react';
import { StudentProgressState } from '../game/types';
import { academicsToGwa } from '../game/simulation';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  savedRun: StudentProgressState | null;
  appVersion: string;
  updateAvailable: boolean;
  onQuickStart: () => void;
  onOpenCustomize: () => void;
  onContinueSave: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedRun,
  appVersion,
  updateAvailable,
  onQuickStart,
  onOpenCustomize,
  onContinueSave,
  onOpenSettings,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none overflow-y-auto pixel-scroll safe-hud-pad">
      {/* Left-side calm dark gradient scrim preserving live Manila pixel world on right */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(12, 16, 22, 0.94) 0%, rgba(12, 16, 22, 0.78) 40%, rgba(12, 16, 22, 0.18) 72%, rgba(12, 16, 22, 0.35) 100%)',
        }}
      />

      {/* Top-right In-App PWA Install & Settings Utility Actions */}
      <div className="relative z-10 flex items-center justify-end gap-2 px-2 sm:px-6 pt-1 sm:pt-2 pointer-events-auto shrink-0">
        <PWAInstallButton compact />
        <button
          type="button"
          aria-label="Open Game Settings"
          onClick={onOpenSettings}
          className="relative pixel-btn bg-slate-900/95 hover:bg-slate-800 text-amber-200 border-slate-500 font-pixel text-[11px] px-3 py-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
            <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z" />
          </svg>
          <span>Settings</span>
          {updateAvailable && (
            <span
              className="w-2 h-2 bg-emerald-400 animate-pulse"
              title="New update available"
            />
          )}
        </button>
      </div>

      <div className="relative z-10 flex-1 flex items-center px-3 sm:px-10 lg:px-14 py-4">
        <div className="max-w-lg w-full pointer-events-auto">
          {/* Bespoke inline SVG 8-bit Manila Jeepney Signboard Emblem Lockup */}
          <div className="mb-4 sm:mb-6">
            <svg
              viewBox="0 0 420 132"
              className="w-full max-w-[400px] h-auto drop-shadow-[0_6px_0_rgba(0,0,0,0.85)]"
              role="img"
              aria-label="Manila 3D: Iskolar Run"
            >
              {/* Outer retro jeepney brass signboard plaque */}
              <rect x="4" y="8" width="412" height="116" fill="#181d26" stroke="#f59e0b" strokeWidth="4" />
              <rect x="10" y="14" width="400" height="104" fill="none" stroke="#dc2626" strokeWidth="2" />
              {/* Philippine sun-ray corner studs */}
              <rect x="14" y="18" width="8" height="8" fill="#facc15" />
              <rect x="398" y="18" width="8" height="8" fill="#facc15" />
              <rect x="14" y="106" width="8" height="8" fill="#facc15" />
              <rect x="398" y="106" width="8" height="8" fill="#facc15" />
              {/* Pixel jeepney silhouette roof trim */}
              <rect x="142" y="2" width="136" height="10" fill="#1d4ed8" stroke="#f59e0b" strokeWidth="2" />
              <rect x="156" y="4" width="18" height="6" fill="#facc15" />
              <rect x="182" y="4" width="56" height="6" fill="#f8fafc" />
              <rect x="246" y="4" width="18" height="6" fill="#dc2626" />

              {/* Main HD-pixel 3D title */}
              <text
                x="210"
                y="68"
                textAnchor="middle"
                fill="#fef08a"
                stroke="#0b0e12"
                strokeWidth="6"
                paintOrder="stroke fill"
                style={{
                  fontFamily: "'Silkscreen', monospace",
                  fontSize: '40px',
                  fontWeight: 700,
                  letterSpacing: '2px',
                }}
              >
                MANILA 3D
              </text>

              {/* Signboard destination strip */}
              <rect x="26" y="82" width="368" height="24" fill="#1d4ed8" />
              <rect x="26" y="82" width="368" height="3" fill="#60a5fa" />
              <text
                x="210"
                y="99"
                textAnchor="middle"
                fill="#ffffff"
                style={{
                  fontFamily: "'Silkscreen', monospace",
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '1.8px',
                }}
              >
                ISKOLAR RUN · HD-PIXEL NCR
              </text>
            </svg>
          </div>

          <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-7 max-w-md text-stroke-dark">
            Drift Sarao jeepneys across a 3D HD-pixel Metro Manila, walk inside all 14 true-scale landmarks, survive typhoons and 2 AM enrollment queues, and march from Grade 12 to college graduation.
          </p>

          {/* Menu actions (<= 3 primary choices) */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onQuickStart}
              className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm sm:text-base px-6 py-3.5 cursor-pointer whitespace-nowrap"
            >
              Start Game
            </button>

            <button
              type="button"
              onClick={onOpenCustomize}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-500/80 font-pixel text-xs sm:text-sm px-5 py-3.5 cursor-pointer whitespace-nowrap"
            >
              Customize Student
            </button>

            {savedRun && savedRun.outcome === 'none' && (
              <button
                type="button"
                onClick={onContinueSave}
                className="pixel-btn bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-300 font-pixel text-xs sm:text-sm px-5 py-3.5 cursor-pointer whitespace-nowrap"
              >
                Continue ({savedRun.profile.name} · Day {savedRun.day} · GWA{' '}
                {academicsToGwa(savedRun.academics).toFixed(2)})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Single flat borderless control-hint line in bottom safe margin */}
      <div className="relative z-10 px-3 sm:px-10 pb-2 pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-300/90 font-mono-num shrink-0">
        <span className="hidden sm:inline">
          WASD Move/Drive · Drag/Swipe 360° Look · C Camera (3D/POV/Iso) · Space Jump/Drift · E Interact · H Horn · M Map · R Radio · Tab Portal
        </span>
        <span className="sm:hidden">
          D-Pad Move · Swipe 360° Look · Tap Map &amp; ACT
        </span>
        <span className="text-amber-300/90">
          v{appVersion} · Tap Start or Press Enter
        </span>
      </div>
    </div>
  );
};
