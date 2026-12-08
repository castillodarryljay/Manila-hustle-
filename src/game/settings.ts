import { CameraMode, RadioStationId } from './types';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type TouchPadSize = 'compact' | 'normal' | 'large';

export interface GameSettings {
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  defaultRadio: RadioStationId;
  graphicsQuality: GraphicsQuality;
  fovBase: number; // 45..72
  showMinimap: boolean;
  defaultCameraMode: CameraMode;
  lookSensitivity: number; // 0.5..2.0
  invertLookY: boolean;
  touchPadSize: TouchPadSize;
}

export const SETTINGS_STORAGE_KEY = 'manila_3d_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  muted: false,
  defaultRadio: 'barangay_bit',
  graphicsQuality: 'high',
  fovBase: 50,
  showMinimap: true,
  defaultCameraMode: 'chase',
  lookSensitivity: 1.0,
  invertLookY: false,
  touchPadSize: 'normal',
};

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function sanitizeSettings(raw: Partial<GameSettings> | null | undefined): GameSettings {
  const r = raw ?? {};
  const validQuality: GraphicsQuality[] = ['low', 'medium', 'high'];
  const validCam: CameraMode[] = ['chase', 'pov', 'isometric'];
  const validPad: TouchPadSize[] = ['compact', 'normal', 'large'];
  const validRadio: RadioStationId[] = [
    'barangay_bit',
    'edsa_lofi',
    'taft_rock',
    'radyo_balita',
    'off',
  ];

  return {
    masterVolume: clampNum(r.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume),
    musicVolume: clampNum(r.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampNum(r.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
    muted: typeof r.muted === 'boolean' ? r.muted : DEFAULT_SETTINGS.muted,
    defaultRadio:
      r.defaultRadio && validRadio.includes(r.defaultRadio)
        ? r.defaultRadio
        : DEFAULT_SETTINGS.defaultRadio,
    graphicsQuality:
      r.graphicsQuality && validQuality.includes(r.graphicsQuality)
        ? r.graphicsQuality
        : DEFAULT_SETTINGS.graphicsQuality,
    fovBase: Math.round(clampNum(r.fovBase, 45, 72, DEFAULT_SETTINGS.fovBase)),
    showMinimap:
      typeof r.showMinimap === 'boolean' ? r.showMinimap : DEFAULT_SETTINGS.showMinimap,
    defaultCameraMode:
      r.defaultCameraMode && validCam.includes(r.defaultCameraMode)
        ? r.defaultCameraMode
        : DEFAULT_SETTINGS.defaultCameraMode,
    lookSensitivity:
      Math.round(clampNum(r.lookSensitivity, 0.5, 2.0, DEFAULT_SETTINGS.lookSensitivity) * 20) / 20,
    invertLookY:
      typeof r.invertLookY === 'boolean' ? r.invertLookY : DEFAULT_SETTINGS.invertLookY,
    touchPadSize:
      r.touchPadSize && validPad.includes(r.touchPadSize)
        ? r.touchPadSize
        : DEFAULT_SETTINGS.touchPadSize,
  };
}

export function loadSettingsFromStorage(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_SETTINGS };
    }
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return sanitizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettingsToStorage(settings: GameSettings): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
    return true;
  } catch {
    return false;
  }
}
