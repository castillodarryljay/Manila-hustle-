import {
  CharacterCustomization,
  ChoiceEffect,
  DeadlineItem,
  EndRunSnapshot,
  PartTimeJob,
  RoadCorridorId,
  StudentProgressState,
  TrafficCongestionMap,
  TransitRoute,
  WeatherType,
} from './types';
import {
  getBackgroundMeta,
  getCourseMeta,
  ROMANCE_CHARACTERS,
  STORY_MISSIONS,
} from './storyData';

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  name: 'Miguel',
  skinTone: '#d9a072',
  hairColor: '#1f1b18',
  outfitColor: '#1d4ed8',
  background: 'working_scholar',
  course: 'bs_cs',
};

export const SAVE_STORAGE_KEY = 'manila_8bit_save_v1';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Converts 0..100 academic mastery score to authentic Philippine college GWA (1.00 = highest, 5.00 = failing).
 * 95..100 => 1.00..1.25 (Summa/Magna Cum Laude range)
 * 75 => 1.75 (Dean's List / Scholar safe)
 * 55 => 2.50 (Solid passing)
 * 40 => 3.00 (Minimum passing)
 * <40 => 3.25..5.00 (Academic probation / dismissal risk)
 */
export function academicsToGwa(academics: number): number {
  const a = clamp(academics, 0, 100);
  let gwa: number;
  if (a >= 40) {
    // 40 -> 3.00, 100 -> 1.00
    gwa = 3.0 - ((a - 40) / 60) * 2.0;
  } else {
    // 0 -> 5.00, 40 -> 3.00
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
    eventsResolved: 0,
    romance: {
      maya: 15,
      kenji: 12,
      trixie: 12,
    },
    weather: 'clear',
    weatherTimerHours: 9,
    activeEventIdsSeen: [],
    deadlines,
    lastToast: 'Day 1 in Sampaloc! Check España Blvd for your SHS CET mission.',
    outcome: 'none',
    outcomeReason: '',
    honorsLabel: '',
  };
}

/**
 * Computes real-time Metro Manila congestion (0 = free flowing, 1 = severe EDSA gridlock)
 * driven by time of day (AM/PM rush hours), weather (Habagat/Typhoon), and specific road artery.
 */
export function computeMetroCongestion(
  hour: number,
  weather: WeatherType
): TrafficCongestionMap {
  const h = ((hour % 24) + 24) % 24;
  // Morning rush peaks around 8:00 AM, evening rush peaks around 18:30 PM (6:30 PM)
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
): { farePhp: number; travelMinutes: number; congestion: number } {
  const map = computeMetroCongestion(hour, weather);
  const corridorCongestion = map[route.corridor];
  // LRT-1 runs elevated above street traffic, so congestion barely slows it!
  const trafficMultiplier =
    route.mode === 'lrt1'
      ? 1 + corridorCongestion * 0.15
      : 1 + corridorCongestion * 1.25;
  const travelMinutes = Math.round(route.baseMinutes * trafficMultiplier);
  // Tricycles charge slight rain surcharge during typhoons; Jeepney/LRT stay regulated student fare
  const farePhp =
    route.mode === 'tricycle' && weather === 'typhoon'
      ? route.fareStudent + 15
      : route.fareStudent;
  return { farePhp, travelMinutes, congestion: corridorCongestion };
}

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
  const missionsRequired = STORY_MISSIONS.length;
  const missionsCompleted = state.completedMissions.length;
  const missionsOk = missionsCompleted >= missionsRequired - 1; // Ready for final defense or completed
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
      `Unpaid tuition balance: ₱${state.tuitionRequired - state.tuitionPaid}`
    );
  }
  if (missionsCompleted < missionsRequired) {
    reasons.push(
      `Story milestones: ${missionsCompleted}/${missionsRequired} complete`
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
  // Deterministic cycle with realistic Philippine monsoon/typhoon arcs
  const roll = Math.abs(Math.sin(day * 12.9898 + seed * 78.233)) % 1;
  if (current === 'typhoon') return 'habagat_rain';
  if (current === 'habagat_rain') return roll < 0.35 ? 'typhoon' : 'overcast';
  if (current === 'overcast') return roll < 0.55 ? 'habagat_rain' : 'clear';
  // From clear
  if (roll < 0.45) return 'clear';
  if (roll < 0.82) return 'overcast';
  return 'habagat_rain';
}

export function advanceGameTime(
  state: StudentProgressState,
  deltaHours: number
): StudentProgressState {
  if (state.outcome !== 'none' || deltaHours <= 0) return state;

  let next = { ...state, deadlines: state.deadlines.map((d) => ({ ...d })) };
  const bg = getBackgroundMeta(next.profile.background);

  next.hour += deltaHours;
  next.weatherTimerHours -= deltaHours;

  while (next.hour >= 24) {
    next.hour -= 24;
    next.day += 1;

    // Weekly allowance & rent billing every 7 days
    if (next.day % 7 === 0) {
      next.cash += bg.weeklyAllowance;
      // If rent wasn't pre-paid, auto-bill or trigger late warning
      if (next.rentPaidThroughDay < next.day) {
        if (next.cash >= bg.weeklyRent) {
          next.cash -= bg.weeklyRent;
          next.rentPaidThroughDay = next.day;
          next.lastToast = `Week ${Math.floor(next.day / 7)} allowance +₱${bg.weeklyAllowance}, dorm rent -₱${bg.weeklyRent} paid.`;
        } else {
          next.cash -= bg.weeklyRent;
          next.social = clamp(next.social - 10, 0, 100);
          next.lastToast = `Overdue dorm rent! Cash is negative (₱${next.cash}). Work a shift immediately!`;
        }
      } else {
        next.lastToast = `Weekly family allowance arrived: +₱${bg.weeklyAllowance}!`;
      }
      const rentDl = next.deadlines.find((d) => d.category === 'rent');
      if (rentDl) {
        rentDl.dueDay = next.day + 7;
        rentDl.title = `Sampaloc Bedspace Rent (Week ${Math.floor(next.day / 7) + 1})`;
        rentDl.completed = false;
      }
    }

    // Small daily academic decay if student neglects classes for days
    next.academics = clamp(next.academics - 1.2, 0, 100);
  }

  if (next.weatherTimerHours <= 0) {
    next.weather = getNextWeather(next.weather, next.day, next.hour);
    next.weatherTimerHours = next.weather === 'typhoon' ? 5 : 8;
  }

  return checkEndConditions(next);
}

export function applyChoiceEffect(
  state: StudentProgressState,
  effect: ChoiceEffect,
  missionIdCompleted?: string,
  toastOverride?: string
): StudentProgressState {
  if (state.outcome !== 'none') return state;

  const course = getCourseMeta(state.profile.course);
  const socialBonusMult = state.profile.course === 'ba_comm' ? 1.25 : 1;

  let next: StudentProgressState = {
    ...state,
    romance: { ...state.romance },
    completedMissions: [...state.completedMissions],
    deadlines: state.deadlines.map((d) => ({ ...d })),
  };

  if (effect.cash) next.cash += effect.cash;
  if (effect.energy) next.energy = clamp(next.energy + effect.energy, 0, 100);
  if (effect.academics) {
    next.academics = clamp(next.academics + effect.academics, 0, 100);
  }
  if (effect.social) {
    const delta =
      effect.social > 0 ? Math.round(effect.social * socialBonusMult) : effect.social;
    next.social = clamp(next.social + delta, 0, 100);
  }
  if (effect.romanceId && effect.romanceDelta) {
    const rDelta = Math.round(effect.romanceDelta * socialBonusMult);
    next.romance[effect.romanceId] = clamp(
      next.romance[effect.romanceId] + rDelta,
      0,
      100
    );
  }
  if (effect.payTuition) {
    const payAmt = Math.min(effect.payTuition, next.tuitionRequired - next.tuitionPaid);
    if (payAmt > 0 && next.cash >= payAmt) {
      next.cash -= payAmt;
      next.tuitionPaid += payAmt;
      if (next.tuitionPaid >= next.tuitionRequired) {
        const dl = next.deadlines.find((d) => d.id === 'dl_tuition');
        if (dl) dl.completed = true;
      }
    }
  }
  if (effect.payRent) {
    const bg = getBackgroundMeta(next.profile.background);
    if (next.cash >= bg.weeklyRent) {
      next.cash -= bg.weeklyRent;
      next.rentPaidThroughDay = Math.max(next.rentPaidThroughDay, next.day) + 7;
      const dl = next.deadlines.find((d) => d.category === 'rent');
      if (dl) dl.completed = true;
    }
  }
  if (effect.completeDeadlineId) {
    const dl = next.deadlines.find((d) => d.id === effect.completeDeadlineId);
    if (dl) dl.completed = true;
  }
  if (effect.triggerWeather) {
    next.weather = effect.triggerWeather;
    next.weatherTimerHours = 6;
  }
  if (missionIdCompleted && !next.completedMissions.includes(missionIdCompleted)) {
    next.completedMissions.push(missionIdCompleted);
  }
  if (effect.advanceStory) {
    next.storyIndex = Math.min(next.storyIndex + 1, STORY_MISSIONS.length);
  }
  if (toastOverride) {
    next.lastToast = toastOverride;
  }

  // Advance clock if hours cost specified
  if (effect.hours && effect.hours > 0) {
    next = advanceGameTime(next, effect.hours);
  }

  // Scholarship tuition waiver check for Working Scholars maintaining top GWA!
  const bg = getBackgroundMeta(next.profile.background);
  const gwa = academicsToGwa(next.academics);
  if (
    bg.scholarshipGwaCap !== null &&
    gwa > bg.scholarshipGwaCap &&
    next.tuitionRequired === bg.tuitionPerSem
  ) {
    // Lost scholarship discount -> tuition increases by ₱600
    next.tuitionRequired = bg.tuitionPerSem + 600;
    next.lastToast = `GWA slipped past ${bg.scholarshipGwaCap.toFixed(2)}! Scholarship warning: tuition increased.`;
  }

  // If final thesis mission completed, check graduation!
  if (next.storyIndex >= STORY_MISSIONS.length && next.outcome === 'none') {
    const finalGwa = academicsToGwa(next.academics);
    if (finalGwa <= course.gwaRetentionMax && next.tuitionPaid >= next.tuitionRequired) {
      next.outcome = 'graduated';
      next.honorsLabel = getHonorsLabel(finalGwa);
      next.outcomeReason = `You conquered Metro Manila traffic, typhoons, and broke-student bills to graduate with ${course.title} (${next.honorsLabel})!`;
    } else if (next.tuitionPaid < next.tuitionRequired) {
      // Allow player to go earn remaining tuition and come back!
      next.storyIndex = STORY_MISSIONS.length - 1;
      next.completedMissions = next.completedMissions.filter(
        (id) => id !== STORY_MISSIONS[STORY_MISSIONS.length - 1].id
      );
      next.lastToast = `Thesis approved, but Registrar requires ₱${next.tuitionRequired - next.tuitionPaid} remaining tuition before releasing your diploma!`;
    } else {
      next.outcome = 'dismissed';
      next.outcomeReason = `Your final GWA (${finalGwa.toFixed(2)}) fell below the ${course.shortCode} graduation cutoff (${course.gwaRetentionMax.toFixed(2)}).`;
    }
  }

  return checkEndConditions(next);
}

export function performPartTimeJob(
  state: StudentProgressState,
  job: PartTimeJob
): StudentProgressState {
  if (state.outcome !== 'none') return state;
  const isCourseBonus = job.preferredCourse === state.profile.course;
  const totalPay = job.payPhp + (isCourseBonus ? job.bonusPhp : 0);

  let next = applyChoiceEffect(
    state,
    {
      cash: totalPay,
      energy: -job.energyCost,
      academics: job.academicDelta,
      social: job.socialDelta,
      hours: job.hoursCost,
    },
    undefined,
    `Finished ${job.title}: +₱${totalPay}${isCourseBonus ? ' (Course Bonus!)' : ''}`
  );
  next = { ...next, jobsWorked: next.jobsWorked + 1 };
  return checkEndConditions(next);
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
        'Total exhaustion! Skipping sleep and meals caught up to you—you collapsed at a Sampaloc jeepney stop and had to file a medical leave of absence.',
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
    totalMissions: STORY_MISSIONS.length,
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

export function saveProgressToStorage(state: StudentProgressState): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadProgressFromStorage(): StudentProgressState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentProgressState;
    if (!parsed || !parsed.profile || typeof parsed.cash !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
