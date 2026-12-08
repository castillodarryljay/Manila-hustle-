import { NpcEntity, SchoolZone } from './types';
import { TILE_SIZE } from './manilaMap';
import { TILE_M } from './scale3d';

// True-to-human-scale 3D U-Belt State University Campus Map!
// 56 x 46 tiles @ 3.0m/tile = 168m x 138m authentic Philippine university grounds
export const SCHOOL_COLS = 56;
export const SCHOOL_ROWS = 46;
export const SCHOOL_WIDTH = SCHOOL_COLS * TILE_SIZE;
export const SCHOOL_HEIGHT = SCHOOL_ROWS * TILE_SIZE;
export const SCHOOL_WIDTH_M = SCHOOL_COLS * TILE_M; // 168m
export const SCHOOL_HEIGHT_M = SCHOOL_ROWS * TILE_M; // 138m

// School tile codes
export const STILE_WALL = 0; // Solid university building wall (cream stucco + wainscot)
export const STILE_HALLWAY = 1; // Covered Philippine university breezeway / colonnade walkway
export const STILE_COURTYARD = 2; // Sunlit Central Campus Quadrangle flagstone paving
export const STILE_GRASS = 3; // Shaded manicured Acacia campus lawns
export const STILE_CLASSROOM = 4; // Warm wood/linoleum lecture hall floor (Room 201)
export const STILE_REGISTRAR = 5; // Polished slate administration floor (Registrar & Cashier)
export const STILE_LIBRARY = 6; // Quiet carpeted library & ComLab floor
export const STILE_CANTEEN = 7; // Terracotta/checkered open-air canteen pavilion floor
export const STILE_PROP_SOLID = 8; // Solid desks, counters, bookshelves, guardhouse, flagpole plinth
export const STILE_COURT = 9; // Outdoor painted Philippine school basketball half-court
export const STILE_FENCE = 10; // Wrought-iron perimeter university fence with stone piers

export const SCHOOL_ZONES: SchoolZone[] = [
  {
    id: 'school_exit_gate',
    name: 'University Main Gate',
    shortName: 'Exit to España Blvd',
    roomLabel: 'Main Gate',
    interactX: 28 * TILE_SIZE,
    interactY: 43.2 * TILE_SIZE,
    color: '#22c55e',
    actionKind: 'exit_gate',
    description: 'Step back out through the Main Archway onto España Blvd in Metro Manila.',
  },
  {
    id: 'school_classroom',
    name: 'Room 201 · Main Lecture Hall',
    shortName: 'Lecture Hall',
    roomLabel: 'Room 201',
    interactX: 6.0 * TILE_SIZE,
    interactY: 25.0 * TILE_SIZE,
    color: '#38bdf8',
    actionKind: 'classroom',
    description: 'Attend your scheduled major lecture, take quizzes, or defend your thesis.',
  },
  {
    id: 'school_registrar',
    name: 'Registrar & Cashier Window',
    shortName: 'Registrar Office',
    roomLabel: 'Registrar',
    interactX: 15.5 * TILE_SIZE,
    interactY: 8.2 * TILE_SIZE,
    color: '#facc15',
    actionKind: 'registrar',
    description: 'Pay tuition installments in person, submit enrollment forms, or play Registrar Stamp Rush.',
  },
  {
    id: 'school_library',
    name: 'Main University Library & ComLab',
    shortName: 'Campus Library',
    roomLabel: 'Library',
    interactX: 40.5 * TILE_SIZE,
    interactY: 8.2 * TILE_SIZE,
    color: '#a78bfa',
    actionKind: 'library',
    description: 'Quiet study desks and thesis research terminals (+6 Academics, max 1/day).',
  },
  {
    id: 'school_canteen',
    name: 'Campus Canteen & Tambayan',
    shortName: 'School Canteen',
    roomLabel: 'Canteen',
    interactX: 48.0 * TILE_SIZE,
    interactY: 20.8 * TILE_SIZE,
    color: '#fb923c',
    actionKind: 'canteen',
    description: 'Grab budget ₱55 Siomai Rice & Gulaman (+34 Energy) or grill Tusok-Tusok snacks!',
  },
];

// Player spawns on the grand main promenade inside the University Gate facing North into the sunlit Quad!
export const SCHOOL_SPAWN = {
  x: 28 * TILE_SIZE,
  y: 40.5 * TILE_SIZE,
};

export function buildSchoolGrid(): Uint8Array {
  const grid = new Uint8Array(SCHOOL_COLS * SCHOOL_ROWS);

  const setTile = (x: number, y: number, tile: number) => {
    if (x >= 0 && x < SCHOOL_COLS && y >= 0 && y < SCHOOL_ROWS) {
      grid[y * SCHOOL_COLS + x] = tile;
    }
  };

  const fillRect = (x0: number, y0: number, w: number, h: number, tile: number) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setTile(x, y, tile);
      }
    }
  };

  // 1. Base outer perimeter walls (North, West, East) & Wrought-Iron Fence along South boundary
  fillRect(0, 0, SCHOOL_COLS, SCHOOL_ROWS, STILE_WALL);
  fillRect(1, 1, SCHOOL_COLS - 2, SCHOOL_ROWS - 2, STILE_COURTYARD);
  fillRect(0, SCHOOL_ROWS - 1, SCHOOL_COLS, 1, STILE_FENCE);

  // 2. Covered Philippine University Colonnade Breezeways framing the Central Academic Quadrangle
  // North Administration Breezeway (6m wide covered walkway)
  fillRect(12, 12, 32, 2, STILE_HALLWAY);
  // West Academic Hall Breezeway (6m wide covered walkway)
  fillRect(12, 14, 2, 24, STILE_HALLWAY);
  // East Canteen & Court Breezeway (6m wide covered walkway)
  fillRect(42, 14, 2, 24, STILE_HALLWAY);
  // South Covered Walkways flanking the Main Entrance Promenade
  fillRect(12, 38, 12, 2, STILE_HALLWAY);
  fillRect(32, 38, 12, 2, STILE_HALLWAY);

  // 3. Expansive Central Academic Quadrangle (x=14..41, y=14..37 -> 84m x 72m!)
  fillRect(14, 14, 28, 24, STILE_COURTYARD);

  // 4 Shaded Landscaped Acacia Lawns framing the wide 12m central cross walkways
  fillRect(16, 16, 8, 6, STILE_GRASS); // NW Lawn
  fillRect(32, 16, 8, 6, STILE_GRASS); // NE Lawn
  fillRect(16, 28, 8, 8, STILE_GRASS); // SW Lawn
  fillRect(32, 28, 8, 8, STILE_GRASS); // SE Lawn

  // Central Flagpole Marble Plinth (2x2 tiles dead center, with generous walkways on all 4 sides)
  fillRect(27, 24, 2, 2, STILE_PROP_SOLID);

  // 4. WING A (WEST): 2-Story Academic Hall & Room 201 Main Lecture Hall (x=1..11, y=14..38)
  fillRect(1, 14, 11, 25, STILE_WALL);
  // Spacious Room 201 Lecture Hall interior (x=2..10, y=19..30 -> 27m x 36m!)
  fillRect(2, 19, 9, 12, STILE_CLASSROOM);
  // Wide 4-tile (12m) double-doorway archway opening onto the West Covered Breezeway!
  fillRect(11, 23, 1, 4, STILE_HALLWAY);
  // North & South Student Study Alcoves flanking Room 201 along the West wing
  fillRect(2, 15, 9, 3, STILE_HALLWAY);
  fillRect(11, 16, 1, 2, STILE_HALLWAY);
  fillRect(2, 32, 9, 5, STILE_HALLWAY);
  fillRect(11, 34, 1, 2, STILE_HALLWAY);

  // Inside Room 201: Teacher's Dais & Podium on West side (clear of interact zone at x=6, y=25!)
  fillRect(3, 24, 1, 2, STILE_PROP_SOLID);
  // Realistic rows of wooden student armchair desks (right/north/south blocks, wide center aisle clear!)
  fillRect(7, 20, 2, 1, STILE_PROP_SOLID);
  fillRect(7, 22, 2, 1, STILE_PROP_SOLID);
  fillRect(7, 28, 2, 1, STILE_PROP_SOLID);
  fillRect(7, 30, 2, 1, STILE_PROP_SOLID);

  // 5. WING B & C (NORTH): Grand Neoclassical Administration & Main Library Building (x=1..54, y=1..11)
  fillRect(1, 1, 54, 11, STILE_WALL);

  // Central Grand University Lobby Atrium connecting the Quad straight into the North Building
  fillRect(24, 2, 8, 10, STILE_HALLWAY);

  // Wing B (North-West): Registrar & Cashier Office (x=8..22, y=3..10 -> 45m x 24m)
  fillRect(8, 3, 15, 8, STILE_REGISTRAR);
  // Wide 5-tile (15m) open entrance from North Breezeway into Registrar Lobby
  fillRect(13, 11, 5, 1, STILE_HALLWAY);
  // Registrar & Cashier wooden service counter with glass transaction windows (y=5, x=10..20)
  fillRect(10, 5, 11, 1, STILE_PROP_SOLID);

  // Wing C (North-East): Main University Library & ComLab (x=33..47, y=3..10 -> 45m x 24m)
  fillRect(33, 3, 15, 8, STILE_LIBRARY);
  // Wide 5-tile (15m) entrance from North Breezeway into Library
  fillRect(38, 11, 5, 1, STILE_HALLWAY);
  // Tall wooden library bookshelves + ComLab desk bays (well clear of interact zone at x=40.5, y=8.2!)
  fillRect(35, 4, 4, 1, STILE_PROP_SOLID);
  fillRect(42, 4, 4, 1, STILE_PROP_SOLID);
  fillRect(46, 6, 1, 3, STILE_PROP_SOLID);
  fillRect(34, 8, 2, 1, STILE_PROP_SOLID);

  // 6. WING D (EAST-NORTH): Open-Air Covered Campus Canteen & Tambayan Pavilion (x=44..53, y=14..26)
  fillRect(44, 14, 10, 13, STILE_CANTEEN);
  // Back wall along East perimeter (x=54 is already STILE_WALL), North kitchen wall (y=13..14)
  fillRect(44, 13, 11, 1, STILE_WALL);
  // Canteen serving counter along East side (x=52, y=16..24)
  fillRect(52, 16, 1, 9, STILE_PROP_SOLID);
  // Canteen picnic dining tables (clear central aisle at y=19..22!)
  fillRect(46, 16, 2, 1, STILE_PROP_SOLID);
  fillRect(49, 16, 2, 1, STILE_PROP_SOLID);
  fillRect(46, 24, 2, 1, STILE_PROP_SOLID);
  fillRect(49, 24, 2, 1, STILE_PROP_SOLID);

  // 7. WING E (EAST-SOUTH): Authentic Philippine School Basketball Half-Court (x=44..53, y=29..41 -> 30m x 39m!)
  fillRect(44, 29, 10, 13, STILE_COURT);
  // Regulation basketball hoop stanchion at North baseline of court
  fillRect(48, 30, 2, 1, STILE_PROP_SOLID);
  // East sideline spectator concrete bleachers
  fillRect(53, 33, 1, 5, STILE_PROP_SOLID);

  // 8. South Main Entrance Promenade & Security Guardhouse
  fillRect(24, 38, 8, 7, STILE_COURTYARD);
  // Guardhouse booth West of Main Gate (x=21..22, y=41..42)
  fillRect(21, 41, 2, 2, STILE_PROP_SOLID);
  // Landscaped campus border lawns flanking South perimeter fence
  fillRect(2, 40, 18, 4, STILE_GRASS);
  fillRect(34, 41, 8, 3, STILE_GRASS);

  return grid;
}

export const SCHOOL_GRID = buildSchoolGrid();

export function getSchoolTileAt(tileX: number, tileY: number): number {
  if (tileX < 0 || tileY < 0 || tileX >= SCHOOL_COLS || tileY >= SCHOOL_ROWS) {
    return STILE_WALL;
  }
  return SCHOOL_GRID[tileY * SCHOOL_COLS + tileX];
}

export function isSchoolTileSolid(tile: number): boolean {
  return tile === STILE_WALL || tile === STILE_PROP_SOLID || tile === STILE_FENCE;
}

export function isSchoolPointSolid(wx: number, wy: number, radius = 7): boolean {
  const minTx = Math.floor((wx - radius) / TILE_SIZE);
  const maxTx = Math.floor((wx + radius) / TILE_SIZE);
  const minTy = Math.floor((wy - radius) / TILE_SIZE);
  const maxTy = Math.floor((wy + radius) / TILE_SIZE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isSchoolTileSolid(getSchoolTileAt(tx, ty))) {
        return true;
      }
    }
  }
  return false;
}

export function getSchoolRoomNameAt(wx: number, wy: number): string {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  const tile = getSchoolTileAt(tx, ty);
  if (tile === STILE_CLASSROOM) return 'Room 201 · Lecture Hall';
  if (tile === STILE_REGISTRAR) return 'Registrar & Cashier';
  if (tile === STILE_LIBRARY) return 'University Library';
  if (tile === STILE_CANTEEN) return 'Campus Canteen';
  if (tile === STILE_COURT) return 'Campus Basketball Court';
  if (tile === STILE_COURTYARD || tile === STILE_GRASS) {
    if (ty >= 39) return 'University Main Gate';
    return 'Central Campus Quad';
  }
  if (ty >= 39) return 'University Main Gate';
  return 'Covered Campus Breezeway';
}

export function getSchoolZoneById(id: string): SchoolZone | undefined {
  return SCHOOL_ZONES.find((z) => z.id === id);
}

/**
 * Creates authentic, interactive Campus Human NPCs walking, studying, working, and shooting hoops
 * across U-Belt State University's true-to-life 168m x 138m campus!
 */
export function createSchoolNpcs(): NpcEntity[] {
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
    tip: string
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
  });

  return [
    mk(
      's_guard',
      'Kuya Jun',
      'Campus Security Guard',
      24.2,
      41.5,
      'none',
      0,
      '#c68642',
      '#111827',
      '#1e40af',
      '#0f172a',
      false,
      'Good day, Iskolar! Wear your school ID properly inside campus.',
      'Room 201 is in the West Academic Wing, Registrar & Library are in the North Admin Building, and the Canteen & Basketball Court are on the East side!'
    ),
    mk(
      's_prof',
      'Prof. Santos',
      'Department Faculty',
      4.3,
      24.5,
      'none',
      0,
      '#d9a072',
      '#475569',
      '#f8fafc',
      '#1e293b',
      false,
      'Welcome to Room 201! Take a seat and get ready for today’s lecture and graded recitation.',
      'Attending class during your scheduled Morning or Afternoon period earns a +2 On-Time Bonus!'
    ),
    mk(
      's_registrar',
      'Ms. Reyes',
      'Registrar Officer',
      15.0,
      6.4,
      'none',
      0,
      '#e2b591',
      '#1f1713',
      '#7f1d1d',
      '#1e293b',
      false,
      'Next in line! Have your student form and tuition payment ready at Window 2.',
      'Step up to the yellow Registrar marker to pay tuition in person or play Registrar Stamp Rush.'
    ),
    mk(
      's_librarian',
      'Ma’am Cruz',
      'Head Librarian',
      40.0,
      6.0,
      'none',
      0,
      '#d8a47f',
      '#334155',
      '#5b21b6',
      '#1e293b',
      false,
      'Shhh… welcome to the Main Library. Quiet study tables and ComLab PCs are open all day!',
      'Even on Sundays or PH Holidays when regular classes are off, you can still review here!'
    ),
    mk(
      's_canteen',
      'Ate Linda',
      'Canteen Vendor',
      50.3,
      20.2,
      'none',
      0,
      '#c68642',
      '#1c1917',
      '#ea580c',
      '#334155',
      false,
      'Kain na, anak! Fresh Siomai Rice, Turon, at malamig na Gulaman — ₱55 lang!',
      'Campus Canteen meals are ₱10 cheaper than outside and restore +34 Energy.'
    ),
    mk(
      's_student_1',
      'Jomar',
      'BSCS Blockmate',
      27.5,
      30.0,
      'v',
      4.5,
      '#d9a072',
      '#111827',
      '#2563eb',
      '#1e293b',
      true,
      'Pre! Nakita mo ba schedule natin ngayon? Ang haba ng pila sa Registrar kanina!',
      'Check your Student Portal [Tab] anytime to view the Philippine Academic Calendar and holidays.'
    ),
    mk(
      's_student_2',
      'Bea',
      'Student Council Officer',
      27.5,
      12.5,
      'h',
      8.0,
      '#e6be9a',
      '#3f2212',
      '#be123c',
      '#1e293b',
      true,
      'Hi Iskolar! Don’t forget to clear your tuition before Finals Week!',
      'Org tip: Talk to classmates around Manila and campus to hear live traffic and event updates.'
    ),
    mk(
      's_student_3',
      'Paolo',
      'Engineering Senior',
      12.5,
      25.0,
      'v',
      6.0,
      '#b87a4b',
      '#1f1b18',
      '#0f766e',
      '#0f172a',
      true,
      'Grabe ang init sa España kanina! Buti na lang may malawak na covered walkway dito.',
      'Need extra baon? Check Recto Xerox, Cubao Fast-Food, or Makati BPO for side hustles.'
    ),
    mk(
      's_student_4',
      'Rica',
      'Nursing Classmate',
      42.5,
      21.0,
      'v',
      5.5,
      '#e2b591',
      '#1f1713',
      '#f8fafc',
      '#334155',
      true,
      'Kape muna sa canteen bago afternoon lab! Huwag magpa-low energy.',
      'If your Energy hits 0, you risk burnout—always eat at the Canteen or rest at Sampaloc Dorm.'
    ),
    mk(
      's_varsity_1',
      'Miggy',
      'Varsity Point Guard',
      48.5,
      35.5,
      'h',
      2.5,
      '#c68642',
      '#111827',
      '#dc2626',
      '#0f172a',
      false,
      'Tara shootaround mamaya after dismissal! Maluwag ang half-court tuwing hapon!',
      'Balancing academics, energy, and social life keeps your standing strong through Finals.'
    ),
    mk(
      's_pepsquad_1',
      'Tasha',
      'Campus Pep Squad',
      20.0,
      24.5,
      'h',
      3.5,
      '#f1c8a5',
      '#271c19',
      '#f59e0b',
      '#1e293b',
      true,
      'Go U-Belt Iskolars! Flag ceremony starts early every Monday right here at the Quad!',
      'Weekdays have scheduled Morning (8:30 AM) and Afternoon (1:30 PM) classes—don’t be late!'
    ),
  ];
}
