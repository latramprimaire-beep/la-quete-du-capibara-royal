export type HeroGender = 'chevalier' | 'chevaliere';

export type OperationType = 'addition' | 'subtraction' | 'multiplication';

export type DifficultyPreset = 'apprenti' | 'ecuyer' | 'maitre' | 'personnalise';

export type AnswerMode = 'runes' | 'clavier';

export interface PedagogyConfig {
  preset: DifficultyPreset;
  enabledOps: Record<OperationType, boolean>;
  selectedTables: number[]; // 1..12
  answerMode: AnswerMode;
  soundEnabled: boolean;
  zenMode: boolean; // No timer pressure, gentle retry
}

export interface TableMastery {
  key: string; // e.g. "multiplication:7"
  op: OperationType;
  table: number;
  attempts: number;
  firstTryCorrect: number;
  errors: number;
  streak: number;
  stars: 0 | 1 | 2 | 3;
}

export interface VisualHint {
  type: 'grid' | 'bridge' | 'complement';
  rows?: number;
  cols?: number;
  label: string;
  steps: string[];
}

export interface MathQuestion {
  id: string;
  op: OperationType;
  table: number;
  a: number;
  b: number;
  prompt: string;
  answer: number;
  choices: number[];
  hint: string;
  visualHint: VisualHint;
}

export type FloorTheme = 'douves' | 'engrenages' | 'agrumes';

export type EnemyKind = 'slime' | 'golem' | 'spectre' | 'boss';

export type TrapKind = 'dalle' | 'flammes' | 'herse' | 'coffre';

export type TileType =
  | 'wall'
  | 'floor'
  | 'start'
  | 'stairs'
  | 'gate'
  | 'sanctuary';

export interface DungeonEnemy {
  id: string;
  kind: EnemyKind;
  name: string;
  gridX: number;
  gridZ: number;
  patrolAxis: 'x' | 'z' | 'none';
  patrolRange: number;
  maxShields: number;
  shieldsLeft: number;
  preferredOp?: OperationType;
  defeated: boolean;
  rewardGold: number;
  dropsKey?: boolean;
}

export interface DungeonTrap {
  id: string;
  kind: TrapKind;
  name: string;
  gridX: number;
  gridZ: number;
  stepsTotal: number;
  stepsDone: number;
  resolved: boolean;
  preferredOp?: OperationType;
  rewardType: 'heal' | 'shield' | 'gold' | 'clue';
  rewardAmount: number;
}

export interface DungeonKey {
  id: string;
  name: string;
  gridX: number;
  gridZ: number;
  collected: boolean;
  colorHex: number;
  heldByBossId?: string;
}

export interface DungeonMerchant {
  id: string;
  name: string;
  gridX: number;
  gridZ: number;
  potionsLeft: number;
  maxPotions: number;
  potionPrice: number;
  healAmount: number;
}

export interface DungeonFloor {
  index: number; // 0, 1, 2
  theme: FloorTheme;
  title: string;
  subtitle: string;
  bannerColor: number;
  torchColor: number;
  ambientHex: number;
  fogHex: number;
  width: number;
  height: number;
  grid: TileType[][];
  startX: number;
  startZ: number;
  exitX: number;
  exitZ: number;
  gateX: number;
  gateZ: number;
  gateOpen: boolean;
  key: DungeonKey | null;
  enemies: DungeonEnemy[];
  traps: DungeonTrap[];
  merchants: DungeonMerchant[];
  torches: Array<{ gridX: number; gridZ: number }>;
  banners: Array<{ gridX: number; gridZ: number; dirX: number; dirZ: number }>;
}

export interface EncounterState {
  mode: 'combat' | 'trap';
  targetId: string;
  title: string;
  subtitle: string;
  kind: EnemyKind | TrapKind;
  stepsTotal: number;
  stepsDone: number;
  question: MathQuestion;
  hadErrorOnCurrent: boolean;
  lastFeedback: string | null;
  lastWrongAnswer: number | null;
  rewardHint: string;
}

export interface PlayerHudState {
  hp: number;
  maxHp: number;
  shield: number;
  gold: number;
  hasKey: boolean;
  keyName: string | null;
  floorIndex: number;
  floorTitle: string;
  floorSubtitle: string;
  cluesFound: string[];
  nearPrompt: string | null;
}

export interface SessionStats {
  totalQuestions: number;
  firstTryCorrect: number;
  totalErrors: number;
  enemiesDefeated: number;
  trapsDefused: number;
  goldCollected: number;
  bestStreak: number;
  currentStreak: number;
  practicedKeys: string[];
  durationSec: number;
}

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';
