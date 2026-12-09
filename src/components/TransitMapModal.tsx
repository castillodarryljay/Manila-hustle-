import React, { useEffect, useRef, useState } from 'react';
import {
  LANDMARKS,
  TILE_SIZE,
  TRANSIT_ROUTES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getLandmarkById,
} from '../game/manilaMap';
import {
  SCHOOL_COLS,
  SCHOOL_GRID,
  SCHOOL_HEIGHT,
  SCHOOL_ROWS,
  SCHOOL_WIDTH,
  SCHOOL_ZONES,
  STILE_CANTEEN,
  STILE_CLASSROOM,
  STILE_COURT,
  STILE_COURTYARD,
  STILE_FENCE,
  STILE_GRASS,
  STILE_LIBRARY,
  STILE_PROP_SOLID,
  STILE_REGISTRAR,
  STILE_WALL,
} from '../game/schoolMap';
import {
  getInteriorMap,
  InteriorMapDef,
  ITILE_ACCENT,
  ITILE_FENCE,
  ITILE_OUTDOOR,
  ITILE_PROP,
  ITILE_WALL,
  ITILE_WATER,
} from '../game/interiorMaps';
import {
  calculateTransitTrip,
  canBoardTransitFromPosition,
  computeMetroCongestion,
  congestionToLabel,
} from '../game/simulation';
import { getDailyStoryForDay, STORY_QUESTS } from '../game/storyData';
import {
  ActiveMapId,
  Landmark,
  NpcEntity,
  StudentProgressState,
  TransitRoute,
} from '../game/types';

interface TransitMapModalProps {
  activeMap: ActiveMapId;
  activeInteriorId: string | null;
  progress: StudentProgressState;
  playerX: number;
  playerY: number;
  playerFacingX: number;
  playerFacingY: number;
  schoolNpcs: NpcEntity[];
  interiorNpcs: NpcEntity[];
  onBoardTransit: (route: TransitRoute, destination: Landmark) => void;
  onExitInterior: () => void;
  onClose: () => void;
}

interface FloorplanZoneItem {
  id: string;
  name: string;
  shortName: string;
  roomLabel: string;
  interactX: number;
  interactY: number;
  color: string;
  description: string;
  isExit: boolean;
}

export const TransitMapModal: React.FC<TransitMapModalProps> = ({
  activeMap,
  activeInteriorId,
  progress,
  playerX,
  playerY,
  playerFacingX,
  playerFacingY,
  schoolNpcs,
  interiorNpcs,
  onBoardTransit,
  onExitInterior,
  onClose,
}) => {
  const isInsideBuilding = activeMap === 'school' || activeMap === 'interior';
  const interiorDef: InteriorMapDef | null =
    activeMap === 'interior' && activeInteriorId ? getInteriorMap(activeInteriorId) : null;

  // Automatically default to the Building / School Floorplan whenever player is inside!
  const [viewMode, setViewMode] = useState<'local' | 'manila'>(
    isInsideBuilding ? 'local' : 'manila'
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const floorCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setViewMode(isInsideBuilding ? 'local' : 'manila');
    setSelectedZoneId(null);
  }, [isInsideBuilding, activeMap, activeInteriorId]);

  const activeQuest = STORY_QUESTS[progress.storyIndex];
  const questLmId = activeQuest?.targetLandmarkId ?? null;
  const hustleLmId = progress.activeHustle?.dropoffLandmarkId ?? null;
  const dailyStory = getDailyStoryForDay(progress.day);
  const dailyStoryLmId = progress.dailyCaps.dailyStoryCompletedToday
    ? null
    : dailyStory.targetLandmarkId;

  const currentLandmarkId =
    activeMap === 'school' ? 'ubelt_campus' : activeInteriorId ?? null;

  const hasQuestInside = Boolean(currentLandmarkId && questLmId === currentLandmarkId);
  const hasHustleInside = Boolean(currentLandmarkId && hustleLmId === currentLandmarkId);
  const hasDailyInside = Boolean(currentLandmarkId && dailyStoryLmId === currentLandmarkId);

  const localZones: FloorplanZoneItem[] =
    activeMap === 'school'
      ? SCHOOL_ZONES.map((z) => ({
          id: z.id,
          name: z.name,
          shortName: z.shortName,
          roomLabel: z.roomLabel,
          interactX: z.interactX,
          interactY: z.interactY,
          color: z.color,
          description: z.description,
          isExit: z.actionKind === 'exit_gate',
        }))
      : interiorDef
      ? interiorDef.zones.map((z) => ({
          id: z.id,
          name: z.name,
          shortName: z.shortName,
          roomLabel: z.roomLabel,
          interactX: z.interactX,
          interactY: z.interactY,
          color: z.color,
          description: z.description,
          isExit: z.actionKind === 'exit_door',
        }))
      : [];

  const localNpcs: NpcEntity[] =
    activeMap === 'school' ? schoolNpcs : activeMap === 'interior' ? interiorNpcs : [];

  // Render high-resolution true-to-scale Campus / Establishment Floorplan Canvas
  useEffect(() => {
    if (viewMode !== 'local' || !isInsideBuilding) return;
    const canvas = floorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    const pad = 16;
    const drawW = W - pad * 2;
    const drawH = H - pad * 2;

    if (activeMap === 'school') {
      const scale = Math.min(drawW / SCHOOL_COLS, drawH / SCHOOL_ROWS);
      const mapW = SCHOOL_COLS * scale;
      const mapH = SCHOOL_ROWS * scale;
      const ox = (W - mapW) * 0.5;
      const oy = (H - mapH) * 0.5;

      // Draw every tile of the 56x46 U-Belt Campus grid
      for (let y = 0; y < SCHOOL_ROWS; y++) {
        for (let x = 0; x < SCHOOL_COLS; x++) {
          const tile = SCHOOL_GRID[y * SCHOOL_COLS + x];
          switch (tile) {
            case STILE_WALL:
              ctx.fillStyle = '#7f1d1d';
              break;
            case STILE_FENCE:
              ctx.fillStyle = '#475569';
              break;
            case STILE_COURTYARD:
              ctx.fillStyle = '#94a3b8';
              break;
            case STILE_GRASS:
              ctx.fillStyle = '#15803d';
              break;
            case STILE_CLASSROOM:
              ctx.fillStyle = '#0369a1';
              break;
            case STILE_REGISTRAR:
              ctx.fillStyle = '#b45309';
              break;
            case STILE_LIBRARY:
              ctx.fillStyle = '#6d28d9';
              break;
            case STILE_CANTEEN:
              ctx.fillStyle = '#c2410c';
              break;
            case STILE_COURT:
              ctx.fillStyle = '#1d4ed8';
              break;
            case STILE_PROP_SOLID:
              ctx.fillStyle = '#1e293b';
              break;
            default:
              ctx.fillStyle = '#cbd5e1'; // Covered breezeways
          }
          ctx.fillRect(
            Math.floor(ox + x * scale),
            Math.floor(oy + y * scale),
            Math.ceil(scale),
            Math.ceil(scale)
          );
        }
      }

      // Subtle architectural blueprint border
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox, oy, mapW, mapH);

      // Campus zone pins & labels
      for (const z of localZones) {
        const zx = ox + (z.interactX / SCHOOL_WIDTH) * mapW;
        const zy = oy + (z.interactY / SCHOOL_HEIGHT) * mapH;
        const isSelected = selectedZoneId === z.id;

        if (isSelected) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(zx, zy, 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (hasQuestInside && !z.isExit) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(zx, zy, 10, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = z.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(zx, zy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp readable pill label
        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        const label = z.roomLabel;
        const tw = ctx.measureText(label).width;
        const lx = Math.max(ox + 4, Math.min(ox + mapW - tw - 12, zx - tw * 0.5 - 4));
        const ly = zy < oy + 32 ? zy + 12 : zy - 26;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(lx, ly, tw + 8, 16);
        ctx.strokeStyle = isSelected ? '#facc15' : z.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(lx, ly, tw + 8, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(label, lx + 4, ly + 12);
      }

      // Live Campus NPCs
      for (const npc of localNpcs) {
        const nx = ox + (npc.x / SCHOOL_WIDTH) * mapW;
        const ny = oy + (npc.y / SCHOOL_HEIGHT) * mapH;
        ctx.fillStyle = npc.romanceId ? '#f472b6' : '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(nx, ny, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Player position + facing arrow
      const px = ox + (playerX / SCHOOL_WIDTH) * mapW;
      const py = oy + (playerY / SCHOOL_HEIGHT) * mapH;
      drawPlayerPin(ctx, px, py, playerFacingX, playerFacingY);
    } else if (interiorDef) {
      const scale = Math.min(drawW / interiorDef.cols, drawH / interiorDef.rows);
      const mapW = interiorDef.cols * scale;
      const mapH = interiorDef.rows * scale;
      const ox = (W - mapW) * 0.5;
      const oy = (H - mapH) * 0.5;

      // Draw every tile of the establishment's floorplan
      for (let y = 0; y < interiorDef.rows; y++) {
        for (let x = 0; x < interiorDef.cols; x++) {
          const tile = interiorDef.grid[y * interiorDef.cols + x];
          switch (tile) {
            case ITILE_WALL:
              ctx.fillStyle = interiorDef.trimColor;
              break;
            case ITILE_FENCE:
              ctx.fillStyle = '#475569';
              break;
            case ITILE_PROP:
              ctx.fillStyle = '#334155';
              break;
            case ITILE_OUTDOOR:
              ctx.fillStyle = '#15803d';
              break;
            case ITILE_WATER:
              ctx.fillStyle = '#0284c7';
              break;
            case ITILE_ACCENT:
              ctx.fillStyle = interiorDef.accentColor;
              break;
            default:
              ctx.fillStyle = interiorDef.floorColor;
          }
          ctx.fillRect(
            Math.floor(ox + x * scale),
            Math.floor(oy + y * scale),
            Math.ceil(scale),
            Math.ceil(scale)
          );
        }
      }

      // Draw detailed furniture / prop footprints cleanly
      for (const prop of interiorDef.props) {
        ctx.fillStyle = prop.color;
        ctx.fillRect(
          ox + prop.tx * scale + 1,
          oy + prop.ty * scale + 1,
          Math.max(4, prop.w * scale - 2),
          Math.max(4, prop.h * scale - 2)
        );
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          ox + prop.tx * scale + 1,
          oy + prop.ty * scale + 1,
          Math.max(4, prop.w * scale - 2),
          Math.max(4, prop.h * scale - 2)
        );
      }

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox, oy, mapW, mapH);

      // Station markers & labels
      for (const z of localZones) {
        const zx = ox + (z.interactX / interiorDef.widthPx) * mapW;
        const zy = oy + (z.interactY / interiorDef.heightPx) * mapH;
        const isSelected = selectedZoneId === z.id;

        if (isSelected) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(zx, zy, 15, 0, Math.PI * 2);
          ctx.stroke();
        }

        if ((hasQuestInside || hasHustleInside || hasDailyInside) && !z.isExit) {
          ctx.strokeStyle = hasQuestInside
            ? '#facc15'
            : hasHustleInside
            ? '#22d3ee'
            : '#34d399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(zx, zy, 11, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = z.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(zx, zy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        const label = z.roomLabel;
        const tw = ctx.measureText(label).width;
        const lx = Math.max(ox + 4, Math.min(ox + mapW - tw - 12, zx - tw * 0.5 - 4));
        const ly = zy < oy + 32 ? zy + 12 : zy - 26;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(lx, ly, tw + 8, 16);
        ctx.strokeStyle = isSelected ? '#facc15' : z.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(lx, ly, tw + 8, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(label, lx + 4, ly + 12);
      }

      // Live Interior NPCs
      for (const npc of localNpcs) {
        const nx = ox + (npc.x / interiorDef.widthPx) * mapW;
        const ny = oy + (npc.y / interiorDef.heightPx) * mapH;
        ctx.fillStyle = npc.romanceId ? '#f472b6' : '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const px = ox + (playerX / interiorDef.widthPx) * mapW;
      const py = oy + (playerY / interiorDef.heightPx) * mapH;
      drawPlayerPin(ctx, px, py, playerFacingX, playerFacingY);
    }
  }, [
    viewMode,
    isInsideBuilding,
    activeMap,
    interiorDef,
    localZones,
    localNpcs,
    playerX,
    playerY,
    playerFacingX,
    playerFacingY,
    selectedZoneId,
    hasQuestInside,
    hasHustleInside,
    hasDailyInside,
  ]);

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

  const localTitle =
    activeMap === 'school'
      ? 'U-Belt State University · Campus Floorplan'
      : interiorDef
      ? `${interiorDef.name} · Interior Floorplan`
      : 'Building Floorplan';

  const localSubtitle =
    activeMap === 'school'
      ? '168m × 138m True-Scale Campus · Room 201, Registrar, Library, Canteen & Basketball Court'
      : interiorDef
      ? interiorDef.subtitle
      : '';

  const localTabLabel =
    activeMap === 'school'
      ? 'School Map'
      : interiorDef
      ? `${interiorDef.shortName} Map`
      : 'Interior Map';

  // When peeking at Metro Manila map while inside a building, show player marker at the building's exterior coordinates!
  const exteriorBuildingLm = currentLandmarkId ? getLandmarkById(currentLandmarkId) : null;
  const manilaPlayerX = isInsideBuilding && exteriorBuildingLm ? exteriorBuildingLm.interactX : playerX;
  const manilaPlayerY = isInsideBuilding && exteriorBuildingLm ? exteriorBuildingLm.interactY : playerY;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-4 md:p-5 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transit-map-title"
        className="pixel-panel w-full max-w-5xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-3 sm:p-5 md:p-6 flex flex-col gap-3 sm:gap-4"
      >
        {/* Header + Dynamic Tab Switcher when inside a School or Establishment */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-700 pb-3">
          <div className="min-w-0">
            <h2
              id="transit-map-title"
              className={`font-pixel text-xs sm:text-sm md:text-base leading-snug ${
                viewMode === 'local' ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {viewMode === 'local' && isInsideBuilding
                ? localTitle
                : 'NCR Geographic Map & Local Transit Navigator'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-snug">
              {viewMode === 'local' && isInsideBuilding
                ? localSubtitle
                : 'Walk or drive near a route stop to board Jeepneys, LRT-1, or TODA Tricycles (no global teleport).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {isInsideBuilding && (
              <>
                <button
                  type="button"
                  onClick={() => setViewMode('local')}
                  className={`pixel-btn font-pixel text-[10px] sm:text-[11px] px-2.5 sm:px-3 py-1.5 cursor-pointer whitespace-nowrap ${
                    viewMode === 'local'
                      ? 'bg-emerald-600 text-white border-emerald-300'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-600'
                  }`}
                >
                  {localTabLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('manila')}
                  className={`pixel-btn font-pixel text-[10px] sm:text-[11px] px-2.5 sm:px-3 py-1.5 cursor-pointer whitespace-nowrap ${
                    viewMode === 'manila'
                      ? 'bg-amber-500 text-slate-950 border-amber-200'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-600'
                  }`}
                >
                  Metro Manila
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onExitInterior();
                  }}
                  className="pixel-btn bg-slate-900 hover:bg-amber-950/60 text-amber-200 border-amber-500/70 font-pixel text-[10px] sm:text-[11px] px-2.5 sm:px-3 py-1.5 cursor-pointer whitespace-nowrap"
                >
                  Exit Building
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-[10px] sm:text-xs px-3 py-1.5 cursor-pointer whitespace-nowrap"
            >
              Close [M]
            </button>
          </div>
        </div>

        {/* ===================================================== */}
        {/* VIEW 1: DEDICATED SCHOOL / ESTABLISHMENT FLOORPLAN    */}
        {/* ===================================================== */}
        {viewMode === 'local' && isInsideBuilding ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            {/* Floorplan Blueprint Canvas */}
            <div className="lg:col-span-7 bg-[#0b1322] border-2 border-slate-700 p-2 sm:p-2.5 flex flex-col gap-2">
              <canvas
                ref={floorCanvasRef}
                width={560}
                height={440}
                aria-label={localTitle}
                className="w-full h-auto block bg-[#0f172a]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-300 px-1">
                <span>Green Arrow: You · Colored Pins: Stations · Blue/Pink: People</span>
                <span className="font-mono-num text-amber-300">
                  Cash: ₱{Math.round(progress.cash)}
                </span>
              </div>
            </div>

            {/* Interactive Room & Station Directory + People Inside */}
            <div className="lg:col-span-5 flex flex-col gap-3 min-w-0">
              {(hasQuestInside || hasHustleInside || hasDailyInside) && (
                <div className="flex flex-col gap-1.5">
                  {hasQuestInside && activeQuest && (
                    <div className="bg-amber-950/60 border border-amber-400 px-3 py-2 text-xs text-amber-100">
                      <div className="font-pixel text-[10px] text-amber-300">
                        ★ ACTIVE MISSION INSIDE
                      </div>
                      <div className="font-semibold mt-0.5">{activeQuest.title}</div>
                      <div className="text-[11px] text-amber-200/90 mt-0.5">
                        Walk to any interactive station inside and press [E] to run this mission!
                      </div>
                    </div>
                  )}
                  {hasHustleInside && progress.activeHustle && (
                    <div className="bg-cyan-950/60 border border-cyan-400 px-3 py-2 text-xs text-cyan-100">
                      <div className="font-pixel text-[10px] text-cyan-300">
                        ★ SIDE HUSTLE DELIVERY READY
                      </div>
                      <div className="font-semibold mt-0.5">
                        {progress.activeHustle.cargoLabel} (+₱{progress.activeHustle.payPhp})
                      </div>
                    </div>
                  )}
                  {hasDailyInside && (
                    <div className="bg-emerald-950/60 border border-emerald-400 px-3 py-2 text-xs text-emerald-100">
                      <div className="font-pixel text-[10px] text-emerald-300">
                        ★ DAY {progress.day} UNIQUE STORY INSIDE
                      </div>
                      <div className="font-semibold mt-0.5">{dailyStory.title}</div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <h3 className="font-pixel text-xs text-emerald-300 mb-2">
                  Rooms &amp; Stations ({localZones.length})
                </h3>
                <div className="flex flex-col gap-1.5">
                  {localZones.map((z) => {
                    const distM = Math.round(
                      Math.hypot(z.interactX - playerX, z.interactY - playerY) /
                        (TILE_SIZE / 3)
                    );
                    const isSelected = selectedZoneId === z.id;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setSelectedZoneId(isSelected ? null : z.id)}
                        className={`text-left px-3 py-2 border-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-900/90 border-slate-700 hover:border-slate-500 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 shrink-0 border border-slate-950"
                              style={{ backgroundColor: z.color }}
                            />
                            <span className="text-xs font-semibold truncate">{z.name}</span>
                          </div>
                          <span className="font-mono-num text-[11px] text-sky-300 shrink-0">
                            {distM <= 4 ? 'RIGHT HERE' : `${distM}m`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {z.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {localNpcs.length > 0 && (
                <div className="border-t border-slate-700 pt-2.5">
                  <h3 className="font-pixel text-[11px] text-sky-300 mb-1.5">
                    People Inside ({localNpcs.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {localNpcs.map((npc) => (
                      <div
                        key={npc.id}
                        className="bg-slate-900/90 border border-slate-700 px-2 py-1 text-[11px] text-slate-200 flex items-center gap-1.5"
                      >
                        <span
                          className="w-2 h-2 shrink-0"
                          style={{
                            backgroundColor: npc.romanceId ? '#f472b6' : '#38bdf8',
                          }}
                        />
                        <span className="font-semibold">{npc.name}</span>
                        <span className="text-slate-400 text-[10px]">· {npc.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ===================================================== */
          /* VIEW 2: METRO MANILA NCR GEOGRAPHIC & TRANSIT MAP     */
          /* ===================================================== */
          <>
            {isInsideBuilding && (
              <div className="bg-sky-950/50 border border-sky-500/70 px-3 py-2 text-xs text-sky-100">
                You are currently inside <strong>{activeMap === 'school' ? 'U-Belt State University' : interiorDef?.name}</strong>. Step outside to Metro Manila to board Jeepney, LRT-1, or TODA transit.
              </div>
            )}

            {/* Live Metropolitan Congestion Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num text-xs">
              {corridorStats.map((c) => (
                <div
                  key={c.label}
                  className="bg-slate-900/90 border border-slate-700 px-2.5 sm:px-3 py-2 flex items-center justify-between gap-1"
                >
                  <span className="text-slate-300 truncate">{c.label}</span>
                  <span className={`font-bold shrink-0 ${getCongColor(c.val)}`}>
                    {congestionToLabel(c.val)} ({Math.round(c.val * 100)}%)
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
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
                  <line
                    x1="188"
                    y1="70"
                    x2="188"
                    y2="415"
                    stroke="#22c55e"
                    strokeWidth="4"
                    strokeDasharray="6 3"
                  />
                  <line
                    x1="150"
                    y1="56"
                    x2="435"
                    y2="56"
                    stroke={progress.weather === 'typhoon' ? '#38bdf8' : '#64748b'}
                    strokeWidth="6"
                  />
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
                    const isDaily = lm.id === dailyStoryLmId;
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
                        {isDaily && (
                          <circle
                            cx={mx}
                            cy={my}
                            r="16"
                            fill="none"
                            stroke="#34d399"
                            strokeWidth="1.5"
                            strokeDasharray="3 2"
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
                              : isDaily
                              ? '#34d399'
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
                          fill={
                            isQuest
                              ? '#fef08a'
                              : isHustle
                              ? '#67e8f9'
                              : isDaily
                              ? '#6ee7b7'
                              : isOnRoute
                              ? '#ffffff'
                              : '#cbd5e1'
                          }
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
                    cx={(manilaPlayerX / WORLD_WIDTH) * 560}
                    cy={(manilaPlayerY / WORLD_HEIGHT) * 440}
                    r="6"
                    fill="#22c55e"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </svg>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-300 px-1">
                  <span>Green: You · Yellow: Quest · Cyan: Hustle · Mint: Day Story</span>
                  <span className="font-mono-num text-amber-300">Cash: ₱{Math.round(progress.cash)}</span>
                </div>
              </div>

              {/* Transit Route Selector & Proximity-Checked Stop Boarding Panel */}
              <div className="lg:col-span-5 flex flex-col gap-3 min-w-0">
                <div>
                  <h3 className="font-pixel text-xs text-amber-300 mb-2">
                    01. Select Jeepney / LRT-1 / TODA Route
                  </h3>
                  <div className="flex flex-col gap-1.5">
                    {TRANSIT_ROUTES.map((r) => {
                      const active = r.id === selectedRoute.id;
                      const info = calculateTransitTrip(r, progress.hour, progress.weather);
                      const prox = canBoardTransitFromPosition(r, manilaPlayerX, manilaPlayerY);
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
                            {isInsideBuilding ? (
                              <span className="text-slate-400">
                                Step outside first to board from nearest stop ({prox.nearestStopName})
                              </span>
                            ) : prox.ok ? (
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
                  <div className="flex flex-wrap items-baseline justify-between gap-1 mb-1.5">
                    <h3 className="font-pixel text-xs text-sky-300">
                      02. Board to Destination Stop
                    </h3>
                    <span className="font-mono-num text-[11px] text-slate-300">
                      ₱{tripInfo.farePhp} · -{tripInfo.energyCost} ENG · {tripInfo.travelMinutes}m
                    </span>
                  </div>

                  {!isInsideBuilding && !proximity.ok && (
                    <div className="mb-2 px-3 py-2 bg-amber-950/50 border border-amber-500/70 text-[11px] text-amber-200">
                      Walk or drive within 40m of <strong>{proximity.nearestStopName}</strong> stop ({proximity.distanceM}m away) to board this route.
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    {selectedRoute.stops.map((stopId) => {
                      const lm = getLandmarkById(stopId);
                      const distToThisStop = Math.hypot(
                        lm.interactX - manilaPlayerX,
                        lm.interactY - manilaPlayerY
                      );
                      const alreadyHere = distToThisStop < 90;
                      const canBoard =
                        !isInsideBuilding &&
                        proximity.ok &&
                        !alreadyHere &&
                        progress.cash >= tripInfo.farePhp;
                      const isQuest = lm.id === questLmId;
                      const isHustle = lm.id === hustleLmId;
                      const isDaily = lm.id === dailyStoryLmId;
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
                              {lm.name}{' '}
                              {isQuest
                                ? '★ Quest'
                                : isHustle
                                ? '◆ Hustle'
                                : isDaily
                                ? '✦ Day Story'
                                : ''}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {lm.services.join(' · ')}
                            </div>
                          </div>
                          <span className="font-pixel text-[10px] text-amber-300 shrink-0">
                            {isInsideBuilding
                              ? 'OUTSIDE'
                              : alreadyHere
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
          </>
        )}
      </div>
    </div>
  );
};

function drawPlayerPin(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  facingX: number,
  facingY: number
): void {
  const angle = Math.atan2(facingY || -1, facingX || 0);
  ctx.save();
  ctx.translate(px, py);

  // Pulsing outer ring
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.stroke();

  // Directional arrow showing where the player is looking
  ctx.rotate(angle);
  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
