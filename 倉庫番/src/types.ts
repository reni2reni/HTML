export const GRID_W = 25;
export const GRID_H = 20;

export enum PartType {
  Floor = 0,
  Wall = 1,
  Box = 2,
  Target = 3,
  Player = 4,
  BoxOnTarget = 5,
  PlayerOnTarget = 6,
}

export const PART_NAMES: Record<PartType, string> = {
  [PartType.Floor]: '床',
  [PartType.Wall]: '壁',
  [PartType.Box]: '荷物',
  [PartType.Target]: '荷物置き場',
  [PartType.Player]: 'プレイヤーロボ',
  [PartType.BoxOnTarget]: '置き場の上の荷物',
  [PartType.PlayerOnTarget]: '置き場の上のロボ',
};

export const EDIT_PART_ORDER: PartType[] = [
  PartType.Floor,
  PartType.Wall,
  PartType.Box,
  PartType.Target,
  PartType.Player,
  PartType.BoxOnTarget,
];

export interface GridPos {
  x: number;
  y: number;
}

export interface StageData {
  id: string;
  name: string;
  isBuiltIn: boolean;
  /** Flattened 25x20 array (length 500) of PartType values. */
  grid: number[];
}

export interface SaveData {
  schemaVersion: number;
  unlockedBuiltInCount: number;
  clearedStageIds: string[];
  deletedBuiltInIds: string[];
  editedBuiltInStages: Record<string, { name: string; grid: number[] }>;
  customStages: StageData[];
  muted: boolean;
}

export type CameraMode = 'topdown' | 'thirdperson';
export type AppMode = 'title' | 'playing' | 'edit' | 'clear';

export interface UndoSnapshot {
  player: GridPos;
  playerDir: number;
  boxes: GridPos[];
  moves: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    mode: AppMode;
    cameraMode: CameraMode;
    stageId: string;
    stageName: string;
    score: number;
    moves: number;
    boxesOnTarget: number;
    totalBoxes: number;
    lives: number;
    player: { x: number; y: number };
    customStageCount: number;
    unlockedBuiltInCount?: number;
    clearedStageIds?: string[];
    editCursor?: { x: number; y: number } | null;
    editingStageId?: string | null;
    editingStageName?: string;
    selectedPart?: PartType;
    cameraZoom?: number;
    cameraYaw?: number;
    cameraPitch?: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  move(dx: number, dy: number): boolean;
  undo(): boolean;
  restart(): void;
  toggleCamera(): CameraMode;
  openEditMode(): void;
  openStageSelect(): void;
  openEditStageSelect(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        clear(): Promise<void>;
        keys(): Promise<string[]>;
        onAutoSave(
          callback: (reason: string) => Record<string, unknown> | unknown | void | Promise<Record<string, unknown> | unknown | void>,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: {
        setControls(controls: Record<string, unknown> | null): void;
      };
    };
  }
}
