import { NpcEntity, SchoolZone } from './types';
import { TILE_SIZE } from './manilaMap';

// Separate dedicated 3D U-Belt State University Interior Campus Map!
export const SCHOOL_COLS = 36;
export const SCHOOL_ROWS = 28;
export const SCHOOL_WIDTH = SCHOOL_COLS * TILE_SIZE;
export const SCHOOL_HEIGHT = SCHOOL_ROWS * TILE_SIZE;

// School tile codes
export const STILE_WALL = 0; // Solid perimeter or partition wall
export const STILE_HALLWAY = 1; // Polished cream/terrazzo indoor corridor tile
export const STILE_COURTYARD = 2; // Outdoor central campus quad paving
export const STILE_GRASS = 3; // Landscaped campus quad lawn
export const STILE_CLASSROOM = 4; // Warm wood/linoleum lecture hall floor
export const STILE_REGISTRAR = 5; // Cool slate registrar & cashier floor
export const STILE_LIBRARY = 6; // Carpeted quiet university library floor
export const STILE_CANTEEN = 7; // Checkered school canteen floor
export const STILE_PROP_SOLID = 8; // Solid interior furniture/counters/bookshelves

export const SCHOOL_ZONES: SchoolZone[] = [
  {
    id: 'school_exit_gate',
    name: 'University Main Gate',
    shortName: 'Exit to España Blvd',
    roomLabel: 'Main Gate',
    interactX: 18 * TILE_SIZE,
    interactY: 25 * TILE_SIZE,
    color: '#22c55e',
    actionKind: 'exit_gate',
    description: 'Step back out onto España Blvd & Recto Ave in Metro Manila.',
  },
  {
    id: 'school_classroom',
    name: 'Room 201 · Main Lecture Hall',
    shortName: 'Lecture Hall',
    roomLabel: 'Room 201',
    interactX: 7 * TILE_SIZE,
    interactY: 16 * TILE_SIZE,
    color: '#38bdf8',
    actionKind: 'classroom',
    description: 'Attend your scheduled major lecture, take quizzes, or defend your thesis.',
  },
  {
    id: 'school_registrar',
    name: 'Registrar & Cashier Window',
    shortName: 'Registrar Office',
    roomLabel: 'Registrar',
    interactX: 9 * TILE_SIZE,
    interactY: 7 * TILE_SIZE,
    color: '#facc15',
    actionKind: 'registrar',
    description: 'Pay tuition installments in person, submit enrollment forms, or play Registrar Stamp Rush.',
  },
  {
    id: 'school_library',
    name: 'Main University Library & ComLab',
    shortName: 'Campus Library',
    roomLabel: 'Library',
    interactX: 27 * TILE_SIZE,
    interactY: 7 * TILE_SIZE,
    color: '#a78bfa',
    actionKind: 'library',
    description: 'Quiet study desks and thesis research terminals (+6 Academics, max 1/day).',
  },
  {
    id: 'school_canteen',
    name: 'Campus Canteen & Tambayan',
    shortName: 'School Canteen',
    roomLabel: 'Canteen',
    interactX: 29 * TILE_SIZE,
    interactY: 16 * TILE_SIZE,
    color: '#fb923c',
    actionKind: 'canteen',
    description: 'Grab budget ₱55 Siomai Rice & Gulaman (+34 Energy) or grill Tusok-Tusok snacks!',
  },
];

// Player enters cleanly just inside the Main Gate facing North into the sunny Campus Courtyard
export const SCHOOL_SPAWN = {
  x: 18 * TILE_SIZE,
  y: 23.2 * TILE_SIZE,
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

  // 1. Outer perimeter walls
  fillRect(0, 0, SCHOOL_COLS, SCHOOL_ROWS, STILE_WALL);

  // 2. Main interior open floor (hallways connecting all 4 wings around the central courtyard)
  fillRect(1, 1, SCHOOL_COLS - 2, SCHOOL_ROWS - 2, STILE_HALLWAY);

  // 3. Central Campus Quad Courtyard (open sunlit plaza in the center: x=13..22, y=11..22)
  fillRect(13, 11, 10, 12, STILE_COURTYARD);
  // Decorative lawn quadrants with wide center cross paths (x=17..18 and y=16..17 open!)
  fillRect(14, 12, 3, 4, STILE_GRASS);
  fillRect(19, 12, 3, 4, STILE_GRASS);
  fillRect(14, 18, 3, 4, STILE_GRASS);
  fillRect(19, 18, 3, 4, STILE_GRASS);

  // 4. Four Distinct Academic Wings with Wide 3-Tile Doorways!

  // Wing A (West): Lecture Classroom (Room 201) x=1..11, y=12..23
  fillRect(1, 12, 11, 12, STILE_CLASSROOM);
  // Partition walls around Classroom
  fillRect(1, 11, 11, 1, STILE_WALL);
  fillRect(11, 11, 1, 13, STILE_WALL);
  fillRect(1, 23, 11, 1, STILE_WALL);
  // Wide doorway from Courtyard/Hallway into Classroom (x=11, y=15..18)
  fillRect(11, 15, 1, 4, STILE_HALLWAY);

  // Wing B (North-West): Registrar & Cashier Office x=1..15, y=1..9
  fillRect(1, 1, 15, 9, STILE_REGISTRAR);
  fillRect(1, 9, 15, 1, STILE_WALL);
  fillRect(15, 1, 1, 9, STILE_WALL);
  // Wide doorway into Registrar (x=7..11, y=9)
  fillRect(7, 9, 5, 1, STILE_HALLWAY);
  // Solid Registrar counter desk along North wall (y=3, x=3..12)
  fillRect(3, 3, 10, 1, STILE_PROP_SOLID);

  // Wing C (North-East): University Library & ComLab x=20..34, y=1..9
  fillRect(20, 1, 15, 9, STILE_LIBRARY);
  fillRect(20, 9, 15, 1, STILE_WALL);
  fillRect(20, 1, 1, 9, STILE_WALL);
  // Wide doorway into Library (x=25..29, y=9)
  fillRect(25, 9, 5, 1, STILE_HALLWAY);
  // Wall-anchored bookshelves along North & East library walls (clear of interact zone at x=27, y=7!)
  fillRect(22, 2, 4, 1, STILE_PROP_SOLID);
  fillRect(29, 2, 4, 1, STILE_PROP_SOLID);
  fillRect(33, 3, 1, 4, STILE_PROP_SOLID);

  // Wing D (East): School Canteen & Tambayan x=24..34, y=12..23
  fillRect(24, 12, 11, 12, STILE_CANTEEN);
  fillRect(24, 11, 11, 1, STILE_WALL);
  fillRect(24, 11, 1, 13, STILE_WALL);
  fillRect(24, 23, 11, 1, STILE_WALL);
  // Wide doorway from Courtyard/Hallway into Canteen (x=24, y=15..18)
  fillRect(24, 15, 1, 4, STILE_HALLWAY);
  // Canteen serving counter along East wall (x=32, y=13..20)
  fillRect(32, 13, 1, 8, STILE_PROP_SOLID);

  // Classroom student desk rows (left half of Room 201, keeping interact podium at x=7, y=16 completely clear!)
  fillRect(3, 14, 2, 1, STILE_PROP_SOLID);
  fillRect(3, 18, 2, 1, STILE_PROP_SOLID);
  fillRect(3, 21, 2, 1, STILE_PROP_SOLID);
  fillRect(7, 20, 2, 1, STILE_PROP_SOLID);

  // Guardhouse booth beside Main Gate (x=13..14, y=25)
  fillRect(13, 25, 2, 1, STILE_PROP_SOLID);
  // Keep Main Gate exit hallway spacious (x=15..21, y=23..26)
  fillRect(15, 23, 7, 4, STILE_HALLWAY);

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
  return tile === STILE_WALL || tile === STILE_PROP_SOLID;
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
  if (tile === STILE_COURTYARD || tile === STILE_GRASS) return 'Central Campus Quad';
  if (ty >= 23) return 'University Main Gate';
  return 'Campus Main Corridor';
}

export function getSchoolZoneById(id: string): SchoolZone | undefined {
  return SCHOOL_ZONES.find((z) => z.id === id);
}

/**
 * Creates authentic, interactive Campus Human NPCs walking and working inside U-Belt State University!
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
      15.5,
      24.5,
      'none',
      0,
      '#c68642',
      '#111827',
      '#1e40af',
      '#0f172a',
      false,
      'Good day, Iskolar! Wear your school ID properly inside campus.',
      'Room 201 is on the West wing, Registrar is North-West, Library is North-East, and Canteen is East!'
    ),
    mk(
      's_prof',
      'Prof. Santos',
      'Department Faculty',
      5.5,
      15.5,
      'none',
      0,
      '#d9a072',
      '#475569',
      '#f8fafc',
      '#1e293b',
      false,
      'Welcome to Room 201! Ready for today’s lecture and graded recitation?',
      'Attending class during your scheduled Morning or Afternoon period earns a +2 On-Time Bonus!'
    ),
    mk(
      's_registrar',
      'Ms. Reyes',
      'Registrar Officer',
      8.5,
      5.0,
      'none',
      0,
      '#e2b591',
      '#1f1713',
      '#7f1d1d',
      '#1e293b',
      false,
      'Next in line! Have your student form and tuition payment ready at the counter.',
      'Step up to the yellow Registrar marker to pay tuition in person or play Registrar Stamp Rush.'
    ),
    mk(
      's_librarian',
      'Ma’am Cruz',
      'Head Librarian',
      26.5,
      4.5,
      'none',
      0,
      '#d8a47f',
      '#334155',
      '#5b21b6',
      '#1e293b',
      false,
      'Shhh… welcome to the Main Library. Quiet study tables are open all day!',
      'Even on Sundays or PH Holidays when regular classes are off, you can still review here!'
    ),
    mk(
      's_canteen',
      'Ate Linda',
      'Canteen Vendor',
      30.5,
      15.5,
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
      17.5,
      16.5,
      'h',
      3.5,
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
      17.5,
      10.2,
      'h',
      5.0,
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
      12.3,
      16.5,
      'v',
      3.5,
      '#b87a4b',
      '#1f1b18',
      '#0f766e',
      '#0f172a',
      true,
      'Grabe ang init sa España kanina! Buti na lang may aircon sa Library.',
      'Need extra baon? Check Recto Xerox, Cubao Fast-Food, or Makati BPO for side hustles.'
    ),
    mk(
      's_student_4',
      'Rica',
      'Nursing Classmate',
      22.8,
      16.5,
      'v',
      3.5,
      '#e2b591',
      '#1f1713',
      '#f8fafc',
      '#334155',
      true,
      'Kape muna sa canteen bago afternoon lab! Huwag magpa-low energy.',
      'If your Energy hits 0, you risk burnout—always eat at the Canteen or rest at Sampaloc Dorm.'
    ),
  ];
}
