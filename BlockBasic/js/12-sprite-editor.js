// スプライトキャラクターエディタ
// SPEDIT キャラクターエディタ統合（登録スプライト一覧の右クリック）
// =========================================================
const bbSpriteCharEditorModalEl = document.getElementById('bbSpriteCharEditorModal');
const bbChrEditorTitleEl = document.getElementById('chrEditorTitle');
const bbChrCanvasGridEl = document.getElementById('chrCanvasGrid');
const bbChrPaletteGridEl = document.getElementById('chrPaletteGrid');
const bbChrSelectedColorLabelEl = document.getElementById('chrSelectedColorLabel');
const bbChrActiveSwatchEl = document.getElementById('chrActiveSwatch');
const bbChrNeighborPreview = document.getElementById('chrNeighborPreview');

  let bbChrEditState = {
    imageType: 'sprite', spriteNo: 0, size: 8, grid: [], colorIdx: 1,
    tool: 'pen', drawing: false, paintBtn: 0, start: null, selection: null,
    clipboard: null, lang: 'ja', undoStack: [], redoStack: []
  };

  function bbChrUpdateHistoryButtons() {
    const u = document.getElementById('btnChrUndo'), r = document.getElementById('btnChrRedo');
    if (u) u.disabled = bbChrEditState.undoStack.length === 0;
    if (r) r.disabled = bbChrEditState.redoStack.length === 0;
  }
  function bbChrPushUndo() {
    const st = bbChrEditState;
    st.undoStack.push(st.grid.map(row => row.slice()));
    if (st.undoStack.length > 50) st.undoStack.shift();
    st.redoStack = [];
    bbChrUpdateHistoryButtons();
  }
  function bbChrUndo() {
    const st = bbChrEditState;
    if (!st.undoStack.length) return;
    st.redoStack.push(st.grid.map(row => row.slice()));
    st.grid = st.undoStack.pop();
    st.selection = null;
    bbChrRenderCanvas();
    bbChrUpdateHistoryButtons();
  }
  function bbChrRedo() {
    const st = bbChrEditState;
    if (!st.redoStack.length) return;
    st.undoStack.push(st.grid.map(row => row.slice()));
    st.grid = st.redoStack.pop();
    st.selection = null;
    bbChrRenderCanvas();
    bbChrUpdateHistoryButtons();
  }

  function bbChrEmptyGrid(size) { return Array.from({ length: size }, () => Array(size).fill(0)); }
  function bbChrNearestPalette(r, g, b) {
    let best = 0, distBest = Infinity;
    for (let i = 0; i < 256; i++) {
      const hex = BMP_PALETTE[i], pr = parseInt(hex.slice(1, 3), 16), pg = parseInt(hex.slice(3, 5), 16), pb = parseInt(hex.slice(5, 7), 16);
      const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
      if (d < distBest) { distBest = d; best = i; if (d === 0) break; }
    }
    return best;
  }
  function bbChrReadSprite(no, size, imageType = 'sprite') {
    const registry = imageType === 'bg' ? bgRegistry : spriteRegistry;
    const atlas = imageType === 'bg' ? bgAtlasCanvas : spriteAtlasCanvas;
    const pos = registry.get(no), grid = bbChrEmptyGrid(size);
    if (!pos) return grid;
    const ctx = atlas.getContext('2d');
    const data = ctx.getImageData(pos.x, pos.y, size, size).data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      grid[y][x] = (data[i + 3] === 0) ? 0 : bbChrNearestPalette(data[i], data[i + 1], data[i + 2]);
    }
    return grid;
  }
  function bbChrDrawPreview(canvas) {
    const size = bbChrEditState.size;
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++)for (let x = 0; x < size; x++) {
      const n = bbChrEditState.grid[y][x], i = (y * size + x) * 4;
      if (n === 0) { img.data[i + 3] = 0; } else {
        const h = BMP_PALETTE[n]; img.data[i] = parseInt(h.slice(1, 3), 16); img.data[i + 1] = parseInt(h.slice(3, 5), 16); img.data[i + 2] = parseInt(h.slice(5, 7), 16); img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function bbChrUpdatePreviews() { bbChrDrawNeighborPreview(); }
  function bbChrDrawNeighborPreview() {
    const st = bbChrEditState, atlas = st.imageType === 'bg' ? bgAtlasCanvas : spriteAtlasCanvas;
    const registry = st.imageType === 'bg' ? bgRegistry : spriteRegistry;
    const pos = registry.get(st.spriteNo) || { x: 0, y: 0 };
    const size = st.size, canvas = bbChrNeighborPreview, ctx = canvas.getContext('2d');
    canvas.width = size * 3; canvas.height = size * 3;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    const sx = pos.x - size, sy = pos.y - size;

    for (let ry = 0; ry < 3; ry++)for (let rx = 0; rx < 3; rx++) {
      const dx = rx * size, dy = ry * size, ax = sx + rx * size, ay = sy + ry * size;
      if (rx === 1 && ry === 1) continue;
      if (ax >= 0 && ay >= 0 && ax + size <= atlas.width && ay + size <= atlas.height)
        ctx.drawImage(atlas, ax, ay, size, size, dx, dy, size, size);
      else ctx.clearRect(dx, dy, size, size);
    }

    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++)for (let x = 0; x < size; x++) {
      const n = st.grid[y][x], i = (y * size + x) * 4;
      if (n === 0) { img.data[i + 3] = 0; }
      else {
        const color = BMP_PALETTE[n];
        img.data[i] = parseInt(color.slice(1, 3), 16);
        img.data[i + 1] = parseInt(color.slice(3, 5), 16);
        img.data[i + 2] = parseInt(color.slice(5, 7), 16);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, size, size);

    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.65;
    ctx.strokeRect(size + 0.35, size + 0.35, size - 0.7, size - 0.7);
    ctx.restore();

    canvas.style.width = (size * 9) + 'px';
    canvas.style.height = (size * 9) + 'px';
  }
  function bbChrCommitWorkingChip() {
    const st = bbChrEditState, isSprite = st.imageType === 'sprite';
    let atlas = isSprite ? spriteAtlasCanvas : bgAtlasCanvas;
    const registry = isSprite ? spriteRegistry : bgRegistry;
    const size = st.size;
    let pos = registry.get(st.spriteNo);
    if (!pos) {
      const cols = Math.max(1, Math.floor(atlas.width / size));
      pos = { x: (st.spriteNo % cols) * size, y: Math.floor(st.spriteNo / cols) * size };
      registry.set(st.spriteNo, { x: pos.x, y: pos.y });
    }
    if (atlas.height < pos.y + size) {
      const expanded = document.createElement('canvas');
      expanded.width = Math.max(atlas.width, pos.x + size);
      expanded.height = pos.y + size;
      expanded.getContext('2d').drawImage(atlas, 0, 0);
      if (isSprite) { spriteAtlasCanvas = expanded; spriteAtlasCtx = expanded.getContext('2d'); }
      else { bgAtlasCanvas = expanded; bgAtlasCtx = expanded.getContext('2d'); }
      atlas = expanded;
    }
    const ctx = atlas.getContext('2d'), img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++)for (let x = 0; x < size; x++) {
      const n = st.grid[y][x], i = (y * size + x) * 4;
      if (n === 0) img.data[i + 3] = 0;
      else {
        const color = BMP_PALETTE[n];
        img.data[i] = parseInt(color.slice(1, 3), 16);
        img.data[i + 1] = parseInt(color.slice(3, 5), 16);
        img.data[i + 2] = parseInt(color.slice(5, 7), 16);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, pos.x, pos.y);
  }
  function bbChrSelectNeighborAt(clientX, clientY) {
    const st = bbChrEditState, canvas = bbChrNeighborPreview;
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * canvas.width / rect.width;
    const py = (clientY - rect.top) * canvas.height / rect.height;
    const rx = Math.floor(px / st.size), ry = Math.floor(py / st.size);
    if (rx < 0 || ry < 0 || rx > 2 || ry > 2) return;
    const currentAtlas = st.imageType === 'bg' ? bgAtlasCanvas : spriteAtlasCanvas;
    const currentRegistry = st.imageType === 'bg' ? bgRegistry : spriteRegistry;
    const currentPos = currentRegistry.get(st.spriteNo) || { x: 0, y: 0 };
    const targetX = currentPos.x + (rx - 1) * st.size;
    const targetY = currentPos.y + (ry - 1) * st.size;
    if (targetX < 0 || targetY < 0 || targetX + st.size > currentAtlas.width || targetY + st.size > currentAtlas.height) return;

    bbChrCommitWorkingChip();
    const registry = st.imageType === 'bg' ? bgRegistry : spriteRegistry;
    let targetNo = null;
    for (const [no, p] of registry.entries()) {
      if (p.x === targetX && p.y === targetY) { targetNo = no; break; }
    }
    if (targetNo === null) {
      const cols = Math.max(1, Math.floor(currentAtlas.width / st.size));
      targetNo = Math.floor(targetY / st.size) * cols + Math.floor(targetX / st.size);
      registry.set(targetNo, { x: targetX, y: targetY });
    }
    if (targetNo === st.spriteNo) return;

    st.spriteNo = targetNo;
    st.grid = bbChrReadSprite(targetNo, st.size, st.imageType);
    st.selection = null;
    st.drawing = false;
    st.start = null;
    st.undoStack = [];
    st.redoStack = [];
    bbChrUpdateHistoryButtons();
    const isSprite = st.imageType === 'sprite';
    bbChrEditorTitleEl.textContent = `${isSprite ? '👾 Sprite' : '🌄 BG'} No.${targetNo} ${st.lang === 'en' ? 'Editor' : '編集'} (${st.size}×${st.size})`;
    bbChrRenderCanvas();
    bbChrApplyLanguage();
  }
  bbChrNeighborPreview.addEventListener('click', e => bbChrSelectNeighborAt(e.clientX, e.clientY));
  bbChrNeighborPreview.style.cursor = 'pointer';
  bbChrNeighborPreview.title = '周囲のチップをクリックして編集対象を切り替え';
  function bbChrUpdateColor() {
    const n = bbChrEditState.colorIdx;
    bbChrSelectedColorLabelEl.textContent = n === 0 ? (bbChrEditState.lang === 'en' ? 'No.0 (Transparent)' : 'No.0 (透明)') : `No.${n} (${BMP_PALETTE[n]})`;
    bbChrActiveSwatchEl.style.backgroundColor = n === 0 ? 'transparent' : BMP_PALETTE[n];
  }
  function bbChrSetTool(tool) {
    bbChrEditState.tool = tool;
    document.querySelectorAll('#chrToolBar [data-chr-tool]').forEach(b => b.classList.toggle('active', b.dataset.chrTool === tool));
  }
  function bbChrRenderPalette() {
    bbChrPaletteGridEl.innerHTML = '';
    BMP_PALETTE.forEach((hex, n) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chr-pal-swatch' + (bbChrEditState.colorIdx === n ? ' active' : '');
      b.style.backgroundColor = n === 0 ? 'transparent' : hex; b.title = n === 0 ? 'No.0 (透明)' : `No.${n} (${hex})`;
      b.addEventListener('click', () => { bbChrEditState.colorIdx = n; if (bbChrEditState.tool === 'eraser' && n !== 0) bbChrSetTool('pen'); bbChrUpdateColor(); bbChrRenderPalette(); });
      bbChrPaletteGridEl.appendChild(b);
    });
  }
  function bbChrFill(x, y, next) {
    const g = bbChrEditState.grid, size = bbChrEditState.size, target = g[y][x]; if (target === next) return;
    const stack = [[x, y]], seen = new Set();
    while (stack.length) {
      const [a, b] = stack.pop(); if (a < 0 || b < 0 || a >= size || b >= size) continue;
      const k = a + ',' + b; if (seen.has(k)) continue; seen.add(k); if (g[b][a] !== target) continue;
      g[b][a] = next; stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
  }
  function bbChrSetPixel(x, y, color) { const st = bbChrEditState; if (x >= 0 && y >= 0 && x < st.size && y < st.size) st.grid[y][x] = color; }
  function bbChrDrawShape(tool, x0, y0, x1, y1, color) {
    const st = bbChrEditState, dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1; let err = dx + dy, x = x0, y = y0;
    if (tool === 'line') { while (true) { bbChrSetPixel(x, y, color); if (x === x1 && y === y1) break; const e = 2 * err; if (e >= dy) { err += dy; x += sx; } if (e <= dx) { err += dx; y += sy; } } }
    else { const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1); for (let yy = ya; yy <= yb; yy++)for (let xx = xa; xx <= xb; xx++)if (tool === 'boxfill' || xx === xa || xx === xb || yy === ya || yy === yb) bbChrSetPixel(xx, yy, color); }
  }
  function bbChrPaint(x, y, right = false) {
    const st = bbChrEditState; if (x < 0 || y < 0 || x >= st.size || y >= st.size) return;
    if (right) { st.colorIdx = st.grid[y][x]; bbChrUpdateColor(); bbChrRenderPalette(); return; }
    if (st.tool === 'eraser') { st.grid[y][x] = 0; bbChrRenderCanvas(); return; }
    if (st.tool === 'fill') { bbChrFill(x, y, st.colorIdx); bbChrRenderCanvas(); return; }
    if (st.tool === 'paste' && st.clipboard) {
      bbChrPushUndo();
      const c = st.clipboard;
      for (let yy = 0; yy < c.length; yy++)for (let xx = 0; xx < c[yy].length; xx++)bbChrSetPixel(x + xx, y + yy, c[yy][xx]);
      st.selection = { x1: x, y1: y, x2: Math.min(st.size - 1, x + c[0].length - 1), y2: Math.min(st.size - 1, y + c.length - 1) };
      st.tool = 'select'; bbChrSetTool('select'); bbChrRenderCanvas(); return;
    }
    if (['line', 'box', 'boxfill'].includes(st.tool)) { if (st.start) { st.grid = st.start.base.map(r => r.slice()); bbChrDrawShape(st.tool, st.start.x, st.start.y, x, y, st.colorIdx); } bbChrRenderCanvas(); return; }
    if (st.tool === 'select') { if (st.start) { st.selection = { x1: Math.min(st.start.x, x), y1: Math.min(st.start.y, y), x2: Math.max(st.start.x, x), y2: Math.max(st.start.y, y) }; } bbChrRenderCanvas(); return; }
    st.grid[y][x] = st.colorIdx; bbChrRenderCanvas();
  }
  function bbChrRenderCanvas() {
    const { size, grid, selection } = bbChrEditState; bbChrCanvasGridEl.style.gridTemplateColumns = `repeat(${size},1fr)`; bbChrCanvasGridEl.style.gridTemplateRows = `repeat(${size},1fr)`; bbChrCanvasGridEl.innerHTML = '';
    for (let y = 0; y < size; y++)for (let x = 0; x < size; x++) {
      const px = document.createElement('div'); px.className = 'chr-pixel'; if (selection && x >= selection.x1 && x <= selection.x2 && y >= selection.y1 && y <= selection.y2) px.classList.add('selected'); px.style.backgroundColor = grid[y][x] === 0 ? 'transparent' : BMP_PALETTE[grid[y][x]];
      px.addEventListener('mousedown', e => {
        e.preventDefault();
        if (e.button === 2) { bbChrPaint(x, y, true); return; }
        const st = bbChrEditState;
        if (st.tool !== 'select' && st.tool !== 'paste') {
          bbChrPushUndo();
        }
        st.drawing = true; st.paintBtn = e.button; st.start = { x, y, base: st.grid.map(r => r.slice()) };
        if (st.tool === 'select') st.selection = { x1: x, y1: y, x2: x, y2: y };
        bbChrPaint(x, y, false);
      });
      px.addEventListener('mouseenter', () => {
        const st = bbChrEditState;
        if (st.tool === 'paste' && st.clipboard && !st.drawing) {
          const w = st.clipboard[0].length, h = st.clipboard.length;
          st.selection = { x1: x, y1: y, x2: Math.min(size - 1, x + w - 1), y2: Math.min(size - 1, y + h - 1) };
          bbChrCanvasGridEl.querySelectorAll('.chr-pixel').forEach((el, i) => {
            const xx = i % size, yy = Math.floor(i / size);
            el.classList.toggle('selected', xx >= st.selection.x1 && xx <= st.selection.x2 && yy >= st.selection.y1 && yy <= st.selection.y2);
          });
        }
        if (st.drawing) bbChrPaint(x, y, false);
      }); px.addEventListener('contextmenu', e => e.preventDefault()); bbChrCanvasGridEl.appendChild(px);
    }
    bbChrUpdatePreviews();
  }
  function bbChrCopy(cut = false) {
    const st = bbChrEditState, r = st.selection;
    if (!r) { alert(st.lang === 'en' ? 'Select an area first.' : '先に選択範囲を指定してください。'); return; }
    st.clipboard = st.grid.slice(r.y1, r.y2 + 1).map(row => row.slice(r.x1, r.x2 + 1));
    if (cut) {
      bbChrPushUndo();
      for (let y = r.y1; y <= r.y2; y++)for (let x = r.x1; x <= r.x2; x++)st.grid[y][x] = 0;
      bbChrRenderCanvas();
    }
  }
  function bbChrApplyLanguage() {
    const en = bbChrEditState.lang === 'en';
    bbChrEditorTitleEl.textContent = `${bbChrEditState.imageType === 'sprite' ? '👾 Sprite' : '🌄 BG'} No.${bbChrEditState.spriteNo} ${en ? 'Editor' : '編集'} (${bbChrEditState.size}×${bbChrEditState.size})`;
    document.querySelectorAll('#bbSpriteCharEditorModal [data-ja]').forEach(el => el.textContent = el.dataset[en ? 'en' : 'ja']);
    document.getElementById('chrRightClickHint').textContent = en ? 'Right-click = Pick color' : '右クリック=色取得';
    document.getElementById('btnChrEditorCancel').textContent = en ? 'Cancel' : 'キャンセル';
    document.getElementById('btnChrEditorSave').textContent = bbChrEditState.imageType === 'sprite' ? (en ? 'Apply to Sprite' : 'スプライトに反映') : (en ? 'Apply to BG' : 'BG画像に反映');
    bbChrUpdateColor();
    bbChrUpdateHistoryButtons();
  }
  window.addEventListener('mouseup', () => { const st = bbChrEditState; if (st.drawing && st.start && ['line', 'box', 'boxfill'].includes(st.tool)) {/* final geometry already drawn */ } st.drawing = false; st.start = null; bbChrRenderCanvas(); });
  function bbOpenSpriteCharEditor(no, imageType = 'sprite') {
    const size = spriteSizePixels, isSprite = imageType === 'sprite';
    bbChrEditState = {
      imageType, spriteNo: no, size, grid: bbChrReadSprite(no, size, imageType),
      colorIdx: bbChrEditState.colorIdx || 1, tool: 'pen', drawing: false, paintBtn: 0,
      selection: null, clipboard: bbChrEditState.clipboard,
      lang: (localStorage.getItem('Block_basic_lang') || 'ja'), start: null,
      undoStack: [], redoStack: []
    };
    bbChrEditorTitleEl.textContent = `${isSprite ? '👾 スプライト' : '🌄 BG'} No.${no} 編集（${size}×${size}）`;
    document.getElementById('btnChrEditorSave').textContent = isSprite ? 'スプライトに反映' : 'BG画像に反映';
    bbChrEditState.lang = (localStorage.getItem('Block_basic_lang') || 'ja');
    bbChrSetTool('pen'); bbChrUpdateColor(); bbChrRenderPalette(); bbChrRenderCanvas(); bbChrApplyLanguage(); bbChrUpdateHistoryButtons();
    bbSpriteCharEditorModalEl.style.display = 'flex';
  }
  function bbCloseSpriteCharEditor() { bbSpriteCharEditorModalEl.style.display = 'none'; bbChrEditState.drawing = false; }
  document.querySelectorAll('#chrToolBar [data-chr-tool]').forEach(b => b.addEventListener('click', () => bbChrSetTool(b.dataset.chrTool)));
  document.getElementById('btnChrCopy').addEventListener('click', () => bbChrCopy(false));
  document.getElementById('btnChrCut').addEventListener('click', () => bbChrCopy(true));
  document.getElementById('btnChrPaste').addEventListener('click', () => {
    const st = bbChrEditState;
    if (st.clipboard) { bbChrSetTool('paste'); st.selection = { x1: 0, y1: 0, x2: Math.min(st.size - 1, st.clipboard[0].length - 1), y2: Math.min(st.size - 1, st.clipboard.length - 1) }; bbChrRenderCanvas(); }
  });

  document.getElementById('btnChrUndo').addEventListener('click', bbChrUndo);
  document.getElementById('btnChrRedo').addEventListener('click', bbChrRedo);

  document.getElementById('btnChrFlipH').addEventListener('click', () => { bbChrPushUndo(); bbChrEditState.grid = bbChrEditState.grid.map(r => r.slice().reverse()); bbChrRenderCanvas(); });
  document.getElementById('btnChrFlipV').addEventListener('click', () => { bbChrPushUndo(); bbChrEditState.grid = bbChrEditState.grid.slice().reverse(); bbChrRenderCanvas(); });
  document.getElementById('btnChrClear').addEventListener('click', () => { bbChrPushUndo(); bbChrEditState.grid = bbChrEmptyGrid(bbChrEditState.size); bbChrRenderCanvas(); });
document.getElementById('btnChrEditorClose').addEventListener('click',bbCloseSpriteCharEditor);
document.getElementById('btnChrEditorCancel').addEventListener('click',bbCloseSpriteCharEditor);
bbSpriteCharEditorModalEl.addEventListener('click',e=>{if(e.target===bbSpriteCharEditorModalEl)bbCloseSpriteCharEditor();});
function bbPersistEditedAtlas(imageType){
  const isSprite=imageType==='sprite',atlas=isSprite?spriteAtlasCanvas:bgAtlasCanvas;
  const key=isSprite?'blockbasic.customSpriteSheet.v1':'blockbasic.customBgSheet.v1';
  try{
    const dataUrl=atlas.toDataURL('image/png');localStorage.setItem(key,dataUrl);
    if(isSprite)cachedCustomSpriteImg=null;else cachedCustomBgImg=null;
    const cached=new Image();cached.onload=()=>{if(isSprite)cachedCustomSpriteImg=cached;else cachedCustomBgImg=cached;};cached.src=dataUrl;
    return true;
  }catch(err){console.error('編集済みアトラスの保存に失敗しました',err);alert('画像の保存に失敗しました。ブラウザーの保存容量が不足している可能性があります。');return false;}
}
document.getElementById('btnChrEditorSave').addEventListener('click',()=>{
  const {spriteNo,size,grid,imageType}=bbChrEditState,isSprite=imageType==='sprite';
  const atlas=isSprite?spriteAtlasCanvas:bgAtlasCanvas,registry=isSprite?spriteRegistry:bgRegistry;
  let pos=registry.get(spriteNo);
  if(!pos){const cols=Math.max(1,Math.floor(atlas.width/size));pos={x:(spriteNo%cols)*size,y:Math.floor(spriteNo/cols)*size};}
  const {x,y}=pos,needed=y+size;
  if(atlas.height<needed){const next=document.createElement('canvas');next.width=Math.max(atlas.width,x+size);next.height=needed;next.getContext('2d').drawImage(atlas,0,0);if(isSprite){spriteAtlasCanvas=next;spriteAtlasCtx=next.getContext('2d');}else{bgAtlasCanvas=next;bgAtlasCtx=next.getContext('2d');}}
  const targetAtlas=isSprite?spriteAtlasCanvas:bgAtlasCanvas,ctx=targetAtlas.getContext('2d'),img=ctx.createImageData(size,size);
  for(let py=0;py<size;py++)for(let px=0;px<size;px++){const n=grid[py][px],i=(py*size+px)*4;if(n===0){img.data[i+3]=0;}else{const h=BMP_PALETTE[n];img.data[i]=parseInt(h.slice(1,3),16);img.data[i+1]=parseInt(h.slice(3,5),16);img.data[i+2]=parseInt(h.slice(5,7),16);img.data[i+3]=255;}}
  ctx.putImageData(img,x,y);registry.set(spriteNo,{x,y});
  if(!bbPersistEditedAtlas(imageType))return;
  bbCloseSpriteCharEditor();
  if(currentOpenAtlasType===imageType){const cell=Array.from(atlasItemsGridEl.children).find(el=>el.dataset.spriteNo===String(spriteNo));const cvs=cell?.querySelector('canvas');if(cvs){const c=cvs.getContext('2d');c.clearRect(0,0,cvs.width,cvs.height);c.drawImage(targetAtlas,x,y,size,size,0,0,cvs.width,cvs.height);}}
  syncAtlasPreviewButtons();if(typeof showToast==='function')showToast(`${isSprite?'スプライト':'BG'} No.${spriteNo} を更新し、元画像へ保存しました`);
});
function bbDownloadAtlasBackup(imageType){
  const atlas=imageType==='sprite'?spriteAtlasCanvas:bgAtlasCanvas;
  const name=imageType==='sprite'?'sprite-atlas-backup.png':'bg-atlas-backup.png';
  try{const a=document.createElement('a');a.href=atlas.toDataURL('image/png');a.download=name;document.body.appendChild(a);a.click();a.remove();}catch(err){alert('バックアップ画像を作成できませんでした。');}
}
document.getElementById('btnBackupSpriteAtlas')?.addEventListener('click',()=>bbDownloadAtlasBackup('sprite'));
document.getElementById('btnBackupBgAtlas')?.addEventListener('click',()=>bbDownloadAtlasBackup('bg'));


    // =========================================================
