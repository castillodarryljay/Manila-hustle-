import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveModal,
  CameraMode,
  CharacterCustomization,
  DialogueChoice,
  EndRunSnapshot,
  GameScreenState,
  HudSnapshot,
  Landmark,
  PartTimeJob,
  RomanceCharacter,
  StudentProgressState,
  TransitRoute,
} from './game/types';
import {
  academicsToGwa,
  advanceGameTime,
  applyChoiceEffect,
  buildEndRunSnapshot,
  calculateTransitTrip,
  congestionToLabel,
  createInitialProgress,
  DEFAULT_CUSTOMIZATION,
  evaluateGraduationEligibility,
  getUrgentDeadlineLabel,
  loadProgressFromStorage,
  performPartTimeJob,
  saveProgressToStorage,
} from './game/simulation';
import {
  DISTRICT_LABELS,
  getCorridorAt,
  getDistrictAt,
  getLandmarkById,
  getStreetNameAt,
  isWorldPointFlooded,
  PLAYER_SPAWN,
  TILE_SIZE,
} from './game/manilaMap';
import {
  DYNAMIC_PH_EVENTS,
  getCourseMeta,
  STORY_MISSIONS,
} from './game/storyData';
import {
  createInitialWorld,
  InputState,
  spawnParticle,
  stepWorldSimulation,
  WorldSimulation,
} from './game/worldEngine';
import { Manila3DScene } from './game/scene3d';
import { MinimapRenderer } from './game/minimapRenderer';
import { audioEngine } from './game/audio';
import { TitleScreen } from './components/TitleScreen';
import { CharacterCreator } from './components/CharacterCreator';
import { GameHud } from './components/GameHud';
import { TransitMapModal } from './components/TransitMapModal';
import { StudentDashboard } from './components/StudentDashboard';
import {
  ActiveInteraction,
  LocationAndEventModal,
} from './components/LocationAndEventModal';
import { StatusModal } from './components/StatusModal';
import { OfflineIndicator } from './components/PWAInstallButton';

function buildHudSnapshot(
  world: WorldSimulation,
  progress: StudentProgressState,
  cameraMode: CameraMode
): HudSnapshot {
  const player = world.player;
  const veh = player.inVehicleId
    ? world.vehicles.find((v) => v.id === player.inVehicleId) ?? null
    : null;
  const mission = STORY_MISSIONS[progress.storyIndex];
  const missionLm = mission ? getLandmarkById(mission.landmarkId) : null;
  const distPx = missionLm
    ? Math.hypot(missionLm.interactX - player.x, missionLm.interactY - player.y)
    : 0;
  const corridor = getCorridorAt(player.x, player.y);
  const congVal = world.congestion[corridor];
  const floodWarning =
    (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') &&
    isWorldPointFlooded(player.x, player.y);

  let interactPrompt: string | null = null;
  if (veh) {
    interactPrompt = `Exit ${veh.signboard}`;
  } else if (world.nearbyLandmark) {
    const isStoryHere = mission && mission.landmarkId === world.nearbyLandmark.id;
    interactPrompt = isStoryHere
      ? `Story: ${world.nearbyLandmark.shortName}`
      : `Enter ${world.nearbyLandmark.shortName}`;
  } else if (world.nearbyVehicle) {
    interactPrompt = `Drive ${world.nearbyVehicle.signboard}`;
  }

  const elig = evaluateGraduationEligibility(progress);

  return {
    cash: progress.cash,
    energy: progress.energy,
    academics: progress.academics,
    gwa: academicsToGwa(progress.academics),
    social: progress.social,
    day: progress.day,
    hour: progress.hour,
    weather: progress.weather,
    districtName: DISTRICT_LABELS[getDistrictAt(player.x, player.y)],
    streetName: getStreetNameAt(player.x, player.y),
    inVehicle: Boolean(veh),
    drifting: Boolean(veh && veh.drifting),
    vehicleLabel: veh ? veh.signboard : '',
    speedKph: veh ? Math.abs(veh.speed) * 0.42 : 0,
    cameraMode,
    radioStation: audioEngine.getStation(),
    muted: audioEngine.isMuted(),
    missionTitle: mission ? mission.title : 'Graduation Cleared!',
    missionChapter: mission ? mission.chapterLabel : 'Finale',
    missionTargetName: missionLm ? missionLm.shortName : 'U-Belt',
    missionDistanceM: Math.round(distPx / 4),
    interactPrompt,
    congestionLevel: congestionToLabel(congVal),
    floodWarning,
    graduationEligible: elig.eligible,
    tuitionPaid: progress.tuitionPaid,
    tuitionRequired: progress.tuitionRequired,
    urgentDeadline: getUrgentDeadlineLabel(progress),
  };
}

export default function App() {
  const [screen, setScreen] = useState<GameScreenState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [activeInteraction, setActiveInteraction] = useState<ActiveInteraction | null>(null);
  const [savedRun, setSavedRun] = useState<StudentProgressState | null>(() =>
    loadProgressFromStorage()
  );
  const [progress, setProgress] = useState<StudentProgressState>(() =>
    createInitialProgress(DEFAULT_CUSTOMIZATION)
  );
  const [endSnapshot, setEndSnapshot] = useState<EndRunSnapshot | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');

  // Isolated refs so the 3D WebGL loop NEVER causes React teardown
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldSimulation>(createInitialWorld());
  const scene3dRef = useRef<Manila3DScene | null>(null);
  const minimapRef = useRef<MinimapRenderer | null>(null);
  const progressRef = useRef<StudentProgressState>(progress);
  const screenRef = useRef<GameScreenState>(screen);
  const modalRef = useRef<ActiveModal>(activeModal);
  const cameraModeRef = useRef<CameraMode>(cameraMode);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const virtualDirsRef = useRef({ up: false, down: false, left: false, right: false });
  const virtualJumpDriftRef = useRef(false);
  const pendingJumpRef = useRef(false);
  const pendingInteractRef = useRef(false);
  const pendingHornRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() =>
    buildHudSnapshot(worldRef.current, progress, 'chase')
  );

  // Keep refs synced
  progressRef.current = progress;
  screenRef.current = screen;
  modalRef.current = activeModal;
  cameraModeRef.current = cameraMode;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4200);
  }, []);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    const mapped =
      screen === 'customize' ? 'title' : screen;
    document.body.dataset.state = mapped;
    audioEngine.setPaused(screen === 'paused' || screen === 'gameover');
  }, [screen]);

  const clearInputs = useCallback(() => {
    keysHeldRef.current.clear();
    virtualDirsRef.current = { up: false, down: false, left: false, right: false };
    virtualJumpDriftRef.current = false;
    pendingJumpRef.current = false;
    pendingInteractRef.current = false;
    pendingHornRef.current = false;
  }, []);

  const toggleCameraMode = useCallback(() => {
    setCameraMode((prev) => {
      const next: CameraMode =
        prev === 'chase' ? 'pov' : prev === 'pov' ? 'isometric' : 'chase';
      cameraModeRef.current = next;
      setHud(buildHudSnapshot(worldRef.current, progressRef.current, next));
      return next;
    });
    audioEngine.playClick();
  }, []);

  const commitProgress = useCallback(
    (next: StudentProgressState, triggerToast = true) => {
      const prevToast = progressRef.current.lastToast;
      progressRef.current = next;
      setProgress(next);
      if (triggerToast && next.lastToast && next.lastToast !== prevToast) {
        showToast(next.lastToast);
      }
      if (next.outcome !== 'none') {
        const snap = buildEndRunSnapshot(next);
        setEndSnapshot(snap);
        setActiveModal('none');
        setActiveInteraction(null);
        clearInputs();
        if (next.outcome === 'graduated') {
          audioEngine.playVictory();
        } else {
          audioEngine.playDefeat();
        }
        window.setTimeout(() => {
          setScreen('gameover');
        }, 420);
      }
    },
    [clearInputs, showToast]
  );

  const startFreshRun = useCallback(
    (custom: CharacterCustomization) => {
      audioEngine.unlock();
      audioEngine.playClick();
      const freshProgress = createInitialProgress(custom);
      worldRef.current = createInitialWorld();
      scene3dRef.current?.syncStudentAppearance(freshProgress.profile);
      progressRef.current = freshProgress;
      setProgress(freshProgress);
      setEndSnapshot(null);
      setActiveModal('none');
      setActiveInteraction(null);
      clearInputs();
      setHud(buildHudSnapshot(worldRef.current, freshProgress, cameraModeRef.current));
      setScreen('playing');
      showToast(`Welcome ${freshProgress.profile.name}! Head to U-Belt Campus on España Blvd.`);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearInputs, showToast]
  );

  const handleContinueSave = useCallback(() => {
    if (!savedRun) return;
    audioEngine.unlock();
    audioEngine.playClick();
    worldRef.current = createInitialWorld();
    scene3dRef.current?.syncStudentAppearance(savedRun.profile);
    progressRef.current = savedRun;
    setProgress(savedRun);
    setEndSnapshot(null);
    setActiveModal('none');
    setActiveInteraction(null);
    clearInputs();
    setHud(buildHudSnapshot(worldRef.current, savedRun, cameraModeRef.current));
    setScreen('playing');
    showToast(`Resumed ${savedRun.profile.name}'s run on Day ${savedRun.day}.`);
  }, [clearInputs, savedRun, showToast]);

  const handleInteractLandmark = useCallback((lm: Landmark) => {
    clearInputs();
    const cur = progressRef.current;
    const activeMission = STORY_MISSIONS[cur.storyIndex];
    if (activeMission && activeMission.landmarkId === lm.id) {
      setActiveInteraction({ type: 'story', mission: activeMission, landmark: lm });
      setActiveModal('dialogue');
    } else {
      setActiveInteraction({ type: 'landmark', landmark: lm });
      setActiveModal('dialogue');
    }
  }, [clearInputs]);

  const handleTriggerDynamicEvent = useCallback(() => {
    if (screenRef.current !== 'playing' || modalRef.current !== 'none') return;
    const cur = progressRef.current;
    const unseen = DYNAMIC_PH_EVENTS.filter(
      (ev) => !cur.activeEventIdsSeen.includes(ev.id)
    );
    const pool = unseen.length > 0 ? unseen : DYNAMIC_PH_EVENTS;
    const pick = pool[Math.floor((cur.day + cur.eventsResolved) % pool.length)];
    if (!pick) return;
    clearInputs();
    audioEngine.playAlert();
    setActiveInteraction({ type: 'event', event: pick });
    setActiveModal('event');
  }, [clearInputs]);

  // Keep callback refs fresh for the single-mount 60fps loop
  const callbacksRef = useRef({
    onInteractLandmark: handleInteractLandmark,
    onTriggerDynamicEvent: handleTriggerDynamicEvent,
    commitProgress,
  });
  callbacksRef.current = {
    onInteractLandmark: handleInteractLandmark,
    onTriggerDynamicEvent: handleTriggerDynamicEvent,
    commitProgress,
  };

  // Single-mount Three.js 3D WebGL Simulation & Render Loop (GPU rAF + Software-WebGL fenceSync)
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const scene3d = new Manila3DScene(mountEl);
    scene3dRef.current = scene3d;
    scene3d.syncStudentAppearance(progressRef.current.profile);

    if (!minimapRef.current) {
      minimapRef.current = new MinimapRenderer(140, 110);
    }

    let needsRender = true;
    const handleResize = () => {
      scene3d.resize(window.innerWidth, window.innerHeight);
      needsRender = true;
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTs = performance.now();
    let hudTimer = 0.2;

    const scheduleNext = (didDraw: boolean) => {
      if (disposed) return;
      if (scene3d.isSoftwareGl) {
        if (didDraw) {
          scene3d.afterDraw(() => {
            if (!disposed) tick(performance.now());
          });
        } else {
          timerId = window.setTimeout(() => {
            if (!disposed) tick(performance.now());
          }, 120);
        }
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (ts: number) => {
      if (disposed) return;
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0.008), 0.05);

      const curScreen = screenRef.current;
      const curModal = modalRef.current;
      const curCamMode = cameraModeRef.current;
      const isTitleTour = curScreen === 'title';
      const isPausedSim =
        curScreen === 'customize' ||
        curScreen === 'paused' ||
        curScreen === 'gameover' ||
        (curScreen === 'playing' && curModal !== 'none');

      if (!isPausedSim) {
        const keys = keysHeldRef.current;
        const vdir = virtualDirsRef.current;
        const camFwd = scene3d.getCameraForwardXZ();
        const input: InputState = {
          up: keys.has('KeyW') || keys.has('ArrowUp') || vdir.up,
          down: keys.has('KeyS') || keys.has('ArrowDown') || vdir.down,
          left: keys.has('KeyA') || keys.has('ArrowLeft') || vdir.left,
          right: keys.has('KeyD') || keys.has('ArrowRight') || vdir.right,
          jumpOrDriftHeld: keys.has('Space') || virtualJumpDriftRef.current,
          jumpJustPressed: pendingJumpRef.current,
          interactJustPressed: pendingInteractRef.current,
          hornJustPressed: pendingHornRef.current,
          camFwdX: camFwd.x,
          camFwdY: camFwd.z,
        };
        pendingJumpRef.current = false;
        pendingInteractRef.current = false;
        pendingHornRef.current = false;

        stepWorldSimulation(
          worldRef.current,
          progressRef.current,
          input,
          dt,
          isTitleTour,
          (lm) => callbacksRef.current.onInteractLandmark(lm),
          (hours) => {
            const next = advanceGameTime(progressRef.current, hours);
            callbacksRef.current.commitProgress(next, true);
          },
          () => callbacksRef.current.onTriggerDynamicEvent()
        );
        needsRender = true;
      }

      let didDraw = false;
      if (needsRender) {
        scene3d.render(worldRef.current, progressRef.current, dt, isTitleTour, curCamMode);
        needsRender = false;
        didDraw = true;
      }

      if (curScreen === 'playing' && !isPausedSim) {
        hudTimer += dt;
        if (hudTimer >= 0.2) {
          hudTimer = 0;
          const mm = minimapCanvasRef.current;
          if (mm) {
            const mctx = mm.getContext('2d');
            if (mctx) {
              minimapRef.current?.render(
                mctx,
                mm.width,
                mm.height,
                worldRef.current,
                progressRef.current
              );
            }
          }
          setHud(buildHudSnapshot(worldRef.current, progressRef.current, curCamMode));
        }
      }

      scheduleNext(didDraw);
    };

    // Multi-touch-safe 360° swipe & mouse-drag camera look on the 3D viewport!
    let activeLookPointerId: number | null = null;
    let lastPtrX = 0;
    let lastPtrY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (screenRef.current !== 'playing' || modalRef.current !== 'none') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activeLookPointerId !== null) return;
      activeLookPointerId = e.pointerId;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      try {
        mountEl.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointer events may not support capture
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeLookPointerId === null || e.pointerId !== activeLookPointerId) return;
      if (screenRef.current !== 'playing' || modalRef.current !== 'none') {
        activeLookPointerId = null;
        return;
      }
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      if (dx !== 0 || dy !== 0) {
        scene3d.rotateCameraBySwipe(
          dx,
          dy,
          cameraModeRef.current,
          Boolean(worldRef.current.player.inVehicleId)
        );
        needsRender = true;
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (e.pointerId === activeLookPointerId) {
        activeLookPointerId = null;
        try {
          if (mountEl.hasPointerCapture(e.pointerId)) {
            mountEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release failures
        }
      }
    };

    mountEl.addEventListener('pointerdown', onPointerDown);
    mountEl.addEventListener('pointermove', onPointerMove);
    mountEl.addEventListener('pointerup', onPointerEnd);
    mountEl.addEventListener('pointercancel', onPointerEnd);

    tick(performance.now());

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      mountEl.removeEventListener('pointerdown', onPointerDown);
      mountEl.removeEventListener('pointermove', onPointerMove);
      mountEl.removeEventListener('pointerup', onPointerEnd);
      mountEl.removeEventListener('pointercancel', onPointerEnd);
      scene3d.dispose();
      scene3dRef.current = null;
    };
  }, []);

  // Unified Keyboard Input Listener & Window Blur Hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Allow typing normally in character name input
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }

      const curScreen = screenRef.current;
      const curModal = modalRef.current;

      // Title screen Enter / Space start handshake
      if (curScreen === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startFreshRun(DEFAULT_CUSTOMIZATION);
        }
        return;
      }

      if (curScreen === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setScreen('playing');
        }
        return;
      }

      if (curScreen !== 'playing') return;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (curModal !== 'none') {
          setActiveModal('none');
          setActiveInteraction(null);
        } else {
          clearInputs();
          setScreen('paused');
        }
        return;
      }

      if (e.code === 'KeyP' && curModal === 'none') {
        e.preventDefault();
        clearInputs();
        setScreen('paused');
        return;
      }

      if (e.code === 'KeyM' && (curModal === 'none' || curModal === 'map')) {
        e.preventDefault();
        clearInputs();
        audioEngine.playClick();
        setActiveModal(curModal === 'map' ? 'none' : 'map');
        return;
      }

      if (e.code === 'Tab' && (curModal === 'none' || curModal === 'dashboard')) {
        e.preventDefault();
        clearInputs();
        audioEngine.playClick();
        setActiveModal(curModal === 'dashboard' ? 'none' : 'dashboard');
        return;
      }

      if (e.code === 'KeyR' && curModal === 'none') {
        e.preventDefault();
        audioEngine.unlock();
        audioEngine.cycleStation();
        setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
        return;
      }

      if (e.code === 'KeyU' && curModal === 'none') {
        e.preventDefault();
        audioEngine.setMuted(!audioEngine.isMuted());
        setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
        return;
      }

      if (e.code === 'KeyC' && curModal === 'none') {
        e.preventDefault();
        toggleCameraMode();
        return;
      }

      if (curModal !== 'none') return;

      if (!e.repeat) {
        if (e.code === 'KeyE') {
          e.preventDefault();
          pendingInteractRef.current = true;
        } else if (e.code === 'KeyH') {
          e.preventDefault();
          pendingHornRef.current = true;
        } else if (e.code === 'Space') {
          e.preventDefault();
          pendingJumpRef.current = true;
        }
      }

      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
        ].includes(e.code)
      ) {
        e.preventDefault();
        keysHeldRef.current.add(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const onBlur = () => {
      clearInputs();
    };

    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clearInputs, startFreshRun, toggleCameraMode]);

  // Modal & Gameplay Action Handlers
  const handleSelectChoice = (choice: DialogueChoice, missionId?: string) => {
    const cur = progressRef.current;
    const isEvent = activeInteraction?.type === 'event';
    let next = applyChoiceEffect(cur, choice.effect, missionId, choice.outcomeText);
    if (isEvent && activeInteraction.type === 'event') {
      next = {
        ...next,
        eventsResolved: next.eventsResolved + 1,
        activeEventIdsSeen: [
          ...next.activeEventIdsSeen,
          activeInteraction.event.id,
        ],
      };
    }
    if ((choice.effect.cash ?? 0) > 0) audioEngine.playCashChime();
    else audioEngine.playClick();

    saveProgressToStorage(next);
    setSavedRun(next);
    commitProgress(next, false);

    if (next.outcome === 'none') {
      setActiveInteraction({
        type: 'result',
        title: missionId ? 'Milestone Updated' : 'Decision Outcome',
        message: choice.outcomeText,
        speakerColor: '#f59e0b',
      });
    }
  };

  const handleWorkJob = (job: PartTimeJob) => {
    const next = performPartTimeJob(progressRef.current, job);
    audioEngine.playCashChime();
    saveProgressToStorage(next);
    setSavedRun(next);
    commitProgress(next, false);
    if (next.outcome === 'none') {
      setActiveInteraction({
        type: 'result',
        title: job.title,
        message: next.lastToast,
        speakerColor: '#d97706',
      });
    }
  };

  const handleQuickLandmarkAction = (actionId: string, lm: Landmark) => {
    const cur = progressRef.current;
    const course = getCourseMeta(cur.profile.course);
    let next = cur;
    let msg = '';

    if (actionId === 'dorm_sleep') {
      next = applyChoiceEffect(cur, { energy: 55, hours: 6 });
      msg = 'You slept soundly under the Sampaloc electric fan. Energy restored (+55)!';
    } else if (actionId === 'dorm_study') {
      next = applyChoiceEffect(cur, { energy: -15, academics: 6, hours: 2 });
      msg = `Reviewed ${course.shortCode} handouts and problem sets (+6 Academics).`;
    } else if (actionId === 'dorm_rent') {
      next = applyChoiceEffect(cur, { payRent: true, social: 5 });
      msg = 'Paid Aling Nena weekly Sampaloc bedspace rent! Receipt signed.';
    } else if (actionId === 'campus_lecture') {
      next = applyChoiceEffect(cur, {
        energy: -course.studyDrain,
        academics: 9,
        social: 3,
        hours: 3,
      });
      msg = `Attended ${course.shortCode} lecture at ${lm.shortName} (+9 Academics)!`;
    } else if (actionId === 'campus_tuition') {
      const rem = Math.max(0, cur.tuitionRequired - cur.tuitionPaid);
      const amt = Math.min(400, rem);
      next = applyChoiceEffect(cur, { payTuition: amt });
      msg = `Paid ₱${amt} toward Registrar tuition clearance!`;
    } else if (actionId === 'eat_meal') {
      next = applyChoiceEffect(cur, { cash: -65, energy: 32, hours: 1 });
      msg = 'Hot siomai rice & gulaman hit the spot (+32 Energy)!';
    } else if (actionId === 'luneta_unwind') {
      next = applyChoiceEffect(cur, { energy: 22, social: 8, hours: 1 });
      msg = 'Manila breeze by the Rizal Monument cleared your head (+22 Energy, +8 Social).';
    }

    audioEngine.playCashChime();
    saveProgressToStorage(next);
    setSavedRun(next);
    commitProgress(next, false);
    if (next.outcome === 'none') {
      setActiveInteraction({
        type: 'result',
        title: lm.name,
        message: msg,
        speakerColor: '#0ea5e9',
      });
    }
  };

  const handleRomanceDate = (rc: RomanceCharacter, lm: Landmark) => {
    const next = applyChoiceEffect(progressRef.current, {
      cash: -90,
      energy: 15,
      social: 10,
      academics: rc.id === 'maya' ? 5 : 0,
      romanceId: rc.id,
      romanceDelta: 16,
      hours: 2,
    });
    audioEngine.playCashChime();
    saveProgressToStorage(next);
    setSavedRun(next);
    commitProgress(next, false);
    if (next.outcome === 'none') {
      setActiveInteraction({
        type: 'result',
        title: `Date with ${rc.name}`,
        message: `You spent a memorable afternoon with ${rc.name} at ${lm.name}! Relationship grew to ${next.romance[rc.id]}/100.`,
        speakerColor: rc.color,
      });
    }
  };

  const handleBoardTransit = (route: TransitRoute, dest: Landmark) => {
    const cur = progressRef.current;
    const trip = calculateTransitTrip(route, cur.hour, cur.weather);
    if (cur.cash < trip.farePhp) return;

    // Exit vehicle if driving one
    const world = worldRef.current;
    if (world.player.inVehicleId) {
      const v = world.vehicles.find((veh) => veh.id === world.player.inVehicleId);
      if (v) v.isPlayerDriven = false;
      world.player.inVehicleId = null;
    }

    // Move player safely to destination landmark entrance
    world.player.x = dest.interactX;
    world.player.y = dest.interactY + 6;
    world.cameraX = world.player.x;
    world.cameraY = world.player.y;

    const next = applyChoiceEffect(
      cur,
      { cash: -trip.farePhp, hours: trip.travelMinutes / 60 },
      undefined,
      `Arrived at ${dest.shortName} via ${route.mode.toUpperCase()} (-₱${trip.farePhp}, ${trip.travelMinutes}m)`
    );
    audioEngine.playHorn(route.mode === 'jeepney');
    for (let k = 0; k < 8; k++) {
      spawnParticle(
        world,
        world.player.x,
        world.player.y,
        (Math.random() - 0.5) * 80,
        (Math.random() - 0.5) * 80,
        0.65,
        3.5,
        '#facc15',
        14,
        45
      );
    }
    commitProgress(next, true);
    setActiveModal('none');
    setHud(buildHudSnapshot(world, next, cameraModeRef.current));
  };

  const handleSaveManual = () => {
    const ok = saveProgressToStorage(progressRef.current);
    if (ok) {
      setSavedRun(progressRef.current);
      audioEngine.playCashChime();
      showToast('Progress saved to this browser!');
    }
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#12161c]">
      {/* Isolated Full-Viewport 3D HD-Pixel Open World Canvas (Drag/Swipe to look 360°) */}
      <div
        ref={canvasMountRef}
        data-testid="manila-world-canvas"
        className="fixed inset-0 z-0 touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Non-intrusive Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Title Screen over Live 3D Manila Flyover */}
      {screen === 'title' && (
        <TitleScreen
          savedRun={savedRun}
          onQuickStart={() => startFreshRun(DEFAULT_CUSTOMIZATION)}
          onOpenCustomize={() => {
            audioEngine.unlock();
            audioEngine.playClick();
            setScreen('customize');
          }}
          onContinueSave={handleContinueSave}
        />
      )}

      {/* Character Customization Modal */}
      {screen === 'customize' && (
        <CharacterCreator
          initialValue={progress.profile}
          onBack={() => setScreen('title')}
          onConfirm={(custom) => startFreshRun(custom)}
        />
      )}

      {/* Active Gameplay World-Matched HUD */}
      {screen === 'playing' && (
        <GameHud
          hud={hud}
          minimapCanvasRef={minimapCanvasRef}
          toastMessage={toastMessage}
          onOpenMap={() => {
            clearInputs();
            audioEngine.playClick();
            setActiveModal('map');
          }}
          onOpenDashboard={() => {
            clearInputs();
            audioEngine.playClick();
            setActiveModal('dashboard');
          }}
          onToggleCamera={toggleCameraMode}
          onCycleRadio={() => {
            audioEngine.unlock();
            audioEngine.cycleStation();
            setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
          }}
          onToggleMute={() => {
            audioEngine.setMuted(!audioEngine.isMuted());
            setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
          }}
          onPause={() => {
            clearInputs();
            setScreen('paused');
          }}
          onVirtualDir={(dir, pressed) => {
            virtualDirsRef.current[dir] = pressed;
          }}
          onVirtualJumpOrDrift={(pressed) => {
            if (pressed && !virtualJumpDriftRef.current) {
              pendingJumpRef.current = true;
            }
            virtualJumpDriftRef.current = pressed;
          }}
          onVirtualInteract={() => {
            pendingInteractRef.current = true;
          }}
          onVirtualHorn={() => {
            pendingHornRef.current = true;
          }}
        />
      )}

      {/* NCR Geographic Map & Jeepney/LRT Transit Navigator */}
      {screen === 'playing' && activeModal === 'map' && (
        <TransitMapModal
          progress={progress}
          playerX={worldRef.current.player.x}
          playerY={worldRef.current.player.y}
          onBoardTransit={handleBoardTransit}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Student Survival Portal Dashboard */}
      {screen === 'playing' && activeModal === 'dashboard' && (
        <StudentDashboard
          progress={progress}
          onPayTuitionInstallment={(amt) => {
            const next = applyChoiceEffect(
              progressRef.current,
              { payTuition: amt },
              undefined,
              `Paid ₱${amt} toward College Tuition Clearance!`
            );
            audioEngine.playCashChime();
            commitProgress(next, true);
          }}
          onPayRentEarly={() => {
            const next = applyChoiceEffect(
              progressRef.current,
              { payRent: true, social: 4 },
              undefined,
              'Prepaid Sampaloc Bedspace weekly rent!'
            );
            audioEngine.playCashChime();
            commitProgress(next, true);
          }}
          onSaveGame={handleSaveManual}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Story Missions, Landmarks & Dynamic PH Socio-Cultural Events */}
      {screen === 'playing' &&
        (activeModal === 'dialogue' || activeModal === 'event') &&
        activeInteraction && (
          <LocationAndEventModal
            interaction={activeInteraction}
            progress={progress}
            onSelectChoice={handleSelectChoice}
            onWorkJob={handleWorkJob}
            onQuickLandmarkAction={handleQuickLandmarkAction}
            onRomanceDate={handleRomanceDate}
            onClose={() => {
              setActiveModal('none');
              setActiveInteraction(null);
              setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
            }}
          />
        )}

      {/* Pause & Victory / Game Over Status Modals */}
      {(screen === 'paused' || screen === 'gameover') && (
        <StatusModal
          mode={screen}
          endSnapshot={endSnapshot}
          onResume={() => setScreen('playing')}
          onSaveGame={handleSaveManual}
          onRestart={() => startFreshRun(progress.profile)}
          onReturnTitle={() => {
            clearInputs();
            setActiveModal('none');
            setActiveInteraction(null);
            worldRef.current = createInitialWorld();
            worldRef.current.cameraX = PLAYER_SPAWN.x;
            worldRef.current.cameraY = PLAYER_SPAWN.y + 4 * TILE_SIZE;
            setScreen('title');
          }}
        />
      )}
    </main>
  );
}
