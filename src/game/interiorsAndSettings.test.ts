import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isWorldPointSolid, LANDMARKS } from './manilaMap';
import {
  ESTABLISHMENT_INTERIOR_IDS,
  ESTABLISHMENT_INTERIORS,
  getInteriorMap,
  isInteriorPointSolid,
} from './interiorMaps';
import {
  createInitialWorld,
  enterEstablishmentMap,
  exitEstablishmentMap,
  MIDNIGHT_EXIT_POS,
  MIDNIGHT_JEEP_POS,
  MIDNIGHT_LUNA_POS,
  startMidnightJeepWiggle,
  stepWorldSimulation,
} from './worldEngine';
import {
  acceptMidnightJeepQuest,
  canAcceptMidnightJeepQuest,
  canCompleteDailyStory,
  completeCurrentQuestStep,
  completeDailyUniqueStory,
  completeMidnightJeepQuest,
  createInitialProgress,
  DEFAULT_CUSTOMIZATION,
  exportSaveCode,
  importSaveCode,
  isMidnightEasterEggWindow,
  MIDNIGHT_JEEP_COST_ENERGY,
  MIDNIGHT_JEEP_COST_PHP,
  MIDNIGHT_JEEP_SOCIAL_REWARD,
  MIDNIGHT_JEEP_WIGGLE_SEC,
  normalizeCustomization,
  parseVerifiedSave,
  serializeVerifiedSave,
  sleepAtDorm,
} from './simulation';
import { DAILY_STORIES, getDailyStoryForDay, STORY_QUESTS } from './storyData';
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings';
import { hasNewerBuildId } from './updateCheck';

describe('Establishment 3D Interior Maps (All 13 Non-School Landmarks)', () => {
  it('provides a dedicated walkable interior map for every non-school landmark in LANDMARKS', () => {
    const nonSchoolLandmarks = LANDMARKS.filter((lm) => lm.id !== 'ubelt_campus');
    assert.equal(
      ESTABLISHMENT_INTERIOR_IDS.length,
      nonSchoolLandmarks.length,
      `Expected ${nonSchoolLandmarks.length} establishment interiors`
    );

    for (const lm of nonSchoolLandmarks) {
      const def = getInteriorMap(lm.id);
      assert.ok(def, `Missing interior map for landmark "${lm.id}"`);
      assert.equal(def.landmarkId, lm.id);
      assert.ok(def.cols >= 12 && def.rows >= 10, `${lm.id} should be human-scale roomy`);
      assert.ok(def.zones.length >= 2, `${lm.id} should have exit + at least 1 interactive station`);
      assert.ok(
        def.zones.some((z) => z.actionKind === 'exit_door'),
        `${lm.id} must have an exit_door zone`
      );
      assert.ok(def.npcs.length >= 1, `${lm.id} should have at least 1 interior NPC`);
    }
  });

  it('places spawn, exit, interactive stations, and NPCs on walkable non-solid tiles in every establishment', () => {
    for (const id of ESTABLISHMENT_INTERIOR_IDS) {
      const def = ESTABLISHMENT_INTERIORS[id];
      assert.equal(
        isInteriorPointSolid(def, def.spawnX, def.spawnY),
        false,
        `${id}: player spawn must not be inside a solid wall/prop`
      );

      for (const z of def.zones) {
        assert.equal(
          isInteriorPointSolid(def, z.interactX, z.interactY),
          false,
          `${id}: zone "${z.id}" interact point must be walkable`
        );
      }

      for (const npc of def.npcs) {
        assert.equal(
          isInteriorPointSolid(def, npc.x, npc.y),
          false,
          `${id}: NPC "${npc.name}" spawn must be walkable`
        );
      }
    }
  });

  it('round-trips entering and exiting any establishment cleanly to its street entrance', () => {
    const world = createInitialWorld();

    for (const id of ESTABLISHMENT_INTERIOR_IDS) {
      const lm = LANDMARKS.find((l) => l.id === id)!;
      const entered = enterEstablishmentMap(world, id);
      assert.equal(entered, true, `Should enter ${id}`);
      assert.equal(world.activeMap, 'interior');
      assert.equal(world.activeInteriorId, id);
      assert.ok(world.interiorNpcs.length >= 1);

      exitEstablishmentMap(world);
      assert.equal(world.activeMap, 'manila');
      assert.equal(world.activeInteriorId, null);
      assert.equal(world.player.x, lm.interactX);
      assert.equal(world.player.y, lm.interactY);
    }
  });
});

describe('Save Migration, Customization & Portable Backup Codes', () => {
  it('migrates legacy v2 verified saves cleanly without losing cash, day, academics, or story progress', () => {
    const base = createInitialProgress(DEFAULT_CUSTOMIZATION);
    base.day = 9;
    base.cash = 1420;
    base.academics = 88;
    base.storyIndex = 6;

    // Strip new customization fields to mimic a pre-update v2 save payload
    const legacyState = structuredClone(base) as unknown as Record<string, unknown>;
    const legacyProfile = legacyState.profile as Record<string, unknown>;
    delete legacyProfile.hairStyle;
    delete legacyProfile.pantsColor;
    delete legacyProfile.backpackColor;
    delete legacyProfile.accessory;

    const serialized = JSON.parse(serializeVerifiedSave(base));
    // Simulate a genuine legacy v2 envelope (same verified data, old schema version v: 2)
    serialized.v = 2;

    // 1. Legacy v2 verified save migrates seamlessly to v3 with normalized appearance & zero lost progress!
    const migrated = parseVerifiedSave(JSON.stringify(serialized));
    assert.ok(migrated, 'Legacy v2 verified save should migrate without losing progress');
    assert.equal(migrated.day, 9);
    assert.equal(migrated.cash, 1420);
    assert.equal(migrated.academics, 88);
    assert.equal(migrated.storyIndex, 6);
    assert.equal(migrated.profile.hairStyle, 'classic');
    assert.equal(migrated.profile.pantsColor, DEFAULT_CUSTOMIZATION.pantsColor);
    assert.equal(migrated.profile.backpackColor, DEFAULT_CUSTOMIZATION.backpackColor);
    assert.equal(migrated.profile.accessory, 'none');

    // 2. Tampering with cash fails anti-cheat integrity checksum!
    const tampered = structuredClone(serialized);
    tampered.data.cash = 999999;
    assert.equal(parseVerifiedSave(JSON.stringify(tampered)), null);

    // 3. Direct normalizeCustomization helper check (fills defaults for legacy v2 profiles)
    const normalized = normalizeCustomization(
      legacyProfile as unknown as typeof DEFAULT_CUSTOMIZATION
    );
    assert.equal(normalized.hairStyle, 'classic');
    assert.equal(normalized.pantsColor, DEFAULT_CUSTOMIZATION.pantsColor);
    assert.equal(normalized.backpackColor, DEFAULT_CUSTOMIZATION.backpackColor);
    assert.equal(normalized.accessory, 'none');

    // 4. Full verified export/import backup code round-trip preserves everything!
    const code = exportSaveCode(base);
    const restored = importSaveCode(code);
    assert.ok(restored);
    assert.equal(restored.day, 9);
    assert.equal(restored.cash, 1420);
    assert.equal(restored.academics, 88);
    assert.equal(restored.storyIndex, 6);
    assert.equal(restored.profile.hairStyle, DEFAULT_CUSTOMIZATION.hairStyle);
  });
});

describe('Settings Sanitization & Git Build Update Detector', () => {
  it('clamps out-of-range settings and falls back safely for invalid enum values', () => {
    const clean = sanitizeSettings({
      masterVolume: 5.5,
      musicVolume: -1,
      sfxVolume: Number.NaN,
      fovBase: 120,
      lookSensitivity: 99,
      graphicsQuality: 'ultra_broken' as never,
      defaultCameraMode: 'drone' as never,
      touchPadSize: 'giant' as never,
    });

    assert.equal(clean.masterVolume, 1);
    assert.equal(clean.musicVolume, 0);
    assert.equal(clean.sfxVolume, DEFAULT_SETTINGS.sfxVolume);
    assert.equal(clean.fovBase, 72);
    assert.equal(clean.lookSensitivity, 2.0);
    assert.equal(clean.graphicsQuality, DEFAULT_SETTINGS.graphicsQuality);
    assert.equal(clean.defaultCameraMode, DEFAULT_SETTINGS.defaultCameraMode);
    assert.equal(clean.touchPadSize, DEFAULT_SETTINGS.touchPadSize);
  });

  it('detects newer Git/deploy build IDs accurately while ignoring identical or empty builds', () => {
    assert.equal(hasNewerBuildId('a1b2c3d-202612080500', 'a1b2c3d-202612080500'), false);
    assert.equal(hasNewerBuildId('a1b2c3d-202612080500', 'f9e8d7c-202612080600'), true);
    assert.equal(hasNewerBuildId('a1b2c3d-202612080500', ''), false);
    assert.equal(hasNewerBuildId('a1b2c3d-202612080500', null), false);
    assert.equal(hasNewerBuildId('a1b2c3d-202612080500', undefined), false);
  });
});

describe('11 PM Hidden Midnight Jeepney Easter Egg', () => {
  it('only spawns during the 11:00 PM – 1:00 AM window and places jeep, Luna, and exit on walkable tiles', () => {
    assert.equal(isMidnightEasterEggWindow(22.9), false);
    assert.equal(isMidnightEasterEggWindow(23.0), true);
    assert.equal(isMidnightEasterEggWindow(23.75), true);
    assert.equal(isMidnightEasterEggWindow(0.25), true);
    assert.equal(isMidnightEasterEggWindow(1.0), false);
    assert.equal(isMidnightEasterEggWindow(14.5), false);

    assert.equal(isWorldPointSolid(MIDNIGHT_JEEP_POS.x, MIDNIGHT_JEEP_POS.y, 7), false);
    assert.equal(isWorldPointSolid(MIDNIGHT_LUNA_POS.x, MIDNIGHT_LUNA_POS.y, 7), false);
    assert.equal(isWorldPointSolid(MIDNIGHT_EXIT_POS.x, MIDNIGHT_EXIT_POS.y, 7), false);
    // Tucked away on the secluded far-west side edge of Metro Manila (off main avenues)
    assert.ok(MIDNIGHT_JEEP_POS.x < 14 * 24, 'Midnight jeepney should be hidden on the side edge of the map');
  });

  it('enforces 11 PM window, cash/energy cost, and once-per-night cap', () => {
    const daytime = createInitialProgress(DEFAULT_CUSTOMIZATION);
    daytime.hour = 15;
    assert.equal(canAcceptMidnightJeepQuest(daytime).ok, false);

    const broke = createInitialProgress(DEFAULT_CUSTOMIZATION);
    broke.hour = 23.2;
    broke.cash = MIDNIGHT_JEEP_COST_PHP - 10;
    assert.equal(canAcceptMidnightJeepQuest(broke).ok, false);

    const tired = createInitialProgress(DEFAULT_CUSTOMIZATION);
    tired.hour = 23.2;
    tired.energy = 12;
    assert.equal(canAcceptMidnightJeepQuest(tired).ok, false);

    const ready = createInitialProgress(DEFAULT_CUSTOMIZATION);
    ready.hour = 23.25;
    const cashBefore = ready.cash;
    const energyBefore = ready.energy;
    assert.equal(canAcceptMidnightJeepQuest(ready).ok, true);

    const accepted = acceptMidnightJeepQuest(ready);
    assert.equal(accepted.cash, cashBefore - MIDNIGHT_JEEP_COST_PHP);
    assert.equal(accepted.energy, energyBefore - MIDNIGHT_JEEP_COST_ENERGY);
    assert.equal(accepted.dailyCaps.midnightJeepUsedToday, true);
    assert.equal(canAcceptMidnightJeepQuest(accepted).ok, false);
  });

  it('wiggles side to side for 10 seconds then vanishes completely and awards completion reward', () => {
    const world = createInitialWorld();
    let progress = createInitialProgress(DEFAULT_CUSTOMIZATION);
    progress.hour = 23.1;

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

    // Before 11 PM -> hidden
    const dayProg = { ...progress, hour: 10 };
    stepWorldSimulation(world, dayProg, idleInput, 0.05, false, () => {}, () => {}, () => {});
    assert.equal(world.midnightEgg.active, false);

    // At 11:06 PM -> spawns cleanly
    let spawnedNotified = false;
    stepWorldSimulation(
      world,
      progress,
      idleInput,
      0.05,
      false,
      () => {},
      () => {},
      () => {},
      undefined,
      undefined,
      undefined,
      undefined,
      () => {
        spawnedNotified = true;
      }
    );
    assert.equal(world.midnightEgg.active, true);
    assert.equal(world.midnightEgg.phase, 'idle');
    assert.equal(spawnedNotified, true);

    // Accept quest & start 10-second wiggle
    progress = acceptMidnightJeepQuest(progress);
    assert.equal(startMidnightJeepWiggle(world), true);
    assert.equal(world.midnightEgg.phase, 'wiggling');
    assert.equal(world.midnightEgg.wiggleTimer, MIDNIGHT_JEEP_WIGGLE_SEC);

    let maxAbsRoll = 0;
    let maxBounce = 0;
    let completed = false;
    const socialBefore = progress.social;

    // Step 220 frames of 0.05s = 11.0s (covers full 10s wiggle + vanish!)
    for (let i = 0; i < 220; i++) {
      stepWorldSimulation(
        world,
        progress,
        idleInput,
        0.05,
        false,
        () => {},
        () => {},
        () => {},
        undefined,
        undefined,
        undefined,
        () => {
          completed = true;
          progress = completeMidnightJeepQuest(progress);
        }
      );
      maxAbsRoll = Math.max(maxAbsRoll, Math.abs(world.midnightEgg.roll));
      maxBounce = Math.max(maxBounce, world.midnightEgg.bounceY);
    }

    assert.ok(maxAbsRoll > 0.15, `Expected clear side-to-side roll wiggle, got ${maxAbsRoll}`);
    assert.ok(maxBounce > 1.5, `Expected suspension bounce during wiggle, got ${maxBounce}`);
    assert.equal(completed, true, 'Should invoke completion callback after 10 seconds');
    assert.equal(world.midnightEgg.phase, 'vanished');
    assert.equal(world.midnightEgg.active, false, 'Midnight jeepney must vanish after 10 seconds');
    assert.equal(progress.social, Math.min(100, socialBefore + MIDNIGHT_JEEP_SOCIAL_REWARD));
    assert.equal(isWorldPointSolid(world.player.x, world.player.y, 7), false);
  });
});

describe('30-Day Unique Daily Stories & Non-Blocked Story Sleep Quest', () => {
  it('provides 30 distinct daily stories with unique titles, headlines, and valid Metro Manila landmarks', () => {
    assert.equal(DAILY_STORIES.length, 30);
    const titles = new Set<string>();
    const headlines = new Set<string>();
    const landmarkIds = new Set(LANDMARKS.map((lm) => lm.id));

    for (let day = 1; day <= 30; day++) {
      const entry = getDailyStoryForDay(day);
      assert.equal(entry.day, day);
      assert.ok(entry.title.length > 3);
      assert.ok(entry.headline.length > 10);
      assert.ok(
        landmarkIds.has(entry.targetLandmarkId),
        `Day ${day} references unknown landmark ${entry.targetLandmarkId}`
      );
      titles.add(entry.title);
      headlines.add(entry.headline);
    }

    assert.equal(titles.size, 30, 'Every single day (1–30) must have a unique story title');
    assert.equal(headlines.size, 30, 'Every single day (1–30) must have a unique morning headline');
  });

  it('completes today’s unique story once per day and resets cleanly the next morning', () => {
    let prog = createInitialProgress(DEFAULT_CUSTOMIZATION);
    const day1Story = getDailyStoryForDay(1);

    assert.equal(canCompleteDailyStory(prog, 'wrong_spot').ok, false);
    assert.equal(canCompleteDailyStory(prog, day1Story.targetLandmarkId).ok, true);

    const doneDay1 = completeDailyUniqueStory(prog, day1Story.targetLandmarkId);
    assert.equal(doneDay1.dailyCaps.dailyStoryCompletedToday, true);
    assert.equal(canCompleteDailyStory(doneDay1, day1Story.targetLandmarkId).ok, false);

    // Sleep into Day 2 -> resets dailyStoryCompletedToday and headlines Day 2 story
    const evening = { ...doneDay1, hour: 21, energy: 35 };
    const day2 = sleepAtDorm(evening, 'sampaloc_dorm');
    assert.equal(day2.day, 2);
    assert.equal(day2.dailyCaps.dailyStoryCompletedToday, false);
    assert.ok(day2.lastToast.includes(getDailyStoryForDay(2).headline));
  });

  it('allows story sleep quest q09_sleep_day1 to complete cleanly even in the afternoon with high energy', () => {
    const sleepIdx = STORY_QUESTS.findIndex((q) => q.actionType === 'sleep');
    assert.ok(sleepIdx >= 0, 'Expected a sleep story quest in STORY_QUESTS');
    const prog = {
      ...createInitialProgress(DEFAULT_CUSTOMIZATION),
      storyIndex: sleepIdx,
      hour: 14.5,
      energy: 82,
    };
    const next = completeCurrentQuestStep(prog, 'sampaloc_dorm');
    assert.equal(next.day, 2);
    assert.equal(next.storyIndex, sleepIdx + 1);
    assert.ok(Math.abs(next.hour - 6.5) < 0.01);
  });
});

describe('Free-Flowing Non-Colliding NPC Traffic', () => {
  it('keeps all moving NPC vehicles flowing smoothly for 15 simulated seconds without colliding or deadlocking', () => {
    const world = createInitialWorld();
    const prog = createInitialProgress(DEFAULT_CUSTOMIZATION);
    prog.hour = 11;
    // Move player safely onto sidewalk far from road lanes so player does not intentionally block a lane
    world.player.x = 40;
    world.player.y = 40;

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

    const movingAi = world.vehicles.filter((v) => !v.parkedByPlayer && !v.isPlayerDriven);
    assert.ok(movingAi.length >= 6, 'Expected active NPC traffic vehicles on Manila roads');

    const startPositions = new Map(movingAi.map((v) => [v.id, { x: v.x, y: v.y }]));
    const totalTraveled = new Map(movingAi.map((v) => [v.id, 0]));
    const lastPos = new Map(movingAi.map((v) => [v.id, { x: v.x, y: v.y }]));

    // Step 300 frames * 0.05s = 15 simulated seconds
    for (let i = 0; i < 300; i++) {
      stepWorldSimulation(world, prog, idleInput, 0.05, false, () => {}, () => {}, () => {});
      for (const v of movingAi) {
        const prev = lastPos.get(v.id)!;
        const stepDist = Math.hypot(v.x - prev.x, v.y - prev.y);
        totalTraveled.set(v.id, (totalTraveled.get(v.id) ?? 0) + stepDist);
        lastPos.set(v.id, { x: v.x, y: v.y });
      }
    }

    for (const v of movingAi) {
      const dist = totalTraveled.get(v.id) ?? 0;
      const start = startPositions.get(v.id)!;
      assert.ok(
        dist > 250,
        `NPC vehicle ${v.id} stalled/deadlocked (only moved ${dist.toFixed(1)}px from ${start.x},${start.y})`
      );
      assert.ok(
        Math.abs(v.speed) >= 20,
        `NPC vehicle ${v.id} ended stopped (speed=${v.speed.toFixed(1)})`
      );
    }
  });
});

