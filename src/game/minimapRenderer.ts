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
import { STORY_QUESTS } from './storyData';
import { StudentProgressState } from './types';
import { WorldSimulation } from './worldEngine';

export class MinimapRenderer {
  private baseCanvas: HTMLCanvasElement;

  constructor(width = 140, height = 110) {
    this.baseCanvas = document.createElement('canvas');
    this.baseCanvas.width = width;
    this.baseCanvas.height = height;
    this.bakeBase(width, height);
  }

  private bakeBase(w: number, h: number): void {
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
        ctx.fillRect(
          Math.floor(x * cw),
          Math.floor(y * ch),
          Math.ceil(cw),
          Math.ceil(ch)
        );
      }
    }

    // Highlight landmark roofs on radar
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

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: WorldSimulation,
    progress: StudentProgressState
  ): void {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.baseCanvas, 0, 0, w, h);

    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;

    for (const v of world.vehicles) {
      ctx.fillStyle = v.kind === 'jeepney' ? '#f59e0b' : '#cbd5e1';
      ctx.fillRect(v.x * sx - 1, v.y * sy - 1, 2, 2);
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
