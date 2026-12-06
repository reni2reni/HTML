// 日本語／英語切り替え
    // =========================================================
    // Internationalization (JA / EN) Support
    // =========================================================
    let currentLang = 'ja';
    try {
      const savedLang = localStorage.getItem('block_basic_lang');
      if (savedLang === 'en' || savedLang === 'ja') currentLang = savedLang;
    } catch (e) { }

    const I18N_STATIC = {
      ja: {
        subtitle: 'イベント駆動・UI拡張(Radio/Checkbox/Slider)・上下UI整列・完全Undo/Redo',
        btnRun: '▶ 実行',
        btnStop: '■ 停止',
        btnClearScreen: '画面クリア',
        btnReset: '全消去',
        btnUndo: '↶ 元に戻す',
        btnRedo: '↷ やり直し',
        btnBasSave: 'BASICコードをTXT保存',
        btnBasLoad: 'BASICコードTXT読み込み',
        btnLanguage: '🌐 日本語 / English',
        toolbarExecutionOn: '実行画面 ON', toolbarExecutionOff: '実行画面 OFF',
        themeLabel: '配色', themeAria: '配色モード', themeColor: '標準カラー', themeNight: '夜間モード', themeMono: 'モノクロ',
        autoWaitLabel: '自動WAIT', autoWaitTitle: 'ループ中に画面へ処理を譲る頻度です。高い段階ほど計算優先になります。BASICのWAIT命令には影響しません。', autoWaitAria: '自動WAITレベル', autoWaitStandard: '標準', autoWaitFast: '高速',
        storageEmpty: '保存済みプログラムはありません。実行するとここに保存されます。', storageUnnamed: '名称未設定', storageUpdated: '更新：', storageLines: '行', storageLoad: '読み込む', storageRename: '名前変更', storageDelete: '削除', storagePrompt: 'プログラム名', storageLoadConfirm: 'を読み込みます。現在の編集内容は置き換わります。よろしいですか？', storageLoadError: '読み込みに失敗しました：', storageDeleteConfirm: 'をストレージから削除しますか？',
        storage: 'ストレージ', bulkBackup: '一括バックアップ', storageTitle: '📦 プログラムストレージ', storageDesc: 'プログラムはBASICコード形式で保存されています。選択すると編集画面に読み込みます。', close: '閉じる', backupTitle: '🗄️ 一括バックアップ', backupDesc: 'ストレージ内の全プログラムを1つのバックアップファイルにまとめます。復元時は既存データに追加・更新します。', backupCancel: 'キャンセル', backupRestore: 'バックアップから復元', backupSave: '一括保存',
        clearExecution: '実行画面をPNG画像で保存', savePng: 'PNG画像を保存', startRecording: 'MP4動画の録画を開始', startVideo: '動画録画を開始', closeExecution: '実行画面を閉じる',
        paletteTitle: '命令パレット',
        paletteHint: '再クリックで閉じる',
        tabMain: '📋 メインプログラム',
        tabSub: '🧩 サブルーチン定義',
        btnBasicViewCode: '💻 BASICコード',
        btnBasicViewBlock: '📋 ブロック表示',
        collapseAll: '▸ すべて簡易表示',
        expandAll: '▾ すべて展開表示',
        blocksSuffix: 'ブロック',
        execResultTitle: '実行結果',
        statusIdle: '待機中',
        statusRunning: '実行中...',
        statusEventWait: 'イベント待機中',
        statusDone: '完了',
        statusStopped: '停止',
        statusError: 'エラー',
        modalCancel: 'キャンセル',
        modalOk: '確定',
        modalPlaceholder: '値を入力',
        ctxCopy: 'コピー',
        ctxCut: '切り取り',
        ctxPaste: '貼り付け',
        setupTitle: '⚙ 初期設定（変数の定義）',
        btnAddVar: '＋ 変数追加',
        btnAddItem: '＋追加',
        noVars: '変数なし',
        varNamePh: '変数名',
        varValPh: '初期値または計算式',
        emptyMain: '左のパレットから「ルール：起動時」や各ブロックを追加・ドロップしてください',
        emptySub: '左の「サブルーチン」から「SUB サブルーチン定義」を追加してください',
        dropHere: 'ここにブロックをドロップ',
        btnDel: '削除',
        btnAddCase: '＋ CASE追加',
        btnDelCase: '✕ 削除',
        caseLabel: 'CASE',
        caseValLabel: '値/式',
        matchedLabel: '一致した場合',
        varEmpty: '定義済みの変数がありません',
        varPickInsert: '変数リストから挿入',
        varPickSelect: '変数リストから選択',
        dragTabTitle: 'ドラッグして移動・挿入',
        summaryToggleTitle: '簡易表示の切り替え'
      },
      en: {
        subtitle: 'Event-Driven • UI Controls (Radio/Checkbox/Slider) • Top/Bottom Alignment • Full Undo/Redo',
        btnRun: '▶ Run',
        btnStop: '■ Stop',
        btnClearScreen: 'Clear Screen',
        btnReset: 'Clear All',
        btnUndo: '↶ Undo',
        btnRedo: '↷ Redo',
        btnBasSave: 'Save BASIC as TXT',
        btnBasLoad: 'Load BASIC TXT',
        btnLanguage: '🌐 English / 日本語',
        toolbarExecutionOn: 'Show Output', toolbarExecutionOff: 'Hide Output',
        themeLabel: 'Theme', themeAria: 'Theme mode', themeColor: 'Standard', themeNight: 'Night', themeMono: 'Monochrome',
        autoWaitLabel: 'Auto Yield', autoWaitTitle: 'How often to yield to the display during loops. Higher levels prioritize computation. Does not affect the BASIC WAIT command.', autoWaitAria: 'Auto Yield Level', autoWaitStandard: 'Standard', autoWaitFast: 'Fast',
        storageEmpty: 'No saved programs. Programs are saved here when you run them.', storageUnnamed: 'Untitled', storageUpdated: 'Updated: ', storageLines: ' lines', storageLoad: 'Load', storageRename: 'Rename', storageDelete: 'Delete', storagePrompt: 'Program name', storageLoadConfirm: ' will be loaded. Your current edits will be replaced. Continue?', storageLoadError: 'Failed to load: ', storageDeleteConfirm: ' from storage?',
        storage: 'Storage', bulkBackup: 'Bulk Backup', storageTitle: '📦 Program Storage', storageDesc: 'Programs are stored as BASIC code. Select one to load it into the editor.', close: 'Close', backupTitle: '🗄️ Bulk Backup', backupDesc: 'Combine all programs in storage into one backup file. Restoring adds or updates existing entries.', backupCancel: 'Cancel', backupRestore: 'Restore from Backup', backupSave: 'Save All',
        clearExecution: 'Save output as PNG image', savePng: 'Save PNG', startRecording: 'Start MP4 recording', startVideo: 'Start video recording', closeExecution: 'Close output panel',
        paletteTitle: 'Command Palette',
        paletteHint: 'Click again to fold',
        tabMain: '📋 Main Program',
        tabSub: '🧩 Subroutines',
        btnBasicViewCode: '💻 BASIC Code',
        btnBasicViewBlock: '📋 Block View',
        collapseAll: '▸ Collapse All',
        expandAll: '▾ Expand All',
        blocksSuffix: ' blocks',
        execResultTitle: 'Output',
        statusIdle: 'Idle',
        statusRunning: 'Running...',
        statusEventWait: 'Waiting for Events',
        statusDone: 'Completed',
        statusStopped: 'Stopped',
        statusError: 'Error',
        modalCancel: 'Cancel',
        modalOk: 'OK',
        modalPlaceholder: 'Enter value',
        ctxCopy: 'Copy',
        ctxCut: 'Cut',
        ctxPaste: 'Paste',
        setupTitle: '⚙ Initial Setup (Variables)',
        btnAddVar: '+ Add Variable',
        btnAddItem: '+ Add',
        noVars: 'No variables',
        varNamePh: 'Var name',
        varValPh: 'Initial value or expr',
        emptyMain: 'Add or drop "Rule: On Start" and other blocks from the left palette',
        emptySub: 'Add "SUB Definition" from "Subroutines" on the left',
        dropHere: 'Drop blocks here',
        btnDel: 'Delete',
        btnAddCase: '+ Add CASE',
        btnDelCase: '✕ Delete',
        caseLabel: 'CASE',
        caseValLabel: 'Value/Expr',
        matchedLabel: 'When Matched',
        varEmpty: 'No defined variables',
        varPickInsert: 'Insert from variable list',
        varPickSelect: 'Select from variable list',
        dragTabTitle: 'Drag to move or insert',
        summaryToggleTitle: 'Toggle compact summary'
      }
    };

    const CAT_TITLES_EN = {
      general: 'General',
      math: 'Math Functions',
      string: 'Text & Input',
      graphic: 'Graphics',
      sprite: 'Sprites',
      ui: 'User Interface',
      condition: 'Control & Logic',
      variable: 'Variables',
      subroutine: 'Subroutines'
    };

    const PALETTE_EN = {
      rule_start: { name: 'Rule: On Start', desc: 'Run once from top on start' },
      rule_event: { name: 'Rule: On Event', desc: 'Run when specified event occurs' },
      event_if: { name: 'EventIF Check', desc: 'Check input event type & name' },
      wait: { name: 'WAIT Delay', desc: 'Wait specified milliseconds (expr/var)' },
      label: { name: 'LABEL', desc: 'Jump destination label for GOTO' },
      print: { name: 'PRINT Text', desc: 'Draw text (supports {expr/var})' },
      input: { name: 'INPUT Prompt', desc: 'Get input via dialog into variable' },
      clear: { name: 'CLS Clear Screen', desc: 'Clear canvas with white' },
      point: { name: 'PSET Plot Point', desc: 'Draw a point at coordinates' },
      point_get: { name: 'POINT Get Color', desc: 'Get RGB color at coordinates' },
      rect: { name: 'RECT Rectangle', desc: 'Draw rectangle (fill/outline)' },
      circle: { name: 'CIRCLE', desc: 'Draw circle (fill/outline)' },
      line: { name: 'LINE', desc: 'Draw line segment' },
      screen: { name: 'SCREEN MODE Screen Settings', desc: 'Set resolution, display mode, text and background colors' },
      sprite_register: { name: 'SPRITE REGISTER', desc: 'Draw and register sprite images' },
      sprite_show: { name: 'SPRITE SHOW', desc: 'Display a registered sprite' },
      bg_register: { name: 'BG REGISTER', desc: 'Draw and register BG tiles' },
      bg_show: { name: 'BG SHOW', desc: 'Display a registered BG tile' },
      button: { name: 'BUTTON', desc: 'Fire event when clicked' },
      textbox: { name: 'TEXTBOX', desc: 'Update variable & fire event' },
      radio: { name: 'RADIO Group', desc: 'Exclusive selection & set variable' },
      checkbox: { name: 'CHECKBOX', desc: 'Toggle ON/OFF & set variable' },
      slider: { name: 'SLIDER', desc: 'Adjust range value & set variable' },
      if: { name: 'IF / ELSE Branch', desc: 'Branch to THEN / ELSE by condition' },
      for: { name: 'FOR / NEXT Loop', desc: 'Loop from start to end by STEP' },
      while: { name: 'WHILE Loop', desc: 'Repeat while condition equals 1' },
      loop_count: { name: 'LOOP Count', desc: 'Repeat specified number of times' },
      select: { name: 'SELECT Multi-Branch', desc: 'Multiple CASE branches + ELSE' },
      let: { name: 'LET Assign Variable', desc: 'Assign value or expression to variable' },
      sub: { name: 'SUB Definition', desc: 'Define subroutine in Subroutines tab' },
      gosub: { name: 'GOSUB Call Sub', desc: 'Call specified SUB and return' },
      goto: { name: 'GOTO Jump', desc: 'Jump to LABEL in same sequence' },
      return: { name: 'RETURN', desc: 'Return from subroutine' }
    };

    const BLOCK_TITLES_EN = {
      rule_start: '▶ Rule: On Start (Run once from top)',
      rule_event: '⚡ Rule: On Event',
      event_if: '⚡ EventIF Check',
      sub: '🧩 SUB Definition',
      wait: '⏱ WAIT Delay',
      label: '🏷 LABEL',
      print: '📝 PRINT Text',
      input: '⌨ INPUT Prompt',
      clear: '🧽 CLS Clear Screen',
      point: '• PSET Plot Point',
      point_get: '🎨 POINT Get Color',
      rect: '▰ RECT Rectangle',
      circle: '◯ CIRCLE',
      line: '／ LINE',
      screen: '🖥️ SCREEN MODE Screen Settings',
      sprite_register: '🧩 SPRITE REGISTER', sprite_slot: '🧩 SPRITE SLOT', sprite_show: '👾 SPRITE SHOW',
      bg_register: '🧱 BG REGISTER', bg_slot: '🧱 BG TILE SLOT', bg_show: '🌄 BG SHOW',
      button: '🔘 BUTTON',
      textbox: '🔤 TEXTBOX',
      radio: '🔘 RADIO Group',
      checkbox: '☑ CHECKBOX',
      slider: '🎚 SLIDER',
      if: '🔶 IF / ELSE Branch',
      for: '🔁 FOR / NEXT Loop',
      while: '🔄 WHILE Loop',
      loop_count: '🔂 LOOP Count',
      select: '🔀 SELECT Multi-Branch',
      let: '🔢 LET Assign Variable',
      gosub: '📞 GOSUB Call Sub',
      goto: '↪ GOTO Jump',
      return: '↩ RETURN'
    };

    const MATH_DESC_EN = {
      'abs(x)': 'Absolute value',
      'floor(x)': 'Round down',
      'ceil(x)': 'Round up',
      'round(x)': 'Round to nearest',
      'trunc(x)': 'Truncate decimals',
      'sign(x)': 'Sign (-1 / 0 / 1)',
      'min(a, b)': 'Minimum value',
      'max(a, b)': 'Maximum value',
      'clamp(x, min, max)': 'Clamp to range',
      'sqrt(x)': 'Square root',
      'pow(x, y)': 'x to the power of y',
      'sin(x)': 'Sine (rad)',
      'cos(x)': 'Cosine (rad)',
      'tan(x)': 'Tangent (rad)',
      'atan2(y, x)': '2-point angle (rad)',
      'rad(deg)': 'Degrees to radians',
      'deg(rad)': 'Radians to degrees',
      'PI': 'Pi 3.14159...',
      'rand()': 'Random [0, 1)',
      'irand(min, max)': 'Random integer',
      'HEX_R(hex)': 'Red channel from hex int',
      'HEX_G(hex)': 'Green channel from hex int',
      'HEX_B(hex)': 'Blue channel from hex int',
      'RGBHEX(r,g,b)': 'Pack RGB to hex integer',
      'PAL(n)': '256-color palette index (0–255)' 
    };

    const FIELD_LABELS_EN = {
      '色指定': 'Color Mode',
      '色の式': 'Color Expr',
      '色': 'Color',
      '配置': 'Placement',
      '行': 'Row',
      '整列': 'Align',
      'X座標': 'X Pos',
      '幅': 'Width',
      'パネル内Y': 'Canvas Y',
      'イベント種別': 'Event Type',
      '入力タイミング': 'Phase',
      'イベント名': 'Event Name',
      'イベント名変数': 'Event Name to Var',
      'イベント対象': 'Event Target',
      'サブルーチン名': 'Subroutine Name',
      '待機時間(ms)': 'Wait (ms)',
      'ラベル名': 'Label Name',
      '文字': 'Text',
      'サイズ': 'Size',
      '案内': 'Prompt',
      '変数': 'Variable',
      'R格納変数': 'R Var',
      'G格納変数': 'G Var',
      'B格納変数': 'B Var',
      '半径': 'Radius',
      '幅W': 'Width W',
      '高H': 'Height H',
      '中心基準(0=左上/1=中心)': 'Center Mode(0=TL/1=Center)',
      '塗り指定（枠=0 / 塗る=1）': 'Fill (0=Stroke / 1=Fill)',
      '中心X': 'Center X',
      '中心Y': 'Center Y',
      '中心X(cx)': 'Pivot X(cx)',
      '中心Y(cy)': 'Pivot Y(cy)',
      '半径R': 'Radius R',
      '比率X(ex)': 'Ratio X',
      '比率Y(ey)': 'Ratio Y',
      '回転θ(度)': 'Angle θ',
      '太さ': 'Width',
      '表示文字': 'Label',
      'グループ名': 'Group Name',
      '選択肢ラベル(,区切)': 'Option Labels (,)',
      '内部数値(,区切)': 'Option Values (,)',
      '解像度': 'Resolution',
      '表示モード': 'Display Mode',
      'TEXT色': 'Text Color',
      '背景色': 'Background Color',
      'パレット番号': 'Palette Index',
      '最小': 'Minimum',
      '最大': 'Maximum',
      '刻み': 'Step',
      '初期値': 'Initial Value',
      'R': 'R', 'G': 'G', 'B': 'B',
      'ラベル': 'Label',
      'ON値': 'ON Value',
      'OFF値': 'OFF Value',
      '初期': 'Default',
      '最小': 'Min',
      '最大': 'Max',
      '刻み': 'Step',
      '初期値': 'Initial',
      '左辺': 'Left Expr',
      '比較': 'Op',
      '右辺': 'Right Expr',
      '開始': 'Start',
      '終了': 'End',
      '増分': 'Step',
      '条件式(1で真)': 'Condition (1=True)',
      '回数': 'Count',
      '対象式': 'Target Expr',
      '値/式': 'Value/Expr',
      'SUB名': 'SUB Name',
      'LABEL名': 'LABEL Name'
    };

    const SELECT_OPTIONS_EN = {
      'マウス': 'Mouse', 'キーボード': 'Keyboard', 'コントローラー': 'Gamepad', '数値入力': 'Number Input',
      'RGB(変数可)': 'RGB (Vars OK)',
      '式を保持': 'Expression',
      '実行パネルの上': 'Top Strip',
      '実行パネルの下': 'Bottom Strip',
      'パネル内': 'Inside Canvas',
      '1行目': 'Row 1',
      '2行目': 'Row 2',
      '左詰め自動': 'Auto Left',
      '右詰め自動': 'Auto Right',
      '座標': 'X Coord',
      'DOWN（押した時）': 'DOWN (Pressed)',
      'UP（離した時）': 'UP (Released)',
      'すべてのイベント': 'All Events',
      'ボタン押下': 'Button Click',
      'テキスト入力': 'Text Input',
      'ラジオ選択': 'Radio Select',
      'チェック切替': 'Checkbox Toggle',
      'スライダー操作': 'Slider Change',
      'マウス (left/right/middle/wheel)': 'Mouse (left/right/middle/wheel)',
      'キー入力 (A/SHIFT/CTRL/ALT/SPACE/ESC)': 'Key Input (A/SHIFT/CTRL/ALT/SPACE/ESC)',
      'コントローラー (button0-; axis0-)': 'Gamepad (button0-; axis0-)',
      '(すべて)': '(All)',
      'Picker': 'Color Picker',
      '256色パレット': '256-Color Palette',
      '320×240（2倍表示）': '320×240 (2× scale)',
      '640×480': '640×480',
      'TEXTのみ': 'Text Only',
      'TEXT＋グラフィック': 'Text + Graphics',
      'TEXT＋グラフィック＋スプライト': 'Text + Graphics + Sprites',
      '256色パレット': '256-Color Palette',
      '256色レインボーパレット': '256-color rainbow palette',
      'ON': 'ON', 'OFF': 'OFF'
    };

    let basicViewMode = false;

    function t(key) {
      return (I18N_STATIC[currentLang] && I18N_STATIC[currentLang][key]) || I18N_STATIC.ja[key] || key;
    }

    function trFieldLabel(jp) {
      return currentLang === 'en' ? (FIELD_LABELS_EN[jp] || jp) : jp;
    }

    function trOptionText(jp) {
      return currentLang === 'en' ? (SELECT_OPTIONS_EN[jp] || jp) : jp;
    }

    function trFieldValue(value) {
      if (currentLang !== 'en') return value;
      const map = { '数値を入力': 'Enter a number', '文字を入力': 'Enter text' };
      return map[String(value ?? '')] || value;
    }

    function trEventType(value) {
      const map = { mouse: 'Mouse', key: 'Keyboard', gamepad: 'Gamepad', button: 'Button', textbox: 'Text Input', numberinput: 'Number Input', radio: 'Radio', checkbox: 'Checkbox', slider: 'Slider', any: 'All Events' };
      return currentLang === 'en' ? (map[value] || value) : value;
    }

    function applyStaticTranslations() {
      const subEl = document.querySelector('.brand small');
      if (subEl) subEl.textContent = t('subtitle');
      document.getElementById('btnRun').textContent = t('btnRun');
      document.getElementById('btnStop').textContent = t('btnStop');
      document.getElementById('btnClearScreen').textContent = t('btnClearScreen');
      document.getElementById('btnReset').textContent = t('btnReset');
      document.getElementById('btnUndo').textContent = t('btnUndo');
      document.getElementById('btnRedo').textContent = t('btnRedo');
      document.getElementById('btnBasSave').textContent = t('btnBasSave');
      document.getElementById('btnBasLoad').textContent = t('btnBasLoad');
      document.getElementById('btnLanguage').textContent = t('btnLanguage');
      const setLabelText = (id, value, titleKey, ariaKey) => { const el = document.getElementById(id); if (!el) return; const label = el.closest('label'); if (label && label.firstChild && label.firstChild.nodeType === Node.TEXT_NODE) label.firstChild.nodeValue = value + ' '; if (titleKey && label) label.title = t(titleKey); if (ariaKey) el.setAttribute('aria-label', t(ariaKey)); };
      setLabelText('themeMode', t('themeLabel'), null, null);
      setLabelText('autoYieldLevel', t('autoWaitLabel'), 'autoWaitTitle', 'autoWaitAria');
      const theme = document.getElementById('themeMode'); if (theme) { theme.setAttribute('aria-label', t('themeAria')); [...theme.options].forEach((o,i) => o.textContent = [t('themeColor'),t('themeNight'),t('themeMono')][i]); }
      const yieldSel = document.getElementById('autoYieldLevel'); if (yieldSel) { [...yieldSel.options].forEach((o,i) => { o.textContent = i === 0 ? `1 ${t('autoWaitStandard')}` : i === 4 ? `5 ${t('autoWaitFast')}` : String(i+1); }); }
      const setText = (id,key) => { const el=document.getElementById(id); if(el) el.textContent=t(key); };
      setText('btnToggleExecution', mainLayout?.classList.contains('execution-hidden') ? 'toolbarExecutionOff' : 'toolbarExecutionOn');
      setText('btnStorage','storage'); setText('btnBulkBackup','bulkBackup'); setText('btnStorageClose','close');
      setText('btnBackupCancel','backupCancel'); setText('btnBackupImport','backupRestore'); setText('btnBackupExport','backupSave');
      const storageTitle=document.querySelector('#storageModal h3'); if(storageTitle) storageTitle.textContent=t('storageTitle');
      const storageDesc=document.querySelector('#storageModal .modal-box > div:not(.storage-list):not(.storage-toolbar)'); if(storageDesc) storageDesc.textContent=t('storageDesc');
      const backupTitle=document.querySelector('#backupModal h3'); if(backupTitle) backupTitle.textContent=t('backupTitle');
      const backupDesc=document.querySelector('#backupModal p'); if(backupDesc) backupDesc.textContent=t('backupDesc');
      const png=document.getElementById('btnSaveExecutionPng'); if(png){png.title=t('clearExecution');png.setAttribute('aria-label',t('savePng'));}
      const rec=document.getElementById('btnRecordExecution'); if(rec){rec.title=t('startRecording');rec.setAttribute('aria-label',t('startVideo'));}
      const closeExec=document.getElementById('btnCloseExecution'); if(closeExec) closeExec.title=t('closeExecution');

      const panelHeads = document.querySelectorAll('.panel > .panel-head');
      if (panelHeads[0]) {
        const spans = panelHeads[0].querySelectorAll('span');
        if (spans[0]) spans[0].textContent = t('paletteTitle');
        if (spans[1]) spans[1].textContent = t('paletteHint');
      }
      if (panelHeads[2]) {
        const spans = panelHeads[2].querySelectorAll('span');
        if (spans[0]) spans[0].textContent = t('execResultTitle');
      }

      tabMain.textContent = t('tabMain');
      tabSub.textContent = t('tabSub');
      document.getElementById('btnBasicView').textContent = basicViewMode ? t('btnBasicViewBlock') : t('btnBasicViewCode');

      document.getElementById('modalCancelBtn').textContent = t('modalCancel');
      document.getElementById('modalOkBtn').textContent = t('modalOk');
      document.getElementById('modalInputEl').placeholder = t('modalPlaceholder');

      const copyBtn = blockContextMenuEl.querySelector('[data-menu-act="copy"]');
      const cutBtn = blockContextMenuEl.querySelector('[data-menu-act="cut"]');
      const pasteBtn = blockContextMenuEl.querySelector('[data-menu-act="paste"]');
      if (copyBtn) copyBtn.textContent = t('ctxCopy');
      if (cutBtn) cutBtn.textContent = t('ctxCut');
      if (pasteBtn) pasteBtn.textContent = t('ctxPaste');

      if (execStatusEl.textContent === '待機中' || execStatusEl.textContent === 'Idle') {
        execStatusEl.textContent = t('statusIdle');
      } else if (execStatusEl.textContent === 'イベント待機中' || execStatusEl.textContent === 'Waiting for Events') {
        execStatusEl.textContent = t('statusEventWait');
      } else if (execStatusEl.textContent === '完了' || execStatusEl.textContent === 'Completed') {
        execStatusEl.textContent = t('statusDone');
      } else if (execStatusEl.textContent === '停止' || execStatusEl.textContent === 'Stopped') {
        execStatusEl.textContent = t('statusStopped');
      }

      let langStyleEl = document.getElementById('dynamicLangStyle');
      if (!langStyleEl) {
        langStyleEl = document.createElement('style');
        langStyleEl.id = 'dynamicLangStyle';
        document.head.appendChild(langStyleEl);
      }
      langStyleEl.textContent = `.nested-dropzone:empty::after { content: "${t('dropHere')}"; }`;
    }

    // =========================================================
