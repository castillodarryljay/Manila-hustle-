import React, { useEffect, useState } from 'react';
import {
  CourseQuizQuestion,
  Landmark,
  PartTimeJob,
  RomanceCharacter,
  StudentProgressState,
} from '../game/types';
import {
  getBackgroundMeta,
  getCourseMeta,
  PART_TIME_JOBS,
  ROMANCE_CHARACTERS,
} from '../game/storyData';
import {
  canAttendClass,
  canDormStudy,
  canEatMeal,
  canPayRentAtDorm,
  canPlayLandmarkMiniGame,
  canRomanceDate,
  canSleepAtDorm,
  canStartSideHustle,
  canUnwindLuneta,
  DAILY_LIMITS,
  SCHOOL_HOURS,
} from '../game/simulation';
import { getLandmarkById } from '../game/manilaMap';
import { getLandmarkMiniGameId, getMiniGameMeta } from '../game/minigames';
import { MiniGameId } from '../game/types';

export type ActiveInteraction =
  | { type: 'landmark'; landmark: Landmark }
  | {
      type: 'quiz';
      landmark: Landmark;
      question: CourseQuizQuestion;
      mode: 'class' | 'quest_exam';
      title: string;
    };

interface LocationAndEventModalProps {
  interaction: ActiveInteraction;
  progress: StudentProgressState;
  onStartSideHustle: (job: PartTimeJob, landmark: Landmark) => void;
  onStartMiniGame: (miniGameId: MiniGameId, landmark: Landmark) => void;
  onQuickLandmarkAction: (actionId: string, landmark: Landmark) => void;
  onRomanceDate: (char: RomanceCharacter, landmark: Landmark) => void;
  onSubmitQuizResult: (
    mode: 'class' | 'quest_exam',
    landmark: Landmark,
    correct: boolean
  ) => void;
  onClose: () => void;
}

export const LocationAndEventModal: React.FC<LocationAndEventModalProps> = ({
  interaction,
  progress,
  onStartSideHustle,
  onStartMiniGame,
  onQuickLandmarkAction,
  onRomanceDate,
  onSubmitQuizResult,
  onClose,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    setSelectedOption(null);
  }, [interaction]);

  // Interactive Classroom / Exam Quiz Card (Genuine Learning — NOT a choose-your-own-adventure popup!)
  if (interaction.type === 'quiz') {
    const { question, landmark, mode, title } = interaction;
    const answered = selectedOption !== null;
    const isCorrect = selectedOption === question.correctIndex;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-modal-title"
          className="pixel-panel-warm w-full max-w-xl max-h-[90vh] overflow-y-auto pixel-scroll p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
            <div>
              <div className="font-pixel text-[10px] text-amber-300">
                {question.subject.toUpperCase()} · {landmark.shortName.toUpperCase()}
              </div>
              <h2 id="quiz-modal-title" className="font-pixel text-sm sm:text-base text-white mt-0.5">
                {title}
              </h2>
            </div>
            {!answered && (
              <button
                type="button"
                onClick={onClose}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600 font-pixel text-[10px] px-2.5 py-1.5 cursor-pointer"
              >
                Back
              </button>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-100 leading-relaxed bg-slate-950/80 border border-slate-700 p-4">
            {question.question}
          </p>

          <div className="flex flex-col gap-2">
            {question.options.map((opt, idx) => {
              let btnStyle =
                'bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer';
              if (answered) {
                if (idx === question.correctIndex) {
                  btnStyle = 'bg-emerald-950/80 border-emerald-400 text-emerald-100';
                } else if (idx === selectedOption) {
                  btnStyle = 'bg-red-950/80 border-red-400 text-red-100';
                } else {
                  btnStyle = 'bg-slate-950 border-slate-800 text-slate-500';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => setSelectedOption(idx)}
                  className={`text-left p-3.5 border-2 transition-colors ${btnStyle}`}
                >
                  <span className="font-mono-num text-xs text-amber-300 mr-2">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span className="text-sm font-medium">{opt}</span>
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="bg-slate-950/90 border-2 border-slate-700 p-3.5 flex flex-col gap-3">
              <div
                className={`font-pixel text-xs ${
                  isCorrect ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {isCorrect
                  ? 'CORRECT! Full Academic Mastery Earned'
                  : 'GOOD EFFORT! Review This Takeaway:'}
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {question.explanation}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onSubmitQuizResult(mode, landmark, isCorrect)}
                  className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs px-5 py-2.5 cursor-pointer"
                >
                  Complete &amp; Exit Class
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Landmark Hub Menu (Strict Anti-Cheat Caps + Physical Cross-City Side Hustles)
  const { landmark } = interaction;
  const bg = getBackgroundMeta(progress.profile.background);
  const course = getCourseMeta(progress.profile.course);
  const matchingJob = PART_TIME_JOBS.find((j) => j.landmarkId === landmark.id);
  const matchingRomance = ROMANCE_CHARACTERS.find(
    (rc) => rc.favoriteSpotId === landmark.id
  );
  const tuitionLeft = Math.max(0, progress.tuitionRequired - progress.tuitionPaid);

  const sleepCheck = canSleepAtDorm(progress);
  const dormStudyCheck = canDormStudy(progress);
  const rentCheck = canPayRentAtDorm(progress);
  const classCheck = canAttendClass(progress);
  const mealCheck = canEatMeal(progress);
  const unwindCheck = canUnwindLuneta(progress);
  const dateCheck = canRomanceDate(progress);
  const jobCheck = matchingJob ? canStartSideHustle(progress, matchingJob) : null;
  const landmarkMiniGameId = getLandmarkMiniGameId(landmark.id);
  const landmarkMiniGameMeta = landmarkMiniGameId ? getMiniGameMeta(landmarkMiniGameId) : null;
  const miniGameCheck = landmarkMiniGameId
    ? canPlayLandmarkMiniGame(progress, landmarkMiniGameId)
    : null;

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
              {landmark.shortName.toUpperCase()} · DAY {progress.day}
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
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-xs px-3 py-1.5 cursor-pointer shrink-0"
          >
            Leave
          </button>
        </div>

        {/* Clear Daily Quota Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono-num bg-slate-950/80 border border-slate-800 px-3 py-2 text-slate-300">
          <div>
            Classes: <span className="text-sky-300 font-bold">{progress.dailyCaps.classesAttended}/{DAILY_LIMITS.classes}</span>
          </div>
          <div>
            Hustles: <span className="text-amber-300 font-bold">{progress.dailyCaps.hustlesCompleted}/{DAILY_LIMITS.hustles}</span>
          </div>
          <div>
            Meals: <span className="text-emerald-300 font-bold">{progress.dailyCaps.mealsEaten}/{DAILY_LIMITS.meals}</span>
          </div>
          <div>
            Mini-Games: <span className="text-fuchsia-300 font-bold">{progress.dailyCaps.minigamesPlayed}/{DAILY_LIMITS.minigames}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {/* Home Dorm Actions */}
          {landmark.id === 'sampaloc_dorm' && (
            <>
              <button
                type="button"
                disabled={!sleepCheck.ok}
                onClick={() => onQuickLandmarkAction('dorm_sleep', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">Sleep Until Tomorrow Morning (6:30 AM)</div>
                <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                  {sleepCheck.ok
                    ? '+68 Energy · Starts Next Day & Resets Daily Caps'
                    : sleepCheck.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!dormStudyCheck.ok}
                onClick={() => onQuickLandmarkAction('dorm_study', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">Review {course.shortCode} Notes at Desk</div>
                <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                  {dormStudyCheck.ok
                    ? '+5 Academics · -15 Energy · 2 hrs (Max 1/day)'
                    : dormStudyCheck.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!rentCheck.ok}
                onClick={() => onQuickLandmarkAction('dorm_rent', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Pay Aling Nena Weekly Rent In Person (₱{bg.weeklyRent})
                </div>
                <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                  {rentCheck.ok
                    ? 'Extends bedspace clearance by 7 days · +4 Social'
                    : rentCheck.reason}
                </div>
              </button>
            </>
          )}

          {/* Campus Actions (Interactive Learning Quiz + In-Person Registrar Tuition!) */}
          {(landmark.id === 'ubelt_campus' ||
            landmark.id === 'up_katipunan' ||
            landmark.id === 'pgh_taft') && (
            <>
              <button
                type="button"
                disabled={!classCheck.ok}
                onClick={() => onQuickLandmarkAction('campus_lecture', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Attend {course.shortCode} Class &amp; Learning Quiz
                </div>
                <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                  {classCheck.ok
                    ? `+5 to +11 Academics · -${course.studyDrain} Energy · 2.5 hrs (${SCHOOL_HOURS.open} AM–8 PM)`
                    : classCheck.reason}
                </div>
              </button>

              {tuitionLeft > 0 && (
                <button
                  type="button"
                  disabled={progress.cash < Math.min(400, tuitionLeft)}
                  onClick={() => onQuickLandmarkAction('campus_tuition', landmark)}
                  className="text-left p-3.5 border-2 bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-sm">
                    Pay Registrar Tuition In Person (₱{Math.min(400, tuitionLeft)})
                  </div>
                  <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                    Remaining balance: ₱{tuitionLeft} · Paid ₱{progress.tuitionPaid}/₱{progress.tuitionRequired}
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
              disabled={!mealCheck.ok}
              onClick={() => onQuickLandmarkAction('eat_meal', landmark)}
              className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="font-semibold text-sm">
                Eat Siomai Rice / Street Meal (₱65)
              </div>
              <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                {mealCheck.ok
                  ? `-₱65 · +32 Energy · 45 mins (${progress.dailyCaps.mealsEaten}/${DAILY_LIMITS.meals} today)`
                  : mealCheck.reason}
              </div>
            </button>
          )}

          {/* Real Physical Cross-City Side Hustle Contract */}
          {matchingJob && jobCheck && (
            <button
              type="button"
              disabled={!jobCheck.ok}
              onClick={() => onStartSideHustle(matchingJob, landmark)}
              className="text-left p-3.5 border-2 bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-sm">
                  Accept Hustle: {matchingJob.title}
                </span>
                <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                  +₱
                  {matchingJob.payPhp +
                    (matchingJob.preferredCourse === progress.profile.course
                      ? matchingJob.bonusPhp
                      : 0)}
                </span>
              </div>
              <div className="text-xs text-cyan-200 mt-0.5">
                Deliver “{matchingJob.cargoLabel}” → {getLandmarkById(matchingJob.dropoffLandmarkId).name}
              </div>
              <div className="text-xs font-mono-num text-slate-300 mt-1">
                {jobCheck.ok
                  ? `-${matchingJob.energyCost} Energy · ${matchingJob.hoursCost} hrs · Follow CYAN beacon to get paid`
                  : jobCheck.reason}
              </div>
            </button>
          )}

          {/* Campus Romance Date (Capped 1/day) */}
          {matchingRomance && (
            <button
              type="button"
              disabled={!dateCheck.ok}
              onClick={() => onRomanceDate(matchingRomance, landmark)}
              className="text-left p-3.5 border-2 bg-rose-950/40 hover:bg-rose-900/50 border-rose-500/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="font-semibold text-sm">
                Campus Hangout with {matchingRomance.name} (₱90)
              </div>
              <div className="text-xs font-mono-num text-rose-200 mt-0.5">
                {dateCheck.ok
                  ? `+16 Romance · +10 Social · +15 Energy · ${matchingRomance.perkLabel}`
                  : dateCheck.reason}
              </div>
            </button>
          )}

          {/* Story-Themed Interactive Mini-Game Challenge (Capped 2/day across Manila!) */}
          {landmarkMiniGameId && landmarkMiniGameMeta && miniGameCheck && (
            <button
              type="button"
              disabled={!miniGameCheck.ok}
              onClick={() => onStartMiniGame(landmarkMiniGameId, landmark)}
              className="text-left p-3.5 border-2 bg-fuchsia-950/35 hover:bg-fuchsia-900/45 border-fuchsia-400/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-sm">
                  Play Mini-Game: {landmarkMiniGameMeta.title}
                </span>
                <span className="font-pixel text-[10px] text-fuchsia-300 shrink-0">
                  SKILL BONUS
                </span>
              </div>
              <div className="text-xs text-fuchsia-200 mt-0.5">
                {landmarkMiniGameMeta.subtitle}
              </div>
              <div className="text-xs font-mono-num text-slate-300 mt-1">
                {miniGameCheck.ok
                  ? `${landmarkMiniGameMeta.rewardPreview} · ${landmarkMiniGameMeta.hoursCost} hrs (${progress.dailyCaps.minigamesPlayed}/${DAILY_LIMITS.minigames} today)`
                  : miniGameCheck.reason}
              </div>
            </button>
          )}

          {/* Luneta Park Unwind (Capped 1/day) */}
          {landmark.id === 'luneta_park' && (
            <button
              type="button"
              disabled={!unwindCheck.ok}
              onClick={() => onQuickLandmarkAction('luneta_unwind', landmark)}
              className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="font-semibold text-sm">Evening Stroll by Rizal Monument (Free)</div>
              <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                {unwindCheck.ok
                  ? '+18 Energy · +6 Social · 1 hour (Max 1/day)'
                  : unwindCheck.reason}
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
