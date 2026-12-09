import { useEffect, useState } from 'react';
import { NpcEntity, StudentProgressState } from '../game/types';
import {
  canAcceptMidnightJeepQuest,
  MIDNIGHT_JEEP_COST_ENERGY,
  MIDNIGHT_JEEP_COST_PHP,
  MIDNIGHT_JEEP_SOCIAL_REWARD,
  MIDNIGHT_JEEP_WIGGLE_SEC,
} from '../game/simulation';
import { MIDNIGHT_JEEP_NPC_ID } from '../game/worldEngine';

interface NpcDialogueModalProps {
  npc: NpcEntity;
  progress: StudentProgressState;
  onAcceptMidnightJeep?: () => void;
  onClose: () => void;
}

export function NpcDialogueModal({
  npc,
  progress,
  onAcceptMidnightJeep,
  onClose,
}: NpcDialogueModalProps) {
  const isMidnightLuna = npc.id === MIDNIGHT_JEEP_NPC_ID;
  const [flirtStep, setFlirtStep] = useState<0 | 1>(0);
  const [chosenLine, setChosenLine] = useState<string | null>(null);

  useEffect(() => {
    setFlirtStep(0);
    setChosenLine(null);
  }, [npc.id]);

  const romanceScore = npc.romanceId ? progress.romance[npc.romanceId] : null;
  const midnightCheck = isMidnightLuna ? canAcceptMidnightJeepQuest(progress) : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-6 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-label={`Talk to ${npc.name}`}
    >
      <div
        className={`w-full max-w-lg p-4 sm:p-5 text-slate-100 space-y-3.5 ${
          isMidnightLuna
            ? 'pixel-panel border-pink-400/90 shadow-[0_0_24px_rgba(236,72,153,0.35)]'
            : 'pixel-panel-warm'
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-3">
            {/* Pixel-style Avatar Badge matching the 3D NPC's actual outfit & hair colors */}
            <div
              className="w-12 h-12 border-2 border-amber-300 flex flex-col items-center justify-center shrink-0 relative overflow-hidden"
              style={{ backgroundColor: npc.shirtColor }}
            >
              <div
                className="w-6 h-2.5 rounded-t-sm"
                style={{ backgroundColor: npc.hairColor }}
              />
              <div
                className="w-6 h-5 flex items-center justify-around px-1"
                style={{ backgroundColor: npc.skinTone }}
              >
                <span className="w-1 h-1 bg-slate-950" />
                <span className="w-1 h-1 bg-slate-950" />
              </div>
            </div>
            <div>
              <h2 className="font-pixel text-sm sm:text-base text-amber-200">{npc.name}</h2>
              <p
                className={`text-xs font-mono-num ${
                  isMidnightLuna ? 'text-pink-300' : 'text-sky-300'
                }`}
              >
                {npc.role}
              </p>
              {romanceScore !== null && (
                <div className="text-[11px] font-mono-num text-pink-300 mt-0.5">
                  Bond Level: {romanceScore}%
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 font-pixel text-xs px-2.5 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {isMidnightLuna ? (
          flirtStep === 0 ? (
            <div className="space-y-3">
              <div className="bg-slate-900/90 border border-pink-500/40 p-3.5 text-sm leading-relaxed text-pink-50">
                “{npc.greeting}”
              </div>
              <div className="text-[11px] font-pixel text-pink-300">CHOOSE YOUR FLIRT REPLY:</div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChosenLine('For you, Luna? Always. Let’s hop in!');
                    setFlirtStep(1);
                  }}
                  className="pixel-btn bg-pink-600 hover:bg-pink-500 text-white border-pink-300 font-pixel text-[11px] px-3.5 py-2.5 text-left cursor-pointer"
                >
                  ♥ “For you, Luna? Always. Let’s hop in!”
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChosenLine('Smooth timing — where is this neon jeepney headed tonight?');
                    setFlirtStep(1);
                  }}
                  className="pixel-btn bg-purple-700 hover:bg-purple-600 text-white border-purple-300 font-pixel text-[11px] px-3.5 py-2.5 text-left cursor-pointer"
                >
                  ★ “Smooth timing — where is this neon jeepney headed tonight?”
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600 font-pixel text-[10px] px-3.5 py-2 text-left cursor-pointer"
                >
                  “Maybe another night, I have 7 AM class.”
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {chosenLine && (
                <div className="bg-slate-800/80 border border-slate-600 px-3 py-2 text-xs text-amber-200 italic">
                  You: “{chosenLine}”
                </div>
              )}
              <div className="bg-slate-900/90 border border-pink-500/50 p-3.5 text-sm leading-relaxed text-pink-50">
                “Haha, smooth talker! Chip in ₱{MIDNIGHT_JEEP_COST_PHP} for gas &amp; midnight
                snacks, hop inside with me, and hold on tight — this neon jeepney gets pretty
                bouncy!”
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs bg-slate-950/80 border border-slate-700 p-2.5">
                <div>
                  <div className="text-[10px] text-slate-400">COST CASH</div>
                  <div className="text-rose-300 font-bold">-₱{MIDNIGHT_JEEP_COST_PHP}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">COST ENERGY</div>
                  <div className="text-amber-300 font-bold">-{MIDNIGHT_JEEP_COST_ENERGY} EN</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">REWARD</div>
                  <div className="text-emerald-300 font-bold">
                    +{MIDNIGHT_JEEP_SOCIAL_REWARD} Social
                  </div>
                </div>
              </div>

              {midnightCheck && !midnightCheck.ok && (
                <div className="bg-rose-950/80 border border-rose-500/60 px-3 py-2 text-xs text-rose-200">
                  {midnightCheck.reason}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 font-pixel text-[11px] px-4 py-2 cursor-pointer"
                >
                  WALK AWAY
                </button>
                <button
                  type="button"
                  disabled={!midnightCheck?.ok}
                  onClick={() => onAcceptMidnightJeep?.()}
                  className={`pixel-btn font-pixel text-[11px] px-4 py-2.5 ${
                    midnightCheck?.ok
                      ? 'bg-pink-500 hover:bg-pink-400 text-slate-950 border-pink-200 cursor-pointer'
                      : 'bg-slate-700 text-slate-400 border-slate-600 cursor-not-allowed'
                  }`}
                >
                  ACCEPT QUEST &amp; ENTER JEEPNEY ({MIDNIGHT_JEEP_WIGGLE_SEC}s)
                </button>
              </div>
            </div>
          )
        ) : (
          <>
            <div className="bg-slate-900/85 border border-slate-700 p-3.5 text-sm leading-relaxed text-slate-100">
              “{npc.greeting}”
            </div>

            <div className="bg-amber-950/50 border border-amber-500/40 px-3 py-2 text-xs text-amber-200">
              <span className="font-pixel text-[10px] text-amber-300 mr-1.5">LOCAL TIP:</span>
              {npc.tip}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs px-5 py-2 cursor-pointer"
              >
                SALAMAT! [E / ESC]
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
