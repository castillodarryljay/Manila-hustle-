import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BARISTA_INGREDIENTS,
  BAYWALK_PHOTO_SHOTS,
  CAMPUS_HOOP_SHOTS,
  createBaristaOrders,
  createBpoTickets,
  createDebugRounds,
  evaluateHoopShot,
  evaluatePhotoFraming,
  scoreBaristaRun,
  scoreBpoRun,
  scoreDebugRun,
  scoreGrabDashRun,
  scoreHoopsRun,
  scorePhotoRun,
} from '../game/minigames';
import { audioEngine } from '../game/audio';

interface MiniGameCallbackProps {
  onFinish: (score: number, summary: string) => void;
}

interface SeededMiniGameProps extends MiniGameCallbackProps {
  seed: number;
}

// ==========================================
// 5. GRAB MOTOR EXPRESS DODGE (grab_motor_dash)
// ==========================================

interface RoadObject {
  id: number;
  lane: 0 | 1 | 2;
  y: number; // 0 (top) to 100 (bottom)
  kind: 'cone' | 'jeep' | 'parcel';
}

export const GrabMotorDashMiniGame: React.FC<SeededMiniGameProps> = ({ seed, onFinish }) => {
  const DURATION = 18;
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [distanceM, setDistanceM] = useState(0);
  const [pickups, setPickups] = useState(0);
  const [hits, setHits] = useState(0);
  const [objects, setObjects] = useState<RoadObject[]>([]);
  const [flash, setFlash] = useState<'none' | 'hit' | 'pickup'>('none');

  const laneRef = useRef<0 | 1 | 2>(1);
  const timeRef = useRef(DURATION);
  const distRef = useRef(0);
  const pickupsRef = useRef(0);
  const hitsRef = useRef(0);
  const objsRef = useRef<RoadObject[]>([]);
  const nextIdRef = useRef(1);
  const spawnTimerRef = useRef(0.35);
  const rngRef = useRef(Math.abs(Math.floor(seed * 48271 + 17)) || 9001);
  const doneRef = useRef(false);

  laneRef.current = lane;

  const moveLane = useCallback((delta: -1 | 1) => {
    setLane((prev) => {
      const next = Math.max(0, Math.min(2, prev + delta)) as 0 | 1 | 2;
      if (next !== prev) audioEngine.playClick();
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopPropagation();
        moveLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        e.stopPropagation();
        moveLane(1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [moveLane]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, Math.max(0.008, (ts - lastTs) / 1000));
      lastTs = ts;

      timeRef.current = Math.max(0, timeRef.current - dt);
      distRef.current += dt * 56;
      spawnTimerRef.current -= dt;

      if (spawnTimerRef.current <= 0) {
        spawnTimerRef.current = 0.56 + (rngRef.current % 25) * 0.01;
        rngRef.current = (rngRef.current * 1664525 + 1013904223) >>> 0;
        const spawnLane = (rngRef.current % 3) as 0 | 1 | 2;
        rngRef.current = (rngRef.current * 1664525 + 1013904223) >>> 0;
        const roll = rngRef.current % 10;
        const kind: RoadObject['kind'] = roll < 4 ? 'parcel' : roll < 7 ? 'cone' : 'jeep';
        objsRef.current.push({
          id: nextIdRef.current++,
          lane: spawnLane,
          y: -8,
          kind,
        });
      }

      const speedPerSec = 68;
      const surviving: RoadObject[] = [];
      let didHit = false;
      let didPickup = false;

      for (const obj of objsRef.current) {
        const ny = obj.y + speedPerSec * dt;
        const hitZone = ny >= 73 && ny <= 92 && obj.lane === laneRef.current;
        if (hitZone) {
          if (obj.kind === 'parcel') {
            pickupsRef.current += 1;
            didPickup = true;
          } else {
            hitsRef.current += 1;
            didHit = true;
          }
          continue;
        }
        if (ny < 108) {
          surviving.push({ ...obj, y: ny });
        }
      }

      objsRef.current = surviving;
      setObjects(surviving);
      setTimeLeft(timeRef.current);
      setDistanceM(Math.round(distRef.current));
      if (didPickup) {
        setPickups(pickupsRef.current);
        audioEngine.playStudPickup();
        setFlash('pickup');
        window.setTimeout(() => setFlash('none'), 220);
      }
      if (didHit) {
        setHits(hitsRef.current);
        audioEngine.playBrickClatter(0.7);
        setFlash('hit');
        window.setTimeout(() => setFlash('none'), 260);
      }

      if (timeRef.current <= 0) {
        doneRef.current = true;
        const finalDist = Math.round(distRef.current);
        const sc = scoreGrabDashRun(finalDist, hitsRef.current, pickupsRef.current);
        onFinish(
          sc,
          `Rode ${finalDist}m on your green Grab motorbike, collected ${pickupsRef.current} hot order${pickupsRef.current === 1 ? '' : 's'}, with ${hitsRef.current} bump${hitsRef.current === 1 ? '' : 's'}!`
        );
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [onFinish]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-emerald-300 font-bold">Orders: {pickups}</span>
        <span className="text-sky-300">{distanceM}m</span>
        <span className="text-rose-300">Bumps: {hits}</span>
        <span className={`font-bold ${timeLeft <= 5 ? 'text-red-400' : 'text-amber-300'}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      {/* 3-Lane EDSA Road Track */}
      <div
        className={`relative h-56 sm:h-64 bg-slate-900 border-2 overflow-hidden select-none ${
          flash === 'hit'
            ? 'border-red-500'
            : flash === 'pickup'
            ? 'border-emerald-400'
            : 'border-slate-600'
        }`}
      >
        {/* Lane dividers */}
        <div className="absolute inset-y-0 left-1/3 w-0.5 border-l-2 border-dashed border-amber-400/50" />
        <div className="absolute inset-y-0 left-2/3 w-0.5 border-l-2 border-dashed border-amber-400/50" />

        {/* Tap zones for mobile/mouse lane switching */}
        <div className="absolute inset-0 grid grid-cols-3 z-10">
          {([0, 1, 2] as const).map((targetLane) => (
            <button
              key={targetLane}
              type="button"
              aria-label={`Lane ${targetLane + 1}`}
              onClick={() => {
                if (lane !== targetLane) audioEngine.playClick();
                setLane(targetLane);
              }}
              className="h-full bg-transparent hover:bg-white/5 cursor-pointer"
            />
          ))}
        </div>

        {/* Road Objects */}
        {objects.map((obj) => (
          <div
            key={obj.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center font-pixel text-[9px] font-bold border-2 shadow"
            style={{
              left: `${obj.lane * 33.33 + 16.66}%`,
              top: `${obj.y}%`,
              width: obj.kind === 'jeep' ? '24%' : '18%',
              height: obj.kind === 'jeep' ? '40px' : '28px',
              backgroundColor:
                obj.kind === 'parcel'
                  ? '#10b981'
                  : obj.kind === 'cone'
                  ? '#f97316'
                  : '#dc2626',
              borderColor:
                obj.kind === 'parcel'
                  ? '#a7f3d0'
                  : obj.kind === 'cone'
                  ? '#fed7aa'
                  : '#fecaca',
              color: '#0f172a',
            }}
          >
            {obj.kind === 'parcel' ? 'GRAB+' : obj.kind === 'cone' ? 'CONE' : 'JEEP'}
          </div>
        ))}

        {/* Player LEGO Grab Motorbike */}
        <div
          className="absolute bottom-3 -translate-x-1/2 pointer-events-none transition-all duration-100 flex flex-col items-center"
          style={{ left: `${lane * 33.33 + 16.66}%` }}
        >
          <div className="w-11 h-12 bg-emerald-500 border-2 border-emerald-200 flex flex-col items-center justify-center shadow-lg">
            <span className="font-pixel text-[8px] text-slate-950 font-bold">GRAB</span>
            <span className="font-pixel text-[7px] text-white">MOTO</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          className="pixel-btn bg-slate-800 hover:bg-slate-700 border-slate-500 text-white font-pixel text-xs py-2.5 cursor-pointer"
        >
          ◀ LEFT [A]
        </button>
        <div className="bg-slate-950 border border-slate-700 flex items-center justify-center font-pixel text-[10px] text-emerald-300">
          LANE {lane + 1} / 3
        </div>
        <button
          type="button"
          onClick={() => moveLane(1)}
          className="pixel-btn bg-slate-800 hover:bg-slate-700 border-slate-500 text-white font-pixel text-xs py-2.5 cursor-pointer"
        >
          RIGHT [D] ▶
        </button>
      </div>
    </div>
  );
};

// ==========================================
// 6. BGC ESPRESSO & MILK TEA RUSH (barista_brew)
// ==========================================

export const BaristaBrewMiniGame: React.FC<SeededMiniGameProps> = ({ seed, onFinish }) => {
  const MAX_TIME = 26;
  const orders = useMemo(() => createBaristaOrders(seed, 4), [seed]);
  const [orderIdx, setOrderIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [feedback, setFeedback] = useState('Tap ingredients in recipe order!');

  const doneRef = useRef(false);
  const orderIdxRef = useRef(0);
  const mistakesRef = useRef(0);
  const timeRef = useRef(MAX_TIME);

  orderIdxRef.current = orderIdx;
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
        const sc = scoreBaristaRun(orderIdxRef.current, mistakesRef.current, 0, orders.length);
        onFinish(
          sc,
          `Cafe rush ended! Served ${orderIdxRef.current}/${orders.length} specialty drinks (${mistakesRef.current} wrong pours).`
        );
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFinish, orders.length]);

  const currentOrder = orders[orderIdx];

  const handleTapIngredient = (ingId: string) => {
    if (doneRef.current) return;
    const expected = currentOrder.steps[stepIdx];
    if (ingId === expected) {
      audioEngine.playCashChime();
      const nextStep = stepIdx + 1;
      if (nextStep >= currentOrder.steps.length) {
        const nextOrd = orderIdx + 1;
        setFeedback(`Served ${currentOrder.drinkName}!`);
        if (nextOrd >= orders.length) {
          doneRef.current = true;
          const sc = scoreBaristaRun(orders.length, mistakes, timeLeft, orders.length);
          onFinish(
            sc,
            `Crafted all ${orders.length} BGC specialty drinks with ${timeLeft.toFixed(1)}s left (${mistakes} mistake${mistakes === 1 ? '' : 's'})!`
          );
        } else {
          setOrderIdx(nextOrd);
          setStepIdx(0);
        }
      } else {
        setStepIdx(nextStep);
        setFeedback('Great pour! Next ingredient...');
      }
    } else {
      audioEngine.playBump(false);
      setMistakes((m) => m + 1);
      setFeedback('Wrong ingredient! Check the highlighted step.');
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-emerald-300 font-bold">
          Drink {orderIdx + 1} / {orders.length}
        </span>
        <span className="text-rose-300">Wrong Pours: {mistakes}</span>
        <span className={`font-bold ${timeLeft <= 6 ? 'text-red-400' : 'text-amber-300'}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="bg-slate-950/90 border-2 border-slate-700 p-4 flex flex-col gap-3">
        <div className="text-xs text-amber-200">{currentOrder.customerLine}</div>
        <div className="font-pixel text-sm sm:text-base text-white">{currentOrder.drinkName}</div>
        <div className="grid grid-cols-3 gap-2">
          {currentOrder.steps.map((reqId, i) => {
            const ing = BARISTA_INGREDIENTS.find((b) => b.id === reqId);
            const done = i < stepIdx;
            const active = i === stepIdx;
            return (
              <div
                key={`${currentOrder.id}_${i}`}
                className={`p-2 border-2 text-center text-xs font-mono-num ${
                  done
                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                    : active
                    ? 'bg-amber-950/70 border-amber-400 text-white font-bold'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-pixel">{done ? 'DONE' : `STEP ${i + 1}`}</div>
                <div className="mt-0.5 truncate">{ing?.label ?? reqId}</div>
              </div>
            );
          })}
        </div>
        <div className="text-xs text-sky-300 font-mono-num">{feedback}</div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {BARISTA_INGREDIENTS.map((ing) => (
          <button
            key={ing.id}
            type="button"
            onClick={() => handleTapIngredient(ing.id)}
            className="pixel-btn bg-slate-900 hover:bg-slate-800 border-slate-600 hover:border-amber-400 text-white p-3 flex items-center gap-2.5 cursor-pointer text-left"
          >
            <span
              className="w-4 h-4 border border-white/50 shrink-0"
              style={{ backgroundColor: ing.color }}
            />
            <span className="text-xs font-semibold leading-tight">{ing.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 7. MAKATI BPO LIVE TICKET SPRINT (bpo_typing)
// ==========================================

export const BpoTypingMiniGame: React.FC<SeededMiniGameProps> = ({ seed, onFinish }) => {
  const MAX_TIME = 28;
  const tickets = useMemo(() => createBpoTickets(seed, 5), [seed]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [feedback, setFeedback] = useState('Keep CSAT high before SLA runs out!');

  const doneRef = useRef(false);
  const idxRef = useRef(0);
  const correctRef = useRef(0);
  const timeRef = useRef(MAX_TIME);

  idxRef.current = idx;
  correctRef.current = correct;
  timeRef.current = timeLeft;

  useEffect(() => {
    const id = window.setInterval(() => {
      if (doneRef.current) return;
      const next = Math.max(0, Math.round((timeRef.current - 0.1) * 10) / 10);
      timeRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        doneRef.current = true;
        const sc = scoreBpoRun(correctRef.current, tickets.length, 0);
        onFinish(
          sc,
          `Shift timer ended! Resolved ${correctRef.current}/${tickets.length} Makati BPO tickets cleanly.`
        );
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFinish, tickets.length]);

  const handleAnswer = useCallback(
    (choiceIdx: number) => {
      if (doneRef.current) return;
      const cur = tickets[idxRef.current];
      const right = choiceIdx === cur.correctIndex;
      const nextCorrect = correctRef.current + (right ? 1 : 0);

      if (right) {
        audioEngine.playCashChime();
        setFeedback('5-Star CSAT! Ticket resolved.');
      } else {
        audioEngine.playBump(false);
        setFeedback('Escalated! Supervisor flagged that response.');
      }
      setCorrect(nextCorrect);

      if (idxRef.current + 1 >= tickets.length) {
        doneRef.current = true;
        const sc = scoreBpoRun(nextCorrect, tickets.length, timeRef.current);
        onFinish(
          sc,
          `Resolved ${nextCorrect}/${tickets.length} live Makati BPO tickets with ${timeRef.current.toFixed(1)}s left!`
        );
      } else {
        setIdx((p) => p + 1);
      }
    },
    [onFinish, tickets]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '3') {
        e.preventDefault();
        e.stopPropagation();
        handleAnswer(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAnswer]);

  const current = tickets[idx];

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-sky-300 font-bold">
          Ticket {idx + 1} / {tickets.length}
        </span>
        <span className="text-emerald-300">CSAT Pass: {correct}</span>
        <span className={`font-bold ${timeLeft <= 6 ? 'text-red-400' : 'text-amber-300'}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="bg-slate-950/90 border-2 border-slate-700 p-4 flex flex-col gap-2">
        <div className="font-pixel text-[10px] text-amber-300">{current.clientTag}</div>
        <div className="text-sm text-white font-medium leading-relaxed">{current.issue}</div>
        <div className="text-xs font-mono-num text-slate-400">{feedback}</div>
      </div>

      <div className="flex flex-col gap-2">
        {current.options.map((opt, optIdx) => (
          <button
            key={opt}
            type="button"
            onClick={() => handleAnswer(optIdx)}
            className="text-left p-3 border-2 bg-slate-900 hover:bg-sky-950/50 border-slate-600 hover:border-sky-400 text-white cursor-pointer flex items-start gap-2.5"
          >
            <span className="font-mono-num text-xs text-amber-300 shrink-0">[{optIdx + 1}]</span>
            <span className="text-xs sm:text-sm leading-snug">{opt}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 8. U-BELT COURT FREE-THROW SHOOTOUT (campus_hoops)
// ==========================================

export const CampusHoopsMiniGame: React.FC<MiniGameCallbackProps> = ({ onFinish }) => {
  const [shotIdx, setShotIdx] = useState(0);
  const [meterPos, setMeterPos] = useState(14);
  const [points, setPoints] = useState(0);
  const [swishes, setSwishes] = useState(0);
  const [feedback, setFeedback] = useState('Square up to the U-Belt rim!');

  const posRef = useRef(14);
  const dirRef = useRef(1);
  const shotIdxRef = useRef(0);
  const ptsRef = useRef(0);
  const swishRef = useRef(0);
  const doneRef = useRef(false);

  shotIdxRef.current = shotIdx;
  ptsRef.current = points;
  swishRef.current = swishes;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const step = (ts: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const cfg = CAMPUS_HOOP_SHOTS[shotIdxRef.current] ?? CAMPUS_HOOP_SHOTS[0];
      let nextPos = posRef.current + dirRef.current * cfg.meterSpeed * dt;
      if (nextPos >= 98) {
        nextPos = 98;
        dirRef.current = -1;
      } else if (nextPos <= 2) {
        nextPos = 2;
        dirRef.current = 1;
      }
      posRef.current = nextPos;
      setMeterPos(nextPos);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleShoot = useCallback(() => {
    if (doneRef.current) return;
    const idx = shotIdxRef.current;
    const cfg = CAMPUS_HOOP_SHOTS[idx];
    const res = evaluateHoopShot(posRef.current, cfg);
    const nextPts = ptsRef.current + res.points;
    const nextSwishes = swishRef.current + (res.outcome === 'swish' ? 1 : 0);

    if (res.outcome === 'swish') {
      audioEngine.playStudPickup();
      setFeedback('SWISH!! Nothing but net! +3 pts');
    } else if (res.outcome === 'rim_in') {
      audioEngine.playClick();
      setFeedback('Rimmed in! +2 pts');
    } else {
      audioEngine.playBrickClatter(0.5);
      setFeedback('Clanked off the iron! 0 pts');
    }

    setPoints(nextPts);
    setSwishes(nextSwishes);

    if (idx + 1 >= CAMPUS_HOOP_SHOTS.length) {
      doneRef.current = true;
      const maxPts = CAMPUS_HOOP_SHOTS.length * 3;
      const sc = scoreHoopsRun(nextPts, maxPts);
      onFinish(
        sc,
        `Scored ${nextPts}/${maxPts} points on the U-Belt court with ${nextSwishes} clean swish${nextSwishes === 1 ? '' : 'es'}!`
      );
    } else {
      setShotIdx(idx + 1);
    }
  }, [onFinish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleShoot();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleShoot]);

  const cfg = CAMPUS_HOOP_SHOTS[shotIdx];
  const rimLeft = Math.max(0, cfg.targetCenter - cfg.rimHalf);
  const swishLeft = Math.max(0, cfg.targetCenter - cfg.swishHalf);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-amber-300 font-bold">
          Shot {shotIdx + 1} / {CAMPUS_HOOP_SHOTS.length}
        </span>
        <span className="text-sky-300">{feedback}</span>
        <span className="text-emerald-300 font-bold">{points} pts</span>
      </div>

      <div className="bg-slate-950/90 border-2 border-slate-700 p-4 flex flex-col gap-4">
        <div className="text-center">
          <div className="font-pixel text-[10px] text-orange-400">U-BELT COVERED COURT</div>
          <div className="font-pixel text-sm sm:text-base text-white mt-1">{cfg.shotLabel}</div>
        </div>

        <div className="relative h-12 bg-slate-900 border-2 border-slate-600 overflow-hidden">
          <div
            className="absolute top-0 bottom-0 bg-orange-600/50 border-x border-orange-400"
            style={{ left: `${rimLeft}%`, width: `${cfg.rimHalf * 2}%` }}
          />
          <div
            className="absolute top-0 bottom-0 bg-emerald-400/85 border-x border-emerald-200"
            style={{ left: `${swishLeft}%`, width: `${cfg.swishHalf * 2}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-3 bg-orange-500 border-2 border-white shadow"
            style={{ left: `calc(${meterPos}% - 6px)` }}
          />
        </div>

        <button
          type="button"
          onClick={handleShoot}
          className="pixel-btn bg-orange-500 hover:bg-orange-400 text-slate-950 font-pixel text-sm py-3.5 cursor-pointer"
        >
          RELEASE SHOT [SPACE]
        </button>
      </div>
    </div>
  );
};

// ==========================================
// 9. RECTO PISONET & THESIS CODE FIX (pisonet_debug)
// ==========================================

export const PisonetDebugMiniGame: React.FC<SeededMiniGameProps> = ({ seed, onFinish }) => {
  const MAX_TIME = 24;
  const rounds = useMemo(() => createDebugRounds(seed, 5), [seed]);
  const [idx, setIdx] = useState(0);
  const [fixed, setFixed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [feedback, setFeedback] = useState('₱5 coin inserted! Patch fast!');

  const doneRef = useRef(false);
  const idxRef = useRef(0);
  const fixedRef = useRef(0);
  const timeRef = useRef(MAX_TIME);

  idxRef.current = idx;
  fixedRef.current = fixed;
  timeRef.current = timeLeft;

  useEffect(() => {
    const id = window.setInterval(() => {
      if (doneRef.current) return;
      const next = Math.max(0, Math.round((timeRef.current - 0.1) * 10) / 10);
      timeRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        doneRef.current = true;
        const sc = scoreDebugRun(fixedRef.current, rounds.length, 0);
        onFinish(
          sc,
          `Pisonet coin ran out! Patched ${fixedRef.current}/${rounds.length} Recto thesis & code bugs.`
        );
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFinish, rounds.length]);

  const handlePickFix = useCallback(
    (optIdx: number) => {
      if (doneRef.current) return;
      const cur = rounds[idxRef.current];
      const ok = optIdx === cur.correctIndex;
      const nextFixed = fixedRef.current + (ok ? 1 : 0);

      if (ok) {
        audioEngine.playCashChime();
        setFeedback('Build green! Bug squashed.');
      } else {
        audioEngine.playBump(false);
        setFeedback('Syntax error! Moving to next file...');
      }
      setFixed(nextFixed);

      if (idxRef.current + 1 >= rounds.length) {
        doneRef.current = true;
        const sc = scoreDebugRun(nextFixed, rounds.length, timeRef.current);
        onFinish(
          sc,
          `Patched ${nextFixed}/${rounds.length} Recto thesis & code bugs with ${timeRef.current.toFixed(1)}s left on the coin timer!`
        );
      } else {
        setIdx((p) => p + 1);
      }
    },
    [onFinish, rounds]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '3') {
        e.preventDefault();
        e.stopPropagation();
        handlePickFix(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handlePickFix]);

  const cur = rounds[idx];

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-fuchsia-300 font-bold">
          Bug {idx + 1} / {rounds.length}
        </span>
        <span className="text-emerald-300">Patched: {fixed}</span>
        <span className={`font-bold ${timeLeft <= 6 ? 'text-red-400' : 'text-amber-300'}`}>
          COIN: {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="bg-slate-950 border-2 border-slate-700 p-4 flex flex-col gap-2">
        <div className="font-pixel text-[10px] text-emerald-300">{cur.fileTag}</div>
        <div className="font-mono-num text-xs sm:text-sm text-amber-200 bg-slate-900 border border-slate-800 p-2.5">
          {cur.snippet}
        </div>
        <div className="text-xs text-slate-400 font-mono-num">{feedback}</div>
      </div>

      <div className="flex flex-col gap-2">
        {cur.options.map((opt, optIdx) => (
          <button
            key={opt}
            type="button"
            onClick={() => handlePickFix(optIdx)}
            className="text-left p-3 border-2 bg-slate-900 hover:bg-fuchsia-950/50 border-slate-600 hover:border-fuchsia-400 text-white cursor-pointer flex items-start gap-2.5"
          >
            <span className="font-mono-num text-xs text-fuchsia-300 shrink-0">[{optIdx + 1}]</span>
            <span className="font-mono-num text-xs sm:text-sm leading-snug">{opt}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 10. MANILA BAY SUNSET FRAMING SHOT (baywalk_photo)
// ==========================================

export const BaywalkPhotoMiniGame: React.FC<MiniGameCallbackProps> = ({ onFinish }) => {
  const [shotIdx, setShotIdx] = useState(0);
  const [subjectPos, setSubjectPos] = useState(12);
  const [totalPts, setTotalPts] = useState(0);
  const [perfects, setPerfects] = useState(0);
  const [feedback, setFeedback] = useState('Wait for golden-hour alignment!');

  const posRef = useRef(12);
  const dirRef = useRef(1);
  const idxRef = useRef(0);
  const ptsRef = useRef(0);
  const perfRef = useRef(0);
  const doneRef = useRef(false);

  idxRef.current = shotIdx;
  ptsRef.current = totalPts;
  perfRef.current = perfects;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const step = (ts: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const cfg = BAYWALK_PHOTO_SHOTS[idxRef.current] ?? BAYWALK_PHOTO_SHOTS[0];
      let nextPos = posRef.current + dirRef.current * cfg.glideSpeed * dt;
      if (nextPos >= 92) {
        nextPos = 92;
        dirRef.current = -1;
      } else if (nextPos <= 8) {
        nextPos = 8;
        dirRef.current = 1;
      }
      posRef.current = nextPos;
      setSubjectPos(nextPos);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleSnap = useCallback(() => {
    if (doneRef.current) return;
    const idx = idxRef.current;
    const cfg = BAYWALK_PHOTO_SHOTS[idx];
    const res = evaluatePhotoFraming(posRef.current, cfg);
    const nextPts = ptsRef.current + res.points;
    const nextPerf = perfRef.current + (res.quality === 'perfect' ? 1 : 0);

    if (res.quality === 'perfect') {
      audioEngine.playCashChime();
      setFeedback('MAGAZINE COVER SHOT! +20 pts');
    } else if (res.quality === 'good') {
      audioEngine.playClick();
      setFeedback('Nice framing! +13 pts');
    } else {
      audioEngine.playBump(false);
      setFeedback('Off-center blur! +3 pts');
    }

    setTotalPts(nextPts);
    setPerfects(nextPerf);

    if (idx + 1 >= BAYWALK_PHOTO_SHOTS.length) {
      doneRef.current = true;
      const sc = scorePhotoRun(nextPts, BAYWALK_PHOTO_SHOTS.length * 20);
      onFinish(
        sc,
        `Captured 5 Manila Baywalk sunset shots with ${nextPerf} front-page perfect frame${nextPerf === 1 ? '' : 's'}!`
      );
    } else {
      setShotIdx(idx + 1);
    }
  }, [onFinish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleSnap();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleSnap]);

  const cfg = BAYWALK_PHOTO_SHOTS[shotIdx];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between font-mono-num text-xs bg-slate-950 border border-slate-700 px-3 py-2">
        <span className="text-amber-300 font-bold">
          Frame {shotIdx + 1} / {BAYWALK_PHOTO_SHOTS.length}
        </span>
        <span className="text-sky-300">{feedback}</span>
        <span className="text-emerald-300 font-bold">{totalPts} pts</span>
      </div>

      {/* Camera Viewfinder */}
      <div className="relative h-32 bg-gradient-to-b from-orange-950 via-rose-950/70 to-slate-950 border-2 border-slate-600 overflow-hidden">
        {/* Rule-of-thirds center target reticle */}
        <div
          className="absolute top-3 bottom-3 border-2 border-dashed border-amber-300/80 bg-amber-400/10"
          style={{
            left: `${cfg.targetCenter - cfg.perfectHalf}%`,
            width: `${cfg.perfectHalf * 2}%`,
          }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 px-2.5 py-2 border-2 border-white font-pixel text-[9px] text-slate-950 font-bold shadow-lg whitespace-nowrap"
          style={{
            left: `${subjectPos}%`,
            backgroundColor: cfg.badgeColor,
          }}
        >
          {cfg.subjectName}
        </div>
      </div>

      <button
        type="button"
        onClick={handleSnap}
        className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-sm py-3.5 cursor-pointer"
      >
        SNAP SHUTTER [SPACE]
      </button>
    </div>
  );
};
