import { GRID_H, GRID_W, PartType, SaveData, StageData } from './types';

const SAVE_KEY = 'robot_warehouse_save_v1';
const LEGACY_GRID_W = 32;
const LEGACY_GRID_H = 28;
const memoryFallback = new Map<string, string>();

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedBuiltInCount: 1,
  clearedStageIds: [],
  deletedBuiltInIds: [],
  editedBuiltInStages: {},
  customStages: [],
  muted: false,
};

function sanitizeCellValue(v: unknown): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : PartType.Floor;
}

function migrateLegacyGrid(rawGrid: unknown[]): number[] {
  const src = rawGrid.map(sanitizeCellValue);
  const dst = new Array<number>(GRID_W * GRID_H).fill(PartType.Floor);

  // Check interior content bounds of the legacy 32x28 grid
  let minX = LEGACY_GRID_W - 1;
  let maxX = 0;
  let minY = LEGACY_GRID_H - 1;
  let maxY = 0;
  let foundInterior = false;

  for (let y = 1; y < LEGACY_GRID_H - 1; y++) {
    for (let x = 1; x < LEGACY_GRID_W - 1; x++) {
      if (src[y * LEGACY_GRID_W + x] !== PartType.Floor) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundInterior = true;
      }
    }
  }

  const addPerimeter = () => {
    for (let x = 0; x < GRID_W; x++) {
      dst[x] = PartType.Wall;
      dst[(GRID_H - 1) * GRID_W + x] = PartType.Wall;
    }
    for (let y = 0; y < GRID_H; y++) {
      dst[y * GRID_W] = PartType.Wall;
      dst[y * GRID_W + (GRID_W - 1)] = PartType.Wall;
    }
  };

  if (!foundInterior) {
    addPerimeter();
    return dst;
  }

  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;

  if (contentW <= GRID_W - 2 && contentH <= GRID_H - 2) {
    addPerimeter();
    const offX = Math.floor((GRID_W - contentW) / 2);
    const offY = Math.floor((GRID_H - contentH) / 2);
    for (let r = 0; r < contentH; r++) {
      for (let c = 0; c < contentW; c++) {
        dst[(offY + r) * GRID_W + (offX + c)] = src[(minY + r) * LEGACY_GRID_W + (minX + c)];
      }
    }
    return dst;
  }

  // Larger legacy stage: center-crop safely to 25x20 around the content center
  const srcStartX = Math.max(0, Math.min(LEGACY_GRID_W - GRID_W, Math.floor((minX + maxX + 1 - GRID_W) / 2)));
  const srcStartY = Math.max(0, Math.min(LEGACY_GRID_H - GRID_H, Math.floor((minY + maxY + 1 - GRID_H) / 2)));
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      dst[y * GRID_W + x] = src[(srcStartY + y) * LEGACY_GRID_W + (srcStartX + x)];
    }
  }
  return dst;
}

function sanitizeOrMigrateGrid(rawGrid: unknown): number[] | null {
  if (!Array.isArray(rawGrid)) return null;
  if (rawGrid.length === GRID_W * GRID_H) {
    return rawGrid.map(sanitizeCellValue);
  }
  if (rawGrid.length === LEGACY_GRID_W * LEGACY_GRID_H) {
    return migrateLegacyGrid(rawGrid);
  }
  return null;
}

function sanitizeStage(raw: unknown, idx: number): StageData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const grid = sanitizeOrMigrateGrid(obj.grid);
  if (!grid) return null;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `custom_${Date.now()}_${idx}`,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 24) : `マイステージ ${idx + 1}`,
    isBuiltIn: false,
    grid,
  };
}

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw as Record<string, unknown>;
  const unlocked = Number.isFinite(obj.unlockedBuiltInCount)
    ? Math.max(1, Math.floor(Number(obj.unlockedBuiltInCount)))
    : DEFAULT_SAVE.unlockedBuiltInCount;
  const clearedStageIds = Array.isArray(obj.clearedStageIds)
    ? obj.clearedStageIds.filter((s): s is string => typeof s === 'string')
    : [];
  const deletedBuiltInIds = Array.isArray(obj.deletedBuiltInIds)
    ? obj.deletedBuiltInIds.filter((s): s is string => typeof s === 'string')
    : [];
  const editedBuiltInStages: Record<string, { name: string; grid: number[] }> = {};
  if (obj.editedBuiltInStages && typeof obj.editedBuiltInStages === 'object') {
    for (const [id, val] of Object.entries(obj.editedBuiltInStages as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const entry = val as Record<string, unknown>;
      const grid = sanitizeOrMigrateGrid(entry.grid);
      if (!grid) continue;
      const name =
        typeof entry.name === 'string' && entry.name.trim()
          ? entry.name.trim().slice(0, 24)
          : id;
      editedBuiltInStages[id] = { name, grid };
    }
  }
  const customStages: StageData[] = Array.isArray(obj.customStages)
    ? obj.customStages
        .map((s, i) => sanitizeStage(s, i))
        .filter((s): s is StageData => s !== null)
    : [];

  return {
    schemaVersion: 1,
    unlockedBuiltInCount: unlocked,
    clearedStageIds,
    deletedBuiltInIds,
    editedBuiltInStages,
    customStages,
    muted: Boolean(obj.muted),
  };
}

export async function loadSaveData(): Promise<SaveData> {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage) {
    try {
      const raw = await Promise.race([
        pfStorage.get<unknown>(SAVE_KEY, null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 900)),
      ]);
      if (raw) return hydrateSave(raw);
    } catch {
      // Fall through to default
    }
  }

  // Standalone fallback (safe in sandboxed iframes)
  try {
    const str = window.localStorage?.getItem(SAVE_KEY);
    if (str) return hydrateSave(JSON.parse(str));
  } catch {
    const mem = memoryFallback.get(SAVE_KEY);
    if (mem) {
      try {
        return hydrateSave(JSON.parse(mem));
      } catch {
        // ignore
      }
    }
  }
  return structuredClone(DEFAULT_SAVE);
}

export async function persistSaveData(data: SaveData): Promise<void> {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage) {
    try {
      await pfStorage.set(SAVE_KEY, data);
      return;
    } catch {
      // fallback below
    }
  }

  const serialized = JSON.stringify(data);
  memoryFallback.set(SAVE_KEY, serialized);
  try {
    window.localStorage?.setItem(SAVE_KEY, serialized);
  } catch {
    // Sandboxed iframe without localStorage; memoryFallback holds it
  }
}

export function registerAutoSave(getSaveData: () => SaveData): () => void {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage?.onAutoSave) {
    return pfStorage.onAutoSave(
      () => ({ [SAVE_KEY]: getSaveData() }),
      { intervalMs: 12000 }
    );
  }
  return () => {};
}

export function setTouchGamepadGameplay(active: boolean): void {
  if (!active) {
    window.pillowfort?.gamepad?.setControls(null);
    return;
  }
  window.pillowfort?.gamepad?.setControls({
    dpad: 'arrows',
    a: { label: 'メニュー', key: 'M' },
    b: { label: '戻る', key: 'Z' },
    x: { label: 'カメラ', key: 'L' },
    y: { label: 'やり直し', key: 'R' },
  });
}
