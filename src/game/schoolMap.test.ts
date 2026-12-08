import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSchoolNpcs,
  getSchoolRoomNameAt,
  isSchoolPointSolid,
  SCHOOL_COLS,
  SCHOOL_HEIGHT_M,
  SCHOOL_ROWS,
  SCHOOL_SPAWN,
  SCHOOL_WIDTH_M,
  SCHOOL_ZONES,
} from './schoolMap';
import { isWorldPointSolid, TILE_SIZE } from './manilaMap';
import { HUMAN_HEIGHT_M, TILE_M, VEHICLE_DIMENSIONS_M, WORLD_SCALE } from './scale3d';
import {
  createInitialWorld,
  enterSchoolMap,
  exitPlayerVehicle,
  exitSchoolMap,
  REAL_SECONDS_PER_GAME_HOUR,
  stepVehicleDrivePhysics,
  stepWorldSimulation,
} from './worldEngine';
import { createInitialProgress } from './simulation';

test('true-to-human 3D scale calibrates 3.0m tiles, 1.70m human, taller Sarao Jeepney, and grand 168m x 138m school campus', () => {
  assert.equal(WORLD_SCALE, 1 / 8);
  assert.equal(TILE_M, 3.0);
  assert.equal(HUMAN_HEIGHT_M, 1.7);
  // Real Sarao Jeepney & UV Express must be noticeably taller than the 1.70m human student!
  assert.ok(VEHICLE_DIMENSIONS_M.jeepney.height > HUMAN_HEIGHT_M + 0.5);
  assert.ok(VEHICLE_DIMENSIONS_M.uv_express.height > HUMAN_HEIGHT_M + 0.3);
  assert.ok(VEHICLE_DIMENSIONS_M.jeepney.length >= 5.5);

  // Expanded Philippine University Campus dimensions
  assert.equal(SCHOOL_COLS, 56);
  assert.equal(SCHOOL_ROWS, 46);
  assert.ok(SCHOOL_WIDTH_M >= 160, 'School campus width should be >= 160m');
  assert.ok(SCHOOL_HEIGHT_M >= 130, 'School campus depth should be >= 130m');
});

test('3D School Campus spawn, all 5 interactive zones, basketball court, and all 11 Campus NPCs sit on walkable floor', () => {
  assert.equal(isSchoolPointSolid(SCHOOL_SPAWN.x, SCHOOL_SPAWN.y, 7), false);

  for (const zone of SCHOOL_ZONES) {
    assert.equal(
      isSchoolPointSolid(zone.interactX, zone.interactY, 7),
      false,
      `School zone ${zone.id} should be walkable`
    );
  }

  // Verify basketball half-court center is walkable and labeled correctly!
  const courtX = 48.5 * TILE_SIZE;
  const courtY = 36.0 * TILE_SIZE;
  assert.equal(isSchoolPointSolid(courtX, courtY, 7), false);
  assert.equal(getSchoolRoomNameAt(courtX, courtY), 'Campus Basketball Court');

  const schoolNpcs = createSchoolNpcs();
  assert.ok(schoolNpcs.length >= 11);
  for (const npc of schoolNpcs) {
    assert.equal(
      isSchoolPointSolid(npc.x, npc.y, 7),
      false,
      `School NPC ${npc.name} spawned inside a solid wall/prop`
    );
  }

  assert.equal(getSchoolRoomNameAt(SCHOOL_ZONES[1].interactX, SCHOOL_ZONES[1].interactY), 'Room 201 · Lecture Hall');
  assert.equal(getSchoolRoomNameAt(SCHOOL_ZONES[2].interactX, SCHOOL_ZONES[2].interactY), 'Registrar & Cashier');
  assert.equal(getSchoolRoomNameAt(SCHOOL_ZONES[3].interactX, SCHOOL_ZONES[3].interactY), 'University Library');
  assert.equal(getSchoolRoomNameAt(SCHOOL_ZONES[4].interactX, SCHOOL_ZONES[4].interactY), 'Campus Canteen');
});

test('all Metro Manila street Human NPCs spawn on walkable coordinates', () => {
  const world = createInitialWorld();
  assert.ok(world.npcs.length >= 12);
  for (const npc of world.npcs) {
    assert.equal(
      isWorldPointSolid(npc.x, npc.y, 7),
      false,
      `Manila street NPC ${npc.name} spawned inside a solid building`
    );
  }
});

test('enterSchoolMap and exitSchoolMap switch maps cleanly without losing player state', () => {
  const world = createInitialWorld();
  assert.equal(world.activeMap, 'manila');

  // Board starter jeepney, then enter school -> vehicle must cleanly park first!
  const jeep = world.vehicles[0];
  jeep.isPlayerDriven = true;
  world.player.inVehicleId = jeep.id;

  enterSchoolMap(world);
  assert.equal(world.activeMap, 'school');
  assert.equal(world.player.inVehicleId, null);
  assert.equal(jeep.isPlayerDriven, false);
  assert.equal(jeep.parkedByPlayer, true);
  assert.equal(world.player.x, SCHOOL_SPAWN.x);
  assert.equal(world.player.y, SCHOOL_SPAWN.y);

  exitSchoolMap(world);
  assert.equal(world.activeMap, 'manila');
  assert.equal(isWorldPointSolid(world.player.x, world.player.y, 7), false);
});

test('BUG FIX: exiting any driven vehicle (including AI traffic) stops it cleanly and NEVER crashes afterward', () => {
  const world = createInitialWorld();
  const progress = createInitialProgress();

  // Pick a regular AI traffic vehicle (the exact type that used to immediately accelerate & crash on exit!)
  const aiVeh = world.vehicles.find((v) => v.id.startsWith('v_ai_'))!;
  assert.ok(aiVeh);

  aiVeh.isPlayerDriven = true;
  world.player.inVehicleId = aiVeh.id;
  world.player.x = aiVeh.x;
  world.player.y = aiVeh.y;

  // Accelerate and turn off-axis
  for (let i = 0; i < 30; i++) {
    stepVehicleDrivePhysics(aiVeh, 1, 0.4, false, false, 0.02);
  }
  assert.ok(aiVeh.speed > 60);

  // Player exits vehicle
  const exited = exitPlayerVehicle(world);
  assert.equal(exited, true);
  assert.equal(world.player.inVehicleId, null);
  assert.equal(aiVeh.isPlayerDriven, false);
  assert.equal(aiVeh.parkedByPlayer, true);
  assert.equal(aiVeh.speed, 0);
  assert.equal(aiVeh.vx, 0);
  assert.equal(aiVeh.vy, 0);
  assert.equal(isWorldPointSolid(world.player.x, world.player.y, 7), false);

  const parkedX = aiVeh.x;
  const parkedY = aiVeh.y;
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

  // Step 60 frames (~1 second): vehicle MUST stay cleanly parked, never lunging into walls or player!
  for (let i = 0; i < 60; i++) {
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

  assert.equal(aiVeh.speed, 0);
  assert.ok(Math.hypot(aiVeh.x - parkedX, aiVeh.y - parkedY) < 0.01);
});

test('realistic gameplay pacing slows clock to 75 real seconds per in-game hour', () => {
  assert.equal(REAL_SECONDS_PER_GAME_HOUR, 75);
});
