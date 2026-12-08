import React from 'react';
import { StudentProgressState } from '../game/types';
import { academicsToGwa } from '../game/simulation';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  savedRun: StudentProgressState | null;
  onQuickStart: () => void;
  onOpenCustomize: () => void;
  onContinueSave: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedRun,
  onQuickStart,
  onOpenCustomize,
  onContinueSave,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Left-side calm dark gradient scrim preserving live Manila pixel world on right */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(12, 16, 22, 0.94) 0%, rgba(12, 16, 22, 0.78) 40%, rgba(12, 16, 22, 0.18) 72%, rgba(12, 16, 22, 0.35) 100%)',
        }}
      />

      {/* Top-right In-App PWA / Chrome WebAPK Install Action */}
      <div className="relative z-10 flex justify-end px-4 sm:px-8 pt-4 pointer-events-auto">
        <PWAInstallButton compact />
      </div>

      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-16">
        <div className="max-w-lg w-full pointer-events-auto">
          {/* Bespoke inline SVG 8-bit Manila Jeepney Signboard Emblem Lockup */}
          <div className="mb-6">
            <svg
              viewBox="0 0 420 132"
              className="w-full max-w-[400px] h-auto drop-shadow-[0_6px_0_rgba(0,0,0,0.85)]"
              role="img"
              aria-label="Manila 8-Bit: Iskolar Run"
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
            Drift Sarao jeepneys across a 3D HD-pixel Metro Manila, survive typhoons and 2 AM enrollment queues, juggle part-time shifts, and march from Grade 12 to college graduation.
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
      <div className="relative z-10 px-6 sm:px-12 pb-5 pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300/90 font-mono-num">
        <span>
          WASD Move/Drive · Drag/Swipe 360° Look · C Camera (3D/POV/Iso) · Space Jump/Drift · E Interact · H Horn · M Map · R Radio · Tab Portal
        </span>
        <span className="text-amber-300/90">Press Enter or Space to Start</span>
      </div>
    </div>
  );
};
