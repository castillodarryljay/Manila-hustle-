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
  computeMetroCongestion,
  congestionToLabel,
} from '../game/simulation';
import { STORY_MISSIONS } from '../game/storyData';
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
  const [selectedRouteId, setSelectedRouteId] = useState<string>(TRANSIT_ROUTES[0].id);
  const selectedRoute =
    TRANSIT_ROUTES.find((r) => r.id === selectedRouteId) ?? TRANSIT_ROUTES[0];
  const congestion = computeMetroCongestion(progress.hour, progress.weather);
  const tripInfo = calculateTransitTrip(selectedRoute, progress.hour, progress.weather);
  const activeMission = STORY_MISSIONS[progress.storyIndex];
  const missionLmId = activeMission?.landmarkId ?? null;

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
              Compare real-time Manila traffic congestion and ride Jeepneys, LRT-1, or TODA Tricycles.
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
              {/* Roxas Blvd */}
              <line x1="72" y1="20" x2="72" y2="420" stroke="#475569" strokeWidth="5" />
              {/* Taft Ave / LRT-1 */}
              <line x1="188" y1="70" x2="188" y2="415" stroke="#22c55e" strokeWidth="4" strokeDasharray="6 3" />
              {/* España Blvd */}
              <line x1="150" y1="56" x2="435" y2="56" stroke={progress.weather === 'typhoon' ? '#38bdf8' : '#64748b'} strokeWidth="6" />
              {/* Recto Ave */}
              <line x1="72" y1="76" x2="435" y2="76" stroke="#475569" strokeWidth="5" />
              {/* Gil Puyat / Ayala */}
              <line x1="72" y1="272" x2="535" y2="272" stroke="#475569" strokeWidth="5" />
              {/* EDSA Highway */}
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
                const isMission = lm.id === missionLmId;
                return (
                  <g key={lm.id}>
                    {isMission && (
                      <circle
                        cx={mx}
                        cy={my}
                        r="11"
                        fill="none"
                        stroke="#facc15"
                        strokeWidth="2"
                      />
                    )}
                    <rect
                      x={mx - 4}
                      y={my - 4}
                      width="8"
                      height="8"
                      fill={isMission ? '#facc15' : isOnRoute ? selectedRoute.color : '#94a3b8'}
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                    <text
                      x={mx}
                      y={my - 8}
                      textAnchor="middle"
                      fill={isMission ? '#fef08a' : isOnRoute ? '#ffffff' : '#cbd5e1'}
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
              <span>Green Dot: You · Yellow Ring: Active Mission</span>
              <span>Cash Available: ₱{Math.round(progress.cash)}</span>
            </div>
          </div>

          {/* Transit Route Selector & Stop Boarding Panel */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div>
              <h3 className="font-pixel text-xs text-amber-300 mb-2">
                01. Select Jeepney / LRT-1 / TODA Route
              </h3>
              <div className="flex flex-col gap-1.5">
                {TRANSIT_ROUTES.map((r) => {
                  const active = r.id === selectedRoute.id;
                  const info = calculateTransitTrip(r, progress.hour, progress.weather);
                  const servesMission = missionLmId !== null && r.stops.includes(missionLmId);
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
                          {r.name} {servesMission ? '★' : ''}
                        </span>
                        <span className="font-mono-num text-xs text-amber-300 shrink-0">
                          ₱{info.farePhp} · {info.travelMinutes}m
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-700 pt-3 flex-1 flex flex-col">
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="font-pixel text-xs text-sky-300">
                  02. Board to Destination Stop
                </h3>
                <span className="font-mono-num text-[11px] text-slate-300">
                  Student Fare ₱{tripInfo.farePhp} · Est. {tripInfo.travelMinutes} mins
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                {selectedRoute.stops.map((stopId) => {
                  const lm = getLandmarkById(stopId);
                  const canAfford = progress.cash >= tripInfo.farePhp;
                  const isMission = lm.id === missionLmId;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBoardTransit(selectedRoute, lm)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 border-2 text-left transition-colors ${
                        canAfford
                          ? 'bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer'
                          : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {lm.name} {isMission ? '★ Mission' : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {lm.services.join(' · ')}
                        </div>
                      </div>
                      <span className="font-pixel text-[10px] text-amber-300 shrink-0">
                        {canAfford ? `RIDE ₱${tripInfo.farePhp}` : 'LOW ₱'}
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
