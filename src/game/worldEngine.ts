import {
  Landmark,
  LrtTrainEntity,
  PlayerEntity,
  RoadCorridorId,
  StudentProgressState,
  TrafficCongestionMap,
  VehicleEntity,
  VehicleKind,
} from './types';
import {
  getCorridorAt,
  isDrivableTile,
  isWorldPointFlooded,
  isWorldPointSolid,
  LANDMARKS,
  MAP_COLS,
  MAP_ROWS,
  PLAYER_SPAWN,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getTileAt,
} from './manilaMap';
import { computeMetroCongestion } from './simulation';
import { audioEngine } from './audio';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  zHeight: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  jumpOrDriftHeld: boolean;
  jumpJustPressed: boolean;
  interactJustPressed: boolean;
  hornJustPressed: boolean;
  camFwdX?: number;
  camFwdY?: number;
}

export interface WorldSimulation {
  player: PlayerEntity;
  vehicles: VehicleEntity[];
  lrtTrain: LrtTrainEntity;
  cameraX: number;
  cameraY: number;
  tourTime: number;
  hitstop: number;
  trauma: number;
  lightningFlash: number;
  particles: Particle[];
  particleCursor: number;
  congestion: TrafficCongestionMap;
  nearbyVehicle: VehicleEntity | null;
  nearbyLandmark: Landmark | null;
  timeAccumulatorSec: number;
  eventCooldownSec: number;
}

const PARTICLE_POOL_SIZE = 200;
const GRAVITY_PX = -420; // crisp arcade gravity (world px/s^2)
const JUMP_VELOCITY_PX = 165;

const JEEPNEY_PALETTES: Array<[string, string, string]> = [
  ['#f59e0b', '#dc2626', 'QUIAPO-ESPANA'],
  ['#2563eb', '#facc15', 'TAFT-V.CRUZ'],
  ['#16a34a', '#fef08a', 'CUBAO-UP'],
  ['#dc2626', '#f8fafc', 'DIVISORIA'],
  ['#9333ea', '#38bdf8', 'PASAY-ROXAS'],
];

function createVehicle(
  id: string,
  kind: VehicleKind,
  tileX: number,
  tileY: number,
  aiAxis: 'h' | 'v',
  aiDir: 1 | -1,
  corridor: RoadCorridorId,
  paletteIdx: number
): VehicleEntity {
  const jeepPal = JEEPNEY_PALETTES[paletteIdx % JEEPNEY_PALETTES.length];
  let primaryColor = jeepPal[0];
  let accentColor = jeepPal[1];
  let signboard = jeepPal[2];
  let maxSpeed = 185;

  if (kind === 'tricycle') {
    primaryColor = paletteIdx % 2 === 0 ? '#0284c7' : '#15803d';
    accentColor = '#fde047';
    signboard = 'TODA';
    maxSpeed = 150;
  } else if (kind === 'taxi') {
    primaryColor = '#f8fafc';
    accentColor = '#f59e0b';
    signboard = 'TAXI';
    maxSpeed = 215;
  } else if (kind === 'uv_express') {
    primaryColor = '#e2e8f0';
    accentColor = '#1d4ed8';
    signboard = 'UV-FX';
    maxSpeed = 200;
  } else if (kind === 'motorbike') {
    primaryColor = '#ef4444';
    accentColor = '#111827';
    signboard = 'MOTO';
    maxSpeed = 235;
  }

  const angle =
    aiAxis === 'h'
      ? aiDir === 1
        ? 0
        : Math.PI
      : aiDir === 1
      ? Math.PI / 2
      : -Math.PI / 2;

  return {
    id,
    kind,
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: tileY * TILE_SIZE + TILE_SIZE / 2,
    vx: 0,
    vy: 0,
    angle,
    speed: 0,
    maxSpeed,
    pitch: 0,
    roll: 0,
    bounceY: 0,
    wheelSpin: 0,
    drifting: false,
    primaryColor,
    accentColor,
    signboard,
    isPlayerDriven: false,
    aiAxis,
    aiDir,
    corridor,
    honkCooldown: 2 + (paletteIdx % 4),
  };
}

export function createInitialWorld(): WorldSimulation {
  const vehicles: VehicleEntity[] = [];

  // Parked starter Sarao Jeepney right outside Sampaloc Dorm on España Blvd!
  vehicles.push(createVehicle('v_starter_jeep', 'jeepney', 65, 11, 'h', -1, 'espana', 0));
  // Parked TODA Tricycle near U-Belt Campus entrance
  vehicles.push(createVehicle('v_starter_trike', 'tricycle', 51, 15, 'h', 1, 'recto', 1));

  // Dynamic AI traffic across Metro Manila's real corridors
  const trafficSpecs: Array<[VehicleKind, number, number, 'h' | 'v', 1 | -1, RoadCorridorId]> = [
    ['jeepney', 36, 11, 'h', 1, 'espana'],
    ['jeepney', 72, 10, 'h', -1, 'espana'],
    ['uv_express', 52, 11, 'h', 1, 'espana'],
    ['tricycle', 45, 10, 'h', -1, 'espana'],
    ['jeepney', 24, 15, 'h', 1, 'recto'],
    ['taxi', 64, 14, 'h', -1, 'recto'],
    ['motorbike', 42, 15, 'h', 1, 'recto'],
    ['jeepney', 38, 22, 'v', 1, 'taft'],
    ['jeepney', 36, 48, 'v', -1, 'taft'],
    ['taxi', 38, 66, 'v', 1, 'taft'],
    ['uv_express', 36, 75, 'v', -1, 'taft'],
    ['taxi', 14, 20, 'v', 1, 'roxas'],
    ['motorbike', 13, 52, 'v', -1, 'roxas'],
    ['uv_express', 14, 70, 'v', 1, 'roxas'],
    ['jeepney', 88, 12, 'v', 1, 'edsa'],
    ['uv_express', 87, 36, 'v', 1, 'edsa'],
    ['taxi', 88, 60, 'v', 1, 'edsa'],
    ['jeepney', 86, 22, 'v', -1, 'edsa'],
    ['uv_express', 85, 50, 'v', -1, 'edsa'],
    ['motorbike', 86, 76, 'v', -1, 'edsa'],
    ['taxi', 26, 54, 'h', 1, 'buendia'],
    ['jeepney', 58, 53, 'h', -1, 'buendia'],
    ['uv_express', 78, 54, 'h', 1, 'buendia'],
    ['tricycle', 30, 75, 'h', 1, 'buendia'],
    ['taxi', 70, 74, 'h', -1, 'buendia'],
  ];

  trafficSpecs.forEach((spec, idx) => {
    vehicles.push(
      createVehicle(`v_ai_${idx}`, spec[0], spec[1], spec[2], spec[3], spec[4], spec[5], idx + 1)
    );
  });

  const particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    zHeight: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    size: 3,
    color: '#ffffff',
  }));

  return {
    player: {
      x: PLAYER_SPAWN.x,
      y: PLAYER_SPAWN.y,
      zHeight: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facingX: 0,
      facingY: 1,
      walkDist: 0,
      squashY: 1,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      inVehicleId: null,
      hitFlash: 0,
    },
    vehicles,
    lrtTrain: {
      x: 37.5 * TILE_SIZE,
      y: 22 * TILE_SIZE,
      dir: 1,
      speed: 220,
    },
    cameraX: PLAYER_SPAWN.x,
    cameraY: PLAYER_SPAWN.y,
    tourTime: 0,
    hitstop: 0,
    trauma: 0,
    lightningFlash: 0,
    particles,
    particleCursor: 0,
    congestion: computeMetroCongestion(7.5, 'clear'),
    nearbyVehicle: null,
    nearbyLandmark: null,
    timeAccumulatorSec: 0,
    eventCooldownSec: 38,
  };
}

export function spawnParticle(
  world: WorldSimulation,
  x: number,
  y: number,
  vx: number,
  vy: number,
  life: number,
  size: number,
  color: string,
  zHeight = 6,
  vz = 20
): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % PARTICLE_POOL_SIZE;
  p.active = true;
  p.x = x;
  p.y = y;
  p.zHeight = zHeight;
  p.vx = vx;
  p.vy = vy;
  p.vz = vz;
  p.life = life;
  p.maxLife = life;
  p.size = size;
  p.color = color;
}

/**
 * Pure vertical jump physics helper (unit-tested!)
 */
export function stepPlayerJumpPhysics(
  player: PlayerEntity,
  jumpJustPressed: boolean,
  dt: number
): boolean {
  let landed = false;

  if (player.zHeight <= 0.01) {
    player.coyoteTimer = 0.1;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (jumpJustPressed) {
    player.jumpBufferTimer = 0.12;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  // Trigger jump if buffered and within coyote window
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vz = JUMP_VELOCITY_PX;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.squashY = 1.24; // takeoff stretch
  }

  // Integrate vertical velocity & gravity
  if (player.zHeight > 0 || player.vz > 0) {
    player.vz += GRAVITY_PX * dt;
    player.zHeight += player.vz * dt;
    if (player.zHeight <= 0) {
      player.zHeight = 0;
      player.vz = 0;
      player.squashY = 0.78; // landing squash
      landed = true;
    }
  }

  // Exponentially damp squashY back to 1.0
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);
  return landed;
}

/**
 * Pure 360° touch-swipe / mouse-drag camera look helper (unit-tested!)
 */
export function applyCameraSwipeDelta(
  yaw: number,
  pitch: number,
  deltaX: number,
  deltaY: number,
  minPitch = -0.35,
  maxPitch = 0.55,
  sensitivity = 0.0065
): { yaw: number; pitch: number } {
  let nextYaw = yaw + deltaX * sensitivity;
  while (nextYaw > Math.PI) nextYaw -= Math.PI * 2;
  while (nextYaw < -Math.PI) nextYaw += Math.PI * 2;
  const nextPitch = Math.max(minPitch, Math.min(maxPitch, pitch + deltaY * sensitivity * 0.75));
  return { yaw: nextYaw, pitch: nextPitch };
}

/**
 * Projects screen-space WASD / D-pad input onto world XZ using the active camera's forward vector (unit-tested!)
 */
export function projectInputByCamera(
  rawFwd: number,
  rawRight: number,
  camFwdX: number,
  camFwdY: number
): { ix: number; iy: number } {
  const mag = Math.hypot(camFwdX, camFwdY) || 1;
  const cfx = camFwdX / mag;
  const cfy = camFwdY / mag;
  const crx = -cfy;
  const cry = cfx;
  return {
    ix: cfx * rawFwd + crx * rawRight,
    iy: cfy * rawFwd + cry * rawRight,
  };
}

/**
 * Pure rigid-body arcade vehicle physics with lateral grip, handbrake drift & suspension pitch/roll (unit-tested!)
 */
export function stepVehicleDrivePhysics(
  v: VehicleEntity,
  ix: number,
  iy: number,
  driftHeld: boolean,
  flooded: boolean,
  dt: number
): { hitWall: boolean; angularDelta: number } {
  const maxSpd = v.maxSpeed * (flooded ? 0.52 : 1.08);
  const prevSpeed = v.speed;
  let angularDelta = 0;

  if (ix !== 0 || iy !== 0) {
    const desiredAngle = Math.atan2(iy, ix);
    let diff = desiredAngle - v.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    // Handbrake drift lets you whip the nose faster while maintaining lateral slide momentum!
    const steerRate = driftHeld ? 9.5 : 7.0;
    const stepAng = diff * Math.min(1, dt * steerRate);
    v.angle += stepAng;
    angularDelta = stepAng / Math.max(dt, 0.001);

    const accel = driftHeld ? 180 : 320;
    const forwardX = Math.cos(v.angle);
    const forwardY = Math.sin(v.angle);
    v.vx += forwardX * accel * dt;
    v.vy += forwardY * accel * dt;
  } else {
    // Natural rolling drag
    const drag = Math.exp(-3.2 * dt);
    v.vx *= drag;
    v.vy *= drag;
  }

  // Decompose velocity into forward + lateral components for authentic tire grip / drift!
  const fx = Math.cos(v.angle);
  const fy = Math.sin(v.angle);
  const rx = -fy;
  const ry = fx;

  let fwdSpeed = v.vx * fx + v.vy * fy;
  let latSpeed = v.vx * rx + v.vy * ry;

  // Clamp forward speed
  fwdSpeed = Math.max(-maxSpd * 0.45, Math.min(maxSpd, fwdSpeed));

  // Lateral grip: normal tires kill sideways slide quickly; handbrake drift preserves slip!
  const lateralGrip = driftHeld ? 2.1 : flooded ? 3.5 : 8.5;
  latSpeed *= Math.exp(-lateralGrip * dt);

  v.vx = fx * fwdSpeed + rx * latSpeed;
  v.vy = fy * fwdSpeed + ry * latSpeed;
  v.speed = Math.hypot(v.vx, v.vy);
  v.drifting = driftHeld && v.speed > 75 && Math.abs(latSpeed) > 18;

  // Spin wheels proportional to distance traveled
  v.wheelSpin += fwdSpeed * dt * 0.14;

  // Dynamic 3D suspension pitch (acceleration squats rear, braking dips nose) & cornering roll!
  const accelDelta = (v.speed - prevSpeed) / Math.max(dt, 0.001);
  const targetPitch = Math.max(-0.14, Math.min(0.14, -accelDelta * 0.00035));
  const targetRoll = Math.max(
    -0.22,
    Math.min(0.22, (latSpeed * 0.0032 + angularDelta * 0.015) * (v.speed / maxSpd))
  );
  v.pitch += (targetPitch - v.pitch) * Math.min(1, dt * 10);
  v.roll += (targetRoll - v.roll) * Math.min(1, dt * 10);
  v.bounceY += (0 - v.bounceY) * Math.min(1, dt * 12);

  // Sliding world collision with elastic bounce restitution
  const nextX = v.x + v.vx * dt;
  const nextY = v.y + v.vy * dt;
  let hitWall = false;
  if (!isWorldPointSolid(nextX, v.y, 11)) {
    v.x = nextX;
  } else {
    v.vx *= -0.35;
    hitWall = true;
  }
  if (!isWorldPointSolid(v.x, nextY, 11)) {
    v.y = nextY;
  } else {
    v.vy *= -0.35;
    hitWall = true;
  }

  if (hitWall) {
    v.bounceY = 3.2;
    v.speed = Math.hypot(v.vx, v.vy);
  }

  return { hitWall, angularDelta };
}

export function stepWorldSimulation(
  world: WorldSimulation,
  progress: StudentProgressState,
  input: InputState,
  rawDt: number,
  isTitleTour: boolean,
  onInteractLandmark: (lm: Landmark) => void,
  onAdvanceHours: (hours: number) => void,
  onTriggerDynamicEvent: () => void
): void {
  const dt = Math.min(rawDt, 0.05);

  // Tick particles, hitFlash, camera trauma, and lightning in real dt
  world.trauma = Math.max(0, world.trauma - dt * 2.2);
  world.lightningFlash = Math.max(0, world.lightningFlash - dt * 2.8);
  if (world.player.hitFlash > 0) {
    world.player.hitFlash = Math.max(0, world.player.hitFlash - dt);
  }

  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.zHeight = Math.max(0, p.zHeight + p.vz * dt);
    }
  }

  // Hitstop freeze for tactile collision feedback
  if (world.hitstop > 0) {
    world.hitstop = Math.max(0, world.hitstop - dt);
    return;
  }

  // Update congestion map from live Manila hour & weather
  world.congestion = computeMetroCongestion(progress.hour, progress.weather);

  // 3D Weather rain/typhoon streaks around camera
  if (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') {
    const drops = progress.weather === 'typhoon' ? 5 : 2;
    for (let d = 0; d < drops; d++) {
      spawnParticle(
        world,
        world.cameraX + (Math.random() - 0.5) * 620,
        world.cameraY + (Math.random() - 0.5) * 620,
        progress.weather === 'typhoon' ? -180 : -45,
        progress.weather === 'typhoon' ? 90 : 20,
        0.55,
        2,
        progress.weather === 'typhoon' ? '#bae6fd' : '#93c5fd',
        260 + Math.random() * 80,
        -480
      );
    }
    if (progress.weather === 'typhoon' && Math.random() < dt * 0.14) {
      world.lightningFlash = 0.7;
      if (!isTitleTour) audioEngine.playThunder();
    }
  }

  // Update Elevated LRT-1 Train gliding smoothly down Taft Avenue
  world.lrtTrain.y += world.lrtTrain.dir * world.lrtTrain.speed * dt;
  if (world.lrtTrain.y > 80 * TILE_SIZE) {
    world.lrtTrain.dir = -1;
  } else if (world.lrtTrain.y < 16 * TILE_SIZE) {
    world.lrtTrain.dir = 1;
  }

  // Update AI traffic vehicles
  for (let i = 0; i < world.vehicles.length; i++) {
    const v = world.vehicles[i];
    if (v.isPlayerDriven) continue;

    // Decay residual knockback & suspension bounce
    v.pitch *= Math.exp(-8 * dt);
    v.roll *= Math.exp(-8 * dt);
    v.bounceY *= Math.exp(-10 * dt);
    v.drifting = false;

    if (v.id === 'v_starter_jeep' || v.id === 'v_starter_trike') {
      v.speed *= Math.exp(-6 * dt);
      v.vx *= Math.exp(-6 * dt);
      v.vy *= Math.exp(-6 * dt);
      continue;
    }

    const corridorCong = world.congestion[v.corridor];
    const flooded =
      (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') &&
      isWorldPointFlooded(v.x, v.y);
    const targetSpeed =
      v.maxSpeed * (1 - corridorCong * 0.68) * (flooded ? 0.45 : 1) * 0.58;

    let blocked = false;
    const lookDist = 46;
    const dxFwd = v.aiAxis === 'h' ? v.aiDir : 0;
    const dyFwd = v.aiAxis === 'v' ? v.aiDir : 0;

    for (let j = 0; j < world.vehicles.length; j++) {
      if (i === j) continue;
      const other = world.vehicles[j];
      const rx = other.x - v.x;
      const ry = other.y - v.y;
      const proj = rx * dxFwd + ry * dyFwd;
      const perp = Math.abs(rx * -dyFwd + ry * dxFwd);
      if (proj > 0 && proj < lookDist && perp < 22) {
        blocked = true;
        break;
      }
    }

    if (!blocked && !world.player.inVehicleId) {
      const rx = world.player.x - v.x;
      const ry = world.player.y - v.y;
      const proj = rx * dxFwd + ry * dyFwd;
      const perp = Math.abs(rx * -dyFwd + ry * dxFwd);
      if (proj > 0 && proj < 38 && perp < 18) {
        blocked = true;
      }
    }

    if (blocked) {
      v.speed = Math.max(0, v.speed - 220 * dt);
      v.pitch = Math.min(0.08, v.pitch + 0.4 * dt);
      v.honkCooldown -= dt;
      if (v.honkCooldown <= 0 && !isTitleTour) {
        v.honkCooldown = 4.5 + Math.random() * 4;
      }
    } else {
      v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 3);
    }

    v.wheelSpin += v.speed * dt * 0.14;
    const nextX = v.x + dxFwd * v.speed * dt;
    const nextY = v.y + dyFwd * v.speed * dt;
    const nextTx = Math.floor(nextX / TILE_SIZE);
    const nextTy = Math.floor(nextY / TILE_SIZE);

    if (
      nextTx < 13 ||
      nextTx > MAP_COLS - 5 ||
      nextTy < 4 ||
      nextTy > MAP_ROWS - 5 ||
      !isDrivableTile(getTileAt(nextTx, nextTy))
    ) {
      v.aiDir = (v.aiDir * -1) as 1 | -1;
      v.angle =
        v.aiAxis === 'h'
          ? v.aiDir === 1
            ? 0
            : Math.PI
          : v.aiDir === 1
          ? Math.PI / 2
          : -Math.PI / 2;
      if (v.aiAxis === 'h') {
        const shiftY = v.y + v.aiDir * 10;
        if (isDrivableTile(getTileAt(Math.floor(v.x / TILE_SIZE), Math.floor(shiftY / TILE_SIZE)))) {
          v.y = shiftY;
        }
      } else {
        const shiftX = v.x - v.aiDir * 10;
        if (isDrivableTile(getTileAt(Math.floor(shiftX / TILE_SIZE), Math.floor(v.y / TILE_SIZE)))) {
          v.x = shiftX;
        }
      }
    } else {
      v.x = nextX;
      v.y = nextY;
    }
  }

  // Title Screen 3D Live Flyover Camera Tour
  if (isTitleTour) {
    world.tourTime += dt * 0.13;
    const waypoints: Array<[number, number]> = [
      [56 * TILE_SIZE, 14 * TILE_SIZE], // U-Belt & España
      [38 * TILE_SIZE, 24 * TILE_SIZE], // Quiapo & Pasig River
      [21 * TILE_SIZE, 50 * TILE_SIZE], // Luneta & Manila Baywalk
      [70 * TILE_SIZE, 58 * TILE_SIZE], // Makati CBD Skyscrapers
      [88 * TILE_SIZE, 22 * TILE_SIZE], // EDSA & Cubao
    ];
    const seg = world.tourTime % waypoints.length;
    const idxA = Math.floor(seg);
    const idxB = (idxA + 1) % waypoints.length;
    const t = seg - idxA;
    const smoothT = t * t * (3 - 2 * t);
    world.cameraX = waypoints[idxA][0] + (waypoints[idxB][0] - waypoints[idxA][0]) * smoothT;
    world.cameraY = waypoints[idxA][1] + (waypoints[idxB][1] - waypoints[idxA][1]) * smoothT;
    return;
  }

  // Advance Metro Manila in-game clock smoothly
  world.timeAccumulatorSec += dt;
  if (world.timeAccumulatorSec >= 1.5) {
    const hoursStep = (world.timeAccumulatorSec / 20) * 1.0;
    world.timeAccumulatorSec = 0;
    onAdvanceHours(hoursStep);
  }

  // Dynamic PH Socio-Cultural Events pacing timer
  world.eventCooldownSec -= dt;
  if (world.eventCooldownSec <= 0) {
    world.eventCooldownSec = 68 + Math.random() * 25;
    onTriggerDynamicEvent();
  }

  const player = world.player;
  const activeVehicle = player.inVehicleId
    ? world.vehicles.find((v) => v.id === player.inVehicleId) ?? null
    : null;

  let nearestVeh: VehicleEntity | null = null;
  let nearestVehDist = 52;
  if (!activeVehicle) {
    for (const v of world.vehicles) {
      const d = Math.hypot(v.x - player.x, v.y - player.y);
      if (d < nearestVehDist) {
        nearestVehDist = d;
        nearestVeh = v;
      }
    }
  }
  world.nearbyVehicle = nearestVeh;

  let nearestLm: Landmark | null = null;
  let nearestLmDist = 66;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.interactX - player.x, lm.interactY - player.y);
    if (d < nearestLmDist) {
      nearestLmDist = d;
      nearestLm = lm;
    }
  }
  world.nearbyLandmark = nearestLm;

  // Handle Horn (`H`)
  if (input.hornJustPressed && activeVehicle) {
    audioEngine.playHorn(activeVehicle.kind === 'jeepney');
    activeVehicle.bounceY = 1.6;
    for (let k = 0; k < 4; k++) {
      spawnParticle(
        world,
        activeVehicle.x,
        activeVehicle.y,
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 40,
        0.4,
        3,
        '#fde047',
        26,
        35
      );
    }
  }

  // Handle Interact / Enter / Exit Vehicle (`E`)
  if (input.interactJustPressed) {
    if (activeVehicle) {
      activeVehicle.isPlayerDriven = false;
      activeVehicle.drifting = false;
      activeVehicle.vx *= 0.25;
      activeVehicle.vy *= 0.25;
      activeVehicle.speed *= 0.25;
      const offsets: Array<[number, number]> = [
        [0, -26],
        [0, 26],
        [-26, 0],
        [26, 0],
      ];
      let exitX = activeVehicle.x;
      let exitY = activeVehicle.y;
      for (const [ox, oy] of offsets) {
        if (!isWorldPointSolid(activeVehicle.x + ox, activeVehicle.y + oy, 8)) {
          exitX = activeVehicle.x + ox;
          exitY = activeVehicle.y + oy;
          break;
        }
      }
      player.inVehicleId = null;
      player.x = exitX;
      player.y = exitY;
      player.zHeight = 0;
      player.vz = 0;
      audioEngine.playClick();
    } else if (nearestLm && (!nearestVeh || nearestLmDist < 54)) {
      audioEngine.playClick();
      onInteractLandmark(nearestLm);
      return;
    } else if (nearestVeh) {
      nearestVeh.isPlayerDriven = true;
      nearestVeh.bounceY = 2.4;
      player.inVehicleId = nearestVeh.id;
      player.x = nearestVeh.x;
      player.y = nearestVeh.y;
      player.zHeight = 0;
      player.vz = 0;
      audioEngine.playEnterVehicle();
    } else if (nearestLm) {
      audioEngine.playClick();
      onInteractLandmark(nearestLm);
      return;
    }
  }

  const rawRight = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const rawFwd = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const { ix, iy } = projectInputByCamera(
    rawFwd,
    rawRight,
    input.camFwdX ?? 0,
    input.camFwdY ?? -1
  );

  if (activeVehicle) {
    const flooded =
      (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') &&
      isWorldPointFlooded(activeVehicle.x, activeVehicle.y);

    const { hitWall } = stepVehicleDrivePhysics(
      activeVehicle,
      ix,
      iy,
      input.jumpOrDriftHeld,
      flooded,
      dt
    );

    if (hitWall && activeVehicle.speed > 55) {
      world.trauma = Math.min(1, world.trauma + 0.35);
      world.hitstop = 0.035;
      audioEngine.playBump(true);
      for (let k = 0; k < 10; k++) {
        spawnParticle(
          world,
          activeVehicle.x,
          activeVehicle.y,
          (Math.random() - 0.5) * 140,
          (Math.random() - 0.5) * 140,
          0.38,
          3,
          '#fbbf24',
          10,
          45 + Math.random() * 40
        );
      }
    }

    // Elastic Vehicle-to-Vehicle momentum collision
    for (const other of world.vehicles) {
      if (other.id === activeVehicle.id) continue;
      const dist = Math.hypot(other.x - activeVehicle.x, other.y - activeVehicle.y);
      if (dist < 24 && dist > 0.1) {
        const nx = (activeVehicle.x - other.x) / dist;
        const ny = (activeVehicle.y - other.y) / dist;
        if (!isWorldPointSolid(activeVehicle.x + nx * 3.5, activeVehicle.y + ny * 3.5, 11)) {
          activeVehicle.x += nx * 3.5;
          activeVehicle.y += ny * 3.5;
        }
        if (!isWorldPointSolid(other.x - nx * 4, other.y - ny * 4, 10)) {
          other.x -= nx * 4;
          other.y -= ny * 4;
        }
        if (activeVehicle.speed > 50) {
          activeVehicle.vx *= 0.45;
          activeVehicle.vy *= 0.45;
          activeVehicle.speed *= 0.45;
          activeVehicle.bounceY = 3.5;
          other.bounceY = 4.2;
          other.roll = (Math.random() > 0.5 ? 1 : -1) * 0.2;
          world.trauma = Math.min(1, world.trauma + 0.42);
          world.hitstop = 0.04;
          audioEngine.playBump(true);
          for (let k = 0; k < 8; k++) {
            spawnParticle(
              world,
              (activeVehicle.x + other.x) / 2,
              (activeVehicle.y + other.y) / 2,
              (Math.random() - 0.5) * 130,
              (Math.random() - 0.5) * 130,
              0.35,
              3,
              '#f87171',
              12,
              55
            );
          }
        }
      }
    }

    // Tire smoke on drift OR flood water spray / exhaust puffs!
    if (activeVehicle.drifting && Math.random() < dt * 28) {
      spawnParticle(
        world,
        activeVehicle.x - Math.cos(activeVehicle.angle) * 14,
        activeVehicle.y - Math.sin(activeVehicle.angle) * 14,
        (Math.random() - 0.5) * 35,
        (Math.random() - 0.5) * 35,
        0.48,
        5,
        '#e2e8f0',
        4,
        28
      );
    } else if (activeVehicle.speed > 35 && Math.random() < dt * 14) {
      spawnParticle(
        world,
        activeVehicle.x - Math.cos(activeVehicle.angle) * 15,
        activeVehicle.y - Math.sin(activeVehicle.angle) * 15,
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 24,
        0.38,
        3,
        flooded ? '#60a5fa' : '#94a3b8',
        4,
        flooded ? 45 : 16
      );
    }

    activeVehicle.corridor = getCorridorAt(activeVehicle.x, activeVehicle.y);
    player.x = activeVehicle.x;
    player.y = activeVehicle.y;
  } else {
    // On-foot movement + vertical jump & gravity physics!
    const flooded =
      (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') &&
      isWorldPointFlooded(player.x, player.y);
    const walkSpeed = flooded ? 72 : 124;

    const landed = stepPlayerJumpPhysics(player, input.jumpJustPressed, dt);
    if (input.jumpJustPressed && player.vz > 100) {
      audioEngine.playClick();
    }
    if (landed) {
      for (let k = 0; k < 5; k++) {
        spawnParticle(
          world,
          player.x,
          player.y,
          (Math.random() - 0.5) * 55,
          (Math.random() - 0.5) * 55,
          0.32,
          2.5,
          flooded ? '#93c5fd' : '#cbd5e1',
          2,
          24
        );
      }
    }

    if (ix !== 0 || iy !== 0) {
      const mag = Math.hypot(ix, iy);
      const nx = ix / mag;
      const ny = iy / mag;
      player.facingX = nx;
      player.facingY = ny;
      const nextX = player.x + nx * walkSpeed * dt;
      const nextY = player.y + ny * walkSpeed * dt;

      let moved = 0;
      if (!isWorldPointSolid(nextX, player.y, 7)) {
        moved += Math.abs(nextX - player.x);
        player.x = nextX;
      }
      if (!isWorldPointSolid(player.x, nextY, 7)) {
        moved += Math.abs(nextY - player.y);
        player.y = nextY;
      }
      player.walkDist += moved;

      if (flooded && moved > 0 && Math.random() < dt * 12) {
        spawnParticle(
          world,
          player.x,
          player.y,
          (Math.random() - 0.5) * 35,
          (Math.random() - 0.5) * 35,
          0.35,
          2.5,
          '#93c5fd',
          3,
          36
        );
      }
    }
  }

  player.x = Math.max(TILE_SIZE * 2, Math.min(WORLD_WIDTH - TILE_SIZE * 2, player.x));
  player.y = Math.max(TILE_SIZE * 2, Math.min(WORLD_HEIGHT - TILE_SIZE * 2, player.y));

  const camLerp = 1 - Math.exp(-8.5 * dt);
  world.cameraX += (player.x - world.cameraX) * camLerp;
  world.cameraY += (player.y - world.cameraY) * camLerp;
}
