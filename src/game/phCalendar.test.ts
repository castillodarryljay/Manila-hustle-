import test from 'node:test';
import assert from 'node:assert/strict';
import { getCourseWeekdayTimetable, getPhCalendarInfo } from './phCalendar';
import {
  attendClassWithQuiz,
  canAttendClass,
  canEatCanteenMeal,
  canLibraryStudy,
  createInitialProgress,
  eatCampusCanteenMeal,
  studyAtCampusLibrary,
} from './simulation';

test('Philippine academic calendar starts Monday Aug 11, 2025 with real PH National Holidays & weekends', () => {
  const day1 = getPhCalendarInfo(1, 9.0, 'bs_cs');
  assert.equal(day1.fullDateLabel, 'Mon, Aug 11, 2025');
  assert.equal(day1.isSchoolDay, true);
  assert.equal(day1.period.isClassActive, true);
  assert.ok(day1.period.label.includes('CS 201'));

  // Day 6 = Saturday, Aug 16, 2025 -> NSTP / Lab
  const sat = getPhCalendarInfo(6, 9.5, 'bs_nursing');
  assert.equal(sat.weekdayShort, 'Sat');
  assert.equal(sat.isWeekend, true);
  assert.equal(sat.isSchoolDay, true);
  assert.equal(sat.period.isClassActive, true);

  // Day 7 = Sunday, Aug 17, 2025 -> Walang Pasok
  const sun = getPhCalendarInfo(7, 10.0, 'bs_cs');
  assert.equal(sun.weekdayShort, 'Sun');
  assert.equal(sun.isSunday, true);
  assert.equal(sun.isSchoolDay, false);

  // Day 11 = Thursday, Aug 21, 2025 -> Ninoy Aquino Day
  const ninoy = getPhCalendarInfo(11, 10.0, 'bs_accountancy');
  assert.equal(ninoy.dateShort, 'Aug 21');
  assert.equal(ninoy.holidayName, 'Ninoy Aquino Day');
  assert.equal(ninoy.isSchoolDay, false);

  // Day 15 = Monday, Aug 25, 2025 -> National Heroes Day
  const heroes = getPhCalendarInfo(15, 10.0, 'ba_comm');
  assert.equal(heroes.dateShort, 'Aug 25');
  assert.equal(heroes.holidayName, 'National Heroes Day');
  assert.equal(heroes.isSchoolDay, false);
});

test('canAttendClass enforces Philippine holidays & Sundays while Library & Canteen stay accessible', () => {
  const base = createInitialProgress();

  // Sunday (Day 7) blocks regular class
  const sundayState = { ...base, day: 7, hour: 10 };
  const sunCheck = canAttendClass(sundayState);
  assert.equal(sunCheck.ok, false);
  assert.ok(sunCheck.reason?.includes('Sunday'));

  // Ninoy Aquino Day (Day 11, Aug 21) blocks regular class
  const holidayState = { ...base, day: 11, hour: 10 };
  const holCheck = canAttendClass(holidayState);
  assert.equal(holCheck.ok, false);
  assert.ok(holCheck.reason?.includes('Ninoy Aquino Day'));

  // Library study and ₱55 Canteen still work cleanly on holidays (with daily caps!)
  assert.equal(canLibraryStudy(holidayState).ok, true);
  const studied = studyAtCampusLibrary(holidayState);
  assert.equal(studied.academics, holidayState.academics + 6);
  assert.equal(studied.dailyCaps.libraryStudiedToday, true);
  assert.equal(canLibraryStudy(studied).ok, false);

  assert.equal(canEatCanteenMeal(studied).ok, true);
  const ate = eatCampusCanteenMeal(studied);
  assert.equal(ate.cash, studied.cash - 55);
  assert.equal(ate.dailyCaps.mealsEaten, 1);
});

test('attending class during scheduled PH weekday class slot grants +2 On-Time Bonus', () => {
  const base = createInitialProgress();
  const offSlot = { ...base, day: 1, hour: 7.5 }; // Morning Prep
  const onSlot = { ...base, day: 1, hour: 9.0 }; // AM Major Class

  const offRes = attendClassWithQuiz(offSlot, 'ubelt_campus', true);
  const onRes = attendClassWithQuiz(onSlot, 'ubelt_campus', true);

  assert.equal(offRes.academics - offSlot.academics, 11);
  assert.equal(onRes.academics - onSlot.academics, 13);
});

test('course weekday timetables exist for all four university courses', () => {
  for (const id of ['bs_cs', 'bs_nursing', 'bs_accountancy', 'ba_comm'] as const) {
    const slots = getCourseWeekdayTimetable(id);
    assert.ok(slots.length >= 6);
    assert.ok(slots.some((s) => s.kind === 'class'));
  }
});
