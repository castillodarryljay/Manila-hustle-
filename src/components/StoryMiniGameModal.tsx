import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Landmark, MiniGameId, MiniGameResult } from '../game/types';
import {
  createPackBagDeck,
  createSukliRounds,
  evaluateMiniGameRank,
  evaluateStampAccuracy,
  getMiniGameMeta,
  getTusokStage,
  REGISTRAR_STAMP_ROUNDS,
  scorePackBagRun,
  scoreSukliRun,
  scoreTusokRun,
  TUSOK_MENU,
} from '../game/minigames';
import { audioEngine } from '../game/audio';
import {
  BaristaBrewMiniGame,
  BaywalkPhotoMiniGame,
  BpoTypingMiniGame,
  CampusHoopsMiniGame,
  GrabMotorDashMiniGame,
  PisonetDebugMiniGame,
} from './ExtraMiniGames';

export interface ActiveMiniGameSession {
  miniGameId: MiniGameId;
  landmark: Landmark;
  mode: 'quest' | 'landmark' | 'arcade';
  title: string;
  seed: number;
}

interface StoryMiniGameModalProps {
  session: ActiveMiniGameSession;
  onComplete: (session: ActiveMiniGameSession, result: MiniGameResult) => void;
  onCancel: () => void;
}

const RANK_COLORS = {
  gold: 'text-amber-300 border-amber-400 bg-amber-950/50',
  silver: 'text-sky-300 border-sky-400 bg-sky-950/50',
  bronze: 'text-orange-300 border-orange-400 bg-orange-950/50',
} as const;

export const StoryMiniGameModal: React.FC<StoryMiniGameModalProps> = ({
  session,
  onComplete,
  onCancel,
}) => {
  const meta = getMiniGameMeta(session.miniGameId);
  const [result, setResult] = useState<MiniGameResult | null>(null);

  useEffect(() => {
    setResult(null);
  }, [session]);

  const handleFinish = useCallback(
    (score: number, summary: string) => {
      const clamped = Math.max(0, Math.min(100, Math.round(score)));
      const rank = evaluateMiniGameRank(clamped);
      if (rank === 'gold') {
        audioEngine.playCashChime();
      } else {
        audioEngine.playClick();
      }
      setResult({
        miniGameId: session.miniGameId,
        score: clamped,
        rank,
        summary,
      });
    },
    [session.miniGameId]
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/82">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="minigame-modal-title"
        className="pixel-panel-warm w-full max-w-2xl max-h-[92dvh] overflow-y-auto overflow-x-hidden pixel-scroll p-3.5 sm:p-6 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
          <div className="min-w-0">
            <div className="font-pixel text-[10px] text-amber-300">
              {meta.storyTag.toUpperCase()} · {session.mode === 'quest' ? 'STORY MISSION' : 'SKILL CHALLENGE'}
            </div>
            <h2 id="minigame-modal-title" className="font-pixel text-sm sm:text-base text-white mt-0.5">
              {session.title}
            </h2>
            <p className="text-xs text-slate-300 mt-1">{meta.subtitle}</p>
          </div>
          {!result && (
            <button
              type="button"
              onClick={onCancel}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-500 font-pixel text-[10px] px-3 py-1.5 cursor-pointer shrink-0"
            >
              Back
            </button>
          )}
        </div>

        {/* Active Mini-Game Body OR Rank Result Screen */}
        {result ? (
          <div className="flex flex-col gap-4 py-2">
            <div className={`border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${RANK_COLORS[result.rank]}`}>
              <div>
                <div className="font-pixel text-[10px] tracking-wider opacity-90">
                  MINI-GAME COMPLETE
                </div>
                <div className="font-pixel text-xl sm:text-2xl mt-1">
                  {result.rank.toUpperCase()} RANK
                </div>
              </div>
              <div className="font-mono-num text-2xl sm:text-3xl font-bold">
                {result.score} / 100
              </div>
            </div>

            <p className="text-sm text-slate-100 bg-slate-950/85 border border-slate-700 p-4 leading-relaxed">
              {result.summary}
            </p>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="text-xs text-slate-400 font-mono-num">
                {session.mode === 'quest'
                  ? 'Gold/Silver rank grants bonus story rewards!'
                  : meta.rewardPreview}
              </div>
              <button
                type="button"
                onClick={() => onComplete(session, result)}
                className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs px-5 py-2.5 cursor-pointer shrink-0"
              >
                Claim &amp; Continue
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-[11px] font-mono-num text-sky-200 bg-slate-950/80 border border-slate-700 px-3 py-2">
              {meta.controlsHint}
            </div>
            {session.miniGameId === 'pack_bag' && (
              <PackBagMiniGame seed={session.seed} onFinish={handleFinish} />
            )}
            {session.miniGameId === 'registrar_rush' && (
              <RegistrarRushMiniGame onFinish={handleFinish} />
            )}
            {session.miniGameId === 'tusok_grill' && (
              <TusokGrillMiniGame onFinish={handleFinish} />
            )}
            {session.miniGameId === 'jeepney_sukli' && (
              <JeepneySukliMiniGame seed={session.seed} onFinish={handleFinish} />
            )}
            {session.miniGameId === 'grab_motor_dash' && (
              <GrabMotorDashMiniGame seed={session.seed} onFinish={handleFinish} />
            )}
            {session.miniGameId === 'barista_brew' && (
              <BaristaBrewMiniGame seed={session.seed} onFinish={handleFinish} />
            )}
            {session.miniGameId === 'bpo_typing' && (
              <BpoTypingMiniGame seed={session.seed} onFinish={handleFinish} />
            )}
            {session.miniGameId === 'campus_hoops' && (
              <CampusHoopsMiniGame onFinish={handleFinish} />
            )}
            {session.miniGameId === 'pisonet_debug' && (
              <PisonetDebugMiniGame seed={session.seed} onFinish={handleFinish} />
            )}
            {session.miniGameId === 'baywalk_photo' && (
              <BaywalkPhotoMiniGame onFinish={handleFinish} />
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 1. MORNING PACK-UP DASH
// ==========================================

const PackBagMiniGame: React.FC<{
  seed: number;
  onFinish: (score: number, summary: string) => void;
}> = ({ seed, onFinish }) => {
  const MAX_TIME = 18;
  const deck = useMemo(() => createPackBagDeck(seed), [seed]);
  const [packedIds, setPackedIds] = useState<string[]>([]);
  const [wrongFlashId, setWrongFlashId] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const doneRef = useRef(false);
  const packedRef = useRef(0);
  const mistakesRef = useRef(0);
  const timeRef = useRef(MAX_TIME);

  packedRef.current = packedIds.length;
  mistakesRef.current = mistakes;
  timeRef.current = timeLeft;

  useEffect(() => {
    const id = window.setInterval(() => {
      if (doneRef.current) return;
      const next = Math.max(0, Math.round((timeRef.current - 0.1) * 10) / 10);
      timeRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        doneRef.current = true;
        const sc = scorePackBagRun(packedRef.current, mistakesRef.current, 0, MAX_TIME);
        onFinish(
          sc,
          `Alarm rang! Packed ${packedRef.current}/4 school essentials with ${mistakesRef.current} distractions tapped.`
        );
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFinish]);

  const handleTapItem = (itemId: string, essential: boolean) => {
    if (doneRef.current || packedIds.includes(itemId)) return;
    if (essential) {
      audioEngine.playCashChime();
      const nextPacked = [...packedIds, itemId];
      setPackedIds(nextPacked);
      if (nextPacked.length >= 4) {
        doneRef.current = true;
        const sc = scorePackBagRun(4, mistakes, timeLeft, MAX_TIME);
        onFinish(
          sc,
          `Packed all 4 school essentials with ${timeLeft.toFixed(1)}s to spare (${mistakes} mistake${mistakes === 1 ? '' : 's'})!`
        );
      }
    } else {
      audioEngine.playBump(false);
      setMistakes((m) => m + 1);
      setTimeLeft((t) => Math.max(0.5, Math.round((t - 2) * 10) / 10));
      setWrongFlashId(itemId);
      window.setTimeout(() => setWrongFlashId(null), 350);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-emerald-300 font-bold">
          Packed: {packedIds.length} / 4 Essentials
        </span>
        <span className="text-rose-300">Mistakes: {mistakes}</span>
        <span className={`font-bold ${timeLeft <= 5 ? 'text-red-400' : 'text-amber-300'}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {deck.map((item) => {
          const isPacked = packedIds.includes(item.id);
          const isWrong = wrongFlashId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={isPacked}
              onClick={() => handleTapItem(item.id, item.essential)}
              className={`p-3 border-2 text-left transition-colors min-h-[82px] flex flex-col justify-between ${
                isPacked
                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                  : isWrong
                  ? 'bg-red-950 border-red-400 text-red-100'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-600 hover:border-amber-400 text-white cursor-pointer'
              }`}
            >
              <span className="text-[10px] font-pixel uppercase text-slate-400">
                {isPacked ? 'PACKED' : item.category}
              </span>
              <span className="text-xs sm:text-sm font-semibold leading-snug">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 2. REGISTRAR & XEROX STAMP RUSH
// ==========================================

const RegistrarRushMiniGame: React.FC<{
  onFinish: (score: number, summary: string) => void;
}> = ({ onFinish }) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [cursorPos, setCursorPos] = useState(12);
  const [totalPts, setTotalPts] = useState(0);
  const [bullseyes, setBullseyes] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string>('Ready at Window 3!');

  const posRef = useRef(12);
  const dirRef = useRef(1);
  const roundIdxRef = useRef(0);
  const ptsRef = useRef(0);
  const bullsRef = useRef(0);
  const doneRef = useRef(false);

  roundIdxRef.current = roundIdx;
  ptsRef.current = totalPts;
  bullsRef.current = bullseyes;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const step = (ts: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const zone = REGISTRAR_STAMP_ROUNDS[roundIdxRef.current] ?? REGISTRAR_STAMP_ROUNDS[0];
      let nextPos = posRef.current + dirRef.current * zone.cursorSpeed * dt;
      if (nextPos >= 98) {
        nextPos = 98;
        dirRef.current = -1;
      } else if (nextPos <= 2) {
        nextPos = 2;
        dirRef.current = 1;
      }
      posRef.current = nextPos;
      setCursorPos(nextPos);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleStamp = useCallback(() => {
    if (doneRef.current) return;
    const idx = roundIdxRef.current;
    const zone = REGISTRAR_STAMP_ROUNDS[idx];
    const evalRes = evaluateStampAccuracy(posRef.current, zone);
    const nextPts = ptsRef.current + evalRes.points;
    const nextBulls = bullsRef.current + (evalRes.hit === 'bullseye' ? 1 : 0);

    if (evalRes.hit === 'bullseye') {
      audioEngine.playCashChime();
      setLastFeedback(`PERFECT STAMP! +${evalRes.points} pts`);
    } else if (evalRes.hit === 'good') {
      audioEngine.playClick();
      setLastFeedback(`Clean Stamp! +${evalRes.points} pts`);
    } else {
      audioEngine.playBump(false);
      setLastFeedback('Smudged Stamp! +2 pts');
    }

    setTotalPts(nextPts);
    setBullseyes(nextBulls);

    if (idx + 1 >= REGISTRAR_STAMP_ROUNDS.length) {
      doneRef.current = true;
      onFinish(
        nextPts,
        `Processed all 5 Registrar documents with ${nextBulls} Perfect Bullseye stamp${nextBulls === 1 ? '' : 's'}!`
      );
    } else {
      setRoundIdx(idx + 1);
    }
  }, [onFinish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleStamp();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleStamp]);

  const zone = REGISTRAR_STAMP_ROUNDS[roundIdx];
  const greenLeft = Math.max(0, zone.targetCenter - zone.greenHalfWidth);
  const greenWidth = zone.greenHalfWidth * 2;
  const goldLeft = Math.max(0, zone.targetCenter - zone.goldHalfWidth);
  const goldWidth = zone.goldHalfWidth * 2;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-amber-300 font-bold">
          Document {roundIdx + 1} / {REGISTRAR_STAMP_ROUNDS.length}
        </span>
        <span className="text-sky-300">{lastFeedback}</span>
        <span className="text-emerald-300 font-bold">{totalPts} pts</span>
      </div>

      <div className="bg-slate-950/90 border-2 border-slate-700 p-4 flex flex-col gap-4">
        <div className="text-center">
          <div className="font-pixel text-[10px] text-slate-400">STAMPING NOW</div>
          <div className="font-pixel text-sm sm:text-base text-white mt-1">
            {zone.documentName}
          </div>
        </div>

        {/* Precision Gauge Bar */}
        <div className="relative h-12 bg-slate-900 border-2 border-slate-600 overflow-hidden">
          <div
            className="absolute top-0 bottom-0 bg-emerald-600/65 border-x border-emerald-400"
            style={{ left: `${greenLeft}%`, width: `${greenWidth}%` }}
          />
          <div
            className="absolute top-0 bottom-0 bg-amber-400/85 border-x border-yellow-200"
            style={{ left: `${goldLeft}%`, width: `${goldWidth}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-2.5 bg-white border border-slate-950 shadow-md"
            style={{ left: `calc(${cursorPos}% - 5px)` }}
          />
        </div>

        <button
          type="button"
          onClick={handleStamp}
          className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm py-3.5 cursor-pointer"
        >
          STAMP DOCUMENT [SPACE]
        </button>
      </div>
    </div>
  );
};

// ==========================================
// 3. TUSOK-TUSOK & KARINDERYA GRILL
// ==========================================

interface GrillSlot {
  heat: number;
  feedback: string;
}

const TusokGrillMiniGame: React.FC<{
  onFinish: (score: number, summary: string) => void;
}> = ({ onFinish }) => {
  const TARGET_SERVES = 6;
  const MAX_TIME = 22;
  const [slots, setSlots] = useState<GrillSlot[]>([
    { heat: 20, feedback: 'Cooking...' },
    { heat: 42, feedback: 'Cooking...' },
    { heat: 8, feedback: 'Cooking...' },
    { heat: 30, feedback: 'Cooking...' },
  ]);
  const [served, setServed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);

  const doneRef = useRef(false);
  const servedRef = useRef(0);
  const mistakesRef = useRef(0);
  const slotsRef = useRef(slots);
  const timeRef = useRef(MAX_TIME);

  servedRef.current = served;
  mistakesRef.current = mistakes;
  slotsRef.current = slots;
  timeRef.current = timeLeft;

  useEffect(() => {
    const id = window.setInterval(() => {
      if (doneRef.current) return;
      const next = Math.max(0, Math.round((timeRef.current - 0.1) * 10) / 10);
      timeRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        doneRef.current = true;
        const sc = scoreTusokRun(servedRef.current, mistakesRef.current, TARGET_SERVES);
        onFinish(
          sc,
          `Lunch rush over! Served ${servedRef.current}/${TARGET_SERVES} crispy skewers (${mistakesRef.current} burnt/undercooked).`
        );
        return;
      }

      let newlyBurnt = 0;
      const nextSlots = slotsRef.current.map((slot, idx) => {
        const item = TUSOK_MENU[idx];
        const nextHeat = slot.heat + item.cookRate * 0.1;
        if (nextHeat >= 102) {
          newlyBurnt += 1;
          return { heat: 6, feedback: 'Burnt! Fresh batch...' };
        }
        return { ...slot, heat: nextHeat };
      });
      setSlots(nextSlots);
      if (newlyBurnt > 0) {
        mistakesRef.current += newlyBurnt;
        setMistakes(mistakesRef.current);
        audioEngine.playBump(false);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFinish]);

  const handleServeSlot = useCallback(
    (idx: number) => {
      if (doneRef.current) return;
      const slot = slotsRef.current[idx];
      const item = TUSOK_MENU[idx];
      const stage = getTusokStage(slot.heat, item.goldenMin, item.goldenMax);

      if (stage === 'golden') {
        audioEngine.playCashChime();
        const nextServed = servedRef.current + 1;
        setServed(nextServed);
        setSlots((prev) =>
          prev.map((s, i) => (i === idx ? { heat: 5, feedback: 'GOLDEN SERVE!' } : s))
        );
        if (nextServed >= TARGET_SERVES) {
          doneRef.current = true;
          const sc = scoreTusokRun(nextServed, mistakesRef.current, TARGET_SERVES);
          onFinish(
            sc,
            `Served all ${TARGET_SERVES} golden-crispy street snacks with ${timeLeft.toFixed(1)}s left!`
          );
        }
      } else {
        audioEngine.playBump(false);
        setMistakes((m) => m + 1);
        setSlots((prev) =>
          prev.map((s, i) =>
            i === idx
              ? {
                  heat: stage === 'burnt' ? 5 : s.heat,
                  feedback: stage === 'raw' ? 'Still Raw!' : 'Too Burnt!',
                }
              : s
          )
        );
      }
    },
    [onFinish, timeLeft]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        e.stopPropagation();
        handleServeSlot(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleServeSlot]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-emerald-300 font-bold">
          Crispy Serves: {served} / {TARGET_SERVES}
        </span>
        <span className="text-rose-300">Misses: {mistakes}</span>
        <span className={`font-bold ${timeLeft <= 6 ? 'text-red-400' : 'text-amber-300'}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {TUSOK_MENU.map((item, idx) => {
          const slot = slots[idx];
          const stage = getTusokStage(slot.heat, item.goldenMin, item.goldenMax);
          const stageStyle =
            stage === 'golden'
              ? 'bg-amber-950/80 border-amber-400 text-amber-100'
              : stage === 'burnt'
              ? 'bg-red-950/80 border-red-500 text-red-200'
              : 'bg-slate-900 border-slate-600 text-white';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleServeSlot(idx)}
              className={`p-3.5 border-2 text-left transition-colors cursor-pointer flex flex-col gap-2 ${stageStyle}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-xs">
                  [{idx + 1}] {item.name}
                </span>
                <span className="font-pixel text-[10px]">
                  {stage === 'golden' ? 'SERVE NOW!' : stage === 'burnt' ? 'BURNT!' : 'RAW'}
                </span>
              </div>

              <div className="relative h-3.5 bg-slate-950 border border-slate-700 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-emerald-500/35 border-x border-emerald-400"
                  style={{
                    left: `${item.goldenMin}%`,
                    width: `${item.goldenMax - item.goldenMin}%`,
                  }}
                />
                <div
                  className={`h-full transition-all duration-75 ${
                    stage === 'golden'
                      ? 'bg-amber-400'
                      : stage === 'burnt'
                      ? 'bg-red-500'
                      : 'bg-sky-400'
                  }`}
                  style={{ width: `${Math.min(100, slot.heat)}%` }}
                />
              </div>

              <div className="text-[11px] font-mono-num text-slate-300">
                {slot.feedback}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 4. BAYAD PO! JEEPNEY SUKLI RUSH
// ==========================================

const JeepneySukliMiniGame: React.FC<{
  seed: number;
  onFinish: (score: number, summary: string) => void;
}> = ({ seed, onFinish }) => {
  const MAX_TIME = 25;
  const rounds = useMemo(() => createSukliRounds(seed, 5), [seed]);
  const [idx, setIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [feedback, setFeedback] = useState('Pass the coins carefully!');

  const doneRef = useRef(false);
  const correctRef = useRef(0);
  const idxRef = useRef(0);
  const timeRef = useRef(MAX_TIME);

  correctRef.current = correctCount;
  idxRef.current = idx;
  timeRef.current = timeLeft;

  useEffect(() => {
    const id = window.setInterval(() => {
      if (doneRef.current) return;
      const next = Math.max(0, Math.round((timeRef.current - 0.1) * 10) / 10);
      timeRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        doneRef.current = true;
        const sc = scoreSukliRun(correctRef.current, rounds.length, 0);
        onFinish(
          sc,
          `Reached the terminal! Handed exact change for ${correctRef.current}/${rounds.length} Manila passengers.`
        );
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFinish, rounds.length]);

  const handleChoose = useCallback(
    (chosenPhp: number) => {
      if (doneRef.current) return;
      const curRound = rounds[idxRef.current];
      const isRight = chosenPhp === curRound.correctChangePhp;
      const nextCorrect = correctRef.current + (isRight ? 1 : 0);

      if (isRight) {
        audioEngine.playCashChime();
        setFeedback(`Exact sukli ₱${chosenPhp}! Salamat po!`);
      } else {
        audioEngine.playBump(false);
        setFeedback(`Wrong change — exact sukli was ₱${curRound.correctChangePhp}.`);
      }

      setCorrectCount(nextCorrect);

      if (idxRef.current + 1 >= rounds.length) {
        doneRef.current = true;
        const sc = scoreSukliRun(nextCorrect, rounds.length, timeRef.current);
        onFinish(
          sc,
          `Exact sukli on ${nextCorrect}/${rounds.length} passengers with ${timeRef.current.toFixed(1)}s left!`
        );
      } else {
        setIdx((prev) => prev + 1);
      }
    },
    [onFinish, rounds]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        const curRound = rounds[idxRef.current];
        const val = curRound?.optionsPhp[Number(e.key) - 1];
        if (val !== undefined) {
          e.preventDefault();
          e.stopPropagation();
          handleChoose(val);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleChoose, rounds]);

  const current = rounds[idx];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-amber-300 font-bold">
          Passenger {idx + 1} / {rounds.length}
        </span>
        <span className="text-emerald-300">Exact: {correctCount}</span>
        <span className={`font-bold ${timeLeft <= 6 ? 'text-red-400' : 'text-sky-300'}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="bg-slate-950/90 border-2 border-slate-700 p-4 flex flex-col gap-3">
        <p className="text-sm sm:text-base text-amber-200 font-semibold">
          {current.passengerLine}
        </p>
        <div className="grid grid-cols-2 gap-3 font-mono-num text-sm">
          <div className="bg-slate-900 border border-slate-700 px-3 py-2">
            <div className="text-[10px] text-slate-400">TOTAL FARE</div>
            <div className="text-lg font-bold text-white">₱{current.farePhp}</div>
          </div>
          <div className="bg-slate-900 border border-slate-700 px-3 py-2">
            <div className="text-[10px] text-slate-400">PASSENGER PAID</div>
            <div className="text-lg font-bold text-emerald-300">₱{current.paidPhp}</div>
          </div>
        </div>
        <div className="text-xs text-slate-300 font-mono-num">{feedback}</div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {current.optionsPhp.map((amt, optIdx) => (
          <button
            key={amt}
            type="button"
            onClick={() => handleChoose(amt)}
            className="pixel-btn bg-slate-900 hover:bg-amber-950/60 border-slate-600 hover:border-amber-400 text-white py-3.5 px-4 flex items-center justify-between cursor-pointer"
          >
            <span className="font-mono-num text-xs text-amber-300">[{optIdx + 1}]</span>
            <span className="font-mono-num font-bold text-lg">₱{amt}</span>
            <span className="text-[10px] text-slate-400">SUKLI</span>
          </button>
        ))}
      </div>
    </div>
  );
};
