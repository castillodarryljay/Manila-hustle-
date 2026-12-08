import { MiniGameId, MiniGameRank } from './types';

export interface MiniGameMeta {
  id: MiniGameId;
  title: string;
  subtitle: string;
  storyTag: string;
  controlsHint: string;
  energyCost: number;
  hoursCost: number;
  rewardPreview: string;
}

export const MINI_GAMES: Record<MiniGameId, MiniGameMeta> = {
  pack_bag: {
    id: 'pack_bag',
    title: 'Morning Pack-Up Dash',
    subtitle: 'Grab the 4 essential school items before España traffic locks up!',
    storyTag: 'Sampaloc Bedspace · 7:30 AM',
    controlsHint: 'Tap/click ONLY the 4 school essentials — avoid distractions!',
    energyCost: 8,
    hoursCost: 0.75,
    rewardPreview: '+8 to +18 Energy · +3 to +6 Academics',
  },
  registrar_rush: {
    id: 'registrar_rush',
    title: 'Registrar & Xerox Stamp Rush',
    subtitle: 'Stamp all 5 enrollment & thesis forms right inside the green zone!',
    storyTag: 'U-Belt Registrar & Recto Queue',
    controlsHint: 'Press [SPACE] or tap STAMP when the cursor hits the green/gold zone!',
    energyCost: 12,
    hoursCost: 1.25,
    rewardPreview: '+4 to +9 Academics · +₱40 to +₱110 Rebate',
  },
  tusok_grill: {
    id: 'tusok_grill',
    title: 'Tusok-Tusok & Karinderya Grill',
    subtitle: 'Serve 6 golden-crispy street snacks right when they hit peak sizzle!',
    storyTag: 'Divisoria & Manila Baywalk',
    controlsHint: 'Tap a sizzling pan (or press 1–4) when it turns GOLDEN CRISPY!',
    energyCost: 10,
    hoursCost: 1.0,
    rewardPreview: '+12 to +28 Energy · +4 to +10 Social',
  },
  jeepney_sukli: {
    id: 'jeepney_sukli',
    title: 'Bayad Po! Jeepney Sukli Rush',
    subtitle: 'Compute exact student & commuter change fast across Manila traffic!',
    storyTag: 'España · Quiapo · Makati Commute',
    controlsHint: 'Tap the exact Sukli amount (or press 1–4) before the stop passes!',
    energyCost: 12,
    hoursCost: 1.25,
    rewardPreview: '+₱80 to +₱190 Tips · +4 to +9 Social',
  },
};

export function getMiniGameMeta(id: MiniGameId): MiniGameMeta {
  return MINI_GAMES[id];
}

export function getLandmarkMiniGameId(landmarkId: string): MiniGameId | null {
  switch (landmarkId) {
    case 'sampaloc_dorm':
      return 'pack_bag';
    case 'ubelt_campus':
    case 'recto_hub':
    case 'up_katipunan':
      return 'registrar_rush';
    case 'divisoria_market':
    case 'baywalk_sunset':
    case 'cubao_terminal':
      return 'tusok_grill';
    case 'quiapo_hub':
    case 'makati_bpo':
    case 'bgc_cafe':
    case 'pgh_taft':
      return 'jeepney_sukli';
    default:
      return null;
  }
}

export function evaluateMiniGameRank(score: number): MiniGameRank {
  if (score >= 82) return 'gold';
  if (score >= 52) return 'silver';
  return 'bronze';
}

// ==========================================
// 1. MORNING PACK-UP DASH (pack_bag)
// ==========================================

export interface PackBagItem {
  id: string;
  label: string;
  category: string;
  essential: boolean;
}

const PACK_ESSENTIALS: PackBagItem[] = [
  { id: 'ess_id', label: 'School ID & Form 137', category: 'Required', essential: true },
  { id: 'ess_coins', label: 'Jeepney Coins (₱13)', category: 'Commute', essential: true },
  { id: 'ess_payong', label: 'Folding Payong', category: 'Weather', essential: true },
  { id: 'ess_notes', label: 'Course Notebook', category: 'Class', essential: true },
];

const PACK_DISTRACTIONS: PackBagItem[] = [
  { id: 'dec_pad', label: 'Retro Gamepad', category: 'Gaming', essential: false },
  { id: 'dec_comic', label: 'Manga Volume', category: 'Hobby', essential: false },
  { id: 'dec_cup', label: 'Empty Cup Noodles', category: 'Trash', essential: false },
  { id: 'dec_plush', label: 'Pillow Plushie', category: 'Sleepy', essential: false },
];

export function createPackBagDeck(seed: number): PackBagItem[] {
  const combined = [...PACK_ESSENTIALS, ...PACK_DISTRACTIONS];
  // Deterministic Fisher-Yates shuffle based on seed
  let s = Math.abs(Math.floor(seed * 9301 + 49297)) || 1337;
  for (let i = combined.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = combined[i];
    combined[i] = combined[j];
    combined[j] = tmp;
  }
  return combined;
}

export function scorePackBagRun(
  essentialsPacked: number,
  mistakes: number,
  timeLeftSec: number,
  maxTimeSec = 18
): number {
  const base = (Math.min(4, Math.max(0, essentialsPacked)) / 4) * 72;
  const speedBonus = (Math.max(0, Math.min(maxTimeSec, timeLeftSec)) / maxTimeSec) * 28;
  const penalty = Math.max(0, mistakes) * 14;
  return Math.round(Math.max(10, Math.min(100, base + speedBonus - penalty)));
}

// ==========================================
// 2. REGISTRAR & XEROX STAMP RUSH (registrar_rush)
// ==========================================

export interface StampZoneConfig {
  documentName: string;
  targetCenter: number; // 0..100
  greenHalfWidth: number;
  goldHalfWidth: number;
  cursorSpeed: number; // units per second
}

export const REGISTRAR_STAMP_ROUNDS: StampZoneConfig[] = [
  { documentName: 'Form 5 Enrollment Slip', targetCenter: 50, greenHalfWidth: 18, goldHalfWidth: 6, cursorSpeed: 88 },
  { documentName: 'Student ID Sticker', targetCenter: 64, greenHalfWidth: 16, goldHalfWidth: 5.5, cursorSpeed: 102 },
  { documentName: 'Tuition Assessment Card', targetCenter: 38, greenHalfWidth: 15, goldHalfWidth: 5, cursorSpeed: 115 },
  { documentName: 'Departmental Class Card', targetCenter: 58, greenHalfWidth: 14, goldHalfWidth: 4.5, cursorSpeed: 126 },
  { documentName: 'Official Registrar Seal', targetCenter: 46, greenHalfWidth: 13, goldHalfWidth: 4.5, cursorSpeed: 138 },
];

export function evaluateStampAccuracy(
  cursorPos: number,
  zone: StampZoneConfig
): { hit: 'bullseye' | 'good' | 'miss'; points: number } {
  const dist = Math.abs(cursorPos - zone.targetCenter);
  if (dist <= zone.goldHalfWidth) {
    return { hit: 'bullseye', points: 20 };
  }
  if (dist <= zone.greenHalfWidth) {
    return { hit: 'good', points: 14 };
  }
  return { hit: 'miss', points: 2 };
}

// ==========================================
// 3. TUSOK-TUSOK & KARINDERYA GRILL (tusok_grill)
// ==========================================

export type TusokStage = 'raw' | 'golden' | 'burnt';

export const TUSOK_MENU = [
  { id: 'fishball', name: 'Fishball', goldenMin: 58, goldenMax: 84, cookRate: 24 },
  { id: 'kwekkwek', name: 'Kwek-Kwek', goldenMin: 56, goldenMax: 82, cookRate: 27 },
  { id: 'siomai', name: 'Siomai', goldenMin: 60, goldenMax: 86, cookRate: 21 },
  { id: 'kikiam', name: 'Kikiam', goldenMin: 55, goldenMax: 81, cookRate: 29 },
] as const;

export function getTusokStage(
  heat: number,
  goldenMin: number,
  goldenMax: number
): TusokStage {
  if (heat < goldenMin) return 'raw';
  if (heat <= goldenMax) return 'golden';
  return 'burnt';
}

export function scoreTusokRun(perfectServes: number, burntOrRawCount: number, targetServes = 6): number {
  const servePts = Math.min(targetServes, Math.max(0, perfectServes)) * (100 / targetServes);
  const penalty = Math.max(0, burntOrRawCount) * 10;
  return Math.round(Math.max(12, Math.min(100, servePts - penalty)));
}

// ==========================================
// 4. BAYAD PO! JEEPNEY SUKLI RUSH (jeepney_sukli)
// ==========================================

export interface SukliPrompt {
  passengerLine: string;
  farePhp: number;
  paidPhp: number;
  correctChangePhp: number;
  optionsPhp: number[];
}

const SUKLI_SCENARIOS: Array<{ line: string; fare: number; paid: number }> = [
  { line: '“Bayad po! Estudyante, isa sa España!”', fare: 13, paid: 20 },
  { line: '“Makikisuyo po, isa sa Quiapo Church!”', fare: 15, paid: 50 },
  { line: '“Estudyante po, dalawa sa U-Belt!”', fare: 26, paid: 50 },
  { line: '“Isa sa Taft / PGH, estudyante!”', fare: 14, paid: 100 },
  { line: '“Bayad po! BGC–Makati express, isa!”', fare: 25, paid: 50 },
  { line: '“Dalawang Cubao–UP student fare po!”', fare: 30, paid: 100 },
  { line: '“Divisoria–Recto isa po, bayad!”', fare: 15, paid: 20 },
  { line: '“Tatlong estudyante sa Luneta Park!”', fare: 39, paid: 50 },
  { line: '“Bayad po, dalawang Ayala OJT pass!”', fare: 44, paid: 100 },
  { line: '“Isa sa Vito Cruz, estudyante po!”', fare: 18, paid: 50 },
];

export function createSukliRounds(seed: number, count = 5): SukliPrompt[] {
  const rounds: SukliPrompt[] = [];
  const startIdx = Math.abs(Math.floor(seed)) % SUKLI_SCENARIOS.length;

  for (let i = 0; i < count; i++) {
    const scen = SUKLI_SCENARIOS[(startIdx + i * 2) % SUKLI_SCENARIOS.length];
    const correct = scen.paid - scen.fare;
    const distractors = new Set<number>([correct]);
    const offsets = [-5, -2, 2, 5, 10, -10, 3, -3];
    for (let o = 0; o < offsets.length && distractors.size < 4; o++) {
      const cand = correct + offsets[(o + i + startIdx) % offsets.length];
      if (cand > 0 && cand < scen.paid) {
        distractors.add(cand);
      }
    }
    let fallback = 1;
    while (distractors.size < 4) {
      if (correct + fallback < scen.paid) distractors.add(correct + fallback);
      fallback++;
    }
    const sorted = Array.from(distractors).sort((a, b) => a - b);
    rounds.push({
      passengerLine: scen.line,
      farePhp: scen.fare,
      paidPhp: scen.paid,
      correctChangePhp: correct,
      optionsPhp: sorted,
    });
  }

  return rounds;
}

export function scoreSukliRun(correctCount: number, totalRounds: number, timeLeftSec: number): number {
  const accuracy = (Math.max(0, correctCount) / Math.max(1, totalRounds)) * 84;
  const speed = (Math.max(0, Math.min(25, timeLeftSec)) / 25) * 16;
  return Math.round(Math.max(10, Math.min(100, accuracy + speed)));
}
