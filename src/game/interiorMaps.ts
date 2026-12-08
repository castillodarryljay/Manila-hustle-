import { NpcEntity } from './types';
import { TILE_SIZE } from './manilaMap';

// Interior tile codes (shared across all 13 non-school establishment maps!)
export const ITILE_WALL = 0; // Solid perimeter or partition wall
export const ITILE_FLOOR = 1; // Primary walkable interior / courtyard floor
export const ITILE_ACCENT = 2; // Highlighted rug, counter apron, stage, or lane strip
export const ITILE_PROP = 3; // Solid interior furniture/equipment (beds, desks, counters, stalls)
export const ITILE_OUTDOOR = 4; // Open-air lawn / grass / park path
export const ITILE_WATER = 5; // Decorative fountain or Manila Bay ocean water (solid)
export const ITILE_FENCE = 6; // Low railing, seawall parapet, or garden fence (solid)

export type InteriorZoneActionKind =
  | 'exit_door'
  | 'dorm_sleep'
  | 'dorm_study'
  | 'dorm_rent'
  | 'wardrobe'
  | 'side_hustle'
  | 'eat_meal'
  | 'romance_date'
  | 'minigame'
  | 'campus_class'
  | 'campus_tuition'
  | 'luneta_unwind'
  | 'quest_hub';

export interface InteriorZone {
  id: string;
  name: string;
  shortName: string;
  roomLabel: string;
  interactX: number;
  interactY: number;
  color: string;
  actionKind: InteriorZoneActionKind;
  description: string;
}

export interface InteriorPropBox {
  tx: number;
  ty: number;
  w: number;
  h: number;
  heightM: number;
  kind:
    | 'bed'
    | 'desk'
    | 'counter'
    | 'wardrobe'
    | 'pc_station'
    | 'copier'
    | 'market_stall'
    | 'cafe_table'
    | 'stage'
    | 'monument'
    | 'fountain'
    | 'bench'
    | 'cart'
    | 'hospital_desk'
    | 'bpo_cubicle'
    | 'podium'
    | 'booth'
    | 'planter';
  color: string;
  accentColor?: string;
}

export type EstablishmentTheme =
  | 'dorm'
  | 'print_shop'
  | 'market'
  | 'terminal'
  | 'heritage_cafe'
  | 'park'
  | 'baywalk'
  | 'clinic'
  | 'indie_lounge'
  | 'bpo_office'
  | 'modern_cafe'
  | 'fastfood'
  | 'up_hall';

export interface InteriorMapDef {
  landmarkId: string;
  name: string;
  shortName: string;
  subtitle: string;
  theme: EstablishmentTheme;
  openAir: boolean; // True for Luneta, Baywalk, Quiapo Terminal, UP Plaza
  cols: number;
  rows: number;
  widthPx: number;
  heightPx: number;
  spawnX: number;
  spawnY: number;
  floorColor: string;
  accentColor: string;
  wallColor: string;
  trimColor: string;
  skyColor: string;
  grid: Uint8Array;
  zones: InteriorZone[];
  props: InteriorPropBox[];
  npcs: NpcEntity[];
}

function makeNpc(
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
): NpcEntity {
  return {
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
    speed: patrolAxis === 'none' ? 0 : 24,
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
  };
}

function buildInteriorGrid(
  cols: number,
  rows: number,
  openAir: boolean,
  painter: (
    fillRect: (x0: number, y0: number, w: number, h: number, tile: number) => void,
    setTile: (x: number, y: number, tile: number) => void
  ) => void
): Uint8Array {
  const grid = new Uint8Array(cols * rows);
  const setTile = (x: number, y: number, tile: number) => {
    if (x >= 0 && x < cols && y >= 0 && y < rows) {
      grid[y * cols + x] = tile;
    }
  };
  const fillRect = (x0: number, y0: number, w: number, h: number, tile: number) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setTile(x, y, tile);
      }
    }
  };

  // Perimeter border (walls for indoor rooms, low fence for open-air parks/plazas)
  fillRect(0, 0, cols, rows, openAir ? ITILE_FENCE : ITILE_WALL);
  fillRect(1, 1, cols - 2, rows - 2, ITILE_FLOOR);
  // Open south exit doorway gap on the perimeter (center 2 tiles)
  const midX = Math.floor(cols / 2);
  fillRect(midX - 1, rows - 1, 2, 1, ITILE_ACCENT);

  painter(fillRect, setTile);
  return grid;
}

function zone(
  id: string,
  name: string,
  shortName: string,
  roomLabel: string,
  tx: number,
  ty: number,
  color: string,
  actionKind: InteriorZoneActionKind,
  description: string
): InteriorZone {
  return {
    id,
    name,
    shortName,
    roomLabel,
    interactX: (tx + 0.5) * TILE_SIZE,
    interactY: (ty + 0.5) * TILE_SIZE,
    color,
    actionKind,
    description,
  };
}

function stampPropsIntoGrid(grid: Uint8Array, cols: number, rows: number, props: InteriorPropBox[]): void {
  for (const p of props) {
    for (let dy = 0; dy < p.h; dy++) {
      for (let dx = 0; dx < p.w; dx++) {
        const x = p.tx + dx;
        const y = p.ty + dy;
        if (x > 0 && x < cols - 1 && y > 0 && y < rows - 1) {
          grid[y * cols + x] = ITILE_PROP;
        }
      }
    }
  }
}

function createAllEstablishmentInteriors(): Record<string, InteriorMapDef> {
  const defs: InteriorMapDef[] = [];

  // 1. SAMPALOC DORM — Aling Nena's Bedspace (Cozy 3D PH Boarding House: Lobby, Study Desk, Bunk Bed, Wardrobe!)
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 2, ty: 2, w: 3, h: 2, heightM: 1.9, kind: 'bed', color: '#2563eb', accentColor: '#f8fafc' },
      { tx: 2, ty: 6, w: 2, h: 2, heightM: 2.1, kind: 'wardrobe', color: '#92400e', accentColor: '#fbbf24' },
      { tx: 7, ty: 2, w: 3, h: 1, heightM: 0.9, kind: 'desk', color: '#78350f', accentColor: '#38bdf8' },
      { tx: 13, ty: 2, w: 3, h: 2, heightM: 1.9, kind: 'bed', color: '#be123c', accentColor: '#fef3c7' },
      { tx: 12, ty: 9, w: 4, h: 1, heightM: 1.05, kind: 'counter', color: '#b45309', accentColor: '#fef08a' },
      { tx: 2, ty: 11, w: 3, h: 1, heightM: 0.95, kind: 'cafe_table', color: '#475569', accentColor: '#e2e8f0' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(6, 1, 6, 13, ITILE_ACCENT);
      fillRect(1, 9, 16, 2, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'sampaloc_dorm',
      name: "Aling Nena's Bedspace",
      shortName: 'Sampaloc Dorm',
      subtitle: 'Your Student Boarding House · España Blvd',
      theme: 'dorm',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#c8a97e',
      accentColor: '#9c7c54',
      wallColor: '#f3e8d2',
      trimColor: '#b45309',
      skyColor: '#1e293b',
      grid,
      props,
      zones: [
        zone('dorm_exit', 'Front Door · España Blvd', 'Exit to España Blvd', 'Doorway', 8.5, 14.2, '#22c55e', 'exit_door', 'Step outside onto España Boulevard.'),
        zone('dorm_bed', 'Student Bunk Bed', 'Sleep Until 6:30 AM', 'Bedroom', 3.5, 4.7, '#34d399', 'dorm_sleep', 'Rest until 6:30 AM tomorrow to restore +68 Energy and reset daily caps.'),
        zone('dorm_desk', 'Study Desk & School Bag', 'Study / Pack Bag', 'Study Corner', 8.0, 4.2, '#38bdf8', 'dorm_study', 'Review your course notes (+5 Academics) or pack your school bag.'),
        zone('dorm_wardrobe', 'Student Wardrobe Cabinet', 'Customize Appearance', 'Wardrobe', 4.6, 7.0, '#f472b6', 'wardrobe', 'Change your hairstyle, uniform, backpack, and accessories without losing progress!'),
        zone('dorm_rent', "Aling Nena's Rent Desk", 'Pay Weekly Rent', 'Landlady Desk', 13.5, 11.2, '#facc15', 'dorm_rent', 'Settle your weekly Sampaloc bedspace rent with Aling Nena in person.'),
      ],
      npcs: [
        makeNpc('in_aling_nena', 'Aling Nena', 'Sampaloc Landlady', 13.5, 7.6, 'none', 0, '#c68642', '#334155', '#d97706', '#1e293b', false, 'Welcome home, anak! Huwag magpuyat nang sobra, may 8:30 AM class ka pa!', 'Use your Bunk Bed to sleep, Study Desk to review, or Wardrobe to change your look anytime.'),
        makeNpc('in_dormmate', 'Carlo', 'Engineering Roommate', 11.0, 4.5, 'v', 2.0, '#d9a072', '#111827', '#1d4ed8', '#334155', false, 'Grabe yung electric fan natin parang turbo! Magre-review ka rin ba?', 'Remember to pack your school bag and check the Tuition & Rent deadlines in Portal [Tab].'),
      ],
    });
  }

  // 2. RECTO XEROX & PISONET — Printing Shop, Bookbinding Counter & Pisonet PC Cubicles
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 2, ty: 2, w: 5, h: 1, heightM: 1.15, kind: 'copier', color: '#e2e8f0', accentColor: '#0284c7' },
      { tx: 10, ty: 2, w: 6, h: 1, heightM: 1.05, kind: 'counter', color: '#0369a1', accentColor: '#facc15' },
      { tx: 2, ty: 6, w: 2, h: 4, heightM: 1.25, kind: 'pc_station', color: '#1e293b', accentColor: '#38bdf8' },
      { tx: 14, ty: 6, w: 2, h: 4, heightM: 1.25, kind: 'pc_station', color: '#1e293b', accentColor: '#22d3ee' },
      { tx: 7, ty: 7, w: 4, h: 1, heightM: 0.9, kind: 'desk', color: '#64748b', accentColor: '#cbd5e1' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(6, 3, 6, 11, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'recto_hub',
      name: 'Recto Xerox & Pisonet',
      shortName: 'Recto Hub',
      subtitle: 'Thesis Binding, Printing & Student Hustles · Recto Ave',
      theme: 'print_shop',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#cbd5e1',
      accentColor: '#94a3b8',
      wallColor: '#e2e8f0',
      trimColor: '#0284c7',
      skyColor: '#0f172a',
      grid,
      props,
      zones: [
        zone('recto_exit', 'Shop Entrance · Recto Ave', 'Exit to Recto Ave', 'Entrance', 8.5, 14.2, '#22c55e', 'exit_door', 'Exit back onto Claro M. Recto Avenue.'),
        zone('recto_counter', 'Xerox & Binding Counter', 'Thesis & Hustle Counter', 'Print Counter', 12.0, 4.3, '#38bdf8', 'side_hustle', 'Accept Recto Reviewer Tutor deliveries, print thesis drafts, or deliver hustle cargo.'),
        zone('recto_pisonet', 'Pisonet Research PCs', 'Quest & Reviewer Terminal', 'Pisonet Bay', 5.2, 7.5, '#facc15', 'quest_hub', 'Compile thesis drafts, edit PDFs, and check active Recto story tasks.'),
      ],
      npcs: [
        makeNpc('in_kuya_rey', 'Kuya Rey', 'Recto Master Bookbinder', 12.5, 3.6, 'none', 0, '#c68642', '#1e293b', '#0284c7', '#0f172a', false, 'Hardbound gold lettering? Photocopy ng reviewer? Ready agad dito!', 'Accept the Recto Side Hustle at the counter to earn extra cash delivering to U-Belt!'),
        makeNpc('in_recto_stud', 'Mika', 'Thesis Student', 5.5, 10.5, 'h', 2.0, '#e6be9a', '#271c19', '#991b1b', '#1e293b', true, 'Hala 15 minutes na lang deadline ng hardbound thesis printing!', 'Recto is the fastest place for thesis supplies and printing runs.'),
      ],
    });
  }

  // 3. DIVISORIA MARKET & KARINDERYA — Vibrant Tarp Market Stalls & Hot Turo-Turo Counter
  {
    const cols = 20;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 2, ty: 2, w: 4, h: 2, heightM: 2.3, kind: 'market_stall', color: '#dc2626', accentColor: '#fef08a' },
      { tx: 8, ty: 2, w: 4, h: 2, heightM: 2.3, kind: 'market_stall', color: '#f59e0b', accentColor: '#ffffff' },
      { tx: 14, ty: 2, w: 4, h: 2, heightM: 2.3, kind: 'market_stall', color: '#16a34a', accentColor: '#fef08a' },
      { tx: 2, ty: 7, w: 4, h: 2, heightM: 1.1, kind: 'counter', color: '#ea580c', accentColor: '#fde68a' },
      { tx: 14, ty: 7, w: 4, h: 2, heightM: 2.2, kind: 'market_stall', color: '#2563eb', accentColor: '#fef08a' },
      { tx: 2, ty: 11, w: 3, h: 1, heightM: 0.85, kind: 'cafe_table', color: '#78350f', accentColor: '#fbbf24' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(7, 4, 6, 10, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'divisoria_market',
      name: 'Divisoria & Karinderya',
      shortName: 'Divisoria Market',
      subtitle: 'Budget School Supplies & Hot Turo-Turo Meals',
      theme: 'market',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 10.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#9ca3af',
      accentColor: '#6b7280',
      wallColor: '#fde68a',
      trimColor: '#dc2626',
      skyColor: '#1f2937',
      grid,
      props,
      zones: [
        zone('divi_exit', 'Market Gate · Divisoria', 'Exit to Divisoria', 'Market Gate', 9.5, 14.2, '#22c55e', 'exit_door', 'Head back out to the busy streets of Divisoria.'),
        zone('divi_karinderya', "Ate Ging's Karinderya", 'Eat Budget Meal (₱65)', 'Turo-Turo', 4.5, 10.0, '#34d399', 'eat_meal', 'Eat hot Siomai Rice & Gulaman (-₱65, +32 Energy) to fuel your day.'),
        zone('divi_supplies', 'Wholesale Supplies & Cargo', 'Market Hustle & Quest', 'Supply Stalls', 9.5, 5.2, '#facc15', 'side_hustle', 'Pick up wholesale school supply cargo or complete Divisoria errands.'),
        zone('divi_grill', 'Street Food Tusok Stall', 'Play Tusok-Tusok Grill', 'Grill Cart', 15.0, 10.2, '#e879f9', 'minigame', 'Flip golden fishballs & kwek-kwek in the Tusok-Tusok mini-game!'),
      ],
      npcs: [
        makeNpc('in_ate_ging', 'Ate Ging', 'Karinderya Owner', 4.2, 6.2, 'none', 0, '#c68642', '#1f1713', '#dc2626', '#334155', false, 'Kain muna, suki! Mainit pa ang sabaw at siomai rice — ₱65 lang!', 'Meals restore +32 Energy so you can survive long shifts and classes.'),
        makeNpc('in_divi_seller', 'Kuya Junel', 'School Supply Vendor', 9.8, 4.5, 'h', 2.0, '#b87a4b', '#111827', '#f59e0b', '#0f172a', false, 'Notebook, folder, index card — bagsak-presyo pang-iskolar!', 'Check the stall counter for Divisoria errands and hustle deliveries.'),
      ],
    });
  }

  // 4. QUIAPO JEEPNEY TERMINAL & PLAZA — Covered Dispatch Bay, Barker Booth & Sukli Counter
  {
    const cols = 20;
    const rows = 18;
    const props: InteriorPropBox[] = [
      { tx: 2, ty: 2, w: 5, h: 2, heightM: 2.5, kind: 'booth', color: '#f59e0b', accentColor: '#dc2626' },
      { tx: 13, ty: 2, w: 5, h: 2, heightM: 2.5, kind: 'booth', color: '#2563eb', accentColor: '#facc15' },
      { tx: 2, ty: 9, w: 3, h: 2, heightM: 1.7, kind: 'cart', color: '#ea580c', accentColor: '#fef08a' },
      { tx: 15, ty: 9, w: 3, h: 2, heightM: 1.0, kind: 'bench', color: '#64748b', accentColor: '#cbd5e1' },
      { tx: 8, ty: 4, w: 4, h: 2, heightM: 1.15, kind: 'counter', color: '#ca8a04', accentColor: '#1e293b' },
    ];
    const grid = buildInteriorGrid(cols, rows, true, (fillRect) => {
      fillRect(6, 6, 8, 10, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'quiapo_hub',
      name: 'Quiapo Jeepney Terminal',
      shortName: 'Quiapo Terminal',
      subtitle: 'Central Commuter Hub & Sukli Dispatch Plaza',
      theme: 'terminal',
      openAir: true,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 10.0 * TILE_SIZE,
      spawnY: 15.0 * TILE_SIZE,
      floorColor: '#64748b',
      accentColor: '#475569',
      wallColor: '#fef3c7',
      trimColor: '#eab308',
      skyColor: '#7dd3fc',
      grid,
      props,
      zones: [
        zone('quiapo_exit', 'Terminal Exit · Quezon Blvd', 'Exit to Quiapo Plaza', 'Exit Gate', 9.5, 16.2, '#22c55e', 'exit_door', 'Step back onto Quezon Boulevard.'),
        zone('quiapo_sukli', 'Jeepney Dispatch & Sukli Booth', 'Play Bayad Po! Sukli Rush', 'Dispatch Desk', 9.5, 7.2, '#e879f9', 'minigame', 'Help Kuya Boy calculate fast jeepney student fares for quick cash tips!'),
        zone('quiapo_hustle', 'Quiapo Express Parcel Bay', 'Hustle & Errands Desk', 'Parcel Bay', 4.5, 5.2, '#38bdf8', 'side_hustle', 'Accept commuter courier shifts or drop off cross-city cargo.'),
      ],
      npcs: [
        makeNpc('in_kuya_boy', 'Kuya Boy', 'Quiapo Jeepney Barker', 9.5, 3.2, 'none', 0, '#b87a4b', '#111827', '#eab308', '#0f172a', false, 'España! Taft! Quiapo! Tulungan mo ko mag-sukli, may pang-baon ka agad!', 'Play Bayad Po! Jeepney Sukli Rush right at the dispatch booth to earn ₱80–₱190!'),
        makeNpc('in_quiapo_commuter', 'Ate Marites', 'Regular Commuter', 14.0, 12.0, 'h', 2.0, '#d8a47f', '#271c19', '#0f766e', '#1e293b', true, 'Basta Quiapo terminal, lahat ng ruta sa Maynila abot mo!', 'Check the NCR Transit Map [M] anytime to see live jeepney and LRT-1 corridors.'),
      ],
    });
  }

  // 5. INTRAMUROS HERITAGE CAFE — Spanish-era Cobblestone Courtyard & Capiz Coffee Bar
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 5, ty: 2, w: 8, h: 1, heightM: 1.1, kind: 'counter', color: '#78350f', accentColor: '#fef3c7' },
      { tx: 2, ty: 6, w: 2, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#92400e', accentColor: '#f472b6' },
      { tx: 14, ty: 6, w: 2, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#92400e', accentColor: '#fef08a' },
      { tx: 2, ty: 10, w: 2, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#92400e', accentColor: '#fef08a' },
      { tx: 14, ty: 10, w: 2, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#92400e', accentColor: '#fef08a' },
      { tx: 8, ty: 7, w: 2, h: 2, heightM: 1.0, kind: 'planter', color: '#15803d', accentColor: '#a8a29e' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(6, 4, 6, 10, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'intramuros_cafe',
      name: 'Intramuros Heritage Cafe',
      shortName: 'Intramuros Cafe',
      subtitle: 'Cobblestone Study Courtyard & Espresso Bar',
      theme: 'heritage_cafe',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#b5a385',
      accentColor: '#9c8a6c',
      wallColor: '#d6c7ae',
      trimColor: '#92400e',
      skyColor: '#451a03',
      grid,
      props,
      zones: [
        zone('intra_exit', 'Heritage Archway · Intramuros', 'Exit to Intramuros', 'Archway', 8.5, 14.2, '#22c55e', 'exit_door', 'Step out into the historic Walled City.'),
        zone('intra_bar', 'Kapeng Barako Counter', 'Order Coffee & Snacks (₱65)', 'Espresso Bar', 8.5, 4.2, '#34d399', 'eat_meal', 'Grab brewed coffee & pandesal (-₱65, +32 Energy).'),
        zone('intra_maya', "Maya's Study Date Table", 'Hangout with Maya (₱90)', 'Courtyard Table', 4.8, 7.0, '#f472b6', 'romance_date', 'Study and share coffee with Maya Santos (+16 Romance, +10 Social, +4 Academics!).'),
      ],
      npcs: [
        makeNpc('in_maya', 'Maya Santos', 'Honor Student · BSCS', 4.2, 6.2, 'none', 0, '#e6be9a', '#271c19', '#ec4899', '#1e293b', true, 'I saved you a seat by the capiz window! Ready to review or just unwind?', 'Hang out at Maya’s table to boost Romance and earn a bonus +4 Academics!', 'maya'),
        makeNpc('in_intra_barista', 'Kuya Pio', 'Heritage Barista', 9.0, 3.3, 'none', 0, '#c68642', '#1f1713', '#78350f', '#0f172a', false, 'Fresh Batangas Kapeng Barako! Best paired with afternoon review sessions.', 'Grab a ₱65 snack at the counter anytime your Energy dips.'),
      ],
    });
  }

  // 6. LUNETA PARK — Rizal Monument Promenade, Gardens & Fountain
  {
    const cols = 22;
    const rows = 18;
    const props: InteriorPropBox[] = [
      { tx: 9, ty: 2, w: 4, h: 3, heightM: 7.5, kind: 'monument', color: '#cbd5e1', accentColor: '#facc15' },
      { tx: 9, ty: 8, w: 4, h: 3, heightM: 1.0, kind: 'fountain', color: '#38bdf8', accentColor: '#e2e8f0' },
      { tx: 3, ty: 6, w: 2, h: 1, heightM: 0.7, kind: 'bench', color: '#78350f', accentColor: '#15803d' },
      { tx: 17, ty: 6, w: 2, h: 1, heightM: 0.7, kind: 'bench', color: '#78350f', accentColor: '#15803d' },
      { tx: 3, ty: 12, w: 2, h: 1, heightM: 0.7, kind: 'bench', color: '#78350f', accentColor: '#15803d' },
      { tx: 17, ty: 12, w: 2, h: 1, heightM: 0.7, kind: 'bench', color: '#78350f', accentColor: '#15803d' },
    ];
    const grid = buildInteriorGrid(cols, rows, true, (fillRect) => {
      fillRect(1, 1, cols - 2, rows - 2, ITILE_OUTDOOR);
      fillRect(7, 1, 8, rows - 2, ITILE_FLOOR);
      fillRect(1, 8, cols - 2, 3, ITILE_FLOOR);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'luneta_park',
      name: 'Rizal Park · Luneta Gardens',
      shortName: 'Luneta Park',
      subtitle: 'Historic Rizal Monument Promenade & Breezy Lawns',
      theme: 'park',
      openAir: true,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 11.0 * TILE_SIZE,
      spawnY: 15.0 * TILE_SIZE,
      floorColor: '#cbd5e1',
      accentColor: '#94a3b8',
      wallColor: '#e2e8f0',
      trimColor: '#15803d',
      skyColor: '#7dd3fc',
      grid,
      props,
      zones: [
        zone('luneta_exit', 'Park Promenade · Roxas Blvd', 'Exit to Roxas Blvd', 'Park Gate', 10.5, 16.2, '#22c55e', 'exit_door', 'Return to Roxas Boulevard.'),
        zone('luneta_monument', 'Rizal Monument Plaza', 'Unwind & Stroll (Free)', 'Monument', 10.5, 6.2, '#34d399', 'luneta_unwind', 'Take a peaceful free stroll by the Rizal Monument (+18 Energy, +6 Social, max 1/day).'),
        zone('luneta_bench', 'Shady Park Tambayan', 'Relax & Quest Spot', 'Garden Bench', 4.5, 13.3, '#facc15', 'quest_hub', 'Meet friends or complete Luneta Park story tasks.'),
      ],
      npcs: [
        makeNpc('in_sir_alex', 'Sir Alex', 'Luneta Jogger', 5.5, 9.0, 'v', 3.0, '#b87a4b', '#1f1713', '#16a34a', '#1e293b', false, 'Fresh air sa Luneta! Libre lang mag-recharge ng isip dito after exams!', 'Unwind at the Monument Plaza once a day for free +18 Energy and +6 Social.'),
        makeNpc('in_luneta_photog', 'Kuya Ben', 'Park Photographer', 15.5, 6.0, 'h', 2.0, '#c68642', '#111827', '#2563eb', '#334155', false, 'Pa-picture sa Rizal Monument, Iskolar! Classic Manila memory!', 'Luneta is right next to Intramuros and Manila Baywalk.'),
      ],
    });
  }

  // 7. MANILA BAYWALK PROMENADE — Sunset Seawall, Manila Bay Ocean & Tusok-Tusok Carts
  {
    const cols = 22;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 14, ty: 3, w: 3, h: 2, heightM: 2.0, kind: 'cart', color: '#f59e0b', accentColor: '#dc2626' },
      { tx: 14, ty: 9, w: 3, h: 2, heightM: 2.0, kind: 'cart', color: '#ea580c', accentColor: '#fef08a' },
      { tx: 6, ty: 5, w: 1, h: 2, heightM: 0.7, kind: 'bench', color: '#78350f', accentColor: '#f59e0b' },
      { tx: 6, ty: 10, w: 1, h: 2, heightM: 0.7, kind: 'bench', color: '#78350f', accentColor: '#f59e0b' },
    ];
    const grid = buildInteriorGrid(cols, rows, true, (fillRect) => {
      // Sparkling Manila Bay water along the entire West side (x=1..4) + seawall railing (x=5)!
      fillRect(1, 1, 4, rows - 2, ITILE_WATER);
      fillRect(5, 1, 1, rows - 2, ITILE_FENCE);
      fillRect(6, 1, 15, rows - 2, ITILE_FLOOR);
      fillRect(8, 1, 4, rows - 2, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'baywalk_sunset',
      name: 'Manila Baywalk Promenade',
      shortName: 'Manila Baywalk',
      subtitle: 'Golden Sunset Seawall & Street Food Carts',
      theme: 'baywalk',
      openAir: true,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 11.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#d6c7ae',
      accentColor: '#c2a988',
      wallColor: '#f59e0b',
      trimColor: '#ea580c',
      skyColor: '#fb923c',
      grid,
      props,
      zones: [
        zone('bay_exit', 'Promenade Exit · Roxas Blvd', 'Exit to Roxas Blvd', 'Promenade', 10.5, 14.2, '#22c55e', 'exit_door', 'Step back onto Roxas Boulevard.'),
        zone('bay_tusok', 'Fishball & Kwek-Kwek Cart', 'Play Tusok-Tusok Grill', 'Grill Cart', 12.8, 4.0, '#e879f9', 'minigame', 'Grill golden fishballs & kwek-kwek by the bay for Energy & Social bonuses!'),
        zone('bay_meal', 'Baywalk Merienda Stall', 'Eat Street Meal (₱65)', 'Snack Cart', 12.8, 10.0, '#34d399', 'eat_meal', 'Buy hot siomai rice & cold gulaman (-₱65, +32 Energy).'),
        zone('bay_trixie', "Trixie's Sunset Seawall", 'Hangout with Trixie (₱90)', 'Seawall Bench', 7.8, 6.0, '#f472b6', 'romance_date', 'Watch the Manila Bay golden hour with Trixie Lim (+16 Romance, +10 Social, +15 Energy).'),
      ],
      npcs: [
        makeNpc('in_trixie', 'Trixie Lim', 'Student Photojournalist', 7.5, 5.0, 'none', 0, '#f1c8a5', '#3f2212', '#f59e0b', '#1e293b', true, 'Look at that horizon! Grab some kwek-kwek and let’s catch the Manila Bay sunset!', 'Hang out with Trixie right here at the seawall bench!', 'trixie'),
        makeNpc('in_bay_vendor', 'Manong Eddie', 'Tusok-Tusok Vendor', 17.5, 4.0, 'none', 0, '#b87a4b', '#111827', '#f8fafc', '#334155', false, 'Fishball, kikiam, kwek-kwek! Matamis o maanghang na sawsawan?', 'Try the Tusok-Tusok Grill mini-game for a huge Energy boost!'),
      ],
    });
  }

  // 8. PGH / TAFT MEDICAL CLINIC & LRT-1 CONCOURSE
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 6, ty: 2, w: 6, h: 1, heightM: 1.1, kind: 'hospital_desk', color: '#f8fafc', accentColor: '#dc2626' },
      { tx: 2, ty: 6, w: 3, h: 2, heightM: 0.9, kind: 'desk', color: '#e2e8f0', accentColor: '#0ea5e9' },
      { tx: 13, ty: 6, w: 3, h: 2, heightM: 0.9, kind: 'desk', color: '#e2e8f0', accentColor: '#10b981' },
      { tx: 2, ty: 11, w: 3, h: 1, heightM: 0.7, kind: 'bench', color: '#38bdf8', accentColor: '#f8fafc' },
      { tx: 13, ty: 11, w: 3, h: 1, heightM: 0.7, kind: 'bench', color: '#38bdf8', accentColor: '#f8fafc' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(7, 3, 4, 11, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'pgh_taft',
      name: 'PGH Clinic & Taft Medical Hall',
      shortName: 'PGH / Taft Hall',
      subtitle: 'Clinical Duty Atrium & Nursing Lecture Wing',
      theme: 'clinic',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#f1f5f9',
      accentColor: '#cbd5e1',
      wallColor: '#ffffff',
      trimColor: '#0284c7',
      skyColor: '#0f172a',
      grid,
      props,
      zones: [
        zone('pgh_exit', 'Main Lobby Doors · Taft Ave', 'Exit to Taft Ave', 'Lobby Doors', 8.5, 14.2, '#22c55e', 'exit_door', 'Step back onto Taft Avenue beneath LRT-1.'),
        zone('pgh_class', 'Clinical Seminar Room', 'Attend Class & Quiz', 'Seminar Desk', 5.8, 7.0, '#38bdf8', 'campus_class', 'Attend clinical/major lecture and take a graded learning quiz!'),
        zone('pgh_hustle', 'Medical Aide Dispatch Desk', 'Clinic Side Hustle', 'Nurse Station', 8.5, 4.2, '#facc15', 'side_hustle', 'Pick up PGH Medical Aide shifts or complete clinic deliveries.'),
        zone('pgh_tuition', 'Student Affairs Cashier', 'Pay Tuition Installment', 'Cashier Window', 12.2, 7.0, '#fb923c', 'campus_tuition', 'Pay college tuition installments in person.'),
      ],
      npcs: [
        makeNpc('in_nurse_elena', 'Nurse Elena', 'Head Clinical Preceptor', 9.0, 3.2, 'none', 0, '#e2b591', '#1f1713', '#f8fafc', '#0284c7', false, 'Sanitize your hands and check your vitals, Iskolar! Clinical duty starts on time.', 'BS Nursing majors earn bonus pay on PGH medical aide shifts!'),
        makeNpc('in_pgh_intern', 'Ramon', 'Medical Intern', 12.0, 10.0, 'h', 2.0, '#d9a072', '#111827', '#e2e8f0', '#334155', true, 'Buti malapit lang ang LRT-1 Pedro Gil station dito sa Taft!', 'You can attend classes or pay tuition right inside Taft Medical Hall.'),
      ],
    });
  }

  // 9. VITO CRUZ INDIE LOUNGE — Acoustic Music Stage, Amps & Group Study Booths
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 5, ty: 1, w: 8, h: 3, heightM: 0.55, kind: 'stage', color: '#4c1d95', accentColor: '#ec4899' },
      { tx: 2, ty: 7, w: 3, h: 1, heightM: 0.85, kind: 'cafe_table', color: '#1e293b', accentColor: '#10b981' },
      { tx: 13, ty: 7, w: 3, h: 1, heightM: 0.85, kind: 'cafe_table', color: '#1e293b', accentColor: '#38bdf8' },
      { tx: 2, ty: 11, w: 3, h: 1, heightM: 0.85, kind: 'cafe_table', color: '#1e293b', accentColor: '#f59e0b' },
      { tx: 13, ty: 11, w: 3, h: 1, heightM: 1.05, kind: 'counter', color: '#334155', accentColor: '#a855f7' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(6, 4, 6, 10, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'vito_cruz_hub',
      name: 'Vito Cruz Indie Lounge',
      shortName: 'Taft Indie Lounge',
      subtitle: 'Acoustic Gig Stage & Late-Night Review Hub',
      theme: 'indie_lounge',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#334155',
      accentColor: '#1e293b',
      wallColor: '#475569',
      trimColor: '#10b981',
      skyColor: '#0f172a',
      grid,
      props,
      zones: [
        zone('vc_exit', 'Lounge Door · Vito Cruz', 'Exit to Taft / Vito Cruz', 'Front Door', 8.5, 14.2, '#22c55e', 'exit_door', 'Step back out onto Vito Cruz, Taft Ave.'),
        zone('vc_kenji', "Kenji's Acoustic Stage", 'Hangout with Kenji (₱90)', 'Music Stage', 8.5, 5.2, '#f472b6', 'romance_date', 'Jam and chill with Kenji Reyes (+16 Romance, +10 Social, +15 Energy).'),
        zone('vc_booth', 'Indie Gig & Study Booth', 'Quest & Delivery Counter', 'Lounge Bar', 12.5, 10.0, '#facc15', 'quest_hub', 'Drop off deliveries or complete Vito Cruz story milestones.'),
      ],
      npcs: [
        makeNpc('in_kenji', 'Kenji Reyes', 'Indie Guitarist', 8.5, 4.3, 'none', 0, '#d9a072', '#111827', '#10b981', '#0f172a', true, 'Yo! Glad you dropped by—tuning my guitar before tonight’s OPM indie set!', 'Hang out with Kenji right by the acoustic stage to boost Romance & Energy!', 'kenji'),
        makeNpc('in_vc_fan', 'Sam', 'Taft Music Student', 5.2, 8.2, 'h', 1.8, '#e6be9a', '#3f2212', '#a855f7', '#0f172a', true, 'Solid yung sound system dito! Tambayan namin after finals!', 'Hanging out with friends builds your Social standing.'),
      ],
    });
  }

  // 10. MAKATI AYALA BPO OFFICE FLOOR — Corporate Glass Floor & Glowing Dual-Monitor Cubicles
  {
    const cols = 20;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 7, ty: 2, w: 6, h: 1, heightM: 1.1, kind: 'counter', color: '#0f172a', accentColor: '#38bdf8' },
      { tx: 2, ty: 5, w: 4, h: 2, heightM: 1.35, kind: 'bpo_cubicle', color: '#334155', accentColor: '#38bdf8' },
      { tx: 14, ty: 5, w: 4, h: 2, heightM: 1.35, kind: 'bpo_cubicle', color: '#334155', accentColor: '#38bdf8' },
      { tx: 2, ty: 9, w: 4, h: 2, heightM: 1.35, kind: 'bpo_cubicle', color: '#334155', accentColor: '#22d3ee' },
      { tx: 14, ty: 9, w: 4, h: 2, heightM: 1.35, kind: 'bpo_cubicle', color: '#334155', accentColor: '#22d3ee' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(7, 3, 6, 11, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'makati_bpo',
      name: 'Makati Ayala BPO Floor',
      shortName: 'Makati BPO',
      subtitle: '24/7 Student Night-Shift Tech & Support Operations',
      theme: 'bpo_office',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 10.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#475569',
      accentColor: '#334155',
      wallColor: '#cbd5e1',
      trimColor: '#0284c7',
      skyColor: '#0f172a',
      grid,
      props,
      zones: [
        zone('bpo_exit', 'Glass Elevator Lobby · Ayala', 'Exit to Ayala Ave', 'Elevators', 9.5, 14.2, '#22c55e', 'exit_door', 'Take the elevator back down to Makati CBD.'),
        zone('bpo_hr', 'Shift Manager & Dispatch Desk', 'Accept BPO Side Hustle', 'Operations Desk', 9.5, 4.2, '#38bdf8', 'side_hustle', 'Accept high-paying Makati BPO Support & Tech contracts!'),
        zone('bpo_bay', 'Student Intern Workstation', 'Quest & Deliverable Bay', 'Cubicle Bay', 6.8, 7.5, '#facc15', 'quest_hub', 'Complete BPO story shifts and tech handoffs.'),
      ],
      npcs: [
        makeNpc('in_ms_carla', 'Ms. Carla', 'Makati BPO Team Lead', 9.5, 3.2, 'none', 0, '#e2b591', '#1f1713', '#1e293b', '#0f172a', false, 'Welcome to the floor! Headset ready? Our student night-shift pay is top tier.', 'BSCS and BA Comm majors earn extra bonus pay on Makati corporate hustles!'),
        makeNpc('in_bpo_agent', 'Kevin', 'Working Student Agent', 12.8, 7.5, 'v', 2.0, '#d9a072', '#111827', '#0284c7', '#1e293b', true, 'Free coffee sa pantry! Laban lang para sa tuition!', 'Watch your Energy bar during BPO shifts so you do not burn out!'),
      ],
    });
  }

  // 11. BGC HIGH STREET SPECIALTY CAFE & CREATIVE STUDIO
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 4, ty: 2, w: 10, h: 1, heightM: 1.1, kind: 'counter', color: '#78350f', accentColor: '#f8fafc' },
      { tx: 2, ty: 6, w: 3, h: 2, heightM: 0.88, kind: 'cafe_table', color: '#a16207', accentColor: '#fef3c7' },
      { tx: 13, ty: 6, w: 3, h: 2, heightM: 0.88, kind: 'cafe_table', color: '#a16207', accentColor: '#fef3c7' },
      { tx: 2, ty: 10, w: 2, h: 2, heightM: 1.0, kind: 'planter', color: '#15803d', accentColor: '#e2e8f0' },
      { tx: 14, ty: 10, w: 2, h: 2, heightM: 1.0, kind: 'planter', color: '#15803d', accentColor: '#e2e8f0' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(6, 4, 6, 10, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'bgc_cafe',
      name: 'BGC High Street Specialty Cafe',
      shortName: 'BGC Specialty Cafe',
      subtitle: 'Artisan Espresso Bar & Freelance Creative Hub',
      theme: 'modern_cafe',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#e2e8f0',
      accentColor: '#cbd5e1',
      wallColor: '#f8fafc',
      trimColor: '#0f766e',
      skyColor: '#1e293b',
      grid,
      props,
      zones: [
        zone('bgc_exit', 'Glass Patio · High Street', 'Exit to BGC High Street', 'Patio Door', 8.5, 14.2, '#22c55e', 'exit_door', 'Step out onto BGC High Street.'),
        zone('bgc_bar', 'Specialty Espresso Bar', 'Eat Cafe Meal (₱65)', 'Espresso Bar', 8.5, 4.2, '#34d399', 'eat_meal', 'Refuel with artisanal iced coffee & pastry (-₱65, +32 Energy).'),
        zone('bgc_hustle', 'Creative Freelance Table', 'Accept BGC Side Hustle', 'Work Table', 5.8, 7.0, '#38bdf8', 'side_hustle', 'Pick up high-paying BGC Barista & Creative Freelance contracts!'),
      ],
      npcs: [
        makeNpc('in_bgc_barista', 'Gab', 'Head Barista', 8.5, 3.2, 'none', 0, '#d9a072', '#1f1713', '#0f766e', '#0f172a', false, 'Pour-over or oat latte? We always need reliable weekend student baristas!', 'Accept the BGC Side Hustle at the work table for generous pay + tips!'),
        makeNpc('in_bgc_creative', 'Chloe', 'UX Designer', 12.2, 7.0, 'none', 0, '#f1c8a5', '#3f2212', '#334155', '#1e293b', true, 'Love working out of High Street—super fast Wi-Fi for thesis mockups!', 'BGC hustles pair great with Makati shifts in the southern NCR loop.'),
      ],
    });
  }

  // 12. CUBAO FAST-FOOD & EDSA DISPATCH HUB — Bright Pinoy Fast-Food Counter & Dining Booths
  {
    const cols = 18;
    const rows = 16;
    const props: InteriorPropBox[] = [
      { tx: 4, ty: 2, w: 10, h: 1, heightM: 1.15, kind: 'counter', color: '#dc2626', accentColor: '#facc15' },
      { tx: 2, ty: 6, w: 3, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#ef4444', accentColor: '#fef9c3' },
      { tx: 13, ty: 6, w: 3, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#ef4444', accentColor: '#fef9c3' },
      { tx: 2, ty: 10, w: 3, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#ef4444', accentColor: '#fef9c3' },
      { tx: 13, ty: 10, w: 3, h: 2, heightM: 0.85, kind: 'cafe_table', color: '#ef4444', accentColor: '#fef9c3' },
    ];
    const grid = buildInteriorGrid(cols, rows, false, (fillRect) => {
      fillRect(6, 4, 6, 10, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'cubao_terminal',
      name: 'Cubao Fast-Food & EDSA Hub',
      shortName: 'Cubao Fast-Food',
      subtitle: 'Student Crew Shifts, Budget Meals & EDSA Dispatch',
      theme: 'fastfood',
      openAir: false,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 9.0 * TILE_SIZE,
      spawnY: 13.0 * TILE_SIZE,
      floorColor: '#fef3c7',
      accentColor: '#fde68a',
      wallColor: '#fffbeb',
      trimColor: '#dc2626',
      skyColor: '#450a0a',
      grid,
      props,
      zones: [
        zone('cubao_exit', 'Glass Doors · Araneta Cubao', 'Exit to EDSA / Cubao', 'Entrance', 8.5, 14.2, '#22c55e', 'exit_door', 'Step back onto EDSA / Araneta Center Cubao.'),
        zone('cubao_counter', 'Fast-Food Order Counter', 'Eat Value Meal (₱65)', 'Order Counter', 6.5, 4.2, '#34d399', 'eat_meal', 'Grab a crispy Chickenjoy-style student meal (-₱65, +32 Energy).'),
        zone('cubao_crew', 'Crew Dispatch & Delivery Window', 'Accept Cubao Crew Hustle', 'Crew Counter', 11.2, 4.2, '#38bdf8', 'side_hustle', 'Take a part-time fast-food delivery shift or drop off cargo!'),
      ],
      npcs: [
        makeNpc('in_cubao_liza', 'Liza', 'Shift Crew Lead', 11.2, 3.2, 'none', 0, '#d8a47f', '#1f1713', '#dc2626', '#1e293b', false, 'Welcome! Dine-in, take-out, or clocking in for your student crew shift?', 'Cubao Crew Hustles are a reliable way to earn fast cash on EDSA!'),
        makeNpc('in_cubao_diner', 'Toby', 'Araneta Commuter', 5.8, 7.2, 'none', 0, '#c68642', '#111827', '#2563eb', '#334155', true, 'Grabe traffic sa EDSA Cubao! Kumain muna ako bago sumakay!', 'Grab a ₱65 meal here whenever your Energy drops below 40.'),
      ],
    });
  }

  // 13. UP DILIMAN / KATIPUNAN ACADEMIC HALL & OBLATION PLAZA
  {
    const cols = 22;
    const rows = 18;
    const props: InteriorPropBox[] = [
      { tx: 9, ty: 2, w: 4, h: 2, heightM: 1.2, kind: 'podium', color: '#7f1d1d', accentColor: '#facc15' },
      { tx: 9, ty: 9, w: 4, h: 2, heightM: 3.4, kind: 'monument', color: '#d6d3d1', accentColor: '#7f1d1d' },
      { tx: 2, ty: 5, w: 3, h: 2, heightM: 0.95, kind: 'desk', color: '#78350f', accentColor: '#fef3c7' },
      { tx: 17, ty: 5, w: 3, h: 2, heightM: 0.95, kind: 'desk', color: '#78350f', accentColor: '#fef3c7' },
      { tx: 2, ty: 12, w: 2, h: 2, heightM: 1.0, kind: 'planter', color: '#15803d', accentColor: '#7f1d1d' },
      { tx: 18, ty: 12, w: 2, h: 2, heightM: 1.0, kind: 'planter', color: '#15803d', accentColor: '#7f1d1d' },
    ];
    const grid = buildInteriorGrid(cols, rows, true, (fillRect) => {
      fillRect(1, 1, cols - 2, rows - 2, ITILE_OUTDOOR);
      fillRect(6, 1, 10, rows - 2, ITILE_FLOOR);
      fillRect(1, 4, cols - 2, 4, ITILE_ACCENT);
    });
    stampPropsIntoGrid(grid, cols, rows, props);
    defs.push({
      landmarkId: 'up_katipunan',
      name: 'UP Diliman · Oblation Hall',
      shortName: 'UP Diliman Hall',
      subtitle: 'Academic Colonnade, Scholarship Office & Oblation Plaza',
      theme: 'up_hall',
      openAir: true,
      cols,
      rows,
      widthPx: cols * TILE_SIZE,
      heightPx: rows * TILE_SIZE,
      spawnX: 11.0 * TILE_SIZE,
      spawnY: 15.0 * TILE_SIZE,
      floorColor: '#e7e5e4',
      accentColor: '#d6d3d1',
      wallColor: '#f5f5f4',
      trimColor: '#7f1d1d',
      skyColor: '#7dd3fc',
      grid,
      props,
      zones: [
        zone('up_exit', 'University Ave Gate · Katipunan', 'Exit to Katipunan Ave', 'Univ. Gate', 10.5, 16.2, '#22c55e', 'exit_door', 'Step out onto Katipunan / University Avenue.'),
        zone('up_seminar', 'Quezon Hall Seminar Podium', 'Attend Class & Quiz', 'Seminar Hall', 10.5, 5.2, '#38bdf8', 'campus_class', 'Attend an honors seminar and answer a graded course quiz!'),
        zone('up_tuition', 'Scholarship & Cashier Desk', 'Pay Tuition / Clearances', 'Scholarship Desk', 5.8, 6.2, '#facc15', 'campus_tuition', 'Pay tuition installments or process scholarship clearances.'),
        zone('up_hustle', 'Research Lab & Courier Desk', 'Research & Quest Desk', 'Research Desk', 15.8, 6.2, '#fb923c', 'quest_hub', 'Drop off academic research deliveries or complete UP story steps.'),
      ],
      npcs: [
        makeNpc('in_dante', 'Dante', 'UP Diliman Iskolar', 10.5, 12.2, 'h', 3.0, '#d9a072', '#111827', '#7f1d1d', '#1e293b', true, 'Padayon, Iskolar! Honor and Excellence — keep fighting for that Sablay!', 'You can attend seminars and clear tuition right here at UP Diliman Hall too.'),
        makeNpc('in_up_prof', 'Dr. Mendoza', 'Visiting Professor', 10.5, 4.3, 'none', 0, '#c68642', '#475569', '#f8fafc', '#1e293b', false, 'Welcome to the Academic Oval seminar! Critical thinking always wins.', 'Answering lecture quizzes correctly grants up to +13 Academics!'),
      ],
    });
  }

  const map: Record<string, InteriorMapDef> = {};
  for (const d of defs) {
    map[d.landmarkId] = d;
  }
  return map;
}

export const ESTABLISHMENT_INTERIORS: Record<string, InteriorMapDef> =
  createAllEstablishmentInteriors();

export const ESTABLISHMENT_INTERIOR_IDS = Object.keys(ESTABLISHMENT_INTERIORS);

export function getInteriorMap(landmarkId: string | null | undefined): InteriorMapDef | null {
  if (!landmarkId) return null;
  return ESTABLISHMENT_INTERIORS[landmarkId] ?? null;
}

export function getInteriorTileAt(def: InteriorMapDef, tileX: number, tileY: number): number {
  if (tileX < 0 || tileY < 0 || tileX >= def.cols || tileY >= def.rows) {
    return ITILE_WALL;
  }
  return def.grid[tileY * def.cols + tileX];
}

export function isInteriorTileSolid(tile: number): boolean {
  return (
    tile === ITILE_WALL ||
    tile === ITILE_PROP ||
    tile === ITILE_WATER ||
    tile === ITILE_FENCE
  );
}

export function isInteriorPointSolid(
  def: InteriorMapDef,
  wx: number,
  wy: number,
  radius = 7
): boolean {
  const minTx = Math.floor((wx - radius) / TILE_SIZE);
  const maxTx = Math.floor((wx + radius) / TILE_SIZE);
  const minTy = Math.floor((wy - radius) / TILE_SIZE);
  const maxTy = Math.floor((wy + radius) / TILE_SIZE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isInteriorTileSolid(getInteriorTileAt(def, tx, ty))) {
        return true;
      }
    }
  }
  return false;
}

export function getInteriorRoomNameAt(def: InteriorMapDef, wx: number, wy: number): string {
  let closest: InteriorZone | null = null;
  let minD = 96;
  for (const z of def.zones) {
    const d = Math.hypot(z.interactX - wx, z.interactY - wy);
    if (d < minD) {
      minD = d;
      closest = z;
    }
  }
  return closest ? closest.roomLabel : def.shortName;
}

export function cloneInteriorNpcs(def: InteriorMapDef): NpcEntity[] {
  return def.npcs.map((n) => ({ ...n }));
}
