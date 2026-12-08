import { CourseId, PhCalendarInfo, SchoolSchedulePeriod } from './types';

// Authentic Philippine Academic Year Start: Monday, August 11, 2025 (1st Semester Opening)
const BASE_YEAR = 2025;
const BASE_MONTH_INDEX = 7; // August (0-indexed)
const BASE_DAY_OF_MONTH = 11;

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

// Real Philippine National & Non-Working Holidays (MM-DD)
const PH_HOLIDAYS: Record<string, string> = {
  '08-21': 'Ninoy Aquino Day',
  '08-25': 'National Heroes Day',
  '11-01': 'All Saints’ Day (Undas)',
  '11-02': 'All Souls’ Day',
  '11-30': 'Bonifacio Day',
  '12-08': 'Feast of Immaculate Conception',
  '12-25': 'Christmas Day (Pasko)',
  '12-30': 'Rizal Day',
  '01-01': 'New Year’s Day',
  '02-25': 'EDSA People Power Anniversary',
  '04-09': 'Araw ng Kagitingan',
  '05-01': 'Labor Day',
  '06-12': 'Philippine Independence Day',
};

const COURSE_SUBJECTS: Record<
  CourseId,
  {
    morningMajor: string;
    afternoonLab: string;
    satActivity: string;
  }
> = {
  bs_cs: {
    morningMajor: 'CS 201 · Data Structures & Algorithms',
    afternoonLab: 'CS 204 · Systems & Software Lab',
    satActivity: 'NSTP / Hackathon & Org Lab',
  },
  bs_nursing: {
    morningMajor: 'NUR 201 · Anatomy & Pharmacology',
    afternoonLab: 'NUR 205 · Clinical Skills RLE Lab',
    satActivity: 'NSTP / Community Health Duty',
  },
  bs_accountancy: {
    morningMajor: 'ACC 201 · Financial Accounting & Reporting',
    afternoonLab: 'ACC 206 · Auditing & Tax Practice',
    satActivity: 'NSTP / CPA Mock Board Review',
  },
  ba_comm: {
    morningMajor: 'COM 201 · Media Ethics & Journalism',
    afternoonLab: 'COM 204 · Broadcast & Prod Studio',
    satActivity: 'NSTP / Campus Paper & Org Meet',
  },
};

export interface TimetableSlot {
  timeRange: string;
  startHour: number;
  endHour: number;
  label: string;
  room: string;
  kind: SchoolSchedulePeriod['kind'];
}

export function getCourseWeekdayTimetable(courseId: CourseId): TimetableSlot[] {
  const subj = COURSE_SUBJECTS[courseId] ?? COURSE_SUBJECTS.bs_cs;
  return [
    {
      timeRange: '7:00 – 8:30 AM',
      startHour: 7,
      endHour: 8.5,
      label: 'Flag Ceremony & Morning Prep',
      room: 'Campus Courtyard',
      kind: 'prep',
    },
    {
      timeRange: '8:30 – 11:30 AM',
      startHour: 8.5,
      endHour: 11.5,
      label: subj.morningMajor,
      room: 'Room 201 (Lecture Hall)',
      kind: 'class',
    },
    {
      timeRange: '11:30 AM – 1:00 PM',
      startHour: 11.5,
      endHour: 13,
      label: 'Lunch Break (Canteen / Karinderya)',
      room: 'School Canteen',
      kind: 'lunch',
    },
    {
      timeRange: '1:00 – 4:00 PM',
      startHour: 13,
      endHour: 16,
      label: subj.afternoonLab,
      room: 'Room 201 / Computer Lab',
      kind: 'class',
    },
    {
      timeRange: '4:00 – 6:00 PM',
      startHour: 16,
      endHour: 18,
      label: 'Library Study / Org & Registrar',
      room: 'Library & Registrar',
      kind: 'study',
    },
    {
      timeRange: '6:00 – 9:00 PM',
      startHour: 18,
      endHour: 21,
      label: 'Dismissal · Commute / Side Hustle',
      room: 'Metro Manila',
      kind: 'hustle',
    },
    {
      timeRange: '9:00 PM – 6:30 AM',
      startHour: 21,
      endHour: 24,
      label: 'Dorm Curfew & Rest',
      room: 'Sampaloc Bedspace',
      kind: 'curfew',
    },
  ];
}

export function getAcademicTermLabel(day: number): string {
  const safeDay = Math.max(1, Math.floor(day));
  const weekNum = Math.floor((safeDay - 1) / 7) + 1;
  if (safeDay <= 13) return `1st Sem · Week ${weekNum}`;
  if (safeDay <= 17) return `Midterms Week (Wk ${weekNum})`;
  if (safeDay <= 25) return `1st Sem · Week ${weekNum}`;
  return `Finals & Defense (Wk ${weekNum})`;
}

/**
 * Pure deterministic Philippine calendar & daily school schedule resolver (unit-tested!).
 * Day 1 = Monday, Aug 11, 2025 (Philippine College Academic Opening).
 */
export function getPhCalendarInfo(
  day: number,
  hour: number,
  courseId: CourseId
): PhCalendarInfo {
  const safeDay = Math.max(1, Math.floor(day));
  const date = new Date(Date.UTC(BASE_YEAR, BASE_MONTH_INDEX, BASE_DAY_OF_MONTH + (safeDay - 1)));
  const year = date.getUTCFullYear();
  const monthIdx = date.getUTCMonth();
  const dayOfMonth = date.getUTCDate();
  const weekdayIdx = date.getUTCDay(); // 0=Sun..6=Sat

  const mm = String(monthIdx + 1).padStart(2, '0');
  const dd = String(dayOfMonth).padStart(2, '0');
  const holidayName = PH_HOLIDAYS[`${mm}-${dd}`] ?? null;

  const isSunday = weekdayIdx === 0;
  const isSaturday = weekdayIdx === 6;
  const isSchoolDay = !isSunday && !holidayName;
  const weekdayShort = WEEKDAY_SHORT[weekdayIdx];
  const weekdayFull = WEEKDAY_FULL[weekdayIdx];
  const dateShort = `${MONTH_SHORT[monthIdx]} ${dayOfMonth}`;
  const fullDateLabel = `${weekdayShort}, ${dateShort}, ${year}`;
  const termLabel = getAcademicTermLabel(safeDay);

  const h = ((hour % 24) + 24) % 24;
  const subj = COURSE_SUBJECTS[courseId] ?? COURSE_SUBJECTS.bs_cs;

  let period: SchoolSchedulePeriod;

  if (holidayName) {
    period = {
      label: `Walang Pasok · ${holidayName}`,
      shortLabel: 'PH Holiday',
      room: 'Free Day / Hustle',
      kind: 'holiday',
      isClassActive: false,
    };
  } else if (isSunday) {
    period = {
      label: 'Sunday Rest · Family & Review Day',
      shortLabel: 'Sunday (No Class)',
      room: 'Dorm / Luneta',
      kind: 'weekend',
      isClassActive: false,
    };
  } else if (isSaturday) {
    if (h >= 8 && h < 12.5) {
      period = {
        label: subj.satActivity,
        shortLabel: 'Sat NSTP / Lab',
        room: 'Campus Courtyard',
        kind: 'class',
        isClassActive: true,
      };
    } else if (h >= 12.5 && h < 21) {
      period = {
        label: 'Saturday Free · Side Hustles & Dates',
        shortLabel: 'Sat Free Time',
        room: 'Metro Manila',
        kind: 'hustle',
        isClassActive: false,
      };
    } else {
      period = {
        label: 'Dorm Rest & Prep',
        shortLabel: 'Dorm Curfew',
        room: 'Sampaloc Bedspace',
        kind: 'curfew',
        isClassActive: false,
      };
    }
  } else {
    // Monday to Friday real Philippine university schedule!
    if (h >= 6 && h < 8.5) {
      period = {
        label: 'Flag Ceremony & Morning Prep',
        shortLabel: 'Morning Prep',
        room: 'Campus Courtyard',
        kind: 'prep',
        isClassActive: false,
      };
    } else if (h >= 8.5 && h < 11.5) {
      period = {
        label: subj.morningMajor,
        shortLabel: 'AM Major Class',
        room: 'Room 201',
        kind: 'class',
        isClassActive: true,
      };
    } else if (h >= 11.5 && h < 13) {
      period = {
        label: 'Lunch Break · Canteen & Karinderya',
        shortLabel: 'Lunch Break',
        room: 'School Canteen',
        kind: 'lunch',
        isClassActive: false,
      };
    } else if (h >= 13 && h < 16) {
      period = {
        label: subj.afternoonLab,
        shortLabel: 'PM Lab / Class',
        room: 'Room 201 / Lab',
        kind: 'class',
        isClassActive: true,
      };
    } else if (h >= 16 && h < 18) {
      period = {
        label: 'Library Study / Registrar / Org',
        shortLabel: 'Study / Org',
        room: 'Library & Registrar',
        kind: 'study',
        isClassActive: false,
      };
    } else if (h >= 18 && h < 21) {
      period = {
        label: 'Dismissal · Commute & Side Hustles',
        shortLabel: 'Dismissal',
        room: 'Metro Manila',
        kind: 'hustle',
        isClassActive: false,
      };
    } else {
      period = {
        label: 'Dorm Curfew · Sleep for Tomorrow',
        shortLabel: 'Dorm Curfew',
        room: 'Sampaloc Bedspace',
        kind: 'curfew',
        isClassActive: false,
      };
    }
  }

  return {
    day: safeDay,
    year,
    monthShort: MONTH_SHORT[monthIdx],
    dayOfMonth,
    weekdayIndex: weekdayIdx,
    weekdayShort,
    weekdayFull,
    dateShort,
    fullDateLabel,
    termLabel,
    holidayName,
    isWeekend: isSunday || isSaturday,
    isSunday,
    isSchoolDay,
    period,
  };
}
