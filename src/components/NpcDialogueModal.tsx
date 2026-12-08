import React from 'react';
import { NpcEntity, StudentProgressState } from '../game/types';
import { getPhCalendarInfo } from '../game/phCalendar';
import { formatManilaTime } from '../game/simulation';

interface NpcDialogueModalProps {
  npc: NpcEntity;
  progress: StudentProgressState;
  onClose: () => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npc,
  progress,
  onClose,
}) => {
  const cal = getPhCalendarInfo(progress.day, progress.hour, progress.profile.course);
  const romanceScore = npc.romanceId ? progress.romance[npc.romanceId] : null;

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-5 bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="npc-dialog-title"
        className="pixel-panel-warm w-full max-w-lg p-4 sm:p-5 flex flex-col gap-3.5"
      >
        {/* Speaker header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 border-2 border-amber-200/70 flex items-center justify-center font-pixel text-base text-white shrink-0"
              style={{ backgroundColor: npc.shirtColor }}
            >
              {npc.name[0]}
            </div>
            <div className="min-w-0">
              <h2
                id="npc-dialog-title"
                className="font-pixel text-sm sm:text-base text-amber-300 truncate"
              >
                {npc.name}
              </h2>
              <div className="text-xs text-slate-300 truncate">{npc.role}</div>
            </div>
          </div>

          {romanceScore !== null && (
            <div className="bg-rose-950/70 border border-rose-400/70 px-2.5 py-1 text-right shrink-0">
              <div className="font-pixel text-[9px] text-rose-300">BOND</div>
              <div className="font-mono-num text-xs font-bold text-white">
                {romanceScore}/100
              </div>
            </div>
          )}
        </div>

        {/* Spoken Dialogue */}
        <div className="bg-slate-950/85 border-2 border-slate-700 p-3.5 text-sm sm:text-base text-slate-100 leading-relaxed">
          “{npc.greeting}”
        </div>

        {/* Helpful Tip */}
        <div className="bg-sky-950/40 border border-sky-500/50 px-3 py-2 text-xs text-sky-200 leading-relaxed">
          <span className="font-pixel text-[10px] text-amber-300 mr-1.5">TIP:</span>
          {npc.tip}
        </div>

        {/* Live PH Schedule Footer & Close Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-[11px] font-mono-num text-slate-400">
            {cal.weekdayShort}, {cal.dateShort} · {formatManilaTime(progress.hour)} ·{' '}
            <span className="text-amber-200">{cal.period.shortLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs px-4 py-2 cursor-pointer"
          >
            Continue [E]
          </button>
        </div>
      </div>
    </div>
  );
};
