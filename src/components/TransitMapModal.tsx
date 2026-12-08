import React, { useState } from 'react';
import {
  LANDMARKS,
  TRANSIT_ROUTES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getLandmarkById,
} from '../game/manilaMap';
import {
  calculateTransitTrip,
  canBoardTransitFromPosition,
  computeMetroCongestion,
  congestionToLabel,
} from '../game/simulation';
import { STORY_QUESTS } from '../game/storyData';
import { Landmark, StudentProgressState, TransitRoute } from '../game/types';

interface TransitMapModalProps {
  progress: StudentProgressState;
  playerX: number;
  playerY: number;
  onBoardTransit: (route: TransitRoute, destination: Landmark) => void;
  onClose: () => void;
}

export const TransitMapModal: React.FC<TransitMapModalProps> = ({
  progress,
  playerX,
  playerY,
  onBoardTransit,
  onClose,
}) => {
  const activeQuest = STORY_QUESTS[progress.storyIndex];
  const questLmId = activeQuest?.targetLandmarkId ?? null;
  const hustleLmId = progress.activeHustle?.dropoffLandmarkId ?? null;

  const [selectedRouteId, setSelectedRouteId] = useState<string>(() => {
    const boardable = TRANSIT_ROUTES.filter(
      (r) => canBoardTransitFromPosition(r, playerX, playerY).ok
    );
    const boardableServingTarget = boardable.find(
      (r) =>
        (questLmId !== null && r.stops.includes(questLmId)) ||
        (hustleLmId !== null && r.stops.includes(hustleLmId))
    );
    return (boardableServingTarget ?? boardable[0] ?? TRANSIT_ROUTES[0]).id;
  });
  const selectedRoute =
    TRANSIT_ROUTES.find((r) => r.id === selectedRouteId) ?? TRANSIT_ROUTES[0];
  const congestion = computeMetroCongestion(progress.hour, progress.weather);
  const tripInfo = calculateTransitTrip(selectedRoute, progress.hour, progress.weather);
  const proximity = canBoardTransitFromPosition(selectedRoute, playerX, playerY);

  const corridorStats = [
    { label: 'EDSA', val: congestion.edsa },
    { label: 'España', val: congestion.espana },
    { label: 'Taft', val: congestion.taft },
    { label: 'Roxas', val: congestion.roxas },
  ];

  const getCongColor = (v: number) => {
    if (v >= 0.78) return 'text-red-400';
    if (v >= 0.56) return 'text-amber-400';
    if (v >= 0.34) return 'text-yellow-300';
    return 'text-emerald-400';
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transit-map-title"
        className="pixel-panel w-full max-w-5xl max-h-[92vh] overflow-y-auto pixel-scroll p-4 sm:p-6 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <h2 id="transit-map-title" className="font-pixel text-base sm:text-lg text-amber-300">
              NCR Geographic Map &amp; Local Transit Navigator
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Walk or drive near a route stop to board Jeepneys, LRT-1, or TODA Tricycles (no global teleport).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-xs px-3.5 py-2 cursor-pointer whitespace-nowrap"
          >
            Close [M]
          </button>
        </div>

        {/* Live Metropolitan Congestion Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num text-xs">
          {corridorStats.map((c) => (
            <div key={c.label} className="bg-slate-900/90 border border-slate-700 px-3 py-2 flex items-center justify-between">
              <span className="text-slate-300">{c.label}</span>
              <span className={`font-bold ${getCongColor(c.val)}`}>
                {congestionToLabel(c.val)} ({Math.round(c.val * 100)}%)
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Geographic NCR Schematic SVG Map */}
          <div className="lg:col-span-7 bg-[#0c2233] border-2 border-slate-700 p-2 relative">
            <svg
              viewBox="0 0 560 440"
              className="w-full h-auto block"
              role="img"
              aria-label="Metro Manila NCR map with landmarks and transit routes"
            >
              {/* Manila Bay */}
              <rect x="0" y="0" width="560" height="440" fill="#1e293b" />
              <rect x="0" y="0" width="58" height="440" fill="#0c4a6e" />
              <text
                x="28"
                y="220"
                textAnchor="middle"
                fill="#7dd3fc"
                fontSize="10"
                transform="rotate(-90 28 220)"
                style={{ fontFamily: "'Silkscreen', monospace" }}
              >
                MANILA BAY
              </text>

              {/* Pasig River */}
              <path
                d="M 54 146 Q 190 138 320 148 T 560 144"
                stroke="#0369a1"
                strokeWidth="16"
                fill="none"
              />
              <text
                x="260"
                y="149"
                textAnchor="middle"
                fill="#bae6fd"
                fontSize="8"
                style={{ fontFamily: "'Silkscreen', monospace" }}
              >
                PASIG RIVER
              </text>

              {/* Major Real Arteries */}
              <line x1="72" y1="20" x2="72" y2="420" stroke="#475569" strokeWidth="5" />
              <line x1="188" y1="70" x2="188" y2="415" stroke="#22c55e" strokeWidth="4" strokeDasharray="6 3" />
              <line x1="150" y1="56" x2="435" y2="56" stroke={progress.weather === 'typhoon' ? '#38bdf8' : '#64748b'} strokeWidth="6" />
              <line x1="72" y1="76" x2="435" y2="76" stroke="#475569" strokeWidth="5" />
              <line x1="72" y1="272" x2="535" y2="272" stroke="#475569" strokeWidth="5" />
              <line
                x1="435"
                y1="15"
                x2="435"
                y2="425"
                stroke={congestion.edsa >= 0.72 ? '#ef4444' : '#f59e0b'}
                strokeWidth="8"
              />
              <text
                x="448"
                y="215"
                fill="#fde047"
                fontSize="9"
                transform="rotate(-90 448 215)"
                style={{ fontFamily: "'Silkscreen', monospace" }}
              >
                EDSA
              </text>

              {/* Active Selected Transit Route Line */}
              <polyline
                fill="none"
                stroke={selectedRoute.color}
                strokeWidth="4"
                strokeDasharray={selectedRoute.mode === 'lrt1' ? '8 4' : undefined}
                points={selectedRoute.stops
                  .map((stopId) => {
                    const lm = getLandmarkById(stopId);
                    const mx = (lm.interactX / WORLD_WIDTH) * 560;
                    const my = (lm.interactY / WORLD_HEIGHT) * 440;
                    return `${mx.toFixed(1)},${my.toFixed(1)}`;
                  })
                  .join(' ')}
              />

              {/* Landmarks */}
              {LANDMARKS.map((lm) => {
                const mx = (lm.interactX / WORLD_WIDTH) * 560;
                const my = (lm.interactY / WORLD_HEIGHT) * 440;
                const isOnRoute = selectedRoute.stops.includes(lm.id);
                const isQuest = lm.id === questLmId;
                const isHustle = lm.id === hustleLmId;
                return (
                  <g key={lm.id}>
                    {isQuest && (
                      <circle
                        cx={mx}
                        cy={my}
                        r="11"
                        fill="none"
                        stroke="#facc15"
                        strokeWidth="2"
                      />
                    )}
                    {isHustle && (
                      <circle
                        cx={mx}
                        cy={my}
                        r="14"
                        fill="none"
                        stroke="#22d3ee"
                        strokeWidth="2"
                      />
                    )}
                    <rect
                      x={mx - 4}
                      y={my - 4}
                      width="8"
                      height="8"
                      fill={
                        isQuest
                          ? '#facc15'
                          : isHustle
                          ? '#22d3ee'
                          : isOnRoute
                          ? selectedRoute.color
                          : '#94a3b8'
                      }
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                    <text
                      x={mx}
                      y={my - 8}
                      textAnchor="middle"
                      fill={isQuest ? '#fef08a' : isHustle ? '#67e8f9' : isOnRoute ? '#ffffff' : '#cbd5e1'}
                      fontSize="8"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700 }}
                    >
                      {lm.shortName}
                    </text>
                  </g>
                );
              })}

              {/* Player Current Position */}
              <circle
                cx={(playerX / WORLD_WIDTH) * 560}
                cy={(playerY / WORLD_HEIGHT) * 440}
                r="6"
                fill="#22c55e"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </svg>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 px-1">
              <span>Green: You · Yellow: Quest · Cyan: Side Hustle</span>
              <span>Cash: ₱{Math.round(progress.cash)}</span>
            </div>
          </div>

          {/* Transit Route Selector & Proximity-Checked Stop Boarding Panel */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div>
              <h3 className="font-pixel text-xs text-amber-300 mb-2">
                01. Select Jeepney / LRT-1 / TODA Route
              </h3>
              <div className="flex flex-col gap-1.5">
                {TRANSIT_ROUTES.map((r) => {
                  const active = r.id === selectedRoute.id;
                  const info = calculateTransitTrip(r, progress.hour, progress.weather);
                  const prox = canBoardTransitFromPosition(r, playerX, playerY);
                  const servesTarget =
                    (questLmId !== null && r.stops.includes(questLmId)) ||
                    (hustleLmId !== null && r.stops.includes(hustleLmId));
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRouteId(r.id)}
                      className={`text-left px-3 py-2 border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">
                          {r.name} {servesTarget ? '★' : ''}
                        </span>
                        <span className="font-mono-num text-xs text-amber-300 shrink-0">
                          ₱{info.farePhp} · {info.travelMinutes}m
                        </span>
                      </div>
                      <div className="text-[10px] mt-0.5 font-mono-num">
                        {prox.ok ? (
                          <span className="text-emerald-400">
                            AT STOP ({prox.nearestStopName}) · Ready to Board
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Nearest stop: {prox.nearestStopName} ({prox.distanceM}m away)
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-700 pt-3 flex-1 flex flex-col">
              <div className="flex items-baseline justify-between mb-1.5">
                <h3 className="font-pixel text-xs text-sky-300">
                  02. Board to Destination Stop
                </h3>
                <span className="font-mono-num text-[11px] text-slate-300">
                  ₱{tripInfo.farePhp} · -{tripInfo.energyCost} ENG · {tripInfo.travelMinutes}m
                </span>
              </div>

              {!proximity.ok && (
                <div className="mb-2 px-3 py-2 bg-amber-950/50 border border-amber-500/70 text-[11px] text-amber-200">
                  Walk or drive within 40m of <strong>{proximity.nearestStopName}</strong> stop ({proximity.distanceM}m away) to board this route.
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                {selectedRoute.stops.map((stopId) => {
                  const lm = getLandmarkById(stopId);
                  const distToThisStop = Math.hypot(lm.interactX - playerX, lm.interactY - playerY);
                  const alreadyHere = distToThisStop < 90;
                  const canBoard =
                    proximity.ok && !alreadyHere && progress.cash >= tripInfo.farePhp;
                  const isQuest = lm.id === questLmId;
                  const isHustle = lm.id === hustleLmId;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      disabled={!canBoard}
                      onClick={() => onBoardTransit(selectedRoute, lm)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 border-2 text-left transition-colors ${
                        canBoard
                          ? 'bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer'
                          : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {lm.name} {isQuest ? '★ Quest' : isHustle ? '◆ Hustle' : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {lm.services.join(' · ')}
                        </div>
                      </div>
                      <span className="font-pixel text-[10px] text-amber-300 shrink-0">
                        {alreadyHere
                          ? 'HERE'
                          : !proximity.ok
                          ? 'TOO FAR'
                          : progress.cash < tripInfo.farePhp
                          ? 'LOW ₱'
                          : `RIDE ₱${tripInfo.farePhp}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
