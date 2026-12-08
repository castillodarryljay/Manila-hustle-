import { TILE_SIZE } from './manilaMap';

/**
 * Shared True-to-Human 3D Architectural Scale Constants
 * Reference: Filipino university student height = 1.70m
 * 1 map tile (24 world px) = 3.0m in 3D space:
 * - 1-tile sidewalk = 3.0m wide
 * - 3-tile Manila avenue (España / Recto / Taft) = 9.0m wide
 * - 5-tile EDSA highway = 15.0m wide
 * - Sarao Jeepney = 5.60m L x 2.16m W x 2.38m H (visibly taller than a 1.70m human!)
 */
export const WORLD_SCALE = 1 / 8; // 24px tile -> 3.0m
export const TILE_M = TILE_SIZE * WORLD_SCALE; // 3.0m

export const HUMAN_HEIGHT_M = 1.7;
export const HUMAN_EYE_HEIGHT_M = 1.54;

export const VEHICLE_DIMENSIONS_M = {
  jeepney: { length: 5.6, width: 2.16, height: 2.38, wheelRadius: 0.44 },
  uv_express: { length: 4.9, width: 1.96, height: 2.12, wheelRadius: 0.4 },
  taxi: { length: 4.45, width: 1.86, height: 1.58, wheelRadius: 0.38 },
  tricycle: { length: 2.75, width: 1.9, height: 1.86, wheelRadius: 0.34 },
  motorbike: { length: 2.15, width: 0.78, height: 1.18, wheelRadius: 0.34 },
} as const;
