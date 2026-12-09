import React, { useEffect, useState } from 'react';
import { HudSnapshot } from '../game/types';
import { formatManilaTime } from '../game/simulation';
import { RADIO_STATIONS } from '../game/audio';

import { TouchPadSize } from '../game/settings';

interface GameHudProps {
  hud: HudSnapshot;
  minimapCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  toastMessage: string | null;
  showMinimap: boolean;
  touchPadSize: TouchPadSize;
  updateAvailable: boolean;
  onOpenMap: () => void;
  onOpenDashboard: () => void;
  onOpenSettings: () => void;
  onQuickExitInterior: () => void;
  onToggleCamera: () => void;
  onCycleRadio: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onVirtualDir: (dir: 'up' | 'down' | 'left' | 'right', pressed: boolean) => void;
  onVirtualJumpOrDrift: (pressed: boolean) => void;
  onVirtualInteract: () => void;
  onVirtualHorn: () => void;
}

const WEATHER_LABELS: Record<HudSnapshot['weather'], string> = {
  clear: 'Sunny',
  overcast: 'Humid',
  habagat_rain: 'Habagat Rain',
  typhoon: 'Typhoon #3',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  minimapCanvasRef,
  toastMessage,
  showMinimap,
  touchPadSize,
  updateAvailable,
  onOpenMap,
  onOpenDashboard,
  onOpenSettings,
  onQuickExitInterior,
  onToggleCamera,
  onCycleRadio,
  onToggleMute,
  onPause,
  onVirtualDir,
  onVirtualJumpOrDrift,
  onVirtualInteract,
  onVirtualHorn,
}) => {
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [isShortViewport, setIsShortViewport] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const isNarrowOrTouch =
        vw <= 900 || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setShowTouchPad(isNarrowOrTouch);
      setIsShortViewport(vh <= 500);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    window.visualViewport?.addEventListener('resize', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
      window.visualViewport?.removeEventListener('resize', checkViewport);
    };
  }, []);

  const stationMeta =
    RADIO_STATIONS.find((s) => s.id === hud.radioStation) ?? RADIO_STATIONS[0];

  const energyLow = hud.energy <= 25;
  const gwaDanger = hud.gwa > 2.75;

  const bindHold = (dir: 'up' | 'down' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualDir(dir, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualDir(dir, false);
    },
    onPointerLeave: () => onVirtualDir(dir, false),
    onPointerCancel: () => onVirtualDir(dir, false),
  });

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between safe-hud-pad overflow-hidden">
      {/* Low-energy peripheral warning vignette */}
      {energyLow && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 70px rgba(220, 38, 38, 0.45)',
          }}
        />
      )}

      {/* TOP ROW: Flexible Left Vitality/Mission Cluster & Right Clock/Radio/Utility Cluster */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2.5 w-full min-w-0">
        {/* Top-Left Student Status Cluster — Fluid on tiny phones (320-430px), crisp on tablet/desktop */}
        <div
          className={`pixel-panel flex-1 min-w-0 max-w-[52%] sm:flex-none sm:w-auto sm:max-w-[305px] pointer-events-auto ${
            isShortViewport ? 'px-2 py-1' : 'px-2 py-1.5 sm:px-3.5 sm:py-2.5'
          }`}
        >
          <div className="flex items-baseline justify-between gap-1 sm:gap-3 min-w-0">
            <div className="flex items-baseline gap-1 min-w-0">
              <span className="hidden sm:inline text-[10px] font-pixel text-slate-400">PHP</span>
              <span
                className={`font-mono-num text-xs sm:text-xl font-bold text-stroke-dark truncate ${
                  hud.cash < 150 ? 'text-red-400' : 'text-amber-300'
                }`}
              >
                ₱{Math.round(hud.cash)}
              </span>
            </div>
            <div className="flex items-baseline gap-1 sm:gap-2.5 shrink-0">
              <div className="flex items-baseline gap-0.5 sm:gap-1">
                <span className="text-[8.5px] sm:text-[10px] font-pixel text-slate-400">GWA</span>
                <span
                  className={`font-mono-num text-[11px] sm:text-base font-bold ${
                    gwaDanger ? 'text-red-400' : 'text-emerald-300'
                  }`}
                >
                  {hud.gwa.toFixed(2)}
                </span>
              </div>
              <div className="hidden md:flex items-baseline gap-1">
                <span className="text-[10px] font-pixel text-slate-400">SOC</span>
                <span className="font-mono-num text-xs sm:text-sm font-bold text-rose-300">
                  {Math.round(hud.social)}
                </span>
              </div>
            </div>
          </div>

          {/* Energy bar with text label */}
          <div className="mt-1 sm:mt-1.5 space-y-1">
            <div className="flex items-center gap-1 sm:gap-2">
              <span className="text-[8.5px] sm:text-[10px] font-pixel text-slate-300 w-6 sm:w-10 shrink-0">ENG</span>
              <div className="flex-1 h-2 sm:h-2.5 bg-slate-900 border border-slate-600 overflow-hidden">
                <div
                  className={`h-full transition-transform duration-150 origin-left ${
                    energyLow ? 'bg-red-500' : 'bg-emerald-400'
                  }`}
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.energy / 100))})` }}
                />
              </div>
              <span className="font-mono-num text-[9.5px] sm:text-[11px] text-slate-200 w-5 sm:w-7 text-right shrink-0">
                {Math.round(hud.energy)}
              </span>
            </div>
          </div>

          {/* Active Progressive Quest, Daily Unique Story & Optional Active Side-Hustle */}
          <div className="mt-1 sm:mt-2 pt-1 sm:pt-1.5 border-t border-slate-700/90 text-[9.5px] sm:text-[11px] leading-tight space-y-0.5 sm:space-y-1">
            <div>
              <div className="text-amber-300 font-pixel truncate">
                Q{hud.questStepNumber}/{hud.totalQuestSteps} · {hud.missionTargetName}
                {hud.activeMap === 'manila' ? ` · ${Math.round(hud.missionDistanceM)}m` : ''}
              </div>
              {!isShortViewport && (
                <div className="text-slate-200 truncate mt-0.5">{hud.missionTitle}</div>
              )}
            </div>
            {!isShortViewport && (
              <div className="pt-0.5 sm:pt-1 border-t border-slate-800/90 text-[9px] sm:text-[10px] truncate">
                <span className={hud.dailyStoryCompleted ? 'text-emerald-400 font-pixel' : 'text-emerald-300 font-pixel'}>
                  DAY {hud.day}:
                </span>{' '}
                <span className={hud.dailyStoryCompleted ? 'text-slate-400 line-through' : 'text-emerald-100'}>
                  {hud.dailyStoryTitle}
                </span>
                {!hud.dailyStoryCompleted && (
                  <span className="hidden sm:inline text-slate-400"> · {hud.dailyStoryTargetName}</span>
                )}
              </div>
            )}
            {hud.activeHustleTargetName && (
              <div className="pt-0.5 sm:pt-1 border-t border-slate-800 text-cyan-300 font-pixel truncate">
                HUSTLE · {hud.activeHustleTargetName}
                {hud.activeMap === 'manila' ? ` · ${Math.round(hud.activeHustleDistanceM)}m` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Time, Weather, Radio & Utility Controls */}
        <div className="flex flex-col items-end gap-1 sm:gap-1.5 min-w-0 max-w-[46%] sm:max-w-none shrink-0 pointer-events-auto">
          <div className="flex flex-wrap justify-end items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open NCR Transit Map"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="pixel-btn bg-slate-900/95 hover:bg-slate-800 text-amber-300 border-slate-500 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-pixel cursor-pointer whitespace-nowrap"
            >
              <span className="sm:hidden">Map</span>
              <span className="hidden sm:inline">Map [M]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Toggle Camera Mode"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              className="hidden sm:inline-flex pixel-btn bg-slate-900/95 hover:bg-slate-800 text-emerald-300 border-slate-500 px-2.5 py-1.5 text-[11px] font-pixel cursor-pointer whitespace-nowrap"
            >
              {hud.cameraMode === 'chase'
                ? 'Chase Cam [C]'
                : hud.cameraMode === 'pov'
                ? 'POV Cam [C]'
                : 'Iso Cam [C]'}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Student Portal Dashboard"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDashboard();
              }}
              className="pixel-btn bg-slate-900/95 hover:bg-slate-800 text-sky-300 border-slate-500 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-pixel cursor-pointer whitespace-nowrap"
            >
              Portal
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="pixel-btn bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-slate-500 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true">
                {hud.muted ? (
                  <path d="M16.5 12l4.5 4.5-1.5 1.5L15 13.5 10.5 18H6v-5H3v-2h3V6h4.5l4.5 4.5L19.5 6 21 7.5 16.5 12z" />
                ) : (
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                )}
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Game Settings"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="relative pixel-btn bg-slate-900/95 hover:bg-slate-800 text-amber-200 border-slate-500 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true">
                <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z" />
              </svg>
              {updateAvailable && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 animate-pulse" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="pixel-btn bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-slate-500 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true">
                <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
              </svg>
            </button>
          </div>

          <div className="pixel-panel px-2 py-1 sm:px-2.5 sm:py-1.5 text-right text-[9.5px] sm:text-[11px] font-mono-num max-w-full">
            <div className="text-white font-bold truncate">
              <span className="hidden sm:inline">{hud.calendarWeekdayShort} </span>
              {hud.calendarDateShort} · {formatManilaTime(hud.hour)} ·{' '}
              <span
                className={
                  hud.weather === 'typhoon'
                    ? 'text-red-400'
                    : hud.weather === 'habagat_rain'
                    ? 'text-sky-300'
                    : 'text-amber-300'
                }
              >
                {WEATHER_LABELS[hud.weather]}
              </span>
            </div>
            <div
              className={`text-[9px] sm:text-[10px] font-pixel truncate mt-0.5 ${
                hud.holidayName
                  ? 'text-rose-300'
                  : hud.scheduleIsClassActive
                  ? 'text-emerald-300'
                  : 'text-sky-300'
              }`}
            >
              {hud.holidayName
                ? `HOLIDAY · ${hud.holidayName}`
                : `SCHED · ${hud.schedulePeriodShort}`}
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-2">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Toggle Camera Mode"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCamera();
                }}
                className="sm:hidden text-[9px] font-pixel text-emerald-300 cursor-pointer"
              >
                {hud.cameraMode === 'chase'
                  ? 'CAM:CHASE'
                  : hud.cameraMode === 'pov'
                  ? 'CAM:POV'
                  : 'CAM:ISO'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Switch Chiptune Radio Station"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCycleRadio();
                }}
                className="text-[9px] sm:text-[10px] font-pixel text-amber-300 hover:text-amber-200 cursor-pointer truncate max-w-full"
              >
                FM {stationMeta.freq} · {stationMeta.name}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER-TOP TOAST / FLOOD WARNING / LATE-NIGHT RIDE BANNER */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none my-auto">
        {hud.midnightEggWiggleRemaining > 0 && (
          <div className="pixel-panel border-pink-400 px-4 py-2 text-xs sm:text-sm font-pixel text-pink-200 shadow-[0_0_20px_rgba(236,72,153,0.45)]">
            ♪ LATE-NIGHT RIDE · {Math.ceil(hud.midnightEggWiggleRemaining)}s ♪
          </div>
        )}
        {hud.floodWarning && (
          <div className="pixel-panel-warm px-3 py-1 text-xs font-pixel text-amber-200">
            BAHA ALERT · Flooded Road Slowdown
          </div>
        )}
        {toastMessage && (
          <div className="pixel-panel px-3.5 py-1.5 text-xs sm:text-sm text-amber-100 max-w-md text-center">
            {toastMessage}
          </div>
        )}
      </div>

      {/* BOTTOM ROW: Street/Prompt + Touch Controls + Live NCR Minimap */}
      <div className="flex items-end justify-between gap-1.5 sm:gap-2 w-full min-w-0">
        {/* Bottom-Left: Street Location, Prompt & Mobile D-pad */}
        <div className="flex flex-col items-start gap-2 pointer-events-auto min-w-0">
          {hud.interactPrompt && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onVirtualInteract();
              }}
              className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-[9px] sm:text-xs px-2 py-1.5 sm:px-3.5 sm:py-2 cursor-pointer max-w-[240px] sm:max-w-none truncate"
            >
              [E] {hud.interactPrompt}
            </button>
          )}

          {showTouchPad && (
            <div
              className={`grid grid-cols-3 gap-1 select-none touch-none ${
                isShortViewport
                  ? 'w-24 h-24'
                  : touchPadSize === 'compact'
                  ? 'w-24 h-24 sm:w-28 sm:h-28'
                  : touchPadSize === 'large'
                  ? 'w-32 h-32 sm:w-36 sm:h-36'
                  : 'w-28 h-28 sm:w-32 sm:h-32'
              }`}
            >
              <div />
              <button
                type="button"
                aria-label="Move Up"
                className="pixel-btn bg-slate-900/90 text-white border-slate-500 font-pixel text-sm flex items-center justify-center"
                {...bindHold('up')}
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Left"
                className="pixel-btn bg-slate-900/90 text-white border-slate-500 font-pixel text-sm flex items-center justify-center"
                {...bindHold('left')}
              >
                ◀
              </button>
              <div className="bg-slate-900/60 border border-slate-700" />
              <button
                type="button"
                aria-label="Move Right"
                className="pixel-btn bg-slate-900/90 text-white border-slate-500 font-pixel text-sm flex items-center justify-center"
                {...bindHold('right')}
              >
                ▶
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Down"
                className="pixel-btn bg-slate-900/90 text-white border-slate-500 font-pixel text-sm flex items-center justify-center"
                {...bindHold('down')}
              >
                ▼
              </button>
              <div />
            </div>
          )}

          <div className="flex items-end gap-1.5 flex-wrap max-w-[230px] sm:max-w-[340px]">
            <div className="pixel-panel px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-[11px] font-mono-num max-w-full">
              <div className="text-white font-semibold truncate">
                {hud.streetName} · {hud.districtName}
              </div>
              {!isShortViewport && (
                <div className="text-slate-300 text-[9.5px] sm:text-[10px] flex items-center gap-1.5 flex-wrap">
                  {hud.activeMap === 'school' ? (
                    <span className="text-emerald-300">
                      Campus Interior · Walk to Rooms &amp; Classmates
                    </span>
                  ) : hud.activeMap === 'interior' ? (
                    <span className="text-sky-300">
                      {hud.activeInteriorName ?? 'Establishment'} · Walk to Stations &amp; NPCs
                    </span>
                  ) : (
                    <>
                      <span>Traffic: {hud.congestionLevel}</span>
                      {hud.inVehicle && (
                        <span>
                          · {hud.vehicleLabel} ({Math.round(hud.speedKph)} km/h)
                        </span>
                      )}
                      {hud.drifting && (
                        <span className="text-amber-300 font-pixel">· DRIFT!</span>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {(hud.activeMap === 'school' || hud.activeMap === 'interior') && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onQuickExitInterior();
                }}
                className="pixel-btn bg-slate-900/95 hover:bg-slate-800 text-amber-200 border-amber-500/70 font-pixel text-[10px] px-2.5 py-2 cursor-pointer whitespace-nowrap"
              >
                Exit to Manila
              </button>
            )}
          </div>
        </div>

        {/* Bottom-Right: Mobile Action Buttons + Live NCR / School Minimap */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto shrink-0">
          {showTouchPad && (
            <div className="flex items-center gap-1.5 touch-none">
              <button
                type="button"
                aria-label={hud.inVehicle ? 'Drift Handbrake' : 'Jump'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onVirtualJumpOrDrift(true);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onVirtualJumpOrDrift(false);
                }}
                onPointerLeave={() => onVirtualJumpOrDrift(false)}
                onPointerCancel={() => onVirtualJumpOrDrift(false)}
                className="pixel-btn bg-emerald-600 text-white border-emerald-300 font-pixel text-[11px] px-2.5 py-2.5 cursor-pointer"
              >
                {hud.inVehicle ? 'DRIFT' : 'JUMP'}
              </button>
              {hud.inVehicle && (
                <button
                  type="button"
                  aria-label="Honk vehicle horn"
                  onClick={onVirtualHorn}
                  className="pixel-btn bg-yellow-500 text-slate-950 font-pixel text-[11px] px-2.5 py-2.5 cursor-pointer"
                >
                  HORN
                </button>
              )}
              <button
                type="button"
                aria-label="Interact or Enter Vehicle"
                onClick={onVirtualInteract}
                className="pixel-btn bg-amber-500 text-slate-950 font-pixel text-[11px] px-3.5 py-2.5 cursor-pointer"
              >
                {hud.inVehicle ? 'EXIT' : 'ACT'}
              </button>
            </div>
          )}

          {showMinimap && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={
                hud.activeMap === 'school'
                  ? 'Open U-Belt Campus Floorplan Map'
                  : hud.activeMap === 'interior'
                  ? `Open ${hud.activeInteriorName ?? 'Interior'} Floorplan Map`
                  : 'Open Full NCR Transit Map'
              }
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="pixel-panel p-1 cursor-pointer group"
            >
              <canvas
                ref={minimapCanvasRef}
                width={140}
                height={110}
                className={`block pixel-canvas ${
                  isShortViewport
                    ? 'w-[84px] h-[66px]'
                    : 'w-[96px] h-[76px] sm:w-[140px] sm:h-[110px]'
                }`}
              />
              <div
                className={`text-[8.5px] sm:text-[9px] font-pixel text-amber-300 text-center pt-0.5 truncate ${
                  isShortViewport ? 'max-w-[84px]' : 'max-w-[96px] sm:max-w-[140px]'
                }`}
              >
                {hud.activeMap === 'school'
                  ? 'SCHOOL MAP'
                  : hud.activeMap === 'interior'
                  ? `${(hud.activeInteriorName ?? 'INTERIOR').toUpperCase()}`
                  : 'NCR RADAR'}
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
