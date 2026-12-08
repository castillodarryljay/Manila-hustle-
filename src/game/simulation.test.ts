import test from 'node:test';
import assert from 'node:assert/strict';
import {
  academicsToGwa,
  advanceGameTime,
  applyChoiceEffect,
  calculateTransitTrip,
  computeMetroCongestion,
  createInitialProgress,
  evaluateGraduationEligibility,
  performPartTimeJob,
} from './simulation';
import { PART_TIME_JOBS, STORY_MISSIONS } from './storyData';
import {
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

test('part-time job grants course bonus and updates cash, energy, and jobsWorked', () => {
  const start = createInitialProgress({
    name: 'Miguel',
    skinTone: '#d9a072',
    hairColor: '#1f1b18',
    outfitColor: '#1d4ed8',
    background: 'working_scholar',
    course: 'bs_cs',
  });
  const rectoJob = PART_TIME_JOBS.find((j) => j.id === 'job_recto_tutor')!;
  const after = performPartTimeJob(start, rectoJob);

  assert.equal(after.cash, start.cash + rectoJob.payPhp + rectoJob.bonusPhp);
  assert.equal(after.energy, start.energy - rectoJob.energyCost);
  assert.equal(after.jobsWorked, 1);
});

test('graduation eligibility requires passing GWA, paid tuition, and story progress', () => {
  let state = createInitialProgress();
  let elig = evaluateGraduationEligibility(state);
  assert.equal(elig.eligible, false);

  // Simulate paying tuition and reaching final thesis mission
  state = {
    ...state,
    cash: 2000,
    academics: 88,
    tuitionPaid: state.tuitionRequired,
    storyIndex: STORY_MISSIONS.length - 1,
    completedMissions: STORY_MISSIONS.slice(0, STORY_MISSIONS.length - 1).map(
      (m) => m.id
    ),
  };

  elig = evaluateGraduationEligibility(state);
  assert.equal(elig.eligible, true);

  // Completing final defense triggers Graduation Victory!
  const graduated = applyChoiceEffect(
    state,
    { energy: -15, academics: 8, social: 15, advanceStory: true },
    STORY_MISSIONS[STORY_MISSIONS.length - 1].id
  );
  assert.equal(graduated.outcome, 'graduated');
  assert.ok(graduated.honorsLabel.includes('Cum Laude'));
});

test('reachable defeat conditions trigger on burnout (0 energy) or severe debt', () => {
  const start = createInitialProgress();
  const burnedOut = applyChoiceEffect(start, { energy: -120 });
  assert.equal(burnedOut.outcome, 'burnout');

  const evicted = applyChoiceEffect(start, { cash: -900 });
  assert.equal(evicted.outcome, 'evicted');
});

test('advancing 7 days processes weekly allowance and bedspace rent automatically', () => {
  const start = createInitialProgress();
  const afterWeek = advanceGameTime(start, 24 * 6.5);
  assert.equal(afterWeek.day, 7);
  // Working scholar: +350 allowance - 250 rent = +100 net
  assert.equal(afterWeek.cash, start.cash + 100);
});

test('player spawn outside Sampaloc boarding house is on open walkable ground', () => {
  assert.equal(isWorldPointSolid(PLAYER_SPAWN.x, PLAYER_SPAWN.y, 8), false);
});

test('3D player jump physics launches with upward velocity, falls under gravity, and lands with squash', async () => {
  const { createInitialWorld, stepPlayerJumpPhysics } = await import('./worldEngine');
  const world = createInitialWorld();
  const p = world.player;

  // Trigger jump
  stepPlayerJumpPhysics(p, true, 0.016);
  assert.ok(p.vz > 100);
  assert.ok(p.zHeight > 0);
  assert.ok(p.squashY > 1.05);

  // Step until landing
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

  // Accelerate straight east along España Blvd
  for (let i = 0; i < 45; i++) {
    stepVehicleDrivePhysics(jeep, 1, 0, false, false, 0.02);
  }
  assert.ok(jeep.speed > 120);
  assert.ok(jeep.wheelSpin > 5);

  // Initiate sharp right turn while holding handbrake drift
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

  // Swiping right rotates yaw positively and wraps across +PI to -PI
  const wrapped = applyCameraSwipeDelta(Math.PI - 0.05, 0, 100, 0, -0.4, 0.6, 0.01);
  assert.ok(wrapped.yaw < 0 && wrapped.yaw > -Math.PI);

  // Vertical pitch stays safely clamped within [minPitch, maxPitch]
  const clampedUp = applyCameraSwipeDelta(0, 0.5, 0, 500, -0.4, 0.6, 0.01);
  assert.equal(clampedUp.pitch, 0.6);
  const clampedDown = applyCameraSwipeDelta(0, -0.3, 0, -500, -0.4, 0.6, 0.01);
  assert.equal(clampedDown.pitch, -0.4);

  // Camera-relative movement: facing East (+1, 0), pressing Forward moves East (+1, 0) & Right moves South (0, +1)
  const fwdEast = projectInputByCamera(1, 0, 1, 0);
  assert.ok(Math.abs(fwdEast.ix - 1) < 1e-6 && Math.abs(fwdEast.iy) < 1e-6);
  const rightFromEast = projectInputByCamera(0, 1, 1, 0);
  assert.ok(Math.abs(rightFromEast.ix) < 1e-6 && Math.abs(rightFromEast.iy - 1) < 1e-6);
});


