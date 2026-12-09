import {
  CharacterCustomization,
  DailyCapsState,
  DeadlineItem,
  EndRunSnapshot,
  MiniGameId,
  MiniGameResult,
  PartTimeJob,
  QuestStep,
  RomanceCharacter,
  StudentProgressState,
  TrafficCongestionMap,
  TransitRoute,
  VehicleKind,
  WeatherType,
} from './types';
import {
  getBackgroundMeta,
  getCourseMeta,
  getDailyStoryForDay,
  ROMANCE_CHARACTERS,
  STORY_QUESTS,
} from './storyData';
import { getLandmarkById } from './manilaMap';
import { getLandmarkMiniGameId, getMiniGameMeta } from './minigames';
import { getPhCalendarInfo } from './phCalendar';

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  name: 'Miguel',
  skinTone: '#d9a072',
  hairColor: '#1f1b18',
  hairStyle: 'classic',
  outfitColor: '#1d4ed8',
  pantsColor: '#1e293b',
  backpackColor: '#f59e0b',
  accessory: 'none',
  background: 'working_scholar',
  course: 'bs_cs',
};

export function normalizeCustomization(
  raw: Partial<CharacterCustomization> | null | undefined
): CharacterCustomization {
  const r = raw ?? {};
  return {
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 18) : DEFAULT_CUSTOMIZATION.name,
    skinTone: typeof r.skinTone === 'string' && r.skinTone ? r.skinTone : DEFAULT_CUSTOMIZATION.skinTone,
    hairColor: typeof r.hairColor === 'string' && r.hairColor ? r.hairColor : DEFAULT_CUSTOMIZATION.hairColor,
    hairStyle: r.hairStyle ?? DEFAULT_CUSTOMIZATION.hairStyle,
    outfitColor: typeof r.outfitColor === 'string' && r.outfitColor ? r.outfitColor : DEFAULT_CUSTOMIZATION.outfitColor,
    pantsColor: typeof r.pantsColor === 'string' && r.pantsColor ? r.pantsColor : DEFAULT_CUSTOMIZATION.pantsColor,
    backpackColor: typeof r.backpackColor === 'string' && r.backpackColor ? r.backpackColor : DEFAULT_CUSTOMIZATION.backpackColor,
    accessory: r.accessory ?? DEFAULT_CUSTOMIZATION.accessory,
    background: r.background ?? DEFAULT_CUSTOMIZATION.background,
    course: r.course ?? DEFAULT_CUSTOMIZATION.course,
  };
}

export const SAVE_STORAGE_KEY = 'manila_3d_save_v2';
export const SAVE_BACKUP_KEY = 'manila_3d_save_backup_v2';
export const SAVE_SCHEMA_VERSION = 3;

// Clear, balanced daily caps for longer, rewarding Manila sessions
export const DAILY_LIMITS = {
  classes: 3,
  hustles: 4,
  meals: 3,
  dates: 1,
  minigames: 5,
} as const;

export const SCHOOL_HOURS = {
  open: 7,
  close: 20,
} as const;

// Player must physically be near a stop on a route (<= 165 world px) to board it (no global teleport exploit!)
export const TRANSIT_BOARDING_RADIUS_PX = 165;

export interface ActionEligibility {
  ok: boolean;
  reason?: string;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const MIDNIGHT_JEEP_COST_PHP = 150;
export const MIDNIGHT_JEEP_COST_ENERGY = 18;
export const MIDNIGHT_JEEP_MIN_ENERGY = 20;
export const MIDNIGHT_JEEP_WIGGLE_SEC = 10;
export const MIDNIGHT_JEEP_SOCIAL_REWARD = 14;

export function createDailyCaps(day: number): DailyCapsState {
  return {
    day,
    classesAttended: 0,
    hustlesCompleted: 0,
    mealsEaten: 0,
    datesHad: 0,
    minigamesPlayed: 0,
    dormStudiedToday: false,
    libraryStudiedToday: false,
    unwoundToday: false,
    sleptToday: false,
    midnightJeepUsedToday: false,
    dailyStoryCompletedToday: false,
  };
}

/**
 * Converts 0..100 academic mastery score to authentic Philippine college GWA (1.00 = highest, 5.00 = failing).
 */
export function academicsToGwa(academics: number): number {
  const a = clamp(academics, 0, 100);
  let gwa: number;
  if (a >= 40) {
    gwa = 3.0 - ((a - 40) / 60) * 2.0;
  } else {
    gwa = 5.0 - (a / 40) * 2.0;
  }
  return Math.round(gwa * 100) / 100;
}

export function getHonorsLabel(gwa: number): string {
  if (gwa <= 1.25) return 'Summa Cum Laude';
  if (gwa <= 1.45) return 'Magna Cum Laude';
  if (gwa <= 1.75) return 'Cum Laude';
  if (gwa <= 2.25) return 'Dean’s Lister Graduate';
  return 'Proud College Graduate';
}

export function createInitialProgress(
  custom: CharacterCustomization = DEFAULT_CUSTOMIZATION
): StudentProgressState {
  const bg = getBackgroundMeta(custom.background);
  const deadlines: DeadlineItem[] = [
    {
      id: 'dl_rent_1',
      title: 'Sampaloc Bedspace Rent (Week 1)',
      category: 'rent',
      dueDay: 7,
      amountDue: bg.weeklyRent,
      completed: false,
    },
    {
      id: 'dl_midterm',
      title: 'Departmental Midterm Exams',
      category: 'exam',
      dueDay: 14,
      completed: false,
    },
    {
      id: 'dl_tuition',
      title: 'College Tuition Clearance',
      category: 'tuition',
      dueDay: 24,
      amountDue: bg.tuitionPerSem,
      completed: false,
    },
    {
      id: 'dl_thesis',
      title: 'Hardbound Thesis Submission',
      category: 'thesis',
      dueDay: 30,
      completed: false,
    },
  ];

  return {
    profile: { ...custom, name: custom.name.trim() || 'Miguel' },
    day: 1,
    hour: 7.5, // 7:30 AM Manila morning!
    cash: bg.startingCash,
    energy: 92,
    academics: custom.background === 'working_scholar' ? 74 : 66,
    social: custom.course === 'ba_comm' ? 68 : 56,
    tuitionPaid: 0,
    tuitionRequired: bg.tuitionPerSem,
    rentPaidThroughDay: 0,
    storyIndex: 0,
    completedMissions: [],
    jobsWorked: 0,
    classesCompletedTotal: 0,
    eventsResolved: 0,
    weeklyProductiveActions: 0,
    quizCursor: 0,
    dailyCaps: createDailyCaps(1),
    activeHustle: null,
    romance: {
      maya: 15,
      kenji: 12,
      trixie: 12,
    },
    weather: 'clear',
    weatherTimerHours: 9,
    activeEventIdsSeen: [],
    deadlines,
    lastToast: 'Mon, Aug 11 · 7:30 AM: Press [E] at Sampaloc Dorm to pack your school bag!',
    outcome: 'none',
    outcomeReason: '',
    honorsLabel: '',
  };
}

/**
 * Computes real-time Metro Manila congestion (0 = free flowing, 1 = severe EDSA gridlock).
 */
export function computeMetroCongestion(
  hour: number,
  weather: WeatherType
): TrafficCongestionMap {
  const h = ((hour % 24) + 24) % 24;
  const amRush = Math.exp(-Math.pow((h - 8.0) / 1.7, 2));
  const pmRush = Math.exp(-Math.pow((h - 18.5) / 2.1, 2));
  const midday = Math.exp(-Math.pow((h - 13.0) / 3.0, 2)) * 0.35;
  const rushFactor = clamp(Math.max(amRush, pmRush, midday), 0.1, 1);

  const weatherPenalty =
    weather === 'typhoon'
      ? 0.38
      : weather === 'habagat_rain'
      ? 0.22
      : weather === 'overcast'
      ? 0.05
      : 0;

  return {
    edsa: clamp(0.28 + rushFactor * 0.56 + weatherPenalty * 0.9, 0.15, 0.98),
    espana: clamp(0.2 + rushFactor * 0.45 + weatherPenalty * 1.2, 0.12, 0.98),
    taft: clamp(0.22 + rushFactor * 0.48 + weatherPenalty * 0.95, 0.12, 0.95),
    recto: clamp(0.24 + rushFactor * 0.44 + weatherPenalty * 0.8, 0.12, 0.94),
    buendia: clamp(0.2 + rushFactor * 0.46 + weatherPenalty * 0.75, 0.1, 0.92),
    roxas: clamp(0.12 + rushFactor * 0.34 + weatherPenalty * 0.55, 0.08, 0.82),
  };
}

export function congestionToLabel(
  level: number
): 'Light' | 'Moderate' | 'Heavy' | 'Gridlock' {
  if (level >= 0.78) return 'Gridlock';
  if (level >= 0.56) return 'Heavy';
  if (level >= 0.34) return 'Moderate';
  return 'Light';
}

export function calculateTransitTrip(
  route: TransitRoute,
  hour: number,
  weather: WeatherType
): { farePhp: number; travelMinutes: number; congestion: number; energyCost: number } {
  const map = computeMetroCongestion(hour, weather);
  const corridorCongestion = map[route.corridor];
  const trafficMultiplier =
    route.mode === 'lrt1'
      ? 1 + corridorCongestion * 0.15
      : 1 + corridorCongestion * 1.25;
  const travelMinutes = Math.round(route.baseMinutes * trafficMultiplier);
  const farePhp =
    route.mode === 'tricycle' && weather === 'typhoon'
      ? route.fareStudent + 15
      : route.fareStudent;
  const energyCost = route.mode === 'lrt1' ? 3 : 5;
  return { farePhp, travelMinutes, congestion: corridorCongestion, energyCost };
}

/**
 * Anti-cheat transit boarding check: player MUST be physically near one of the route's stops
 * to board a Jeepney, LRT-1 train, or TODA Tricycle (no global free teleport!).
 */
export function canBoardTransitFromPosition(
  route: TransitRoute,
  playerX: number,
  playerY: number
): { ok: boolean; nearestStopName: string; distanceM: number } {
  let minDistPx = Infinity;
  let nearestStopName = '';
  for (const stopId of route.stops) {
    const lm = getLandmarkById(stopId);
    const d = Math.hypot(lm.interactX - playerX, lm.interactY - playerY);
    if (d < minDistPx) {
      minDistPx = d;
      nearestStopName = lm.shortName;
    }
  }
  return {
    ok: minDistPx <= TRANSIT_BOARDING_RADIUS_PX,
    nearestStopName,
    distanceM: Math.round(minDistPx / 4),
  };
}

// ==========================================
// ANTI-CHEAT DAILY ACTION ELIGIBILITY CHECKS
// ==========================================

export function canAttendClass(state: StudentProgressState): ActionEligibility {
  const course = getCourseMeta(state.profile.course);
  const cal = getPhCalendarInfo(state.day, state.hour, state.profile.course);
  if (!cal.isSchoolDay) {
    return {
      ok: false,
      reason: cal.holidayName
        ? `Walang Pasok (${cal.holidayName}) — Campus Library & Registrar remain open!`
        : 'Sunday (No Regular Classes) — Rest, study at Library, or run side hustles!',
    };
  }
  if (state.hour < SCHOOL_HOURS.open || state.hour >= SCHOOL_HOURS.close) {
    return { ok: false, reason: 'Campus classes open 7:00 AM – 8:00 PM only' };
  }
  if (state.dailyCaps.classesAttended >= DAILY_LIMITS.classes) {
    return {
      ok: false,
      reason: `Daily limit reached (${DAILY_LIMITS.classes}/${DAILY_LIMITS.classes} classes today)`,
    };
  }
  if (state.energy < course.studyDrain + 5) {
    return {
      ok: false,
      reason: `Need at least ${course.studyDrain + 5} Energy to focus in class`,
    };
  }
  return { ok: true };
}

export function canLibraryStudy(state: StudentProgressState): ActionEligibility {
  if (state.dailyCaps.libraryStudiedToday) {
    return { ok: false, reason: 'Already studied at the University Library today (max 1/day)' };
  }
  if (state.energy < 16) {
    return { ok: false, reason: 'Need at least 16 Energy to study at the Library' };
  }
  return { ok: true };
}

export function canEatCanteenMeal(state: StudentProgressState): ActionEligibility {
  if (state.dailyCaps.mealsEaten >= DAILY_LIMITS.meals) {
    return {
      ok: false,
      reason: `Full for today (${DAILY_LIMITS.meals}/${DAILY_LIMITS.meals} meals eaten)`,
    };
  }
  if (state.cash < 55) {
    return { ok: false, reason: 'Need ₱55 student canteen cash' };
  }
  return { ok: true };
}

export function canSleepAtDorm(state: StudentProgressState): ActionEligibility {
  const activeQuest = STORY_QUESTS[state.storyIndex];
  if (activeQuest && activeQuest.actionType === 'sleep') {
    return { ok: true };
  }
  if (state.dailyCaps.sleptToday) {
    return { ok: false, reason: 'Already rested today — finish your daily routine first' };
  }
  if (state.hour >= 6 && state.hour < 18 && state.energy > 65) {
    return {
      ok: false,
      reason: 'Not tired yet (sleep after 6:00 PM or when Energy ≤ 65)',
    };
  }
  return { ok: true };
}

export function canDormStudy(state: StudentProgressState): ActionEligibility {
  if (state.dailyCaps.dormStudiedToday) {
    return { ok: false, reason: 'Already reviewed notes today (max 1/day)' };
  }
  if (state.energy < 18) {
    return { ok: false, reason: 'Need at least 18 Energy to review notes' };
  }
  return { ok: true };
}

export function canStartSideHustle(
  state: StudentProgressState,
  job: PartTimeJob
): ActionEligibility {
  if (state.activeHustle) {
    const dest = getLandmarkById(state.activeHustle.dropoffLandmarkId);
    return {
      ok: false,
      reason: `Finish active delivery to ${dest.shortName} first`,
    };
  }
  if (state.dailyCaps.hustlesCompleted >= DAILY_LIMITS.hustles) {
    return {
      ok: false,
      reason: `Daily hustle limit reached (${DAILY_LIMITS.hustles}/${DAILY_LIMITS.hustles} shifts today)`,
    };
  }
  if (state.energy < job.energyCost + 5) {
    return {
      ok: false,
      reason: `Need at least ${job.energyCost + 5} Energy for this hustle`,
    };
  }
  return { ok: true };
}

export function canEatMeal(state: StudentProgressState): ActionEligibility {
  if (state.dailyCaps.mealsEaten >= DAILY_LIMITS.meals) {
    return {
      ok: false,
      reason: `Full for today (${DAILY_LIMITS.meals}/${DAILY_LIMITS.meals} meals eaten)`,
    };
  }
  if (state.cash < 65) {
    return { ok: false, reason: 'Need ₱65 cash' };
  }
  return { ok: true };
}

export function canUnwindLuneta(state: StudentProgressState): ActionEligibility {
  if (state.dailyCaps.unwoundToday) {
    return { ok: false, reason: 'Already unwound at Luneta today (max 1/day)' };
  }
  return { ok: true };
}

export function canRomanceDate(state: StudentProgressState): ActionEligibility {
  if (state.dailyCaps.datesHad >= DAILY_LIMITS.dates) {
    return { ok: false, reason: 'Already went on a campus hangout today (max 1/day)' };
  }
  if (state.cash < 90) {
    return { ok: false, reason: 'Need ₱90 for coffee & snacks' };
  }
  return { ok: true };
}

export function canPayRentAtDorm(state: StudentProgressState): ActionEligibility {
  const bg = getBackgroundMeta(state.profile.background);
  if (state.rentPaidThroughDay >= state.day + 7) {
    return {
      ok: false,
      reason: `Rent already cleared through Day ${state.rentPaidThroughDay}`,
    };
  }
  if (state.cash < bg.weeklyRent) {
    return { ok: false, reason: `Need ₱${bg.weeklyRent} cash` };
  }
  return { ok: true };
}

export function canPlayLandmarkMiniGame(
  state: StudentProgressState,
  miniGameId: MiniGameId
): ActionEligibility {
  if (state.dailyCaps.minigamesPlayed >= DAILY_LIMITS.minigames) {
    return {
      ok: false,
      reason: `Daily mini-game cap reached (${DAILY_LIMITS.minigames}/${DAILY_LIMITS.minigames} today)`,
    };
  }
  const meta = getMiniGameMeta(miniGameId);
  const restoresEnergy =
    miniGameId === 'pack_bag' ||
    miniGameId === 'tusok_grill' ||
    miniGameId === 'barista_brew' ||
    miniGameId === 'campus_hoops' ||
    miniGameId === 'baywalk_photo';
  const minEnergyNeeded = restoresEnergy ? 8 : meta.energyCost + 4;
  if (state.energy < minEnergyNeeded) {
    return {
      ok: false,
      reason: `Need at least ${minEnergyNeeded} Energy for ${meta.title}`,
    };
  }
  return { ok: true };
}

// ==========================================
// GRADUATION & TIME ENGINE
// ==========================================

export interface GraduationEligibility {
  eligible: boolean;
  gwa: number;
  maxAllowedGwa: number;
  gwaOk: boolean;
  tuitionOk: boolean;
  missionsCompleted: number;
  missionsRequired: number;
  missionsOk: boolean;
  scholarshipActive: boolean;
  reasons: string[];
}

export function evaluateGraduationEligibility(
  state: StudentProgressState
): GraduationEligibility {
  const course = getCourseMeta(state.profile.course);
  const bg = getBackgroundMeta(state.profile.background);
  const gwa = academicsToGwa(state.academics);
  const gwaOk = gwa <= course.gwaRetentionMax;
  const tuitionOk = state.tuitionPaid >= state.tuitionRequired;
  const missionsRequired = STORY_QUESTS.length;
  const missionsCompleted = state.completedMissions.length;
  const missionsOk = missionsCompleted >= missionsRequired - 1;
  const scholarshipActive =
    bg.scholarshipGwaCap !== null && gwa <= bg.scholarshipGwaCap;

  const reasons: string[] = [];
  if (!gwaOk) {
    reasons.push(
      `GWA ${gwa.toFixed(2)} exceeds ${course.shortCode} retention cap (${course.gwaRetentionMax.toFixed(2)})`
    );
  }
  if (!tuitionOk) {
    reasons.push(
      `Unpaid tuition balance: ₱${state.tuitionRequired - state.tuitionPaid} (Pay at U-Belt Registrar)`
    );
  }
  if (missionsCompleted < missionsRequired) {
    reasons.push(
      `Story quests: ${missionsCompleted}/${missionsRequired} complete`
    );
  }

  return {
    eligible: gwaOk && tuitionOk && missionsOk,
    gwa,
    maxAllowedGwa: course.gwaRetentionMax,
    gwaOk,
    tuitionOk,
    missionsCompleted,
    missionsRequired,
    missionsOk,
    scholarshipActive,
    reasons,
  };
}

export function getNextWeather(
  current: WeatherType,
  day: number,
  seed: number
): WeatherType {
  const roll = Math.abs(Math.sin(day * 12.9898 + seed * 78.233)) % 1;
  if (current === 'typhoon') return 'habagat_rain';
  if (current === 'habagat_rain') return roll < 0.35 ? 'typhoon' : 'overcast';
  if (current === 'overcast') return roll < 0.55 ? 'habagat_rain' : 'clear';
  if (roll < 0.45) return 'clear';
  if (roll < 0.82) return 'overcast';
  return 'habagat_rain';
}

function applyScholarshipCheck(state: StudentProgressState): StudentProgressState {
  const bg = getBackgroundMeta(state.profile.background);
  const gwa = academicsToGwa(state.academics);
  if (
    bg.scholarshipGwaCap !== null &&
    gwa > bg.scholarshipGwaCap &&
    state.tuitionRequired === bg.tuitionPerSem
  ) {
    return {
      ...state,
      tuitionRequired: bg.tuitionPerSem + 600,
      lastToast: `GWA slipped past ${bg.scholarshipGwaCap.toFixed(2)}! Scholarship probation: tuition +₱600.`,
    };
  }
  return state;
}

export function advanceGameTime(
  state: StudentProgressState,
  deltaHours: number
): StudentProgressState {
  if (state.outcome !== 'none' || deltaHours <= 0) return state;

  let next: StudentProgressState = {
    ...state,
    dailyCaps: { ...state.dailyCaps },
    deadlines: state.deadlines.map((d) => ({ ...d })),
  };
  const bg = getBackgroundMeta(next.profile.background);

  next.hour += deltaHours;
  next.weatherTimerHours -= deltaHours;

  while (next.hour >= 24) {
    next.hour -= 24;
    next.day += 1;
    // Reset daily caps cleanly on the start of each new day
    next.dailyCaps = createDailyCaps(next.day);

    // Weekly allowance & rent billing every 7 days
    if (next.day % 7 === 0) {
      // Anti-cheat: weekly family allowance ONLY arrives if you were genuinely productive this week!
      const earnedAllowance = next.weeklyProductiveActions >= 2;
      if (earnedAllowance) {
        next.cash += bg.weeklyAllowance;
      }
      next.weeklyProductiveActions = 0;

      if (next.rentPaidThroughDay < next.day) {
        if (next.cash >= bg.weeklyRent) {
          next.cash -= bg.weeklyRent;
          next.rentPaidThroughDay = next.day;
          next.lastToast = earnedAllowance
            ? `Week ${Math.floor(next.day / 7)} allowance +₱${bg.weeklyAllowance}, dorm rent -₱${bg.weeklyRent} paid.`
            : `Allowance withheld (attend classes/quests!), dorm rent -₱${bg.weeklyRent} billed.`;
        } else {
          next.cash -= bg.weeklyRent;
          next.social = clamp(next.social - 10, 0, 100);
          next.lastToast = `Overdue dorm rent! Wallet is ₱${next.cash}. Complete a side hustle soon!`;
        }
      } else {
        next.lastToast = earnedAllowance
          ? `Weekly family allowance arrived: +₱${bg.weeklyAllowance}!`
          : 'Weekly allowance withheld — stay active in classes and quests!';
      }

      const rentDl = next.deadlines.find((d) => d.category === 'rent');
      if (rentDl) {
        rentDl.dueDay = next.day + 7;
        rentDl.title = `Sampaloc Bedspace Rent (Week ${Math.floor(next.day / 7) + 1})`;
        rentDl.completed = false;
      }
    }

    // Small daily academic decay so students must attend classes regularly
    next.academics = clamp(next.academics - 1.2, 0, 100);
  }

  if (next.weatherTimerHours <= 0) {
    next.weather = getNextWeather(next.weather, next.day, next.hour);
    next.weatherTimerHours = next.weather === 'typhoon' ? 5 : 8;
  }

  next = applyScholarshipCheck(next);
  return checkEndConditions(next);
}

// ==========================================
// STRICT GAMEPLAY ACTION EXECUTORS
// ==========================================

export function sleepAtDorm(
  state: StudentProgressState,
  currentLandmarkId: string
): StudentProgressState {
  if (state.outcome !== 'none' || currentLandmarkId !== 'sampaloc_dorm') return state;
  const check = canSleepAtDorm(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot sleep right now.' };
  }

  // Advance cleanly to 6:30 AM next morning (so you wake up rested for a real new school day!)
  const hoursUntilMorning =
    state.hour < 6.5 ? 6.5 - state.hour : 24 - state.hour + 6.5;

  let next = advanceGameTime(state, hoursUntilMorning);
  const dailyStory = getDailyStoryForDay(next.day);
  next = {
    ...next,
    energy: clamp(next.energy + 68, 0, 100),
    dailyCaps: {
      ...next.dailyCaps,
      sleptToday: false, // Fresh morning; still blocked from re-sleeping by hour < 18 & energy > 65!
    },
    lastToast: `Good morning! ${dailyStory.headline}`,
  };
  return checkEndConditions(next);
}

// ==========================================
// 30-DAY UNIQUE DAILY STORY EXECUTOR
// ==========================================

export function canCompleteDailyStory(
  state: StudentProgressState,
  currentLandmarkId: string
): ActionEligibility {
  if (state.outcome !== 'none') {
    return { ok: false, reason: 'Semester run has ended.' };
  }
  const story = getDailyStoryForDay(state.day);
  if (story.targetLandmarkId !== currentLandmarkId) {
    const lm = getLandmarkById(story.targetLandmarkId);
    return { ok: false, reason: `Today’s story is at ${lm.shortName}.` };
  }
  if (state.dailyCaps.dailyStoryCompletedToday) {
    return { ok: false, reason: `Day ${state.day} unique story already completed today!` };
  }
  return { ok: true };
}

export function completeDailyUniqueStory(
  state: StudentProgressState,
  currentLandmarkId: string
): StudentProgressState {
  const check = canCompleteDailyStory(state, currentLandmarkId);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Daily story unavailable.' };
  }
  const story = getDailyStoryForDay(state.day);
  let next: StudentProgressState = {
    ...state,
    cash: state.cash + (story.rewardCash ?? 0),
    energy: clamp(state.energy + (story.rewardEnergy ?? 0), 0, 100),
    academics: clamp(state.academics + (story.rewardAcademics ?? 0), 0, 100),
    social: clamp(state.social + (story.rewardSocial ?? 0), 0, 100),
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    dailyCaps: {
      ...state.dailyCaps,
      dailyStoryCompletedToday: true,
    },
    lastToast: story.completeToast,
  };
  next = advanceGameTime(next, 0.5);
  return checkEndConditions(next);
}

export function attendClassWithQuiz(
  state: StudentProgressState,
  currentLandmarkId: string,
  answeredCorrectly: boolean
): StudentProgressState {
  const isCampus =
    currentLandmarkId === 'ubelt_campus' ||
    currentLandmarkId === 'up_katipunan' ||
    currentLandmarkId === 'pgh_taft';
  if (state.outcome !== 'none' || !isCampus) return state;

  const check = canAttendClass(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot attend class now.' };
  }

  const course = getCourseMeta(state.profile.course);
  const cal = getPhCalendarInfo(state.day, state.hour, state.profile.course);
  const onTimeBonus = cal.period.isClassActive ? 2 : 0;
  const acadGain = (answeredCorrectly ? 11 : 5) + onTimeBonus;
  const socialGain = state.profile.course === 'ba_comm' ? 4 : 3;

  let next: StudentProgressState = {
    ...state,
    energy: clamp(state.energy - course.studyDrain, 0, 100),
    academics: clamp(state.academics + acadGain, 0, 100),
    social: clamp(state.social + socialGain, 0, 100),
    classesCompletedTotal: state.classesCompletedTotal + 1,
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    quizCursor: state.quizCursor + 1,
    dailyCaps: {
      ...state.dailyCaps,
      classesAttended: state.dailyCaps.classesAttended + 1,
    },
    lastToast: answeredCorrectly
      ? `Aced ${course.shortCode} class quiz! +${acadGain} Academics${onTimeBonus > 0 ? ' (On-Time Schedule Bonus!)' : ''} · GWA improved!`
      : `Attended ${course.shortCode} lecture (+${acadGain} Academics${onTimeBonus > 0 ? ', On-Time Bonus' : ''}). Review that concept for exams!`,
  };

  next = advanceGameTime(next, 2.0);
  return checkEndConditions(next);
}

export function studyAtCampusLibrary(state: StudentProgressState): StudentProgressState {
  if (state.outcome !== 'none') return state;
  const check = canLibraryStudy(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot study at the Library right now.' };
  }

  let next: StudentProgressState = {
    ...state,
    energy: clamp(state.energy - 14, 0, 100),
    academics: clamp(state.academics + 6, 0, 100),
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    dailyCaps: {
      ...state.dailyCaps,
      libraryStudiedToday: true,
    },
    lastToast: 'Quiet research at U-Belt Library (+6 Academics, -14 Energy).',
  };
  next = advanceGameTime(next, 1.5);
  return checkEndConditions(next);
}

export function eatCampusCanteenMeal(state: StudentProgressState): StudentProgressState {
  if (state.outcome !== 'none') return state;
  const check = canEatCanteenMeal(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot eat at Canteen right now.' };
  }

  let next: StudentProgressState = {
    ...state,
    cash: state.cash - 55,
    energy: clamp(state.energy + 34, 0, 100),
    dailyCaps: {
      ...state.dailyCaps,
      mealsEaten: state.dailyCaps.mealsEaten + 1,
    },
    lastToast: `Ate School Canteen Siomai Rice & Gulaman (-₱55, +34 Energy). Meals: ${state.dailyCaps.mealsEaten + 1}/${DAILY_LIMITS.meals}.`,
  };
  next = advanceGameTime(next, 0.5);
  return checkEndConditions(next);
}

export function dormSelfStudy(
  state: StudentProgressState,
  currentLandmarkId: string
): StudentProgressState {
  if (state.outcome !== 'none' || currentLandmarkId !== 'sampaloc_dorm') return state;
  const check = canDormStudy(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot study right now.' };
  }

  let next: StudentProgressState = {
    ...state,
    energy: clamp(state.energy - 15, 0, 100),
    academics: clamp(state.academics + 5, 0, 100),
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    dailyCaps: {
      ...state.dailyCaps,
      dormStudiedToday: true,
    },
    lastToast: 'Reviewed notes at your Sampaloc desk (+5 Academics, -15 Energy).',
  };
  next = advanceGameTime(next, 2);
  return checkEndConditions(next);
}

export function eatKarinderyaMeal(
  state: StudentProgressState,
  currentLandmarkId: string
): StudentProgressState {
  const foodSpots = [
    'divisoria_market',
    'baywalk_sunset',
    'cubao_terminal',
    'bgc_cafe',
    'intramuros_cafe',
  ];
  if (state.outcome !== 'none' || !foodSpots.includes(currentLandmarkId)) return state;
  const check = canEatMeal(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot eat right now.' };
  }

  let next: StudentProgressState = {
    ...state,
    cash: state.cash - 65,
    energy: clamp(state.energy + 32, 0, 100),
    dailyCaps: {
      ...state.dailyCaps,
      mealsEaten: state.dailyCaps.mealsEaten + 1,
    },
    lastToast: `Ate hot Siomai Rice & Gulaman (-₱65, +32 Energy). Meals today: ${state.dailyCaps.mealsEaten + 1}/${DAILY_LIMITS.meals}.`,
  };
  next = advanceGameTime(next, 0.75);
  return checkEndConditions(next);
}

export function unwindAtLuneta(
  state: StudentProgressState,
  currentLandmarkId: string
): StudentProgressState {
  if (state.outcome !== 'none' || currentLandmarkId !== 'luneta_park') return state;
  const check = canUnwindLuneta(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Already unwound today.' };
  }

  let next: StudentProgressState = {
    ...state,
    energy: clamp(state.energy + 18, 0, 100),
    social: clamp(state.social + 6, 0, 100),
    dailyCaps: {
      ...state.dailyCaps,
      unwoundToday: true,
    },
    lastToast: 'Fresh breeze by the Rizal Monument (+18 Energy, +6 Social).',
  };
  next = advanceGameTime(next, 1);
  return checkEndConditions(next);
}

export function goOnCampusDate(
  state: StudentProgressState,
  rc: RomanceCharacter,
  currentLandmarkId: string
): StudentProgressState {
  if (state.outcome !== 'none' || rc.favoriteSpotId !== currentLandmarkId) return state;
  const check = canRomanceDate(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot go on a date now.' };
  }

  const socialMult = state.profile.course === 'ba_comm' ? 1.25 : 1;
  const rGain = Math.round(16 * socialMult);
  const sGain = Math.round(10 * socialMult);

  let next: StudentProgressState = {
    ...state,
    cash: state.cash - 90,
    energy: clamp(state.energy + 15, 0, 100),
    social: clamp(state.social + sGain, 0, 100),
    academics: clamp(state.academics + (rc.id === 'maya' ? 4 : 0), 0, 100),
    romance: {
      ...state.romance,
      [rc.id]: clamp(state.romance[rc.id] + rGain, 0, 100),
    },
    dailyCaps: {
      ...state.dailyCaps,
      datesHad: state.dailyCaps.datesHad + 1,
    },
    lastToast: `Great hangout with ${rc.name}! (+${rGain} Romance, +15 Energy, -₱90)`,
  };
  next = advanceGameTime(next, 1.5);
  return checkEndConditions(next);
}

// ==========================================
// 11:00 PM HIDDEN MIDNIGHT JEEPNEY EASTER EGG
// ==========================================

export function isMidnightEasterEggWindow(hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return h >= 23 || h < 1;
}

export function canAcceptMidnightJeepQuest(state: StudentProgressState): ActionEligibility {
  if (state.outcome !== 'none') {
    return { ok: false, reason: 'Semester run has already ended.' };
  }
  if (!isMidnightEasterEggWindow(state.hour)) {
    return { ok: false, reason: 'The midnight jeepney only appears between 11:00 PM and 1:00 AM.' };
  }
  if (state.dailyCaps.midnightJeepUsedToday) {
    return { ok: false, reason: 'The mysterious 11 PM jeepney already vanished for tonight.' };
  }
  if (state.cash < MIDNIGHT_JEEP_COST_PHP) {
    return {
      ok: false,
      reason: `Need ₱${MIDNIGHT_JEEP_COST_PHP} for Luna’s midnight jeepney ride.`,
    };
  }
  if (state.energy < MIDNIGHT_JEEP_MIN_ENERGY) {
    return {
      ok: false,
      reason: `Too exhausted! Need at least ${MIDNIGHT_JEEP_MIN_ENERGY} Energy to hop inside.`,
    };
  }
  return { ok: true };
}

export function acceptMidnightJeepQuest(state: StudentProgressState): StudentProgressState {
  const check = canAcceptMidnightJeepQuest(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot accept midnight ride right now.' };
  }
  return {
    ...state,
    cash: state.cash - MIDNIGHT_JEEP_COST_PHP,
    energy: clamp(state.energy - MIDNIGHT_JEEP_COST_ENERGY, 1, 100),
    dailyCaps: {
      ...state.dailyCaps,
      midnightJeepUsedToday: true,
    },
    lastToast: `Hopped into Luna’s neon jeepney! (-₱${MIDNIGHT_JEEP_COST_PHP}, -${MIDNIGHT_JEEP_COST_ENERGY} Energy)`,
  };
}

export function completeMidnightJeepQuest(state: StudentProgressState): StudentProgressState {
  if (state.outcome !== 'none') return state;
  let next: StudentProgressState = {
    ...state,
    social: clamp(state.social + MIDNIGHT_JEEP_SOCIAL_REWARD, 0, 100),
    lastToast: `The neon jeepney faded into the Manila night! (+${MIDNIGHT_JEEP_SOCIAL_REWARD} Social)`,
  };
  next = advanceGameTime(next, 0.5);
  return checkEndConditions(next);
}

export function payTuitionAtCampus(
  state: StudentProgressState,
  currentLandmarkId: string,
  requestedAmount: number
): StudentProgressState {
  const isCampus =
    currentLandmarkId === 'ubelt_campus' ||
    currentLandmarkId === 'up_katipunan' ||
    currentLandmarkId === 'pgh_taft';
  if (state.outcome !== 'none' || !isCampus) return state;

  const remaining = Math.max(0, state.tuitionRequired - state.tuitionPaid);
  const payAmt = Math.min(Math.max(0, requestedAmount), remaining);
  if (payAmt <= 0 || state.cash < payAmt) {
    return { ...state, lastToast: 'Not enough cash for tuition installment.' };
  }

  const nextPaid = state.tuitionPaid + payAmt;
  const deadlines = state.deadlines.map((d) =>
    d.id === 'dl_tuition' && nextPaid >= state.tuitionRequired
      ? { ...d, completed: true }
      : { ...d }
  );

  return {
    ...state,
    cash: state.cash - payAmt,
    tuitionPaid: nextPaid,
    deadlines,
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    lastToast:
      nextPaid >= state.tuitionRequired
        ? `Tuition 100% CLEARED at Registrar! (₱${nextPaid}/₱${state.tuitionRequired})`
        : `Paid ₱${payAmt} at Campus Registrar! Remaining balance: ₱${state.tuitionRequired - nextPaid}.`,
  };
}

export function payRentAtDorm(
  state: StudentProgressState,
  currentLandmarkId: string
): StudentProgressState {
  if (state.outcome !== 'none' || currentLandmarkId !== 'sampaloc_dorm') return state;
  const check = canPayRentAtDorm(state);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot pay rent right now.' };
  }
  const bg = getBackgroundMeta(state.profile.background);

  const deadlines = state.deadlines.map((d) =>
    d.category === 'rent' ? { ...d, completed: true } : { ...d }
  );

  return {
    ...state,
    cash: state.cash - bg.weeklyRent,
    rentPaidThroughDay: Math.max(state.rentPaidThroughDay, state.day) + 7,
    social: clamp(state.social + 4, 0, 100),
    deadlines,
    lastToast: `Paid Aling Nena ₱${bg.weeklyRent} in person! Bedspace cleared for 7 days.`,
  };
}

// ==========================================
// PHYSICAL SIDE-HUSTLE PICKUP -> DROPOFF SYSTEM
// ==========================================

export function startSideHustle(
  state: StudentProgressState,
  job: PartTimeJob,
  currentLandmarkId: string
): StudentProgressState {
  if (state.outcome !== 'none' || job.landmarkId !== currentLandmarkId) return state;
  const check = canStartSideHustle(state, job);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot start side hustle.' };
  }

  const isCourseBonus = job.preferredCourse === state.profile.course;
  const totalPay = job.payPhp + (isCourseBonus ? job.bonusPhp : 0);
  const pickupEnergy = Math.round(job.energyCost * 0.35);
  const dropoffEnergy = job.energyCost - pickupEnergy;
  const dest = getLandmarkById(job.dropoffLandmarkId);

  const vehicleHint =
    job.recommendedVehicle === 'motorbike'
      ? ` · Ride Grab Motorbike for +₱${job.vehicleBonusPhp ?? 100} bonus!`
      : job.recommendedVehicle === 'tricycle'
      ? ` · Drive TODA Tricycle for +₱${job.vehicleBonusPhp ?? 90} bonus!`
      : job.recommendedVehicle === 'jeepney'
      ? ` · Drive Sarao Jeepney for +₱${job.vehicleBonusPhp ?? 110} bonus!`
      : '';

  return {
    ...state,
    energy: clamp(state.energy - pickupEnergy, 1, 100),
    activeHustle: {
      jobId: job.id,
      title: job.title,
      cargoLabel: job.cargoLabel,
      pickupLandmarkId: job.landmarkId,
      dropoffLandmarkId: job.dropoffLandmarkId,
      payPhp: totalPay,
      bonusApplied: isCourseBonus,
      recommendedVehicle: job.recommendedVehicle,
      vehicleBonusPhp: job.vehicleBonusPhp,
      remainingEnergyCost: dropoffEnergy,
      hoursCost: job.hoursCost,
      academicDelta: job.academicDelta,
      socialDelta: job.socialDelta,
    },
    lastToast: `Accepted ${job.title}! Follow the CYAN beacon to ${dest.shortName} (+₱${totalPay})${vehicleHint}`,
  };
}

export function completeActiveSideHustle(
  state: StudentProgressState,
  currentLandmarkId: string,
  activeVehicleKind?: VehicleKind | null
): StudentProgressState {
  if (state.outcome !== 'none' || !state.activeHustle) return state;
  const hustle = state.activeHustle;
  if (hustle.dropoffLandmarkId !== currentLandmarkId) return state;

  const socialMult = state.profile.course === 'ba_comm' ? 1.25 : 1;
  const sDelta =
    hustle.socialDelta > 0 ? Math.round(hustle.socialDelta * socialMult) : hustle.socialDelta;

  const vehicleMatched = Boolean(
    hustle.recommendedVehicle &&
      activeVehicleKind &&
      hustle.recommendedVehicle === activeVehicleKind
  );
  const vehicleBonus = vehicleMatched ? (hustle.vehicleBonusPhp ?? 100) : 0;
  const finalPay = hustle.payPhp + vehicleBonus;
  const bonusTags: string[] = [];
  if (hustle.bonusApplied) bonusTags.push('Course Bonus');
  if (vehicleMatched) {
    bonusTags.push(
      hustle.recommendedVehicle === 'motorbike'
        ? `Grab Moto +₱${vehicleBonus}`
        : `Vehicle +₱${vehicleBonus}`
    );
  }

  let next: StudentProgressState = {
    ...state,
    cash: state.cash + finalPay,
    energy: clamp(state.energy - hustle.remainingEnergyCost, 0, 100),
    academics: clamp(state.academics + hustle.academicDelta, 0, 100),
    social: clamp(state.social + sDelta, 0, 100),
    activeHustle: null,
    jobsWorked: state.jobsWorked + 1,
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    dailyCaps: {
      ...state.dailyCaps,
      hustlesCompleted: state.dailyCaps.hustlesCompleted + 1,
    },
    lastToast: `Delivered ${hustle.cargoLabel}! Earned +₱${finalPay}${
      bonusTags.length > 0 ? ` (${bonusTags.join(' · ')})` : ''
    }`,
  };

  next = advanceGameTime(next, hustle.hoursCost);
  return checkEndConditions(next);
}

// ==========================================
// REPLAYABLE LANDMARK & ARCADE MINI-GAME EXECUTOR (ALL 10 MINI-GAMES)
// ==========================================

export function applyLandmarkMiniGameResult(
  state: StudentProgressState,
  currentLandmarkId: string,
  result: MiniGameResult,
  allowAnyLandmark = false
): StudentProgressState {
  if (state.outcome !== 'none') return state;
  if (!allowAnyLandmark) {
    const expectedId = getLandmarkMiniGameId(currentLandmarkId);
    if (!expectedId || expectedId !== result.miniGameId) return state;
  }

  const check = canPlayLandmarkMiniGame(state, result.miniGameId);
  if (!check.ok) {
    return { ...state, lastToast: check.reason ?? 'Cannot play mini-game right now.' };
  }

  const meta = getMiniGameMeta(result.miniGameId);
  const rankTier = result.rank === 'gold' ? 2 : result.rank === 'silver' ? 1 : 0;
  const rankTag = result.rank.toUpperCase();
  const socialMult = state.profile.course === 'ba_comm' ? 1.25 : 1;

  let cashDelta = 0;
  let energyDelta = 0;
  let acadDelta = 0;
  let socialDelta = 0;

  if (result.miniGameId === 'pack_bag') {
    energyDelta = [8, 12, 18][rankTier];
    acadDelta = [3, 4, 6][rankTier];
  } else if (result.miniGameId === 'registrar_rush') {
    energyDelta = -meta.energyCost;
    acadDelta = [4, 6, 9][rankTier];
    cashDelta = [40, 70, 110][rankTier];
  } else if (result.miniGameId === 'tusok_grill') {
    energyDelta = [12, 20, 28][rankTier];
    socialDelta = Math.round([4, 6, 10][rankTier] * socialMult);
  } else if (result.miniGameId === 'jeepney_sukli') {
    energyDelta = -meta.energyCost;
    cashDelta = [80, 130, 190][rankTier];
    socialDelta = Math.round([4, 6, 9][rankTier] * socialMult);
  } else if (result.miniGameId === 'grab_motor_dash') {
    energyDelta = -meta.energyCost;
    cashDelta = [120, 185, 260][rankTier];
    socialDelta = Math.round([4, 6, 8][rankTier] * socialMult);
  } else if (result.miniGameId === 'barista_brew') {
    energyDelta = [10, 14, 18][rankTier];
    cashDelta = [110, 165, 230][rankTier];
  } else if (result.miniGameId === 'bpo_typing') {
    energyDelta = -meta.energyCost;
    cashDelta = [140, 205, 280][rankTier];
    acadDelta = [3, 4, 6][rankTier];
  } else if (result.miniGameId === 'campus_hoops') {
    energyDelta = [8, 14, 20][rankTier];
    socialDelta = Math.round([6, 9, 12][rankTier] * socialMult);
  } else if (result.miniGameId === 'pisonet_debug') {
    energyDelta = -meta.energyCost;
    acadDelta = [5, 8, 11][rankTier];
    cashDelta = [60, 105, 150][rankTier];
  } else if (result.miniGameId === 'baywalk_photo') {
    energyDelta = [12, 18, 24][rankTier];
    cashDelta = [80, 130, 180][rankTier];
  }

  const rewardParts: string[] = [];
  if (cashDelta > 0) rewardParts.push(`+₱${cashDelta}`);
  if (energyDelta > 0) rewardParts.push(`+${energyDelta} Energy`);
  if (acadDelta > 0) rewardParts.push(`+${acadDelta} Academics`);
  if (socialDelta > 0) rewardParts.push(`+${socialDelta} Social`);

  let next: StudentProgressState = {
    ...state,
    cash: state.cash + cashDelta,
    energy: clamp(state.energy + energyDelta, 0, 100),
    academics: clamp(state.academics + acadDelta, 0, 100),
    social: clamp(state.social + socialDelta, 0, 100),
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    dailyCaps: {
      ...state.dailyCaps,
      minigamesPlayed: state.dailyCaps.minigamesPlayed + 1,
    },
    lastToast: `${meta.title} [${rankTag} · ${result.score} pts]: ${rewardParts.join(', ')}!`,
  };

  next = advanceGameTime(next, meta.hoursCost);
  return checkEndConditions(next);
}

// ==========================================
// PROGRESSIVE PHYSICAL STORY QUEST EXECUTOR
// ==========================================

export function getCurrentQuestStep(state: StudentProgressState): QuestStep | null {
  return STORY_QUESTS[state.storyIndex] ?? null;
}

export function completeCurrentQuestStep(
  state: StudentProgressState,
  currentLandmarkId: string,
  quizAnsweredCorrectly?: boolean,
  miniGameResult?: MiniGameResult
): StudentProgressState {
  if (state.outcome !== 'none') return state;
  const quest = STORY_QUESTS[state.storyIndex];
  if (!quest || quest.targetLandmarkId !== currentLandmarkId) return state;

  if (quest.requiredCash && state.cash < quest.requiredCash) {
    return {
      ...state,
      lastToast: `Need ₱${quest.requiredCash} cash for "${quest.title}". Run a side hustle first!`,
    };
  }

  const course = getCourseMeta(state.profile.course);
  const isFinalDefense = state.storyIndex === STORY_QUESTS.length - 1;

  // On Final Defense, enforce Tuition Clearance and GWA cutoff before graduating so player isn't unfairly dismissed!
  if (isFinalDefense && state.tuitionPaid < state.tuitionRequired) {
    const left = state.tuitionRequired - state.tuitionPaid;
    return {
      ...state,
      lastToast: `Registrar Hold: Pay remaining ₱${left} Tuition at U-Belt Campus before your Final Defense!`,
    };
  }
  if (isFinalDefense) {
    const currentGwa = academicsToGwa(state.academics);
    if (currentGwa > course.gwaRetentionMax) {
      return {
        ...state,
        lastToast: `Academic Hold: Attend classes to raise your GWA (${currentGwa.toFixed(2)}) to ≤ ${course.gwaRetentionMax.toFixed(2)} before Final Defense!`,
      };
    }
  }

  // Handle Sleep Quest Step specially so the player ALWAYS advances cleanly to a fresh morning (never blocked by normal-sleep hour gate)!
  if (quest.actionType === 'sleep') {
    const hoursUntilMorning =
      state.hour < 6.5 ? 6.5 - state.hour : 24 - state.hour + 6.5;
    let rested = advanceGameTime(state, hoursUntilMorning);
    if (rested.outcome !== 'none') {
      return rested;
    }
    const nextDaily = getDailyStoryForDay(rested.day);
    rested = {
      ...rested,
      energy: clamp(rested.energy + 68, 0, 100),
      storyIndex: Math.min(state.storyIndex + 1, STORY_QUESTS.length),
      completedMissions: state.completedMissions.includes(quest.id)
        ? state.completedMissions
        : [...state.completedMissions, quest.id],
      weeklyProductiveActions: rested.weeklyProductiveActions + 1,
      lastToast: `${quest.completeToast} · ${nextDaily.headline}`,
    };
    return checkEndConditions(rested);
  }

  const socialMult = state.profile.course === 'ba_comm' ? 1.25 : 1;
  const quizBonus =
    quest.actionType === 'study_quiz'
      ? quizAnsweredCorrectly
        ? 4
        : -3
      : 0;

  let next: StudentProgressState = {
    ...state,
    romance: { ...state.romance },
    completedMissions: state.completedMissions.includes(quest.id)
      ? [...state.completedMissions]
      : [...state.completedMissions, quest.id],
    deadlines: state.deadlines.map((d) =>
      quest.completeDeadlineId && d.id === quest.completeDeadlineId
        ? { ...d, completed: true }
        : { ...d }
    ),
    storyIndex: Math.min(state.storyIndex + 1, STORY_QUESTS.length),
    weeklyProductiveActions: state.weeklyProductiveActions + 1,
    quizCursor:
      quest.actionType === 'study_quiz' ? state.quizCursor + 1 : state.quizCursor,
  };

  if (quest.rewardCash) next.cash += quest.rewardCash;
  if (quest.rewardEnergy) next.energy = clamp(next.energy + quest.rewardEnergy, 0, 100);
  const totalAcad = (quest.rewardAcademics ?? 0) + quizBonus;
  if (totalAcad !== 0) next.academics = clamp(next.academics + totalAcad, 0, 100);
  if (quest.rewardSocial) {
    const sDelta =
      quest.rewardSocial > 0
        ? Math.round(quest.rewardSocial * socialMult)
        : quest.rewardSocial;
    next.social = clamp(next.social + sDelta, 0, 100);
  }
  if (quest.romanceId && quest.romanceDelta) {
    next.romance[quest.romanceId] = clamp(
      next.romance[quest.romanceId] + Math.round(quest.romanceDelta * socialMult),
      0,
      100
    );
  }
  if (quest.triggerWeather) {
    next.weather = quest.triggerWeather;
    next.weatherTimerHours = 6;
  }

  // Skill-based bonus rewards when completing a Story Quest Mini-Game!
  let miniGameBonusLabel = '';
  if (miniGameResult && miniGameResult.rank !== 'bronze') {
    const isGold = miniGameResult.rank === 'gold';
    if (miniGameResult.miniGameId === 'pack_bag') {
      const eBonus = isGold ? 8 : 4;
      const aBonus = isGold ? 4 : 2;
      next.energy = clamp(next.energy + eBonus, 0, 100);
      next.academics = clamp(next.academics + aBonus, 0, 100);
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +${eBonus} ENG, +${aBonus} Acad]`;
    } else if (miniGameResult.miniGameId === 'registrar_rush') {
      const aBonus = isGold ? 6 : 3;
      const cBonus = isGold ? 60 : 30;
      next.academics = clamp(next.academics + aBonus, 0, 100);
      next.cash += cBonus;
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +${aBonus} Acad, +₱${cBonus}]`;
    } else if (miniGameResult.miniGameId === 'tusok_grill') {
      const eBonus = isGold ? 12 : 6;
      const sBonus = isGold ? 6 : 3;
      next.energy = clamp(next.energy + eBonus, 0, 100);
      next.social = clamp(next.social + sBonus, 0, 100);
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +${eBonus} ENG, +${sBonus} Soc]`;
    } else if (miniGameResult.miniGameId === 'jeepney_sukli') {
      const cBonus = isGold ? 110 : 55;
      const sBonus = isGold ? 5 : 2;
      next.cash += cBonus;
      next.social = clamp(next.social + sBonus, 0, 100);
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +₱${cBonus} Tips, +${sBonus} Soc]`;
    } else if (
      miniGameResult.miniGameId === 'grab_motor_dash' ||
      miniGameResult.miniGameId === 'barista_brew' ||
      miniGameResult.miniGameId === 'bpo_typing'
    ) {
      const cBonus = isGold ? 130 : 65;
      const sBonus = isGold ? 5 : 3;
      next.cash += cBonus;
      next.social = clamp(next.social + sBonus, 0, 100);
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +₱${cBonus} Bonus, +${sBonus} Soc]`;
    } else if (miniGameResult.miniGameId === 'pisonet_debug') {
      const aBonus = isGold ? 6 : 3;
      const cBonus = isGold ? 80 : 40;
      next.academics = clamp(next.academics + aBonus, 0, 100);
      next.cash += cBonus;
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +${aBonus} Acad, +₱${cBonus}]`;
    } else {
      const eBonus = isGold ? 10 : 5;
      const sBonus = isGold ? 6 : 3;
      next.energy = clamp(next.energy + eBonus, 0, 100);
      next.social = clamp(next.social + sBonus, 0, 100);
      miniGameBonusLabel = ` [${miniGameResult.rank.toUpperCase()} +${eBonus} ENG, +${sBonus} Soc]`;
    }
  }

  next.lastToast =
    quest.actionType === 'study_quiz' && quizAnsweredCorrectly === false
      ? `${quest.title} finished (review missed concept!). ${quest.completeToast}`
      : `${quest.completeToast}${miniGameBonusLabel}`;

  if (quest.hoursCost > 0) {
    next = advanceGameTime(next, quest.hoursCost);
  } else {
    next = applyScholarshipCheck(next);
  }

  // Final Defense Graduation Resolution
  if (next.storyIndex >= STORY_QUESTS.length && next.outcome === 'none') {
    const finalGwa = academicsToGwa(next.academics);
    if (finalGwa <= course.gwaRetentionMax && next.tuitionPaid >= next.tuitionRequired) {
      next.outcome = 'graduated';
      next.honorsLabel = getHonorsLabel(finalGwa);
      next.outcomeReason = `You conquered Metro Manila traffic, real side hustles, exams, and bills to graduate with ${course.title} (${next.honorsLabel})!`;
    } else {
      next.outcome = 'dismissed';
      next.outcomeReason = `Your final GWA (${finalGwa.toFixed(2)}) fell below the ${course.shortCode} graduation cutoff (${course.gwaRetentionMax.toFixed(2)}).`;
    }
  }

  return checkEndConditions(next);
}

export function applyTransitRide(
  state: StudentProgressState,
  route: TransitRoute,
  playerX: number,
  playerY: number
): { state: StudentProgressState; boarded: boolean; farePhp: number; travelMinutes: number } {
  const proximity = canBoardTransitFromPosition(route, playerX, playerY);
  const trip = calculateTransitTrip(route, state.hour, state.weather);
  if (!proximity.ok) {
    return {
      state: {
        ...state,
        lastToast: `Too far from ${route.name}! Walk/drive within ${Math.round(TRANSIT_BOARDING_RADIUS_PX / 4)}m of ${proximity.nearestStopName} stop.`,
      },
      boarded: false,
      farePhp: trip.farePhp,
      travelMinutes: trip.travelMinutes,
    };
  }
  if (state.cash < trip.farePhp) {
    return {
      state: { ...state, lastToast: `Need ₱${trip.farePhp} student fare to board.` },
      boarded: false,
      farePhp: trip.farePhp,
      travelMinutes: trip.travelMinutes,
    };
  }

  let next: StudentProgressState = {
    ...state,
    cash: state.cash - trip.farePhp,
    energy: clamp(state.energy - trip.energyCost, 0, 100),
  };
  next = advanceGameTime(next, trip.travelMinutes / 60);
  return {
    state: checkEndConditions(next),
    boarded: true,
    farePhp: trip.farePhp,
    travelMinutes: trip.travelMinutes,
  };
}

export function checkEndConditions(
  state: StudentProgressState
): StudentProgressState {
  if (state.outcome !== 'none') return state;
  const gwa = academicsToGwa(state.academics);

  if (state.energy <= 0) {
    return {
      ...state,
      outcome: 'burnout',
      outcomeReason:
        'Total exhaustion! Skipping sleep and meals caught up to you—you collapsed at a Sampaloc jeepney stop and had to file a medical leave.',
    };
  }
  if (state.cash <= -350) {
    return {
      ...state,
      outcome: 'evicted',
      outcomeReason:
        'Unpaid debt and overdue Sampaloc bedspace rent forced you to pack your bags and pause college for the semester.',
    };
  }
  if (gwa >= 4.25 && state.day >= 5) {
    return {
      ...state,
      outcome: 'dismissed',
      outcomeReason: `Academic dismissal! Your GWA dropped to ${gwa.toFixed(2)} after falling behind on classes and exams.`,
    };
  }
  return state;
}

export function buildEndRunSnapshot(state: StudentProgressState): EndRunSnapshot {
  const course = getCourseMeta(state.profile.course);
  const gwa = academicsToGwa(state.academics);
  const sortedRomance = [...ROMANCE_CHARACTERS].sort(
    (a, b) => state.romance[b.id] - state.romance[a.id]
  );
  const bestRom = sortedRomance[0];
  const bestScore = state.romance[bestRom.id];
  const topRomance =
    bestScore >= 60
      ? `${bestRom.name} (Partner · ${bestScore}%)`
      : bestScore >= 35
      ? `${bestRom.name} (Close Crush · ${bestScore}%)`
      : 'Focused Solo Grind';

  return {
    outcome: state.outcome === 'none' ? 'dismissed' : state.outcome,
    reason: state.outcomeReason,
    honorsLabel: state.honorsLabel || getHonorsLabel(gwa),
    studentName: state.profile.name,
    courseTitle: course.title,
    gwa,
    cash: state.cash,
    daysSurvived: state.day,
    missionsCompleted: state.completedMissions.length,
    totalMissions: STORY_QUESTS.length,
    jobsWorked: state.jobsWorked,
    topRomance,
  };
}

export function formatManilaTime(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h24 = Math.floor(normalized);
  const mins = Math.floor((normalized - h24) * 60);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mins.toString().padStart(2, '0')} ${period}`;
}

export function getUrgentDeadlineLabel(state: StudentProgressState): string | null {
  const open = state.deadlines
    .filter((d) => !d.completed)
    .sort((a, b) => a.dueDay - b.dueDay);
  if (open.length === 0) return null;
  const next = open[0];
  const daysLeft = next.dueDay - state.day;
  if (daysLeft <= 0) return `${next.title} (DUE NOW!)`;
  return `${next.title} · ${daysLeft}d left`;
}

// Lightweight anti-tamper checksum for localStorage saves
export function computeSaveChecksum(payloadJson: string): string {
  let hash = 2166136261;
  const salt = 'manila_iskolar_fairplay_v2';
  const combined = `${salt}:${payloadJson}`;
  for (let i = 0; i < combined.length; i++) {
    hash ^= combined.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function serializeVerifiedSave(state: StudentProgressState): string {
  const normalizedState: StudentProgressState = {
    ...state,
    profile: normalizeCustomization(state.profile),
  };
  const payloadJson = JSON.stringify(normalizedState);
  const sig = computeSaveChecksum(payloadJson);
  return JSON.stringify({ v: SAVE_SCHEMA_VERSION, sig, savedAt: Date.now(), data: normalizedState });
}

/**
 * Forward- and backward-compatible verified save parser & migrator.
 * Preserves player progress across Git/PWA updates (supports v2 and v3 schemas!)
 * while still rejecting tampered localStorage edits.
 */
export function parseVerifiedSave(raw: string): StudentProgressState | null {
  try {
    const wrapper = JSON.parse(raw) as {
      v?: number;
      sig?: string;
      data?: Partial<StudentProgressState>;
    };
    if (
      !wrapper ||
      (wrapper.v !== 2 && wrapper.v !== SAVE_SCHEMA_VERSION) ||
      typeof wrapper.sig !== 'string' ||
      !wrapper.data
    ) {
      return null;
    }
    const expectedSig = computeSaveChecksum(JSON.stringify(wrapper.data));
    if (expectedSig !== wrapper.sig) {
      return null; // Reject tampered localStorage edits!
    }
    const d = wrapper.data;
    if (!d.profile || typeof d.cash !== 'number' || !d.dailyCaps) {
      return null;
    }
    const profile = normalizeCustomization(d.profile);
    const baseline = createInitialProgress(profile);
    const safeDay = Math.max(1, Math.floor(typeof d.day === 'number' ? d.day : 1));

    return {
      ...baseline,
      ...d,
      profile,
      day: safeDay,
      hour: clamp(typeof d.hour === 'number' ? d.hour : baseline.hour, 0, 23.99),
      cash: clamp(d.cash, -5000, 50000),
      energy: clamp(typeof d.energy === 'number' ? d.energy : baseline.energy, 0, 100),
      academics: clamp(typeof d.academics === 'number' ? d.academics : baseline.academics, 0, 100),
      social: clamp(typeof d.social === 'number' ? d.social : baseline.social, 0, 100),
      storyIndex: clamp(
        Math.floor(typeof d.storyIndex === 'number' ? d.storyIndex : 0),
        0,
        STORY_QUESTS.length
      ),
      romance: {
        ...baseline.romance,
        ...(d.romance ?? {}),
      },
      completedMissions: Array.isArray(d.completedMissions) ? d.completedMissions : [],
      deadlines:
        Array.isArray(d.deadlines) && d.deadlines.length > 0 ? d.deadlines : baseline.deadlines,
      dailyCaps: {
        ...createDailyCaps(safeDay),
        ...d.dailyCaps,
        minigamesPlayed:
          typeof d.dailyCaps.minigamesPlayed === 'number' ? d.dailyCaps.minigamesPlayed : 0,
        libraryStudiedToday: Boolean(d.dailyCaps.libraryStudiedToday),
        midnightJeepUsedToday: Boolean(d.dailyCaps.midnightJeepUsedToday),
        dailyStoryCompletedToday: Boolean(d.dailyCaps.dailyStoryCompletedToday),
      },
    };
  } catch {
    return null;
  }
}

export function exportSaveCode(state: StudentProgressState): string {
  const json = serializeVerifiedSave(state);
  if (typeof btoa === 'function') {
    return btoa(unescape(encodeURIComponent(json)));
  }
  return Buffer.from(json, 'utf8').toString('base64');
}

export function importSaveCode(code: string): StudentProgressState | null {
  try {
    const trimmed = code.trim();
    if (!trimmed) return null;
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(trimmed)))
        : Buffer.from(trimmed, 'base64').toString('utf8');
    return parseVerifiedSave(json);
  } catch {
    return null;
  }
}

export function saveProgressToStorage(state: StudentProgressState): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const serialized = serializeVerifiedSave(state);
    window.localStorage.setItem(SAVE_STORAGE_KEY, serialized);
    // Keep a redundant backup snapshot so updates/reloads can never corrupt player progress!
    window.localStorage.setItem(SAVE_BACKUP_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadProgressFromStorage(): StudentProgressState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) {
      const parsed = parseVerifiedSave(raw);
      if (parsed) return parsed;
    }
    // Fallback to redundant backup snapshot if primary save was interrupted
    const backup = window.localStorage.getItem(SAVE_BACKUP_KEY);
    if (backup) {
      return parseVerifiedSave(backup);
    }
    return null;
  } catch {
    return null;
  }
}
