// 色パレット・画像アトラス・画像保存読込
          // 256色パレット（16×16）独自パネル処理
          // =========================================================
          const palettePickerPopupEl = document.getElementById('palettePickerPopup');
          const paletteGrid16El = document.getElementById('paletteGrid16');
          let activePaletteTargetInput = null;

          // 16×16マス（1マス6×6px）を生成
          if (paletteGrid16El) {
            paletteGrid16El.innerHTML = BMP_PALETTE.map((hex, idx) =>
              `<div class="palette-cell" data-pal-idx="${idx}" style="background-color:${hex};" title="No.${idx} (${hex})"></div>`
            ).join('');
          }

          function openPalettePicker(btnEl, targetInput) {
            activePaletteTargetInput = targetInput;
            palettePickerPopupEl.style.display = 'block';

            const rect = btnEl.getBoundingClientRect();
            const popW = palettePickerPopupEl.offsetWidth || 210;
            const popH = palettePickerPopupEl.offsetHeight || 210;

            // 画面端で見切れないように位置調整
            let left = rect.right + 6;
            if (left + popW > window.innerWidth - 8) {
              left = Math.max(8, rect.left - popW - 6);
            }
            let top = rect.top;
            if (top + popH > window.innerHeight - 8) {
              top = Math.max(8, window.innerHeight - popH - 8);
            }

            palettePickerPopupEl.style.left = `${left}px`;
            palettePickerPopupEl.style.top = `${top}px`;
          }

          function hidePalettePicker() {
            palettePickerPopupEl.style.display = 'none';
            activePaletteTargetInput = null;
          }

          // パレットマスをクリックして番号をセット
          paletteGrid16El?.addEventListener('click', e => {
            const cell = e.target.closest('[data-pal-idx]');
            if (!cell || !activePaletteTargetInput) return;
            const idx = cell.dataset.palIdx;

            if (editStartSnapshot === null) editStartSnapshot = snapshotState();
            activePaletteTargetInput.value = idx;
            activePaletteTargetInput.dispatchEvent(new Event('input', { bubbles: true }));
            activePaletteTargetInput.dispatchEvent(new Event('change', { bubbles: true }));

            hidePalettePicker();
          });

          // レインボーボタンのクリックイベント（wsBodyEl全体で委譲処理）
          wsBodyEl.addEventListener('click', e => {
            const trigger = e.target.closest('.palette-picker-trigger');
            if (!trigger) return;
            e.stopPropagation();

            // 直前にあるパレット番号の入力欄を取得
            const wrap = trigger.previousElementSibling;
            const input = wrap ? wrap.querySelector('input') : null;
            if (!input) return;

            if (palettePickerPopupEl.style.display === 'block' && activePaletteTargetInput === input) {
              hidePalettePicker();
            } else {
              openPalettePicker(trigger, input);
            }
          });

          // 枠外クリックで閉じる
          document.addEventListener('click', e => {
            if (!palettePickerPopupEl.contains(e.target) && !e.target.closest('.palette-picker-trigger')) {
              hidePalettePicker();
            }
          });

          // =========================================================
            // スプライト画像・BG画像一覧パネル処理（16列/32列）
            // =========================================================
            const imageAtlasModalEl = document.getElementById('imageAtlasModal');
            const atlasModalTitleEl = document.getElementById('atlasModalTitle');
            const atlasItemsGridEl = document.getElementById('atlasItemsGrid');
            const btnAtlasModalClose = document.getElementById('btnAtlasModalClose');
            const btnViewSprites = document.getElementById('btnViewSprites');
            const btnViewBg = document.getElementById('btnViewBg');
            let activeAtlasTargetInput = null;
            let currentOpenAtlasType = null;

            function syncAtlasPreviewButtons() {
              if (typeof spriteRegistry === 'undefined' || typeof bgRegistry === 'undefined') return;
              wsBodyEl.querySelectorAll('.atlas-preview-btn').forEach(button => {
                const block = button.closest('.block-node');
                if (!block) return;
                const numberInput = block.querySelector('.block-fields .var-input-wrap input, .block-fields input[data-key="number"], .block-fields input');
                const sourceSelect = block.querySelector('.block-fields select[data-key="source"]');
                const source = sourceSelect?.value || button.dataset.atlasType || 'sprite';
                const n = Math.max(0, Math.floor(Number(numberInput?.value ?? 0) || 0));
                const isSprite = source === 'sprite';
                const registry = isSprite ? spriteRegistry : bgRegistry;
                const atlas = isSprite ? spriteAtlasCanvas : bgAtlasCanvas;
                const pos = registry.get(n);
                const canvas = button.querySelector('canvas');
                const ctx = canvas?.getContext('2d');
                if (ctx) {
                  ctx.clearRect(0, 0, canvas.width, canvas.height);
                  ctx.fillStyle = '#050b12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
                  if (pos) {
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(atlas, pos.x, pos.y, spriteSizePixels, spriteSizePixels, 0, 0, canvas.width, canvas.height);
                  }
                }
                button.dataset.atlasType = source;
                button.title = `${isSprite ? 'スプライト' : 'BG'}画像 No.${n} を表示中。クリックで画像を変更`;
              });
            }

            async function openAtlasViewer(type, targetInput = null) {
              if (imageAtlasModalEl.style.display === 'flex' && currentOpenAtlasType === type && !targetInput) {
                closeAtlasViewer();
                return;
              }

              currentOpenAtlasType = type;
              activeAtlasTargetInput = targetInput;

              // 保存済みキャッシュがあれば即座にアトラスへ復元
              if (typeof restoreCachedCustomAtlas === 'function') {
                restoreCachedCustomAtlas();
              }
              await preloadSpriteImagesFromRestoredProgram();
              syncAtlasPreviewButtons();

              const isSprite = type === 'sprite';
              atlasModalTitleEl.textContent = isSprite ? '👾 登録スプライト画像一覧' : '🌄 登録BGタイル画像一覧';
              const atlasGridColumns = spriteSizePixels === 8 ? 32 : 16;

              const atlas = isSprite ? spriteAtlasCanvas : bgAtlasCanvas;
              const registry = isSprite ? spriteRegistry : bgRegistry;
              atlasItemsGridEl.innerHTML = '';
              atlasItemsGridEl.className = `atlas-grid-box cols-${atlasGridColumns}`;

              const keys = Array.from(registry.keys()).sort((a, b) => a - b);
              if (keys.length === 0) {
                atlasItemsGridEl.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:24px; color:var(--text-muted);">登録されている画像がありません。</div>`;
              } else {
                for (const num of keys) {
                  const pos = registry.get(num);
                  const cell = document.createElement('div');
                  cell.className = 'atlas-cell';
                  cell.dataset.spriteNo = String(num);
                  cell.title = `No.${num}（クリックで選択）`;

                  const cvs = document.createElement('canvas');
                  cvs.width = spriteSizePixels;
                  cvs.height = spriteSizePixels;
                  const cctx = cvs.getContext('2d');
                  cctx.drawImage(atlas, pos.x, pos.y, spriteSizePixels, spriteSizePixels, 0, 0, spriteSizePixels, spriteSizePixels);

                  cell.appendChild(cvs);
                  cell.title = `No.${num}（クリックで選択 / 右クリックまたはダブルクリックで編集）`;
                  cell.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); bbOpenSpriteCharEditor(num,type); });
                  cell.addEventListener('dblclick', () => bbOpenSpriteCharEditor(num,type));
                  cell.addEventListener('click', () => {
                    if (activeAtlasTargetInput) {
                      if (editStartSnapshot === null) editStartSnapshot = snapshotState();
                      activeAtlasTargetInput.value = String(num);
                      activeAtlasTargetInput.dispatchEvent(new Event('input', { bubbles: true }));
                      activeAtlasTargetInput.dispatchEvent(new Event('change', { bubbles: true }));
                      syncAtlasPreviewButtons();
                    }
                    closeAtlasViewer();
                  });
                  atlasItemsGridEl.appendChild(cell);
                }
              }

              imageAtlasModalEl.style.display = 'flex';
            }

            function closeAtlasViewer() {
              imageAtlasModalEl.style.display = 'none';
              activeAtlasTargetInput = null;
              currentOpenAtlasType = null;
            }

            btnAtlasModalClose?.addEventListener('click', closeAtlasViewer);
            btnViewSprites?.addEventListener('click', () => openAtlasViewer('sprite'));
            btnViewBg?.addEventListener('click', () => openAtlasViewer('bg'));

            wsBodyEl.addEventListener('click', e => {
              const trigger = e.target.closest('.atlas-picker-trigger');
              if (!trigger) return;
              e.stopPropagation();
              const block = trigger.closest('.block-node');
              const source = block?.querySelector('select[data-key="source"]')?.value || trigger.dataset.atlasType;
              const wrap = trigger.previousElementSibling;
              const input = wrap?.querySelector('input') || block?.querySelector('input[data-key="number"]') || block?.querySelector('.block-fields input');
              openAtlasViewer(source, input);
            });

            wsBodyEl.addEventListener('input', e => {
              if (e.target.matches('input')) syncAtlasPreviewButtons();
            });
            wsBodyEl.addEventListener('change', e => {
              if (e.target.matches('select, input')) syncAtlasPreviewButtons();
            });

            imageAtlasModalEl.addEventListener('click', e => {
              if (e.target === imageAtlasModalEl) closeAtlasViewer();
            });

            // 配列用BGマップエディタ
            const arrayMapModalEl = document.getElementById('arrayMapModal');
            const arrayMapTilesEl = document.getElementById('arrayMapTiles');
            const arrayMapGridEl = document.getElementById('arrayMapGrid');
            const arrayMapSizeXEl = document.getElementById('arrayMapSizeX');
            const arrayMapSizeYEl = document.getElementById('arrayMapSizeY');
            const arrayMapSelectedLabelEl = document.getElementById('arrayMapSelectedLabel');
            let arrayMapTargetBlockId = null;
              let arrayMapSelectedTile = null;
              let arrayMapWorkingData = [];

              // ★複数選択・コピー＆ペースト用ステート
              let arrayMapStamp = { w: 1, h: 1, tiles: [[0]] }; // 配置するチップ矩形
              let arrayMapSelection = null;                      // マップ上の選択範囲 {r1, c1, r2, c2}
              let arrayMapClipboard = null;                      // コピーしたタイルデータ
              let arrayMapGridCells = [];                        // 高速描画用セル参照 [row][col]

              function drawArrayMapTilePreview(canvas, tileNo) {
              const pos = bgRegistry.get(Number(tileNo));
              const ctx = canvas.getContext('2d');
              const size = Math.max(8, Number(spriteSizePixels) || 8);
              canvas.width = size; canvas.height = size;
              ctx.imageSmoothingEnabled = false;
              ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, size, size);
              if (pos) ctx.drawImage(bgAtlasCanvas, pos.x, pos.y, size, size, 0, 0, size, size);
            }
            // 【修正後】
              function renderArrayMapTiles() {
                arrayMapTilesEl.innerHTML = '';
                const tileNos = Array.from(bgRegistry.keys()).sort((a, b) => a - b);
                if (!tileNos.length) {
                  arrayMapTilesEl.innerHTML = '<div style="color:#fbbf24;font-size:12px;">BG画像が登録されていません。先にBG画像を読み込んでください。</div>';
                  return;
                }
                const sourceSize = Math.max(8, Number(spriteSizePixels) || 8);
                const displaySize = sourceSize * 2;
                const columns = Math.max(1, Math.floor(512 / displaySize));
                arrayMapTilesEl.style.gridTemplateColumns = `repeat(${columns}, ${displaySize}px)`;
                arrayMapTilesEl.style.maxHeight = `${displaySize * 4 + 12}px`;
                arrayMapTilesEl.style.userSelect = 'none';

                let isTileDragging = false;
                let tileStartPos = null;

                const tileButtons = new Map();

                const updatePaletteSelectionUI = (r1, c1, r2, c2) => {
                  tileButtons.forEach((btn, no) => {
                    const col = no % columns;
                    const row = Math.floor(no / columns);
                    const isSelected = (row >= r1 && row <= r2 && col >= c1 && col <= c2);
                    btn.style.borderColor = isSelected ? '#34d399' : '#526c8e';
                    btn.style.boxShadow = isSelected ? '0 0 0 1px #34d399 inset' : 'none';
                  });
                };

                tileNos.forEach(tileNo => {
                  const col = tileNo % columns;
                  const row = Math.floor(tileNo / columns);
                  const btn = document.createElement('button');
                  btn.type = 'button';
                  btn.style.cssText = `width:${displaySize}px;height:${displaySize}px;padding:0;margin:0;border:1px solid #526c8e;border-radius:2px;background:#152235;overflow:hidden;cursor:pointer;`;
                  const canvas = document.createElement('canvas');
                  canvas.style.cssText = `width:${displaySize}px;height:${displaySize}px;image-rendering:pixelated;display:block;pointer-events:none;`;
                  drawArrayMapTilePreview(canvas, tileNo);
                  btn.appendChild(canvas);
                  tileButtons.set(tileNo, btn);

                  btn.addEventListener('mousedown', e => {
                    if (e.button !== 0) return;
                    isTileDragging = true;
                    tileStartPos = { row, col, no: tileNo };
                    updatePaletteSelectionUI(row, col, row, col);
                  });

                  btn.addEventListener('mouseenter', e => {
                    if (!isTileDragging || !tileStartPos) return;
                    const r1 = Math.min(tileStartPos.row, row);
                    const c1 = Math.min(tileStartPos.col, col);
                    const r2 = Math.max(tileStartPos.row, row);
                    const c2 = Math.max(tileStartPos.col, col);
                    updatePaletteSelectionUI(r1, c1, r2, c2);
                  });

                  arrayMapTilesEl.appendChild(btn);
                });

                const finishTileDrag = e => {
                  if (!isTileDragging || !tileStartPos) return;
                  isTileDragging = false;
                  const targetBtn = document.elementFromPoint(e.clientX, e.clientY)?.closest('#arrayMapTiles button');
                  let endNo = tileStartPos.no;
                  if (targetBtn) {
                    for (const [no, b] of tileButtons.entries()) {
                      if (b === targetBtn) { endNo = no; break; }
                    }
                  }
                  const endCol = endNo % columns, endRow = Math.floor(endNo / columns);
                  const r1 = Math.min(tileStartPos.row, endRow);
                  const c1 = Math.min(tileStartPos.col, endCol);
                  const r2 = Math.max(tileStartPos.row, endRow);
                  const c2 = Math.max(tileStartPos.col, endCol);

                  const w = c2 - c1 + 1, h = r2 - r1 + 1;
                  const tiles = [];
                  for (let r = 0; r < h; r++) {
                    tiles[r] = [];
                    for (let c = 0; c < w; c++) {
                      const no = (r1 + r) * columns + (c1 + c);
                      tiles[r][c] = tileNos.includes(no) ? no : 0;
                    }
                  }
                  arrayMapStamp = { w, h, tiles };
                  arrayMapSelectedTile = tiles[0][0];
                  arrayMapSelectedLabelEl.textContent = `選択チップ：${w > 1 || h > 1 ? `${w}×${h} 矩形範囲` : `No.${arrayMapSelectedTile}`}`;
                  updatePaletteSelectionUI(r1, c1, r2, c2);
                };

                window.removeEventListener('mouseup', finishTileDrag);
                window.addEventListener('mouseup', finishTileDrag);
              }
            // 【修正後】
              function renderArrayMapGrid() {
                const x = Math.max(1, Math.min(128, Math.floor(Number(arrayMapSizeXEl.value) || 1)));
                const y = Math.max(1, Math.min(128, Math.floor(Number(arrayMapSizeYEl.value) || 1)));
                arrayMapSizeXEl.value = x; arrayMapSizeYEl.value = y;
                arrayMapWorkingData = Array.from({ length: y }, (_, row) => Array.from({ length: x }, (_, col) => Number(arrayMapWorkingData[row]?.[col] ?? 0)));
                const cellSize = Math.max(22, Math.min(38, Math.floor(620 / x)));
                arrayMapGridEl.style.gridTemplateColumns = `repeat(${x},${cellSize}px)`;
                arrayMapGridEl.style.maxHeight = `${cellSize * 10 + 22}px`;
                arrayMapGridEl.style.overflowY = 'auto';
                arrayMapGridEl.style.overflowX = 'auto';
                arrayMapGridEl.style.userSelect = 'none';
                arrayMapGridEl.innerHTML = '';
                arrayMapGridCells = Array.from({ length: y }, () => []);

                let isMouseDown = false;
                let isDragging = false;
                let dragStart = null;
                let currentHoverPos = null;

                // 画面上の選択枠＆配置プレビュー枠を再描画
                const refreshCellHighlights = () => {
                  for (let r = 0; r < y; r++) {
                    for (let c = 0; c < x; c++) {
                      const cell = arrayMapGridCells[r][c];
                      if (!cell) continue;

                      let isSelected = false;
                      let isPreview = false;

                      if (arrayMapSelection) {
                        const { r1, c1, r2, c2 } = arrayMapSelection;
                        isSelected = (r >= r1 && r <= r2 && c >= c1 && c <= c2);
                      }

                      if (currentHoverPos && arrayMapStamp) {
                        const hr = currentHoverPos.r, hc = currentHoverPos.c;
                        isPreview = (r >= hr && r < hr + arrayMapStamp.h && c >= hc && c < hc + arrayMapStamp.w);
                      }

                      if (isSelected) {
                        cell.style.outline = '2px solid #38bdf8';
                        cell.style.outlineOffset = '-2px';
                        cell.style.zIndex = '5';
                      } else if (isPreview) {
                        cell.style.outline = '2px dashed #34d399';
                        cell.style.outlineOffset = '-2px';
                        cell.style.zIndex = '4';
                      } else {
                        cell.style.outline = 'none';
                        cell.style.zIndex = '1';
                      }
                    }
                  }
                };

                // 左上位置(r, c)に合わせてスタンプを一括配置
                const applyStampAt = (topR, leftC) => {
                  if (!arrayMapStamp || !arrayMapStamp.tiles) return;
                  for (let sr = 0; sr < arrayMapStamp.h; sr++) {
                    for (let sc = 0; sc < arrayMapStamp.w; sc++) {
                      const tr = topR + sr, tc = leftC + sc;
                      if (tr < y && tc < x) {
                        const val = Number(arrayMapStamp.tiles[sr][sc] ?? 0);
                        arrayMapWorkingData[tr][tc] = val;
                        const canvas = arrayMapGridCells[tr][tc]?.querySelector('canvas');
                        if (canvas) drawArrayMapTilePreview(canvas, val);
                        if (arrayMapGridCells[tr][tc]) arrayMapGridCells[tr][tc].title = `X:${tc} Y:${tr} = ${val}`;
                      }
                    }
                  }
                };

                for (let row = 0; row < y; row++) {
                  for (let col = 0; col < x; col++) {
                    const r = row, c = col;
                    const cell = document.createElement('button');
                    cell.type = 'button';
                    cell.style.cssText = `position:relative;width:${cellSize}px;height:${cellSize}px;padding:1px;border:1px solid #475569;border-radius:2px;background:#0b1220;cursor:crosshair;`;
                    const tileNo = arrayMapWorkingData[r][c];
                    const canvas = document.createElement('canvas');
                    canvas.style.cssText = 'width:100%;height:100%;image-rendering:pixelated;display:block;pointer-events:none;';
                    drawArrayMapTilePreview(canvas, tileNo);
                    cell.appendChild(canvas);
                    cell.title = `X:${c} Y:${r} = ${tileNo}`;

                    // 左マウスダウン
                    cell.addEventListener('mousedown', e => {
                      if (e.button !== 0) return;
                      isMouseDown = true;
                      isDragging = false;
                      dragStart = { r, c, clientX: e.clientX, clientY: e.clientY };
                    });

                    // マウス移動・ホバー
                    cell.addEventListener('mouseenter', e => {
                      currentHoverPos = { r, c };
                      if (isMouseDown && dragStart) {
                        const moveDist = Math.hypot(e.clientX - dragStart.clientX, e.clientY - dragStart.clientY);
                        if (moveDist > 4 || dragStart.r !== r || dragStart.c !== c) {
                          isDragging = true;
                          arrayMapSelection = {
                            r1: Math.min(dragStart.r, r),
                            c1: Math.min(dragStart.c, c),
                            r2: Math.max(dragStart.r, r),
                            c2: Math.max(dragStart.c, c)
                          };
                        }
                      }
                      refreshCellHighlights();
                    });

                    // マウスアップ（クリックとドラッグを明確に分岐）
                    cell.addEventListener('mouseup', e => {
                      if (e.button !== 0 || !isMouseDown) return;
                      isMouseDown = false;
                      if (!isDragging) {
                        // ★クリック確定：スタンプをまとめて配置
                        applyStampAt(r, c);
                        arrayMapSelection = null;
                      }
                      isDragging = false;
                      dragStart = null;
                      refreshCellHighlights();
                    });

                    // 右クリック（スポイト機能）
                    cell.addEventListener('contextmenu', e => {
                      e.preventDefault();
                      const picked = arrayMapWorkingData[r][c];
                      arrayMapStamp = { w: 1, h: 1, tiles: [[picked]] };
                      arrayMapSelectedTile = picked;
                      arrayMapSelectedLabelEl.textContent = `選択チップ：No.${picked}`;
                      arrayMapSelection = null;
                      renderArrayMapTiles();
                      refreshCellHighlights();
                    });

                    arrayMapGridEl.appendChild(cell);
                    arrayMapGridCells[r][c] = cell;
                  }
                }

                arrayMapGridEl.addEventListener('mouseleave', () => {
                  currentHoverPos = null;
                  refreshCellHighlights();
                });
              }

              // renderArrayMapGrid の外に置く
              function findArrayMapTarget(blockId) {
                return findBlock(program, blockId)
                  || findBlock(subroutines, blockId);
              }

              function openArrayMapEditor(blockId) {
                const target = findArrayMapTarget(blockId);
                if (!target || target.type !== 'array_set') return;
                arrayMapTargetBlockId = blockId;
                // 保存済みマップを読み込む
                if (Array.isArray(target.mapData)) {
                  arrayMapWorkingData = target.mapData.map(row =>
                    Array.isArray(row) ? row.slice() : []
                  );
                } else if (target.inputMode === 'literal' && target.literal) {
                  // テキスト形式で保存されたマップを復元
                  try {
                    const parsed = parseArrayLiteral(target.literal, {});
                    arrayMapWorkingData = Array.isArray(parsed)
                      ? parsed.map(row =>
                        Array.isArray(row)
                          ? row.map(value => Number(value) || 0)
                          : []
                      )
                      : [];
                  } catch (e) {
                    arrayMapWorkingData = [];
                  }
                } else {
                  arrayMapWorkingData = [];
                }
                arrayMapSizeYEl.value = target.mapY || arrayMapWorkingData.length || 12;
                arrayMapSizeXEl.value = target.mapX || arrayMapWorkingData[0]?.length || 16;
                arrayMapSelectedTile = null;
                arrayMapSelectedLabelEl.textContent = '選択チップ：なし';
                renderArrayMapTiles();
                renderArrayMapGrid();
                arrayMapModalEl.style.display = 'flex';
              }
            function closeArrayMapEditor(){arrayMapModalEl.style.display='none';arrayMapTargetBlockId=null;}
            arrayMapSizeXEl.addEventListener('change',renderArrayMapGrid);
            arrayMapSizeYEl.addEventListener('change',renderArrayMapGrid);
            document.getElementById('btnArrayMapClose').addEventListener('click',closeArrayMapEditor);
            document.getElementById('btnArrayMapCancel').addEventListener('click',closeArrayMapEditor);
            arrayMapModalEl.addEventListener('click',e=>{if(e.target===arrayMapModalEl)closeArrayMapEditor();});
            document.getElementById('btnArrayMapApply').addEventListener('click', () => {
                // 編集対象の配列ブロックを取得
                const target = findArrayMapTarget(arrayMapTargetBlockId);
                if (!target || target.type !== 'array_set') return;

                // Undo用に変更前の状態を保存
                const prev = snapshotState();

                target.name = String(target.name || 'A');
                target.dimensions = '2';

                // マップを {{1,2,3},{4,5,6}} 形式に変換
                target.literal = '{' + arrayMapWorkingData
                  .map(row => '{' + row.join(',') + '}')
                  .join(',') + '}';

                // テキスト入力として保存
                target.inputMode = 'literal';

                // 一覧入力・旧マップデータを解除
                target.mapData = null;
                target.assignments = [];

                target.mapX = arrayMapWorkingData[0]?.length || 1;
                target.mapY = arrayMapWorkingData.length || 1;

                recordUndo(prev);
                closeArrayMapEditor();
                renderAll();
              });

            // =========================================================
              // 外部画像（スプライト／BG）読込・自動保存・復元処理
              // =========================================================
              const STORAGE_CUSTOM_SPRITE_KEY = 'blockbasic.customSpriteSheet.v1';
              const STORAGE_CUSTOM_BG_KEY = 'blockbasic.customBgSheet.v1';

              // 実行リセット時にも一瞬で復元できるようにメモリ保持
              let cachedCustomSpriteImg = null;
              let cachedCustomBgImg = null;

              const btnLoadCustomSprite = document.getElementById('btnLoadCustomSprite');
              const btnLoadCustomBg = document.getElementById('btnLoadCustomBg');
              const customSpriteFileInput = document.getElementById('customSpriteFileInput');
              const customBgFileInput = document.getElementById('customBgFileInput');

              // 内蔵パレット256色のRGBキャッシュ
                const BMP_PALETTE_RGB = BMP_PALETTE.map(hex => [
                  parseInt(hex.slice(1, 3), 16),
                  parseInt(hex.slice(3, 5), 16),
                  parseInt(hex.slice(5, 7), 16)
                ]);

                // 読み込んだ画像を内蔵パレットの最も近い色に変換し、パレット0番を透明化してアトラスへ登録
                function applyImageToAtlas(img, type) {
                  if (!img) return;
                  const isSprite = type === 'sprite';
                  const atlas = isSprite ? spriteAtlasCanvas : bgAtlasCanvas;
                  const registry = isSprite ? spriteRegistry : bgRegistry;

                  const w = img.naturalWidth || img.width;
                  const h = img.naturalHeight || img.height;
                  atlas.width = Math.max(256, w);
                  atlas.height = Math.max(spriteSizePixels, h);
                  const actx = atlas.getContext('2d');
                  actx.clearRect(0, 0, atlas.width, atlas.height);
                  actx.drawImage(img, 0, 0);

                  // 内蔵パレットへの近似色検索（高速化のためのキャッシュ）
                  const colorCache = new Map();
                  const getNearestPal = (r, g, b) => {
                    const key = (r << 16) | (g << 8) | b;
                    if (colorCache.has(key)) return colorCache.get(key);

                    let bestIdx = 0;
                    let minDist = Infinity;
                    for (let p = 0; p < 256; p++) {
                      const pr = BMP_PALETTE_RGB[p][0];
                      const pg = BMP_PALETTE_RGB[p][1];
                      const pb = BMP_PALETTE_RGB[p][2];
                      // 色の近さ（ユークリッド距離の2乗）
                      const dist = (r - pr) * (r - pr) + (g - pg) * (g - pg) + (b - pb) * (b - pb);
                      if (dist < minDist) {
                        minDist = dist;
                        bestIdx = p;
                        if (dist === 0) break; // 完全一致
                      }
                    }
                    const res = {
                      idx: bestIdx,
                      r: BMP_PALETTE_RGB[bestIdx][0],
                      g: BMP_PALETTE_RGB[bestIdx][1],
                      b: BMP_PALETTE_RGB[bestIdx][2]
                    };
                    colorCache.set(key, res);
                    return res;
                  };

                  const imgData = actx.getImageData(0, 0, w, h);
                  const data = imgData.data;

                  // 各ピクセルを内蔵パレット色に置き換え、パレット0番は完全透明にする
                  for (let i = 0; i < data.length; i += 4) {
                    // 元画像ですでに透明(アルファ0)ならそのまま
                    if (data[i + 3] === 0) continue;

                    const near = getNearestPal(data[i], data[i + 1], data[i + 2]);

                    // ★内蔵パレットの0番に近似された色は透明色として抜く
                    if (near.idx === 0) {
                      data[i + 3] = 0; // 完全透明
                    } else {
                      // それ以外の色は内蔵パレットの正確な色に変換
                      data[i] = near.r;
                      data[i + 1] = near.g;
                      data[i + 2] = near.b;
                      data[i + 3] = 255;
                    }
                  }
                  actx.putImageData(imgData, 0, 0);

                  // 横・縦のタイル数を計算して No.0 から順に登録
                  registry.clear();
                  const cols = Math.floor(w / spriteSizePixels);
                  const rows = Math.floor(h / spriteSizePixels);
                  let count = 0;
                  for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                      registry.set(count++, { x: c * spriteSizePixels, y: r * spriteSizePixels });
                    }
                  }
                }

              // 実行時やリセット時に同期的に画像を再復元する関数
              function restoreCachedCustomAtlas() {
                if (cachedCustomSpriteImg) applyImageToAtlas(cachedCustomSpriteImg, 'sprite');
                if (cachedCustomBgImg) applyImageToAtlas(cachedCustomBgImg, 'bg');
              }

              // ファイルから画像を読み込んでキャッシュ＆自動保存
              function handleCustomAtlasFile(file, type) {
                if (!file) return;
                const reader = new FileReader();
                reader.onload = e => {
                  const dataUrl = e.target.result;
                  const img = new Image();
                  img.onload = () => {
                    if (type === 'sprite') cachedCustomSpriteImg = img;
                    else cachedCustomBgImg = img;

                    applyImageToAtlas(img, type);
                    try {
                      const key = type === 'sprite' ? STORAGE_CUSTOM_SPRITE_KEY : STORAGE_CUSTOM_BG_KEY;
                      localStorage.setItem(key, dataUrl);
                      alert(`${type === 'sprite' ? 'スプライト' : 'BG'}画像を読み込みました。（${img.width}x${img.height}、全${(type === 'sprite' ? spriteRegistry : bgRegistry).size}タイル登録）\n実行時や次回起動時も自動で維持されます。`);
                    } catch (err) {
                      console.warn('ローカルストレージ容量上限のため自動保存できませんでした。', err);
                    }
                  };
                  img.src = dataUrl;
                };
                reader.readAsDataURL(file);
              }

              // 起動時に保存済み画像があればキャッシュに読み込んで復元
              function loadSavedCustomAtlas() {
                const load = (key, type) => {
                  try {
                    const dataUrl = localStorage.getItem(key);
                    if (dataUrl) {
                      const img = new Image();
                      img.onload = () => {
                        if (type === 'sprite') cachedCustomSpriteImg = img;
                        else cachedCustomBgImg = img;
                        applyImageToAtlas(img, type);
                      };
                      img.src = dataUrl;
                    }
                  } catch (e) { }
                };
                load(STORAGE_CUSTOM_SPRITE_KEY, 'sprite');
                load(STORAGE_CUSTOM_BG_KEY, 'bg');
              }

              btnLoadCustomSprite?.addEventListener('click', () => customSpriteFileInput.click());
              btnLoadCustomBg?.addEventListener('click', () => customBgFileInput.click());

              customSpriteFileInput?.addEventListener('change', e => {
                handleCustomAtlasFile(e.target.files?.[0], 'sprite');
                e.target.value = '';
              });
              customBgFileInput?.addEventListener('change', e => {
                handleCustomAtlasFile(e.target.files?.[0], 'bg');
                e.target.value = '';
              });

              

        installHalfWidthInputAttrs();
        applyStaticTranslations();
        restoreLastProgram();
        loadSavedCustomAtlas();
        preloadSpriteImagesFromRestoredProgram();
        applyRestoredScreenSettings();
        clearScreenOnly();
        clearUiStripsAndOverlay();
        renderPalette();
        renderAll();
        refreshHistoryButtons();
      
// =========================================================
