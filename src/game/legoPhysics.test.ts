import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialManilaPhysicsProps,
  createInitialSchoolPhysicsProps,
  spawnBrickBurst,
  stepLegoPhysics,
} from './legoPhysics';
import { createInitialWorld } from './worldEngine';

test('LEGO physics initializes scatterable props and collectible studs in Metro Manila and School Campus', () => {
  const manilaProps = createInitialManilaPhysicsProps();
  const schoolProps = createInitialSchoolPhysicsProps();

  assert.ok(manilaProps.length >= 20, 'Manila should spawn scatterable cones, crates, barrels, and studs');
  assert.ok(schoolProps.length >= 8, 'School campus should spawn basketballs, cones, crates, and studs');

  assert.ok(manilaProps.some((p) => p.kind === 'cone'));
  assert.ok(manilaProps.some((p) => p.kind === 'crate'));
  assert.ok(schoolProps.some((p) => p.kind === 'basketball'));
  assert.ok(manilaProps.some((p) => p.kind === 'stud_coin'));
});

test('LEGO rigid-body props respond to gravity, bounce on ground, and kick away when player walks into them', () => {
  const world = createInitialWorld();
  const cone = world.physicsProps.find((p) => p.kind === 'cone' && p.map === 'manila')!;
  cone.z = 22;
  cone.vz = 0;

  // Step physics with player far away -> cone falls under gravity and lands
  world.player.x = -999;
  world.player.y = -999;
  for (let i = 0; i < 45; i++) {
    stepLegoPhysics(
      [cone],
      world.brickDebris,
      0.02,
      'manila',
      world.player,
      [],
      () => false
    );
  }
  assert.ok(cone.z < 2, `Expected cone to settle near ground, got z=${cone.z}`);

  // Player sprints directly into the cone -> launches cone with velocity & spin!
  const beforeX = cone.x;
  world.player.x = cone.x - 4;
  world.player.y = cone.y;
  world.player.vx = 120;
  world.player.vy = 0;
  const ev = stepLegoPhysics(
    [cone],
    world.brickDebris,
    0.02,
    'manila',
    world.player,
    [],
    () => false
  );
  assert.ok(ev.clatterIntensity > 0, 'Expected plastic clatter audio trigger on kick');
  assert.ok(cone.vx > 20, `Expected cone vx impulse > 20, got ${cone.vx}`);
  assert.ok(cone.x > beforeX || cone.vz > 10, 'Expected cone to displace or hop');
});

test('Driving the green LEGO Grab Motorbike into crates launches debris burst and collects spinning LEGO studs for cash', () => {
  const world = createInitialWorld();
  const grabMoto = world.vehicles.find((v) => v.id === 'v_starter_grab_moto');
  assert.ok(grabMoto, 'Starter Grab Motorbike must spawn outside Sampaloc Dorm');
  assert.equal(grabMoto?.kind, 'motorbike');
  assert.equal(grabMoto?.signboard, 'GRAB-MOTO');

  const crate = world.physicsProps.find((p) => p.kind === 'crate' && p.map === 'manila')!;
  const stud = world.physicsProps.find((p) => p.kind === 'stud_coin' && p.map === 'manila')!;
  assert.ok(crate && stud);

  // Ram crate with Grab Motorbike at speed
  grabMoto!.x = crate.x - 6;
  grabMoto!.y = crate.y;
  grabMoto!.vx = 180;
  grabMoto!.vy = 0;
  grabMoto!.speed = 180;
  grabMoto!.isPlayerDriven = true;
  world.player.inVehicleId = grabMoto!.id;
  world.player.x = grabMoto!.x;
  world.player.y = grabMoto!.y;

  const evCrate = stepLegoPhysics(
    [crate],
    world.brickDebris,
    0.02,
    'manila',
    world.player,
    [grabMoto!],
    () => false
  );
  assert.ok(evCrate.clatterIntensity > 0.3, 'Vehicle impact should trigger strong clatter');
  assert.ok(world.brickDebris.length > 0, 'High-speed vehicle collision should burst 1x1 LEGO brick debris');

  // Collect spinning LEGO stud
  world.player.x = stud.x;
  world.player.y = stud.y;
  const evStud = stepLegoPhysics(
    [stud],
    world.brickDebris,
    0.02,
    'manila',
    world.player,
    [],
    () => false
  );
  assert.ok(evStud.cashEarned >= 5, `Expected stud cashEarned >= 5, got ${evStud.cashEarned}`);
  assert.equal(evStud.studsCollected, 1);
  assert.equal(stud.collected, true);
  assert.ok(stud.respawnTimer > 0);
});

test('spawnBrickBurst adds tumbling 1x1 LEGO bricks that fade out cleanly', () => {
  const world = createInitialWorld();
  const debris: ReturnType<typeof createInitialWorld>['brickDebris'] = [];
  spawnBrickBurst(debris, 100, 100, 10, '#facc15', 8);
  assert.equal(debris.length, 8);

  world.player.x = -500;
  world.player.y = -500;
  for (let i = 0; i < 120; i++) {
    stepLegoPhysics([], debris, 0.03, 'manila', world.player, [], () => false);
  }
  assert.equal(debris.length, 0, 'Expired brick debris should prune cleanly');
});
