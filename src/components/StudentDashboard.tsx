import React, { useState } from 'react';
import {
  getBackgroundMeta,
  getCourseMeta,
  PART_TIME_JOBS,
  ROMANCE_CHARACTERS,
  STORY_MISSIONS,
} from '../game/storyData';
import {
  academicsToGwa,
  evaluateGraduationEligibility,
} from '../game/simulation';
import { getLandmarkById } from '../game/manilaMap';
import { StudentProgressState } from '../game/types';

interface StudentDashboardProps {
  progress: StudentProgressState;
  onPayTuitionInstallment: (amount: number) => void;
  onPayRentEarly: () => void;
  onSaveGame: () => void;
  onClose: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  progress,
  onPayTuitionInstallment,
  onPayRentEarly,
  onSaveGame,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'jobs' | 'romance'>('overview');

  const course = getCourseMeta(progress.profile.course);
  const bg = getBackgroundMeta(progress.profile.background);
  const elig = evaluateGraduationEligibility(progress);
  const gwa = academicsToGwa(progress.academics);
  const tuitionLeft = Math.max(0, progress.tuitionRequired - progress.tuitionPaid);
  const installment = Math.min(400, tuitionLeft);
  const activeMission = STORY_MISSIONS[progress.storyIndex];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="portal-title"
        className="pixel-panel w-full max-w-4xl max-h-[92vh] overflow-y-auto pixel-scroll p-4 sm:p-6 flex flex-col gap-4"
      >
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <h2 id="portal-title" className="font-pixel text-base sm:text-lg text-sky-300">
              Student Survival Portal · {progress.profile.name}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {course.title} · {bg.title} · Day {progress.day}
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
        <div className="flex items-center gap-1.5 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-sky-900/70 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Resources &amp; Deadlines
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`px-3.5 py-2 font-pixel text-xs cursor-pointer border-2 whitespace-nowrap ${
              activeTab === 'jobs'
                ? 'bg-amber-900/70 border-amber-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Part-Time Jobs ({PART_TIME_JOBS.length})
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
            Campus Romance
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Resource Levels */}
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-2 gap-2.5 font-mono-num">
                <div className="bg-slate-900/90 border border-slate-700 p-3">
                  <div className="text-[10px] font-pixel text-slate-400">WALLET CASH</div>
                  <div className="text-xl font-bold text-amber-300 mt-1">
                    ₱{Math.round(progress.cash)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Allowance ₱{bg.weeklyAllowance}/wk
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
                    Rest at Sampaloc Dorm
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-700 p-3">
                  <div className="text-[10px] font-pixel text-slate-400">SOCIAL STANDING</div>
                  <div className="text-xl font-bold text-rose-300 mt-1">
                    {Math.round(progress.social)}/100
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Campus &amp; Org Rep
                  </div>
                </div>
              </div>

              {/* Graduation Eligibility Status */}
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
                    <span className="text-slate-300">Story Academic Milestones</span>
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

                {/* Quick Tuition & Rent Payment Controls */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                  {tuitionLeft > 0 && (
                    <button
                      type="button"
                      disabled={progress.cash < installment}
                      onClick={() => onPayTuitionInstallment(installment)}
                      className={`pixel-btn font-pixel text-[10px] px-3 py-2 ${
                        progress.cash >= installment
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      Pay Tuition ₱{installment}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={progress.cash < bg.weeklyRent}
                    onClick={onPayRentEarly}
                    className={`pixel-btn font-pixel text-[10px] px-3 py-2 ${
                      progress.cash >= bg.weeklyRent
                        ? 'bg-sky-700 hover:bg-sky-600 text-white border-sky-300 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    Prepay Rent ₱{bg.weeklyRent}
                  </button>
                </div>
              </div>
            </div>

            {/* Looming Deadlines & Active Story Quest */}
            <div className="lg:col-span-6 space-y-4">
              {activeMission && (
                <div className="bg-amber-950/30 border-2 border-amber-500/70 p-4">
                  <div className="font-pixel text-[10px] text-amber-300">
                    ACTIVE STORY · {activeMission.chapterLabel}
                  </div>
                  <h3 className="font-semibold text-sm text-white mt-1">
                    {activeMission.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {activeMission.brief}
                  </p>
                  <div className="text-xs text-amber-200 mt-2 font-mono-num">
                    Target: {getLandmarkById(activeMission.landmarkId).name}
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

        {activeTab === 'jobs' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PART_TIME_JOBS.map((job) => {
              const lm = getLandmarkById(job.landmarkId);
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
                    <div className="text-[11px] text-sky-300 mt-0.5">
                      Location: {lm.name} ({lm.shortName})
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {job.description}
                    </p>
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-400 border-t border-slate-800 pt-2">
                    Cost: -{job.energyCost} Energy · {job.hoursCost} hrs
                    {hasBonus && (
                      <span className="text-emerald-400"> · +₱{job.bonusPhp} {course.shortCode} Bonus</span>
                    )}
                  </div>
                </div>
              );
            })}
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
