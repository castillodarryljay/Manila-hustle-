import React, { useState } from 'react';
import {
  DEFAULT_SETTINGS,
  GameSettings,
  GraphicsQuality,
  TouchPadSize,
} from '../game/settings';
import { CameraMode, RadioStationId } from '../game/types';
import { RADIO_STATIONS } from '../game/audio';
import { AppUpdateState } from '../hooks/useAppUpdate';

type SettingsTab = 'audio' | 'graphics' | 'controls' | 'data';

interface SettingsModalProps {
  settings: GameSettings;
  inRun: boolean;
  appUpdate: AppUpdateState;
  onChangeSettings: (next: GameSettings) => void;
  onSaveNow?: () => void;
  onOpenWardrobe?: () => void;
  onExportSaveCode: () => string | null;
  onImportSaveCode: (code: string) => { ok: boolean; message: string };
  onApplyUpdateSafely: () => Promise<void>;
  onClose: () => void;
}

const QUALITY_OPTIONS: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'low', label: 'Low', desc: 'Max FPS & battery saver' },
  { id: 'medium', label: 'Medium', desc: 'Balanced brick clarity' },
  { id: 'high', label: 'High', desc: 'Glossy ABS & crisp shadows' },
];

const CAMERA_OPTIONS: { id: CameraMode; label: string }[] = [
  { id: 'chase', label: 'Chase Cam' },
  { id: 'pov', label: 'First-Person POV' },
  { id: 'isometric', label: 'Isometric' },
];

const PAD_OPTIONS: { id: TouchPadSize; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Large' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  inRun,
  appUpdate,
  onChangeSettings,
  onSaveNow,
  onOpenWardrobe,
  onExportSaveCode,
  onImportSaveCode,
  onApplyUpdateSafely,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('audio');
  const [exportedCode, setExportedCode] = useState<string | null>(null);
  const [importInput, setImportInput] = useState('');
  const [dataStatus, setDataStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const patch = (partial: Partial<GameSettings>) => {
    onChangeSettings({ ...settings, ...partial });
  };

  const handleCopyExport = async () => {
    const code = onExportSaveCode();
    if (!code) {
      setDataStatus('No active run to export yet. Start a game first.');
      return;
    }
    setExportedCode(code);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setDataStatus('Verified save backup code copied to clipboard!');
        return;
      }
    } catch {
      // Fall back to showing code below
    }
    setDataStatus('Save backup code generated below — copy and keep it safe.');
  };

  const handleImport = () => {
    const trimmed = importInput.trim();
    if (!trimmed) {
      setDataStatus('Paste a backup save code first.');
      return;
    }
    const res = onImportSaveCode(trimmed);
    setDataStatus(res.message);
    if (res.ok) {
      setImportInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/82">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="pixel-panel w-full max-w-2xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-3.5 sm:p-6 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <h2
              id="settings-modal-title"
              className="font-pixel text-base sm:text-xl text-amber-300"
            >
              Game Settings
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Audio, 3D graphics, controls, save backups, and Git update checks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-xs px-3 py-1.5 cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(
            [
              { id: 'audio', label: 'Audio' },
              { id: 'graphics', label: 'Graphics' },
              { id: 'controls', label: 'Controls' },
              { id: 'data', label: appUpdate.updateAvailable ? 'Updates •' : 'Data & Updates' },
            ] as { id: SettingsTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`pixel-btn py-2 px-2.5 text-[11px] font-pixel cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950 border-amber-200'
                  : t.id === 'data' && appUpdate.updateAvailable
                  ? 'bg-emerald-950/70 text-emerald-200 border-emerald-400 hover:bg-emerald-900/70'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* AUDIO TAB */}
        {tab === 'audio' && (
          <div className="flex flex-col gap-4">
            <div className="bg-slate-950/70 border border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Mute All Audio</div>
                <div className="text-xs text-slate-400">
                  Silence chiptune radio music and 3D driving SFX.
                </div>
              </div>
              <button
                type="button"
                onClick={() => patch({ muted: !settings.muted })}
                className={`pixel-btn px-3.5 py-1.5 font-pixel text-xs cursor-pointer ${
                  settings.muted
                    ? 'bg-red-600 text-white border-red-300'
                    : 'bg-emerald-600 text-white border-emerald-300'
                }`}
              >
                {settings.muted ? 'MUTED' : 'SOUND ON'}
              </button>
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5 space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-pixel text-slate-200">Master Volume</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => patch({ masterVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-pixel text-slate-200">Chiptune Radio Music</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => patch({ musicVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-pixel text-slate-200">SFX &amp; Jeepney Horn</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => patch({ sfxVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5">
              <div className="font-pixel text-xs text-amber-300 mb-2">
                Default Manila Radio Station
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {RADIO_STATIONS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => patch({ defaultRadio: st.id as RadioStationId })}
                    className={`text-left px-3 py-2 border-2 text-xs cursor-pointer transition-colors ${
                      settings.defaultRadio === st.id
                        ? 'bg-amber-950/60 border-amber-400 text-amber-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-pixel text-[10px]">
                      FM {st.freq} · {st.name}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{st.genre}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* GRAPHICS TAB */}
        {tab === 'graphics' && (
          <div className="flex flex-col gap-4">
            <div className="bg-slate-950/70 border border-slate-700 p-3.5">
              <div className="font-pixel text-xs text-amber-300 mb-2">
                3D Quality Preset
              </div>
              <div className="grid grid-cols-3 gap-2">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => patch({ graphicsQuality: q.id })}
                    className={`text-left p-2.5 border-2 cursor-pointer transition-colors ${
                      settings.graphicsQuality === q.id
                        ? 'bg-amber-950/60 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-pixel text-xs text-amber-200">{q.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      {q.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-pixel text-slate-200">Camera Field of View (FOV)</span>
                <span className="font-mono-num text-amber-300">{settings.fovBase}°</span>
              </div>
              <input
                type="range"
                min={45}
                max={72}
                value={settings.fovBase}
                onChange={(e) => patch({ fovBase: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                <span>45° Zoomed</span>
                <span>50° Balanced</span>
                <span>72° Wide</span>
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Show Live Minimap Radar</div>
                <div className="text-xs text-slate-400">
                  Display NCR / School / Establishment interior radar in bottom-right.
                </div>
              </div>
              <button
                type="button"
                onClick={() => patch({ showMinimap: !settings.showMinimap })}
                className={`pixel-btn px-3.5 py-1.5 font-pixel text-xs cursor-pointer ${
                  settings.showMinimap
                    ? 'bg-emerald-600 text-white border-emerald-300'
                    : 'bg-slate-800 text-slate-300 border-slate-600'
                }`}
              >
                {settings.showMinimap ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}

        {/* CONTROLS TAB */}
        {tab === 'controls' && (
          <div className="flex flex-col gap-4">
            <div className="bg-slate-950/70 border border-slate-700 p-3.5">
              <div className="font-pixel text-xs text-amber-300 mb-2">
                Preferred 3D Camera Angle
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CAMERA_OPTIONS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => patch({ defaultCameraMode: cam.id })}
                    className={`py-2.5 px-2 border-2 font-pixel text-[11px] cursor-pointer transition-colors ${
                      settings.defaultCameraMode === cam.id
                        ? 'bg-amber-950/60 border-amber-400 text-amber-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-pixel text-slate-200">360° Swipe / Drag Sensitivity</span>
                <span className="font-mono-num text-amber-300">
                  {settings.lookSensitivity.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={200}
                step={5}
                value={Math.round(settings.lookSensitivity * 100)}
                onChange={(e) => patch({ lookSensitivity: Number(e.target.value) / 100 })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Invert Vertical Camera Look</div>
                <div className="text-xs text-slate-400">
                  Flip up/down swipe direction when orbiting or in First-Person POV.
                </div>
              </div>
              <button
                type="button"
                onClick={() => patch({ invertLookY: !settings.invertLookY })}
                className={`pixel-btn px-3.5 py-1.5 font-pixel text-xs cursor-pointer ${
                  settings.invertLookY
                    ? 'bg-amber-500 text-slate-950 border-amber-200'
                    : 'bg-slate-800 text-slate-300 border-slate-600'
                }`}
              >
                {settings.invertLookY ? 'INVERTED' : 'STANDARD'}
              </button>
            </div>

            <div className="bg-slate-950/70 border border-slate-700 p-3.5">
              <div className="font-pixel text-xs text-amber-300 mb-2">
                Mobile Touch D-Pad Size
              </div>
              <div className="grid grid-cols-3 gap-2">
                {PAD_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patch({ touchPadSize: p.id })}
                    className={`py-2 px-2 border-2 font-pixel text-[11px] cursor-pointer transition-colors ${
                      settings.touchPadSize === p.id
                        ? 'bg-amber-950/60 border-amber-400 text-amber-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DATA & UPDATES TAB */}
        {tab === 'data' && (
          <div className="flex flex-col gap-3.5">
            {/* Git / Deploy Version & Update Checker */}
            <div className="bg-slate-950/80 border-2 border-slate-700 p-3.5 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="font-pixel text-xs text-amber-300">
                    App Version &amp; Git Release Status
                  </div>
                  <div className="font-mono-num text-xs text-slate-200 mt-1">
                    v{appUpdate.currentVersion} · Build{' '}
                    <span className="text-sky-300">{appUpdate.currentBuildId}</span>
                  </div>
                  {appUpdate.lastCheckMessage && (
                    <div className="text-[11px] text-emerald-300 mt-1">
                      {appUpdate.lastCheckMessage}
                    </div>
                  )}
                </div>

                <span
                  className={`font-pixel text-[10px] px-2 py-1 border ${
                    appUpdate.updateAvailable
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                      : 'bg-slate-900 border-slate-600 text-slate-300'
                  }`}
                >
                  {appUpdate.updateAvailable ? 'UPDATE READY' : 'UP TO DATE'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={appUpdate.checking}
                  onClick={() => {
                    void appUpdate.checkForUpdates();
                  }}
                  className="pixel-btn bg-slate-800 hover:bg-slate-700 text-sky-200 border-sky-500/70 font-pixel text-[11px] px-3 py-2 cursor-pointer disabled:opacity-60"
                >
                  {appUpdate.checking ? 'Checking...' : 'Check for Git Updates'}
                </button>

                {appUpdate.updateAvailable && (
                  <button
                    type="button"
                    onClick={() => {
                      void onApplyUpdateSafely();
                    }}
                    className="pixel-btn bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-[11px] px-3.5 py-2 cursor-pointer"
                  >
                    Save &amp; Restart to Update
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Updating automatically saves your student progress and migrates older saves safely so you never lose cash, GWA, or story milestones.
              </p>
            </div>

            {/* Active Run Quick Tools */}
            {inRun && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onSaveNow && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveNow();
                      setDataStatus('Progress saved safely to browser storage!');
                    }}
                    className="pixel-btn bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-300 font-pixel text-xs py-2.5 px-3 cursor-pointer"
                  >
                    Save Progress Now
                  </button>
                )}
                {onOpenWardrobe && (
                  <button
                    type="button"
                    onClick={onOpenWardrobe}
                    className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs py-2.5 px-3 cursor-pointer"
                  >
                    Customize Student Look
                  </button>
                )}
              </div>
            )}

            {/* Portable Save Backup Code (Export / Import) */}
            <div className="bg-slate-950/80 border border-slate-700 p-3.5 flex flex-col gap-2.5">
              <div className="font-pixel text-xs text-amber-300">
                Portable Save Backup (Never Lose Progress)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyExport}
                  className="pixel-btn bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-500/70 font-pixel text-[10px] px-3 py-2 cursor-pointer"
                >
                  Copy Save Backup Code
                </button>
              </div>
              {exportedCode && (
                <textarea
                  readOnly
                  value={exportedCode}
                  rows={2}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full bg-slate-900 border border-slate-600 p-2 font-mono-num text-[10px] text-slate-200 resize-none"
                />
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={importInput}
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder="Paste backup save code here to restore..."
                  className="flex-1 bg-slate-900 border border-slate-600 px-2.5 py-2 text-xs text-white focus:border-amber-400 outline-none font-mono-num"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  className="pixel-btn bg-sky-700 hover:bg-sky-600 text-white border-sky-300 font-pixel text-[10px] px-3 py-2 cursor-pointer shrink-0"
                >
                  Restore Save
                </button>
              </div>
              {dataStatus && (
                <div className="text-xs text-amber-200 bg-slate-900 border border-slate-700 px-2.5 py-1.5">
                  {dataStatus}
                </div>
              )}
            </div>

            {/* Reset Settings to Defaults (2-step inline confirmation) */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
              <span className="text-xs text-slate-400">
                Restore audio, graphics, and control defaults (keeps your saved game).
              </span>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="pixel-btn bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-600 font-pixel text-[10px] px-3 py-1.5 cursor-pointer shrink-0"
                >
                  Reset Settings
                </button>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeSettings({ ...DEFAULT_SETTINGS });
                      setConfirmReset(false);
                      setDataStatus('Settings reset to defaults.');
                    }}
                    className="pixel-btn bg-red-600 hover:bg-red-500 text-white border-red-300 font-pixel text-[10px] px-2.5 py-1.5 cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="pixel-btn bg-slate-800 text-slate-300 border-slate-600 font-pixel text-[10px] px-2 py-1.5 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
