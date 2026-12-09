import React, { useEffect, useState } from 'react';
import {
  CourseQuizQuestion,
  Landmark,
  MiniGameId,
  PartTimeJob,
  RomanceCharacter,
  SchoolZone,
  StudentProgressState,
} from '../game/types';
import {
  getBackgroundMeta,
  getCourseMeta,
  getDailyStoryForDay,
  PART_TIME_JOBS,
  ROMANCE_CHARACTERS,
  STORY_QUESTS,
} from '../game/storyData';
import {
  academicsToGwa,
  canAttendClass,
  canDormStudy,
  canEatCanteenMeal,
  canEatMeal,
  canLibraryStudy,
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
import { getPhCalendarInfo } from '../game/phCalendar';
import { InteriorZone } from '../game/interiorMaps';

export type ActiveInteraction =
  | { type: 'landmark'; landmark: Landmark }
  | { type: 'school_zone'; zone: SchoolZone }
  | { type: 'interior_zone'; zone: InteriorZone; landmark: Landmark }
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
  onTriggerActiveMission: (landmark: Landmark) => void;
  onCompleteSideHustle: (landmark: Landmark) => void;
  onCompleteDailyStory: (landmark: Landmark) => void;
  onStartSideHustle: (job: PartTimeJob, landmark: Landmark) => void;
  onStartMiniGame: (miniGameId: MiniGameId, landmark: Landmark) => void;
  onQuickLandmarkAction: (actionId: string, landmark: Landmark) => void;
  onEnterSchoolCampus: () => void;
  onEnterEstablishment: (landmarkId: string) => void;
  onOpenWardrobe: () => void;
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
  onTriggerActiveMission,
  onCompleteSideHustle,
  onCompleteDailyStory,
  onStartSideHustle,
  onStartMiniGame,
  onQuickLandmarkAction,
  onEnterSchoolCampus,
  onEnterEstablishment,
  onOpenWardrobe,
  onRomanceDate,
  onSubmitQuizResult,
  onClose,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    setSelectedOption(null);
  }, [interaction]);

  // Cleanly separated Priority Cards (Active Story Mission, Side Hustle Delivery, Unique Daily Story)
  // so missions NEVER overlap or block normal station/room functions!
  const renderPriorityBanners = (landmark: Landmark) => {
    const activeQuest = STORY_QUESTS[progress.storyIndex];
    const hasStoryQuestHere = Boolean(
      activeQuest && activeQuest.targetLandmarkId === landmark.id
    );
    const hasHustleDropHere = Boolean(
      progress.activeHustle && progress.activeHustle.dropoffLandmarkId === landmark.id
    );
    const dailyStory = getDailyStoryForDay(progress.day);
    const hasDailyStoryHere =
      dailyStory.targetLandmarkId === landmark.id &&
      !progress.dailyCaps.dailyStoryCompletedToday;

    if (!hasStoryQuestHere && !hasHustleDropHere && !hasDailyStoryHere) {
      return null;
    }

    let missionBlockedReason: string | null = null;
    if (hasStoryQuestHere && activeQuest) {
      if (activeQuest.requiredCash && progress.cash < activeQuest.requiredCash) {
        missionBlockedReason = `Need ₱${activeQuest.requiredCash} cash (currently ₱${Math.round(progress.cash)}). Complete a Side Hustle first!`;
      } else if (progress.storyIndex === STORY_QUESTS.length - 1) {
        if (progress.tuitionPaid < progress.tuitionRequired) {
          const left = progress.tuitionRequired - progress.tuitionPaid;
          missionBlockedReason = `Registrar Hold: Clear remaining ₱${left} Tuition before Final Defense.`;
        } else {
          const course = getCourseMeta(progress.profile.course);
          const gwa = academicsToGwa(progress.academics);
          if (gwa > course.gwaRetentionMax) {
            missionBlockedReason = `Academic Hold: Improve GWA (${gwa.toFixed(2)}) to ≤ ${course.gwaRetentionMax.toFixed(2)} first.`;
          }
        }
      }
    }

    const dailyRewardParts: string[] = [];
    if (dailyStory.rewardCash) dailyRewardParts.push(`+₱${dailyStory.rewardCash}`);
    if (dailyStory.rewardEnergy) {
      dailyRewardParts.push(
        `${dailyStory.rewardEnergy > 0 ? '+' : ''}${dailyStory.rewardEnergy} Energy`
      );
    }
    if (dailyStory.rewardAcademics) dailyRewardParts.push(`+${dailyStory.rewardAcademics} Academics`);
    if (dailyStory.rewardSocial) dailyRewardParts.push(`+${dailyStory.rewardSocial} Social`);

    return (
      <div className="flex flex-col gap-2 pb-2 border-b border-slate-700/80">
        {hasStoryQuestHere && activeQuest && (
          <button
            type="button"
            disabled={Boolean(missionBlockedReason)}
            onClick={() => onTriggerActiveMission(landmark)}
            className="text-left p-3.5 border-2 bg-amber-950/65 hover:bg-amber-900/75 border-amber-400 text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_0_16px_rgba(251,191,36,0.18)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-[10px] text-amber-300">
                ★ ACTIVE STORY MISSION · {activeQuest.chapterLabel.toUpperCase()}
              </span>
              <span className="font-pixel text-[10px] text-amber-200 shrink-0">
                STEP {progress.storyIndex + 1}/{STORY_QUESTS.length}
              </span>
            </div>
            <div className="font-semibold text-sm sm:text-base text-white mt-0.5">
              {activeQuest.promptVerb} — {activeQuest.title}
            </div>
            <div className="text-xs text-amber-100/90 mt-0.5 leading-snug">
              {missionBlockedReason ?? activeQuest.objectiveText}
            </div>
          </button>
        )}

        {hasHustleDropHere && progress.activeHustle && (
          <button
            type="button"
            onClick={() => onCompleteSideHustle(landmark)}
            className="text-left p-3.5 border-2 bg-cyan-950/65 hover:bg-cyan-900/75 border-cyan-400 text-white cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-[10px] text-cyan-300">
                ★ SIDE HUSTLE DELIVERY READY
              </span>
              <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                +₱{progress.activeHustle.payPhp}
              </span>
            </div>
            <div className="font-semibold text-sm text-white mt-0.5">
              Hand Over “{progress.activeHustle.cargoLabel}” ({progress.activeHustle.title})
            </div>
            <div className="text-xs font-mono-num text-cyan-200 mt-0.5">
              Completes active delivery without blocking station functions!
            </div>
          </button>
        )}

        {hasDailyStoryHere && (
          <button
            type="button"
            onClick={() => onCompleteDailyStory(landmark)}
            className="text-left p-3.5 border-2 bg-emerald-950/60 hover:bg-emerald-900/70 border-emerald-400 text-white cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-[10px] text-emerald-300">
                ★ DAY {progress.day} UNIQUE STORY · {dailyStory.title.toUpperCase()}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-emerald-200 shrink-0">
                {dailyRewardParts.join(' · ')}
              </span>
            </div>
            <div className="font-semibold text-sm text-white mt-0.5">
              {dailyStory.actionLabel}
            </div>
            <div className="text-xs text-emerald-100/90 mt-0.5 leading-snug">
              {dailyStory.headline}
            </div>
          </button>
        )}
      </div>
    );
  };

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
          className="pixel-panel-warm w-full max-w-xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-4 sm:p-6 flex flex-col gap-4"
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

  // Dedicated 3D School Campus Interior Room Modal (Room 201, Registrar, Library, Canteen)
  if (interaction.type === 'school_zone') {
    const { zone } = interaction;
    const ubelt = getLandmarkById('ubelt_campus');
    const course = getCourseMeta(progress.profile.course);
    const cal = getPhCalendarInfo(progress.day, progress.hour, progress.profile.course);
    const tuitionLeft = Math.max(0, progress.tuitionRequired - progress.tuitionPaid);
    const classCheck = canAttendClass(progress);
    const libCheck = canLibraryStudy(progress);
    const canteenCheck = canEatCanteenMeal(progress);
    const regMiniCheck = canPlayLandmarkMiniGame(progress, 'registrar_rush');
    const tusokMiniCheck = canPlayLandmarkMiniGame(progress, 'tusok_grill');

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="school-zone-modal-title"
          className="pixel-panel w-full max-w-xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-4 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
            <div>
              <div className="font-pixel text-[10px] text-emerald-300">
                U-BELT CAMPUS · {zone.roomLabel.toUpperCase()} · {cal.weekdayShort}, {cal.dateShort}
              </div>
              <h2
                id="school-zone-modal-title"
                className="font-pixel text-base sm:text-lg text-white mt-0.5"
              >
                {zone.name}
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{zone.description}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-xs px-3 py-1.5 cursor-pointer shrink-0"
            >
              Back
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono-num bg-slate-950/80 border border-slate-800 px-3 py-2 text-slate-300">
            <div>
              Classes:{' '}
              <span className="text-sky-300 font-bold">
                {progress.dailyCaps.classesAttended}/{DAILY_LIMITS.classes}
              </span>
            </div>
            <div>
              Library:{' '}
              <span className="text-violet-300 font-bold">
                {progress.dailyCaps.libraryStudiedToday ? '1/1' : '0/1'}
              </span>
            </div>
            <div>
              Meals:{' '}
              <span className="text-emerald-300 font-bold">
                {progress.dailyCaps.mealsEaten}/{DAILY_LIMITS.meals}
              </span>
            </div>
            <div>
              Mini-Games:{' '}
              <span className="text-fuchsia-300 font-bold">
                {progress.dailyCaps.minigamesPlayed}/{DAILY_LIMITS.minigames}
              </span>
            </div>
          </div>

          {renderPriorityBanners(ubelt)}

          <div className="flex flex-col gap-2.5">
            {zone.actionKind === 'classroom' && (
              <>
                <div className="bg-slate-950/80 border border-slate-700 px-3.5 py-2.5 text-xs text-slate-200">
                  <span className="font-pixel text-[10px] text-amber-300 mr-1.5">SCHEDULE:</span>
                  {cal.period.label}
                  {cal.period.isClassActive && (
                    <span className="text-emerald-300 font-semibold">
                      {' '}
                      (+2 On-Time Bonus active!)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!classCheck.ok}
                  onClick={() => onQuickLandmarkAction('campus_lecture', ubelt)}
                  className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-sm">
                    Attend {course.shortCode} Lecture &amp; Graded Quiz
                  </div>
                  <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                    {classCheck.ok
                      ? `+5 to +${cal.period.isClassActive ? 13 : 11} Academics · -${course.studyDrain} Energy · 2 hrs`
                      : classCheck.reason}
                  </div>
                </button>
              </>
            )}

            {zone.actionKind === 'registrar' && (
              <>
                <button
                  type="button"
                  disabled={tuitionLeft <= 0 || progress.cash < Math.min(400, tuitionLeft)}
                  onClick={() => onQuickLandmarkAction('campus_tuition', ubelt)}
                  className="text-left p-3.5 border-2 bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-sm">
                    {tuitionLeft > 0
                      ? `Pay Tuition Installment In Person (₱${Math.min(400, tuitionLeft)})`
                      : 'Tuition 100% Cleared!'}
                  </div>
                  <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                    {tuitionLeft > 0
                      ? `Remaining balance: ₱${tuitionLeft} · Paid ₱${progress.tuitionPaid}/₱${progress.tuitionRequired}`
                      : `Cleared ₱${progress.tuitionPaid}/₱${progress.tuitionRequired}`}
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!regMiniCheck.ok}
                  onClick={() => onStartMiniGame('registrar_rush', ubelt)}
                  className="text-left p-3.5 border-2 bg-fuchsia-950/35 hover:bg-fuchsia-900/45 border-fuchsia-400/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-sm">
                    Play Mini-Game: Registrar Stamp Rush
                  </div>
                  <div className="text-xs font-mono-num text-fuchsia-200 mt-0.5">
                    {regMiniCheck.ok
                      ? '+4 to +9 Academics · +₱40 to +₱110 Rebate · Stamp clearance windows fast!'
                      : regMiniCheck.reason}
                  </div>
                </button>

                {PART_TIME_JOBS.filter((j) => j.landmarkId === 'ubelt_campus').map((job) => {
                  const jCheck = canStartSideHustle(progress, job);
                  return (
                    <button
                      key={job.id}
                      type="button"
                      disabled={!jCheck.ok}
                      onClick={() => onStartSideHustle(job, ubelt)}
                      className="text-left p-3.5 border-2 bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm">Accept Hustle: {job.title}</span>
                        <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                          +₱{job.payPhp}
                        </span>
                      </div>
                      <div className="text-xs text-cyan-200 mt-0.5">
                        Deliver “{job.cargoLabel}” → {getLandmarkById(job.dropoffLandmarkId).name}
                        {job.recommendedVehicle === 'jeepney' && (
                          <span className="text-amber-300 font-semibold">
                            {' '}
                            · Sarao Jeep +₱{job.vehicleBonusPhp ?? 110}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono-num text-slate-300 mt-1">
                        {jCheck.ok
                          ? `-${job.energyCost} Energy · ${job.hoursCost} hrs · Follow CYAN beacon`
                          : jCheck.reason}
                      </div>
                    </button>
                  );
                })}
              </>
            )}

            {zone.actionKind === 'library' && (
              <button
                type="button"
                disabled={!libCheck.ok}
                onClick={() => onQuickLandmarkAction('campus_library_study', ubelt)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-violet-950/50 border-slate-600 hover:border-violet-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Quiet Research &amp; Reviewer Study ({course.shortCode})
                </div>
                <div className="text-xs font-mono-num text-violet-300 mt-0.5">
                  {libCheck.ok
                    ? '+6 Academics · -14 Energy · 1.5 hrs (Open even on Sundays & Holidays!)'
                    : libCheck.reason}
                </div>
              </button>
            )}

            {zone.actionKind === 'canteen' && (
              <>
                <button
                  type="button"
                  disabled={!canteenCheck.ok}
                  onClick={() => onQuickLandmarkAction('campus_canteen_meal', ubelt)}
                  className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-sm">
                    Buy Student Siomai Rice &amp; Gulaman (₱55)
                  </div>
                  <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                    {canteenCheck.ok
                      ? `-₱55 · +34 Energy · 30 mins (${progress.dailyCaps.mealsEaten}/${DAILY_LIMITS.meals} meals today)`
                      : canteenCheck.reason}
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!tusokMiniCheck.ok}
                  onClick={() => onStartMiniGame('tusok_grill', ubelt)}
                  className="text-left p-3.5 border-2 bg-fuchsia-950/35 hover:bg-fuchsia-900/45 border-fuchsia-400/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-sm">
                    Play Mini-Game: Canteen Tusok-Tusok Grill
                  </div>
                  <div className="text-xs font-mono-num text-fuchsia-200 mt-0.5">
                    {tusokMiniCheck.ok
                      ? 'Flip golden fishballs & kwek-kwek for +16 to +28 Energy & tips!'
                      : tusokMiniCheck.reason}
                  </div>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Dedicated 3D Establishment Interior Station Modal (All 13 Non-School Establishments)
  if (interaction.type === 'interior_zone') {
    const { zone, landmark } = interaction;
    const bg = getBackgroundMeta(progress.profile.background);
    const course = getCourseMeta(progress.profile.course);
    const cal = getPhCalendarInfo(progress.day, progress.hour, progress.profile.course);
    const matchingJobs = PART_TIME_JOBS.filter((j) => j.landmarkId === landmark.id);
    const matchingRomance = ROMANCE_CHARACTERS.find(
      (rc) => rc.favoriteSpotId === landmark.id
    );
    const tuitionLeft = Math.max(0, progress.tuitionRequired - progress.tuitionPaid);
    const landmarkMiniGameId = getLandmarkMiniGameId(landmark.id);
    const landmarkMiniGameMeta = landmarkMiniGameId
      ? getMiniGameMeta(landmarkMiniGameId)
      : null;

    const sleepCheck = canSleepAtDorm(progress);
    const dormStudyCheck = canDormStudy(progress);
    const rentCheck = canPayRentAtDorm(progress);
    const classCheck = canAttendClass(progress);
    const mealCheck = canEatMeal(progress);
    const unwindCheck = canUnwindLuneta(progress);
    const dateCheck = canRomanceDate(progress);
    const miniGameCheck = landmarkMiniGameId
      ? canPlayLandmarkMiniGame(progress, landmarkMiniGameId)
      : null;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="interior-zone-modal-title"
          className="pixel-panel w-full max-w-xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-4 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
            <div>
              <div className="font-pixel text-[10px] text-sky-300">
                {landmark.shortName.toUpperCase()} · {zone.roomLabel.toUpperCase()} · {cal.weekdayShort}, {cal.dateShort}
              </div>
              <h2
                id="interior-zone-modal-title"
                className="font-pixel text-base sm:text-lg text-white mt-0.5"
              >
                {zone.name}
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{zone.description}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-xs px-3 py-1.5 cursor-pointer shrink-0"
            >
              Back
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono-num bg-slate-950/80 border border-slate-800 px-3 py-2 text-slate-300">
            <div>
              Classes:{' '}
              <span className="text-sky-300 font-bold">
                {progress.dailyCaps.classesAttended}/{DAILY_LIMITS.classes}
              </span>
            </div>
            <div>
              Hustles:{' '}
              <span className="text-amber-300 font-bold">
                {progress.dailyCaps.hustlesCompleted}/{DAILY_LIMITS.hustles}
              </span>
            </div>
            <div>
              Meals:{' '}
              <span className="text-emerald-300 font-bold">
                {progress.dailyCaps.mealsEaten}/{DAILY_LIMITS.meals}
              </span>
            </div>
            <div>
              Mini-Games:{' '}
              <span className="text-fuchsia-300 font-bold">
                {progress.dailyCaps.minigamesPlayed}/{DAILY_LIMITS.minigames}
              </span>
            </div>
          </div>

          {renderPriorityBanners(landmark)}

          <div className="flex flex-col gap-2.5">
            {zone.actionKind === 'dorm_sleep' && (
              <button
                type="button"
                disabled={!sleepCheck.ok}
                onClick={() => onQuickLandmarkAction('dorm_sleep', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Sleep Until Tomorrow Morning (6:30 AM)
                </div>
                <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                  {sleepCheck.ok
                    ? '+68 Energy · Starts Next Day & Resets Daily Caps'
                    : sleepCheck.reason}
                </div>
              </button>
            )}

            {zone.actionKind === 'dorm_study' && (
              <button
                type="button"
                disabled={!dormStudyCheck.ok}
                onClick={() => onQuickLandmarkAction('dorm_study', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Review {course.shortCode} Notes at Dorm Desk
                </div>
                <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                  {dormStudyCheck.ok
                    ? '+5 Academics · -15 Energy · 2 hrs (Max 1/day)'
                    : dormStudyCheck.reason}
                </div>
              </button>
            )}

            {zone.actionKind === 'dorm_rent' && (
              <>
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
                {matchingJobs.map((job) => {
                  const jCheck = canStartSideHustle(progress, job);
                  return (
                    <button
                      key={job.id}
                      type="button"
                      disabled={!jCheck.ok}
                      onClick={() => onStartSideHustle(job, landmark)}
                      className="text-left p-3.5 border-2 bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm">Accept Hustle: {job.title}</span>
                        <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                          +₱{job.payPhp}
                        </span>
                      </div>
                      <div className="text-xs text-cyan-200 mt-0.5">
                        Deliver “{job.cargoLabel}” → {getLandmarkById(job.dropoffLandmarkId).name}
                        {job.recommendedVehicle === 'motorbike' && (
                          <span className="text-emerald-300 font-semibold">
                            {' '}
                            · Grab Moto +₱{job.vehicleBonusPhp ?? 100}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono-num text-slate-300 mt-1">
                        {jCheck.ok
                          ? `-${job.energyCost} Energy · ${job.hoursCost} hrs · Hop on your parked Grab Motorbike!`
                          : jCheck.reason}
                      </div>
                    </button>
                  );
                })}
              </>
            )}

            {zone.actionKind === 'wardrobe' && (
              <button
                type="button"
                onClick={onOpenWardrobe}
                className="text-left p-3.5 border-2 bg-amber-950/50 hover:bg-amber-900/60 border-amber-400 text-white cursor-pointer"
              >
                <div className="font-semibold text-sm text-amber-200">
                  Open Dorm Wardrobe &amp; Mirror
                </div>
                <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                  Change Hair Style, Glasses/Cap, Outfit, Pants, and Backpack anytime without losing progress!
                </div>
              </button>
            )}

            {zone.actionKind === 'campus_class' && (
              <button
                type="button"
                disabled={!classCheck.ok}
                onClick={() => onQuickLandmarkAction('campus_lecture', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Attend {course.shortCode} Lecture &amp; Graded Quiz
                </div>
                <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                  {classCheck.ok
                    ? `+5 to +13 Academics · -${course.studyDrain} Energy · 2 hrs (${SCHOOL_HOURS.open} AM–8 PM)`
                    : classCheck.reason}
                </div>
              </button>
            )}

            {zone.actionKind === 'campus_tuition' && (
              <button
                type="button"
                disabled={tuitionLeft <= 0 || progress.cash < Math.min(400, tuitionLeft)}
                onClick={() => onQuickLandmarkAction('campus_tuition', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-amber-950/50 border-slate-600 hover:border-amber-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  {tuitionLeft > 0
                    ? `Pay Tuition Installment (₱${Math.min(400, tuitionLeft)})`
                    : 'Tuition 100% Cleared!'}
                </div>
                <div className="text-xs font-mono-num text-amber-300 mt-0.5">
                  {tuitionLeft > 0
                    ? `Remaining balance: ₱${tuitionLeft} · Paid ₱${progress.tuitionPaid}/₱${progress.tuitionRequired}`
                    : `Cleared ₱${progress.tuitionPaid}/₱${progress.tuitionRequired}`}
                </div>
              </button>
            )}

            {zone.actionKind === 'eat_meal' && (
              <button
                type="button"
                disabled={!mealCheck.ok}
                onClick={() => onQuickLandmarkAction('eat_meal', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Order Budget Student Meal / Kape (₱65)
                </div>
                <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                  {mealCheck.ok
                    ? `-₱65 · +32 Energy · 45 mins (${progress.dailyCaps.mealsEaten}/${DAILY_LIMITS.meals} today)`
                    : mealCheck.reason}
                </div>
              </button>
            )}

            {zone.actionKind === 'side_hustle' &&
              matchingJobs.map((job) => {
                const jobCheck = canStartSideHustle(progress, job);
                return (
                  <button
                    key={job.id}
                    type="button"
                    disabled={!jobCheck.ok}
                    onClick={() => onStartSideHustle(job, landmark)}
                    className="text-left p-3.5 border-2 bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm">
                        Accept Hustle: {job.title}
                      </span>
                      <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                        +₱
                        {job.payPhp +
                          (job.preferredCourse === progress.profile.course
                            ? job.bonusPhp
                            : 0)}
                      </span>
                    </div>
                    <div className="text-xs text-cyan-200 mt-0.5">
                      Deliver “{job.cargoLabel}” → {getLandmarkById(job.dropoffLandmarkId).name}
                      {job.recommendedVehicle === 'motorbike' && (
                        <span className="text-emerald-300 font-semibold">
                          {' '}
                          · Grab Moto +₱{job.vehicleBonusPhp ?? 100}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono-num text-slate-300 mt-1">
                      {jobCheck.ok
                        ? `-${job.energyCost} Energy · ${job.hoursCost} hrs · Follow CYAN beacon to get paid`
                        : jobCheck.reason}
                    </div>
                  </button>
                );
              })}

            {zone.actionKind === 'romance_date' && matchingRomance && (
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

            {zone.actionKind === 'minigame' &&
              landmarkMiniGameId &&
              landmarkMiniGameMeta &&
              miniGameCheck && (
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

            {zone.actionKind === 'luneta_unwind' && (
              <button
                type="button"
                disabled={!unwindCheck.ok}
                onClick={() => onQuickLandmarkAction('luneta_unwind', landmark)}
                className="text-left p-3.5 border-2 bg-slate-900 hover:bg-emerald-950/50 border-slate-600 hover:border-emerald-400 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="font-semibold text-sm">
                  Evening Stroll by Rizal Monument (Free)
                </div>
                <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                  {unwindCheck.ok
                    ? '+18 Energy · +6 Social · 1 hour (Max 1/day)'
                    : unwindCheck.reason}
                </div>
              </button>
            )}

            {zone.actionKind === 'quest_hub' && (
              <div className="bg-slate-950/80 border border-slate-700 p-3.5 text-xs text-slate-200 leading-relaxed">
                This landmark station is open for active story milestones and campus errands. Check your top-left Quest Tracker to see when a semester mission brings you here!
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Landmark Hub Menu (Strict Anti-Cheat Caps + Physical Cross-City Side Hustles)
  const { landmark } = interaction;
  const bg = getBackgroundMeta(progress.profile.background);
  const course = getCourseMeta(progress.profile.course);
  const matchingJobs = PART_TIME_JOBS.filter((j) => j.landmarkId === landmark.id);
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
        className="pixel-panel w-full max-w-xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-4 sm:p-6 flex flex-col gap-4"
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

        {renderPriorityBanners(landmark)}

        <div className="flex flex-col gap-2.5">
          {/* Separate 3D Interior Entry */}
          {landmark.id === 'ubelt_campus' ? (
            <button
              type="button"
              onClick={onEnterSchoolCampus}
              className="text-left p-3.5 border-2 bg-emerald-950/55 hover:bg-emerald-900/65 border-emerald-400 text-white cursor-pointer"
            >
              <div className="font-semibold text-sm text-emerald-200">
                Walk Inside Campus (School Interior Map)
              </div>
              <div className="text-xs font-mono-num text-emerald-300 mt-0.5">
                Explore Room 201, Registrar, Library, ₱55 Canteen &amp; Campus Classmates!
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onEnterEstablishment(landmark.id)}
              className="text-left p-3.5 border-2 bg-sky-950/55 hover:bg-sky-900/65 border-sky-400 text-white cursor-pointer"
            >
              <div className="font-semibold text-sm text-sky-200">
                Walk Inside {landmark.shortName} (Interior Map)
              </div>
              <div className="text-xs font-mono-num text-sky-300 mt-0.5">
                Explore true-to-scale rooms, stations, and local NPCs inside!
              </div>
            </button>
          )}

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
                    ? `+5 to +13 Academics · -${course.studyDrain} Energy · 2 hrs (${SCHOOL_HOURS.open} AM–8 PM)`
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

          {/* Real Physical Cross-City Side Hustle Contracts (including Grab Motorbike Deliveries!) */}
          {matchingJobs.map((job) => {
            const jobCheck = canStartSideHustle(progress, job);
            return (
              <button
                key={job.id}
                type="button"
                disabled={!jobCheck.ok}
                onClick={() => onStartSideHustle(job, landmark)}
                className="text-left p-3.5 border-2 bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/80 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm">
                    Accept Hustle: {job.title}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                    +₱
                    {job.payPhp +
                      (job.preferredCourse === progress.profile.course
                        ? job.bonusPhp
                        : 0)}
                  </span>
                </div>
                <div className="text-xs text-cyan-200 mt-0.5">
                  Deliver “{job.cargoLabel}” → {getLandmarkById(job.dropoffLandmarkId).name}
                  {job.recommendedVehicle === 'motorbike' && (
                    <span className="text-emerald-300 font-semibold">
                      {' '}
                      · Grab Moto +₱{job.vehicleBonusPhp ?? 100}
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-num text-slate-300 mt-1">
                  {jobCheck.ok
                    ? `-${job.energyCost} Energy · ${job.hoursCost} hrs · Follow CYAN beacon to get paid`
                    : jobCheck.reason}
                </div>
              </button>
            );
          })}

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
