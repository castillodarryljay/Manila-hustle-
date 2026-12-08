import React from 'react';
import { EndRunSnapshot } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface StatusModalProps {
  mode: 'paused' | 'gameover';
  endSnapshot: EndRunSnapshot | null;
  onResume: () => void;
  onSaveGame: () => void;
  onOpenSettings: () => void;
  onOpenWardrobe: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  mode,
  endSnapshot,
  onResume,
  onSaveGame,
  onOpenSettings,
  onOpenWardrobe,
  onRestart,
  onReturnTitle,
}) => {
  if (mode === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="pixel-panel w-full max-w-md p-6 flex flex-col gap-5"
        >
          <div>
            <h2 id="pause-modal-title" className="font-pixel text-xl text-amber-300">
              Game Paused
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Metro Manila traffic and semester deadlines are on hold.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm py-3 cursor-pointer"
            >
              Resume Semester
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-500/70 font-pixel text-xs py-2.5 cursor-pointer"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={onOpenWardrobe}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-sky-200 border-sky-500/70 font-pixel text-xs py-2.5 cursor-pointer"
              >
                Wardrobe
              </button>
            </div>
            <button
              type="button"
              onClick={onSaveGame}
              className="pixel-btn bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-300 font-pixel text-xs py-2.5 cursor-pointer"
            >
              Save Progress
            </button>
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onRestart}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 font-pixel text-xs py-2.5 cursor-pointer"
            >
              Restart Fresh Run
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="pixel-btn bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-600 font-pixel text-xs py-2.5 cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isVictory = endSnapshot?.outcome === 'graduated';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="endrun-modal-title"
        className={`w-full max-w-lg p-6 flex flex-col gap-5 ${
          isVictory ? 'pixel-panel-warm' : 'pixel-panel'
        }`}
      >
        <div>
          <h2
            id="endrun-modal-title"
            className={`font-pixel text-xl sm:text-2xl ${
              isVictory ? 'text-amber-300' : 'text-red-400'
            }`}
          >
            {isVictory ? 'Congratulations, Graduate!' : 'Semester Interrupted'}
          </h2>
          {isVictory && endSnapshot && (
            <div className="font-pixel text-xs text-emerald-300 mt-1">
              {endSnapshot.honorsLabel} · {endSnapshot.courseTitle}
            </div>
          )}
          <p className="text-sm text-slate-200 mt-2 leading-relaxed">
            {endSnapshot?.reason}
          </p>
        </div>

        {endSnapshot && (
          <div className="grid grid-cols-3 gap-2.5 font-mono-num">
            <div className="bg-slate-900/90 border border-slate-700 p-3">
              <div className="text-[10px] font-pixel text-slate-400">FINAL GWA</div>
              <div className="text-lg font-bold text-emerald-300 mt-0.5">
                {endSnapshot.gwa.toFixed(2)}
              </div>
            </div>
            <div className="bg-slate-900/90 border border-slate-700 p-3">
              <div className="text-[10px] font-pixel text-slate-400">CASH LEFT</div>
              <div className="text-lg font-bold text-amber-300 mt-0.5">
                ₱{Math.round(endSnapshot.cash)}
              </div>
            </div>
            <div className="bg-slate-900/90 border border-slate-700 p-3">
              <div className="text-[10px] font-pixel text-slate-400">MILESTONES</div>
              <div className="text-lg font-bold text-sky-300 mt-0.5">
                {endSnapshot.missionsCompleted}/{endSnapshot.totalMissions}
              </div>
            </div>
          </div>
        )}

        {endSnapshot && (
          <div className="text-xs text-slate-300 space-y-1 border-t border-slate-700 pt-3">
            <div>
              Student: <strong className="text-white">{endSnapshot.studentName}</strong> · Days Survived:{' '}
              <span className="font-mono-num">{endSnapshot.daysSurvived}</span> · Part-Time Shifts:{' '}
              <span className="font-mono-num">{endSnapshot.jobsWorked}</span>
            </div>
            <div>
              Campus Bond: <strong className="text-amber-200">{endSnapshot.topRomance}</strong>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm px-5 py-3 flex-1 cursor-pointer whitespace-nowrap"
          >
            {isVictory ? 'Play Again' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 font-pixel text-xs px-4 py-3 cursor-pointer whitespace-nowrap"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
