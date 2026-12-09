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

    const DEFAULTS = {
      rule_start: {},
      rule_event: { eventType: 'any', eventPhase: 'DOWN', targetName: '', eventNameVar: '' },
      event_if: { eventType: 'mouse', targetName: 'left', eventPhase: 'DOWN' },
      wait: { ms: '300' },
      play: { volume: '8', mml: 't120 o4 l4 c d e f g a b > c' },
      beep: { frequency: '440', duration: '200', tail: '120', waveform: '0' },
      label: { name: 'MARK_1' },
      print: {
        text: '値={n}, 範囲={val}',
        x: '36',
        y: '64',
        size: '26',
        colorMode: 'screen',
        color: '#0f172a',
        r: '15',
        g: '23',
        b: '42'
      },
      input: { prompt: '値を入力してください', variable: 'n' },
      clear: {},
      point_get: { x: '200', y: '200', rVar: 'R', gVar: 'G', bVar: 'B' },
      point: {
        x: '200',
        y: '200',
        size: '8',
        colorMode: 'picker',
        color: '#ef4444',
        r: '239',
        g: '68',
        b: '68'
      },
      rect: {
        x: '120',
        y: '140',
        w: '160',
        h: '110',
        cx: '80',    // 追加 (左上からの相対X: 半分の80で中心)
        cy: '55',    // 追加 (左上からの相対Y: 半分の55で中心)
        deg: '0',    // 追加 (回転θ)
        fill: true,
        colorMode: 'picker',
        color: '#3b82f6',
        r: '59',
        g: '130',
        b: '246'
      },
      circle: {
        x: '420',
        y: '310',
        r: '75',
        ex: '1',
        ey: '1',
        deg: '0',
        startAngle: '0',     // ★追加：開始角（度）
        endAngle: '360',     // ★追加：終了角（度）
        arcType: 'pie',      // ★追加：'pie'（弧と中心線）または 'arc'（弧のみ）
        fill: true,
        colorMode: 'rgb',
        color: '#10b981',
        cr: '40 + n * 15',
        cg: '160',
        cb: '220 - n * 10'
      },
      line: {
        x1: '60',
        y1: '80',
        x2: '340',
        y2: '260',
        width: '4',
        colorMode: 'picker',
        color: '#f59e0b',
        r: '245',
        g: '158',
        b: '11'
      },
      sprite_register: { number: '0' },
      sprite_slot: { slot: '0' },
      sprite_show: { number: '0', x: '0', y: '0', scale: '1', deg: '0', source: 'sprite' },
      bg_register: { number: '0' },
      bg_slot: { slot: '0' },
      bg_show: { number: '0', x: '0', y: '0', source: 'bg' },
      screen: {
        resolution: '1', display: '1', spriteSize: '0',
        textColorMode: 'picker', textColor: '#0f172a', textR: '15', textG: '23', textB: '42',
        bgColorMode: 'picker', bgColor: '#ffffff', bgR: '255', bgG: '255', bgB: '255'
      },
      button: {
        label: '実行トリガ',
        eventName: 'btnAction',
        placement: 'top',
        row: '1',
        align: 'left',
        x: '0',
        width: '80',
        canvasY: '20'
      },
      textbox: {
        variable: 'msg',
        placeholder: '文字を入力',
        eventName: 'txtEvent',
        placement: 'top',
        row: '1',
        align: 'left',
        x: '130',
        width: '80',
        canvasY: '20'
      },
      number_input: {
        variable: 'numVal',
        min: '0',
        max: '100',
        step: '1',
        initialVal: '0',
        placeholder: '数値を入力',
        eventName: 'numEvent',
        placement: 'top',
        row: '1',
        align: 'left',
        x: '450',
        width: '100',
        canvasY: '200'
      },
      radio: {
        groupName: 'paletteGrp',
        options: '赤,緑,青',
        optionValues: '1,2,3',
        variable: 'colorChoice',
        eventName: 'radioEvent',
        placement: 'top',
        row: '1',
        align: 'left',
        x: '300',
        width: '80',
        canvasY: '65'
      },
      checkbox: {
        label: '塗りつぶし',
        variable: 'fillMode',
        checkedVal: '1',
        uncheckedVal: '0',
        defaultChecked: true,
        eventName: 'chkEvent',
        placement: 'bottom',
        row: '1',
        align: 'left',
        x: '0',
        width: '80',
        canvasY: '110'
      },
      slider: {
        variable: 'val',
        min: '0',
        max: '100',
        step: '1',
        initialVal: '40',
        eventName: 'sliderEvent',
        placement: 'bottom',
        row: '1',
        align: 'right',
        x: '0',
        width: '140',
        canvasY: '155'
      },
      if: { leftExpr: 'n', op: '>', rightExpr: '3' },
      for: { variable: 'i', start: '1', end: '5', step: '1' },
      while: { cond: '1' },
      loop_count: { count: '4' },
      select: { expr: 'n' },
      let: { variable: '', value: '', assignments: [{ id: 1, variable: '', value: '' }] },
      array_set: { name: 'A', dimensions: '1', assignments: [{ id: 1, index1: '0', index2: '0', value: '0' }] },
      sub: { name: 'renderScene' },
      gosub: { target: 'renderScene' },
      goto: { target: 'MARK_1' },
      return: {}
    };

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
