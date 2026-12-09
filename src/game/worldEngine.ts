import {
  ActiveMapId,
  Landmark,
  LrtTrainEntity,
  MidnightEasterEggState,
  NpcEntity,
  PlayerEntity,
  RoadCorridorId,
  SchoolZone,
  StudentProgressState,
  TrafficCongestionMap,
  VehicleEntity,
  VehicleKind,
} from './types';
import {
  getCorridorAt,
  getLandmarkById,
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
import {
  createSchoolNpcs,
  isSchoolPointSolid,
  SCHOOL_HEIGHT,
  SCHOOL_SPAWN,
  SCHOOL_WIDTH,
  SCHOOL_ZONES,
} from './schoolMap';
import {
  cloneInteriorNpcs,
  getInteriorMap,
  InteriorZone,
  isInteriorPointSolid,
} from './interiorMaps';
import {
  computeMetroCongestion,
  isMidnightEasterEggWindow,
  MIDNIGHT_JEEP_WIGGLE_SEC,
} from './simulation';
import { audioEngine } from './audio';
import {
  createInitialManilaPhysicsProps,
  createInitialSchoolPhysicsProps,
  LegoBrickDebris,
  LegoPhysicsProp,
  stepLegoPhysics,
} from './legoPhysics';

export const MIDNIGHT_JEEP_NPC_ID = 'npc_midnight_luna';
// Hidden along the secluded far-west Manila Bay shoreline (south end of Roxas Blvd, off all main routes!)
export const MIDNIGHT_JEEP_POS = {
  x: 11.2 * TILE_SIZE,
  y: 80.5 * TILE_SIZE,
};
export const MIDNIGHT_LUNA_POS = {
  x: 12.25 * TILE_SIZE,
  y: 80.5 * TILE_SIZE,
};
export const MIDNIGHT_EXIT_POS = {
  x: 12.4 * TILE_SIZE,
  y: 80.5 * TILE_SIZE,
};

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
  activeMap: ActiveMapId;
  activeInteriorId: string | null;
  savedManilaPos: { x: number; y: number };
  player: PlayerEntity;
  vehicles: VehicleEntity[];
  npcs: NpcEntity[];
  schoolNpcs: NpcEntity[];
  interiorNpcs: NpcEntity[];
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
  nearbyNpc: NpcEntity | null;
  nearbySchoolZone: SchoolZone | null;
  nearbyInteriorZone: InteriorZone | null;
  midnightEgg: MidnightEasterEggState;
  physicsProps: LegoPhysicsProp[];
  brickDebris: LegoBrickDebris[];
  timeAccumulatorSec: number;
  eventCooldownSec: number;
}

const PARTICLE_POOL_SIZE = 200;
const GRAVITY_PX = -420; // crisp arcade gravity (world px/s^2)
const JUMP_VELOCITY_PX = 165;
// Realistic PH school-day pacing: 75 real seconds per in-game hour (3.75x slower than before!)
export const REAL_SECONDS_PER_GAME_HOUR = 75;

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
    const isGrabStarter = id === 'v_starter_grab_moto';
    primaryColor = isGrabStarter ? '#00b14f' : '#ef4444';
    accentColor = isGrabStarter ? '#f8fafc' : '#111827';
    signboard = isGrabStarter ? 'GRAB-MOTO' : 'MOTO';
    maxSpeed = isGrabStarter ? 248 : 235;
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
    parkedByPlayer:
      id === 'v_starter_jeep' || id === 'v_starter_trike' || id === 'v_starter_grab_moto',
    aiAxis,
    aiDir,
    corridor,
    honkCooldown: 2 + (paletteIdx % 4),
  };
}

function createManilaNpcs(): NpcEntity[] {
  const mk = (
    id: string,
    name: string,
    role: string,
    tx: number,
    ty: number,
    patrolAxis: 'h' | 'v' | 'none',
    patrolRangeTiles: number,
    skinTone: string,
    hairColor: string,
    shirtColor: string,
    pantsColor: string,
    hasBackpack: boolean,
    greeting: string,
    tip: string,
    romanceId?: 'maya' | 'kenji' | 'trixie'
  ): NpcEntity => ({
    id,
    name,
    role,
    x: (tx + 0.5) * TILE_SIZE,
    y: (ty + 0.5) * TILE_SIZE,
    homeX: (tx + 0.5) * TILE_SIZE,
    homeY: (ty + 0.5) * TILE_SIZE,
    facingX: 0,
    facingY: 1,
    walkDist: 0,
    speed: patrolAxis === 'none' ? 0 : 28,
    patrolAxis,
    patrolDir: 1,
    patrolRange: patrolRangeTiles * TILE_SIZE,
    pauseTimer: 0,
    skinTone,
    hairColor,
    shirtColor,
    pantsColor,
    hasBackpack,
    greeting,
    tip,
    romanceId,
  });

  return [
    mk(
      'm_aling_nena',
      'Aling Nena',
      'Sampaloc Landlady',
      60.2,
      9.4,
      'none',
      0,
      '#c68642',
      '#334155',
      '#d97706',
      '#1e293b',
      false,
      'Magandang araw, anak! Huwag kalimutan ang payong, biglang umuulan sa España!',
      'Pay your weekly bedspace rent right here at Sampaloc Dorm before Day 7.'
    ),
    mk(
      'm_taho_vendor',
      'Mang Tony',
      'Taho Vendor',
      64.5,
      9.4,
      'h',
      2.5,
      '#b87a4b',
      '#1f1713',
      '#f8fafc',
      '#334155',
      false,
      'Tahoooo! Mainit-init pa! Pampagising bago pumasok sa U-Belt!',
      'Morning classes start 8:30 AM on weekdays—walking inside U-Belt Campus unlocks Room 201 and the Canteen!'
    ),
    mk(
      'm_espana_student1',
      'Marco',
      'U-Belt Commuter',
      58.0,
      13.1,
      'h',
      4.5,
      '#d9a072',
      '#111827',
      '#1d4ed8',
      '#1e293b',
      true,
      'Sabay na tayo papuntang U-Belt! Walk right up to the campus gate to go inside.',
      'Pro tip: You can drive the parked Sarao Jeepney or take the ₱13 student jeepney along España.'
    ),
    mk(
      'm_ubelt_student2',
      'Clarisse',
      'Accountancy Junior',
      52.2,
      16.2,
      'h',
      3.0,
      '#e2b591',
      '#271c19',
      '#be123c',
      '#1e293b',
      true,
      'Ang daming estudyante sa courtyard ngayon! Pumasok ka na sa U-Belt Campus!',
      'Inside the school map, you can visit Room 201, Registrar, Library, and the ₱55 Canteen.'
    ),
    mk(
      'm_quiapo_barker',
      'Kuya Boy',
      'Quiapo Jeepney Barker',
      34.6,
      24.4,
      'none',
      0,
      '#b87a4b',
      '#111827',
      '#eab308',
      '#0f172a',
      false,
      'España! Taft! Divisoria! Sakay na, maluwag pa — estudyante diskwento!',
      'Need quick cash? Play Bayad Po! Jeepney Sukli Rush right here at Quiapo Hub.'
    ),
    mk(
      'm_divisoria_tindera',
      'Ate Ging',
      'Divisoria Karinderya',
      24.0,
      25.4,
      'h',
      2.0,
      '#c68642',
      '#1f1713',
      '#dc2626',
      '#334155',
      false,
      'Mura lang dito sa Divisoria! Siomai rice, gulaman, at school supplies!',
      'Eat before your Energy drops below 25 so you never risk burnout in Manila traffic.'
    ),
    mk(
      'm_recto_xerox',
      'Kuya Rey',
      'Recto Bookbinder',
      38.0,
      9.4,
      'none',
      0,
      '#c68642',
      '#1e293b',
      '#0284c7',
      '#0f172a',
      false,
      'Thesis binding? Reviewer xerox? Mabilis dito sa Recto Ave!',
      'Take the Recto Tutor side hustle and deliver reviewers to U-Belt Campus for easy cash.'
    ),
    mk(
      'm_maya_npc',
      'Maya Santos',
      'Honor Student · BSCS',
      23.8,
      40.5,
      'h',
      1.8,
      '#e6be9a',
      '#271c19',
      '#ec4899',
      '#1e293b',
      true,
      'Hey! Love studying here by the Intramuros walls—it’s so peaceful compared to España.',
      'Hang out with Maya at Intramuros Cafe to boost Romance, Social, and +4 bonus Academics!',
      'maya'
    ),
    mk(
      'm_kenji_npc',
      'Kenji Reyes',
      'Indie Guitarist',
      45.5,
      63.0,
      'h',
      1.8,
      '#d9a072',
      '#111827',
      '#10b981',
      '#0f172a',
      true,
      'Yo! Acoustic set later here at Vito Cruz Lounge—drop by after dismissal!',
      'Hanging out with Kenji boosts Social & Energy after a stressful school week.',
      'kenji'
    ),
    mk(
      'm_trixie_npc',
      'Trixie Lim',
      'Student Photojournalist',
      16.2,
      61.0,
      'v',
      2.2,
      '#f1c8a5',
      '#3f2212',
      '#f59e0b',
      '#1e293b',
      true,
      'Golden hour at Manila Baywalk hits different after midterms! Want some fishballs?',
      'Visit Manila Baywalk around 5:00 PM for the iconic golden sunset and Tusok-Tusok mini-game.',
      'trixie'
    ),
    mk(
      'm_luneta_jogger',
      'Sir Alex',
      'Luneta Jogger',
      25.2,
      44.0,
      'h',
      3.5,
      '#b87a4b',
      '#1f1713',
      '#16a34a',
      '#1e293b',
      false,
      'Breathe in the Rizal Park breeze! Free way to clear your head after exams.',
      'Unwinding at Luneta Park is free and restores +18 Energy and +6 Social once per day.'
    ),
    mk(
      'm_makati_worker',
      'Ms. Carla',
      'Makati BPO Team Lead',
      70.5,
      57.0,
      'h',
      2.5,
      '#e2b591',
      '#1f1713',
      '#334155',
      '#0f172a',
      false,
      'Ayala Ave rush hour is wild—good thing our night-shift student interns earn big!',
      'Makati BPO & BGC Cafe offer some of the highest-paying cross-city side hustles.'
    ),
    mk(
      'm_up_iskolar',
      'Dante',
      'UP Diliman Iskolar',
      98.5,
      16.8,
      'h',
      3.5,
      '#d9a072',
      '#111827',
      '#7f1d1d',
      '#1e293b',
      true,
      'Padayon, Iskolar! Keep your GWA sharp to protect your scholarship grant.',
      'Remember: Sundays and PH National Holidays are Walang Pasok—great days to catch up!'
    ),
    mk(
      'm_cubao_commuter',
      'Liza',
      'Cubao Commuter',
      78.0,
      17.0,
      'h',
      2.5,
      '#d8a47f',
      '#1f1713',
      '#9333ea',
      '#1e293b',
      true,
      'EDSA traffic gets heavy around 8 AM and 6:30 PM—LRT-1 along Taft is way faster!',
      'Check live traffic congestion on the bottom-left HUD before starting a long commute.'
    ),
  ];
}

export function createInitialWorld(): WorldSimulation {
  const vehicles: VehicleEntity[] = [];

  // Parked bright-green LEGO Grab Delivery Motorbike right outside Sampaloc Dorm for instant Grab delivery runs!
  vehicles.push(createVehicle('v_starter_grab_moto', 'motorbike', 64.0, 12, 'h', 1, 'espana', 2));
  // Parked starter Sarao Jeepney on España south curb lane (clear of moving AI lanes y=10,11!)
  vehicles.push(createVehicle('v_starter_jeep', 'jeepney', 67.2, 12, 'h', -1, 'espana', 0));
  // Parked TODA Tricycle on Recto south curb lane near U-Belt Campus (clear of moving AI lanes y=14,15!)
  vehicles.push(createVehicle('v_starter_trike', 'tricycle', 51, 16, 'h', 1, 'recto', 1));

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
    activeMap: 'manila',
    activeInteriorId: null,
    savedManilaPos: { x: PLAYER_SPAWN.x, y: PLAYER_SPAWN.y },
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
    npcs: createManilaNpcs(),
    schoolNpcs: createSchoolNpcs(),
    interiorNpcs: [],
    lrtTrain: {
      x: 37.5 * TILE_SIZE,
      y: 22 * TILE_SIZE,
      dir: 1,
      speed: 175,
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
    nearbyNpc: null,
    nearbySchoolZone: null,
    nearbyInteriorZone: null,
    midnightEgg: {
      active: false,
      phase: 'idle',
      wiggleTimer: 0,
      wiggleElapsed: 0,
      jeepX: MIDNIGHT_JEEP_POS.x,
      jeepY: MIDNIGHT_JEEP_POS.y,
      jeepAngle: -Math.PI / 2,
      roll: 0,
      bounceY: 0,
      announcedDay: 0,
      npc: {
        id: MIDNIGHT_JEEP_NPC_ID,
        name: 'Luna',
        role: 'Late-Night Stranger',
        x: MIDNIGHT_LUNA_POS.x,
        y: MIDNIGHT_LUNA_POS.y,
        homeX: MIDNIGHT_LUNA_POS.x,
        homeY: MIDNIGHT_LUNA_POS.y,
        facingX: 1,
        facingY: 0,
        walkDist: 0,
        speed: 0,
        patrolAxis: 'none',
        patrolDir: 1,
        patrolRange: 0,
        pauseTimer: 0,
        skinTone: '#f1c8a5',
        hairColor: '#1e1b4b',
        shirtColor: '#ec4899',
        pantsColor: '#0f172a',
        hasBackpack: false,
        greeting:
          'Late night na, Iskolar… still wide awake? Hop in my jeepney — let’s ditch the Manila stress for a quick midnight ride 😉',
        tip: 'A mysterious neon jeepney spotted late at night.',
      },
    },
    physicsProps: [
      ...createInitialManilaPhysicsProps(),
      ...createInitialSchoolPhysicsProps(),
    ],
    brickDebris: [],
    timeAccumulatorSec: 0,
    eventCooldownSec: 145,
  };
}

/**
 * Begins the 10-second side-to-side wiggling sequence inside the 11 PM hidden neon jeepney.
 */
export function startMidnightJeepWiggle(world: WorldSimulation): boolean {
  if (world.activeMap !== 'manila') return false;
  if (world.player.inVehicleId) {
    exitPlayerVehicle(world);
  }
  world.midnightEgg.active = true;
  world.midnightEgg.phase = 'wiggling';
  world.midnightEgg.wiggleTimer = MIDNIGHT_JEEP_WIGGLE_SEC;
  world.midnightEgg.wiggleElapsed = 0;
  world.midnightEgg.roll = 0;
  world.midnightEgg.bounceY = 0;

  world.player.x = world.midnightEgg.jeepX;
  world.player.y = world.midnightEgg.jeepY;
  world.player.zHeight = 0;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.vz = 0;
  world.nearbyNpc = null;
  world.nearbyVehicle = null;
  return true;
}

/**
 * Transitions the player cleanly into the separate 3D U-Belt State University interior map!
 */
export function enterSchoolMap(world: WorldSimulation): void {
  if (world.activeMap === 'school') return;
  // Safely park any driven vehicle first
  if (world.player.inVehicleId) {
    exitPlayerVehicle(world);
  }
  const campus = getLandmarkById('ubelt_campus');
  world.savedManilaPos = { x: campus.interactX, y: campus.interactY };
  world.activeMap = 'school';
  world.activeInteriorId = null;
  world.player.x = SCHOOL_SPAWN.x;
  world.player.y = SCHOOL_SPAWN.y;
  world.player.zHeight = 0;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.vz = 0;
  world.player.facingX = 0;
  world.player.facingY = -1; // Face North into the sunny Campus Courtyard!
  world.cameraX = SCHOOL_SPAWN.x;
  world.cameraY = SCHOOL_SPAWN.y;
  world.nearbyLandmark = null;
  world.nearbyVehicle = null;
  world.nearbyNpc = null;
  world.nearbySchoolZone = null;
  world.nearbyInteriorZone = null;
}

/**
 * Exits the 3D School Campus map cleanly back to the U-Belt State University gate on España/Recto!
 */
export function exitSchoolMap(world: WorldSimulation): void {
  if (world.activeMap === 'manila') return;
  const campus = getLandmarkById('ubelt_campus');
  world.activeMap = 'manila';
  world.activeInteriorId = null;
  world.player.x = world.savedManilaPos.x || campus.interactX;
  world.player.y = world.savedManilaPos.y || campus.interactY;
  world.player.zHeight = 0;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.vz = 0;
  world.player.facingX = 0;
  world.player.facingY = -1;
  world.cameraX = world.player.x;
  world.cameraY = world.player.y;
  world.nearbyLandmark = campus;
  world.nearbyVehicle = null;
  world.nearbyNpc = null;
  world.nearbySchoolZone = null;
  world.nearbyInteriorZone = null;
}

/**
 * Transitions the player cleanly into any Metro Manila establishment's dedicated 3D interior map!
 */
export function enterEstablishmentMap(world: WorldSimulation, landmarkId: string): boolean {
  if (landmarkId === 'ubelt_campus') {
    enterSchoolMap(world);
    return true;
  }
  const def = getInteriorMap(landmarkId);
  if (!def) return false;
  if (world.player.inVehicleId) {
    exitPlayerVehicle(world);
  }
  const lm = getLandmarkById(landmarkId);
  world.savedManilaPos = { x: lm.interactX, y: lm.interactY };
  world.activeMap = 'interior';
  world.activeInteriorId = landmarkId;
  world.interiorNpcs = cloneInteriorNpcs(def);
  world.player.x = def.spawnX;
  world.player.y = def.spawnY;
  world.player.zHeight = 0;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.vz = 0;
  world.player.facingX = 0;
  world.player.facingY = -1; // Face North into the interior room/plaza!
  world.cameraX = def.spawnX;
  world.cameraY = def.spawnY;
  world.nearbyLandmark = null;
  world.nearbyVehicle = null;
  world.nearbyNpc = null;
  world.nearbySchoolZone = null;
  world.nearbyInteriorZone = null;
  return true;
}

/**
 * Exits the current establishment 3D interior map back to its exact street entrance in Metro Manila!
 */
export function exitEstablishmentMap(world: WorldSimulation): void {
  if (world.activeMap === 'school') {
    exitSchoolMap(world);
    return;
  }
  if (world.activeMap !== 'interior') return;
  const lm = world.activeInteriorId ? getLandmarkById(world.activeInteriorId) : null;
  world.activeMap = 'manila';
  world.activeInteriorId = null;
  world.interiorNpcs = [];
  world.player.x = world.savedManilaPos.x || (lm ? lm.interactX : PLAYER_SPAWN.x);
  world.player.y = world.savedManilaPos.y || (lm ? lm.interactY : PLAYER_SPAWN.y);
  world.player.zHeight = 0;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.vz = 0;
  world.player.facingX = 0;
  world.player.facingY = 1;
  world.cameraX = world.player.x;
  world.cameraY = world.player.y;
  world.nearbyLandmark = lm;
  world.nearbyVehicle = null;
  world.nearbyNpc = null;
  world.nearbySchoolZone = null;
  world.nearbyInteriorZone = null;
}

/**
 * Pure, bug-free vehicle exit handler (unit-tested!).
 * Applies a full handbrake stop, marks vehicle parkedByPlayer so AI NEVER hijacks and crashes it,
 * and places the student cleanly beside the open door without colliding with walls or nearby traffic.
 */
export function exitPlayerVehicle(world: WorldSimulation): boolean {
  const player = world.player;
  if (!player.inVehicleId) return false;
  const activeVehicle = world.vehicles.find((v) => v.id === player.inVehicleId);
  if (!activeVehicle) {
    player.inVehicleId = null;
    return false;
  }

  // Full handbrake stop & park so vehicle NEVER lunges forward or crashes after exiting!
  activeVehicle.isPlayerDriven = false;
  activeVehicle.parkedByPlayer = true;
  activeVehicle.drifting = false;
  activeVehicle.vx = 0;
  activeVehicle.vy = 0;
  activeVehicle.speed = 0;
  activeVehicle.pitch = 0;
  activeVehicle.roll = 0;
  activeVehicle.bounceY = 0;

  // Test perpendicular left/right doors first relative to vehicle heading, then rear/front
  const cosA = Math.cos(activeVehicle.angle);
  const sinA = Math.sin(activeVehicle.angle);
  const leftX = -sinA;
  const leftY = cosA;
  const candidates: Array<[number, number]> = [
    [leftX * 26, leftY * 26],
    [-leftX * 26, -leftY * 26],
    [leftX * 34, leftY * 34],
    [-leftX * 34, -leftY * 34],
    [-cosA * 32, -sinA * 32],
    [cosA * 32, sinA * 32],
    [0, -28],
    [0, 28],
    [-28, 0],
    [28, 0],
  ];

  const isSpotBlockedByOtherVehicle = (ex: number, ey: number): boolean => {
    for (const other of world.vehicles) {
      if (other.id === activeVehicle.id) continue;
      if (Math.hypot(other.x - ex, other.y - ey) < 20) return true;
    }
    return false;
  };

  let exitX = activeVehicle.x;
  let exitY = activeVehicle.y;
  let found = false;

  for (const [ox, oy] of candidates) {
    const cx = activeVehicle.x + ox;
    const cy = activeVehicle.y + oy;
    if (!isWorldPointSolid(cx, cy, 8) && !isSpotBlockedByOtherVehicle(cx, cy)) {
      exitX = cx;
      exitY = cy;
      found = true;
      break;
    }
  }
  if (!found) {
    for (const [ox, oy] of candidates) {
      const cx = activeVehicle.x + ox;
      const cy = activeVehicle.y + oy;
      if (!isWorldPointSolid(cx, cy, 7)) {
        exitX = cx;
        exitY = cy;
        break;
      }
    }
  }

  player.inVehicleId = null;
  player.x = exitX;
  player.y = exitY;
  player.zHeight = 0;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  // Face slightly away from the vehicle door
  const dfx = exitX - activeVehicle.x;
  const dfy = exitY - activeVehicle.y;
  const dmag = Math.hypot(dfx, dfy);
  if (dmag > 1) {
    player.facingX = dfx / dmag;
    player.facingY = dfy / dmag;
  }
  return true;
}

function stepNpcCrowd(
  npcs: NpcEntity[],
  player: PlayerEntity,
  dt: number,
  isSolidFn: (x: number, y: number, r?: number) => boolean,
  vehicles: VehicleEntity[]
): void {
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const distToPlayer = Math.hypot(player.x - npc.x, player.y - npc.y);

    // Politely stop & turn toward the student when nearby!
    if (distToPlayer < 48 && !player.inVehicleId) {
      const dx = player.x - npc.x;
      const dy = player.y - npc.y;
      const m = Math.hypot(dx, dy) || 1;
      npc.facingX = dx / m;
      npc.facingY = dy / m;
      continue;
    }

    if (npc.patrolAxis === 'none' || npc.speed <= 0) continue;

    if (npc.pauseTimer > 0) {
      npc.pauseTimer = Math.max(0, npc.pauseTimer - dt);
      continue;
    }

    const dx = npc.patrolAxis === 'h' ? npc.patrolDir : 0;
    const dy = npc.patrolAxis === 'v' ? npc.patrolDir : 0;
    const nextX = npc.x + dx * npc.speed * dt;
    const nextY = npc.y + dy * npc.speed * dt;

    const offsetFromHome =
      npc.patrolAxis === 'h' ? nextX - npc.homeX : nextY - npc.homeY;

    let blockedByVeh = false;
    for (let vIdx = 0; vIdx < vehicles.length; vIdx++) {
      const v = vehicles[vIdx];
      if (Math.hypot(v.x - nextX, v.y - nextY) < 22) {
        blockedByVeh = true;
        break;
      }
    }

    if (
      Math.abs(offsetFromHome) > npc.patrolRange ||
      isSolidFn(nextX, nextY, 7) ||
      blockedByVeh
    ) {
      npc.patrolDir = (npc.patrolDir * -1) as 1 | -1;
      npc.pauseTimer = 0.8 + ((i * 37) % 10) * 0.14;
    } else {
      npc.x = nextX;
      npc.y = nextY;
      npc.facingX = dx;
      npc.facingY = dy;
      npc.walkDist += npc.speed * dt;
    }
  }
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

  // Dynamic 3D suspension pitch (acceleration wheelie/squat, braking nose-dip) & motorbike/car cornering lean!
  const accelDelta = (v.speed - prevSpeed) / Math.max(dt, 0.001);
  const isMoto = v.kind === 'motorbike';
  const targetPitch = Math.max(
    isMoto ? -0.22 : -0.14,
    Math.min(isMoto ? 0.22 : 0.14, -accelDelta * (isMoto ? 0.00055 : 0.00035))
  );
  const targetRoll = Math.max(
    isMoto ? -0.36 : -0.22,
    Math.min(
      isMoto ? 0.36 : 0.22,
      (latSpeed * (isMoto ? 0.0045 : 0.0032) + angularDelta * (isMoto ? 0.032 : 0.015)) *
        (v.speed / maxSpd)
    )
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
  onTriggerDynamicEvent: () => void,
  onInteractNpc?: (npc: NpcEntity) => void,
  onInteractSchoolZone?: (zone: SchoolZone) => void,
  onInteractInteriorZone?: (zone: InteriorZone, landmarkId: string) => void,
  onCompleteMidnightEgg?: () => void,
  onMidnightJeepSpawned?: () => void,
  onCollectStudCash?: (cashPhp: number) => void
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

  // ======================================================
  // SEPARATE INTERACTIVE 3D SCHOOL CAMPUS INTERIOR MODE
  // ======================================================
  if (world.activeMap === 'school' && !isTitleTour) {
    // Advance Philippine school clock at the same realistic pace (75s/hr)
    world.timeAccumulatorSec += dt;
    if (world.timeAccumulatorSec >= 1.5) {
      const hoursStep = world.timeAccumulatorSec / REAL_SECONDS_PER_GAME_HOUR;
      world.timeAccumulatorSec = 0;
      onAdvanceHours(hoursStep);
    }

    const player = world.player;
    stepNpcCrowd(world.schoolNpcs, player, dt, isSchoolPointSolid, []);

    let nearestZone: SchoolZone | null = null;
    let nearestZoneDist = 52;
    for (const z of SCHOOL_ZONES) {
      const d = Math.hypot(z.interactX - player.x, z.interactY - player.y);
      if (d < nearestZoneDist) {
        nearestZoneDist = d;
        nearestZone = z;
      }
    }
    world.nearbySchoolZone = nearestZone;
    world.nearbyLandmark = null;
    world.nearbyVehicle = null;

    let nearestNpc: NpcEntity | null = null;
    let nearestNpcDist = 42;
    for (const npc of world.schoolNpcs) {
      const d = Math.hypot(npc.x - player.x, npc.y - player.y);
      if (d < nearestNpcDist) {
        nearestNpcDist = d;
        nearestNpc = npc;
      }
    }
    world.nearbyNpc = nearestNpc;

    if (input.interactJustPressed) {
      if (nearestZone && (!nearestNpc || nearestZoneDist <= nearestNpcDist + 10)) {
        audioEngine.playClick();
        onInteractSchoolZone?.(nearestZone);
        return;
      } else if (nearestNpc) {
        audioEngine.playClick();
        onInteractNpc?.(nearestNpc);
        return;
      }
    }

    // Smooth indoor walking + jump physics
    const rawRight = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const rawFwd = (input.up ? 1 : 0) - (input.down ? 1 : 0);
    const { ix, iy } = projectInputByCamera(
      rawFwd,
      rawRight,
      input.camFwdX ?? 0,
      input.camFwdY ?? -1
    );

    const landed = stepPlayerJumpPhysics(player, input.jumpJustPressed, dt);
    if (input.jumpJustPressed && player.vz > 100) {
      audioEngine.playClick();
    }
    if (landed) {
      for (let k = 0; k < 4; k++) {
        spawnParticle(
          world,
          player.x,
          player.y,
          (Math.random() - 0.5) * 40,
          (Math.random() - 0.5) * 40,
          0.26,
          2,
          '#e2e8f0',
          2,
          18
        );
      }
    }

    const indoorWalkSpeed = 120;
    if (ix !== 0 || iy !== 0) {
      const mag = Math.hypot(ix, iy);
      const nx = ix / mag;
      const ny = iy / mag;
      player.facingX = nx;
      player.facingY = ny;
      const nextX = player.x + nx * indoorWalkSpeed * dt;
      const nextY = player.y + ny * indoorWalkSpeed * dt;
      let moved = 0;
      if (!isSchoolPointSolid(nextX, player.y, 7)) {
        moved += Math.abs(nextX - player.x);
        player.x = nextX;
      }
      if (!isSchoolPointSolid(player.x, nextY, 7)) {
        moved += Math.abs(nextY - player.y);
        player.y = nextY;
      }
      player.walkDist += moved;
      player.vx = nx * indoorWalkSpeed;
      player.vy = ny * indoorWalkSpeed;
    } else {
      player.vx = 0;
      player.vy = 0;
    }

    player.x = Math.max(TILE_SIZE * 1.2, Math.min(SCHOOL_WIDTH - TILE_SIZE * 1.2, player.x));
    player.y = Math.max(TILE_SIZE * 1.2, Math.min(SCHOOL_HEIGHT - TILE_SIZE * 1.2, player.y));

    // Live LEGO Rigid-Body Physics inside U-Belt Campus (bouncing basketballs, gym cones, courtyard studs!)
    const schoolPhys = stepLegoPhysics(
      world.physicsProps,
      world.brickDebris,
      dt,
      'school',
      player,
      [],
      (px, py) => isSchoolPointSolid(px, py, 5)
    );
    if (schoolPhys.clatterIntensity > 0.1) {
      audioEngine.playBrickClatter(schoolPhys.clatterIntensity);
    }
    if (schoolPhys.cashEarned > 0) {
      audioEngine.playStudPickup();
      onCollectStudCash?.(schoolPhys.cashEarned);
    }

    const camLerp = 1 - Math.exp(-8.5 * dt);
    world.cameraX += (player.x - world.cameraX) * camLerp;
    world.cameraY += (player.y - world.cameraY) * camLerp;
    return;
  }

  // ======================================================
  // SEPARATE INTERACTIVE 3D ESTABLISHMENT INTERIOR MODE
  // ======================================================
  if (world.activeMap === 'interior' && !isTitleTour) {
    const def = getInteriorMap(world.activeInteriorId);
    if (!def) {
      exitEstablishmentMap(world);
      return;
    }

    world.timeAccumulatorSec += dt;
    if (world.timeAccumulatorSec >= 1.5) {
      const hoursStep = world.timeAccumulatorSec / REAL_SECONDS_PER_GAME_HOUR;
      world.timeAccumulatorSec = 0;
      onAdvanceHours(hoursStep);
    }

    const player = world.player;
    stepNpcCrowd(
      world.interiorNpcs,
      player,
      dt,
      (wx, wy, r) => isInteriorPointSolid(def, wx, wy, r),
      []
    );

    let nearestZone: InteriorZone | null = null;
    let nearestZoneDist = 54;
    for (const z of def.zones) {
      const d = Math.hypot(z.interactX - player.x, z.interactY - player.y);
      if (d < nearestZoneDist) {
        nearestZoneDist = d;
        nearestZone = z;
      }
    }
    world.nearbyInteriorZone = nearestZone;
    world.nearbySchoolZone = null;
    world.nearbyLandmark = null;
    world.nearbyVehicle = null;

    let nearestNpc: NpcEntity | null = null;
    let nearestNpcDist = 42;
    for (const npc of world.interiorNpcs) {
      const d = Math.hypot(npc.x - player.x, npc.y - player.y);
      if (d < nearestNpcDist) {
        nearestNpcDist = d;
        nearestNpc = npc;
      }
    }
    world.nearbyNpc = nearestNpc;

    if (input.interactJustPressed) {
      if (nearestZone && (!nearestNpc || nearestZoneDist <= nearestNpcDist + 10)) {
        audioEngine.playClick();
        onInteractInteriorZone?.(nearestZone, def.landmarkId);
        return;
      } else if (nearestNpc) {
        audioEngine.playClick();
        onInteractNpc?.(nearestNpc);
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

    const landed = stepPlayerJumpPhysics(player, input.jumpJustPressed, dt);
    if (input.jumpJustPressed && player.vz > 100) {
      audioEngine.playClick();
    }
    if (landed) {
      for (let k = 0; k < 4; k++) {
        spawnParticle(
          world,
          player.x,
          player.y,
          (Math.random() - 0.5) * 40,
          (Math.random() - 0.5) * 40,
          0.26,
          2,
          '#e2e8f0',
          2,
          18
        );
      }
    }

    const indoorWalkSpeed = 114;
    if (ix !== 0 || iy !== 0) {
      const mag = Math.hypot(ix, iy);
      const nx = ix / mag;
      const ny = iy / mag;
      player.facingX = nx;
      player.facingY = ny;
      const nextX = player.x + nx * indoorWalkSpeed * dt;
      const nextY = player.y + ny * indoorWalkSpeed * dt;
      let moved = 0;
      if (!isInteriorPointSolid(def, nextX, player.y, 7)) {
        moved += Math.abs(nextX - player.x);
        player.x = nextX;
      }
      if (!isInteriorPointSolid(def, player.x, nextY, 7)) {
        moved += Math.abs(nextY - player.y);
        player.y = nextY;
      }
      player.walkDist += moved;
    }

    player.x = Math.max(TILE_SIZE * 1.15, Math.min(def.widthPx - TILE_SIZE * 1.15, player.x));
    player.y = Math.max(TILE_SIZE * 1.15, Math.min(def.heightPx - TILE_SIZE * 0.65, player.y));

    const camLerp = 1 - Math.exp(-8.5 * dt);
    world.cameraX += (player.x - world.cameraX) * camLerp;
    world.cameraY += (player.y - world.cameraY) * camLerp;
    return;
  }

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

    // Parked vehicles (starter vehicles OR any vehicle parked by the player!) stay cleanly stopped!
    // Never hijack and crash a vehicle the player just stepped out of!
    if (v.parkedByPlayer) {
      v.speed *= Math.exp(-12 * dt);
      v.vx *= Math.exp(-12 * dt);
      v.vy *= Math.exp(-12 * dt);
      continue;
    }

    const corridorCong = world.congestion[v.corridor];
    const flooded =
      (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') &&
      isWorldPointFlooded(v.x, v.y);
    const baseCruise =
      v.maxSpeed * (1 - corridorCong * 0.45) * (flooded ? 0.55 : 1) * 0.58;
    let targetSpeed = Math.max(36, baseCruise);

    const dxFwd = v.aiAxis === 'h' ? v.aiDir : 0;
    const dyFwd = v.aiAxis === 'v' ? v.aiDir : 0;

    // Free-flowing NPC traffic: NEVER collide or deadlock with other NPC cars!
    // Only match cruise speed gently if following another AI car in the exact same lane & direction.
    for (let j = 0; j < world.vehicles.length; j++) {
      if (i === j) continue;
      const other = world.vehicles[j];
      if (other.parkedByPlayer || other.isPlayerDriven) continue;
      if (other.aiAxis !== v.aiAxis || other.aiDir !== v.aiDir) continue;
      const rx = other.x - v.x;
      const ry = other.y - v.y;
      const proj = rx * dxFwd + ry * dyFwd;
      const perp = Math.abs(rx * -dyFwd + ry * dxFwd);
      if (proj > 0 && proj < 54 && perp < 14) {
        targetSpeed = Math.min(targetSpeed, Math.max(28, other.speed * 0.94));
      }
    }

    // Gently yield ONLY if the player is standing directly on foot in this lane (never freeze forever!)
    let playerOnFootAhead = false;
    if (!world.player.inVehicleId && world.midnightEgg.phase !== 'wiggling') {
      const rx = world.player.x - v.x;
      const ry = world.player.y - v.y;
      const proj = rx * dxFwd + ry * dyFwd;
      const perp = Math.abs(rx * -dyFwd + ry * dxFwd);
      if (proj > 4 && proj < 30 && perp < 13) {
        playerOnFootAhead = true;
      }
    }

    if (playerOnFootAhead) {
      v.speed = Math.max(0, v.speed - 280 * dt);
      v.pitch = Math.min(0.05, v.pitch + 0.3 * dt);
    } else {
      v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 3.8);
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
      // Cleanly U-turn onto the dedicated opposite one-way lane center (never head-on into same lane!)
      const prevDir = v.aiDir;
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
        // Eastbound (aiDir=1) -> south lane (+1 tile); Westbound (aiDir=-1) -> north lane (-1 tile)
        const targetTy = Math.floor(v.y / TILE_SIZE) + (prevDir === 1 ? -1 : 1);
        const curTx = Math.floor(v.x / TILE_SIZE);
        if (isDrivableTile(getTileAt(curTx, targetTy))) {
          v.y = targetTy * TILE_SIZE + TILE_SIZE * 0.5;
        }
      } else {
        // Southbound (aiDir=1) -> east lane; Northbound (aiDir=-1) -> west lane
        const curTy = Math.floor(v.y / TILE_SIZE);
        const curTx = Math.floor(v.x / TILE_SIZE);
        const shiftTiles = prevDir === 1 ? -2 : 2;
        const altShift = prevDir === 1 ? -1 : 1;
        if (isDrivableTile(getTileAt(curTx + shiftTiles, curTy))) {
          v.x = (curTx + shiftTiles) * TILE_SIZE + TILE_SIZE * 0.5;
        } else if (isDrivableTile(getTileAt(curTx + altShift, curTy))) {
          v.x = (curTx + altShift) * TILE_SIZE + TILE_SIZE * 0.5;
        }
      }
    } else {
      v.x = nextX;
      v.y = nextY;
    }
  }

  // Step strolling Metro Manila human NPCs!
  stepNpcCrowd(world.npcs, world.player, dt, isWorldPointSolid, world.vehicles);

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

  // Advance Metro Manila in-game clock at realistic Philippine school-day pacing (75s per hour!)
  world.timeAccumulatorSec += dt;
  if (world.timeAccumulatorSec >= 1.5) {
    const hoursStep = world.timeAccumulatorSec / REAL_SECONDS_PER_GAME_HOUR;
    world.timeAccumulatorSec = 0;
    onAdvanceHours(hoursStep);
  }

  // Calm Dynamic PH Socio-Cultural Events pacing timer
  world.eventCooldownSec -= dt;
  if (world.eventCooldownSec <= 0) {
    world.eventCooldownSec = 140 + Math.random() * 50;
    onTriggerDynamicEvent();
  }

  // ======================================================
  // 11:00 PM HIDDEN MIDNIGHT JEEPNEY EASTER EGG LOGIC
  // ======================================================
  const egg = world.midnightEgg;
  if (egg.phase === 'wiggling') {
    const timerDt = Math.min(Math.max(rawDt, 0.008), 0.5);
    egg.active = true;
    egg.wiggleTimer = Math.max(0, egg.wiggleTimer - timerDt);
    egg.wiggleElapsed += timerDt;

    // Lively 10-second side-to-side suspension roll & vertical bounce!
    const freq = 14.5;
    egg.roll = Math.sin(egg.wiggleElapsed * freq) * 0.21;
    egg.bounceY = Math.abs(Math.sin(egg.wiggleElapsed * freq)) * 2.2;

    // Keep player inside the rocking midnight jeepney
    world.player.x = egg.jeepX;
    world.player.y = egg.jeepY;
    world.player.zHeight = 0;
    world.player.vx = 0;
    world.player.vy = 0;
    world.nearbyLandmark = null;
    world.nearbyVehicle = null;
    world.nearbyNpc = null;

    // Floating pink/gold/violet heart-sparkle particles rising above the jeepney
    if (Math.random() < dt * 16) {
      const colors = ['#f472b6', '#facc15', '#c084fc', '#fb7185'];
      spawnParticle(
        world,
        egg.jeepX + (Math.random() - 0.5) * 28,
        egg.jeepY + (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 24,
        0.95,
        3.2,
        colors[Math.floor(Math.random() * colors.length)],
        24 + Math.random() * 8,
        32 + Math.random() * 20
      );
    }

    const camLerpWig = 1 - Math.exp(-7.5 * dt);
    world.cameraX += (egg.jeepX - world.cameraX) * camLerpWig;
    world.cameraY += (egg.jeepY - world.cameraY) * camLerpWig;

    if (egg.wiggleTimer <= 0) {
      // After 10 seconds, the mysterious jeepney & Luna vanish completely into the Manila night!
      egg.phase = 'vanished';
      egg.active = false;
      egg.roll = 0;
      egg.bounceY = 0;

      // Magical neon smoke & sparkle vanish burst!
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2;
        const spd = 45 + Math.random() * 85;
        spawnParticle(
          world,
          egg.jeepX + (Math.random() - 0.5) * 24,
          egg.jeepY + (Math.random() - 0.5) * 14,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd,
          0.9 + Math.random() * 0.4,
          4.2,
          k % 2 === 0 ? '#e879f9' : '#fde047',
          10 + Math.random() * 14,
          40 + Math.random() * 45
        );
      }

      // Safely set student back on the walkable seaside edge facing the now-empty shoreline
      world.player.x = MIDNIGHT_EXIT_POS.x;
      world.player.y = MIDNIGHT_EXIT_POS.y;
      world.player.zHeight = 0;
      world.player.facingX = -1;
      world.player.facingY = 0;
      world.trauma = Math.min(1, world.trauma + 0.28);
      audioEngine.playVictory();
      onCompleteMidnightEgg?.();
    }
    return;
  }

  const shouldShowEgg =
    isMidnightEasterEggWindow(progress.hour) && !progress.dailyCaps.midnightJeepUsedToday;
  if (shouldShowEgg) {
    if (!egg.active) {
      egg.active = true;
      egg.phase = 'idle';
      egg.roll = 0;
      egg.bounceY = 0;
      if (egg.announcedDay !== progress.day) {
        egg.announcedDay = progress.day;
        // Silently spawn with zero in-game announcement so the easter egg stays genuinely hidden!
        onMidnightJeepSpawned?.();
      }
    }
    // Luna smoothly turns toward the player when nearby
    const dxLuna = world.player.x - egg.npc.x;
    const dyLuna = world.player.y - egg.npc.y;
    const dLuna = Math.hypot(dxLuna, dyLuna);
    if (dLuna < 85 && dLuna > 0.1) {
      egg.npc.facingX = dxLuna / dLuna;
      egg.npc.facingY = dyLuna / dLuna;
    }
  } else {
    egg.active = false;
    egg.roll = 0;
    egg.bounceY = 0;
    if (!progress.dailyCaps.midnightJeepUsedToday) {
      egg.phase = 'idle';
    }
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
  world.nearbySchoolZone = null;

  let nearestNpc: NpcEntity | null = null;
  let nearestNpcDist = 42;
  if (!activeVehicle) {
    for (const npc of world.npcs) {
      const d = Math.hypot(npc.x - player.x, npc.y - player.y);
      if (d < nearestNpcDist) {
        nearestNpcDist = d;
        nearestNpc = npc;
      }
    }
    // Check 11 PM Hidden Midnight Jeepney + Luna proximity (either Luna OR the parked neon jeep!)
    if (egg.active && egg.phase === 'idle') {
      const dNpc = Math.hypot(egg.npc.x - player.x, egg.npc.y - player.y);
      const dJeep = Math.hypot(egg.jeepX - player.x, egg.jeepY - player.y);
      const bestEggDist = Math.min(dNpc, dJeep);
      if (bestEggDist < 54 && bestEggDist < nearestNpcDist + 16) {
        nearestNpcDist = bestEggDist;
        nearestNpc = egg.npc;
      }
    }
  }
  world.nearbyNpc = nearestNpc;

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

  // Handle Interact / Enter / Exit Vehicle / Talk to NPC (`E`)
  if (input.interactJustPressed) {
    const isHiddenLuna = nearestNpc?.id === MIDNIGHT_JEEP_NPC_ID;
    if (activeVehicle) {
      exitPlayerVehicle(world);
      audioEngine.playClick();
    } else if (isHiddenLuna && nearestNpc) {
      audioEngine.playClick();
      onInteractNpc?.(nearestNpc);
      return;
    } else if (nearestLm && (!nearestVeh || nearestLmDist < 58)) {
      // Prioritize Landmark entrances cleanly so strolling street NPCs NEVER hijack missions or buildings!
      audioEngine.playClick();
      onInteractLandmark(nearestLm);
      return;
    } else if (nearestVeh) {
      nearestVeh.isPlayerDriven = true;
      nearestVeh.parkedByPlayer = true;
      nearestVeh.bounceY = 2.0;
      player.inVehicleId = nearestVeh.id;
      player.x = nearestVeh.x;
      player.y = nearestVeh.y;
      player.zHeight = 0;
      player.vz = 0;
      audioEngine.playEnterVehicle();
    } else if (nearestNpc) {
      audioEngine.playClick();
      onInteractNpc?.(nearestNpc);
      return;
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
    const walkSpeed = flooded ? 66 : 106;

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
      player.vx = nx * walkSpeed;
      player.vy = ny * walkSpeed;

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
    } else {
      player.vx = 0;
      player.vy = 0;
    }
  }

  player.x = Math.max(TILE_SIZE * 2, Math.min(WORLD_WIDTH - TILE_SIZE * 2, player.x));
  player.y = Math.max(TILE_SIZE * 2, Math.min(WORLD_HEIGHT - TILE_SIZE * 2, player.y));

  // Live LEGO Rigid-Body Physics across Metro Manila (cones, cargo crates, barrels, gold LEGO studs & brick bursts!)
  const manilaPhys = stepLegoPhysics(
    world.physicsProps,
    world.brickDebris,
    dt,
    'manila',
    player,
    world.vehicles
  );
  if (manilaPhys.clatterIntensity > 0.1) {
    audioEngine.playBrickClatter(manilaPhys.clatterIntensity);
  }
  if (manilaPhys.cameraShake > 0) {
    world.trauma = Math.min(1, world.trauma + manilaPhys.cameraShake);
  }
  if (manilaPhys.cashEarned > 0) {
    audioEngine.playStudPickup();
    onCollectStudCash?.(manilaPhys.cashEarned);
  }

  const camLerp = 1 - Math.exp(-8.5 * dt);
  world.cameraX += (player.x - world.cameraX) * camLerp;
  world.cameraY += (player.y - world.cameraY) * camLerp;
}
