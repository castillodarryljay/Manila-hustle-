import test from 'node:test';
import assert from 'node:assert/strict';
import {
  academicsToGwa,
  advanceGameTime,
  applyTransitRide,
  attendClassWithQuiz,
  calculateTransitTrip,
  canAttendClass,
  canBoardTransitFromPosition,
  canPayRentAtDorm,
  canSleepAtDorm,
  canStartSideHustle,
  completeActiveSideHustle,
  completeCurrentQuestStep,
  computeMetroCongestion,
  createInitialProgress,
  DAILY_LIMITS,
  evaluateGraduationEligibility,
  parseVerifiedSave,
  payRentAtDorm,
  payTuitionAtCampus,
  serializeVerifiedSave,
  sleepAtDorm,
  startSideHustle,
} from './simulation';
import { PART_TIME_JOBS, STORY_QUESTS } from './storyData';
import {
  getLandmarkById,
  isWorldPointSolid,
  PLAYER_SPAWN,
  TRANSIT_ROUTES,
} from './manilaMap';

test('academicsToGwa maps Philippine college grading scale accurately', () => {
  assert.equal(academicsToGwa(100), 1.0);
  assert.equal(academicsToGwa(70), 2.0);
  assert.equal(academicsToGwa(40), 3.0);
  assert.equal(academicsToGwa(0), 5.0);
});

test('character customization adapts starting cash, tuition, and academic traits', () => {
  const scholar = createInitialProgress({
    name: 'Althea',
    skinTone: '#d9a072',
    hairColor: '#1f1b18',
    outfitColor: '#1d4ed8',
    background: 'working_scholar',
    course: 'bs_cs',
  });
  const commuter = createInitialProgress({
    name: 'Carlo',
    skinTone: '#c68642',
    hairColor: '#111827',
    outfitColor: '#b91c1c',
    background: 'commuter_middle',
    course: 'bs_accountancy',
  });

  assert.equal(scholar.cash, 480);
  assert.equal(scholar.tuitionRequired, 800);
  assert.equal(commuter.cash, 1150);
  assert.equal(commuter.tuitionRequired, 2600);
  assert.ok(scholar.academics > commuter.academics);
});

test('dynamic Metro Manila traffic spikes during rush hour and typhoon conditions', () => {
  const midnightClear = computeMetroCongestion(2, 'clear');
  const eveningRushClear = computeMetroCongestion(18.5, 'clear');
  const eveningRushTyphoon = computeMetroCongestion(18.5, 'typhoon');

  assert.ok(eveningRushClear.edsa > midnightClear.edsa + 0.3);
  assert.ok(eveningRushTyphoon.espana > eveningRushClear.espana);
  assert.ok(eveningRushTyphoon.edsa > 0.85);
});

test('LRT-1 transit avoids heavy street congestion compared to EDSA jeepney', () => {
  const lrt = TRANSIT_ROUTES.find((r) => r.mode === 'lrt1')!;
  const edsaJeep = TRANSIT_ROUTES.find((r) => r.id === 'jeep_edsa_makati')!;

  const lrtTrip = calculateTransitTrip(lrt, 18.5, 'typhoon');
  const edsaTrip = calculateTransitTrip(edsaJeep, 18.5, 'typhoon');

  assert.ok(lrtTrip.travelMinutes < edsaTrip.travelMinutes);
  assert.equal(lrtTrip.farePhp, 20);
});

test('ANTI-CHEAT: transit boarding requires physical proximity to a route stop (no global teleport)', () => {
  const start = createInitialProgress();
  const lrt = TRANSIT_ROUTES.find((r) => r.mode === 'lrt1')!;
  const espanaJeep = TRANSIT_ROUTES.find((r) => r.id === 'jeep_espana_taft')!;

  // Standing outside Sampaloc Dorm: near España Jeepney, far from LRT-1!
  const nearEspana = canBoardTransitFromPosition(espanaJeep, PLAYER_SPAWN.x, PLAYER_SPAWN.y);
  const farLrt = canBoardTransitFromPosition(lrt, PLAYER_SPAWN.x, PLAYER_SPAWN.y);

  assert.equal(nearEspana.ok, true);
  assert.equal(farLrt.ok, false);

  const blockedRide = applyTransitRide(start, lrt, PLAYER_SPAWN.x, PLAYER_SPAWN.y);
  assert.equal(blockedRide.boarded, false);
  assert.equal(blockedRide.state.cash, start.cash);

  const validRide = applyTransitRide(start, espanaJeep, PLAYER_SPAWN.x, PLAYER_SPAWN.y);
  assert.equal(validRide.boarded, true);
  assert.ok(validRide.state.cash < start.cash);
});

test('ANTI-CHEAT: side hustles require physical cross-city delivery, award Grab Moto bonus, and enforce daily cap', () => {
  assert.ok(PART_TIME_JOBS.length >= 10, `Expected >= 10 side hustles, got ${PART_TIME_JOBS.length}`);
  assert.ok(STORY_QUESTS.length >= 26, `Expected >= 26 story quests, got ${STORY_QUESTS.length}`);

  let state = createInitialProgress({
    name: 'Miguel',
    skinTone: '#d9a072',
    hairColor: '#1f1b18',
    outfitColor: '#1d4ed8',
    background: 'working_scholar',
    course: 'bs_cs',
  });
  const grabJob = PART_TIME_JOBS.find((j) => j.id === 'job_grab_food_espana')!;
  assert.equal(grabJob.recommendedVehicle, 'motorbike');

  // Cannot start hustle while standing at the wrong landmark
  const wrongStart = startSideHustle(state, grabJob, 'ubelt_campus');
  assert.equal(wrongStart.activeHustle, null);

  // Start Grab Food Motor Express at Sampaloc Dorm -> must physically deliver to U-Belt Campus!
  state = startSideHustle(state, grabJob, 'sampaloc_dorm');
  assert.ok(state.activeHustle !== null);
  assert.equal(state.cash, 480);

  // Cannot deliver at wrong landmark
  const wrongDrop = completeActiveSideHustle(state, 'sampaloc_dorm', 'motorbike');
  assert.ok(wrongDrop.activeHustle !== null);
  assert.equal(wrongDrop.cash, 480);

  // Deliver at U-Belt Campus ON Grab Motorbike -> paid base + Grab Moto vehicle bonus!
  state = completeActiveSideHustle(state, 'ubelt_campus', 'motorbike');
  assert.equal(state.activeHustle, null);
  assert.equal(state.cash, 480 + grabJob.payPhp + (grabJob.vehicleBonusPhp ?? 100));
  assert.ok(state.lastToast.includes('Grab Moto'));
  assert.equal(state.jobsWorked, 1);
  assert.equal(state.dailyCaps.hustlesCompleted, 1);

  // Fill remaining daily hustles up to DAILY_LIMITS.hustles -> next attempt is BLOCKED!
  const rectoJob = PART_TIME_JOBS.find((j) => j.id === 'job_recto_tutor')!;
  for (let i = 1; i < DAILY_LIMITS.hustles; i++) {
    state = { ...state, energy: 95 };
    state = startSideHustle(state, rectoJob, 'recto_hub');
    state = completeActiveSideHustle(state, 'ubelt_campus');
  }
  assert.equal(state.dailyCaps.hustlesCompleted, DAILY_LIMITS.hustles);

  const overCapAttempt = canStartSideHustle({ ...state, energy: 95 }, rectoJob);
  assert.equal(overCapAttempt.ok, false);
});

test('ANTI-CHEAT: classes enforce school hours (7AM-8PM), daily cap, and quiz accuracy rewards', () => {
  let state = createInitialProgress();
  // Nighttime at 10 PM -> blocked!
  assert.equal(canAttendClass({ ...state, hour: 22 }).ok, false);

  // Attend Class 1 at 7:30 AM (Morning Prep, Correct Answer -> +11 Academics, advances to 9:30 AM)
  const beforeAcad = state.academics;
  state = attendClassWithQuiz(state, 'ubelt_campus', true);
  assert.equal(state.academics, Math.min(100, beforeAcad + 11));
  assert.equal(state.dailyCaps.classesAttended, 1);

  // Attend Class 2 at 9:30 AM (Active AM Major Class block, Wrong Answer -> +5 + 2 On-Time Bonus = +7)
  const afterClass1 = state.academics;
  state = attendClassWithQuiz(state, 'ubelt_campus', false);
  assert.equal(state.academics, Math.min(100, afterClass1 + 7));
  assert.equal(state.dailyCaps.classesAttended, 2);

  // Fill remaining classes up to DAILY_LIMITS.classes -> next class on same day is BLOCKED!
  while (state.dailyCaps.classesAttended < DAILY_LIMITS.classes) {
    state = attendClassWithQuiz({ ...state, energy: 95, hour: 13 }, 'ubelt_campus', true);
  }
  assert.equal(canAttendClass({ ...state, energy: 95, hour: 15 }).ok, false);
});

test('ANTI-CHEAT: cannot spam sleep on morning to farm free weekly allowance', () => {
  let state = createInitialProgress();
  // Advance past quest 1 so we test normal sleep rule at 7:30 AM with 92 Energy
  state = { ...state, storyIndex: 1, energy: 92, hour: 8 };
  assert.equal(canSleepAtDorm(state).ok, false);

  // Sleeping through 7 days without productive actions WITHHOLDS weekly allowance!
  const idleStart = { ...state, cash: 500, weeklyProductiveActions: 0 };
  const afterIdleWeek = advanceGameTime(idleStart, 24 * 6.5);
  assert.equal(afterIdleWeek.day, 7);
  // No +350 allowance, only -250 rent!
  assert.equal(afterIdleWeek.cash, 250);

  // Active student (weeklyProductiveActions >= 2) DOES receive allowance (+350 - 250 = +100 net)
  const activeStart = { ...state, cash: 500, weeklyProductiveActions: 3 };
  const afterActiveWeek = advanceGameTime(activeStart, 24 * 6.5);
  assert.equal(afterActiveWeek.day, 7);
  assert.equal(afterActiveWeek.cash, 600);
});

test('ANTI-CHEAT: tuition and rent can ONLY be paid in person at Campus / Dorm', () => {
  const state = { ...createInitialProgress(), cash: 1000 };

  // Trying to pay tuition from Sampaloc Dorm does nothing!
  const remoteTuition = payTuitionAtCampus(state, 'sampaloc_dorm', 400);
  assert.equal(remoteTuition.tuitionPaid, 0);

  // Paying in person at U-Belt Campus succeeds!
  const inPersonTuition = payTuitionAtCampus(state, 'ubelt_campus', 400);
  assert.equal(inPersonTuition.tuitionPaid, 400);
  assert.equal(inPersonTuition.cash, 600);

  // Trying to pay rent from U-Belt Campus does nothing!
  const remoteRent = payRentAtDorm(state, 'ubelt_campus');
  assert.equal(remoteRent.rentPaidThroughDay, 0);

  // Paying in person at Sampaloc Dorm succeeds!
  const inPersonRent = payRentAtDorm(state, 'sampaloc_dorm');
  assert.equal(inPersonRent.rentPaidThroughDay, 8);
});

test('ANTI-CHEAT: tampered localStorage save JSON fails integrity checksum', () => {
  const state = createInitialProgress();
  const serialized = serializeVerifiedSave(state);
  const validLoad = parseVerifiedSave(serialized);
  assert.ok(validLoad !== null);
  assert.equal(validLoad?.cash, state.cash);

  // Player attempts to hack cash from 480 to 99999 in localStorage
  const tampered = serialized.replace('"cash":480', '"cash":99999');
  assert.equal(parseVerifiedSave(tampered), null);
});

test('progressive story quest chain advances step-by-step and enforces final tuition & GWA for graduation', () => {
  let state = createInitialProgress();

  // Step 1: Wake up at Sampaloc Dorm (cannot complete at wrong landmark)
  assert.equal(completeCurrentQuestStep(state, 'ubelt_campus').storyIndex, 0);
  state = completeCurrentQuestStep(state, 'sampaloc_dorm');
  assert.equal(state.storyIndex, 1);

  // Step 2: Commute to U-Belt Campus
  state = completeCurrentQuestStep(state, 'ubelt_campus');
  assert.equal(state.storyIndex, 2);

  // Fast-forward to Final Defense step with UNPAID tuition -> Registrar blocks graduation!
  const preFinalUnpaid = {
    ...state,
    cash: 2000,
    academics: 88,
    tuitionPaid: 0,
    storyIndex: STORY_QUESTS.length - 1,
    completedMissions: STORY_QUESTS.slice(0, STORY_QUESTS.length - 1).map((q) => q.id),
  };
  const blockedGrad = completeCurrentQuestStep(preFinalUnpaid, 'ubelt_campus', true);
  assert.equal(blockedGrad.outcome, 'none');
  assert.equal(blockedGrad.storyIndex, STORY_QUESTS.length - 1);

  // Pay tuition in person -> now eligible and Final Defense graduates with honors!
  const paid = payTuitionAtCampus(preFinalUnpaid, 'ubelt_campus', preFinalUnpaid.tuitionRequired);
  assert.equal(evaluateGraduationEligibility(paid).eligible, true);
  const graduated = completeCurrentQuestStep(paid, 'ubelt_campus', true);
  assert.equal(graduated.outcome, 'graduated');
  assert.ok(graduated.honorsLabel.includes('Cum Laude'));
});

test('sleepAtDorm advances cleanly to 6:30 AM next morning and resets daily caps', () => {
  const tiredEvening = {
    ...createInitialProgress(),
    storyIndex: 2,
    hour: 21,
    energy: 30,
    dailyCaps: {
      day: 1,
      classesAttended: 2,
      hustlesCompleted: 2,
      mealsEaten: 3,
      datesHad: 1,
      minigamesPlayed: 2,
      dormStudiedToday: true,
      libraryStudiedToday: true,
      unwoundToday: true,
      sleptToday: false,
      midnightJeepUsedToday: false,
      dailyStoryCompletedToday: false,
    },
  };
  const morning = sleepAtDorm(tiredEvening, 'sampaloc_dorm');
  assert.equal(morning.day, 2);
  assert.ok(Math.abs(morning.hour - 6.5) < 0.01);
  assert.equal(morning.energy, 98);
  assert.equal(morning.dailyCaps.classesAttended, 0);
  assert.equal(morning.dailyCaps.hustlesCompleted, 0);
  assert.equal(morning.dailyCaps.minigamesPlayed, 0);
  // Immediately trying to sleep again on Day 2 morning is BLOCKED!
  assert.equal(canSleepAtDorm(morning).ok, false);
});

test('player spawn outside Sampaloc boarding house is walkable and near Sampaloc Dorm', () => {
  assert.equal(isWorldPointSolid(PLAYER_SPAWN.x, PLAYER_SPAWN.y, 8), false);
  const dorm = getLandmarkById('sampaloc_dorm');
  const dist = Math.hypot(dorm.interactX - PLAYER_SPAWN.x, dorm.interactY - PLAYER_SPAWN.y);
  assert.ok(dist < 66, `Expected spawn near Sampaloc Dorm interact pad, got ${dist}px`);
});

test('3D player jump physics launches with upward velocity, falls under gravity, and lands with squash', async () => {
  const { createInitialWorld, stepPlayerJumpPhysics } = await import('./worldEngine');
  const world = createInitialWorld();
  const p = world.player;

  stepPlayerJumpPhysics(p, true, 0.016);
  assert.ok(p.vz > 100);
  assert.ok(p.zHeight > 0);
  assert.ok(p.squashY > 1.05);

  let landed = false;
  for (let i = 0; i < 80; i++) {
    if (stepPlayerJumpPhysics(p, false, 0.016)) {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true);
  assert.equal(p.zHeight, 0);
  assert.equal(p.vz, 0);
  assert.ok(p.squashY < 0.95);
});

test('3D vehicle physics supports acceleration, handbrake drifting, and suspension pitch/roll', async () => {
  const { createInitialWorld, stepVehicleDrivePhysics } = await import('./worldEngine');
  const world = createInitialWorld();
  const jeep = world.vehicles[0];
  jeep.isPlayerDriven = true;
  jeep.angle = 0;

  for (let i = 0; i < 45; i++) {
    stepVehicleDrivePhysics(jeep, 1, 0, false, false, 0.02);
  }
  assert.ok(jeep.speed > 120);
  assert.ok(jeep.wheelSpin > 5);

  let sawDrift = false;
  let maxRoll = 0;
  for (let i = 0; i < 20; i++) {
    stepVehicleDrivePhysics(jeep, 0, 1, true, false, 0.02);
    if (jeep.drifting) sawDrift = true;
    maxRoll = Math.max(maxRoll, Math.abs(jeep.roll));
  }
  assert.equal(sawDrift, true);
  assert.ok(maxRoll > 0.02);
});

test('360° swipe camera look wraps yaw cleanly and clamps vertical pitch', async () => {
  const { applyCameraSwipeDelta, projectInputByCamera } = await import('./worldEngine');

  const wrapped = applyCameraSwipeDelta(Math.PI - 0.05, 0, 100, 0, -0.4, 0.6, 0.01);
  assert.ok(wrapped.yaw < 0 && wrapped.yaw > -Math.PI);

  const clampedUp = applyCameraSwipeDelta(0, 0.5, 0, 500, -0.4, 0.6, 0.01);
  assert.equal(clampedUp.pitch, 0.6);
  const clampedDown = applyCameraSwipeDelta(0, -0.3, 0, -500, -0.4, 0.6, 0.01);
  assert.equal(clampedDown.pitch, -0.4);

  const fwdEast = projectInputByCamera(1, 0, 1, 0);
  assert.ok(Math.abs(fwdEast.ix - 1) < 1e-6 && Math.abs(fwdEast.iy) < 1e-6);
  const rightFromEast = projectInputByCamera(0, 1, 1, 0);
  assert.ok(Math.abs(rightFromEast.ix) < 1e-6 && Math.abs(rightFromEast.iy - 1) < 1e-6);
});

test('ANTI-CHEAT: paying dorm rent cannot be spammed to farm unlimited Social', () => {
  const rich = { ...createInitialProgress(), cash: 2500 };
  assert.equal(canPayRentAtDorm(rich).ok, true);

  const paidOnce = payRentAtDorm(rich, 'sampaloc_dorm');
  assert.equal(paidOnce.rentPaidThroughDay, 8);
  assert.equal(paidOnce.social, rich.social + 4);

  // Second immediate payment on Day 1 is BLOCKED (already cleared through Day 8)
  assert.equal(canPayRentAtDorm(paidOnce).ok, false);
  const paidTwice = payRentAtDorm(paidOnce, 'sampaloc_dorm');
  assert.equal(paidTwice.cash, paidOnce.cash);
  assert.equal(paidTwice.social, paidOnce.social);
  assert.equal(paidTwice.rentPaidThroughDay, 8);
});

test('Final Defense enforces GWA academic hold instead of unfair instant dismissal', () => {
  const base = createInitialProgress({
    name: 'Carlo',
    skinTone: '#c68642',
    hairColor: '#111827',
    outfitColor: '#1d4ed8',
    background: 'commuter_middle',
    course: 'bs_cs',
  });
  const lowGwaFinal = {
    ...base,
    cash: 3000,
    academics: 45, // GWA ~2.83 > BSCS cutoff 2.75
    tuitionPaid: base.tuitionRequired,
    storyIndex: STORY_QUESTS.length - 1,
    completedMissions: STORY_QUESTS.slice(0, STORY_QUESTS.length - 1).map((q) => q.id),
  };

  // Attempting Final Defense with low GWA holds progress cleanly (outcome stays 'none')
  const held = completeCurrentQuestStep(lowGwaFinal, 'ubelt_campus', true);
  assert.equal(held.outcome, 'none');
  assert.equal(held.storyIndex, STORY_QUESTS.length - 1);
  assert.ok(held.lastToast.includes('Academic Hold'));

  // After attending class to raise GWA above cutoff, Final Defense graduates cleanly!
  const improved = attendClassWithQuiz(held, 'ubelt_campus', true);
  const graduated = completeCurrentQuestStep(improved, 'ubelt_campus', true);
  assert.equal(graduated.outcome, 'graduated');
});

test('vehicle-to-vehicle collision near a building wall never shoves player vehicle into solid tile', async () => {
  const { createInitialWorld, stepWorldSimulation } = await import('./worldEngine');
  const world = createInitialWorld();
  const progress = createInitialProgress();
  const dorm = getLandmarkById('sampaloc_dorm');

  // Position player's jeepney near the south edge of Sampaloc Dorm building, with an AI vehicle pushing north
  const jeep = world.vehicles[0];
  jeep.isPlayerDriven = true;
  jeep.x = dorm.interactX;
  jeep.y = dorm.interactY;
  world.player.inVehicleId = jeep.id;
  world.player.x = jeep.x;
  world.player.y = jeep.y;

  const other = world.vehicles[1];
  other.x = jeep.x;
  other.y = jeep.y + 12;

  const idleInput = {
    up: false,
    down: false,
    left: false,
    right: false,
    jumpOrDriftHeld: false,
    jumpJustPressed: false,
    interactJustPressed: false,
    hornJustPressed: false,
  };

  for (let i = 0; i < 10; i++) {
    stepWorldSimulation(
      world,
      progress,
      idleInput,
      0.016,
      false,
      () => {},
      () => {},
      () => {}
    );
  }

  assert.equal(isWorldPointSolid(jeep.x, jeep.y, 11), false);
});
