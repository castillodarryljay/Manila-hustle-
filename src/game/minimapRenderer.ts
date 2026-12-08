import {
  LANDMARKS,
  MANILA_GRID,
  MAP_COLS,
  MAP_ROWS,
  TILE_BRIDGE,
  TILE_BUILDING,
  TILE_FLOOD_ROAD,
  TILE_GRASS,
  TILE_LRT_TRACK,
  TILE_ROAD,
  TILE_ROAD_HIGHWAY,
  TILE_SAND_WALK,
  TILE_TREE,
  TILE_WATER,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getLandmarkById,
} from './manilaMap';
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
} from './schoolMap';
import {
  getInteriorMap,
  InteriorMapDef,
  ITILE_ACCENT,
  ITILE_FENCE,
  ITILE_OUTDOOR,
  ITILE_PROP,
  ITILE_WALL,
  ITILE_WATER,
} from './interiorMaps';
import { STORY_QUESTS } from './storyData';
import { StudentProgressState } from './types';
import { WorldSimulation } from './worldEngine';

export class MinimapRenderer {
  private baseCanvas: HTMLCanvasElement;
  private schoolCanvas: HTMLCanvasElement;
  private interiorCanvases = new Map<string, HTMLCanvasElement>();
  private readonly mapW: number;
  private readonly mapH: number;

  constructor(width = 140, height = 110) {
    this.mapW = width;
    this.mapH = height;
    this.baseCanvas = document.createElement('canvas');
    this.baseCanvas.width = width;
    this.baseCanvas.height = height;
    this.bakeManilaBase(width, height);

    this.schoolCanvas = document.createElement('canvas');
    this.schoolCanvas.width = width;
    this.schoolCanvas.height = height;
    this.bakeSchoolBase(width, height);
  }

  private getInteriorCanvas(def: InteriorMapDef): HTMLCanvasElement {
    const cached = this.interiorCanvases.get(def.landmarkId);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = this.mapW;
    canvas.height = this.mapH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      const cw = this.mapW / def.cols;
      const ch = this.mapH / def.rows;
      for (let y = 0; y < def.rows; y++) {
        for (let x = 0; x < def.cols; x++) {
          const tile = def.grid[y * def.cols + x];
          switch (tile) {
            case ITILE_WALL:
              ctx.fillStyle = def.trimColor;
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
              ctx.fillStyle = def.accentColor;
              break;
            default:
              ctx.fillStyle = def.floorColor;
          }
          ctx.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch));
        }
      }
    }
    this.interiorCanvases.set(def.landmarkId, canvas);
    return canvas;
  }

  private bakeManilaBase(w: number, h: number): void {
    const ctx = this.baseCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const cw = w / MAP_COLS;
    const ch = h / MAP_ROWS;

    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const tile = MANILA_GRID[y * MAP_COLS + x];
        switch (tile) {
          case TILE_WATER:
            ctx.fillStyle = '#0c4a6e';
            break;
          case TILE_SAND_WALK:
            ctx.fillStyle = '#c2b296';
            break;
          case TILE_GRASS:
          case TILE_TREE:
            ctx.fillStyle = '#1b5e2d';
            break;
          case TILE_ROAD:
          case TILE_FLOOD_ROAD:
          case TILE_LRT_TRACK:
            ctx.fillStyle = '#252b34';
            break;
          case TILE_ROAD_HIGHWAY:
            ctx.fillStyle = '#334155';
            break;
          case TILE_BRIDGE:
            ctx.fillStyle = '#64748b';
            break;
          case TILE_BUILDING:
            ctx.fillStyle = '#475569';
            break;
          default:
            ctx.fillStyle = '#525d6d';
        }
        ctx.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch));
      }
    }

    for (const lm of LANDMARKS) {
      ctx.fillStyle = lm.roofColor;
      ctx.fillRect(
        Math.floor(lm.tileX * cw),
        Math.floor(lm.tileY * ch),
        Math.max(2, Math.ceil(lm.width * cw)),
        Math.max(2, Math.ceil(lm.height * ch))
      );
    }
  }

  private bakeSchoolBase(w: number, h: number): void {
    const ctx = this.schoolCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const cw = w / SCHOOL_COLS;
    const ch = h / SCHOOL_ROWS;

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
          case STILE_PROP_SOLID:
            ctx.fillStyle = '#64748b';
            break;
          case STILE_GRASS:
            ctx.fillStyle = '#15803d';
            break;
          case STILE_COURTYARD:
            ctx.fillStyle = '#94a3b8';
            break;
          case STILE_CLASSROOM:
            ctx.fillStyle = '#0369a1';
            break;
          case STILE_REGISTRAR:
            ctx.fillStyle = '#a16207';
            break;
          case STILE_LIBRARY:
            ctx.fillStyle = '#5b21b6';
            break;
          case STILE_CANTEEN:
            ctx.fillStyle = '#c2410c';
            break;
          case STILE_COURT:
            ctx.fillStyle = '#1d4ed8';
            break;
          default:
            ctx.fillStyle = '#e2e8f0';
        }
        ctx.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch));
      }
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: WorldSimulation,
    progress: StudentProgressState
  ): void {
    ctx.imageSmoothingEnabled = false;

    if (world.activeMap === 'school') {
      ctx.drawImage(this.schoolCanvas, 0, 0, w, h);
      const sx = w / SCHOOL_WIDTH;
      const sy = h / SCHOOL_HEIGHT;

      // Zone markers (Room 201, Registrar, Library, Canteen, Gate)
      for (const z of SCHOOL_ZONES) {
        ctx.fillStyle = z.color;
        ctx.fillRect(z.interactX * sx - 3, z.interactY * sy - 3, 6, 6);
      }

      // Campus human NPCs
      for (const npc of world.schoolNpcs) {
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(npc.x * sx - 1.5, npc.y * sy - 1.5, 3, 3);
      }

      // Student player dot
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(world.player.x * sx - 3, world.player.y * sy - 3, 6, 6);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(world.player.x * sx - 2, world.player.y * sy - 2, 4, 4);
      return;
    }

    if (world.activeMap === 'interior' && world.activeInteriorId) {
      const def = getInteriorMap(world.activeInteriorId);
      if (def) {
        ctx.drawImage(this.getInteriorCanvas(def), 0, 0, w, h);
        const sx = w / def.widthPx;
        const sy = h / def.heightPx;

        for (const z of def.zones) {
          ctx.fillStyle = z.color;
          ctx.fillRect(z.interactX * sx - 3, z.interactY * sy - 3, 6, 6);
        }

        for (const npc of world.interiorNpcs) {
          ctx.fillStyle = '#fda4af';
          ctx.fillRect(npc.x * sx - 2, npc.y * sy - 2, 4, 4);
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(world.player.x * sx - 3, world.player.y * sy - 3, 6, 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(world.player.x * sx - 2, world.player.y * sy - 2, 4, 4);
        return;
      }
    }

    ctx.drawImage(this.baseCanvas, 0, 0, w, h);

    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;

    for (const v of world.vehicles) {
      ctx.fillStyle = v.kind === 'jeepney' ? '#f59e0b' : '#cbd5e1';
      ctx.fillRect(v.x * sx - 1, v.y * sy - 1, 2, 2);
    }

    for (const npc of world.npcs) {
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(npc.x * sx - 1, npc.y * sy - 1, 2, 2);
    }

    const quest = STORY_QUESTS[progress.storyIndex];
    if (quest) {
      const lm = getLandmarkById(quest.targetLandmarkId);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(lm.interactX * sx - 3, lm.interactY * sy - 3, 6, 6);
    }

    if (progress.activeHustle) {
      const dropLm = getLandmarkById(progress.activeHustle.dropoffLandmarkId);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(dropLm.interactX * sx - 3, dropLm.interactY * sy - 3, 6, 6);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(world.player.x * sx - 3, world.player.y * sy - 3, 6, 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(world.player.x * sx - 2, world.player.y * sy - 2, 4, 4);
  }
}
