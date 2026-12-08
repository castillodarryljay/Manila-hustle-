import React, { useState } from 'react';
import { CharacterCustomization } from '../game/types';
import { BACKGROUNDS, COURSES } from '../game/storyData';
import { DEFAULT_CUSTOMIZATION } from '../game/simulation';

interface CharacterCreatorProps {
  initialValue?: CharacterCustomization;
  onBack: () => void;
  onConfirm: (custom: CharacterCustomization) => void;
}

const SKIN_TONES = [
  { label: 'Fair', hex: '#f1c29b' },
  { label: 'Warm', hex: '#d9a072' },
  { label: 'Moreno', hex: '#b67847' },
  { label: 'Deep', hex: '#8d5524' },
];

const HAIR_COLORS = [
  { label: 'Jet Black', hex: '#1f1b18' },
  { label: 'Dark Brown', hex: '#4a3222' },
  { label: 'Chestnut', hex: '#7c4728' },
  { label: 'Dyed Slate', hex: '#334155' },
];

const OUTFIT_COLORS = [
  { label: 'U-Belt Blue', hex: '#1d4ed8' },
  { label: 'UP Maroon', hex: '#991b1b' },
  { label: 'Taft Green', hex: '#15803d' },
  { label: 'Gold & Black', hex: '#ca8a04' },
];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  initialValue = DEFAULT_CUSTOMIZATION,
  onBack,
  onConfirm,
}) => {
  const [name, setName] = useState(initialValue.name);
  const [skinTone, setSkinTone] = useState(initialValue.skinTone);
  const [hairColor, setHairColor] = useState(initialValue.hairColor);
  const [outfitColor, setOutfitColor] = useState(initialValue.outfitColor);
  const [background, setBackground] = useState(initialValue.background);
  const [course, setCourse] = useState(initialValue.course);
  const [nameError, setNameError] = useState('');

  const selectedBg = BACKGROUNDS.find((b) => b.id === background) ?? BACKGROUNDS[0];
  const selectedCourse = COURSES.find((c) => c.id === course) ?? COURSES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Please enter your student name.');
      return;
    }
    onConfirm({
      name: trimmed.slice(0, 18),
      skinTone,
      hairColor,
      outfitColor,
      background,
      course,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/75">
      <form
        onSubmit={handleSubmit}
        className="pixel-panel w-full max-w-4xl max-h-[92vh] overflow-y-auto pixel-scroll p-5 sm:p-7 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-700 pb-3">
          <div>
            <h1 className="font-pixel text-lg sm:text-xl text-amber-300">
              Student Enrollment Profile
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Your background and degree track reshape tuition pressure, starting cash, and job bonuses.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 text-xs font-pixel px-3 py-2 cursor-pointer whitespace-nowrap"
          >
            Back
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column: Live 8-bit Sprite Preview + Name & Colors */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-[#1b2430] border-2 border-slate-700 p-4 flex flex-col items-center">
              <svg
                viewBox="0 0 64 64"
                className="w-28 h-28 pixel-canvas"
                role="img"
                aria-label="8-bit student sprite preview"
              >
                {/* Sampaloc sidewalk tile */}
                <rect x="4" y="48" width="56" height="12" fill="#334155" />
                <ellipse cx="32" cy="52" rx="14" ry="4" fill="rgba(0,0,0,0.45)" />
                {/* Legs */}
                <rect x="24" y="41" width="6" height="11" fill="#1e293b" />
                <rect x="34" y="41" width="6" height="11" fill="#1e293b" />
                {/* Backpack */}
                <rect x="16" y="25" width="6" height="16" fill="#b45309" />
                {/* Uniform */}
                <rect x="21" y="24" width="22" height="18" fill={outfitColor} />
                <rect x="28" y="24" width="8" height="4" fill="#f8fafc" />
                {/* Head */}
                <rect x="22" y="10" width="20" height="14" fill={skinTone} />
                {/* Hair */}
                <rect x="20" y="6" width="24" height="7" fill={hairColor} />
                <rect x="20" y="11" width="4" height="6" fill={hairColor} />
                {/* Eyes */}
                <rect x="27" y="15" width="3" height="3" fill="#0f172a" />
                <rect x="35" y="15" width="3" height="3" fill="#0f172a" />
              </svg>
              <div className="mt-2 font-pixel text-sm text-amber-200 truncate max-w-full">
                {name.trim() || 'Student'}
              </div>
              <div className="text-xs text-slate-400 font-mono-num">
                {selectedCourse.shortCode} · Starts ₱{selectedBg.startingCash}
              </div>
            </div>

            <div>
              <label
                htmlFor="student-name-input"
                className="block text-xs font-pixel text-slate-300 mb-1.5"
              >
                Student Name
              </label>
              <input
                id="student-name-input"
                type="text"
                value={name}
                maxLength={18}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="Enter name..."
                className="w-full bg-slate-900 border-2 border-slate-600 focus:border-amber-400 outline-none px-3 py-2 text-sm text-white"
              />
              {nameError && (
                <p className="text-xs text-red-400 mt-1" role="alert">
                  {nameError}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <span className="block text-xs text-slate-300 mb-1.5">Skin Tone</span>
                <div className="flex items-center gap-2">
                  {SKIN_TONES.map((s) => (
                    <button
                      key={s.hex}
                      type="button"
                      aria-label={`Skin tone ${s.label}`}
                      onClick={() => setSkinTone(s.hex)}
                      className={`w-9 h-9 border-2 cursor-pointer ${
                        skinTone === s.hex ? 'border-amber-300 scale-105' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs text-slate-300 mb-1.5">Hair Color</span>
                <div className="flex items-center gap-2">
                  {HAIR_COLORS.map((h) => (
                    <button
                      key={h.hex}
                      type="button"
                      aria-label={`Hair color ${h.label}`}
                      onClick={() => setHairColor(h.hex)}
                      className={`w-9 h-9 border-2 cursor-pointer ${
                        hairColor === h.hex ? 'border-amber-300 scale-105' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: h.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs text-slate-300 mb-1.5">Uniform / Outfit</span>
                <div className="flex items-center gap-2">
                  {OUTFIT_COLORS.map((o) => (
                    <button
                      key={o.hex}
                      type="button"
                      aria-label={`Outfit color ${o.label}`}
                      onClick={() => setOutfitColor(o.hex)}
                      className={`w-9 h-9 border-2 cursor-pointer ${
                        outfitColor === o.hex ? 'border-amber-300 scale-105' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: o.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Economic Background & College Degree Track */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div>
              <h2 className="font-pixel text-xs text-amber-300 mb-2">
                01. Economic Background
              </h2>
              <div className="grid grid-cols-1 gap-2.5">
                {BACKGROUNDS.map((bg) => {
                  const active = background === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBackground(bg.id)}
                      className={`text-left p-3.5 border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-950/50 border-amber-400 text-white'
                          : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm text-white">{bg.title}</span>
                        <span className="font-mono-num text-xs text-amber-300">
                          Start ₱{bg.startingCash} · Tuition ₱{bg.tuitionPerSem} · Rent ₱{bg.weeklyRent}/wk
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{bg.perk}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{bg.challenge}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="font-pixel text-xs text-amber-300 mb-2">
                02. Target College Course
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {COURSES.map((c) => {
                  const active = course === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCourse(c.id)}
                      className={`text-left p-3.5 border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-950/60 border-sky-400 text-white'
                          : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm text-white">{c.title}</span>
                        <span className="font-mono-num text-xs text-sky-300">
                          GWA ≤ {c.gwaRetentionMax.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{c.perk}</p>
                      <p className="text-xs text-slate-400 mt-1 truncate">
                        Thesis: {c.thesisTitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700 pt-4">
          <div className="text-xs text-slate-300">
            Ready: <strong className="text-white">{name.trim() || 'Student'}</strong> ·{' '}
            {selectedCourse.title} · {selectedBg.title}
          </div>
          <button
            type="submit"
            className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm px-6 py-3 cursor-pointer whitespace-nowrap"
          >
            Start Semester
          </button>
        </div>
      </form>
    </div>
  );
};
