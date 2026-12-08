import React from 'react';
import {
  DialogueChoice,
  DynamicPhEvent,
  Landmark,
  PartTimeJob,
  RomanceCharacter,
  StoryMission,
  StudentProgressState,
} from '../game/types';
import {
  getBackgroundMeta,
  getCourseMeta,
  PART_TIME_JOBS,
  ROMANCE_CHARACTERS,
} from '../game/storyData';

export type ActiveInteraction =
  | { type: 'story'; mission: StoryMission; landmark: Landmark }
  | { type: 'event'; event: DynamicPhEvent }
  | { type: 'landmark'; landmark: Landmark }
  | { type: 'result'; title: string; message: string; speakerColor: string };

interface LocationAndEventModalProps {
  interaction: ActiveInteraction;
  progress: StudentProgressState;
  onSelectChoice: (choice: DialogueChoice, missionId?: string) => void;
  onWorkJob: (job: PartTimeJob) => void;
  onQuickLandmarkAction: (actionId: string, landmark: Landmark) => void;
  onRomanceDate: (char: RomanceCharacter, landmark: Landmark) => void;
  onClose: () => void;
}

export const LocationAndEventModal: React.FC<LocationAndEventModalProps> = ({
  interaction,
  progress,
  onSelectChoice,
  onWorkJob,
  onQuickLandmarkAction,
  onRomanceDate,
  onClose,
}) => {
  if (interaction.type === 'result') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
        <div
          role="dialog"
          aria-modal="true"
          className="pixel-panel-warm w-full max-w-lg p-6 flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <div
              className="w-4 h-10 shrink-0"
              style={{ backgroundColor: interaction.speakerColor }}
            />
            <h2 className="font-pixel text-base text-amber-300">{interaction.title}</h2>
          </div>
          <p className="text-sm text-slate-100 leading-relaxed">{interaction.message}</p>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs px-5 py-2.5 cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (interaction.type === 'story' || interaction.type === 'event') {
    const isStory = interaction.type === 'story';
    const title = isStory ? interaction.mission.title : interaction.event.title;
    const kicker = isStory
      ? `${interaction.mission.chapterLabel} · ${interaction.landmark.name}`
      : `LIVE MANILA EVENT · ${interaction.event.tag}`;
    const speaker = isStory ? interaction.mission.speaker : interaction.event.speaker;
    const speakerColor = isStory
      ? interaction.mission.speakerColor
      : interaction.event.speakerColor;
    const body = isStory ? interaction.mission.dialogue : interaction.event.description;
    const choices = isStory ? interaction.mission.choices : interaction.event.choices;
    const missionId = isStory ? interaction.mission.id : undefined;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialogue-modal-title"
          className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto pixel-scroll p-5 sm:p-6 flex flex-col gap-4 ${
            isStory ? 'pixel-panel-warm' : 'pixel-panel'
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
            <div className="flex items-center gap-3">
              {/* 8-bit Pixel Speaker Avatar */}
              <div
                className="w-12 h-12 border-2 border-white/60 flex items-center justify-center font-pixel text-lg text-white shrink-0"
                style={{ backgroundColor: speakerColor }}
              >
                {speaker[0]}
              </div>
              <div>
                <div className="font-pixel text-[10px] text-amber-300">{kicker}</div>
                <h2 id="dialogue-modal-title" className="font-pixel text-sm sm:text-base text-white mt-0.5">
                  {title}
                </h2>
                <div className="text-xs text-slate-300">{speaker}</div>
              </div>
            </div>

            {isStory && (
              <button
                type="button"
                onClick={onClose}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600 font-pixel text-[10px] px-2.5 py-1.5 cursor-pointer"
              >
                Later
              </button>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-100 leading-relaxed bg-slate-950/70 border border-slate-700 p-4">
            {body}
          </p>

          <div className="flex flex-col gap-2.5">
            {choices.map((ch) => {
              const lackingCash = ch.minCash !== undefined && progress.cash < ch.minCash;
              const lackingEnergy =
                ch.minEnergy !== undefined && progress.energy < ch.minEnergy;
              const disabled = lackingCash || lackingEnergy;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectChoice(ch, missionId)}
                  className={`text-left p-3.5 border-2 transition-colors ${
                    disabled
                      ? 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer'
                  }`}
                >
                  <div className="font-semibold text-sm">{ch.label}</div>
                  <div className="text-xs font-mono-num text-amber-300/90 mt-1">
                    {ch.hint}
                    {lackingCash && ` (Need ₱${ch.minCash})`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Landmark Hub Menu (Home Dorm, Campus, Jobs, Karinderya, Romance Spots)
  const { landmark } = interaction;
  const bg = getBackgroundMeta(progress.profile.background);
  const course = getCourseMeta(progress.profile.course);
  const matchingJob = PART_TIME_JOBS.find((j) => j.landmarkId === landmark.id);
  const matchingRomance = ROMANCE_CHARACTERS.find(
    (rc) => rc.favoriteSpotId === landmark.id
  );
  const tuitionLeft = Math.max(0, progress.tuitionRequired - progress.tuitionPaid);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="landmark-modal-title"
        className="pixel-panel w-full max-w-xl max-h-[90vh] overflow-y-auto pixel-scroll p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <div className="font-pixel text-[10px] text-amber-300">
              {landmark.shortName.toUpperCase()}
            </div>
            <h2 id="landmark-modal-title" className="font-pixel text-base sm:text-lg text-white mt-0.5">
              {landmark.name}
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {landmark.description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-xs px-3 py-1.5 cursor-pointer"
          >
            Leave
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {/* Home Dorm Actions */}
          {landmark.id === 'sampaloc_dorm' && (
            <>
              <button
                type="button"
                onClick={() => onQuickLandmarkAction('dorm_sleep', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer"
              >
                <div className="font-semibold text-sm">Sleep on Bedspace Bunk</div>
                <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                  +55 Energy · Advances 6 hours
                </div>
              </button>
              <button
                type="button"
                disabled={progress.energy < 18}
                onClick={() => onQuickLandmarkAction('dorm_study', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50"
              >
                <div className="font-semibold text-sm">Review {course.shortCode} Notes at Desk</div>
                <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                  +6 Academics · -15 Energy · 2 hours
                </div>
              </button>
              <button
                type="button"
                disabled={progress.cash < bg.weeklyRent}
                onClick={() => onQuickLandmarkAction('dorm_rent', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer disabled:opacity-50"
              >
                <div className="font-semibold text-sm">Pay Aling Nena Weekly Rent (₱{bg.weeklyRent})</div>
                <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                  Extends bedspace clearance by 7 days · +5 Social
                </div>
              </button>
            </>
          )}

          {/* Campus Actions */}
          {(landmark.id === 'ubelt_campus' ||
            landmark.id === 'up_katipunan' ||
            landmark.id === 'pgh_taft') && (
            <>
              <button
                type="button"
                disabled={progress.energy < 20}
                onClick={() => onQuickLandmarkAction('campus_lecture', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50"
              >
                <div className="font-semibold text-sm">Attend {course.shortCode} Lecture &amp; Lab</div>
                <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                  +9 Academics · -{course.studyDrain} Energy · +3 Social · 3 hours
                </div>
              </button>
              {tuitionLeft > 0 && (
                <button
                  type="button"
                  disabled={progress.cash < Math.min(400, tuitionLeft)}
                  onClick={() => onQuickLandmarkAction('campus_tuition', landmark)}
                  className="text-left p-3.5 border-2 bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer disabled:opacity-50"
                >
                  <div className="font-semibold text-sm">
                    Pay Registrar Tuition Installment (₱{Math.min(400, tuitionLeft)})
                  </div>
                  <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                    Remaining balance: ₱{tuitionLeft}
                  </div>
                </button>
              )}
            </>
          )}

          {/* Budget Meal / Karinderya / Cafe Actions */}
          {(landmark.id === 'divisoria_market' ||
            landmark.id === 'baywalk_sunset' ||
            landmark.id === 'cubao_terminal' ||
            landmark.id === 'bgc_cafe' ||
            landmark.id === 'intramuros_cafe') && (
            <button
              type="button"
              disabled={progress.cash < 65}
              onClick={() => onQuickLandmarkAction('eat_meal', landmark)}
              className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50"
            >
              <div className="font-semibold text-sm">
                Eat Siomai Rice / Street Meal (₱65)
              </div>
              <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                -₱65 · +32 Energy · 1 hour
              </div>
            </button>
          )}

          {/* Part-Time Job at this Landmark */}
          {matchingJob && (
            <button
              type="button"
              disabled={progress.energy < matchingJob.energyCost + 5}
              onClick={() => onWorkJob(matchingJob)}
              className="text-left p-3.5 border-2 bg-amber-950/40 hover:bg-amber-900/50 border-amber-500/80 text-white cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-sm">Work: {matchingJob.title}</span>
                <span className="font-mono-num text-sm font-bold text-amber-300">
                  +₱
                  {matchingJob.payPhp +
                    (matchingJob.preferredCourse === progress.profile.course
                      ? matchingJob.bonusPhp
                      : 0)}
                </span>
              </div>
              <div className="text-xs font-mono-num text-slate-300 mt-0.5">
                -{matchingJob.energyCost} Energy · {matchingJob.hoursCost} hours
                {matchingJob.preferredCourse === progress.profile.course
                  ? ` · Includes ${course.shortCode} Bonus!`
                  : ''}
              </div>
            </button>
          )}

          {/* Campus Romance Date at this Landmark */}
          {matchingRomance && (
            <button
              type="button"
              disabled={progress.cash < 90}
              onClick={() => onRomanceDate(matchingRomance, landmark)}
              className="text-left p-3.5 border-2 bg-rose-950/40 hover:bg-rose-900/50 border-rose-500/80 text-white cursor-pointer disabled:opacity-50"
            >
              <div className="font-semibold text-sm">
                Campus Date with {matchingRomance.name} (₱90)
              </div>
              <div className="text-xs font-mono-num text-rose-200 mt-0.5">
                +16 Romance · +10 Social · +15 Energy · {matchingRomance.perkLabel}
              </div>
            </button>
          )}

          {/* Luneta Park Unwind */}
          {landmark.id === 'luneta_park' && (
            <button
              type="button"
              onClick={() => onQuickLandmarkAction('luneta_unwind', landmark)}
              className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer"
            >
              <div className="font-semibold text-sm">Evening Stroll by Rizal Monument (Free)</div>
              <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                +22 Energy · +8 Social · 1 hour
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
