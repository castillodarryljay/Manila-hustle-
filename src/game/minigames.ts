import { MiniGameId, MiniGameRank } from './types';

export interface MiniGameMeta {
  id: MiniGameId;
  title: string;
  subtitle: string;
  storyTag: string;
  landmarkId: string;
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
    landmarkId: 'sampaloc_dorm',
    controlsHint: 'Tap/click ONLY the 4 school essentials — avoid distractions!',
    energyCost: 8,
    hoursCost: 0.75,
    rewardPreview: '+8 to +18 Energy · +3 to +6 Academics',
  },
  registrar_rush: {
    id: 'registrar_rush',
    title: 'Registrar & Xerox Stamp Rush',
    subtitle: 'Stamp all 5 enrollment & thesis forms right inside the green zone!',
    storyTag: 'U-Belt Registrar & UP Queue',
    landmarkId: 'ubelt_campus',
    controlsHint: 'Press [SPACE] or tap STAMP when the cursor hits the green/gold zone!',
    energyCost: 12,
    hoursCost: 1.25,
    rewardPreview: '+4 to +9 Academics · +₱40 to +₱110 Rebate',
  },
  tusok_grill: {
    id: 'tusok_grill',
    title: 'Tusok-Tusok & Karinderya Grill',
    subtitle: 'Serve 6 golden-crispy street snacks right when they hit peak sizzle!',
    storyTag: 'Divisoria & Street Cart',
    landmarkId: 'divisoria_market',
    controlsHint: 'Tap a sizzling pan (or press 1–4) when it turns GOLDEN CRISPY!',
    energyCost: 10,
    hoursCost: 1.0,
    rewardPreview: '+12 to +28 Energy · +4 to +10 Social',
  },
  jeepney_sukli: {
    id: 'jeepney_sukli',
    title: 'Bayad Po! Jeepney Sukli Rush',
    subtitle: 'Compute exact student & commuter change fast across Manila traffic!',
    storyTag: 'España · Quiapo · Taft Commute',
    landmarkId: 'quiapo_hub',
    controlsHint: 'Tap the exact Sukli amount (or press 1–4) before the stop passes!',
    energyCost: 12,
    hoursCost: 1.25,
    rewardPreview: '+₱80 to +₱190 Tips · +4 to +9 Social',
  },
  grab_motor_dash: {
    id: 'grab_motor_dash',
    title: 'Grab Motor Express Dodge',
    subtitle: 'Weave your green Grab motorbike through EDSA lanes and collect hot orders!',
    storyTag: 'Cubao · España Grab Rider Shift',
    landmarkId: 'cubao_terminal',
    controlsHint: 'Use [A]/[D], Left/Right arrows, or Lane buttons to dodge cones & grab parcels!',
    energyCost: 14,
    hoursCost: 1.25,
    rewardPreview: '+₱120 to +₱260 Delivery Pay · +4 to +8 Social',
  },
  barista_brew: {
    id: 'barista_brew',
    title: 'BGC Espresso & Milk Tea Rush',
    subtitle: 'Build 4 specialty café drinks in the exact ingredient order before rush hour!',
    storyTag: 'BGC High Street · Intramuros Cafe',
    landmarkId: 'bgc_cafe',
    controlsHint: 'Tap the 3 matching ingredients in order to finish each cup!',
    energyCost: 11,
    hoursCost: 1.0,
    rewardPreview: '+₱110 to +₱230 Tips · +10 to +18 Energy',
  },
  bpo_typing: {
    id: 'bpo_typing',
    title: 'Makati BPO Live Ticket Sprint',
    subtitle: 'Resolve 5 fast-paced Ayala Ave client tickets before the SLA timer expires!',
    storyTag: 'Makati CBD · PGH Taft Desk',
    landmarkId: 'makati_bpo',
    controlsHint: 'Choose the right SLA reply (or press 1–3) quickly for top CSAT scores!',
    energyCost: 14,
    hoursCost: 1.5,
    rewardPreview: '+₱140 to +₱280 Shift Pay · +3 to +6 Academics',
  },
  campus_hoops: {
    id: 'campus_hoops',
    title: 'U-Belt Court Free-Throw Shootout',
    subtitle: 'Sink 6 clutch shots on the covered court with perfect arc timing!',
    storyTag: 'U-Belt Half-Court · Vito Cruz',
    landmarkId: 'vito_cruz_hub',
    controlsHint: 'Press [SPACE] or tap SHOOT when the power arc hits the SWISH zone!',
    energyCost: 10,
    hoursCost: 1.0,
    rewardPreview: '+8 to +20 Energy · +6 to +12 Social',
  },
  pisonet_debug: {
    id: 'pisonet_debug',
    title: 'Recto Pisonet & Thesis Code Fix',
    subtitle: 'Patch 5 urgent code & formatting bugs before the ₱5 Pisonet coin runs out!',
    storyTag: 'Recto Ave Pisonet & Print Hub',
    landmarkId: 'recto_hub',
    controlsHint: 'Tap the correct bug fix (or press 1–3) before the coin timer hits zero!',
    energyCost: 12,
    hoursCost: 1.25,
    rewardPreview: '+5 to +11 Academics · +₱60 to +₱150 Freelance Fee',
  },
  baywalk_photo: {
    id: 'baywalk_photo',
    title: 'Manila Bay Sunset Framing Shot',
    subtitle: 'Snap 5 moving Manila icons centered inside the golden-hour viewfinder!',
    storyTag: 'Manila Baywalk · Luneta Park',
    landmarkId: 'baywalk_sunset',
    controlsHint: 'Press [SPACE] or tap SHUTTER when the subject glides into the frame center!',
    energyCost: 8,
    hoursCost: 1.0,
    rewardPreview: '+12 to +24 Energy · +₱80 to +₱180 Photo Prize',
  },
};

export const ALL_MINI_GAME_IDS: MiniGameId[] = [
  'pack_bag',
  'registrar_rush',
  'tusok_grill',
  'jeepney_sukli',
  'grab_motor_dash',
  'barista_brew',
  'bpo_typing',
  'campus_hoops',
  'pisonet_debug',
  'baywalk_photo',
];

export function getMiniGameMeta(id: MiniGameId): MiniGameMeta {
  return MINI_GAMES[id];
}

export function getLandmarkMiniGameId(landmarkId: string): MiniGameId | null {
  switch (landmarkId) {
    case 'sampaloc_dorm':
      return 'pack_bag';
    case 'ubelt_campus':
    case 'up_katipunan':
      return 'registrar_rush';
    case 'recto_hub':
      return 'pisonet_debug';
    case 'divisoria_market':
      return 'tusok_grill';
    case 'quiapo_hub':
      return 'jeepney_sukli';
    case 'cubao_terminal':
      return 'grab_motor_dash';
    case 'bgc_cafe':
    case 'intramuros_cafe':
      return 'barista_brew';
    case 'makati_bpo':
    case 'pgh_taft':
      return 'bpo_typing';
    case 'vito_cruz_hub':
      return 'campus_hoops';
    case 'baywalk_sunset':
    case 'luneta_park':
      return 'baywalk_photo';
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
  targetCenter: number;
  greenHalfWidth: number;
  goldHalfWidth: number;
  cursorSpeed: number;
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

// ==========================================
// 5. GRAB MOTOR EXPRESS DODGE (grab_motor_dash)
// ==========================================

export function scoreGrabDashRun(
  distanceM: number,
  hits: number,
  pickups: number
): number {
  const distPts = Math.min(58, (Math.max(0, distanceM) / 900) * 58);
  const pickupPts = Math.min(42, Math.max(0, pickups) * 8.5);
  const hitPenalty = Math.max(0, hits) * 14;
  return Math.round(Math.max(12, Math.min(100, distPts + pickupPts - hitPenalty)));
}

// ==========================================
// 6. BGC ESPRESSO & MILK TEA RUSH (barista_brew)
// ==========================================

export interface BaristaOrder {
  id: string;
  drinkName: string;
  customerLine: string;
  steps: [string, string, string];
}

export const BARISTA_INGREDIENTS = [
  { id: 'espresso', label: 'Espresso Shot', color: '#78350f' },
  { id: 'matcha', label: 'Matcha Whisk', color: '#15803d' },
  { id: 'milk', label: 'Steamed Milk', color: '#f8fafc' },
  { id: 'boba', label: 'Brown Sugar Boba', color: '#451a03' },
  { id: 'ice', label: 'Crushed Ice', color: '#38bdf8' },
  { id: 'caramel', label: 'Caramel Drizzle', color: '#d97706' },
] as const;

const BARISTA_RECIPES: BaristaOrder[] = [
  {
    id: 'ord_caramel_latte',
    drinkName: 'Iced Caramel Macchiato',
    customerLine: '“One Iced Caramel Macchiato for BGC sprint!”',
    steps: ['ice', 'milk', 'caramel'],
  },
  {
    id: 'ord_matcha_boba',
    drinkName: 'Matcha Boba Milk Tea',
    customerLine: '“Matcha Milk Tea with Boba pearls please!”',
    steps: ['boba', 'matcha', 'milk'],
  },
  {
    id: 'ord_spanish_latte',
    drinkName: 'Iced Spanish Espresso',
    customerLine: '“Double caffeine Spanish Espresso, iced!”',
    steps: ['espresso', 'milk', 'ice'],
  },
  {
    id: 'ord_dirty_matcha',
    drinkName: 'Dirty Matcha Express',
    customerLine: '“Dirty Matcha with espresso kick!”',
    steps: ['matcha', 'milk', 'espresso'],
  },
  {
    id: 'ord_boba_caramel',
    drinkName: 'Tiger Caramel Boba',
    customerLine: '“Sweet Tiger Boba with caramel & ice!”',
    steps: ['boba', 'caramel', 'ice'],
  },
  {
    id: 'ord_espresso_caramel',
    drinkName: 'Hot Caramel Espresso',
    customerLine: '“Warm Espresso + Milk + Caramel, stat!”',
    steps: ['espresso', 'milk', 'caramel'],
  },
];

export function createBaristaOrders(seed: number, count = 4): BaristaOrder[] {
  const start = Math.abs(Math.floor(seed)) % BARISTA_RECIPES.length;
  const out: BaristaOrder[] = [];
  for (let i = 0; i < count; i++) {
    out.push(BARISTA_RECIPES[(start + i) % BARISTA_RECIPES.length]);
  }
  return out;
}

export function scoreBaristaRun(
  completedOrders: number,
  mistakes: number,
  timeLeftSec: number,
  totalOrders = 4
): number {
  const base = (Math.min(totalOrders, Math.max(0, completedOrders)) / Math.max(1, totalOrders)) * 78;
  const speed = (Math.max(0, Math.min(26, timeLeftSec)) / 26) * 22;
  const penalty = Math.max(0, mistakes) * 8;
  return Math.round(Math.max(12, Math.min(100, base + speed - penalty)));
}

// ==========================================
// 7. MAKATI BPO LIVE TICKET SPRINT (bpo_typing)
// ==========================================

export interface BpoTicketRound {
  id: string;
  clientTag: string;
  issue: string;
  options: [string, string, string];
  correctIndex: number;
}

const BPO_TICKETS: BpoTicketRound[] = [
  {
    id: 't1',
    clientTag: 'VIP-402 · Order Delayed',
    issue: '“My Grab Express parcel has been stuck at EDSA Crossing for 40 mins!”',
    options: [
      'Apologize, send live rider GPS ping & issue ₱50 voucher',
      'Tell customer to walk to EDSA and find the rider',
      'Close the chat without responding',
    ],
    correctIndex: 0,
  },
  {
    id: 't2',
    clientTag: 'FIN-118 · Double Charge',
    issue: '“My e-wallet was billed twice for my ₱199 student load promo!”',
    options: [
      'Ask for their private PIN over chat',
      'Verify duplicate ref ID & trigger instant auto-refund',
      'Ignore until next billing year',
    ],
    correctIndex: 1,
  },
  {
    id: 't3',
    clientTag: 'EDU-809 · Portal Lockout',
    issue: '“Enrollment portal locked my account after 3 wrong passwords!”',
    options: [
      'Delete the student record permanently',
      'Blame their campus Wi-Fi',
      'Verify student ID & send secure 1-time reset link',
    ],
    correctIndex: 2,
  },
  {
    id: 't4',
    clientTag: 'NET-512 · Router Outage',
    issue: '“Our Sampaloc dorm fiber router is blinking red during thesis upload!”',
    options: [
      'Run line diagnostic, log field ticket & grant backup mobile data',
      'Suggest shaking the fiber cable gently',
      'Cancel their subscription immediately',
    ],
    correctIndex: 0,
  },
  {
    id: 't5',
    clientTag: 'MED-204 · Clinic Booking',
    issue: '“I need to reschedule my PGH Taft checkup due to Signal #3 typhoon!”',
    options: [
      'Charge a triple no-show fee',
      'Waive fee for typhoon advisory & rebook next open slot',
      'Tell them to swim through España flood',
    ],
    correctIndex: 1,
  },
  {
    id: 't6',
    clientTag: 'DEV-771 · Invoice Receipt',
    issue: '“Can you resend my VAT-compliant official receipt for scholarship filing?”',
    options: [
      'Send a blank screenshot',
      'Refuse because receipts are secret',
      'Generate verified PDF OR with TIN & email immediately',
    ],
    correctIndex: 2,
  },
];

export function createBpoTickets(seed: number, count = 5): BpoTicketRound[] {
  const start = Math.abs(Math.floor(seed)) % BPO_TICKETS.length;
  const out: BpoTicketRound[] = [];
  for (let i = 0; i < count; i++) {
    out.push(BPO_TICKETS[(start + i) % BPO_TICKETS.length]);
  }
  return out;
}

export function scoreBpoRun(correctCount: number, total: number, timeLeftSec: number): number {
  const acc = (Math.max(0, correctCount) / Math.max(1, total)) * 82;
  const spd = (Math.max(0, Math.min(28, timeLeftSec)) / 28) * 18;
  return Math.round(Math.max(12, Math.min(100, acc + spd)));
}

// ==========================================
// 8. U-BELT COURT FREE-THROW SHOOTOUT (campus_hoops)
// ==========================================

export interface HoopShotConfig {
  shotLabel: string;
  targetCenter: number;
  swishHalf: number;
  rimHalf: number;
  meterSpeed: number;
}

export const CAMPUS_HOOP_SHOTS: HoopShotConfig[] = [
  { shotLabel: 'Warmup Free Throw', targetCenter: 52, swishHalf: 7, rimHalf: 18, meterSpeed: 84 },
  { shotLabel: 'Left Elbow Jumper', targetCenter: 64, swishHalf: 6.5, rimHalf: 16, meterSpeed: 98 },
  { shotLabel: 'Right Wing Fade', targetCenter: 38, swishHalf: 6, rimHalf: 15, meterSpeed: 112 },
  { shotLabel: 'Top of the Key 3PT', targetCenter: 58, swishHalf: 5.5, rimHalf: 14, meterSpeed: 122 },
  { shotLabel: 'Corner Clutch Shot', targetCenter: 44, swishHalf: 5, rimHalf: 13.5, meterSpeed: 132 },
  { shotLabel: 'Buzzer-Beater Moneyball', targetCenter: 50, swishHalf: 5, rimHalf: 13, meterSpeed: 142 },
];

export function evaluateHoopShot(
  meterPos: number,
  shot: HoopShotConfig
): { outcome: 'swish' | 'rim_in' | 'brick'; points: number } {
  const dist = Math.abs(meterPos - shot.targetCenter);
  if (dist <= shot.swishHalf) return { outcome: 'swish', points: 3 };
  if (dist <= shot.rimHalf) return { outcome: 'rim_in', points: 2 };
  return { outcome: 'brick', points: 0 };
}

export function scoreHoopsRun(points: number, maxPoints = 18): number {
  const pct = (Math.max(0, points) / Math.max(1, maxPoints)) * 100;
  return Math.round(Math.max(12, Math.min(100, pct)));
}

// ==========================================
// 9. RECTO PISONET & THESIS CODE FIX (pisonet_debug)
// ==========================================

export interface DebugBugRound {
  id: string;
  fileTag: string;
  snippet: string;
  options: [string, string, string];
  correctIndex: number;
}

const DEBUG_ROUNDS: DebugBugRound[] = [
  {
    id: 'dbg1',
    fileTag: 'fareCalc.ts · Line 14',
    snippet: 'const change = fare - paid; // Returns negative sukli!',
    options: [
      'const change = paid - fare;',
      'const change = fare * paid;',
      'const change = 0;',
    ],
    correctIndex: 0,
  },
  {
    id: 'dbg2',
    fileTag: 'thesisRefs.bib · APA 7th',
    snippet: 'Missing year in PAGASA (____). Philippine Monsoon Bulletin.',
    options: [
      'Remove the author completely',
      'Insert publication year: PAGASA (2025)',
      'Replace title with "TBD"',
    ],
    correctIndex: 1,
  },
  {
    id: 'dbg3',
    fileTag: 'jeepLoop.js · Infinite Loop',
    snippet: 'while (stopsLeft > 0) { console.log(stopsLeft); }',
    options: [
      'Change > 0 to >= -999',
      'Add another console.log',
      'Decrement stopsLeft-- inside the loop',
    ],
    correctIndex: 2,
  },
  {
    id: 'dbg4',
    fileTag: 'gwaCheck.ts · Scholarship',
    snippet: 'if (gwa >= 2.0) grantScholarship(); // Lower GWA is better in PH!',
    options: [
      'if (gwa <= 2.0) grantScholarship();',
      'if (gwa === 5.0) grantScholarship();',
      'if (gwa > 3.5) grantScholarship();',
    ],
    correctIndex: 0,
  },
  {
    id: 'dbg5',
    fileTag: 'printPDF.cfg · Recto Printer',
    snippet: 'Paper Size: A3 Landscape · Margin: 0mm (Cuts off thesis binding!)',
    options: [
      'Scale font down to 4pt',
      'Switch to Letter Portrait · Left Binding Margin 1.5 in',
      'Print only odd pages',
    ],
    correctIndex: 1,
  },
  {
    id: 'dbg6',
    fileTag: 'floodApi.ts · Null Crash',
    snippet: 'const lvl = response.data.espana.depth; // Crashes offline!',
    options: [
      'Ignore all try/catch blocks',
      'Hardcode depth = 999',
      'Use optional chaining: response?.data?.espana?.depth ?? 0',
    ],
    correctIndex: 2,
  },
];

export function createDebugRounds(seed: number, count = 5): DebugBugRound[] {
  const start = Math.abs(Math.floor(seed)) % DEBUG_ROUNDS.length;
  const out: DebugBugRound[] = [];
  for (let i = 0; i < count; i++) {
    out.push(DEBUG_ROUNDS[(start + i) % DEBUG_ROUNDS.length]);
  }
  return out;
}

export function scoreDebugRun(fixedCount: number, total: number, timeLeftSec: number): number {
  const acc = (Math.max(0, fixedCount) / Math.max(1, total)) * 84;
  const spd = (Math.max(0, Math.min(24, timeLeftSec)) / 24) * 16;
  return Math.round(Math.max(12, Math.min(100, acc + spd)));
}

// ==========================================
// 10. MANILA BAY SUNSET FRAMING SHOT (baywalk_photo)
// ==========================================

export interface PhotoShotConfig {
  subjectName: string;
  badgeColor: string;
  targetCenter: number;
  perfectHalf: number;
  goodHalf: number;
  glideSpeed: number;
}

export const BAYWALK_PHOTO_SHOTS: PhotoShotConfig[] = [
  { subjectName: 'Golden Manila Bay Sun', badgeColor: '#f59e0b', targetCenter: 50, perfectHalf: 7, goodHalf: 17, glideSpeed: 68 },
  { subjectName: 'Sarao Jeepney Silhouette', badgeColor: '#ef4444', targetCenter: 50, perfectHalf: 6.5, goodHalf: 15.5, glideSpeed: 84 },
  { subjectName: 'Rizal Monument Obelisk', badgeColor: '#38bdf8', targetCenter: 50, perfectHalf: 6, goodHalf: 14.5, glideSpeed: 98 },
  { subjectName: 'Manila Bay Sailboat', badgeColor: '#10b981', targetCenter: 50, perfectHalf: 5.5, goodHalf: 13.5, glideSpeed: 112 },
  { subjectName: 'LRT-1 Elevated Sunset Train', badgeColor: '#eab308', targetCenter: 50, perfectHalf: 5, goodHalf: 12.5, glideSpeed: 126 },
];

export function evaluatePhotoFraming(
  subjectPos: number,
  shot: PhotoShotConfig
): { quality: 'perfect' | 'good' | 'blurry'; points: number } {
  const dist = Math.abs(subjectPos - shot.targetCenter);
  if (dist <= shot.perfectHalf) return { quality: 'perfect', points: 20 };
  if (dist <= shot.goodHalf) return { quality: 'good', points: 13 };
  return { quality: 'blurry', points: 3 };
}

export function scorePhotoRun(totalPts: number, maxPoints = 100): number {
  return Math.round(Math.max(12, Math.min(100, (Math.max(0, totalPts) / Math.max(1, maxPoints)) * 100)));
}
