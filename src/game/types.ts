export type GameScreenState =
  | 'title'
  | 'customize'
  | 'playing'
  | 'paused'
  | 'gameover';

export type ActiveMapId = 'manila' | 'school' | 'interior';

export type ActiveModal =
  | 'none'
  | 'map'
  | 'dashboard'
  | 'landmark'
  | 'quiz'
  | 'minigame'
  | 'npc'
  | 'settings'
  | 'wardrobe';

export interface SchoolSchedulePeriod {
  label: string;
  shortLabel: string;
  room: string;
  kind: 'prep' | 'class' | 'lunch' | 'study' | 'hustle' | 'curfew' | 'weekend' | 'holiday';
  isClassActive: boolean;
}

export interface PhCalendarInfo {
  day: number;
  year: number;
  monthShort: string;
  dayOfMonth: number;
  weekdayIndex: number;
  weekdayShort: string;
  weekdayFull: string;
  dateShort: string;
  fullDateLabel: string;
  termLabel: string;
  holidayName: string | null;
  isWeekend: boolean;
  isSunday: boolean;
  isSchoolDay: boolean;
  period: SchoolSchedulePeriod;
}

export interface NpcEntity {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facingX: number;
  facingY: number;
  walkDist: number;
  speed: number;
  patrolAxis: 'h' | 'v' | 'none';
  patrolDir: 1 | -1;
  patrolRange: number;
  pauseTimer: number;
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  hasBackpack: boolean;
  greeting: string;
  tip: string;
  romanceId?: 'maya' | 'kenji' | 'trixie';
}

export interface SchoolZone {
  id: string;
  name: string;
  shortName: string;
  roomLabel: string;
  interactX: number;
  interactY: number;
  color: string;
  actionKind: 'exit_gate' | 'classroom' | 'registrar' | 'library' | 'canteen';
  description: string;
}

export type MiniGameId =
  | 'pack_bag'
  | 'registrar_rush'
  | 'tusok_grill'
  | 'jeepney_sukli'
  | 'grab_motor_dash'
  | 'barista_brew'
  | 'bpo_typing'
  | 'campus_hoops'
  | 'pisonet_debug'
  | 'baywalk_photo';

export type MiniGameRank = 'gold' | 'silver' | 'bronze';

export interface MiniGameResult {
  miniGameId: MiniGameId;
  score: number; // 0..100
  rank: MiniGameRank;
  summary: string;
}

export type EconomicBackgroundId =
  | 'working_scholar'
  | 'commuter_middle'
  | 'provincial_boarder';

export type CourseId =
  | 'bs_cs'
  | 'bs_nursing'
  | 'bs_accountancy'
  | 'ba_comm';

export type WeatherType = 'clear' | 'overcast' | 'habagat_rain' | 'typhoon';

export type RadioStationId =
  | 'barangay_bit'
  | 'edsa_lofi'
  | 'taft_rock'
  | 'radyo_balita'
  | 'off';

export type VehicleKind =
  | 'jeepney'
  | 'tricycle'
  | 'taxi'
  | 'uv_express'
  | 'motorbike';

export type DistrictId =
  | 'sampaloc'
  | 'ubelt'
  | 'quiapo'
  | 'divisoria'
  | 'intramuros'
  | 'luneta'
  | 'taft'
  | 'makati'
  | 'bgc'
  | 'ortigas'
  | 'cubao'
  | 'katipunan';

export type RoadCorridorId = 'edsa' | 'espana' | 'taft' | 'roxas' | 'recto' | 'buendia';

export type HairStyleId = 'classic' | 'spiky' | 'long' | 'bob' | 'fade';
export type AccessoryId = 'none' | 'glasses' | 'cap' | 'headband';

export interface CharacterCustomization {
  name: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  hairStyle?: HairStyleId;
  pantsColor?: string;
  backpackColor?: string;
  accessory?: AccessoryId;
  background: EconomicBackgroundId;
  course: CourseId;
}

export interface BackgroundMeta {
  id: EconomicBackgroundId;
  title: string;
  subtitle: string;
  startingCash: number;
  weeklyAllowance: number;
  weeklyRent: number;
  tuitionPerSem: number;
  scholarshipGwaCap: number | null;
  perk: string;
  challenge: string;
}

export interface CourseMeta {
  id: CourseId;
  title: string;
  shortCode: string;
  campusFocus: string;
  studyDrain: number;
  jobBonusTag: string;
  gwaRetentionMax: number;
  thesisTitle: string;
  perk: string;
}

export interface Landmark {
  id: string;
  name: string;
  shortName: string;
  district: DistrictId;
  tileX: number;
  tileY: number;
  width: number;
  height: number;
  interactX: number; // world px
  interactY: number; // world px
  category: 'campus' | 'home' | 'job' | 'transit' | 'romance' | 'market' | 'landmark';
  color: string;
  roofColor: string;
  description: string;
  services: string[];
}

export interface TransitRoute {
  id: string;
  name: string;
  mode: 'jeepney' | 'lrt1' | 'tricycle';
  color: string;
  fareStudent: number;
  baseMinutes: number;
  corridor: RoadCorridorId;
  stops: string[]; // landmark ids
}

export interface DeadlineItem {
  id: string;
  title: string;
  category: 'tuition' | 'rent' | 'exam' | 'thesis';
  dueDay: number;
  amountDue?: number;
  completed: boolean;
}

export interface RomanceCharacter {
  id: 'maya' | 'kenji' | 'trixie';
  name: string;
  role: string;
  favoriteSpotId: string;
  color: string;
  accentColor: string;
  bio: string;
  perkLabel: string;
}

export interface PartTimeJob {
  id: string;
  title: string;
  landmarkId: string; // pickup / contract start landmark
  dropoffLandmarkId: string; // physical destination across Metro Manila!
  cargoLabel: string;
  payPhp: number;
  energyCost: number;
  hoursCost: number;
  preferredCourse?: CourseId;
  bonusPhp: number;
  recommendedVehicle?: VehicleKind;
  vehicleBonusPhp?: number;
  academicDelta: number;
  socialDelta: number;
  description: string;
}

export interface ActiveSideHustle {
  jobId: string;
  title: string;
  cargoLabel: string;
  pickupLandmarkId: string;
  dropoffLandmarkId: string;
  payPhp: number;
  bonusApplied: boolean;
  recommendedVehicle?: VehicleKind;
  vehicleBonusPhp?: number;
  remainingEnergyCost: number;
  hoursCost: number;
  academicDelta: number;
  socialDelta: number;
}

export type QuestActionType =
  | 'wakeup'
  | 'arrive'
  | 'study_quiz'
  | 'pickup'
  | 'deliver'
  | 'sleep'
  | 'hangout';

export interface QuestStep {
  id: string;
  chapter: number; // 1 = SHS Grade 12, 2 = Year 1, 3 = Year 2, 4 = Year 3, 5 = Year 4 Graduation
  chapterLabel: string;
  title: string;
  objectiveText: string;
  promptVerb: string;
  targetLandmarkId: string;
  actionType: QuestActionType;
  miniGameId?: MiniGameId;
  recommendedVehicle?: VehicleKind;
  requiredCash?: number;
  rewardCash?: number;
  rewardAcademics?: number;
  rewardSocial?: number;
  rewardEnergy?: number;
  hoursCost: number;
  triggerWeather?: WeatherType;
  completeDeadlineId?: string;
  romanceId?: 'maya' | 'kenji' | 'trixie';
  romanceDelta?: number;
  completeToast: string;
}

export interface CourseQuizQuestion {
  id: string;
  courseId: CourseId | 'general';
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface WorldBulletin {
  id: string;
  title: string;
  message: string;
  weatherTrigger?: WeatherType;
  cashDelta?: number;
  energyDelta?: number;
}

export interface DailyStoryEntry {
  day: number;
  title: string;
  headline: string;
  targetLandmarkId: string;
  actionLabel: string;
  rewardCash?: number;
  rewardEnergy?: number;
  rewardAcademics?: number;
  rewardSocial?: number;
  completeToast: string;
}

export interface DailyCapsState {
  day: number;
  classesAttended: number;
  hustlesCompleted: number;
  mealsEaten: number;
  datesHad: number;
  minigamesPlayed: number;
  dormStudiedToday: boolean;
  libraryStudiedToday: boolean;
  unwoundToday: boolean;
  sleptToday: boolean;
  midnightJeepUsedToday: boolean;
  dailyStoryCompletedToday: boolean;
}

export interface StudentProgressState {
  profile: CharacterCustomization;
  day: number;
  hour: number; // 0..23.99
  cash: number;
  energy: number; // 0..100
  academics: number; // 0..100 (maps to PH GWA 5.00 down to 1.00)
  social: number; // 0..100
  tuitionPaid: number;
  tuitionRequired: number;
  rentPaidThroughDay: number;
  storyIndex: number; // index into STORY_QUESTS
  completedMissions: string[];
  jobsWorked: number;
  classesCompletedTotal: number;
  eventsResolved: number;
  weeklyProductiveActions: number;
  quizCursor: number;
  dailyCaps: DailyCapsState;
  activeHustle: ActiveSideHustle | null;
  romance: Record<'maya' | 'kenji' | 'trixie', number>; // 0..100
  weather: WeatherType;
  weatherTimerHours: number;
  activeEventIdsSeen: string[];
  deadlines: DeadlineItem[];
  lastToast: string;
  outcome: 'none' | 'graduated' | 'dismissed' | 'evicted' | 'burnout';
  outcomeReason: string;
  honorsLabel: string;
}

export interface TrafficCongestionMap {
  edsa: number; // 0..1
  espana: number;
  taft: number;
  roxas: number;
  recto: number;
  buendia: number;
}

export type CameraMode = 'chase' | 'pov' | 'isometric';

export interface PlayerEntity {
  x: number;
  y: number;
  zHeight: number; // vertical jump elevation in world px
  vx: number;
  vy: number;
  vz: number;
  facingX: number;
  facingY: number;
  walkDist: number;
  squashY: number; // squash & stretch scale
  coyoteTimer: number;
  jumpBufferTimer: number;
  inVehicleId: string | null;
  hitFlash: number;
}

export interface VehicleEntity {
  id: string;
  kind: VehicleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  maxSpeed: number;
  pitch: number; // suspension nose dip/lift (radians)
  roll: number; // suspension cornering lean (radians)
  bounceY: number; // road/collision suspension hop
  wheelSpin: number;
  drifting: boolean;
  primaryColor: string;
  accentColor: string;
  signboard: string;
  isPlayerDriven: boolean;
  parkedByPlayer: boolean;
  aiAxis: 'h' | 'v';
  aiDir: 1 | -1;
  corridor: RoadCorridorId;
  honkCooldown: number;
}

export interface LrtTrainEntity {
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
}

export interface MidnightEasterEggState {
  active: boolean;
  phase: 'idle' | 'wiggling' | 'vanished';
  wiggleTimer: number;
  wiggleElapsed: number;
  jeepX: number;
  jeepY: number;
  jeepAngle: number;
  roll: number;
  bounceY: number;
  npc: NpcEntity;
  announcedDay: number;
}

export interface HudSnapshot {
  activeMap: ActiveMapId;
  activeInteriorName: string | null;
  cash: number;
  energy: number;
  academics: number;
  gwa: number;
  social: number;
  day: number;
  hour: number;
  calendarDateShort: string;
  calendarWeekdayShort: string;
  calendarTermLabel: string;
  schedulePeriodShort: string;
  schedulePeriodLabel: string;
  scheduleIsClassActive: boolean;
  holidayName: string | null;
  weather: WeatherType;
  districtName: string;
  streetName: string;
  inVehicle: boolean;
  drifting: boolean;
  vehicleLabel: string;
  speedKph: number;
  cameraMode: CameraMode;
  radioStation: RadioStationId;
  muted: boolean;
  missionTitle: string;
  missionObjective: string;
  missionChapter: string;
  missionTargetName: string;
  missionDistanceM: number;
  questStepNumber: number;
  totalQuestSteps: number;
  activeHustleTitle: string | null;
  activeHustleTargetName: string | null;
  activeHustleDistanceM: number;
  interactPrompt: string | null;
  congestionLevel: 'Light' | 'Moderate' | 'Heavy' | 'Gridlock';
  floodWarning: boolean;
  graduationEligible: boolean;
  tuitionPaid: number;
  tuitionRequired: number;
  urgentDeadline: string | null;
  midnightEggActive: boolean;
  midnightEggWiggleRemaining: number;
  dailyStoryTitle: string;
  dailyStoryTargetName: string;
  dailyStoryCompleted: boolean;
}

export interface EndRunSnapshot {
  outcome: 'graduated' | 'dismissed' | 'evicted' | 'burnout';
  reason: string;
  honorsLabel: string;
  studentName: string;
  courseTitle: string;
  gwa: number;
  cash: number;
  daysSurvived: number;
  missionsCompleted: number;
  totalMissions: number;
  jobsWorked: number;
  topRomance: string;
}
