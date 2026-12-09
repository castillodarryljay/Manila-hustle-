import React, { useState } from 'react';
import {
  getBackgroundMeta,
  getCourseMeta,
  PART_TIME_JOBS,
  ROMANCE_CHARACTERS,
  STORY_QUESTS,
} from '../game/storyData';
import {
  academicsToGwa,
  canPlayLandmarkMiniGame,
  DAILY_LIMITS,
  evaluateGraduationEligibility,
} from '../game/simulation';
import { getLandmarkById } from '../game/manilaMap';
import { ALL_MINI_GAME_IDS, getMiniGameMeta } from '../game/minigames';
import { getCourseWeekdayTimetable, getPhCalendarInfo } from '../game/phCalendar';
import { formatManilaTime } from '../game/simulation';
import { MiniGameId, StudentProgressState } from '../game/types';

interface StudentDashboardProps {
  progress: StudentProgressState;
  onSaveGame: () => void;
  onLaunchMiniGame: (miniGameId: MiniGameId) => void;
  onClose: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  progress,
  onSaveGame,
  onLaunchMiniGame,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'schedule' | 'jobs' | 'minigames' | 'romance'>('overview');

  const course = getCourseMeta(progress.profile.course);
  const bg = getBackgroundMeta(progress.profile.background);
  const elig = evaluateGraduationEligibility(progress);
  const gwa = academicsToGwa(progress.academics);
  const tuitionLeft = Math.max(0, progress.tuitionRequired - progress.tuitionPaid);
  const activeQuest = STORY_QUESTS[progress.storyIndex];
  const cal = getPhCalendarInfo(progress.day, progress.hour, progress.profile.course);
  const timetable = getCourseWeekdayTimetable(progress.profile.course);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="portal-title"
        className="pixel-panel w-full max-w-4xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-3.5 sm:p-6 flex flex-col gap-4"
      >
        {/* Top bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <h2 id="portal-title" className="font-pixel text-base sm:text-lg text-sky-300">
              Student Survival Portal · {progress.profile.name}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {course.title} · {cal.fullDateLabel} · {cal.termLabel}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSaveGame}
              className="pixel-btn bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-300 font-pixel text-[11px] px-3 py-2 cursor-pointer whitespace-nowrap"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-white border-slate-500 font-pixel text-[11px] px-3 py-2 cursor-pointer whitespace-nowrap"
            >
              Close [Tab]
            </button>
          </div>
        </div>

        {/* Interactive segmented tab selector */}
        <div className="shrink-0 flex items-center gap-1.5 border-b border-slate-800 pb-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-sky-900/70 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Quests &amp; Rules
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'schedule'
                ? 'bg-emerald-900/70 border-emerald-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            PH Schedule
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'jobs'
                ? 'bg-cyan-900/70 border-cyan-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Side Hustles ({PART_TIME_JOBS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('minigames')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'minigames'
                ? 'bg-fuchsia-900/70 border-fuchsia-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Mini-Games ({ALL_MINI_GAME_IDS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('romance')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'romance'
                ? 'bg-rose-900/70 border-rose-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Campus Circle
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Resource Levels & Daily Rules */}
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-2 gap-2.5 font-mono-num">
                <div className="bg-slate-900/90 border border-slate-700 p-3">
                  <div className="text-[10px] font-pixel text-slate-400">WALLET CASH</div>
                  <div className="text-xl font-bold text-amber-300 mt-1">
                    ₱{Math.round(progress.cash)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Allowance ₱{bg.weeklyAllowance}/wk*
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-700 p-3">
                  <div className="text-[10px] font-pixel text-slate-400">CURRENT GWA</div>
                  <div
                    className={`text-xl font-bold mt-1 ${
                      elig.gwaOk ? 'text-emerald-300' : 'text-red-400'
                    }`}
                  >
                    {gwa.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Cutoff ≤ {course.gwaRetentionMax.toFixed(2)}
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-700 p-3">
                  <div className="text-[10px] font-pixel text-slate-400">ENERGY</div>
                  <div className="text-xl font-bold text-sky-300 mt-1">
                    {Math.round(progress.energy)}/100
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Sleep at Dorm (after 6 PM)
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-700 p-3">
                  <div className="text-[10px] font-pixel text-slate-400">DAILY QUOTAS</div>
                  <div className="text-xs font-bold text-emerald-300 mt-1">
                    Class {progress.dailyCaps.classesAttended}/{DAILY_LIMITS.classes} · Hustle{' '}
                    {progress.dailyCaps.hustlesCompleted}/{DAILY_LIMITS.hustles}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Meals {progress.dailyCaps.mealsEaten}/{DAILY_LIMITS.meals} · Mini-Games{' '}
                    {progress.dailyCaps.minigamesPlayed}/{DAILY_LIMITS.minigames}
                  </div>
                </div>
              </div>

              {/* Graduation Eligibility Checklist & In-Person Payment Rules (No Remote Menu Payment Cheats!) */}
              <div className="bg-slate-900/90 border-2 border-slate-700 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-pixel text-xs text-amber-300">
                    Graduation Eligibility Checklist
                  </h3>
                  <span
                    className={`font-pixel text-[10px] ${
                      elig.eligible ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {elig.eligible ? 'CLEARED FOR DEFENSE' : 'IN PROGRESS'}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">
                      Academic GWA (≤ {course.gwaRetentionMax.toFixed(2)})
                    </span>
                    <span className={`font-mono-num font-bold ${elig.gwaOk ? 'text-emerald-400' : 'text-red-400'}`}>
                      {elig.gwaOk ? 'PASS' : 'AT RISK'} ({gwa.toFixed(2)})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Tuition Clearance</span>
                    <span className={`font-mono-num font-bold ${elig.tuitionOk ? 'text-emerald-400' : 'text-amber-300'}`}>
                      ₱{progress.tuitionPaid} / ₱{progress.tuitionRequired}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Progressive Story Quests</span>
                    <span className="font-mono-num font-bold text-sky-300">
                      {elig.missionsCompleted} / {elig.missionsRequired}
                    </span>
                  </div>
                  {bg.scholarshipGwaCap !== null && (
                    <div className="flex justify-between">
                      <span className="text-slate-300">
                        Iskolar Grant (GWA ≤ {bg.scholarshipGwaCap.toFixed(2)})
                      </span>
                      <span className={`font-mono-num font-bold ${elig.scholarshipActive ? 'text-emerald-400' : 'text-red-400'}`}>
                        {elig.scholarshipActive ? 'ACTIVE' : 'PROBATION'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Clear In-Person Rules Box */}
                <div className="pt-2.5 border-t border-slate-800 space-y-1 text-[11px] text-slate-300 leading-relaxed">
                  <div className="font-pixel text-[10px] text-sky-300">
                    REAL-LIFE STUDENT RULES (NO SHORTCUTS)
                  </div>
                  <div>
                    • <strong className="text-white">Tuition ({tuitionLeft > 0 ? `₱${tuitionLeft} left` : 'Cleared'}):</strong>{' '}
                    Must be paid in person at U-Belt Campus Registrar.
                  </div>
                  <div>
                    • <strong className="text-white">Rent (₱{bg.weeklyRent}/wk):</strong>{' '}
                    Must be paid in person to Aling Nena at Sampaloc Dorm.
                  </div>
                  <div>
                    • <strong className="text-white">Transit &amp; Hustles:</strong>{' '}
                    Walk/drive near a route stop to board transit; physically deliver cargo to earn hustle pay.
                  </div>
                  <div>
                    • <strong className="text-white">*Weekly Allowance:</strong>{' '}
                    Only sent on Day 7 if you completed classes, quests, or hustles that week.
                  </div>
                </div>
              </div>
            </div>

            {/* Active Quests & Looming Deadlines */}
            <div className="lg:col-span-6 space-y-4">
              {activeQuest && (
                <div className="bg-amber-950/30 border-2 border-amber-500/70 p-4">
                  <div className="font-pixel text-[10px] text-amber-300">
                    QUEST {progress.storyIndex + 1}/{STORY_QUESTS.length} · {activeQuest.chapterLabel}
                  </div>
                  <h3 className="font-semibold text-sm text-white mt-1">
                    {activeQuest.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {activeQuest.objectiveText}
                  </p>
                  <div className="text-xs text-amber-200 mt-2 font-mono-num">
                    Gold Beacon: {getLandmarkById(activeQuest.targetLandmarkId).name}
                  </div>
                </div>
              )}

              {progress.activeHustle && (
                <div className="bg-cyan-950/35 border-2 border-cyan-500/70 p-4">
                  <div className="font-pixel text-[10px] text-cyan-300">
                    ACTIVE SIDE HUSTLE DELIVERY
                  </div>
                  <h3 className="font-semibold text-sm text-white mt-1">
                    {progress.activeHustle.title} (+₱{progress.activeHustle.payPhp})
                  </h3>
                  <div className="text-xs text-cyan-200 mt-1 font-mono-num">
                    Cyan Beacon: Deliver {progress.activeHustle.cargoLabel} →{' '}
                    {getLandmarkById(progress.activeHustle.dropoffLandmarkId).name}
                  </div>
                </div>
              )}

              <div className="bg-slate-900/90 border border-slate-700 p-4">
                <h3 className="font-pixel text-xs text-slate-200 mb-3">
                  Looming Deadlines
                </h3>
                <div className="space-y-2.5">
                  {progress.deadlines.map((dl) => {
                    const daysLeft = dl.dueDay - progress.day;
                    const urgent = !dl.completed && daysLeft <= 3;
                    return (
                      <div
                        key={dl.id}
                        className="flex items-center justify-between gap-3 border-b border-slate-800 pb-2 last:border-0 last:pb-0 text-xs"
                      >
                        <div>
                          <div
                            className={`font-semibold ${
                              dl.completed ? 'line-through text-slate-500' : 'text-white'
                            }`}
                          >
                            {dl.title}
                          </div>
                          {dl.amountDue !== undefined && !dl.completed && (
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              Amount: ₱{dl.amountDue}
                            </div>
                          )}
                        </div>
                        <div
                          className={`font-mono-num font-bold shrink-0 ${
                            dl.completed
                              ? 'text-emerald-400'
                              : urgent
                              ? 'text-red-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {dl.completed
                            ? 'DONE'
                            : daysLeft <= 0
                            ? 'OVERDUE'
                            : `Day ${dl.dueDay} (${daysLeft}d)`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Current PH Date & Live Schedule Block */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900/95 border-2 border-emerald-500/70 p-4 space-y-2">
                <div className="font-pixel text-[10px] text-emerald-300">
                  PHILIPPINE ACADEMIC CALENDAR
                </div>
                <div className="font-pixel text-base text-white">{cal.fullDateLabel}</div>
                <div className="text-xs font-mono-num text-amber-300">
                  {cal.termLabel} · {formatManilaTime(progress.hour)} (Day {progress.day})
                </div>
                <div className="pt-2 border-t border-slate-800">
                  <div className="text-[10px] font-pixel text-slate-400">CURRENT PERIOD</div>
                  <div className="text-sm font-semibold text-white mt-0.5">
                    {cal.period.label}
                  </div>
                  <div className="text-xs text-sky-300 mt-0.5">
                    Location: {cal.period.room}
                    {cal.period.isClassActive && (
                      <span className="text-emerald-300 font-semibold">
                        {' '}
                        · +2 On-Time Academics Bonus!
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Real Philippine National Holidays */}
              <div className="bg-slate-900/90 border border-slate-700 p-4 space-y-2.5">
                <h3 className="font-pixel text-xs text-rose-300">
                  PH National Holidays (Walang Pasok)
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Regular lectures suspend on Sundays and Philippine National Holidays. The University Library, School Canteen, and Manila side hustles stay open!
                </p>
                <div className="space-y-1.5 text-xs font-mono-num pt-1">
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-200">Aug 21 (Day 11)</span>
                    <span className="text-rose-300">Ninoy Aquino Day</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-200">Aug 25 (Day 15)</span>
                    <span className="text-rose-300">National Heroes Day</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-200">Every Saturday</span>
                    <span className="text-sky-300">8:00 AM–12:30 PM NSTP / Lab</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-200">Every Sunday</span>
                    <span className="text-amber-300">Rest / Family &amp; Review Day</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Course-Specific Weekday Timetable */}
            <div className="lg:col-span-7 bg-slate-900/90 border border-slate-700 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-pixel text-xs text-sky-300">
                  {course.shortCode} Weekday Timetable (Mon–Fri)
                </h3>
                <span className="text-[10px] font-mono-num text-slate-400">
                  1 hr = 75s real time
                </span>
              </div>
              <div className="space-y-2">
                {timetable.map((slot) => {
                  const isNow =
                    !cal.isWeekend &&
                    !cal.holidayName &&
                    progress.hour >= slot.startHour &&
                    progress.hour < slot.endHour;
                  return (
                    <div
                      key={slot.timeRange}
                      className={`p-2.5 border text-xs flex flex-wrap items-center justify-between gap-2 ${
                        isNow
                          ? 'bg-emerald-950/60 border-emerald-400 text-white'
                          : 'bg-slate-950/75 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num text-[11px] text-amber-300 font-bold">
                          {slot.timeRange}
                          {isNow && (
                            <span className="ml-2 text-emerald-300 font-pixel text-[9px]">
                              NOW
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-white mt-0.5">{slot.label}</div>
                      </div>
                      <div className="text-[11px] font-mono-num text-sky-300 shrink-0">
                        {slot.room}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'jobs' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PART_TIME_JOBS.map((job) => {
              const pickupLm = getLandmarkById(job.landmarkId);
              const dropLm = getLandmarkById(job.dropoffLandmarkId);
              const hasBonus = job.preferredCourse === progress.profile.course;
              const totalPay = job.payPhp + (hasBonus ? job.bonusPhp : 0);
              return (
                <div
                  key={job.id}
                  className="bg-slate-900/90 border-2 border-slate-700 p-4 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-semibold text-sm text-white">{job.title}</h3>
                      <span className="font-mono-num text-sm font-bold text-amber-300">
                        +₱{totalPay}
                      </span>
                    </div>
                    <div className="text-[11px] text-cyan-300 mt-0.5 font-mono-num">
                      Pickup: {pickupLm.shortName} → Dropoff: {dropLm.shortName}
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {job.description}
                    </p>
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-400 border-t border-slate-800 pt-2">
                    Cost: -{job.energyCost} Energy · {job.hoursCost} hrs · Max {DAILY_LIMITS.hustles}/day
                    {job.recommendedVehicle && (
                      <span className="text-amber-300">
                        {' '}
                        ·{' '}
                        {job.recommendedVehicle === 'motorbike'
                          ? 'Grab Moto'
                          : job.recommendedVehicle === 'tricycle'
                          ? 'TODA Trike'
                          : job.recommendedVehicle === 'jeepney'
                          ? 'Sarao Jeep'
                          : 'Taxi'}{' '}
                        +₱{job.vehicleBonusPhp ?? 100}
                      </span>
                    )}
                    {hasBonus && (
                      <span className="text-emerald-400"> · +₱{job.bonusPhp} {course.shortCode} Bonus</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'minigames' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/85 border border-slate-700 px-3.5 py-2 text-xs font-mono-num">
              <span className="text-fuchsia-300 font-bold">
                10 Playable Manila Mini-Games
              </span>
              <span className="text-slate-300">
                Played Today: {progress.dailyCaps.minigamesPlayed}/{DAILY_LIMITS.minigames}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ALL_MINI_GAME_IDS.map((mgId, index) => {
                const meta = getMiniGameMeta(mgId);
                const check = canPlayLandmarkMiniGame(progress, mgId);
                return (
                  <div
                    key={mgId}
                    className="bg-slate-900/90 border-2 border-slate-700 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-[10px] text-fuchsia-300">
                          #{index + 1} · {meta.storyTag}
                        </span>
                        <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                          {meta.hoursCost} hrs
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm text-white mt-0.5">{meta.title}</h3>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{meta.subtitle}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
                      <span className="text-[11px] font-mono-num text-emerald-300 truncate">
                        {check.ok ? meta.rewardPreview : check.reason}
                      </span>
                      <button
                        type="button"
                        disabled={!check.ok}
                        onClick={() => onLaunchMiniGame(mgId)}
                        className="pixel-btn bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-45 disabled:cursor-not-allowed text-white border-fuchsia-300 font-pixel text-[10px] px-3 py-1.5 cursor-pointer shrink-0"
                      >
                        Play
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'romance' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ROMANCE_CHARACTERS.map((rc) => {
              const level = progress.romance[rc.id];
              const spot = getLandmarkById(rc.favoriteSpotId);
              const stage =
                level >= 75
                  ? 'Official Partner'
                  : level >= 45
                  ? 'Mutual Crush'
                  : level >= 20
                  ? 'Close Friend'
                  : 'Acquaintance';
              return (
                <div
                  key={rc.id}
                  className="bg-slate-900/90 border-2 border-slate-700 p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 border-2 border-white/40 flex items-center justify-center font-pixel text-sm text-white shrink-0"
                      style={{ backgroundColor: rc.color }}
                    >
                      {rc.name[0]}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-white truncate">
                        {rc.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{rc.role}</div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono-num mb-1">
                      <span className="text-rose-300">{stage}</span>
                      <span className="text-white">{level}/100</span>
                    </div>
                    <div className="h-2.5 bg-slate-950 border border-slate-700">
                      <div
                        className="h-full bg-rose-500"
                        style={{ width: `${level}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{rc.bio}</p>
                  <div className="text-[11px] text-amber-200 border-t border-slate-800 pt-2">
                    Hangout Spot: {spot.name}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
