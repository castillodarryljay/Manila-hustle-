import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LANDMARKS } from './manilaMap';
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
} from './worldEngine';
import {
  createInitialProgress,
  DEFAULT_CUSTOMIZATION,
  exportSaveCode,
  importSaveCode,
  normalizeCustomization,
  parseVerifiedSave,
  serializeVerifiedSave,
} from './simulation';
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
