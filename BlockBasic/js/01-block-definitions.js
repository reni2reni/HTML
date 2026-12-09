// ブロック定義・初期値
    // =========================================================
    // 1. Palette Categories & Block Definitions
    // =========================================================
    const CATEGORIES = [
      {
        id: 'general',
        title: '一般',
        blocks: [
          { type: 'rule_start', icon: '▶', name: 'ルール：起動時', desc: '起動時に上から1回実行' },
          { type: 'rule_event', icon: '⚡', name: 'ルール：イベント発生時', desc: 'イベント種別・入力タイミング・イベント名を指定して実行' },
          { type: 'wait', icon: '⏱', name: 'WAIT 待機', desc: '指定ミリ秒(式/変数可)待機' },
          { type: 'label', icon: '🏷', name: 'LABEL ラベル', desc: 'GOTOの移動先ラベル' }
        ]
      },
      {
        id: 'math',
        title: '計算関数',
        isMath: true,
        items: [
          { sig: 'abs(x)', insert: 'abs(', desc: '絶対値' },
          { sig: 'floor(x)', insert: 'floor(', desc: '切り捨て' },
          { sig: 'ceil(x)', insert: 'ceil(', desc: '切り上げ' },
          { sig: 'round(x)', insert: 'round(', desc: '四捨五入' },
          { sig: 'trunc(x)', insert: 'trunc(', desc: '小数点以下切捨' },
          { sig: 'sign(x)', insert: 'sign(', desc: '符号 (-1/0/1)' },
          { sig: 'min(a, b)', insert: 'min(', desc: '最小値' },
          { sig: 'max(a, b)', insert: 'max(', desc: '最大値' },
          { sig: 'clamp(x, min, max)', insert: 'clamp(', desc: '範囲制限' },
          { sig: 'sqrt(x)', insert: 'sqrt(', desc: '平方根' },
          { sig: 'pow(x, y)', insert: 'pow(', desc: 'x の y 乗' },
          { sig: 'x ^ y', insert: ' ^ ', desc: 'べき乗 (自乗・乗数)' },
          { sig: 'sin(x)', insert: 'sin(', desc: '正弦 (rad)' },
          { sig: 'cos(x)', insert: 'cos(', desc: '余弦 (rad)' },
          { sig: 'tan(x)', insert: 'tan(', desc: '正接 (rad)' },
          { sig: 'atan2(y, x)', insert: 'atan2(', desc: '2点角度 (rad)' },
          { sig: 'rad(deg)', insert: 'rad(', desc: '度→ラジアン' },
          { sig: 'deg(rad)', insert: 'deg(', desc: 'ラジアン→度' },
          { sig: 'PI', insert: 'PI', desc: '円周率 3.14159...' },
          { sig: 'rand()', insert: 'rand()', desc: '0〜1未満の乱数' },
          { sig: 'irand(min, max)', insert: 'irand(', desc: '整数乱数' },
          { sig: 'HEX_R(hex)', insert: 'HEX_R(', desc: 'カラーコード数値からR成分' },
          { sig: 'HEX_G(hex)', insert: 'HEX_G(', desc: 'カラーコード数値からG成分' },
          { sig: 'HEX_B(hex)', insert: 'HEX_B(', desc: 'カラーコード数値からB成分' },
          { sig: 'RGBHEX(r,g,b)', insert: 'RGBHEX(', desc: 'RGBをカラーコード整数に変換（0xFFFFFF）' },
          { sig: 'PAL(n)', insert: 'PAL(', desc: '256色パレット' }
        ]
      },
      {
        id: 'sound', title: 'サウンド',
        blocks: [
          { type: 'play', icon: '🎵', name: 'PLAY 音楽再生（MML）', desc: 'MML形式のメロディを再生' },
          { type: 'beep', icon: '🔔', name: 'BEEP 単音再生', desc: '周波数・音長・余音を指定して再生' }
        ]
      },
      {
        id: 'string',
        title: '文字列',
        blocks: [
          { type: 'print', icon: '📝', name: 'PRINT 表示', desc: '数値・変数・文字列(" ")を描画' },
          { type: 'input', icon: '⌨', name: 'INPUT 入力取得', desc: '入力ダイアログで変数へ格納' }
        ],
        funcs: [
          { sig: 'RIGHT$(A, 1)', insert: 'RIGHT$(', desc: '右端からn文字取出' },
          { sig: 'LEFT$(A, 1)', insert: 'LEFT$(', desc: '左端からn文字取出' },
          { sig: 'MID$(A, 1, 1)', insert: 'MID$(', desc: '指定位置から取出' },
          { sig: 'ASC(A)', insert: 'ASC(', desc: '先頭文字コード取得' },
          { sig: 'STR$(1)', insert: 'STR$(', desc: '数値を文字列へ変換' },
          { sig: 'LEN(A)', insert: 'LEN(', desc: '文字数(長さ)取得' },
          { sig: 'INSTR(1, A, B)', insert: 'INSTR(', desc: '文字の出現位置検索' }
        ]
      },
      {
        id: 'graphic',
        title: 'グラフィック',
        blocks: [
          { type: 'clear', icon: '🧽', name: 'CLS 画面クリア', desc: 'キャンバスを白で消去' },
          { type: 'point', icon: '•', name: 'PSET 点描画', desc: '指定座標に点を描画（従来の描画POINT）' },
          { type: 'point_get', icon: '🎨', name: 'POINT 色取得', desc: '指定座標のピクセル色をRGB成分で取得' },
          { type: 'rect', icon: '▰', name: 'RECT 四角形', desc: '四角形を描画（塗り/枠）' },
          { type: 'circle', icon: '◯', name: 'CIRCLE 円', desc: '円を描画（塗り/枠）' },
          { type: 'line', icon: '／', name: 'LINE 線', desc: '線分を描画' },
          { type: 'screen', icon: '🖥️', name: 'SCREEN MODE 画面設定', desc: '解像度・表示モード・文字色・背景色を設定' }
        ]
      },
      {
        id: 'sprite', title: 'スプライト', blocks: [
          { type: 'sprite_register', icon: '🧩', name: 'SPRITE REGISTER スプライト登録', desc: 'スプライト画像を描画して登録' },
          { type: 'sprite_show', icon: '👾', name: 'SPRITE SHOW スプライト表示', desc: '登録したスプライトを画面に表示' },
          { type: 'bg_register', icon: '🧱', name: 'BG REGISTER BGタイル登録', desc: 'BGタイル画像を描画して登録' },
          { type: 'bg_show', icon: '🌄', name: 'BG SHOW BGタイル表示', desc: '登録したBGタイルを画面に表示' }
        ]
      },
      {
        id: 'ui',
        title: 'ユーザーインターフェイス',
        blocks: [
          { type: 'button', icon: '🔘', name: 'BUTTON ボタン', desc: 'クリック時にイベント発火' },
          { type: 'textbox', icon: '🔤', name: 'TEXTBOX テキスト欄', desc: '入力を変数へ反映＆イベント発火' },
          { type: 'number_input', icon: '🔢', name: 'NUMINPUT 数値入力', desc: '数値入力を変数へ格納＆イベント発火' },
          { type: 'radio', icon: '🔘', name: 'RADIO ラジオボタン', desc: 'グループ排他選択＆変数格納' },
          { type: 'checkbox', icon: '☑', name: 'CHECKBOX チェック', desc: 'ON/OFF切替＆変数格納' },
          { type: 'slider', icon: '🎚', name: 'SLIDER スライダー', desc: '範囲値操作＆変数格納' }
        ]
      },
      {
        id: 'condition',
        title: '条件判断',
        blocks: [
          { type: 'if', icon: '🔶', name: 'IF / ELSE 条件分岐', desc: '条件式でTHEN / ELSEに分岐' },
          { type: 'for', icon: '🔁', name: 'FOR / NEXT 繰り返し', desc: '開始〜終了までSTEP増分で反復' },
          { type: 'while', icon: '🔄', name: 'WHILE 条件繰り返し', desc: '1で真・1以外で偽終了' },
          { type: 'loop_count', icon: '🔂', name: 'LOOP 回数繰り返し', desc: '指定回数だけ繰り返し' },
          { type: 'select', icon: '🔀', name: 'SELECT 複数分岐', desc: 'CASE追加可能＋ELSE分岐' }
        ]
      },
      {
        id: 'variable',
        title: '変数',
        blocks: [
          { type: 'let', icon: '🔢', name: 'LET 変数代入', desc: '1ブロックで複数の変数に代入' },
          { type: 'array_set', icon: '▦', name: '配列 代入', desc: '1次元・2次元配列に値を代入' }
        ]
      },
      {
        id: 'subroutine',
        title: 'サブルーチン',
        blocks: [
          { type: 'sub', icon: '🧩', name: 'SUB サブルーチン定義', desc: 'サブルーチン定義タブで作成' },
          { type: 'gosub', icon: '📞', name: 'GOSUB サブルーチン呼出', desc: '指定SUBを実行して戻る' },
          { type: 'goto', icon: '↪', name: 'GOTO ラベル移動', desc: '同一ブロック列のLABELへ移動' },
          { type: 'return', icon: '↩', name: 'RETURN 戻る', desc: 'サブルーチンから戻る' }
        ]
      }
    ];

// =========================================================
// 2. ブロック初期設定（BASICコード表記で変更可能）
// =========================================================
const BASIC_DEFAULTS = {
  // --- ルール・制御 ---
  rule_start: 'ONSTART START',
  rule_event: 'RULE ALL *',
  event_if: 'EVENTIF mouse "left" DOWN THEN',
  wait: 'WAIT 300',
  label: '*MARK_1',
  goto: 'GOTO MARK_1',
  gosub: 'GOSUB renderScene',
  sub: 'SUB renderScene',
  return: 'RETURN',

  // --- サウンド ---
  play: 'PLAY 5, 0, "t120 o4 l4 c d e f g a b > c"',
  beep: 'BEEP 440, 200, 120, 0',

  // --- 文字・画面 ---
  print: 'PRINT "Hello", 36, 64, 26, PAL(10)',
  input: 'INPUT "値を入力してください", n',
  clear: 'CLS',
  screen: 'SCREEN MODE, 1, 1, 1',

  // --- 図形描画 ---
  point: 'PSET (200, 200), 1, PAL(10)',
  point_get: 'POINT (200, 200) -> R, G, B',
  line: 'DRAWLINE (60, 80)-(340, 260), PAL(9), 4',
  rect: 'RECT (120, 140), 160, 110, PAL(11), 1, 80, 55, 0',
  circle: 'CIRCLE (420, 310), 75, PAL(12), 1, 1, 1, 0, 0, 360, pie',

  // --- スプライト・BG ---
  sprite_register: 'SPRITEREG 0',
  sprite_slot: 'SPRITESLOT 0',
  sprite_show: 'SPRITESHOW 0, 0, 0, 1, 0, sprite',
  bg_register: 'BGREG 0',
  bg_slot: 'BGTILE 0',
  bg_show: 'BGSHOW 0, 0, 0, bg',

  // --- ユーザーインターフェース (UI) ---
  button: 'UI BUTTON "btnAction", "実行トリガ", top, 1, 0, 80',
  textbox: 'UI TEXTBOX "txtEvent", msg, top, 1, 130, 80',
  number_input: 'UI NUMINPUT "numEvent", numVal, 0, 100, 1, 0, "数値を入力", top, 1, 450, 100',
  radio: 'UI RADIO "radioEvent", "paletteGrp", "赤,緑,青", "1,2,3", colorChoice, top, 1, 300, 80',
  checkbox: 'UI CHECKBOX "chkEvent", "塗りつぶし", fillMode, bottom, 1, 0, 80',
  slider: 'UI SLIDER "sliderEvent", 0, 100, 1, val, bottom, 1, 0, 140',

  // --- 条件・ループ・変数 ---
  if: 'IF n > 0 THEN',
  for: 'FOR i = 1 TO 5 STEP 1',
  while: 'WHILE 1',
  loop_count: 'LOOP (4)',
  select: 'SELECT CASE n',
  let: 'LET n = 0',
  array_set: 'LET A(0) = 0'
};

// BASICコードから内部オブジェクトDEFAULTSを自動生成するパーサー
function parseBasicCodeToDefault(code) {
  const line = String(code || '').trim();

  // ★引数分割関数：keepQuotes が true の時は "" を外さずに保持する
  const splitArgs = (s, keepQuotes = false) => {
    const res = []; let cur = '', q = false, depth = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '"') { cur += ch; if (q && s[i + 1] === '"') { cur += s[++i]; continue; } q = !q; continue; }
      if (!q && ch === '(') depth++; else if (!q && ch === ')') depth--;
      if (ch === ',' && !q && depth === 0) {
        const val = cur.trim();
        res.push(keepQuotes ? val : val.replace(/^"|"$/g, '').replace(/""/g, '"'));
        cur = ''; continue;
      }
      cur += ch;
    }
    if (cur.trim()) {
      const val = cur.trim();
      res.push(keepQuotes ? val : val.replace(/^"|"$/g, '').replace(/""/g, '"'));
    }
    return res;
  };

  const parseColor = (c, isCircle = false) => {

    c = String(c || '').trim();
    if (/^TEXT$/i.test(c)) return { colorMode: 'screen', color: '#0f172a' };
    const rgb = c.match(/^RGB\s*\((.*)\)$/i);
    if (rgb) {
      const a = splitArgs(rgb[1]);
      return isCircle
        ? { colorMode: 'rgb', color: '#10b981', cr: a[0] || '0', cg: a[1] || '0', cb: a[2] || '0' }
        : { colorMode: 'rgb', color: '#3b82f6', r: a[0] || '0', g: a[1] || '0', b: a[2] || '0' };
    }
    const pal = c.match(/^PAL\s*\((.*)\)$/i);
    if (pal) return { colorMode: 'palette', paletteIndex: pal[1].trim(), color: '#3b82f6' };
    if (/^#[0-9a-f]{3,8}$/i.test(c)) return { colorMode: 'picker', color: c };
    return { colorMode: 'expr', colorExpr: c, color: '#3b82f6' };
  };

  let m;
  if (/^ONSTART/i.test(line)) return {};
  if (/^RULE/i.test(line)) return { eventType: 'any', eventPhase: 'DOWN', targetName: '', eventNameVar: '' };
  if ((m = line.match(/^EVENTIF\s+(\S+)\s+"([^"]*)"\s+(\S+)/i))) return { eventType: m[1], targetName: m[2], eventPhase: m[3] };
  if ((m = line.match(/^WAIT\s+(.*)$/i))) return { ms: m[1] };
  if ((m = line.match(/^PLAY\s*(.*)$/i))) { const a = splitArgs(m[1]); return { volume: a[0] || '8', loop: a[1] || '0', mml: a[2] || '' }; }
  if ((m = line.match(/^BEEP\s*(.*)$/i))) { const a = splitArgs(m[1]); return { frequency: a[0] || '440', duration: a[1] || '200', tail: a[2] || '120', waveform: a[3] || '0' }; }
  if ((m = line.match(/^\*(\S+)$/))) return { name: m[1] };
  if ((m = line.match(/^GOTO\s+(\S+)$/i))) return { target: m[1] };
  if ((m = line.match(/^GOSUB\s+(\S+)$/i))) return { target: m[1] };
  if ((m = line.match(/^SUB\s+(\S+)$/i))) return { name: m[1] };
  if (/^RETURN$/i.test(line)) return {};
  if (/^CLS$/i.test(line)) return {};
  if ((m = line.match(/^INPUT\s+(.*)$/i))) {
    const a = splitArgs(m[1]);
    return { prompt: a[0] || '値を入力してください', variable: a[1] || 'n' };
  }
  if ((m = line.match(/^SCREEN\s+MODE\s*,\s*(.*)$/i))) {
    const a = splitArgs(m[1]);
    return { resolution: a[0] || '1', display: a[1] || '1', spriteSize: a[2] || '0', textColorMode: 'picker', textColor: '#0f172a', textR: '15', textG: '23', textB: '42', bgColorMode: 'picker', bgColor: '#ffffff', bgR: '255', bgG: '255', bgB: '255' };
  }
  if ((m = line.match(/^PRINT\s+(.*)$/i))) {
    const a = splitArgs(m[1], true);
    return {
      text: a[0] || '""',
      x: a[1] ? a[1].replace(/^"|"$/g, '') : '36',
      y: a[2] ? a[2].replace(/^"|"$/g, '') : '64',
      size: a[3] ? a[3].replace(/^"|"$/g, '') : '26',
      ...parseColor(a[4] ? a[4].replace(/^"|"$/g, '') : '')
    };
  }
  if ((m = line.match(/^PSET\s*\(([^,]+),\s*([^)]+)\)\s*,\s*([^,]+),\s*(.*)$/i))) {
    return { x: m[1].trim(), y: m[2].trim(), size: m[3].trim(), ...parseColor(m[4]) };
  }
  if ((m = line.match(/^POINT\s*\(([^,]+),\s*([^)]+)\)\s*->\s*(.*)$/i))) {
    const a = splitArgs(m[3]); return { x: m[1].trim(), y: m[2].trim(), rVar: a[0] || 'R', gVar: a[1] || 'G', bVar: a[2] || 'B' };
  }
  if ((m = line.match(/^DRAWLINE\s*\(([^,]+),\s*([^)]+)\)\s*-\s*\(([^,]+),\s*([^)]+)\)\s*,\s*([^,]+),\s*(.*)$/i))) {
    return { x1: m[1].trim(), y1: m[2].trim(), x2: m[3].trim(), y2: m[4].trim(), width: m[6].trim(), ...parseColor(m[5]) };
  }
  if ((m = line.match(/^RECT\s*\(([^,]+),\s*([^)]+)\)\s*,\s*(.*)$/i))) {
    const a = splitArgs(m[3]);
    return { x: m[1].trim(), y: m[2].trim(), w: a[0] || '160', h: a[1] || '110', fill: a[3] === '1', cx: a[4] || '80', cy: a[5] || '55', deg: a[6] || '0', ...parseColor(a[2]) };
  }
  if ((m = line.match(/^CIRCLE\s*\(([^,]+),\s*([^)]+)\)\s*,\s*(.*)$/i))) {
    const a = splitArgs(m[3]);
    return { x: m[1].trim(), y: m[2].trim(), r: a[0] || '75', fill: a[2] === '1', ex: a[3] || '1', ey: a[4] || '1', deg: a[5] || '0', startAngle: a[6] || '0', endAngle: a[7] || '360', arcType: a[8] || 'pie', ...parseColor(a[1], true) };
  }
  if ((m = line.match(/^SPRITEREG\s+(.*)$/i))) return { number: m[1] || '0' };
  if ((m = line.match(/^SPRITESLOT\s*(.*)$/i))) return { slot: m[1] || '0' };
  if ((m = line.match(/^SPRITESHOW\s*(.*)$/i))) {
    const a = splitArgs(m[1]); return { number: a[0] || '0', x: a[1] || '0', y: a[2] || '0', scale: a[3] || '1', deg: a[4] || '0', source: a[5] || 'sprite' };
  }
  if ((m = line.match(/^BGREG\s+(.*)$/i))) return { number: m[1] || '0' };
  if ((m = line.match(/^BGTILE\s*(.*)$/i))) return { slot: m[1] || '0' };
  if ((m = line.match(/^BGSHOW\s*(.*)$/i))) {
    const a = splitArgs(m[1]); return { number: a[0] || '0', x: a[1] || '0', y: a[2] || '0', source: a[3] || 'bg' };
  }
  if ((m = line.match(/^UI\s+BUTTON\s+(.*)$/i))) {
    const a = splitArgs(m[1]); return { eventName: a[0] || '', label: a[1] || '', placement: a[2] || 'top', row: a[3] || '1', align: 'left', x: a[4] || '0', width: a[5] || '80', canvasY: '20' };
  }
  if ((m = line.match(/^UI\s+TEXTBOX\s+(.*)$/i))) {
    const a = splitArgs(m[1]); return { eventName: a[0] || '', variable: a[1] || '', placeholder: '文字を入力', placement: a[2] || 'top', row: a[3] || '1', align: 'left', x: a[4] || '130', width: a[5] || '80', canvasY: '20' };
  }
  if ((m = line.match(/^UI\s+NUMINPUT\s+(.*)$/i))) {
    const a = splitArgs(m[1]); return { eventName: a[0] || '', variable: a[1] || '', min: a[2] || '0', max: a[3] || '100', step: a[4] || '1', initialVal: a[5] || '0', placeholder: a[6] || '数値を入力', placement: a[7] || 'top', row: a[8] || '1', align: 'left', x: a[9] || '450', width: a[10] || '100', canvasY: '200' };
  }
  if ((m = line.match(/^UI\s+RADIO\s+(.*)$/i))) {
    const a = splitArgs(m[1]); return { eventName: a[0] || '', groupName: a[1] || 'grp', options: a[2] || '', optionValues: a[3] || '1,2,3', variable: a[4] || '', placement: a[5] || 'top', row: a[6] || '1', align: 'left', x: a[7] || '300', width: a[8] || '80', canvasY: '65' };
  }
  if ((m = line.match(/^UI\s+CHECKBOX\s+(.*)$/i))) {
    const a = splitArgs(m[1]); return { eventName: a[0] || '', label: a[1] || '', variable: a[2] || '', checkedVal: '1', uncheckedVal: '0', defaultChecked: true, placement: a[3] || 'bottom', row: a[4] || '1', align: 'left', x: a[5] || '0', width: a[6] || '80', canvasY: '110' };
  }
  if ((m = line.match(/^UI\s+SLIDER\s+(.*)$/i))) {
    const a = splitArgs(m[1]); return { eventName: a[0] || '', min: a[1] || '0', max: a[2] || '100', step: a[3] || '1', initialVal: '40', variable: a[4] || '', placement: a[5] || 'bottom', row: a[6] || '1', align: 'right', x: a[7] || '0', width: a[8] || '140', canvasY: '155' };
  }
  if ((m = line.match(/^IF\s+(.+?)\s*([<>=!]+)\s*(.+?)\s+THEN$/i))) return { leftExpr: m[1].trim(), op: m[2], rightExpr: m[3].trim() };
  if ((m = line.match(/^FOR\s+(\w+)\s*=\s*(.+?)\s+TO\s+(.+?)\s+STEP\s+(.*)$/i))) return { variable: m[1], start: m[2], end: m[3], step: m[4] };
  if ((m = line.match(/^WHILE\s+(.*)$/i))) return { cond: m[1].trim() };
  if ((m = line.match(/^LOOP\s*\((.*)\)$/i))) return { count: m[1].trim() };
  if ((m = line.match(/^SELECT\s+CASE\s+(.*)$/i))) return { expr: m[1].trim() };
  if ((m = line.match(/^LET\s+([A-Za-z_][\w$]*)\s*=\s*(.*)$/i))) return { variable: m[1], value: m[2].trim(), assignments: [{ id: 1, variable: m[1], value: m[2].trim() }] };
  if ((m = line.match(/^LET\s+([A-Za-z_][\w$]*)\s*\((.*?)\)\s*=\s*(.*)$/i))) {
    const ix = splitArgs(m[2]); return { name: m[1], dimensions: ix.length > 1 ? '2' : '1', assignments: [{ id: 1, index1: ix[0] || '0', index2: ix[1] || '0', value: m[3].trim() }] };
  }
  return {};
}

// 各ブロックの既定値オブジェクト（DEFAULTS）を生成
const DEFAULTS = {};
for (const [key, code] of Object.entries(BASIC_DEFAULTS)) {
  DEFAULTS[key] = parseBasicCodeToDefault(code);
}

    const ROOT_TYPES = new Set(['rule_start', 'rule_event', 'sub']);
    const CONTAINER_TYPES = new Set([
      'rule_start', 'rule_event', 'sub', 'event_if', 'if', 'for', 'while', 'loop_count', 'select', 'sprite_register', 'sprite_slot'
    ]);
    const UI_TYPES = new Set([
        'button',
        'textbox',
        'numberinput',
        'radio',
        'checkbox',
        'slider',
      ]);
