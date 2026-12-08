import { DistrictId, Landmark, RoadCorridorId, TransitRoute } from './types';

export const TILE_SIZE = 24;
export const MAP_COLS = 112;
export const MAP_ROWS = 88;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

// Tile codes for compact, fast 2D array lookup
export const TILE_WATER = 0; // Manila Bay & Pasig River
export const TILE_SAND_WALK = 1; // Baywalk / Promenade
export const TILE_GRASS = 2; // Parks (Luneta, UP Oval, Grounds)
export const TILE_SIDEWALK = 3; // Walkable concrete pavement
export const TILE_ROAD = 4; // Asphalt road (drivable + walkable)
export const TILE_ROAD_HIGHWAY = 5; // EDSA / Major Highway
export const TILE_BRIDGE = 6; // Jones, Quezon, Guadalupe bridges
export const TILE_BUILDING = 7; // Solid building footprint
export const TILE_LRT_TRACK = 8; // Elevated LRT-1 track over Taft median (passable underneath on Taft lanes, solid pillars)
export const TILE_TREE = 9; // Palm / Acacia trees (decor, solid trunk)
export const TILE_FLOOD_ROAD = 10; // Flood-prone road (España / Taft low spots)

export const DISTRICT_LABELS: Record<DistrictId, string> = {
  sampaloc: 'Sampaloc',
  ubelt: 'University Belt',
  quiapo: 'Quiapo',
  divisoria: 'Divisoria',
  intramuros: 'Intramuros',
  luneta: 'Rizal Park (Luneta)',
  taft: 'Taft Avenue',
  makati: 'Makati CBD',
  bgc: 'Bonifacio Global City',
  ortigas: 'Ortigas Center',
  cubao: 'Cubao',
  katipunan: 'Katipunan / UP Diliman',
};

export const LANDMARKS: Landmark[] = [
  {
    id: 'sampaloc_dorm',
    name: "Aling Nena's Bedspace",
    shortName: 'Home Dorm',
    district: 'sampaloc',
    tileX: 59,
    tileY: 4,
    width: 7,
    height: 5,
    interactX: 62.5 * TILE_SIZE,
    interactY: 9.6 * TILE_SIZE,
    category: 'home',
    color: '#d6c5a9',
    roofColor: '#9a3412',
    description: 'Your cramped but cozy Sampaloc bedspace near España. Rest to recover Energy, review notes, or pay rent.',
    services: ['Sleep & Recover (+68 Energy)', 'Desk Review (+5 Academics)', 'Pay Weekly Rent'],
  },
  {
    id: 'ubelt_campus',
    name: 'U-Belt State University',
    shortName: 'U-Belt Campus',
    district: 'ubelt',
    tileX: 48,
    tileY: 17,
    width: 14,
    height: 8,
    interactX: 55 * TILE_SIZE,
    interactY: 16.2 * TILE_SIZE,
    category: 'campus',
    color: '#e7dfd1',
    roofColor: '#7f1d1d',
    description: 'Historic University Belt campus along España & Recto. Attend classes, brave the Registrar queue, and defend your thesis.',
    services: ['Class & Quiz (+5 to +11 Acad)', 'Registrar / Pay Tuition', 'Final Defense'],
  },
  {
    id: 'recto_hub',
    name: 'Recto Xerox & Pisonet',
    shortName: 'Recto Ave',
    district: 'ubelt',
    tileX: 33,
    tileY: 5,
    width: 7,
    height: 4,
    interactX: 36.5 * TILE_SIZE,
    interactY: 9.6 * TILE_SIZE,
    category: 'job',
    color: '#cbd5e1',
    roofColor: '#1e3a8a',
    description: 'Bustling Recto Ave printing stalls, bookbinders, and pisonet shops. Freelance tutor & thesis printing hub.',
    services: ['Tutor / Xerox Gig', 'Print Reviewers (₱80)'],
  },
  {
    id: 'divisoria_market',
    name: 'Divisoria & Karinderya',
    shortName: 'Divisoria',
    district: 'divisoria',
    tileX: 18,
    tileY: 18,
    width: 9,
    height: 7,
    interactX: 22.5 * TILE_SIZE,
    interactY: 25.6 * TILE_SIZE,
    category: 'market',
    color: '#f5d0a9',
    roofColor: '#b45309',
    description: 'Manila budget haven! Grab ₱65 Siomai Rice or Pancit Canton meals and cheap school supplies.',
    services: ['Budget Karinderya Meal (₱65)', 'Buy School Supplies (₱150)'],
  },
  {
    id: 'quiapo_hub',
    name: 'Quiapo Jeepney Terminal',
    shortName: 'Quiapo Hub',
    district: 'quiapo',
    tileX: 31,
    tileY: 18,
    width: 5,
    height: 6,
    interactX: 33.5 * TILE_SIZE,
    interactY: 24.6 * TILE_SIZE,
    category: 'transit',
    color: '#efe2c6',
    roofColor: '#78350f',
    description: 'Iconic Plaza Miranda & Quiapo jeepney crossroads connecting España, Taft, Divisoria, and Cubao.',
    services: ['Board Jeepney Routes', 'Delivery Runner Side Gig'],
  },
  {
    id: 'intramuros_cafe',
    name: 'Intramuros Heritage Walls',
    shortName: 'Intramuros',
    district: 'intramuros',
    tileX: 18,
    tileY: 33,
    width: 9,
    height: 7,
    interactX: 22.5 * TILE_SIZE,
    interactY: 40.8 * TILE_SIZE,
    category: 'romance',
    color: '#c8b89a',
    roofColor: '#5c4033',
    description: 'Cobblestone streets and quiet heritage coffee spots inside the Walled City. Ideal for study dates.',
    services: ['Hangout / Romance Date (₱90)', 'Budget Meal (₱65 · +32 Energy)'],
  },
  {
    id: 'luneta_park',
    name: 'Rizal Park (Luneta)',
    shortName: 'Luneta Park',
    district: 'luneta',
    tileX: 18,
    tileY: 45,
    width: 11,
    height: 7,
    interactX: 23.5 * TILE_SIZE,
    interactY: 44.2 * TILE_SIZE,
    category: 'romance',
    color: '#d9d0b8',
    roofColor: '#3f6212',
    description: 'Historic Rizal Monument and breezy gardens off Roxas Blvd. Great for campus org meets and evening strolls.',
    services: ['Free Evening Stroll (+18 Energy, +6 Social)'],
  },
  {
    id: 'baywalk_sunset',
    name: 'Manila Baywalk',
    shortName: 'Manila Baywalk',
    district: 'luneta',
    tileX: 13,
    tileY: 58,
    width: 3,
    height: 9,
    interactX: 16.5 * TILE_SIZE,
    interactY: 62.5 * TILE_SIZE,
    category: 'romance',
    color: '#64748b',
    roofColor: '#0e7490',
    description: 'Famous Manila Bay sunset promenade along Roxas Blvd with fishball carts and warm ocean breeze.',
    services: ['Sunset Date Spot (₱90)', 'Street Meal (₱65 · +32 Energy)'],
  },
  {
    id: 'pgh_taft',
    name: 'Taft Medical & LRT-1',
    shortName: 'Taft / PGH',
    district: 'taft',
    tileX: 28,
    tileY: 57,
    width: 7,
    height: 7,
    interactX: 35.5 * TILE_SIZE,
    interactY: 60.5 * TILE_SIZE,
    category: 'campus',
    color: '#e2e8f0',
    roofColor: '#0369a1',
    description: 'Major public hospital and LRT-1 Pedro Gil/Vito Cruz academic corridor along Taft Avenue.',
    services: ['Clinical Duty / Study', 'LRT-1 Station'],
  },
  {
    id: 'vito_cruz_hub',
    name: 'Taft Indie Lounge',
    shortName: 'Vito Cruz',
    district: 'taft',
    tileX: 43,
    tileY: 64,
    width: 8,
    height: 6,
    interactX: 47 * TILE_SIZE,
    interactY: 63.2 * TILE_SIZE,
    category: 'romance',
    color: '#d1d5db',
    roofColor: '#065f46',
    description: 'Student cafes, indie gig space, and university review center right beside LRT-1 Vito Cruz.',
    services: ['Campus Music Night', 'Group Study Session'],
  },
  {
    id: 'makati_bpo',
    name: 'Makati Ayala BPO Tower',
    shortName: 'Makati CBD',
    district: 'makati',
    tileX: 66,
    tileY: 58,
    width: 12,
    height: 10,
    interactX: 72 * TILE_SIZE,
    interactY: 57.2 * TILE_SIZE,
    category: 'job',
    color: '#94a3b8',
    roofColor: '#1e293b',
    description: 'Glass skyscrapers of Ayala Avenue. High-paying night-shift BPO & internship hub.',
    services: ['Night-Shift BPO Work', 'Corporate Internship'],
  },
  {
    id: 'bgc_cafe',
    name: 'BGC High Street Cafe',
    shortName: 'BGC Hub',
    district: 'bgc',
    tileX: 95,
    tileY: 60,
    width: 10,
    height: 9,
    interactX: 94.2 * TILE_SIZE,
    interactY: 64.5 * TILE_SIZE,
    category: 'job',
    color: '#e2e8f0',
    roofColor: '#0f766e',
    description: 'Trendy Bonifacio Global City specialty cafe & creative studio. Part-time barista & media gigs.',
    services: ['Barista Delivery Hustle', 'Cafe Meal (₱65 · +32 Energy)'],
  },
  {
    id: 'cubao_terminal',
    name: 'Cubao Transit & Fast-Food',
    shortName: 'Cubao Hub',
    district: 'cubao',
    tileX: 75,
    tileY: 18,
    width: 9,
    height: 7,
    interactX: 79.5 * TILE_SIZE,
    interactY: 17.2 * TILE_SIZE,
    category: 'job',
    color: '#fcd34d',
    roofColor: '#dc2626',
    description: 'Araneta Cubao EDSA nexus! Jeepney dispatch, Jollibee-style fast-food crew shifts, and provincial buses.',
    services: ['Fast-Food Delivery Hustle', 'Meal (₱65 · +32 Energy)', 'EDSA Transit Hub'],
  },
  {
    id: 'up_katipunan',
    name: 'UP Diliman / Katipunan',
    shortName: 'UP Diliman',
    district: 'katipunan',
    tileX: 94,
    tileY: 7,
    width: 12,
    height: 9,
    interactX: 100 * TILE_SIZE,
    interactY: 16.8 * TILE_SIZE,
    category: 'campus',
    color: '#e5ded2',
    roofColor: '#7f1d1d',
    description: 'Acacia-lined Academic Oval, Oblation Plaza, and CHED/DOST Regional Scholarship Center in Quezon City.',
    services: ['Scholarship Center', 'Academic Seminar (+10 Academics)'],
  },
];

export const TRANSIT_ROUTES: TransitRoute[] = [
  {
    id: 'jeep_espana_taft',
    name: 'Jeepney: España – Quiapo – Taft',
    mode: 'jeepney',
    color: '#f59e0b',
    fareStudent: 13,
    baseMinutes: 18,
    corridor: 'espana',
    stops: ['sampaloc_dorm', 'ubelt_campus', 'quiapo_hub', 'pgh_taft', 'vito_cruz_hub'],
  },
  {
    id: 'jeep_recto_cubao',
    name: 'Jeepney: Divisoria – Recto – Cubao – UP',
    mode: 'jeepney',
    color: '#ef4444',
    fareStudent: 15,
    baseMinutes: 22,
    corridor: 'recto',
    stops: ['divisoria_market', 'recto_hub', 'ubelt_campus', 'cubao_terminal', 'up_katipunan'],
  },
  {
    id: 'lrt1_taft',
    name: 'LRT-1 Elevated: Recto – Central – Vito Cruz',
    mode: 'lrt1',
    color: '#22c55e',
    fareStudent: 20,
    baseMinutes: 10,
    corridor: 'taft',
    stops: ['recto_hub', 'intramuros_cafe', 'luneta_park', 'pgh_taft', 'vito_cruz_hub'],
  },
  {
    id: 'jeep_edsa_makati',
    name: 'EDSA Carousel / UV: Cubao – Makati – BGC',
    mode: 'jeepney',
    color: '#3b82f6',
    fareStudent: 25,
    baseMinutes: 28,
    corridor: 'edsa',
    stops: ['cubao_terminal', 'up_katipunan', 'makati_bpo', 'bgc_cafe'],
  },
  {
    id: 'trike_baywalk',
    name: 'TODA Tricycle: Luneta – Baywalk – Makati',
    mode: 'tricycle',
    color: '#06b6d4',
    fareStudent: 30,
    baseMinutes: 14,
    corridor: 'buendia',
    stops: ['intramuros_cafe', 'luneta_park', 'baywalk_sunset', 'makati_bpo'],
  },
];

// Build deterministic 2D Metro Manila tile grid
export function buildManilaGrid(): Uint8Array {
  const grid = new Uint8Array(MAP_COLS * MAP_ROWS);

  const setTile = (x: number, y: number, tile: number) => {
    if (x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS) {
      grid[y * MAP_COLS + x] = tile;
    }
  };

  const fillRect = (x0: number, y0: number, w: number, h: number, tile: number) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setTile(x, y, tile);
      }
    }
  };

  // 1. Default urban concrete sidewalk / city blocks
  fillRect(0, 0, MAP_COLS, MAP_ROWS, TILE_SIDEWALK);

  // 2. Manila Bay along Western coastline (x = 0..10, slight organic curve)
  for (let y = 0; y < MAP_ROWS; y++) {
    const bayEdge = 10 + Math.round(Math.sin(y * 0.14) * 1.2);
    fillRect(0, y, bayEdge, 1, TILE_WATER);
    setTile(bayEdge, y, TILE_SAND_WALK);
    setTile(bayEdge + 1, y, TILE_SAND_WALK);
  }

  // 3. Pasig River winding East-West around y = 28..31
  for (let x = 8; x < MAP_COLS; x++) {
    const riverY = 28 + Math.round(Math.sin(x * 0.09) * 1.4);
    fillRect(x, riverY, 1, 4, TILE_WATER);
  }

  // 4. Green parks & campus lawns
  fillRect(17, 44, 15, 10, TILE_GRASS); // Rizal Park (Luneta)
  fillRect(91, 4, 18, 16, TILE_GRASS); // UP Diliman Academic Oval
  fillRect(46, 17, 18, 9, TILE_GRASS); // U-Belt Campus Grounds
  fillRect(93, 57, 15, 16, TILE_GRASS); // BGC Parks

  // 5. Major Real Metro Manila Roads & Arteries
  // Roxas Boulevard (North-South along Manila Bay, x = 13..15)
  fillRect(13, 4, 3, MAP_ROWS - 8, TILE_ROAD);

  // España Boulevard (East-West through Sampaloc/U-Belt, y = 10..12, flood-prone!)
  fillRect(30, 10, 58, 3, TILE_FLOOD_ROAD);

  // Recto Avenue (East-West x = 14..88, y = 14..16)
  fillRect(14, 14, 74, 3, TILE_ROAD);

  // North Sampaloc / Dapitan St (y = 3..3) & Katipunan Ave (x = 90..92, y = 4..24)
  fillRect(42, 2, 50, 2, TILE_ROAD);
  fillRect(90, 4, 3, 22, TILE_ROAD);

  // Quirino / Pedro Gil Ave (South of Luneta, y = 41..43, x = 14..90)
  fillRect(14, 41, 76, 3, TILE_ROAD);

  // Gil Puyat (Buendia) / Ayala Ave (y = 53..55, x = 14..108)
  fillRect(14, 53, 94, 3, TILE_ROAD);

  // Vito Cruz / Kalayaan Ave (y = 74..76, x = 14..108)
  fillRect(14, 74, 94, 3, TILE_ROAD);

  // Taft Avenue (North-South corridor, x = 36..39, y = 14..84)
  fillRect(36, 14, 4, 70, TILE_ROAD);
  // Flood-prone dip along Taft near Vito Cruz/PGH
  fillRect(36, 56, 4, 5, TILE_FLOOD_ROAD);

  // Quezon Blvd / Quiapo-Lawton connector (x = 42..44, y = 10..44)
  fillRect(42, 10, 3, 34, TILE_ROAD);

  // Divisoria / Binondo N-S connector (x = 28..30, y = 10..43)
  fillRect(28, 10, 3, 33, TILE_ROAD);

  // Makati Ayala / Paseo N-S connector (x = 64..66, y = 41..78)
  fillRect(64, 41, 3, 37, TILE_ROAD);

  // EDSA 5-lane Highway (x = 85..89, y = 2..85)
  fillRect(85, 2, 5, 83, TILE_ROAD_HIGHWAY);

  // Ortigas / Katipunan East connector (y = 24..26, x = 42..108)
  fillRect(42, 24, 66, 3, TILE_ROAD);

  // Bridges across Pasig River (override water!)
  fillRect(28, 26, 3, 9, TILE_BRIDGE); // Jones Bridge
  fillRect(36, 26, 4, 9, TILE_BRIDGE); // LRT-1 / McArthur Bridge
  fillRect(42, 26, 3, 9, TILE_BRIDGE); // Quezon Bridge
  fillRect(85, 26, 5, 9, TILE_BRIDGE); // Guadalupe EDSA Bridge

  // Elevated LRT-1 track down the Taft median (visual rail strip on x = 37, still drivable around x=36,38,39)
  for (let y = 16; y < 82; y++) {
    if (y % 4 === 0) {
      setTile(37, y, TILE_LRT_TRACK);
    }
  }

  // 6. Decorative filler city buildings (respecting streets & landmarks)
  const fillerBlocks: Array<[number, number, number, number]> = [
    // Sampaloc apartments
    [45, 5, 5, 4],
    [52, 5, 5, 4],
    [68, 5, 6, 4],
    [76, 5, 6, 4],
    // Divisoria / Tondo shophouses
    [17, 5, 8, 6],
    // Quiapo / Sampaloc south
    [66, 18, 6, 5],
    // Ermita / Malate blocks
    [19, 68, 7, 5],
    [28, 68, 6, 5],
    [44, 46, 8, 5],
    [54, 46, 8, 5],
    // Makati skyscrapers
    [54, 58, 8, 8],
    [79, 58, 4, 9],
    [68, 78, 12, 6],
    [44, 78, 14, 6],
    // Ortigas towers
    [94, 32, 10, 8],
    [94, 43, 10, 7],
    // BGC blocks
    [96, 78, 10, 6],
  ];

  for (const [bx, by, bw, bh] of fillerBlocks) {
    fillRect(bx, by, bw, bh, TILE_BUILDING);
  }

  // 7. Landmark footprints (solid buildings except Baywalk open promenade & Luneta open monument lawn)
  for (const lm of LANDMARKS) {
    if (lm.id === 'baywalk_sunset') {
      fillRect(lm.tileX, lm.tileY, lm.width, lm.height, TILE_SAND_WALK);
    } else if (lm.id === 'luneta_park') {
      // Small monument center inside Luneta lawn
      fillRect(lm.tileX + 4, lm.tileY + 2, 3, 3, TILE_BUILDING);
    } else {
      fillRect(lm.tileX, lm.tileY, lm.width, lm.height, TILE_BUILDING);
    }
  }

  // 8. Coconut palms along Roxas Blvd Baywalk & acacia trees in Luneta / UP Diliman
  for (let y = 8; y < MAP_ROWS - 6; y += 5) {
    if (grid[y * MAP_COLS + 12] === TILE_SAND_WALK || grid[y * MAP_COLS + 12] === TILE_SIDEWALK) {
      setTile(12, y, TILE_TREE);
    }
  }
  const parkTrees: Array<[number, number]> = [
    [19, 46], [27, 46], [19, 51], [27, 51],
    [93, 6], [106, 6], [93, 17], [106, 17],
    [47, 23], [62, 23],
  ];
  for (const [tx, ty] of parkTrees) {
    if (grid[ty * MAP_COLS + tx] === TILE_GRASS) {
      setTile(tx, ty, TILE_TREE);
    }
  }

  return grid;
}

export const MANILA_GRID = buildManilaGrid();

export function getTileAt(tileX: number, tileY: number): number {
  if (tileX < 0 || tileY < 0 || tileX >= MAP_COLS || tileY >= MAP_ROWS) {
    return TILE_BUILDING;
  }
  return MANILA_GRID[tileY * MAP_COLS + tileX];
}

export function isSolidTile(tile: number): boolean {
  return tile === TILE_WATER || tile === TILE_BUILDING || tile === TILE_TREE;
}

export function isDrivableTile(tile: number): boolean {
  return (
    tile === TILE_ROAD ||
    tile === TILE_ROAD_HIGHWAY ||
    tile === TILE_BRIDGE ||
    tile === TILE_FLOOD_ROAD ||
    tile === TILE_LRT_TRACK
  );
}

export function isWorldPointSolid(wx: number, wy: number, radius = 8): boolean {
  const minTx = Math.floor((wx - radius) / TILE_SIZE);
  const maxTx = Math.floor((wx + radius) / TILE_SIZE);
  const minTy = Math.floor((wy - radius) / TILE_SIZE);
  const maxTy = Math.floor((wy + radius) / TILE_SIZE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isSolidTile(getTileAt(tx, ty))) {
        return true;
      }
    }
  }
  return false;
}

export function isWorldPointFlooded(wx: number, wy: number): boolean {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  return getTileAt(tx, ty) === TILE_FLOOD_ROAD;
}

export function getDistrictAt(wx: number, wy: number): DistrictId {
  const tx = wx / TILE_SIZE;
  const ty = wy / TILE_SIZE;
  if (ty < 28) {
    if (tx < 31) return 'divisoria';
    if (tx < 45 && ty > 16) return 'quiapo';
    if (tx >= 88) return 'katipunan';
    if (tx >= 72) return 'cubao';
    if (ty < 13) return 'sampaloc';
    return 'ubelt';
  }
  if (tx >= 91 && ty < 52) return 'ortigas';
  if (tx >= 91) return 'bgc';
  if (tx >= 58 && ty >= 52) return 'makati';
  if (tx < 30 && ty < 43) return 'intramuros';
  if (tx < 32 && ty < 68) return 'luneta';
  return 'taft';
}

export function getStreetNameAt(wx: number, wy: number): string {
  const tx = wx / TILE_SIZE;
  const ty = wy / TILE_SIZE;
  if (tx >= 84 && tx <= 90) return 'EDSA Highway';
  if (tx >= 12 && tx <= 16) return 'Roxas Blvd';
  if (tx >= 35 && tx <= 40 && ty >= 14) return 'Taft Ave (LRT-1)';
  if (ty >= 9 && ty <= 13 && tx >= 30 && tx <= 88) return 'España Blvd';
  if (ty >= 14 && ty <= 17 && tx >= 14 && tx <= 88) return 'Recto Ave / Morayta';
  if (ty >= 52 && ty <= 56) return 'Gil Puyat / Ayala Ave';
  if (ty >= 40 && ty <= 44) return 'Pedro Gil / Quirino Ave';
  if (ty >= 73 && ty <= 77) return 'Vito Cruz / Kalayaan Ave';
  if (ty >= 24 && ty <= 27 && tx >= 42) return 'Aurora / Ortigas Ave';
  if (tx >= 89 && tx <= 93 && ty < 26) return 'Katipunan Ave';
  return DISTRICT_LABELS[getDistrictAt(wx, wy)];
}

export function getCorridorAt(wx: number, wy: number): RoadCorridorId {
  const tx = wx / TILE_SIZE;
  const ty = wy / TILE_SIZE;
  if (tx >= 83 && tx <= 92) return 'edsa';
  if (ty >= 9 && ty <= 14) return 'espana';
  if (tx >= 34 && tx <= 42) return 'taft';
  if (tx <= 18) return 'roxas';
  if (ty >= 14 && ty <= 20) return 'recto';
  return 'buendia';
}

export function getLandmarkById(id: string): Landmark {
  return LANDMARKS.find((l) => l.id === id) ?? LANDMARKS[0];
}

// Player spawns right on open pavement south of Sampaloc Dorm, facing España Blvd
export const PLAYER_SPAWN = {
  x: 62.5 * TILE_SIZE,
  y: 10.5 * TILE_SIZE,
};
