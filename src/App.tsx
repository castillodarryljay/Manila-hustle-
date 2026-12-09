import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveModal,
  CameraMode,
  CharacterCustomization,
  EndRunSnapshot,
  GameScreenState,
  HudSnapshot,
  Landmark,
  MiniGameId,
  MiniGameResult,
  NpcEntity,
  PartTimeJob,
  RomanceCharacter,
  SchoolZone,
  StudentProgressState,
  TransitRoute,
  VehicleKind,
} from './game/types';
import {
  academicsToGwa,
  acceptMidnightJeepQuest,
  advanceGameTime,
  applyLandmarkMiniGameResult,
  applyTransitRide,
  attendClassWithQuiz,
  buildEndRunSnapshot,
  canAcceptMidnightJeepQuest,
  canAttendClass,
  canPlayLandmarkMiniGame,
  clamp,
  completeActiveSideHustle,
  completeCurrentQuestStep,
  completeDailyUniqueStory,
  completeMidnightJeepQuest,
  congestionToLabel,
  createInitialProgress,
  DEFAULT_CUSTOMIZATION,
  dormSelfStudy,
  eatCampusCanteenMeal,
  eatKarinderyaMeal,
  evaluateGraduationEligibility,
  exportSaveCode,
  getUrgentDeadlineLabel,
  goOnCampusDate,
  importSaveCode,
  loadProgressFromStorage,
  normalizeCustomization,
  payRentAtDorm,
  payTuitionAtCampus,
  saveProgressToStorage,
  sleepAtDorm,
  startSideHustle,
  studyAtCampusLibrary,
  unwindAtLuneta,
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
import { getPhCalendarInfo } from './game/phCalendar';
import { getSchoolRoomNameAt } from './game/schoolMap';
import {
  getInteriorMap,
  getInteriorRoomNameAt,
  InteriorZone,
} from './game/interiorMaps';
import {
  GameSettings,
  loadSettingsFromStorage,
  saveSettingsToStorage,
} from './game/settings';
import {
  getCourseMeta,
  getDailyStoryForDay,
  getNextQuizQuestion,
  STORY_QUESTS,
  WORLD_BULLETINS,
} from './game/storyData';
import {
  createInitialWorld,
  enterEstablishmentMap,
  enterSchoolMap,
  exitEstablishmentMap,
  exitPlayerVehicle,
  exitSchoolMap,
  InputState,
  MIDNIGHT_JEEP_NPC_ID,
  MIDNIGHT_LUNA_POS,
  spawnParticle,
  startMidnightJeepWiggle,
  stepWorldSimulation,
  WorldSimulation,
} from './game/worldEngine';
import { Manila3DScene } from './game/scene3d';
import { MinimapRenderer } from './game/minimapRenderer';
import { audioEngine } from './game/audio';
import { useAppUpdate } from './hooks/useAppUpdate';
import { TitleScreen } from './components/TitleScreen';
import { CharacterCreator } from './components/CharacterCreator';
import { GameHud } from './components/GameHud';
import { TransitMapModal } from './components/TransitMapModal';
import { StudentDashboard } from './components/StudentDashboard';
import {
  ActiveInteraction,
  LocationAndEventModal,
} from './components/LocationAndEventModal';
import {
  ActiveMiniGameSession,
  StoryMiniGameModal,
} from './components/StoryMiniGameModal';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { getMiniGameMeta } from './game/minigames';
import { StatusModal } from './components/StatusModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SettingsModal } from './components/SettingsModal';
import { UpdateBanner } from './components/UpdateBanner';

function buildHudSnapshot(
  world: WorldSimulation,
  progress: StudentProgressState,
  cameraMode: CameraMode
): HudSnapshot {
  const player = world.player;
  const inSchool = world.activeMap === 'school';
  const inInterior = world.activeMap === 'interior';
  const inAnyInterior = inSchool || inInterior;
  const activeInteriorDef =
    inInterior && world.activeInteriorId
      ? getInteriorMap(world.activeInteriorId)
      : null;

  const veh =
    !inAnyInterior && player.inVehicleId
      ? world.vehicles.find((v) => v.id === player.inVehicleId) ?? null
      : null;
  const quest = STORY_QUESTS[progress.storyIndex];
  const questLm = quest ? getLandmarkById(quest.targetLandmarkId) : null;
  const distPx =
    !inAnyInterior && questLm
      ? Math.hypot(questLm.interactX - player.x, questLm.interactY - player.y)
      : 0;

  const hustleDropLm = progress.activeHustle
    ? getLandmarkById(progress.activeHustle.dropoffLandmarkId)
    : null;
  const hustleDistPx =
    !inAnyInterior && hustleDropLm
      ? Math.hypot(hustleDropLm.interactX - player.x, hustleDropLm.interactY - player.y)
      : 0;

  const corridor = getCorridorAt(player.x, player.y);
  const congVal = world.congestion[corridor];
  const floodWarning =
    !inAnyInterior &&
    (progress.weather === 'habagat_rain' || progress.weather === 'typhoon') &&
    isWorldPointFlooded(player.x, player.y);

  const cal = getPhCalendarInfo(progress.day, progress.hour, progress.profile.course);

  const dailyStory = getDailyStoryForDay(progress.day);
  const dailyStoryLm = getLandmarkById(dailyStory.targetLandmarkId);

  let interactPrompt: string | null = null;
  if (inSchool) {
    if (world.nearbySchoolZone) {
      if (world.nearbySchoolZone.actionKind === 'exit_gate') {
        interactPrompt = 'Exit to España Blvd';
      } else {
        interactPrompt = `Use ${world.nearbySchoolZone.shortName}`;
      }
    } else if (world.nearbyNpc) {
      interactPrompt = `Talk to ${world.nearbyNpc.name}`;
    }
  } else if (inInterior) {
    if (world.nearbyInteriorZone) {
      const iz = world.nearbyInteriorZone;
      if (iz.actionKind === 'exit_door') {
        interactPrompt = `Exit ${activeInteriorDef?.shortName ?? 'Building'}`;
      } else {
        interactPrompt = `Use ${iz.shortName}`;
      }
    } else if (world.nearbyNpc) {
      interactPrompt = `Talk to ${world.nearbyNpc.name}`;
    }
  } else if (veh) {
    interactPrompt = `Exit ${veh.signboard}`;
  } else if (world.nearbyLandmark) {
    const isHustleDropHere =
      progress.activeHustle &&
      progress.activeHustle.dropoffLandmarkId === world.nearbyLandmark.id;
    const isQuestHere = quest && quest.targetLandmarkId === world.nearbyLandmark.id;
    const isDailyHere =
      !progress.dailyCaps.dailyStoryCompletedToday &&
      dailyStory.targetLandmarkId === world.nearbyLandmark.id;

    if (isHustleDropHere && !isQuestHere && !isDailyHere) {
      interactPrompt = `Deliver ${progress.activeHustle!.cargoLabel} (+₱${progress.activeHustle!.payPhp})`;
    } else if (world.nearbyLandmark.id === 'ubelt_campus') {
      interactPrompt = isQuestHere
        ? `Enter U-Belt Campus · ${quest.promptVerb}`
        : 'Walk Inside U-Belt Campus';
    } else if (isQuestHere) {
      interactPrompt = `Enter ${world.nearbyLandmark.shortName} · ${quest.promptVerb}`;
    } else {
      interactPrompt = `Walk Inside ${world.nearbyLandmark.shortName}`;
    }
  } else if (world.nearbyNpc) {
    interactPrompt = `Talk to ${world.nearbyNpc.name}`;
  } else if (world.nearbyVehicle) {
    interactPrompt = `Drive ${world.nearbyVehicle.signboard}`;
  }

  const elig = evaluateGraduationEligibility(progress);

  return {
    activeMap: world.activeMap,
    activeInteriorName: activeInteriorDef ? activeInteriorDef.shortName : null,
    cash: progress.cash,
    energy: progress.energy,
    academics: progress.academics,
    gwa: academicsToGwa(progress.academics),
    social: progress.social,
    day: progress.day,
    hour: progress.hour,
    calendarDateShort: cal.dateShort,
    calendarWeekdayShort: cal.weekdayShort,
    calendarTermLabel: cal.termLabel,
    schedulePeriodShort: cal.period.shortLabel,
    schedulePeriodLabel: cal.period.label,
    scheduleIsClassActive: cal.period.isClassActive,
    holidayName: cal.holidayName,
    weather: progress.weather,
    districtName: inSchool
      ? 'U-Belt State Univ.'
      : inInterior && activeInteriorDef
      ? activeInteriorDef.shortName
      : DISTRICT_LABELS[getDistrictAt(player.x, player.y)],
    streetName: inSchool
      ? getSchoolRoomNameAt(player.x, player.y)
      : inInterior && activeInteriorDef
      ? getInteriorRoomNameAt(activeInteriorDef, player.x, player.y)
      : getStreetNameAt(player.x, player.y),
    inVehicle: Boolean(veh),
    drifting: Boolean(veh && veh.drifting),
    vehicleLabel: veh ? veh.signboard : '',
    speedKph: veh ? Math.abs(veh.speed) * 0.42 : 0,
    cameraMode,
    radioStation: audioEngine.getStation(),
    muted: audioEngine.isMuted(),
    missionTitle: quest ? quest.title : 'Graduation Cleared!',
    missionObjective: quest ? quest.objectiveText : 'Diploma earned!',
    missionChapter: quest ? quest.chapterLabel : 'Finale',
    missionTargetName: questLm ? questLm.shortName : 'U-Belt',
    missionDistanceM: Math.round(distPx / 4),
    questStepNumber: Math.min(progress.storyIndex + 1, STORY_QUESTS.length),
    totalQuestSteps: STORY_QUESTS.length,
    activeHustleTitle: progress.activeHustle ? progress.activeHustle.title : null,
    activeHustleTargetName: hustleDropLm ? hustleDropLm.shortName : null,
    activeHustleDistanceM: Math.round(hustleDistPx / 4),
    interactPrompt,
    congestionLevel: congestionToLabel(congVal),
    floodWarning,
    graduationEligible: elig.eligible,
    tuitionPaid: progress.tuitionPaid,
    tuitionRequired: progress.tuitionRequired,
    urgentDeadline: getUrgentDeadlineLabel(progress),
    midnightEggActive: world.midnightEgg.active,
    midnightEggWiggleRemaining:
      world.midnightEgg.phase === 'wiggling' ? world.midnightEgg.wiggleTimer : 0,
    dailyStoryTitle: dailyStory.title,
    dailyStoryTargetName: dailyStoryLm.shortName,
    dailyStoryCompleted: progress.dailyCaps.dailyStoryCompletedToday,
  };
}

function spawnCelebrationBurst(world: WorldSimulation, color: string): void {
  for (let k = 0; k < 14; k++) {
    spawnParticle(
      world,
      world.player.x,
      world.player.y,
      (Math.random() - 0.5) * 110,
      (Math.random() - 0.5) * 110,
      0.7,
      3.5,
      color,
      14,
      55 + Math.random() * 35
    );
  }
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
  const [activeMiniGame, setActiveMiniGame] = useState<ActiveMiniGameSession | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcEntity | null>(null);
  const [savedRun, setSavedRun] = useState<StudentProgressState | null>(() =>
    loadProgressFromStorage()
  );
  const [progress, setProgress] = useState<StudentProgressState>(() => {
    const base = createInitialProgress(DEFAULT_CUSTOMIZATION);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const hourParam = params.get('hour');
      if (hourParam !== null) {
        const parsedHour = Number(hourParam);
        if (!Number.isNaN(parsedHour)) {
          base.hour = clamp(parsedHour, 0, 23.99);
        }
      }
    }
    return base;
  });
  const [settings, setSettings] = useState<GameSettings>(() => loadSettingsFromStorage());
  const [settingsOpenOnTitle, setSettingsOpenOnTitle] = useState(false);
  const [transitionFading, setTransitionFading] = useState(false);
  const [endSnapshot, setEndSnapshot] = useState<EndRunSnapshot | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [cameraMode, setCameraMode] = useState<CameraMode>(() => settings.defaultCameraMode);
  const appUpdate = useAppUpdate();

  // Isolated refs so the 3D WebGL loop NEVER causes React teardown
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldSimulation>(
    (() => {
      const w = createInitialWorld();
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          if (params.get('map') === 'school') {
            enterSchoolMap(w);
          } else if (params.get('near_luna') === '1') {
            w.player.x = MIDNIGHT_LUNA_POS.x + 22;
            w.player.y = MIDNIGHT_LUNA_POS.y + 8;
            w.player.facingX = -0.92;
            w.player.facingY = -0.38;
            w.cameraX = w.player.x;
            w.cameraY = w.player.y;
          }
        }
      }
      return w;
    })()
  );
  const scene3dRef = useRef<Manila3DScene | null>(null);
  const minimapRef = useRef<MinimapRenderer | null>(null);
  const progressRef = useRef<StudentProgressState>(progress);
  const settingsRef = useRef<GameSettings>(settings);
  const screenRef = useRef<GameScreenState>(screen);
  const modalRef = useRef<ActiveModal>(activeModal);
  const cameraModeRef = useRef<CameraMode>(cameraMode);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const virtualDirsRef = useRef({ up: false, down: false, left: false, right: false });
  const virtualJumpDriftRef = useRef(false);
  const pendingJumpRef = useRef(false);
  const pendingInteractRef = useRef(false);
  const pendingHornRef = useRef(false);
  const lastVehicleKindRef = useRef<VehicleKind | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() =>
    buildHudSnapshot(worldRef.current, progress, cameraMode)
  );

  progressRef.current = progress;
  settingsRef.current = settings;
  screenRef.current = screen;
  modalRef.current = activeModal;
  cameraModeRef.current = cameraMode;

  const refreshMinimapNow = useCallback(() => {
    const mm = minimapCanvasRef.current;
    if (!mm) return;
    const mctx = mm.getContext('2d');
    if (!mctx) return;
    minimapRef.current?.render(
      mctx,
      mm.width,
      mm.height,
      worldRef.current,
      progressRef.current
    );
  }, []);

  const triggerMapFade = useCallback(() => {
    setTransitionFading(true);
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      setTransitionFading(false);
    }, 140);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  }, []);

  // Sync saved audio & 3D scene settings live
  useEffect(() => {
    saveSettingsToStorage(settings);
    audioEngine.applyVolumes(
      settings.masterVolume,
      settings.musicVolume,
      settings.sfxVolume,
      settings.muted
    );
    scene3dRef.current?.applySceneSettings(settings);
    setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
  }, [settings]);

  // Apply preferred default radio station on initial mount
  useEffect(() => {
    audioEngine.setStation(settingsRef.current.defaultRadio);
  }, []);

  // Auto-save active run safely on page hide / tab close so Git updates or reloads NEVER lose progress!
  useEffect(() => {
    const flushSaveSafely = () => {
      if (screenRef.current === 'playing' || screenRef.current === 'paused') {
        saveProgressToStorage(progressRef.current);
      }
      saveSettingsToStorage(settingsRef.current);
    };
    const onVisSave = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveSafely();
      }
    };
    window.addEventListener('beforeunload', flushSaveSafely);
    document.addEventListener('visibilitychange', onVisSave);
    return () => {
      window.removeEventListener('beforeunload', flushSaveSafely);
      document.removeEventListener('visibilitychange', onVisSave);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const mapped = screen === 'customize' ? 'title' : screen;
    document.body.dataset.state = mapped;
    audioEngine.setPaused(screen === 'paused' || screen === 'gameover');
  }, [screen]);

  useEffect(() => {
    const unlockOnce = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce);
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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
    (next: StudentProgressState, triggerToast = true, forceToast = false) => {
      const prevToast = progressRef.current.lastToast;
      progressRef.current = next;
      setProgress(next);
      setHud(buildHudSnapshot(worldRef.current, next, cameraModeRef.current));
      if (triggerToast && next.lastToast && (forceToast || next.lastToast !== prevToast)) {
        showToast(next.lastToast);
      }
      if (next.outcome !== 'none') {
        const snap = buildEndRunSnapshot(next);
        setEndSnapshot(snap);
        setActiveModal('none');
        setActiveInteraction(null);
        setActiveMiniGame(null);
        setActiveNpc(null);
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
      scene3dRef.current?.resetCamera();
      scene3dRef.current?.syncStudentAppearance(freshProgress.profile);
      progressRef.current = freshProgress;
      setProgress(freshProgress);
      setEndSnapshot(null);
      setActiveModal('none');
      setActiveInteraction(null);
      setActiveMiniGame(null);
      setActiveNpc(null);
      clearInputs();
      setHud(buildHudSnapshot(worldRef.current, freshProgress, cameraModeRef.current));
      setScreen('playing');
      showToast(freshProgress.lastToast);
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
    scene3dRef.current?.resetCamera();
    scene3dRef.current?.syncStudentAppearance(savedRun.profile);
    progressRef.current = savedRun;
    setProgress(savedRun);
    setEndSnapshot(null);
    setActiveModal('none');
    setActiveInteraction(null);
    setActiveMiniGame(null);
    setActiveNpc(null);
    clearInputs();
    setHud(buildHudSnapshot(worldRef.current, savedRun, cameraModeRef.current));
    setScreen('playing');
    showToast(`Resumed ${savedRun.profile.name}'s run on Day ${savedRun.day}.`);
  }, [clearInputs, savedRun, showToast]);

  const handleEnterSchoolCampus = useCallback(() => {
    clearInputs();
    triggerMapFade();
    enterSchoolMap(worldRef.current);
    refreshMinimapNow();
    setActiveModal('none');
    setActiveInteraction(null);
    setActiveNpc(null);
    audioEngine.playClick();
    saveProgressToStorage(progressRef.current);
    setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
    showToast(
      'Welcome inside U-Belt State University! Walk to Room 201 (West), Registrar (NW), Library (NE), or Canteen (East).'
    );
  }, [clearInputs, refreshMinimapNow, showToast, triggerMapFade]);

  const handleEnterEstablishment = useCallback(
    (landmarkId: string) => {
      const def = getInteriorMap(landmarkId);
      if (!def) return;
      clearInputs();
      triggerMapFade();
      enterEstablishmentMap(worldRef.current, landmarkId);
      refreshMinimapNow();
      setActiveModal('none');
      setActiveInteraction(null);
      setActiveNpc(null);
      audioEngine.playClick();
      saveProgressToStorage(progressRef.current);
      setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
      showToast(`Entered ${def.name} — ${def.subtitle}`);
    },
    [clearInputs, refreshMinimapNow, showToast, triggerMapFade]
  );

  const handleQuickExitInterior = useCallback(() => {
    const world = worldRef.current;
    if (world.activeMap === 'school') {
      clearInputs();
      triggerMapFade();
      exitSchoolMap(world);
      refreshMinimapNow();
      audioEngine.playClick();
      setHud(buildHudSnapshot(world, progressRef.current, cameraModeRef.current));
      showToast('Stepped out of U-Belt State University back onto España Blvd.');
    } else if (world.activeMap === 'interior') {
      const def = world.activeInteriorId ? getInteriorMap(world.activeInteriorId) : null;
      clearInputs();
      triggerMapFade();
      exitEstablishmentMap(world);
      refreshMinimapNow();
      audioEngine.playClick();
      setHud(buildHudSnapshot(world, progressRef.current, cameraModeRef.current));
      showToast(`Stepped out of ${def?.shortName ?? 'establishment'} back to Metro Manila.`);
    }
  }, [clearInputs, refreshMinimapNow, showToast, triggerMapFade]);

  const handleInteractNpc = useCallback(
    (npc: NpcEntity) => {
      clearInputs();
      setActiveNpc(npc);
      setActiveModal('npc');
    },
    [clearInputs]
  );

  // Cleanly Separated Active Story Mission Executor (NEVER overlaps with normal room/station functions!)
  const handleTriggerActiveMission = useCallback(
    (lm: Landmark) => {
      const cur = progressRef.current;
      const activeQuest = STORY_QUESTS[cur.storyIndex];
      if (!activeQuest || activeQuest.targetLandmarkId !== lm.id) return;

      if (activeQuest.requiredCash && cur.cash < activeQuest.requiredCash) {
        audioEngine.playAlert();
        showToast(
          `Need ₱${activeQuest.requiredCash} cash for "${activeQuest.title}". Complete a Side Hustle first!`
        );
        return;
      }

      const isFinalDefense = cur.storyIndex === STORY_QUESTS.length - 1;
      if (isFinalDefense && cur.tuitionPaid < cur.tuitionRequired) {
        const left = cur.tuitionRequired - cur.tuitionPaid;
        audioEngine.playAlert();
        showToast(
          `Registrar Hold: Walk to the Registrar to clear ₱${left} Tuition before Final Defense!`
        );
        return;
      }
      if (isFinalDefense) {
        const course = getCourseMeta(cur.profile.course);
        const currentGwa = academicsToGwa(cur.academics);
        if (currentGwa > course.gwaRetentionMax) {
          audioEngine.playAlert();
          showToast(
            `Academic Hold: Attend classes or study at the Library to improve GWA (${currentGwa.toFixed(2)}) to ≤ ${course.gwaRetentionMax.toFixed(2)}!`
          );
          return;
        }
      }

      if (activeQuest.actionType === 'study_quiz') {
        const preferGeneral = activeQuest.id === 'q03_cet_exam';
        const question = getNextQuizQuestion(
          cur.profile.course,
          cur.quizCursor,
          preferGeneral
        );
        audioEngine.playClick();
        setActiveInteraction({
          type: 'quiz',
          landmark: lm,
          question,
          mode: 'quest_exam',
          title: activeQuest.title,
        });
        setActiveModal('quiz');
        return;
      }

      if (activeQuest.miniGameId) {
        audioEngine.playClick();
        setActiveInteraction(null);
        setActiveMiniGame({
          miniGameId: activeQuest.miniGameId,
          landmark: lm,
          mode: 'quest',
          title: activeQuest.title,
          seed: cur.day * 31 + cur.storyIndex * 7 + cur.jobsWorked,
        });
        setActiveModal('minigame');
        return;
      }

      const next = completeCurrentQuestStep(cur, lm.id);
      audioEngine.playCashChime();
      spawnCelebrationBurst(worldRef.current, '#facc15');
      saveProgressToStorage(next);
      setSavedRun(next);
      setActiveModal('none');
      setActiveInteraction(null);
      commitProgress(next, true, true);
    },
    [commitProgress, showToast]
  );

  const handleCompleteSideHustleAtLandmark = useCallback(
    (lm: Landmark) => {
      const cur = progressRef.current;
      if (!cur.activeHustle || cur.activeHustle.dropoffLandmarkId !== lm.id) return;
      const world = worldRef.current;
      const driven = world.player.inVehicleId
        ? world.vehicles.find((v) => v.id === world.player.inVehicleId)?.kind ?? null
        : lastVehicleKindRef.current;
      const next = completeActiveSideHustle(cur, lm.id, driven);
      audioEngine.playCashChime();
      spawnCelebrationBurst(worldRef.current, '#22d3ee');
      saveProgressToStorage(next);
      setSavedRun(next);
      setActiveModal('none');
      setActiveInteraction(null);
      commitProgress(next, true, true);
    },
    [commitProgress]
  );

  const handleCompleteDailyStory = useCallback(
    (lm: Landmark) => {
      const cur = progressRef.current;
      const next = completeDailyUniqueStory(cur, lm.id);
      audioEngine.playCashChime();
      spawnCelebrationBurst(worldRef.current, '#34d399');
      saveProgressToStorage(next);
      setSavedRun(next);
      setActiveModal('none');
      setActiveInteraction(null);
      commitProgress(next, true, true);
    },
    [commitProgress]
  );

  // Separate 3D School Campus Interior Room Interaction Handler (Zero Mission Hijack / Zero Overlap!)
  const handleInteractSchoolZone = useCallback(
    (zone: SchoolZone) => {
      clearInputs();
      const cur = progressRef.current;

      if (zone.actionKind === 'exit_gate') {
        triggerMapFade();
        exitSchoolMap(worldRef.current);
        refreshMinimapNow();
        audioEngine.playClick();
        setHud(buildHudSnapshot(worldRef.current, cur, cameraModeRef.current));
        showToast('Stepped out of U-Belt State University back onto España Blvd.');
        return;
      }

      // Open tailored campus room panel with cleanly separated Priority Cards + Room Functions!
      audioEngine.playClick();
      setActiveInteraction({ type: 'school_zone', zone });
      setActiveModal('landmark');
    },
    [clearInputs, refreshMinimapNow, showToast, triggerMapFade]
  );

  // Separate 3D Establishment Interior Station Interaction Handler (Zero Mission Hijack / Zero Overlap!)
  const handleInteractInteriorZone = useCallback(
    (zone: InteriorZone) => {
      clearInputs();
      const cur = progressRef.current;
      const landmarkId = worldRef.current.activeInteriorId ?? 'sampaloc_dorm';
      const lm = getLandmarkById(landmarkId);
      const interiorDef = getInteriorMap(landmarkId);

      // 1. Exit back out to Metro Manila
      if (zone.actionKind === 'exit_door') {
        triggerMapFade();
        exitEstablishmentMap(worldRef.current);
        refreshMinimapNow();
        audioEngine.playClick();
        setHud(buildHudSnapshot(worldRef.current, cur, cameraModeRef.current));
        showToast(`Stepped out of ${interiorDef?.shortName ?? lm.shortName} back to Metro Manila.`);
        return;
      }

      // 2. Dorm Wardrobe -> live mid-run appearance customization!
      if (zone.actionKind === 'wardrobe') {
        audioEngine.playClick();
        setActiveModal('wardrobe');
        return;
      }

      // 3. Open tailored establishment station modal with cleanly separated Priority Cards + Station Functions!
      audioEngine.playClick();
      setActiveInteraction({ type: 'interior_zone', zone, landmark: lm });
      setActiveModal('landmark');
    },
    [clearInputs, refreshMinimapNow, showToast, triggerMapFade]
  );

  // Direct GTA-style Open-World Landmark Interaction: Every Establishment Has a Dedicated 3D Interior Map!
  const handleInteractLandmark = useCallback(
    (lm: Landmark) => {
      clearInputs();
      const cur = progressRef.current;
      const activeQuest = STORY_QUESTS[cur.storyIndex];
      const dailyStory = getDailyStoryForDay(cur.day);
      const isQuestHere = Boolean(activeQuest && activeQuest.targetLandmarkId === lm.id);
      const isDailyHere =
        !cur.dailyCaps.dailyStoryCompletedToday && dailyStory.targetLandmarkId === lm.id;

      // 1. Convenient instant street drop-off ONLY when no mission or daily story is waiting inside!
      if (
        cur.activeHustle &&
        cur.activeHustle.dropoffLandmarkId === lm.id &&
        !isQuestHere &&
        !isDailyHere
      ) {
        const world = worldRef.current;
        const driven = world.player.inVehicleId
          ? world.vehicles.find((v) => v.id === world.player.inVehicleId)?.kind ?? null
          : lastVehicleKindRef.current;
        const next = completeActiveSideHustle(cur, lm.id, driven);
        audioEngine.playCashChime();
        spawnCelebrationBurst(worldRef.current, '#22d3ee');
        saveProgressToStorage(next);
        setSavedRun(next);
        commitProgress(next, true, true);
        return;
      }

      // 2. Entering U-Belt State University transitions directly into the separate 3D School Campus Map!
      if (lm.id === 'ubelt_campus') {
        triggerMapFade();
        if (activeQuest && activeQuest.id === 'q02_commute_school') {
          const next = completeCurrentQuestStep(cur, lm.id);
          enterSchoolMap(worldRef.current);
          refreshMinimapNow();
          audioEngine.playCashChime();
          spawnCelebrationBurst(worldRef.current, '#facc15');
          saveProgressToStorage(next);
          setSavedRun(next);
          commitProgress(
            {
              ...next,
              lastToast:
                'Entered U-Belt State University! Walk to any Campus Room to take your College Entrance Exam!',
            },
            true,
            true
          );
          return;
        }

        enterSchoolMap(worldRef.current);
        refreshMinimapNow();
        audioEngine.playClick();
        saveProgressToStorage(cur);
        setHud(buildHudSnapshot(worldRef.current, cur, cameraModeRef.current));
        if (isQuestHere && activeQuest) {
          showToast(`Entered U-Belt Campus! Visit any campus room for: ${activeQuest.title}`);
        } else {
          showToast(
            'Entered U-Belt State University — visit Room 201, Registrar, Library, or ₱55 Canteen!'
          );
        }
        return;
      }

      // 3. Entering ANY of the other 13 Metro Manila Establishments transitions into its dedicated 3D Interior Map!
      const interiorDef = getInteriorMap(lm.id);
      if (interiorDef) {
        triggerMapFade();
        enterEstablishmentMap(worldRef.current, lm.id);
        refreshMinimapNow();
        audioEngine.playClick();
        saveProgressToStorage(cur);
        setHud(buildHudSnapshot(worldRef.current, cur, cameraModeRef.current));
        if (isQuestHere && activeQuest) {
          showToast(
            `Entered ${interiorDef.name}! Walk to any station inside to run: ${activeQuest.title}`
          );
        } else if (isDailyHere) {
          showToast(
            `Entered ${interiorDef.name}! Day ${cur.day} Story available: ${dailyStory.title}`
          );
        } else {
          showToast(`Entered ${interiorDef.name} — ${interiorDef.subtitle}`);
        }
        return;
      }

      // Fallback landmark modal (defensive)
      setActiveInteraction({ type: 'landmark', landmark: lm });
      setActiveModal('landmark');
    },
    [clearInputs, commitProgress, refreshMinimapNow, showToast, triggerMapFade]
  );

  // Non-blocking Live Manila Radio / Weather Bulletin (replaces old interrupting choice popups!)
  const handleTriggerWorldBulletin = useCallback(() => {
    if (screenRef.current !== 'playing' || modalRef.current !== 'none') return;
    const cur = progressRef.current;
    if (cur.storyIndex < 2) return; // Don't interrupt initial morning commute with random bills
    const bulletin = WORLD_BULLETINS[(cur.day + cur.eventsResolved) % WORLD_BULLETINS.length];
    if (!bulletin) return;

    let next: StudentProgressState = {
      ...cur,
      eventsResolved: cur.eventsResolved + 1,
      lastToast: bulletin.message,
    };
    if (bulletin.weatherTrigger) {
      next.weather = bulletin.weatherTrigger;
      next.weatherTimerHours = 5;
    }
    if (bulletin.cashDelta && (bulletin.cashDelta > 0 || cur.cash >= 150)) {
      next.cash += bulletin.cashDelta;
    }
    if (bulletin.energyDelta) {
      next.energy = clamp(next.energy + bulletin.energyDelta, 0, 100);
    }
    audioEngine.playAlert();
    commitProgress(next, true, true);
  }, [commitProgress]);

  const handleAcceptMidnightJeep = useCallback(() => {
    const cur = progressRef.current;
    const check = canAcceptMidnightJeepQuest(cur);
    if (!check.ok) {
      showToast(check.reason ?? 'Cannot accept midnight ride right now.');
      return;
    }
    const next = acceptMidnightJeepQuest(cur);
    audioEngine.playEnterVehicle();
    setActiveModal('none');
    setActiveNpc(null);
    clearInputs();
    startMidnightJeepWiggle(worldRef.current);
    commitProgress(next, true, true);
  }, [clearInputs, commitProgress, showToast]);

  const handleCompleteMidnightEgg = useCallback(() => {
    const next = completeMidnightJeepQuest(progressRef.current);
    commitProgress(next, true, true);
  }, [commitProgress]);

  const handleCollectStudCash = useCallback(
    (cashPhp: number) => {
      const cur = progressRef.current;
      if (cur.outcome !== 'none' || cashPhp <= 0) return;
      const next: StudentProgressState = {
        ...cur,
        cash: cur.cash + cashPhp,
        lastToast: `+₱${cashPhp} LEGO Stud collected!`,
      };
      commitProgress(next, true, true);
    },
    [commitProgress]
  );

  const callbacksRef = useRef({
    onInteractLandmark: handleInteractLandmark,
    onInteractNpc: handleInteractNpc,
    onInteractSchoolZone: handleInteractSchoolZone,
    onInteractInteriorZone: handleInteractInteriorZone,
    onTriggerWorldBulletin: handleTriggerWorldBulletin,
    onCompleteMidnightEgg: handleCompleteMidnightEgg,
    onCollectStudCash: handleCollectStudCash,
    commitProgress,
  });
  callbacksRef.current = {
    onInteractLandmark: handleInteractLandmark,
    onInteractNpc: handleInteractNpc,
    onInteractSchoolZone: handleInteractSchoolZone,
    onInteractInteriorZone: handleInteractInteriorZone,
    onTriggerWorldBulletin: handleTriggerWorldBulletin,
    onCompleteMidnightEgg: handleCompleteMidnightEgg,
    onCollectStudCash: handleCollectStudCash,
    commitProgress,
  };

  // Single-mount Three.js 3D WebGL Simulation & Render Loop
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const scene3d = new Manila3DScene(mountEl);
    scene3dRef.current = scene3d;
    scene3d.syncStudentAppearance(progressRef.current.profile);
    scene3d.applySceneSettings(settingsRef.current);

    if (!minimapRef.current) {
      minimapRef.current = new MinimapRenderer(140, 110);
    }

    let needsRender = true;
    const handleResize = () => {
      const nextW = Math.max(
        1,
        Math.round(mountEl.clientWidth || window.visualViewport?.width || window.innerWidth)
      );
      const nextH = Math.max(
        1,
        Math.round(mountEl.clientHeight || window.visualViewport?.height || window.innerHeight)
      );
      scene3d.resize(nextW, nextH);
      needsRender = true;
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);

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

        const simRawDt = Math.min(Math.max(rawDt, 0.008), 0.5);
        stepWorldSimulation(
          worldRef.current,
          progressRef.current,
          input,
          simRawDt,
          isTitleTour,
          (lm) => callbacksRef.current.onInteractLandmark(lm),
          (hours) => {
            const next = advanceGameTime(progressRef.current, hours);
            callbacksRef.current.commitProgress(next, true);
          },
          () => callbacksRef.current.onTriggerWorldBulletin(),
          (npc) => callbacksRef.current.onInteractNpc(npc),
          (zone) => callbacksRef.current.onInteractSchoolZone(zone),
          (iz) => callbacksRef.current.onInteractInteriorZone(iz),
          () => callbacksRef.current.onCompleteMidnightEgg(),
          undefined,
          (cashPhp: number) => callbacksRef.current.onCollectStudCash(cashPhp)
        );
        if (worldRef.current.player.inVehicleId) {
          const activeVeh = worldRef.current.vehicles.find(
            (v) => v.id === worldRef.current.player.inVehicleId
          );
          if (activeVeh) {
            lastVehicleKindRef.current = activeVeh.kind;
          }
        }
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
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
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
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }

      const curScreen = screenRef.current;
      const curModal = modalRef.current;

      if (curScreen === 'title') {
        if (document.querySelector('[role="dialog"]')) return;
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
          setActiveMiniGame(null);
          setActiveNpc(null);
        } else {
          clearInputs();
          setScreen('paused');
        }
        return;
      }

      if (
        curModal === 'npc' &&
        (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')
      ) {
        if (worldRef.current.nearbyNpc?.id === MIDNIGHT_JEEP_NPC_ID) {
          return;
        }
        e.preventDefault();
        setActiveModal('none');
        setActiveNpc(null);
        audioEngine.playClick();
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

    const onBlur = () => clearInputs();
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

  // Landmark, Side Hustle, and Classroom Quiz Handlers (all cheat-proof via simulation.ts!)
  const handleStartSideHustle = (job: PartTimeJob, lm: Landmark) => {
    const next = startSideHustle(progressRef.current, job, lm.id);
    audioEngine.playClick();
    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    setActiveInteraction(null);
    commitProgress(next, true, true);
  };

  const handleQuickLandmarkAction = (actionId: string, lm: Landmark) => {
    const cur = progressRef.current;

    // Attending Campus Class launches a genuine Course Learning Quiz!
    if (actionId === 'campus_lecture') {
      const check = canAttendClass(cur);
      if (!check.ok) {
        showToast(check.reason ?? 'Cannot attend class now.');
        return;
      }
      const course = getCourseMeta(cur.profile.course);
      const question = getNextQuizQuestion(cur.profile.course, cur.quizCursor, false);
      audioEngine.playClick();
      setActiveInteraction({
        type: 'quiz',
        landmark: lm,
        question,
        mode: 'class',
        title: `${course.shortCode} Lecture & Class Check`,
      });
      setActiveModal('quiz');
      return;
    }

    let next = cur;
    if (actionId === 'dorm_sleep') {
      next = sleepAtDorm(cur, lm.id);
    } else if (actionId === 'dorm_study') {
      next = dormSelfStudy(cur, lm.id);
    } else if (actionId === 'dorm_rent') {
      next = payRentAtDorm(cur, lm.id);
    } else if (actionId === 'campus_tuition') {
      const rem = Math.max(0, cur.tuitionRequired - cur.tuitionPaid);
      next = payTuitionAtCampus(cur, lm.id, Math.min(400, rem));
    } else if (actionId === 'campus_library_study') {
      next = studyAtCampusLibrary(cur);
    } else if (actionId === 'campus_canteen_meal') {
      next = eatCampusCanteenMeal(cur);
    } else if (actionId === 'eat_meal') {
      next = eatKarinderyaMeal(cur, lm.id);
    } else if (actionId === 'luneta_unwind') {
      next = unwindAtLuneta(cur, lm.id);
    }

    audioEngine.playCashChime();
    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    setActiveInteraction(null);
    commitProgress(next, true, true);
  };

  const handleRomanceDate = (rc: RomanceCharacter, lm: Landmark) => {
    const next = goOnCampusDate(progressRef.current, rc, lm.id);
    audioEngine.playCashChime();
    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    setActiveInteraction(null);
    commitProgress(next, true, true);
  };

  const handleSubmitQuizResult = (
    mode: 'class' | 'quest_exam',
    lm: Landmark,
    correct: boolean
  ) => {
    const cur = progressRef.current;
    const next =
      mode === 'quest_exam'
        ? completeCurrentQuestStep(cur, lm.id, correct)
        : attendClassWithQuiz(cur, lm.id, correct);

    if (correct) {
      audioEngine.playCashChime();
      spawnCelebrationBurst(worldRef.current, '#facc15');
    } else {
      audioEngine.playClick();
    }

    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    setActiveInteraction(null);
    commitProgress(next, true, true);
  };

  const handleStartMiniGameFromLandmark = (miniGameId: MiniGameId, lm: Landmark) => {
    const cur = progressRef.current;
    const check = canPlayLandmarkMiniGame(cur, miniGameId);
    if (!check.ok) {
      audioEngine.playAlert();
      showToast(check.reason ?? 'Cannot start mini-game right now.');
      return;
    }
    const meta = getMiniGameMeta(miniGameId);
    audioEngine.playClick();
    setActiveInteraction(null);
    setActiveMiniGame({
      miniGameId,
      landmark: lm,
      mode: 'landmark',
      title: meta.title,
      seed: cur.day * 41 + cur.dailyCaps.minigamesPlayed * 13 + Math.floor(cur.hour * 10),
    });
    setActiveModal('minigame');
  };

  const handleLaunchMiniGameFromPortal = (miniGameId: MiniGameId) => {
    const cur = progressRef.current;
    const check = canPlayLandmarkMiniGame(cur, miniGameId);
    if (!check.ok) {
      audioEngine.playAlert();
      showToast(check.reason ?? 'Cannot start mini-game right now.');
      return;
    }
    const meta = getMiniGameMeta(miniGameId);
    const lm = getLandmarkById(meta.landmarkId);
    audioEngine.playClick();
    setActiveInteraction(null);
    setActiveMiniGame({
      miniGameId,
      landmark: lm,
      mode: 'arcade',
      title: meta.title,
      seed: cur.day * 53 + cur.dailyCaps.minigamesPlayed * 17 + Math.floor(cur.hour * 10),
    });
    setActiveModal('minigame');
  };

  const handleCompleteMiniGame = (
    session: ActiveMiniGameSession,
    result: MiniGameResult
  ) => {
    const cur = progressRef.current;
    const next =
      session.mode === 'quest'
        ? completeCurrentQuestStep(cur, session.landmark.id, undefined, result)
        : applyLandmarkMiniGameResult(
            cur,
            session.landmark.id,
            result,
            session.mode === 'arcade'
          );

    audioEngine.playCashChime();
    spawnCelebrationBurst(
      worldRef.current,
      result.rank === 'gold' ? '#facc15' : '#38bdf8'
    );
    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    setActiveMiniGame(null);
    commitProgress(next, true, true);
  };

  const handleBoardTransit = (route: TransitRoute, dest: Landmark) => {
    const world = worldRef.current;
    if (world.activeMap === 'school' || world.activeMap === 'interior') {
      audioEngine.playAlert();
      showToast('Step outside to Metro Manila first to board Jeepney or LRT transit.');
      return;
    }

    const res = applyTransitRide(
      progressRef.current,
      route,
      world.player.x,
      world.player.y
    );

    if (!res.boarded) {
      audioEngine.playAlert();
      showToast(res.state.lastToast);
      return;
    }

    if (world.player.inVehicleId) {
      exitPlayerVehicle(world);
    }

    world.player.x = dest.interactX;
    world.player.y = dest.interactY;
    world.player.zHeight = 0;
    world.player.vz = 0;
    world.nearbyLandmark = dest;
    world.nearbyVehicle = null;
    world.cameraX = world.player.x;
    world.cameraY = world.player.y;

    const next: StudentProgressState = {
      ...res.state,
      lastToast: `Arrived at ${dest.shortName} via ${route.mode.toUpperCase()} (-₱${res.farePhp}, ${res.travelMinutes}m)`,
    };

    audioEngine.playHorn(route.mode === 'jeepney');
    spawnCelebrationBurst(world, '#facc15');
    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    commitProgress(next, true, true);
  };

  const handleSaveManual = () => {
    const ok = saveProgressToStorage(progressRef.current);
    if (ok) {
      setSavedRun(progressRef.current);
      audioEngine.playCashChime();
      showToast('Verified progress saved to this browser!');
    }
  };

  const handleApplyWardrobeLook = (custom: CharacterCustomization) => {
    const normalized = normalizeCustomization(custom);
    const next: StudentProgressState = {
      ...progressRef.current,
      profile: {
        ...progressRef.current.profile,
        name: normalized.name,
        hairStyle: normalized.hairStyle,
        hairColor: normalized.hairColor,
        skinTone: normalized.skinTone,
        outfitColor: normalized.outfitColor,
        pantsColor: normalized.pantsColor,
        backpackColor: normalized.backpackColor,
        accessory: normalized.accessory,
      },
      lastToast: `Updated ${normalized.name}'s appearance & saved progress!`,
    };
    scene3dRef.current?.syncStudentAppearance(next.profile);
    saveProgressToStorage(next);
    setSavedRun(next);
    setActiveModal('none');
    setActiveInteraction(null);
    audioEngine.playCashChime();
    commitProgress(next, true, true);
  };

  const handleChangeSettings = (next: GameSettings) => {
    const prevCam = settings.defaultCameraMode;
    const prevRadio = settings.defaultRadio;
    setSettings(next);
    if (next.defaultCameraMode !== prevCam) {
      setCameraMode(next.defaultCameraMode);
      cameraModeRef.current = next.defaultCameraMode;
    }
    if (next.defaultRadio !== prevRadio) {
      audioEngine.setStation(next.defaultRadio);
    }
  };

  const handleApplyUpdateSafely = async () => {
    await appUpdate.applyUpdateSafely(() => {
      if (screenRef.current === 'playing' || screenRef.current === 'paused') {
        saveProgressToStorage(progressRef.current);
      } else if (savedRun) {
        saveProgressToStorage(savedRun);
      }
      saveSettingsToStorage(settingsRef.current);
    });
  };

  const handleExportSaveCode = () => {
    if (screen === 'playing' || screen === 'paused') {
      return exportSaveCode(progressRef.current);
    }
    if (savedRun) {
      return exportSaveCode(savedRun);
    }
    return null;
  };

  const handleImportSaveCode = (code: string) => {
    const imported = importSaveCode(code);
    if (!imported) {
      return {
        ok: false,
        message: 'Invalid or corrupted backup save code. Please copy the full string.',
      };
    }
    saveProgressToStorage(imported);
    setSavedRun(imported);
    scene3dRef.current?.syncStudentAppearance(imported.profile);
    if (screen === 'playing' || screen === 'paused') {
      progressRef.current = imported;
      setProgress(imported);
      setHud(buildHudSnapshot(worldRef.current, imported, cameraModeRef.current));
    }
    audioEngine.playCashChime();
    return {
      ok: true,
      message: `Restored ${imported.profile.name} (Day ${imported.day} · ₱${Math.round(imported.cash)}) safely!`,
    };
  };

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#12161c]">
      {/* Isolated Full-Viewport 3D HD-Pixel Open World Canvas (Drag/Swipe to look 360°) */}
      <div
        ref={canvasMountRef}
        data-testid="manila-world-canvas"
        className="fixed inset-0 z-0 touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Smooth 3D Interior / Exterior Fade Veil (sits below HUD so gauges never dim) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[5] bg-[#0b0e14] pointer-events-none transition-opacity duration-150 ${
          transitionFading ? 'opacity-65' : 'opacity-0'
        }`}
      />

      {/* Non-intrusive Git / Deploy Update Indicator Banner */}
      <UpdateBanner
        visible={appUpdate.updateAvailable && !appUpdate.dismissed}
        remoteBuildId={appUpdate.remoteBuildId}
        onSaveAndRefresh={handleApplyUpdateSafely}
        onDismiss={appUpdate.dismissBanner}
      />

      {/* Non-intrusive Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Title Screen over Live 3D Manila Flyover */}
      {screen === 'title' && (
        <TitleScreen
          savedRun={savedRun}
          appVersion={appUpdate.currentVersion}
          updateAvailable={appUpdate.updateAvailable}
          onQuickStart={() => startFreshRun(DEFAULT_CUSTOMIZATION)}
          onOpenCustomize={() => {
            audioEngine.unlock();
            audioEngine.playClick();
            setScreen('customize');
          }}
          onContinueSave={handleContinueSave}
          onOpenSettings={() => {
            audioEngine.unlock();
            audioEngine.playClick();
            setSettingsOpenOnTitle(true);
          }}
        />
      )}

      {/* Character Customization Modal (New Run) */}
      {screen === 'customize' && (
        <CharacterCreator
          mode="new"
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
          showMinimap={settings.showMinimap}
          touchPadSize={settings.touchPadSize}
          updateAvailable={appUpdate.updateAvailable}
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
          onOpenSettings={() => {
            clearInputs();
            audioEngine.playClick();
            setActiveModal('settings');
          }}
          onQuickExitInterior={handleQuickExitInterior}
          onToggleCamera={toggleCameraMode}
          onCycleRadio={() => {
            audioEngine.unlock();
            audioEngine.cycleStation();
            setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
          }}
          onToggleMute={() => {
            setSettings((prev) => ({ ...prev, muted: !prev.muted }));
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

      {/* Dynamic Interior Floorplan (School / Any Establishment) OR Metro Manila NCR Map */}
      {screen === 'playing' && activeModal === 'map' && (
        <TransitMapModal
          activeMap={worldRef.current.activeMap}
          activeInteriorId={worldRef.current.activeInteriorId}
          progress={progress}
          playerX={worldRef.current.player.x}
          playerY={worldRef.current.player.y}
          playerFacingX={worldRef.current.player.facingX}
          playerFacingY={worldRef.current.player.facingY}
          schoolNpcs={worldRef.current.schoolNpcs}
          interiorNpcs={worldRef.current.interiorNpcs}
          onBoardTransit={handleBoardTransit}
          onExitInterior={handleQuickExitInterior}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Student Survival Portal Dashboard (Read-only Bills, Daily Rules & 10 Mini-Games) */}
      {screen === 'playing' && activeModal === 'dashboard' && (
        <StudentDashboard
          progress={progress}
          onSaveGame={handleSaveManual}
          onLaunchMiniGame={handleLaunchMiniGameFromPortal}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Mid-Run Dorm Wardrobe / Appearance Customizer (Never Loses Progress!) */}
      {screen === 'playing' && activeModal === 'wardrobe' && (
        <CharacterCreator
          mode="wardrobe"
          initialValue={progress.profile}
          onBack={() => setActiveModal('none')}
          onConfirm={handleApplyWardrobeLook}
        />
      )}

      {/* Landmark Services, School Interior Rooms, Establishment Stations & Classroom Quiz */}
      {screen === 'playing' &&
        (activeModal === 'landmark' || activeModal === 'quiz') &&
        activeInteraction && (
          <LocationAndEventModal
            interaction={activeInteraction}
            progress={progress}
            onTriggerActiveMission={handleTriggerActiveMission}
            onCompleteSideHustle={handleCompleteSideHustleAtLandmark}
            onCompleteDailyStory={handleCompleteDailyStory}
            onStartSideHustle={handleStartSideHustle}
            onStartMiniGame={handleStartMiniGameFromLandmark}
            onQuickLandmarkAction={handleQuickLandmarkAction}
            onEnterSchoolCampus={handleEnterSchoolCampus}
            onEnterEstablishment={handleEnterEstablishment}
            onOpenWardrobe={() => {
              audioEngine.playClick();
              setActiveInteraction(null);
              setActiveModal('wardrobe');
            }}
            onRomanceDate={handleRomanceDate}
            onSubmitQuizResult={handleSubmitQuizResult}
            onClose={() => {
              setActiveModal('none');
              setActiveInteraction(null);
              setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
            }}
          />
        )}

      {/* Interactive Street, Campus & Establishment Human NPC Dialogue */}
      {screen === 'playing' && activeModal === 'npc' && activeNpc && (
        <NpcDialogueModal
          npc={activeNpc}
          progress={progress}
          onAcceptMidnightJeep={handleAcceptMidnightJeep}
          onClose={() => {
            setActiveModal('none');
            setActiveNpc(null);
            audioEngine.playClick();
            setHud(buildHudSnapshot(worldRef.current, progressRef.current, cameraModeRef.current));
          }}
        />
      )}

      {/* Story-Based Interactive Filipino Student Mini-Games */}
      {screen === 'playing' && activeModal === 'minigame' && activeMiniGame && (
        <StoryMiniGameModal
          session={activeMiniGame}
          onComplete={handleCompleteMiniGame}
          onCancel={() => {
            setActiveModal('none');
            setActiveMiniGame(null);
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
          onOpenSettings={() => {
            audioEngine.playClick();
            setScreen('playing');
            setActiveModal('settings');
          }}
          onOpenWardrobe={() => {
            audioEngine.playClick();
            setScreen('playing');
            setActiveModal('wardrobe');
          }}
          onRestart={() => startFreshRun(progress.profile)}
          onReturnTitle={() => {
            clearInputs();
            setActiveModal('none');
            setActiveInteraction(null);
            setActiveMiniGame(null);
            setActiveNpc(null);
            worldRef.current = createInitialWorld();
            worldRef.current.cameraX = PLAYER_SPAWN.x;
            worldRef.current.cameraY = PLAYER_SPAWN.y + 4 * TILE_SIZE;
            setScreen('title');
          }}
        />
      )}

      {/* Professional 4-Tab Game Settings Modal (Accessible from Title, HUD, and Pause) */}
      {((screen === 'playing' && activeModal === 'settings') ||
        (screen === 'title' && settingsOpenOnTitle)) && (
        <SettingsModal
          settings={settings}
          inRun={screen === 'playing'}
          appUpdate={appUpdate}
          onChangeSettings={handleChangeSettings}
          onSaveNow={handleSaveManual}
          onOpenWardrobe={() => {
            audioEngine.playClick();
            setActiveModal('wardrobe');
          }}
          onExportSaveCode={handleExportSaveCode}
          onImportSaveCode={handleImportSaveCode}
          onApplyUpdateSafely={handleApplyUpdateSafely}
          onClose={() => {
            if (screen === 'title') {
              setSettingsOpenOnTitle(false);
            } else {
              setActiveModal('none');
            }
          }}
        />
      )}
    </main>
  );
}
