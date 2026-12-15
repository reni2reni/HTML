import { GRID_H, GRID_W, PartType, StageData } from './types';

/**
 * Helper to place a compact ASCII Sokoban room centered inside the 25x20 grid.
 * Legend:
 *  '#' = Wall
 *  '.' = Floor
 *  '$' = Box
 *  'o' = Target
 *  '@' = Player
 *  ' ' = Exterior wall padding (rendered as Floor outside or Wall border)
 */
function buildCenteredStage(id: string, name: string, ascii: string[]): StageData {
  const grid = new Array<number>(GRID_W * GRID_H).fill(PartType.Floor);

  // Outer perimeter walls on the 25x20 board so the whole warehouse room is enclosed
  for (let x = 0; x < GRID_W; x++) {
    grid[0 * GRID_W + x] = PartType.Wall;
    grid[(GRID_H - 1) * GRID_W + x] = PartType.Wall;
  }
  for (let y = 0; y < GRID_H; y++) {
    grid[y * GRID_W + 0] = PartType.Wall;
    grid[y * GRID_W + (GRID_W - 1)] = PartType.Wall;
  }

  const h = ascii.length;
  const w = Math.max(...ascii.map((r) => r.length));
  const offX = Math.floor((GRID_W - w) / 2);
  const offY = Math.floor((GRID_H - h) / 2);

  for (let r = 0; r < h; r++) {
    const line = ascii[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      const gx = offX + c;
      const gy = offY + r;
      if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) continue;
      const idx = gy * GRID_W + gx;
      switch (ch) {
        case '#':
          grid[idx] = PartType.Wall;
          break;
        case '$':
          grid[idx] = PartType.Box;
          break;
        case 'o':
          grid[idx] = PartType.Target;
          break;
        case '@':
          grid[idx] = PartType.Player;
          break;
        default:
          grid[idx] = PartType.Floor;
          break;
      }
    }
  }

  return { id, name, isBuiltIn: true, grid };
}

export const BUILT_IN_STAGES: StageData[] = [
  // Stage 1: Gentle intro — 2 boxes straight push + simple turn
  buildCenteredStage('builtin_1', 'ステージ 1：はじめての倉庫', [
    '#########',
    '#.......#',
    '#.@.$..o#',
    '#.......#',
    '#...$..o#',
    '#.......#',
    '#########',
  ]),

  // Stage 2: Corner turns & room maneuvering (3 boxes)
  buildCenteredStage('builtin_2', 'ステージ 2：かどっこ運び', [
    '##########',
    '#..o..o..#',
    '#..####..#',
    '#.$....$.#',
    '#...@....#',
    '#...$....#',
    '#...o....#',
    '##########',
  ]),

  // Stage 3: Two chambers with a doorway (3 boxes)
  buildCenteredStage('builtin_3', 'ステージ 3：ふたつの小部屋', [
    '###########',
    '#....#....#',
    '#.@$.#..o.#',
    '#..$.#..o.#',
    '#....#....#',
    '#..$....o.#',
    '#....#....#',
    '###########',
  ]),

  // Stage 4: Central pillar push-around (4 boxes)
  buildCenteredStage('builtin_4', 'ステージ 4：ぐるっと回って', [
    '###########',
    '#....o....#',
    '#..#.#.#..#',
    '#.o.$@$.o.#',
    '#...$#$...#',
    '#....o....#',
    '#.........#',
    '###########',
  ]),

  // Stage 5: Classic compact warehouse challenge (5 boxes)
  buildCenteredStage('builtin_5', 'ステージ 5：マスター倉庫', [
    '############',
    '#....##....#',
    '#..o.##.o..#',
    '#..$.##.$..#',
    '#....@.....#',
    '#..$.##.$..#',
    '#..o.$..o..#',
    '#....o.....#',
    '############',
  ]),
];

export function createBlankRoomGrid(): number[] {
  const grid = new Array<number>(GRID_W * GRID_H).fill(PartType.Floor);
  for (let x = 0; x < GRID_W; x++) {
    grid[0 * GRID_W + x] = PartType.Wall;
    grid[(GRID_H - 1) * GRID_W + x] = PartType.Wall;
  }
  for (let y = 0; y < GRID_H; y++) {
    grid[y * GRID_W + 0] = PartType.Wall;
    grid[y * GRID_W + (GRID_W - 1)] = PartType.Wall;
  }
  // Place a default starter robot, box, and target in the middle so it's immediately testable
  const cx = Math.floor(GRID_W / 2);
  const cy = Math.floor(GRID_H / 2);
  grid[cy * GRID_W + (cx - 2)] = PartType.Player;
  grid[cy * GRID_W + cx] = PartType.Box;
  grid[cy * GRID_W + (cx + 2)] = PartType.Target;
  return grid;
}

export interface StageValidation {
  ok: boolean;
  reason?: string;
  robotCount: number;
  boxCount: number;
  targetCount: number;
}

export function validateStageGrid(grid: number[]): StageValidation {
  let robotCount = 0;
  let boxCount = 0;
  let targetCount = 0;
  for (let i = 0; i < grid.length; i++) {
    const p = grid[i];
    if (p === PartType.Player) {
      robotCount++;
    } else if (p === PartType.Box) {
      boxCount++;
    } else if (p === PartType.Target) {
      targetCount++;
    } else if (p === PartType.BoxOnTarget) {
      boxCount++;
      targetCount++;
    } else if (p === PartType.PlayerOnTarget) {
      robotCount++;
      targetCount++;
    }
  }
  if (robotCount !== 1) {
    return { ok: false, reason: 'プレイヤーロボを1体配置してください', robotCount, boxCount, targetCount };
  }
  if (boxCount < 1) {
    return { ok: false, reason: '荷物を1個以上配置してください', robotCount, boxCount, targetCount };
  }
  if (targetCount < boxCount) {
    return { ok: false, reason: `荷物置き場が足りません（荷物${boxCount}個 / 置き場${targetCount}個）`, robotCount, boxCount, targetCount };
  }
  return { ok: true, robotCount, boxCount, targetCount };
}

export interface TextImportResult {
  ok: boolean;
  reason?: string;
  grid?: number[];
  width?: number;
  height?: number;
  truncated?: boolean;
  robotCount?: number;
  boxCount?: number;
  targetCount?: number;
}

/**
 * Parses standard Sokoban ASCII text into a 25x20 grid centered on the board.
 * Supported symbols:
 *  '#' : Wall
 *  ' ' / '-' / '_' : Floor
 *  '$' / 'B' : Box
 *  '.' / 'G' : Target (Goal)
 *  '@' / 'P' : Player Robot
 *  '&' / '*' : Box on Target
 *  '+' : Player on Target
 */
export function parseSokobanText(rawText: string): TextImportResult {
  const rawLines = rawText
    .replace(/\r\n?/g, '\n')
    .replace(/\u3000/g, ' ')
    .split('\n');

  // Trim leading and trailing empty lines
  let firstNonEmpty = 0;
  while (firstNonEmpty < rawLines.length && rawLines[firstNonEmpty].trim().length === 0) {
    firstNonEmpty++;
  }
  let lastNonEmpty = rawLines.length - 1;
  while (lastNonEmpty >= firstNonEmpty && rawLines[lastNonEmpty].trim().length === 0) {
    lastNonEmpty--;
  }

  if (firstNonEmpty > lastNonEmpty) {
    return { ok: false, reason: 'マップのテキストを入力してください' };
  }

  const trimmedLines = rawLines
    .slice(firstNonEmpty, lastNonEmpty + 1)
    .map((l) => l.replace(/\s+$/, ''));

  const nonEmptyLengths = trimmedLines
    .filter((l) => l.length > 0)
    .map((l) => l.match(/^ */)?.[0].length ?? 0);
  const minIndent = nonEmptyLengths.length > 0 ? Math.min(...nonEmptyLengths) : 0;
  const lines = trimmedLines.map((l) => l.slice(minIndent));

  const rawH = lines.length;
  const rawW = Math.max(...lines.map((l) => l.length));
  if (rawW === 0 || rawH === 0) {
    return { ok: false, reason: 'マップのテキストを入力してください' };
  }

  const truncated = rawW > GRID_W || rawH > GRID_H;
  const h = Math.min(rawH, GRID_H);
  const w = Math.min(rawW, GRID_W);

  const grid = new Array<number>(GRID_W * GRID_H).fill(PartType.Floor);

  // Add outer warehouse perimeter walls if the imported map fits inside the interior 23x18
  if (w <= GRID_W - 2 && h <= GRID_H - 2) {
    for (let x = 0; x < GRID_W; x++) {
      grid[0 * GRID_W + x] = PartType.Wall;
      grid[(GRID_H - 1) * GRID_W + x] = PartType.Wall;
    }
    for (let y = 0; y < GRID_H; y++) {
      grid[y * GRID_W + 0] = PartType.Wall;
      grid[y * GRID_W + (GRID_W - 1)] = PartType.Wall;
    }
  }

  const offX = Math.floor((GRID_W - w) / 2);
  const offY = Math.floor((GRID_H - h) / 2);

  for (let r = 0; r < h; r++) {
    const line = lines[r];
    const maxC = Math.min(line.length, w);
    for (let c = 0; c < maxC; c++) {
      const ch = line[c];
      const idx = (offY + r) * GRID_W + (offX + c);
      switch (ch) {
        case '#':
        case '＃':
          grid[idx] = PartType.Wall;
          break;
        case '$':
        case '＄':
        case 'B':
        case 'b':
          grid[idx] = PartType.Box;
          break;
        case '.':
        case '．':
        case 'G':
        case 'g':
          grid[idx] = PartType.Target;
          break;
        case '@':
        case '＠':
        case 'P':
        case 'p':
          grid[idx] = PartType.Player;
          break;
        case '&':
        case '＆':
        case '*':
        case '＊':
          grid[idx] = PartType.BoxOnTarget;
          break;
        case '+':
        case '＋':
          grid[idx] = PartType.PlayerOnTarget;
          break;
        case ' ':
        case '-':
        case '_':
        default:
          grid[idx] = PartType.Floor;
          break;
      }
    }
  }

  const val = validateStageGrid(grid);
  return {
    ok: true,
    grid,
    width: w,
    height: h,
    truncated,
    robotCount: val.robotCount,
    boxCount: val.boxCount,
    targetCount: val.targetCount,
  };
}

/**
 * Exports a 25x20 stage grid to standard Sokoban ASCII text, cropped tightly to the stage contents.
 */
export function exportGridToSokobanText(grid: number[]): string {
  // Check if perimeter has any non-Wall, non-Floor tiles or missing walls (meaning custom full-board layout)
  let hasPerimeterContent = false;
  for (let x = 0; x < GRID_W; x++) {
    const top = grid[x];
    const bot = grid[(GRID_H - 1) * GRID_W + x];
    if ((top !== PartType.Wall && top !== PartType.Floor) || (bot !== PartType.Wall && bot !== PartType.Floor)) {
      hasPerimeterContent = true;
    }
  }
  for (let y = 0; y < GRID_H; y++) {
    const left = grid[y * GRID_W];
    const right = grid[y * GRID_W + (GRID_W - 1)];
    if ((left !== PartType.Wall && left !== PartType.Floor) || (right !== PartType.Wall && right !== PartType.Floor)) {
      hasPerimeterContent = true;
    }
  }

  const yStart = hasPerimeterContent ? 0 : 1;
  const yEnd = hasPerimeterContent ? GRID_H - 1 : GRID_H - 2;
  const xStart = hasPerimeterContent ? 0 : 1;
  const xEnd = hasPerimeterContent ? GRID_W - 1 : GRID_W - 2;

  let minX = GRID_W - 1;
  let maxX = 0;
  let minY = GRID_H - 1;
  let maxY = 0;
  let found = false;

  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      if (grid[y * GRID_W + x] !== PartType.Floor) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return '';

  const lines: string[] = [];
  for (let y = minY; y <= maxY; y++) {
    let line = '';
    for (let x = minX; x <= maxX; x++) {
      const p = grid[y * GRID_W + x];
      switch (p) {
        case PartType.Wall:
          line += '#';
          break;
        case PartType.Box:
          line += '$';
          break;
        case PartType.Target:
          line += '.';
          break;
        case PartType.Player:
          line += '@';
          break;
        case PartType.BoxOnTarget:
          line += '&';
          break;
        case PartType.PlayerOnTarget:
          line += '+';
          break;
        default:
          line += ' ';
          break;
      }
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  return lines.join('\n');
}

/**
 * Computes the tight bounding box of interesting tiles (excluding the outer 1-tile perimeter wall
 * if everything else is inside), so Top-Down camera can frame small starter rooms nicely while
 * automatically zooming out for large 25x20 custom stages!
 */
export function computeStageFocusBounds(grid: number[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = GRID_W - 1;
  let maxX = 0;
  let minY = GRID_H - 1;
  let maxY = 0;
  let foundInterior = false;

  for (let y = 1; y < GRID_H - 1; y++) {
    for (let x = 1; x < GRID_W - 1; x++) {
      const p = grid[y * GRID_W + x];
      if (p !== PartType.Floor) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundInterior = true;
      }
    }
  }

  if (!foundInterior) {
    return { minX: 0, maxX: GRID_W - 1, minY: 0, maxY: GRID_H - 1 };
  }
  return {
    minX: Math.max(0, minX - 1),
    maxX: Math.min(GRID_W - 1, maxX + 1),
    minY: Math.max(0, minY - 1),
    maxY: Math.min(GRID_H - 1, maxY + 1),
  };
}

/**
 * Renders a crisp pastel 2D thumbnail of a 25x20 stage onto a canvas element.
 */
export function drawStageThumbnail(canvas: HTMLCanvasElement, grid: number[]): void {
  const scale = 6;
  canvas.width = GRID_W * scale;
  canvas.height = GRID_H * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const p = grid[y * GRID_W + x];
      const px = x * scale;
      const py = y * scale;

      // Pastel checkerboard floor base
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f6fff9' : '#eaf8f0';
      ctx.fillRect(px, py, scale, scale);

      if (p === PartType.Wall) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#c3b5f8' : (x + y) % 3 === 1 ? '#b2cdfa' : '#f7b9c8';
        ctx.fillRect(px, py, scale, scale);
      } else if (p === PartType.Target) {
        ctx.fillStyle = '#4be0be';
        ctx.fillRect(px + 1, py + 1, scale - 2, scale - 2);
      } else if (p === PartType.Box) {
        ctx.fillStyle = '#ffbe55';
        ctx.fillRect(px + 0.5, py + 0.5, scale - 1, scale - 1);
      } else if (p === PartType.Player) {
        ctx.fillStyle = '#45a8f0';
        ctx.beginPath();
        ctx.arc(px + scale / 2, py + scale / 2, scale * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p === PartType.BoxOnTarget) {
        ctx.fillStyle = '#4be0be';
        ctx.fillRect(px, py, scale, scale);
        ctx.fillStyle = '#ff6b78';
        ctx.fillRect(px + 1, py + 1, scale - 2, scale - 2);
      } else if (p === PartType.PlayerOnTarget) {
        ctx.fillStyle = '#4be0be';
        ctx.fillRect(px + 0.5, py + 0.5, scale - 1, scale - 1);
        ctx.fillStyle = '#45a8f0';
        ctx.beginPath();
        ctx.arc(px + scale / 2, py + scale / 2, scale * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
