import React, { useState } from 'react';
import { AccessoryId, CharacterCustomization, HairStyleId } from '../game/types';
import { BACKGROUNDS, COURSES } from '../game/storyData';
import { DEFAULT_CUSTOMIZATION, normalizeCustomization } from '../game/simulation';

interface CharacterCreatorProps {
  initialValue?: CharacterCustomization;
  mode?: 'new' | 'wardrobe';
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
  { label: 'Burgundy', hex: '#7f1d1d' },
];

const HAIR_STYLES: Array<{ id: HairStyleId; label: string }> = [
  { id: 'classic', label: 'Classic' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'long', label: 'Long' },
  { id: 'bob', label: 'Bob' },
  { id: 'fade', label: 'Clean Fade' },
];

const OUTFIT_COLORS = [
  { label: 'U-Belt Blue', hex: '#1d4ed8' },
  { label: 'UP Maroon', hex: '#991b1b' },
  { label: 'Taft Green', hex: '#15803d' },
  { label: 'UST Gold', hex: '#ca8a04' },
  { label: 'Crisp White', hex: '#e2e8f0' },
  { label: 'Street Charcoal', hex: '#334155' },
];

const PANTS_COLORS = [
  { label: 'Navy Slacks', hex: '#1e293b' },
  { label: 'Black Jeans', hex: '#111827' },
  { label: 'Khaki', hex: '#786248' },
  { label: 'Denim Blue', hex: '#1e3a8a' },
];

const BACKPACK_COLORS = [
  { label: 'Amber', hex: '#f59e0b' },
  { label: 'Crimson', hex: '#dc2626' },
  { label: 'Forest', hex: '#15803d' },
  { label: 'Obsidian', hex: '#334155' },
  { label: 'Sky', hex: '#0284c7' },
];

const ACCESSORIES: Array<{ id: AccessoryId; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'cap', label: 'Street Cap' },
  { id: 'headband', label: 'Headband' },
];

const RANDOM_NAMES = ['Miguel', 'Tala', 'Jomar', 'Clarisse', 'Paolo', 'Mika', 'Rico', 'Bea'];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  initialValue = DEFAULT_CUSTOMIZATION,
  mode = 'new',
  onBack,
  onConfirm,
}) => {
  const normalized = normalizeCustomization(initialValue);
  const [name, setName] = useState(normalized.name);
  const [skinTone, setSkinTone] = useState(normalized.skinTone);
  const [hairColor, setHairColor] = useState(normalized.hairColor);
  const [hairStyle, setHairStyle] = useState<HairStyleId>(normalized.hairStyle ?? 'classic');
  const [outfitColor, setOutfitColor] = useState(normalized.outfitColor);
  const [pantsColor, setPantsColor] = useState(normalized.pantsColor ?? '#1e293b');
  const [backpackColor, setBackpackColor] = useState(normalized.backpackColor ?? '#f59e0b');
  const [accessory, setAccessory] = useState<AccessoryId>(normalized.accessory ?? 'none');
  const [background, setBackground] = useState(normalized.background);
  const [course, setCourse] = useState(normalized.course);
  const [previewAngle, setPreviewAngle] = useState<'front' | 'side' | 'back'>('front');
  const [nameError, setNameError] = useState('');

  const selectedBg = BACKGROUNDS.find((b) => b.id === background) ?? BACKGROUNDS[0];
  const selectedCourse = COURSES.find((c) => c.id === course) ?? COURSES[0];

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    if (mode === 'new') {
      setName(pick(RANDOM_NAMES));
    }
    setSkinTone(pick(SKIN_TONES).hex);
    setHairColor(pick(HAIR_COLORS).hex);
    setHairStyle(pick(HAIR_STYLES).id);
    setOutfitColor(pick(OUTFIT_COLORS).hex);
    setPantsColor(pick(PANTS_COLORS).hex);
    setBackpackColor(pick(BACKPACK_COLORS).hex);
    setAccessory(pick(ACCESSORIES).id);
    setNameError('');
  };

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
      hairStyle,
      outfitColor,
      pantsColor,
      backpackColor,
      accessory,
      background,
      course,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/80">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="creator-modal-title"
        className="pixel-panel w-full max-w-5xl max-h-[93dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-3.5 sm:p-6 flex flex-col gap-4 sm:gap-5"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <div className="font-pixel text-[10px] text-sky-300">
              {mode === 'wardrobe' ? 'SAMPALOC WARDROBE · KEEP ALL PROGRESS' : 'MANILA 3D · NEW SEMESTER'}
            </div>
            <h1 id="creator-modal-title" className="font-pixel text-base sm:text-xl text-amber-300 mt-0.5">
              {mode === 'wardrobe' ? 'Customize Student Appearance' : 'Student Enrollment & Wardrobe'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="pixel-btn bg-indigo-900 hover:bg-indigo-800 text-indigo-100 border-indigo-400 text-[11px] font-pixel px-3 py-2 cursor-pointer whitespace-nowrap"
            >
              Randomize
            </button>
            <button
              type="button"
              onClick={onBack}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 text-xs font-pixel px-3 py-2 cursor-pointer whitespace-nowrap"
            >
              Back
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT COLUMN: Rotatable Interactive Student Preview + Name */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-[#161e2a] border-2 border-slate-600 p-4 flex flex-col items-center">
              <div className="flex items-center gap-1.5 mb-2">
                {(['front', 'side', 'back'] as const).map((ang) => (
                  <button
                    key={ang}
                    type="button"
                    onClick={() => setPreviewAngle(ang)}
                    className={`px-2 py-0.5 text-[10px] font-pixel border cursor-pointer ${
                      previewAngle === ang
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-300 border-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {ang.toUpperCase()}
                  </button>
                ))}
              </div>

              <svg
                viewBox="0 0 80 84"
                className="w-36 h-36 pixel-canvas"
                role="img"
                aria-label={`Student appearance ${previewAngle} preview`}
              >
                {/* Ground pedestal */}
                <rect x="10" y="66" width="60" height="10" fill="#283548" />
                <ellipse cx="40" cy="70" rx="18" ry="5" fill="rgba(0,0,0,0.5)" />

                {/* FRONT VIEW */}
                {previewAngle === 'front' && (
                  <>
                    {/* Backpack peeking behind shoulders */}
                    <rect x="23" y="32" width="5" height="19" fill={backpackColor} />
                    <rect x="52" y="32" width="5" height="19" fill={backpackColor} />
                    {/* Legs & sneakers */}
                    <rect x="30" y="52" width="8" height="15" fill={pantsColor} />
                    <rect x="42" y="52" width="8" height="15" fill={pantsColor} />
                    <rect x="29" y="65" width="9" height="4" fill="#f8fafc" />
                    <rect x="42" y="65" width="9" height="4" fill="#f8fafc" />
                    {/* Arms */}
                    <rect x="21" y="32" width="6" height="17" fill={skinTone} />
                    <rect x="53" y="32" width="6" height="17" fill={skinTone} />
                    {/* Uniform Torso + Collar + Backpack Straps */}
                    <rect x="27" y="31" width="26" height="22" fill={outfitColor} />
                    <rect x="35" y="31" width="10" height="5" fill="#f8fafc" />
                    <rect x="29" y="31" width="3" height="20" fill={backpackColor} opacity="0.85" />
                    <rect x="48" y="31" width="3" height="20" fill={backpackColor} opacity="0.85" />
                    {/* Long/Bob Hair behind head */}
                    {(hairStyle === 'long' || hairStyle === 'bob') && (
                      <rect
                        x="25"
                        y="14"
                        width="30"
                        height={hairStyle === 'long' ? 25 : 17}
                        fill={hairColor}
                      />
                    )}
                    {/* Head */}
                    <rect x="29" y="13" width="22" height="17" fill={skinTone} />
                    {/* Hair Top */}
                    <rect
                      x={hairStyle === 'fade' ? 30 : 27}
                      y={hairStyle === 'fade' ? 10 : 8}
                      width={hairStyle === 'fade' ? 20 : 26}
                      height={hairStyle === 'fade' ? 6 : 8}
                      fill={hairColor}
                    />
                    {hairStyle === 'spiky' && (
                      <>
                        <rect x="30" y="3" width="5" height="6" fill={hairColor} />
                        <rect x="38" y="2" width="5" height="7" fill={hairColor} />
                        <rect x="46" y="4" width="5" height="5" fill={hairColor} />
                      </>
                    )}
                    {/* Eyes */}
                    <rect x="34" y="19" width="3" height="4" fill="#0f172a" />
                    <rect x="43" y="19" width="3" height="4" fill="#0f172a" />
                    {/* Accessories */}
                    {accessory === 'glasses' && (
                      <>
                        <rect x="32" y="18" width="7" height="6" fill="none" stroke="#0f172a" strokeWidth="2" />
                        <rect x="41" y="18" width="7" height="6" fill="none" stroke="#0f172a" strokeWidth="2" />
                        <rect x="39" y="20" width="2" height="2" fill="#0f172a" />
                      </>
                    )}
                    {accessory === 'cap' && (
                      <>
                        <rect x="26" y="6" width="28" height="7" fill="#dc2626" />
                        <rect x="25" y="12" width="30" height="3" fill="#991b1b" />
                      </>
                    )}
                    {accessory === 'headband' && (
                      <rect x="28" y="13" width="24" height="3" fill="#facc15" />
                    )}
                  </>
                )}

                {/* SIDE VIEW */}
                {previewAngle === 'side' && (
                  <>
                    {/* Backpack clearly visible on back! */}
                    <rect x="21" y="32" width="11" height="19" fill={backpackColor} />
                    <rect x="22" y="35" width="7" height="6" fill="rgba(255,255,255,0.22)" />
                    {/* Legs */}
                    <rect x="35" y="52" width="10" height="15" fill={pantsColor} />
                    <rect x="35" y="65" width="13" height="4" fill="#f8fafc" />
                    {/* Torso */}
                    <rect x="32" y="31" width="16" height="22" fill={outfitColor} />
                    {/* Side Arm */}
                    <rect x="37" y="33" width="6" height="16" fill={skinTone} />
                    {/* Head */}
                    <rect x="32" y="13" width="18" height="17" fill={skinTone} />
                    {/* Hair */}
                    <rect x="29" y="8" width="21" height="7" fill={hairColor} />
                    {hairStyle !== 'fade' && (
                      <rect
                        x="28"
                        y="13"
                        width="7"
                        height={hairStyle === 'long' ? 24 : hairStyle === 'bob' ? 16 : 12}
                        fill={hairColor}
                      />
                    )}
                    {hairStyle === 'spiky' && (
                      <>
                        <rect x="34" y="3" width="5" height="6" fill={hairColor} />
                        <rect x="42" y="2" width="5" height="7" fill={hairColor} />
                      </>
                    )}
                    {/* Eye */}
                    <rect x="45" y="19" width="3" height="4" fill="#0f172a" />
                    {accessory === 'glasses' && (
                      <rect x="43" y="18" width="7" height="6" fill="none" stroke="#0f172a" strokeWidth="2" />
                    )}
                    {accessory === 'cap' && (
                      <>
                        <rect x="29" y="6" width="22" height="7" fill="#dc2626" />
                        <rect x="47" y="11" width="10" height="3" fill="#991b1b" />
                      </>
                    )}
                    {accessory === 'headband' && (
                      <rect x="30" y="13" width="20" height="3" fill="#facc15" />
                    )}
                  </>
                )}

                {/* BACK VIEW */}
                {previewAngle === 'back' && (
                  <>
                    {/* Legs */}
                    <rect x="30" y="52" width="8" height="15" fill={pantsColor} />
                    <rect x="42" y="52" width="8" height="15" fill={pantsColor} />
                    <rect x="30" y="65" width="8" height="4" fill="#f8fafc" />
                    <rect x="42" y="65" width="8" height="4" fill="#f8fafc" />
                    {/* Arms */}
                    <rect x="21" y="32" width="6" height="17" fill={skinTone} />
                    <rect x="53" y="32" width="6" height="17" fill={skinTone} />
                    {/* Torso */}
                    <rect x="27" y="31" width="26" height="22" fill={outfitColor} />
                    {/* Full Student Backpack */}
                    <rect x="29" y="32" width="22" height="19" fill={backpackColor} />
                    <rect x="32" y="42" width="16" height="6" fill="rgba(0,0,0,0.22)" />
                    {/* Head & Back Hair */}
                    <rect x="29" y="13" width="22" height="17" fill={skinTone} />
                    <rect
                      x="27"
                      y="8"
                      width="26"
                      height={
                        hairStyle === 'long'
                          ? 28
                          : hairStyle === 'bob'
                          ? 21
                          : hairStyle === 'fade'
                          ? 9
                          : 16
                      }
                      fill={hairColor}
                    />
                    {hairStyle === 'spiky' && (
                      <>
                        <rect x="31" y="3" width="5" height="6" fill={hairColor} />
                        <rect x="38" y="2" width="5" height="7" fill={hairColor} />
                        <rect x="45" y="3" width="5" height="6" fill={hairColor} />
                      </>
                    )}
                    {accessory === 'cap' && (
                      <rect x="26" y="6" width="28" height="8" fill="#dc2626" />
                    )}
                    {accessory === 'headband' && (
                      <rect x="28" y="13" width="24" height="3" fill="#facc15" />
                    )}
                  </>
                )}
              </svg>

              <div className="mt-2 font-pixel text-sm text-amber-200 truncate max-w-full">
                {name.trim() || 'Student'}
              </div>
              <div className="text-xs text-slate-400 font-mono-num">
                {selectedCourse.shortCode} · {HAIR_STYLES.find((h) => h.id === hairStyle)?.label}
                {accessory !== 'none' ? ` · ${ACCESSORIES.find((a) => a.id === accessory)?.label}` : ''}
              </div>
            </div>

            {/* Name Input */}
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

            {/* Skin Tone & Hair Color */}
            <div className="space-y-3 bg-slate-900/70 border border-slate-700 p-3">
              <div>
                <span className="block text-[11px] font-pixel text-slate-300 mb-1.5">Skin Tone</span>
                <div className="flex flex-wrap items-center gap-2">
                  {SKIN_TONES.map((s) => (
                    <button
                      key={s.hex}
                      type="button"
                      aria-label={`Skin tone ${s.label}`}
                      aria-pressed={skinTone === s.hex}
                      onClick={() => setSkinTone(s.hex)}
                      className={`w-8 h-8 border-2 cursor-pointer transition-transform ${
                        skinTone === s.hex
                          ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                          : 'border-slate-700 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-pixel text-slate-300 mb-1.5">Hair Color</span>
                <div className="flex flex-wrap items-center gap-2">
                  {HAIR_COLORS.map((h) => (
                    <button
                      key={h.hex}
                      type="button"
                      aria-label={`Hair color ${h.label}`}
                      aria-pressed={hairColor === h.hex}
                      onClick={() => setHairColor(h.hex)}
                      className={`w-8 h-8 border-2 cursor-pointer transition-transform ${
                        hairColor === h.hex
                          ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                          : 'border-slate-700 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: h.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Hair Style, Wardrobe, Accessories, and (for New Run) Background & Course */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* Appearance & Wardrobe Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-900/60 border border-slate-700 p-3.5">
              <div>
                <span className="block text-[11px] font-pixel text-amber-300 mb-1.5">Hair Style</span>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      aria-pressed={hairStyle === hs.id}
                      onClick={() => setHairStyle(hs.id)}
                      className={`px-2.5 py-1.5 text-xs border-2 cursor-pointer ${
                        hairStyle === hs.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-pixel text-amber-300 mb-1.5">Accessory</span>
                <div className="flex flex-wrap gap-1.5">
                  {ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      aria-pressed={accessory === acc.id}
                      onClick={() => setAccessory(acc.id)}
                      className={`px-2.5 py-1.5 text-xs border-2 cursor-pointer ${
                        accessory === acc.id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-pixel text-slate-300 mb-1.5">Uniform / Top</span>
                <div className="flex flex-wrap items-center gap-2">
                  {OUTFIT_COLORS.map((o) => (
                    <button
                      key={o.hex}
                      type="button"
                      aria-label={`Outfit color ${o.label}`}
                      aria-pressed={outfitColor === o.hex}
                      onClick={() => setOutfitColor(o.hex)}
                      className={`w-8 h-8 border-2 cursor-pointer transition-transform ${
                        outfitColor === o.hex
                          ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                          : 'border-slate-700 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: o.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-[11px] font-pixel text-slate-300 mb-1.5">Pants</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PANTS_COLORS.map((pt) => (
                      <button
                        key={pt.hex}
                        type="button"
                        aria-label={`Pants color ${pt.label}`}
                        aria-pressed={pantsColor === pt.hex}
                        onClick={() => setPantsColor(pt.hex)}
                        className={`w-7 h-7 border-2 cursor-pointer ${
                          pantsColor === pt.hex ? 'border-amber-300 scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: pt.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] font-pixel text-slate-300 mb-1.5">Backpack</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {BACKPACK_COLORS.map((bp) => (
                      <button
                        key={bp.hex}
                        type="button"
                        aria-label={`Backpack color ${bp.label}`}
                        aria-pressed={backpackColor === bp.hex}
                        onClick={() => setBackpackColor(bp.hex)}
                        className={`w-7 h-7 border-2 cursor-pointer ${
                          backpackColor === bp.hex ? 'border-amber-300 scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: bp.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {mode === 'new' ? (
              <>
                <div>
                  <h2 className="font-pixel text-xs text-amber-300 mb-2">
                    01. Economic Background
                  </h2>
                  <div className="grid grid-cols-1 gap-2">
                    {BACKGROUNDS.map((bg) => {
                      const active = background === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => setBackground(bg.id)}
                          className={`text-left p-3 border-2 transition-colors cursor-pointer ${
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
                          <p className="text-xs text-slate-300 mt-0.5">{bg.perk}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h2 className="font-pixel text-xs text-amber-300 mb-2">
                    02. Target College Course
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COURSES.map((c) => {
                      const active = course === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCourse(c.id)}
                          className={`text-left p-3 border-2 transition-colors cursor-pointer ${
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
                          <p className="text-xs text-slate-300 mt-0.5">{c.perk}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-emerald-950/40 border border-emerald-600/60 p-4 text-xs sm:text-sm text-emerald-100 leading-relaxed">
                <strong className="font-pixel text-emerald-300 block mb-1">
                  Wardrobe Mode Active
                </strong>
                Your changes update your 3D student model immediately across Metro Manila and all interiors while preserving your Day, Cash, GWA, Romance, and Story Quests.
              </div>
            )}
          </div>
        </div>

        {/* Footer Submit Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700 pt-3">
          <div className="text-xs text-slate-300">
            Ready: <strong className="text-white">{name.trim() || 'Student'}</strong> ·{' '}
            {selectedCourse.title} · {selectedBg.title}
          </div>
          <button
            type="submit"
            className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm px-6 py-3 cursor-pointer whitespace-nowrap"
          >
            {mode === 'wardrobe' ? 'Save Appearance' : 'Start Semester'}
          </button>
        </div>
      </form>
    </div>
  );
};
