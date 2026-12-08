export type GameScreenState =
  | 'title'
  | 'customize'
  | 'playing'
  | 'paused'
  | 'gameover';

export type ActiveModal =
  | 'none'
  | 'map'
  | 'dashboard'
  | 'dialogue'
  | 'event';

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

export interface CharacterCustomization {
  name: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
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
  landmarkId: string;
  payPhp: number;
  energyCost: number;
  hoursCost: number;
  preferredCourse?: CourseId;
  bonusPhp: number;
  academicDelta: number;
  socialDelta: number;
  description: string;
}

export interface ChoiceEffect {
  cash?: number;
  energy?: number;
  academics?: number; // 0-100 academic mastery (converted to PH GWA 1.00-5.00)
  social?: number; // 0-100 social standing
  hours?: number;
  romanceId?: 'maya' | 'kenji' | 'trixie';
  romanceDelta?: number;
  advanceStory?: boolean;
  payTuition?: number;
  payRent?: boolean;
  completeDeadlineId?: string;
  triggerWeather?: WeatherType;
}

export interface DialogueChoice {
  id: string;
  label: string;
  hint: string;
  minCash?: number;
  minEnergy?: number;
  effect: ChoiceEffect;
  outcomeText: string;
}

export interface StoryMission {
  id: string;
  chapter: number; // 1 = SHS Grade 12, 2 = Year 1, 3 = Year 2, 4 = Year 3, 5 = Year 4 Graduation
  chapterLabel: string;
  title: string;
  landmarkId: string;
  speaker: string;
  speakerRole: string;
  speakerColor: string;
  brief: string;
  dialogue: string;
  choices: DialogueChoice[];
}

export interface DynamicPhEvent {
  id: string;
  title: string;
  tag: string;
  speaker: string;
  speakerColor: string;
  weatherTrigger?: WeatherType;
  description: string;
  choices: DialogueChoice[];
}

export interface StudentProgressState {
  profile: CharacterCustomization;
  day: number; // 1..40 academic journey
  hour: number; // 0..23.99
  cash: number;
  energy: number; // 0..100
  academics: number; // 0..100 (maps to PH GWA 5.00 down to 1.00)
  social: number; // 0..100
  tuitionPaid: number;
  tuitionRequired: number;
  rentPaidThroughDay: number;
  storyIndex: number; // index into STORY_MISSIONS
  completedMissions: string[];
  jobsWorked: number;
  eventsResolved: number;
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

export interface HudSnapshot {
  cash: number;
  energy: number;
  academics: number;
  gwa: number;
  social: number;
  day: number;
  hour: number;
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
  missionChapter: string;
  missionTargetName: string;
  missionDistanceM: number;
  interactPrompt: string | null;
  congestionLevel: 'Light' | 'Moderate' | 'Heavy' | 'Gridlock';
  floodWarning: boolean;
  graduationEligible: boolean;
  tuitionPaid: number;
  tuitionRequired: number;
  urgentDeadline: string | null;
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
