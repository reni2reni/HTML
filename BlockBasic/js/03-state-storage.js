// アプリ状態・Undo/Redo・基本保存
    // 2. Application State & Undo/Redo Stack
    // =========================================================
    let idCounter = 1;
    let openCatId = 'general';
    let wsMode = 'main';
    let setupCollapsed = false;
    let setupVars = [];
    let program = [];
    let subroutines = [];

    const undoHistory = [];
    const redoHistory = [];
    let editStartSnapshot = null;

    let focusedTextInput = null;
    let selectedBlockId = null;
    let selectedSlot = null;
    let blockClipboard = null;
    let contextBlockId = null;
    let runSessionId = 0;

    const autoYieldLevelEl = document.getElementById('autoYieldLevel');
    try {
      const savedYieldLevel = Number(localStorage.getItem('Block_basic_auto_yield_level'));
      if (savedYieldLevel >= 1 && savedYieldLevel <= 5) autoYieldLevelEl.value = String(savedYieldLevel);
    } catch (e) { }
    autoYieldLevelEl.addEventListener('change', () => {
      try { localStorage.setItem('Block_basic_auto_yield_level', autoYieldLevelEl.value); } catch (e) { }
    });

    function getAutoYieldInterval(baseInterval) {
      const level = Math.max(1, Math.min(5, Number(autoYieldLevelEl.value) || 1));
      const multipliers = [1, 4, 16, 64, 128];
      return baseInterval * multipliers[level - 1];
    }

    const paletteListEl = document.getElementById('paletteList');

    // 配色モードは次回起動時にも維持
    const themeModeEl = document.getElementById('themeMode');
    function applyThemeMode(mode) {
      const valid = ['color', 'night', 'mono'].includes(mode) ? mode : 'color';
      document.body.dataset.theme = valid;
      if (themeModeEl) themeModeEl.value = valid;
      try { localStorage.setItem('blockBasicThemeMode', valid); } catch (_) {}
    }
    let initialTheme = 'color';
    try { initialTheme = localStorage.getItem('blockBasicThemeMode') || 'color'; } catch (_) {}
    applyThemeMode(initialTheme);
    themeModeEl?.addEventListener('change', () => applyThemeMode(themeModeEl.value));
    const wsBodyEl = document.getElementById('wsBody');
    const dragGhostEl = document.getElementById('dragGhost');
    const topUiStripEl = document.getElementById('topUiStrip');
    const bottomUiStripEl = document.getElementById('bottomUiStrip');
    const canvasUiOverlayEl = document.getElementById('canvasUiOverlay');
    const mainCanvasEl = document.getElementById('mainCanvas');
    const ctx = mainCanvasEl.getContext('2d');
    let activeDrawCtx = ctx;
    let activeSpriteDrawing = false;
    let screenSpritesEnabled = false;
    // スプライト画面は裏Canvasへ描画し、表Canvasへ約60Hzで転送する
    const screenBackCanvas = document.createElement('canvas');
    screenBackCanvas.width = mainCanvasEl.width;
    screenBackCanvas.height = mainCanvasEl.height;
    const screenBackCtx = screenBackCanvas.getContext('2d');
    screenBackCtx.imageSmoothingEnabled = false;
    let screenRefreshRaf = 0;
    let screenRefreshLastTime = 0;
    let screenRefreshRunning = false;
    let screenBackDirty = false;
    // ROBON方式を参考に、1フレーム分のスプライトを保持して毎フレーム描き直す
    let screenScale = 1;
    let screenSpriteInstances = [];
    let screenSpriteFrameOpen = false;

    function markScreenDirty() {
      if (activeDrawCtx === screenBackCtx) screenBackDirty = true;
    }
    let spriteSizePixels = 8;
    let spriteAtlasCanvas = document.createElement('canvas');
    spriteAtlasCanvas.width = 256; spriteAtlasCanvas.height = 8;
    let spriteAtlasCtx = spriteAtlasCanvas.getContext('2d');
    let spriteRegistry = new Map();
    let bgAtlasCanvas = document.createElement('canvas'); bgAtlasCanvas.width = 256; bgAtlasCanvas.height = 8;
    let bgAtlasCtx = bgAtlasCanvas.getContext('2d');
    let bgRegistry = new Map();
    let screenBgInstances = [];
    let screenBgFrameOpen = false;
    function resetSpriteAtlas(size = spriteSizePixels) {
        spriteSizePixels = size === 16 ? 16 : 8;
        spriteAtlasCanvas = document.createElement('canvas');
        spriteAtlasCanvas.width = 256;
        spriteAtlasCanvas.height = spriteSizePixels;
        spriteAtlasCtx = spriteAtlasCanvas.getContext('2d');
        spriteRegistry = new Map();
        bgAtlasCanvas = document.createElement('canvas');
        bgAtlasCanvas.width = 256;
        bgAtlasCanvas.height = spriteSizePixels;
        bgAtlasCtx = bgAtlasCanvas.getContext('2d');
        bgRegistry = new Map();

        // ★保存・読み込み済みの画像があれば即座に再適用して復元
        if (typeof restoreCachedCustomAtlas === 'function') {
          restoreCachedCustomAtlas();
        }
      }
    function ensureSpriteAtlasRow(row) { const h = (row + 1) * spriteSizePixels; if (spriteAtlasCanvas.height < h) { const old = spriteAtlasCanvas; const next = document.createElement('canvas'); next.width = 256; next.height = h; next.getContext('2d').drawImage(old, 0, 0); spriteAtlasCanvas = next; spriteAtlasCtx = next.getContext('2d'); } }
    function ensureBgAtlasRow(row) { const h = (row + 1) * spriteSizePixels; if (bgAtlasCanvas.height < h) { const old = bgAtlasCanvas; const next = document.createElement('canvas'); next.width = 256; next.height = h; next.getContext('2d').drawImage(old, 0, 0); bgAtlasCanvas = next; bgAtlasCtx = next.getContext('2d'); } }
    const execStatusEl = document.getElementById('execStatus');
    const blockCounterEl = document.getElementById('blockCounter');
    const btnRun = document.getElementById('btnRun');
    const btnStop = document.getElementById('btnStop');
    const btnUndo = document.getElementById('btnUndo');
    const btnRedo = document.getElementById('btnRedo');
    const btnToggleAllSummary = document.getElementById('btnToggleAllSummary');
    const tabMain = document.getElementById('tabMain');
    const tabSub = document.getElementById('tabSub');
    const blockContextMenuEl = document.getElementById('blockContextMenu');

    // BASICコードを本体としてブラウザ内ストレージに複数保存する。
    const LAST_PROGRAM_KEY = 'blockbasic.lastProgram.v2';
    const PROGRAM_STORAGE_KEY = 'blockbasic.programStorage.txt.v1';
    const ACTIVE_PROGRAM_KEY = 'blockbasic.activeProgramId.v1';
    let activeProgramId = null;

    function snapshotState() {
      return JSON.stringify({ setupCollapsed, setupVars, program, subroutines });
    }

    function readStoredPrograms() {
      try {
        const raw = localStorage.getItem(PROGRAM_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter(x => x && typeof x.code === 'string') : [];
      } catch (e) { console.warn('ストレージを読み込めません。', e); return []; }
    }

    function writeStoredPrograms(items) {
      try {
        localStorage.setItem(PROGRAM_STORAGE_KEY, JSON.stringify(items));
        return true;
      } catch (e) {
        alert('ブラウザ内ストレージに保存できませんでした。容量不足の可能性があります。一括バックアップを作成してください。');
        console.warn(e);
        return false;
      }
    }

    function makeProgramId() {
      return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    }

    function suggestedProgramName() {
      const start = (program || []).find(b => b.type === 'rule_start');
      const base = String(start?.name || '').trim();
      return base && base.toUpperCase() !== 'START' ? base : 'プログラム';
    }

    function saveProgramForNextLaunch() {
      const code = buildBasicCode();
      const now = new Date().toISOString();
      const items = readStoredPrograms();
      let item = items.find(x => x.id === activeProgramId);
      if (!item) {
        item = { id: makeProgramId(), name: suggestedProgramName(), createdAt: now, updatedAt: now, code };
        items.push(item);
        activeProgramId = item.id;
      } else {
        item.code = code;
        item.updatedAt = now;
        if (!item.name) item.name = suggestedProgramName();
      }
      if (writeStoredPrograms(items)) {
        try {
          localStorage.setItem(ACTIVE_PROGRAM_KEY, activeProgramId);
          localStorage.setItem(LAST_PROGRAM_KEY, JSON.stringify({ activeId: activeProgramId, code }));
        } catch (e) { console.warn('起動時復元情報を保存できません。', e); }
      }
    }

    function loadProgramCode(code) {
      const parsed = parseBasicToBlocks(String(code || ''));
      if (!parsed || !parsed.__structured) throw new Error('BASICコードを読み込めませんでした。');
      setupCollapsed = false;
      program = parsed.program || [];
      subroutines = parsed.subroutines || [];
      reindexTreeIds(program);
      reindexTreeIds(subroutines);
      undoHistory.length = 0;
      redoHistory.length = 0;
      wsMode = 'main';
      if (basicViewMode) toggleBasicView();
      renderAll();
    }

    // 起動時は最後に実行したBASICプログラムを復元する。
    function restoreLastProgram() {
      try {
        const raw = localStorage.getItem(LAST_PROGRAM_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved && typeof saved.code === 'string') {
            loadProgramCode(saved.code);
            activeProgramId = saved.activeId || null;
            return true;
          }
        }
        // 旧版のJSON形式から一度だけ移行
        const legacy = localStorage.getItem('blockbasic.lastProgram.v1');
        if (legacy) {
          const old = JSON.parse(legacy);
          if (old && Array.isArray(old.program)) {
            setupCollapsed = !!old.setupCollapsed;
            setupVars = Array.isArray(old.setupVars) ? old.setupVars : [];
            program = old.program;
            subroutines = Array.isArray(old.subroutines) ? old.subroutines : [];
            reindexTreeIds(program); reindexTreeIds(subroutines);
            activeProgramId = null;
            // 旧版の実行時保存データをBASICコード形式の保管庫へ移行する。
            saveProgramForNextLaunch();
            try { localStorage.removeItem('blockbasic.lastProgram.v1'); } catch (_) {}
            return true;
          }
        }
        const id = localStorage.getItem(ACTIVE_PROGRAM_KEY);
        const item = readStoredPrograms().find(x => x.id === id);
        if (item) { loadProgramCode(item.code); activeProgramId = item.id; return true; }
      } catch (e) { console.warn('前回プログラムを復元できませんでした。', e); }
      return false;
    }

    function formatStorageDate(value) {
      try { return new Date(value).toLocaleString(); } catch (_) { return ''; }
    }

    function renderStorageList() {
      const root = document.getElementById('storageList');
      const items = readStoredPrograms().sort((a,b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
      root.replaceChildren();
      if (!items.length) {
        const empty = document.createElement('div'); empty.className = 'storage-empty'; empty.textContent = t('storageEmpty'); root.appendChild(empty); return;
      }
      for (const item of items) {
        const row = document.createElement('div'); row.className = 'storage-item';
        const info = document.createElement('div');
        const title = document.createElement('div'); title.className = 'storage-item-title'; title.textContent = item.name || t('storageUnnamed');
        const meta = document.createElement('div'); meta.className = 'storage-item-meta'; meta.textContent = `${t('storageUpdated')}${formatStorageDate(item.updatedAt)} · ${item.code.split(/\r?\n/).length}${t('storageLines')}`;
        info.append(title, meta);
        const actions = document.createElement('div'); actions.className = 'storage-item-actions';
        const load = document.createElement('button'); load.textContent = t('storageLoad'); load.addEventListener('click', () => {
          if (!window.confirm(`“${item.name || t('storageUnnamed')}”${t('storageLoadConfirm')}`)) return;
          try {
            loadProgramCode(item.code); activeProgramId = item.id;
            localStorage.setItem(ACTIVE_PROGRAM_KEY, item.id);
            localStorage.setItem(LAST_PROGRAM_KEY, JSON.stringify({ activeId: item.id, code: item.code }));
            document.getElementById('storageModal').style.display = 'none';
          } catch (e) { alert(t('storageLoadError') + e.message); }
        });
        const rename = document.createElement('button'); rename.textContent = t('storageRename'); rename.addEventListener('click', () => {
          const name = prompt(t('storagePrompt'), item.name || '');
          if (name === null || !name.trim()) return;
          const all = readStoredPrograms(); const target = all.find(x => x.id === item.id);
          if (target) { target.name = name.trim(); target.updatedAt = new Date().toISOString(); writeStoredPrograms(all); renderStorageList(); }
        });
        const del = document.createElement('button'); del.textContent = t('storageDelete'); del.addEventListener('click', () => {
          if (!confirm(`“${item.name || t('storageUnnamed')}”${t('storageDeleteConfirm')}`)) return;
          writeStoredPrograms(readStoredPrograms().filter(x => x.id !== item.id));
          const last = (() => { try { return JSON.parse(localStorage.getItem(LAST_PROGRAM_KEY) || 'null'); } catch (_) { return null; } })();
          if (activeProgramId === item.id || last?.activeId === item.id) {
            activeProgramId = null;
            localStorage.removeItem(ACTIVE_PROGRAM_KEY);
            localStorage.removeItem(LAST_PROGRAM_KEY);
          }
          renderStorageList();
        });
        actions.append(load, rename, del); row.append(info, actions); root.appendChild(row);
      }
    }

    function openStorageModal() { renderStorageList(); document.getElementById('storageModal').style.display = 'flex'; }

    // 複数プログラムを、BASICコード主体のプレーンテキスト(.TXT)としてまとめる。
    // REMコメント形式の管理行なので、バックアップ内容もテキストエディタで確認できる。
    function encodeBackupText(items) {
      const out = [
        'REM === BLOCKBASIC TEXT BACKUP V1 ===',
        'REM このファイルは複数のBASICプログラムを格納したテキストバックアップです。',
        ''
      ];
      for (const item of items) {
        out.push(`REM @BB-PROGRAM ${encodeURIComponent(String(item.id || makeProgramId()))}`);
        out.push(`REM @BB-NAME ${encodeURIComponent(String(item.name || t('storageUnnamed')))}`);
        out.push(`REM @BB-CREATED ${encodeURIComponent(String(item.createdAt || item.updatedAt || ''))}`);
        out.push(`REM @BB-UPDATED ${encodeURIComponent(String(item.updatedAt || ''))}`);
        out.push(String(item.code || '').replace(/\s+$/, ''));
        out.push('REM @BB-END');
        out.push('');
      }
      return out.join('\r\n');
    }

    function decodeBackupText(text) {
      const source = String(text || '').replace(/^\uFEFF/, '');
      if (!/^REM === BLOCKBASIC TEXT BACKUP V1 ===/i.test(source.trimStart())) return null;
      const lines = source.split(/\r?\n/);
      const result = [];
      let current = null;
      let code = [];
      const decode = value => { try { return decodeURIComponent(value || ''); } catch (_) { return value || ''; } };
      for (const line of lines) {
        let m;
        if ((m = line.match(/^REM @BB-PROGRAM\s+(.+)$/i))) {
          if (current) throw new Error('バックアップの構造が正しくありません。');
          current = { id: decode(m[1]), name: '名称未設定', createdAt: '', updatedAt: '' };
          code = [];
        } else if (current && (m = line.match(/^REM @BB-NAME\s*(.*)$/i))) {
          current.name = decode(m[1]);
        } else if (current && (m = line.match(/^REM @BB-CREATED\s*(.*)$/i))) {
          current.createdAt = decode(m[1]);
        } else if (current && (m = line.match(/^REM @BB-UPDATED\s*(.*)$/i))) {
          current.updatedAt = decode(m[1]);
        } else if (current && /^REM @BB-END\s*$/i.test(line)) {
          const programCode = code.join('\n').replace(/\s+$/, '');
          if (programCode) result.push({ ...current, code: programCode });
          current = null;
          code = [];
        } else if (current) {
          code.push(line);
        }
      }
      if (current) throw new Error('バックアップの終端が見つかりません。');
      if (!result.length) throw new Error('バックアップ内にプログラムがありません。');
      return result;
    }

    function exportProgramBackup() {
      // 手動バックアップ時点の編集中プログラムも保管庫へ反映してから一括出力する。
      saveProgramForNextLaunch();
      const items = readStoredPrograms();
      if (!items.length) { alert('バックアップするプログラムがありません。'); return; }
      const text = encodeBackupText(items);
      const blob = new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `BlockBasic_backup_${new Date().toISOString().slice(0,10)}.TXT`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function importProgramBackup(file) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '');
          const textPrograms = decodeBackupText(text);
          if (!textPrograms) throw new Error('TXT形式のバックアップファイルを選択してください。');
          const incoming = textPrograms;
          const all = readStoredPrograms(); const byId = new Map(all.map(x => [x.id, x])); let count = 0;
          for (const x of incoming) {
            if (!x || typeof x.code !== 'string' || !x.code.trim()) continue;
            const id = typeof x.id === 'string' && x.id ? x.id : makeProgramId();
            byId.set(id, { id, name: String(x.name || '名称未設定'), createdAt: x.createdAt || new Date().toISOString(), updatedAt: x.updatedAt || new Date().toISOString(), code: x.code });
            count++;
          }
          if (!writeStoredPrograms(Array.from(byId.values()))) return;
          alert(`${count}件のプログラムをバックアップから取り込みました。`);
          renderStorageList();
        } catch (e) { alert('バックアップを読み込めませんでした：' + e.message); }
      };
      reader.readAsText(file);
    }

    function applySnapshot(rawJson) {
      try {
        const parsed = JSON.parse(rawJson);
        setupCollapsed = Boolean(parsed.setupCollapsed);
        setupVars = Array.isArray(parsed.setupVars) ? parsed.setupVars : [];
        program = Array.isArray(parsed.program) ? parsed.program : [];
        subroutines = Array.isArray(parsed.subroutines) ? parsed.subroutines : [];
        reindexTreeIds(program);
        reindexTreeIds(subroutines);
        renderAll();
      } catch (e) {
      }
    }

    function recordUndo(beforeJson) {
      if (!beforeJson) return;
      if (undoHistory.length > 0 && undoHistory[undoHistory.length - 1] === beforeJson) return;
      undoHistory.push(beforeJson);
      if (undoHistory.length > 100) undoHistory.shift();
      redoHistory.length = 0;
      refreshHistoryButtons();
    }

    function mutateWithUndo(fn) {
      const before = snapshotState();
      fn();
      const after = snapshotState();
      if (before !== after) {
        recordUndo(before);
      }
    }

    function doUndo() {
      if (undoHistory.length === 0) return;
      const now = snapshotState();
      const prev = undoHistory.pop();
      redoHistory.push(now);
      applySnapshot(prev);
      refreshHistoryButtons();
    }

    function doRedo() {
      if (redoHistory.length === 0) return;
      const now = snapshotState();
      const next = redoHistory.pop();
      undoHistory.push(now);
      applySnapshot(next);
      refreshHistoryButtons();
    }

    function refreshHistoryButtons() {
      btnUndo.disabled = undoHistory.length === 0;
      btnRedo.disabled = redoHistory.length === 0;
    }

    // =========================================================
