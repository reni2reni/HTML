// BASIC実行エンジン・描画ランタイム
    // 8. UI Strip Layout & Runtime Execution
    // =========================================================
    let rtVars = {};
    let screenGraphicsEnabled = true;
    let screenBackgroundColor = '#ffffff';
    let stripPlacements = { top: [], bottom: [] };
    const activeSleepCancels = new Set();

    function cancelAllSleeps() {
      for (const fn of activeSleepCancels) fn();
      activeSleepCancels.clear();
    }

    function clearScreenOnly() {
      const target = activeDrawCtx || ctx;
      target.save();
      target.setTransform(1, 0, 0, 1, 0, 0);
      target.fillStyle = screenBackgroundColor;
      target.fillRect(0, 0, target.canvas.width, target.canvas.height);
      target.restore();
      markScreenDirty();
    }

    function stopScreenRefresh() {
      screenRefreshRunning = false;
      if (screenRefreshRaf) cancelAnimationFrame(screenRefreshRaf);
      screenRefreshRaf = 0;
      screenRefreshLastTime = 0;
    }

    function startScreenRefresh() {
      if (screenRefreshRunning) return;
      screenRefreshRunning = true;
      const refresh = () => {
        if (!screenRefreshRunning) return;
        // スプライトモードではコントローラー状態も画面更新フレームごとに取得し、
        // そのフレーム内でHOLDイベントを処理する。
        pollGamepads();
        dispatchHeldInputEvents();

        // ROBON.htmlと同様、表Canvasを毎フレーム消去して完成済みの画面を再描画する。
        // 裏Canvasは保持し、スプライトは登録画像から毎フレーム描き直す。
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, mainCanvasEl.width, mainCanvasEl.height);
        ctx.fillStyle = screenBackgroundColor;
        ctx.fillRect(0, 0, mainCanvasEl.width, mainCanvasEl.height);
        ctx.drawImage(screenBackCanvas, 0, 0);
        ctx.setTransform(screenScale, 0, 0, screenScale, 0, 0);
        for (const tile of screenBgInstances) {
          const useSpriteAtlas = tile.source === 'sprite';
          const atlas = useSpriteAtlas ? spriteAtlasCanvas : bgAtlasCanvas;
          const registry = useSpriteAtlas ? spriteRegistry : bgRegistry;
          const pos = registry.get(tile.number);
          if (!pos) continue;
          ctx.drawImage(atlas, pos.x, pos.y, spriteSizePixels, spriteSizePixels, tile.x, tile.y, spriteSizePixels, spriteSizePixels);
        }
        for (const sprite of screenSpriteInstances) {
          const useBgAtlas = sprite.source === 'bg';
          const atlas = useBgAtlas ? bgAtlasCanvas : spriteAtlasCanvas;
          const registry = useBgAtlas ? bgRegistry : spriteRegistry;
          const pos = registry.get(sprite.number);
          if (!pos) continue;
          const size = spriteSizePixels * sprite.scale;
          const rotation = (Math.max(-360, Math.min(360, Number(sprite.deg) || 0)) * Math.PI) / 180;
          ctx.save();
          ctx.translate(sprite.x + size / 2, sprite.y + size / 2);
          if (rotation !== 0) ctx.rotate(rotation);
          ctx.drawImage(atlas, pos.x, pos.y, spriteSizePixels, spriteSizePixels, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
        ctx.restore();
        screenRefreshRaf = requestAnimationFrame(refresh);
      };
      screenRefreshRaf = requestAnimationFrame(refresh);
    }

    function clearUiStripsAndOverlay() {
      topUiStripEl.innerHTML = '';
      bottomUiStripEl.innerHTML = '';
      canvasUiOverlayEl.innerHTML = '';
      stripPlacements = { top: [], bottom: [] };
      syncStripRowHeights();
    }

    function syncStripRowHeights() {
      let topHasRow2 = false;
      let bottomHasRow2 = false;

      const scanBlocks = arr => {
        if (!Array.isArray(arr)) return;
        for (const b of arr) {
          if (UI_TYPES.has(b.type) && String(b.row) === '2') {
            if (b.placement === 'top') topHasRow2 = true;
            if (b.placement === 'bottom') bottomHasRow2 = true;
          }
          scanBlocks(b.body);
          scanBlocks(b.elseBody);
          if (Array.isArray(b.cases)) {
            for (const c of b.cases) scanBlocks(c.body);
          }
        }
      };

      scanBlocks(program);
      scanBlocks(subroutines);

      topUiStripEl.classList.toggle('two-rows', topHasRow2);
      bottomUiStripEl.classList.toggle('two-rows', bottomHasRow2);
    }

    function parseWidthVal(rawW, vars) {
      const s = String(rawW ?? '').trim();
      if (!s) return null;
      const n = Number(evalExpr(s, vars));
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    }

    function relayoutStrip(stripEl, items) {
      const stripWidth = Math.max(240, stripEl.clientWidth || 420);
      for (const rowNum of [1, 2]) {
        const leftItems = items.filter(it => it.row === rowNum && it.align === 'left-auto');
        const rightItems = items.filter(it => it.row === rowNum && it.align === 'right-auto');
        const coordItems = items.filter(it => it.row === rowNum && it.align === 'coord');

        let cursorLeft = 6;
        for (const it of leftItems) {
          it.el.classList.toggle('row-2', rowNum === 2);
          const customW = parseWidthVal(it.rawWidth, rtVars);
          if (customW !== null) {
            it.el.classList.add('has-custom-width');
            it.el.style.width = `${customW}px`;
          } else {
            it.el.classList.remove('has-custom-width');
            it.el.style.removeProperty('width');
          }
          const actualW = it.el.offsetWidth || 80;
          it.el.style.left = `${cursorLeft}px`;
          it.el.style.right = 'auto';
          if (it.block && normalizeAlignMode(it.block.align) !== 'coord') {
            it.block.x = String(cursorLeft);
          }
          cursorLeft += actualW + 6;
        }

        let cursorRight = 6;
        for (const it of rightItems) {
          it.el.classList.toggle('row-2', rowNum === 2);
          const customW = parseWidthVal(it.rawWidth, rtVars);
          if (customW !== null) {
            it.el.classList.add('has-custom-width');
            it.el.style.width = `${customW}px`;
          } else {
            it.el.classList.remove('has-custom-width');
            it.el.style.removeProperty('width');
          }
          const actualW = it.el.offsetWidth || 80;
          it.el.style.right = `${cursorRight}px`;
          it.el.style.left = 'auto';
          const computedLeft = Math.max(0, Math.round(stripWidth - cursorRight - actualW));
          if (it.block && normalizeAlignMode(it.block.align) !== 'coord') {
            it.block.x = String(computedLeft);
          }
          cursorRight += actualW + 6;
        }

        for (const it of coordItems) {
          it.el.classList.toggle('row-2', rowNum === 2);
          const customW = parseWidthVal(it.rawWidth, rtVars);
          if (customW !== null) {
            it.el.classList.add('has-custom-width');
            it.el.style.width = `${customW}px`;
          } else {
            it.el.classList.remove('has-custom-width');
            it.el.style.removeProperty('width');
          }
          const manualX = Number(evalExpr(it.rawX ?? it.xOffset ?? 0, rtVars)) || 0;
          it.el.style.left = `${manualX}px`;
          it.el.style.right = 'auto';
        }
      }
    }

    function renderTemplate(tpl, vars) {
      return String(tpl ?? '').replace(/\{([^}]+)\}/g, (_, expr) => {
        const val = evalExpr(expr.trim(), vars);
        return val === undefined || val === null ? '' : String(val);
      });
    }

    function createRuntimeUiElement(block, vars, sessionId) {
      const placement = block.placement || 'top';
      const rowNum = String(block.row) === '2' ? 2 : 1;
      const alignMode = normalizeAlignMode(block.align);
      const xVal = Number(evalExpr(block.x, vars)) || 0;
      const evName = String(block.eventName || '').trim();

      let controlEl = null;

      if (block.type === 'button') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rt-btn';
        btn.textContent = renderTemplate(block.label || 'Button', vars);
        btn.addEventListener('click', () => {
          dispatchUiEvent('button', evName || block.label, sessionId);
        });
        controlEl = btn;
      } else if (block.type === 'textbox') {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'rt-text';
        inp.placeholder = block.placeholder || '';
        const vName = String(block.variable || '').trim();
        if (vName && Object.prototype.hasOwnProperty.call(vars, vName)) {
          inp.value = String(vars[vName]);
        }
        inp.addEventListener('input', () => {
          if (vName) {
            const raw = inp.value;
            vars[vName] = raw !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
          }
        });
        inp.addEventListener('change', () => {
          if (vName) {
            const raw = inp.value;
            vars[vName] = raw !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
          }
          dispatchUiEvent('textbox', evName || vName, sessionId);
        });
        controlEl = inp;
      } else if (block.type === 'number_input') {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'rt-text';

        const minN = Number(evalExpr(block.min ?? 0, vars));
        const maxN = Number(evalExpr(block.max ?? 100, vars));
        const stepN = Number(evalExpr(block.step ?? 1, vars));
        const initN = Number(evalExpr(block.initialVal ?? 0, vars));

        inp.min = String(Number.isFinite(minN) ? minN : 0);
        inp.max = String(Number.isFinite(maxN) ? maxN : 100);
        inp.step = String(Number.isFinite(stepN) && stepN > 0 ? stepN : 1);
        inp.placeholder = block.placeholder || '';

        const vName = String(block.variable || '').trim();
        const startVal = Number.isFinite(initN) ? initN : 0;

        // NUMINPUT の initialVal を初期表示値として優先する。
        // setup などで同じ変数に値が入っていても、指定された初期値で初期化する。
        inp.value = String(startVal);

        if (vName) vars[vName] = startVal;

        inp.addEventListener('input', () => {
          if (vName && inp.value !== '') {
            vars[vName] = Number(inp.value);
          }
        });

        inp.addEventListener('change', () => {
          if (vName && inp.value !== '') {
            vars[vName] = Number(inp.value);
          }
          dispatchUiEvent('numberinput', evName || vName, sessionId);
        });

        controlEl = inp;
      } else if (block.type === 'radio') {
        const grpBox = document.createElement('div');
        grpBox.className = 'rt-group';
        const grpName = String(block.groupName || 'grp').trim();
        const vName = String(block.variable || '').trim();
        const opts = String(block.options || '').split(',').map(s => s.trim()).filter(Boolean);
        const valueTokens = String(block.optionValues || opts.map((_, i) => i + 1).join(',')).split(',').map(s => s.trim());
        const optionPairs = opts.map((label, idx) => ({ label, value: valueTokens[idx] ?? String(idx + 1) }));
        const currentVal = vName ? String(vars[vName] ?? '') : '';

        optionPairs.forEach((pair, idx) => {
          const lbl = document.createElement('label');
          const rad = document.createElement('input');
          rad.type = 'radio';
          rad.name = `rt_radio_${sessionId}_${grpName}`;
          rad.value = pair.value;
          rad.checked = currentVal ? currentVal === String(pair.value) : idx === 0;
          if (idx === 0 && vName && !currentVal) {
            vars[vName] = !Number.isNaN(Number(pair.value)) ? Number(pair.value) : pair.value;
          }
          rad.addEventListener('change', () => {
            if (rad.checked) {
              if (vName) vars[vName] = !Number.isNaN(Number(pair.value)) ? Number(pair.value) : pair.value;
              dispatchUiEvent('radio', evName || grpName, sessionId);
            }
          });
          lbl.appendChild(rad);
          lbl.appendChild(document.createTextNode(pair.label));
          grpBox.appendChild(lbl);
        });
        controlEl = grpBox;
      } else if (block.type === 'checkbox') {
        const chkBox = document.createElement('label');
        chkBox.className = 'rt-group';
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        const vName = String(block.variable || '').trim();
        const onVal = evalExpr(block.checkedVal ?? '1', vars);
        const offVal = evalExpr(block.uncheckedVal ?? '0', vars);
        const isChecked = Boolean(block.defaultChecked);
        chk.checked = isChecked;
        if (vName) {
          vars[vName] = isChecked ? onVal : offVal;
        }
        chk.addEventListener('change', () => {
          const nextVal = chk.checked ? onVal : offVal;
          if (vName) vars[vName] = nextVal;
          dispatchUiEvent('checkbox', evName || vName || block.label, sessionId);
        });
        chkBox.appendChild(chk);
        chkBox.appendChild(document.createTextNode(renderTemplate(block.label || 'Check', vars)));
        controlEl = chkBox;
      } else if (block.type === 'slider') {
        const sBox = document.createElement('div');
        sBox.className = 'rt-group';
        const sld = document.createElement('input');
        sld.type = 'range';
        sld.className = 'rt-slider';
        const minN = Number(evalExpr(block.min ?? 0, vars)) || 0;
        const maxN = Number(evalExpr(block.max ?? 100, vars)) || 100;
        const stepN = Number(evalExpr(block.step ?? 1, vars)) || 1;
        const initN = Number(evalExpr(block.initialVal ?? minN, vars));
        sld.min = String(minN);
        sld.max = String(maxN);
        sld.step = String(stepN);
        const startVal = Number.isFinite(initN) ? initN : minN;
        sld.value = String(startVal);
        const vName = String(block.variable || '').trim();
        if (vName) vars[vName] = startVal;

        const numReadout = document.createElement('span');
        numReadout.textContent = String(startVal);
        numReadout.style.fontFamily = 'ui-monospace, monospace';

        sld.addEventListener('input', () => {
          const num = Number(sld.value);
          numReadout.textContent = String(num);
          if (vName) vars[vName] = num;
          dispatchUiEvent('slider', evName || vName, sessionId);
        });

        sBox.appendChild(sld);
        sBox.appendChild(numReadout);
        controlEl = sBox;
      }

      if (!controlEl) return;

      if (placement === 'canvas') {
        const cy = Number(evalExpr(block.canvasY, vars)) || 0;
        const customW = parseWidthVal(block.width, vars);
        if (customW !== null) controlEl.style.width = `${customW}px`;
        controlEl.style.position = 'absolute';
        controlEl.style.left = `${(xVal / mainCanvasEl.width) * 100}%`;
        controlEl.style.top = `${(cy / mainCanvasEl.height) * 100}%`;
        canvasUiOverlayEl.appendChild(controlEl);
        return;
      }

      const targetStrip = placement === 'bottom' ? bottomUiStripEl : topUiStripEl;
      const stripKey = placement === 'bottom' ? 'bottom' : 'top';
      if (rowNum === 2) targetStrip.classList.add('two-rows');

      const wrapper = document.createElement('div');
      wrapper.className = 'ui-strip-item';
      wrapper.appendChild(controlEl);
      targetStrip.appendChild(wrapper);

      stripPlacements[stripKey].push({
        el: wrapper,
        row: rowNum,
        align: alignMode,
        xOffset: xVal,
        rawX: block.x,
        rawWidth: block.width,
        block
      });
      relayoutStrip(targetStrip, stripPlacements[stripKey]);
    }

    function sleepMs(ms, sessionId) {
      if (sessionId !== runSessionId) return Promise.reject(new Error('__ABORTED__'));
      const duration = Math.max(0, Number(ms) || 0);
      return new Promise((resolve, reject) => {
        let timerId = null;
        const cancel = () => {
          if (timerId !== null) clearTimeout(timerId);
          activeSleepCancels.delete(cancel);
          reject(new Error('__ABORTED__'));
        };
        activeSleepCancels.add(cancel);
        timerId = setTimeout(() => {
          activeSleepCancels.delete(cancel);
          if (sessionId !== runSessionId) reject(new Error('__ABORTED__'));
          else resolve();
        }, duration);
      });
    }

    function askUserModal(promptMsg) {
      return new Promise(resolve => {
        const modal = document.getElementById('inputModal');
        const title = document.getElementById('modalPromptTitle');
        const inp = document.getElementById('modalInputEl');
        const ok = document.getElementById('modalOkBtn');
        const cancel = document.getElementById('modalCancelBtn');

        title.textContent = promptMsg || '入力してください';
        inp.value = '';
        modal.style.display = 'flex';
        inp.focus();

        const finish = val => {
          modal.style.display = 'none';
          ok.onclick = null;
          cancel.onclick = null;
          inp.onkeydown = null;
          resolve(val);
        };

        ok.onclick = () => finish(inp.value);
        cancel.onclick = () => finish('');
        inp.onkeydown = e => {
          if (e.key === 'Enter') finish(inp.value);
          if (e.key === 'Escape') finish('');
        };
      });
    }

    let soundAudioContext = null;
    function getSoundAudioContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) throw new Error('このブラウザはWeb Audioに対応していません');
      if (!soundAudioContext) soundAudioContext = new AudioCtx();
      return soundAudioContext;
    }
    const INSTRUMENT_DEFS = [
      { id: 0,  label: '0: 矩形波 (Square)',                    short: '0 矩形波',          oscType: 'square',   kind: 'basic' },
      { id: 1,  label: '1: ノコギリ波 (Sawtooth)',               short: '1 ノコギリ波',      oscType: 'sawtooth', kind: 'basic' },
      { id: 2,  label: '2: 三角波 (Triangle)',                   short: '2 三角波',          oscType: 'triangle', kind: 'basic' },
      { id: 3,  label: '3: サイン波 (Sine)',                     short: '3 サイン波',        oscType: 'sine',     kind: 'basic' },
      { id: 4,  label: '4: ピアノ (Piano)',                      short: '4 ピアノ',          oscType: 'triangle', kind: 'piano' },
      { id: 5,  label: '5: エレピ (E.Piano)',                    short: '5 エレピ',          oscType: 'sine',     kind: 'epiano' },
      { id: 6,  label: '6: 弦プラック (Pluck)',                  short: '6 弦プラック',      oscType: 'sawtooth', kind: 'pluck' },
      { id: 7,  label: '7: フルート (Flute)',                    short: '7 フルート',        oscType: 'sine',     kind: 'flute' },
      { id: 8,  label: '8: リード (Clarinet/Reed)',              short: '8 リード',          oscType: 'square',   kind: 'reed' },
      { id: 9,  label: '9: ブラス・速い立ち上がり (Brass Fast)',   short: '9 ブラス(速)',      oscType: 'sawtooth', kind: 'brass_fast' },
      { id: 10, label: '10: ブラス・スウェル (Brass Swell)',       short: '10 ブラス(遅)',     oscType: 'sawtooth', kind: 'brass_swell' },
      { id: 11, label: '11: ストリングス・速い立ち上がり (Strings Fast)', short: '11 ストリングス(速)', oscType: 'sawtooth', kind: 'strings_fast' },
      { id: 12, label: '12: ストリングス・スロー (Strings Slow)',  short: '12 ストリングス(遅)', oscType: 'sawtooth', kind: 'strings_slow' },
      { id: 13, label: '13: シンセベース (Synth Bass)',          short: '13 シンセベース',   oscType: 'sawtooth', kind: 'bass_synth' },
      { id: 14, label: '14: エレキベース (Finger Bass)',         short: '14 エレキベース',   oscType: 'triangle', kind: 'bass_finger' },
      { id: 15, label: '15: スラップベース (Slap Bass)',         short: '15 スラップベース', oscType: 'sawtooth', kind: 'bass_slap' },
      { id: 16, label: '16: ウッドベース (Acoustic Bass)',       short: '16 ウッドベース',   oscType: 'sine',     kind: 'bass_wood' },
      { id: 17, label: '17: マリンバ/ベル (Bell)',               short: '17 ベル/打鍵',      oscType: 'sine',     kind: 'bell' },
      { id: 18, label: '18: 太鼓/パーカッション',                short: '18 太鼓/打楽',      oscType: 'triangle', kind: 'perc' },
      { id: 19, label: '19: SFX/シンセ効果',                   short: '19 SFX',            oscType: 'sawtooth', kind: 'sfx' },
      { id: 20, label: '20: ノイズ (White Noise)',             short: '20 ノイズ',         oscType: 'white',    kind: 'noise' }
    ];
    function getInstrumentDef(value) {
      const idx = Math.max(0, Math.min(INSTRUMENT_DEFS.length - 1, Math.floor(Number(value) || 0)));
      return INSTRUMENT_DEFS[idx];
    }
    function waveformName(value) {
      return getInstrumentDef(value).oscType;
    }
    function buildInstrumentOptionsHtml(selectedVal, mode = 'full') {
      const sel = String(Math.max(0, Math.min(INSTRUMENT_DEFS.length - 1, Math.floor(Number(selectedVal ?? 0) || 0))));
      return INSTRUMENT_DEFS.map(d => {
        const text = mode === 'short' ? d.short : d.label;
        return `<option value="${d.id}" ${sel === String(d.id) ? 'selected' : ''}>${text}</option>`;
      }).join('');
    }
    let sharedNoiseBuffer = null;
    function getDrumNoiseBuffer(ctx) {
      if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) return sharedNoiseBuffer;
      const len = ctx.sampleRate * 1.5;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      sharedNoiseBuffer = buf;
      return buf;
    }
    function playDrumAt(ctx, drumBank, pitchIdx, start, volume = 0.25) {
      const vol = Math.max(0.01, Math.min(0.6, volume));
      const p = ((pitchIdx % 12) + 12) % 12;
      if (drumBank === 1) {
        // Drum 1: Bass Drum & Snare & Clap
        if (p <= 4) {
          // Bass Drums (0: Heavy BD, 1: Standard BD, 2: Punch BD, 3: Sub BD, 4: Rim/Low Kick)
          const baseFreq = [135, 115, 155, 95, 175][p];
          const endFreq = [36, 32, 42, 28, 48][p];
          const dur = [0.22, 0.26, 0.18, 0.32, 0.14][p];
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = p === 2 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(baseFreq, start);
          osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur * 0.75);
          g.gain.setValueAtTime(vol * 1.45, start);
          g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(start); osc.stop(start + dur + 0.02);
        } else {
          // Snares & Claps (5..11)
          const dur = [0.18, 0.14, 0.24, 0.11, 0.22, 0.16, 0.28][p - 5];
          const toneFreq = [195, 230, 170, 280, 150, 320, 210][p - 5];
          const hpFreq = [900, 1200, 750, 1500, 1100, 1800, 850][p - 5];
          const noise = ctx.createBufferSource();
          noise.buffer = getDrumNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(hpFreq, start);
          const ng = ctx.createGain();
          ng.gain.setValueAtTime(vol * 0.95, start);
          ng.gain.exponentialRampToValueAtTime(0.0001, start + dur);
          noise.connect(filter); filter.connect(ng); ng.connect(ctx.destination);
          noise.start(start); noise.stop(start + dur + 0.02);
          if (p !== 9) {
            const osc = ctx.createOscillator(), og = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(toneFreq, start);
            osc.frequency.exponentialRampToValueAtTime(toneFreq * 0.45, start + dur * 0.6);
            og.gain.setValueAtTime(vol * 0.85, start);
            og.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.7);
            osc.connect(og); og.connect(ctx.destination);
            osc.start(start); osc.stop(start + dur + 0.02);
          }
        }
      } else if (drumBank === 2) {
        // Drum 2: Hi-Hat & Cymbals
        const isOpen = p >= 4;
        const dur = [0.045, 0.065, 0.09, 0.12, 0.28, 0.42, 0.55, 0.75, 0.35, 0.48, 0.65, 0.85][p];
        const hpFreq = [7500, 6500, 5500, 8200, 5200, 4400, 3800, 3200, 4800, 4000, 3500, 2900][p];
        const noise = ctx.createBufferSource();
        noise.buffer = getDrumNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = isOpen ? 'bandpass' : 'highpass';
        filter.frequency.setValueAtTime(hpFreq, start);
        if (isOpen) filter.Q.setValueAtTime(1.4, start);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * (isOpen ? 0.72 : 0.65), start);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        noise.connect(filter); filter.connect(g); g.connect(ctx.destination);
        noise.start(start); noise.stop(start + dur + 0.02);
      } else {
        // Drum 3: Taiko (Large / Medium / Small) & Electric Toms
        // 0..2: 大太鼓, 3..5: 中太鼓, 6..7: 小太鼓, 8..11: エレクトリックタム (Low/Mid/High/Hi-Q)
        if (p >= 8) {
          const eIdx = p - 8;
          const startF = [180, 250, 340, 480][eIdx];
          const endF   = [52, 72, 98, 130][eIdx];
          const dur    = [0.34, 0.29, 0.24, 0.20][eIdx];
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(startF, start);
          osc.frequency.exponentialRampToValueAtTime(endF, start + dur * 0.85);
          g.gain.setValueAtTime(vol * 1.4, start);
          g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(start); osc.stop(start + dur + 0.02);

          const subOsc = ctx.createOscillator(), sg = ctx.createGain();
          subOsc.type = 'triangle';
          subOsc.frequency.setValueAtTime(startF * 1.5, start);
          subOsc.frequency.exponentialRampToValueAtTime(endF * 0.8, start + dur * 0.45);
          sg.gain.setValueAtTime(vol * 0.55, start);
          sg.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.5);
          subOsc.connect(sg); sg.connect(ctx.destination);
          subOsc.start(start); subOsc.stop(start + dur * 0.55);
          return;
        }
        const startF = [92, 114, 138, 168, 198, 232, 310, 410][p];
        const endF   = [38, 46, 56, 68, 82, 96, 135, 185][p];
        const dur    = [0.46, 0.39, 0.33, 0.27, 0.23, 0.20, 0.14, 0.11][p];
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = p < 6 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(startF, start);
        osc.frequency.exponentialRampToValueAtTime(endF, start + dur * 0.8);
        g.gain.setValueAtTime(vol * 1.35, start);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(start); osc.stop(start + dur + 0.02);
        if (p >= 5) {
          const clickOsc = ctx.createOscillator(), cg = ctx.createGain();
          clickOsc.type = 'square';
          clickOsc.frequency.setValueAtTime(startF * 2.4, start);
          cg.gain.setValueAtTime(vol * 0.35, start);
          cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);
          clickOsc.connect(cg); cg.connect(ctx.destination);
          clickOsc.start(start); clickOsc.stop(start + 0.03);
        }
      }
    }
function playToneAt(ctx, frequency, start, duration, tailSeconds, waveform, volume = 0.22) {
  if (!(frequency > 0) || !(duration > 0)) return;
  const freq = Math.max(1, Math.min(20000, frequency));
  const dur = Math.max(0.005, duration);
  const end = start + dur;
  const safeTail = Math.max(0.01, Number.isFinite(tailSeconds) ? tailSeconds : 0.05);
  const stop = end + safeTail;
  const inst = (typeof waveform === 'object' && waveform !== null)
    ? waveform
    : (INSTRUMENT_DEFS.find(d => d.oscType === waveform) || INSTRUMENT_DEFS.find(d => d.id === Number(waveform)) || INSTRUMENT_DEFS[0]);
  const kind = inst.kind || 'basic';

  if (kind === 'noise') {
    const src = ctx.createBufferSource();
    src.buffer = getDrumNoiseBuffer(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(14000, Math.max(250, freq * 2.5)), start);
    filter.Q.setValueAtTime(1.2, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 0.85, Math.min(end, start + 0.006));
    gain.gain.setValueAtTime(volume * 0.75, end);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(start); src.stop(stop + 0.02);
    return;
  }

  if (kind === 'perc') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.min(900, freq * 1.45), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(32, freq * 0.42), Math.min(stop, start + Math.min(0.28, duration + 0.08)));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 1.35, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.min(stop, start + Math.max(0.12, duration + tailSeconds * 0.6)));
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(start); osc.stop(stop + 0.02);
    return;
  }

  if (kind === 'sfx') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, Math.min(18000, freq * 1.85)), end);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.65), stop);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.setValueAtTime(volume * 0.8, end);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(start); osc.stop(stop + 0.02);
    return;
  }

  if (kind === 'piano') {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 2, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(16000, freq * 7.5), start);
    filter.frequency.exponentialRampToValueAtTime(Math.min(12000, Math.max(220, freq * 1.8)), stop);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.28, start);
    subGain.gain.exponentialRampToValueAtTime(0.01, Math.min(stop, start + 0.25));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 1.1, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(volume * 0.45, start + Math.min(0.35, duration * 0.6 + 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc1.connect(filter);
    osc2.connect(subGain); subGain.connect(filter);
    filter.connect(gain); gain.connect(ctx.destination);
    osc1.start(start); osc2.start(start);
    osc1.stop(stop + 0.02); osc2.stop(stop + 0.02);
    return;
  }

  if (kind === 'epiano') {
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();
    carrier.type = 'sine';
    mod.type = 'sine';
    carrier.frequency.setValueAtTime(freq, start);
    mod.frequency.setValueAtTime(freq * 2, start);
    modGain.gain.setValueAtTime(freq * 0.85, start);
    modGain.gain.exponentialRampToValueAtTime(0.5, Math.min(stop, start + 0.22));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 1.05, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(volume * 0.35, Math.min(stop, end + 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    mod.connect(modGain); modGain.connect(carrier.frequency);
    carrier.connect(gain); gain.connect(ctx.destination);
    mod.start(start); carrier.start(start);
    mod.stop(stop + 0.02); carrier.stop(stop + 0.02);
    return;
  }

  if (kind === 'pluck') {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(16000, freq * 9), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(160, freq * 1.2), Math.min(stop, start + Math.max(0.12, duration * 0.85)));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 0.95, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.min(stop, start + Math.max(0.14, duration + tailSeconds * 0.7)));
    osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    osc.start(start); osc.stop(stop + 0.02);
    return;
  }

  if (kind === 'flute') {
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    over.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    over.frequency.setValueAtTime(freq * 2, start);
    overGain.gain.setValueAtTime(0.14, start);
    vib.type = 'sine';
    vib.frequency.setValueAtTime(5.2, start);
    vibGain.gain.setValueAtTime(freq * 0.012, start);
    const att = Math.min(0.06, duration * 0.35);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 1.05, start + att);
    gain.gain.setValueAtTime(volume * 0.92, end);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    vib.connect(vibGain); vibGain.connect(osc.frequency);
    osc.connect(gain); over.connect(overGain); overGain.connect(gain);
    gain.connect(ctx.destination);
    vib.start(start); osc.start(start); over.start(start);
    vib.stop(stop + 0.02); osc.stop(stop + 0.02); over.stop(stop + 0.02);
    return;
  }

  if (kind === 'reed') {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(9000, freq * 2.8), start);
    filter.Q.setValueAtTime(1.8, start);
    const att = Math.min(0.045, duration * 0.3);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 0.95, start + att);
    gain.gain.setValueAtTime(volume * 0.85, end);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    osc.start(start); osc.stop(stop + 0.02);
    return;
  }

  if (kind === 'brass_fast' || kind === 'brass_swell') {
    const isSwell = kind === 'brass_swell';
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 1.004, start);
    filter.type = 'lowpass';
    const att = isSwell
      ? Math.min(0.28, Math.max(0.09, duration * 0.65))
      : Math.min(0.035, duration * 0.2);
    filter.frequency.setValueAtTime(Math.max(160, freq * (isSwell ? 1.2 : 2.2)), start);
    filter.frequency.linearRampToValueAtTime(Math.min(15000, freq * 6.0), start + att);
    filter.frequency.setValueAtTime(Math.min(12000, freq * 4.4), end);
    filter.frequency.exponentialRampToValueAtTime(Math.max(140, freq * 1.3), stop);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 0.92, start + att);
    gain.gain.setValueAtTime(volume * 0.85, end);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc1.connect(filter); osc2.connect(filter);
    filter.connect(gain); gain.connect(ctx.destination);
    osc1.start(start); osc2.start(start);
    osc1.stop(stop + 0.02); osc2.stop(stop + 0.02);
    return;
  }

  if (kind === 'strings_fast' || kind === 'strings_slow') {
    const isSlow = kind === 'strings_slow';
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.996, start);
    osc2.frequency.setValueAtTime(freq * 1.004, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(11000, freq * (isSlow ? 3.6 : 4.6)), start);
    const att = isSlow
      ? Math.min(0.38, Math.max(0.12, duration * 0.72))
      : Math.min(0.045, duration * 0.25);
    const relStop = isSlow ? stop + 0.18 : stop;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 0.85, start + att);
    gain.gain.setValueAtTime(volume * 0.8, end);
    gain.gain.exponentialRampToValueAtTime(0.0001, relStop);
    osc1.connect(filter); osc2.connect(filter);
    filter.connect(gain); gain.connect(ctx.destination);
    osc1.start(start); osc2.start(start);
    osc1.stop(relStop + 0.02); osc2.stop(relStop + 0.02);
    return;
  }

  if (kind === 'bass_synth' || kind === 'bass_finger' || kind === 'bass_slap' || kind === 'bass_wood') {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const subGain = ctx.createGain();

    osc.frequency.setValueAtTime(freq, start);
    sub.frequency.setValueAtTime(freq * 0.5, start);
    filter.type = 'lowpass';

    if (kind === 'bass_finger') {
      osc.type = 'triangle';
      sub.type = 'sine';
      filter.frequency.setValueAtTime(Math.min(3200, freq * 3.8), start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(110, freq * 1.5), Math.min(stop, start + 0.25));
      subGain.gain.setValueAtTime(0.35, start);
    } else if (kind === 'bass_slap') {
      osc.type = 'sawtooth';
      sub.type = 'square';
      filter.Q.setValueAtTime(4.5, start);
      filter.frequency.setValueAtTime(Math.min(9500, freq * 9.0), start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(140, freq * 1.8), Math.min(stop, start + 0.14));
      subGain.gain.setValueAtTime(0.25, start);
    } else if (kind === 'bass_wood') {
      osc.type = 'sine';
      sub.type = 'triangle';
      filter.frequency.setValueAtTime(Math.min(1800, freq * 2.6), start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 1.1), Math.min(stop, start + 0.18));
      subGain.gain.setValueAtTime(0.5, start);
    } else {
      osc.type = 'sawtooth';
      sub.type = 'sine';
      filter.frequency.setValueAtTime(Math.min(6000, freq * 5.5), start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 1.4), Math.min(stop, start + Math.max(0.12, duration * 0.8)));
      subGain.gain.setValueAtTime(0.45, start);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 1.12, start + 0.005);
    if (kind === 'bass_wood') {
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.35), end);
    } else {
      gain.gain.setValueAtTime(volume * 0.9, end);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(filter); sub.connect(subGain); subGain.connect(filter);
    filter.connect(gain); gain.connect(ctx.destination);
    osc.start(start); sub.start(start);
    osc.stop(stop + 0.02); sub.stop(stop + 0.02);
    return;
  }

  if (kind === 'bell') {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 2.756, start);
    g2.gain.setValueAtTime(0.32, start);
    g2.gain.exponentialRampToValueAtTime(0.001, Math.min(stop, start + 0.22));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume * 1.05, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc1.connect(gain); osc2.connect(g2); g2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(start); osc2.start(start);
    osc1.stop(stop + 0.02); osc2.stop(stop + 0.02);
    return;
  }

  // 基本波形（矩形波・ノコギリ波・三角波・サイン波）
  const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = inst.oscType || 'square';
      osc.frequency.setValueAtTime(freq, start);
      const attack = Math.min(0.006, dur * 0.2);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + attack);
      gain.gain.setValueAtTime(volume, end);
      // ★linearRamp にすることで、指定した余音(tail)の時間をフルに使ってスーッと美しく消える
      gain.gain.linearRampToValueAtTime(0.0001, stop);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(start); osc.stop(stop + 0.03);
}
    function parseSingleMmlTrack(source, defaultWaveform = null) {
      const text=String(source||'').toLowerCase();
      let i=0,octave=4,defaultLength=4,tempo=120,volume=8,cursor=0,tieNext=false;
      let trackWaveform = defaultWaveform, drumBank = 0;
      const events=[];
      const readNum=fallback=>{const m=text.slice(i).match(/^\d+/);if(!m)return fallback;i+=m[0].length;return Number(m[0]);};
      const parseNoteToken = () => {
        const ch = text[i++];
        if (ch === '>') { octave = Math.min(8, octave + 1); return null; }
        if (ch === '<') { octave = Math.max(0, octave - 1); return null; }
        if (!'cdefgab'.includes(ch)) return null;
        let accidental = 0;
        if (text[i] === '+' || text[i] === '#') { accidental = 1; i++; }
        else if (text[i] === '-') { accidental = -1; i++; }
        const pitchIdx = ({c:0,d:2,e:4,f:5,g:7,a:9,b:11}[ch]) + accidental;
        const midi = (octave + 1) * 12 + pitchIdx;
        const frequency = 440 * Math.pow(2, (midi - 69) / 12);
        return { midi, frequency, pitchIdx };
      };
      while(i<text.length){
        const ch=text[i++];
        if(/\s|,/.test(ch))continue;
        if(ch==='@'){
          const sub=text[i];
          if(sub==='w'){i++;const w=readNum(0);trackWaveform=getInstrumentDef(w);drumBank=0;continue;}
          if(sub==='d'){i++;drumBank=Math.max(1,Math.min(3,readNum(1)));continue;}
          const w=readNum(0);trackWaveform=getInstrumentDef(w);drumBank=0;continue;
        }
        if(ch==='t'){tempo=Math.max(20,Math.min(400,readNum(tempo)));continue;}
        if(ch==='o'){octave=Math.max(0,Math.min(8,readNum(octave)));continue;}
        if(ch==='l'){defaultLength=Math.max(1,Math.min(128,readNum(defaultLength)));continue;}
        if(ch==='v'){volume=Math.max(0,Math.min(15,readNum(volume)));continue;}
        if(ch==='>'){octave=Math.min(8,octave+1);continue;}
        if(ch==='<'){octave=Math.max(0,octave-1);continue;}
        if(ch==='&'||ch==='^'){tieNext=true;continue;}
        if(ch==='['){
          const chordNotes=[];
          while(i<text.length && text[i]!==']'){
            if(/\s|,/.test(text[i])){i++;continue;}
            const nt=parseNoteToken();
            if(nt)chordNotes.push(nt);
            else if(text[i]!==']')i++;
          }
          if(text[i]===']')i++;
          const denom=readNum(defaultLength);
          const dotted=text[i]==='.';if(dotted)i++;
          const duration=(60000/tempo)*(4/Math.max(1,denom))*(dotted?1.5:1)/1000;
          for(const nt of chordNotes){
            events.push({frequency:nt.frequency,midi:nt.midi,pitchIdx:nt.pitchIdx,start:cursor,duration,volume,waveform:trackWaveform,drumBank});
          }
          tieNext=false;
          cursor+=duration;
          continue;
        }
        if(ch==='r'||'cdefgab'.includes(ch)){
          let accidental=0;if(text[i]==='+'||text[i]==='#'){accidental=1;i++;}else if(text[i]==='-'){accidental=-1;i++;}
          const denom=readNum(defaultLength);const dotted=text[i]==='.';if(dotted)i++;
          const duration=(60000/tempo)*(4/Math.max(1,denom))*(dotted?1.5:1)/1000;
          if(ch==='r'){events.push({frequency:0,start:cursor,duration,volume:0});tieNext=false;}
          else {
            const pitchIdx=({c:0,d:2,e:4,f:5,g:7,a:9,b:11}[ch])+accidental;
            const midi=(octave+1)*12+pitchIdx;
            const frequency=440*Math.pow(2,(midi-69)/12);
            const prev=events[events.length-1];
            if(tieNext&&prev&&!drumBank&&prev.frequency===frequency&&prev.waveform===trackWaveform&&prev.start+prev.duration>=cursor-.0001){
              prev.duration+=duration;
            } else {
              events.push({frequency,midi,pitchIdx,start:cursor,duration,volume,waveform:trackWaveform,drumBank});
            }
            tieNext=false;
          }
          cursor+=duration;continue;
        }
      }
      return {events,total:cursor};
    }
    function parseMmlSequence(source, defaultWaveform = null) {
      const tracks = String(source || '').split(/\s*\/\s*/).filter(s => s.trim().length > 0);
      if (tracks.length <= 1) return parseSingleMmlTrack(source, defaultWaveform);
      const allEvents = [];
      let maxTotal = 0;
      for (const tr of tracks) {
        const parsed = parseSingleMmlTrack(tr, defaultWaveform);
        allEvents.push(...parsed.events);
        if (parsed.total > maxTotal) maxTotal = parsed.total;
      }
      allEvents.sort((a, b) => a.start - b.start);
      return { events: allEvents, total: maxTotal };
    }
    async function runMml(masterVol, mml, sessionId) {
      const volNum = Math.max(0, Math.min(10, Number(masterVol ?? 8)));
      if (volNum <= 0) {
        const parsedSilent = parseMmlSequence(mml, INSTRUMENT_DEFS[0]);
        await sleepMs(parsedSilent.total * 1000, sessionId);
        return;
      }
      const masterScale = volNum / 8;
      const ctx = getSoundAudioContext();
      if (ctx.state === 'suspended') await ctx.resume();
      const parsed = parseMmlSequence(mml, INSTRUMENT_DEFS[0]);
      const start = ctx.currentTime + 0.025;
      const tail = 0.12;
      for (const ev of parsed.events) {
        if (sessionId !== runSessionId) return;
        if (ev.volume > 0) {
          if (ev.drumBank > 0) {
            playDrumAt(ctx, ev.drumBank, ev.pitchIdx, start + ev.start, 0.26 * (ev.volume / 15) * masterScale);
          } else if (ev.frequency > 0) {
            playToneAt(ctx, ev.frequency, start + ev.start, ev.duration, tail, ev.waveform || INSTRUMENT_DEFS[0], 0.22 * (ev.volume / 15) * masterScale);
          }
        }
      }
      await sleepMs(parsed.total * 1000, sessionId);
    }

    async function executeSequence(seq, vars, callCtx, sessionId) {
      if (!Array.isArray(seq)) return null;
      const labels = new Map();
      seq.forEach((b, idx) => {
        if (b.type === 'label' && b.name) {
          labels.set(String(b.name).trim(), idx);
        }
      });

      let ip = 0;
      let jumpCounter = 0;

      // GOTO は現在のブロック列にラベルがなければ、呼び出し元へジャンプ要求を返す。
      // 呼び出し元の FOR / WHILE / LOOP / IF などを順に抜け、ラベルを持つ階層で再開する。
      const handleChildSignal = retSig => {
        if (retSig === 'return') return 'return';
        if (retSig && retSig.type === 'goto') {
          if (labels.has(retSig.target)) {
            ip = labels.get(retSig.target);
            return 'jump';
          }
          return 'propagate';
        }
        return 'continue';
      };

      while (ip < seq.length) {
        if (sessionId !== runSessionId) throw new Error('__ABORTED__');
        const b = seq[ip++];

        switch (b.type) {
          case 'label':
            break;

          case 'goto': {
            const target = String(b.target || '').trim();
            if (++jumpCounter > 3000) throw new Error('GOTOジャンプ回数が上限(3000)を超えました');
            if (labels.has(target)) {
              ip = labels.get(target);
            } else {
              return { type: 'goto', target };
            }
            break;
          }

          case 'gosub': {
            const subName = String(b.target || '').trim();
            const subBlk = subroutines.find(s => s.type === 'sub' && String(s.name).trim() === subName);
            if (!subBlk) throw new Error(`サブルーチン "${subName}" が見つかりません`);
            if (callCtx.depth > 40) throw new Error('GOSUBの入れ子が深すぎます');
            callCtx.depth++;
            const subSig = await executeSequence(subBlk.body || [], vars, callCtx, sessionId);
            callCtx.depth--;
            if (subSig === 'return') break;
            if (subSig && subSig.type === 'goto') {
              if (labels.has(subSig.target)) { ip = labels.get(subSig.target); break; }
              return subSig;
            }
            break;
          }

          case 'return':
            return 'return';

          case 'wait': {
            const ms = Number(evalExpr(b.ms, vars)) || 0;
            await sleepMs(ms, sessionId);
            if (screenSpritesEnabled) { screenSpriteFrameOpen = false; screenBgFrameOpen = false; }
            break;
          }

          case 'play': {
            const rawVol = evalExpr(b.volume ?? 8, vars);
            const masterVol = Math.max(0, Math.min(10, Number.isFinite(Number(rawVol)) ? Number(rawVol) : 8));
            const isLoopOn = () => {
              const lv = evalExpr(b.loop ?? 0, vars);
              return lv === 1 || lv === '1' || String(lv).trim().toLowerCase() === 'true';
            };

            do {
              if (sessionId !== runSessionId) break;
              const mmlText = renderTemplate(b.mml ?? '', vars);
              if (!mmlText.trim()) break; // 空MML時の無限ループ防止
              await runMml(masterVol, mmlText, sessionId);
            } while (isLoopOn() && sessionId === runSessionId);
            break;
          }
          case 'beep': {
            const ctx = getSoundAudioContext();
            if (ctx.state === 'suspended') await ctx.resume();

            const frequency = Math.max(1, Math.min(20000, Number(evalExpr(b.frequency ?? 440, vars)) || 440));
            const durationMs = Math.max(1, Math.min(60000, Number(evalExpr(b.duration ?? 200, vars)) || 200));
            const tailMs = Math.max(1, Math.min(5000, Number(evalExpr(b.tail ?? 120, vars)) || 120));
            const waveform = waveformName(evalExpr(b.waveform ?? 0, vars));

            const start = ctx.currentTime + 0.02;
            const tailSec = Math.max(0.005, tailMs / 1000);
            const totalDurSec = Math.max(durationMs, tailMs) / 1000;

            // ★弦を弾く（プラック）サウンドの生成
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            osc.type = waveform;
            osc.frequency.setValueAtTime(frequency, start);

            // 弦の倍音フィルター（弾いた瞬間に明るく開き、減衰とともにまろやかになる）
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(16000, frequency * 6), start);
            filter.frequency.exponentialRampToValueAtTime(Math.max(100, frequency * 1.1), start + tailSec);

            // 弦を弾くアタック（3msで立ち上がり）→ 余音(tail)の長さに応じて直ちにポーンと指数減衰
            const volume = 0.25;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.linearRampToValueAtTime(volume, start + 0.003);

            // 余音(tail)の時間をかけて弦の響きが自然に対数減衰
            const decayConstant = Math.max(0.003, tailSec / 2.8);
            gain.gain.setTargetAtTime(0, start + 0.003, decayConstant);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start(start);
            osc.stop(start + tailSec * 1.5 + 0.05);

            // ブロックの待機時間
            await sleepMs(durationMs, sessionId);
            break;
          }

          case 'let': {
            const rows = Array.isArray(b.assignments) && b.assignments.length
              ? b.assignments
              : [{ variable: b.variable, value: b.value }];
            for (const row of rows) {
              const vName = String(row.variable || '').trim();
              if (!vName) continue;
              let rhs = String(row.value ?? '0').trim();
              const fullAssignment = rhs.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
              if (fullAssignment && fullAssignment[1].toLowerCase() === vName.toLowerCase()) rhs = fullAssignment[2];
              const value = evalExpr(rhs, vars);
              setRuntimeVar(vars, vName, value); // ★既存の大文字/小文字キーがあればそこに代入
            }
            break;
          }

          case 'array_set': {
            if (Array.isArray(b.mapData)) { const name = String(b.name || 'A').trim(); if (name) vars[name] = b.mapData.map(row => Array.isArray(row) ? row.slice() : row); break; }
            if (b.inputMode === 'literal') { const name = String(b.name || 'A').trim(); if (name) vars[name] = parseArrayLiteral(b.literal || (b.dimensions === '2' ? '{{0}}' : '{0}'), vars); break; }
            for (const row of (b.assignments || [])) {
              const name = String(b.name || row.name || 'A').trim();
              if (!name) continue;
              if (!Array.isArray(vars[name])) vars[name] = [];
              const i = Math.max(0, Math.floor(Number(evalExpr(row.index1 ?? '0', vars)) || 0));
              const value = evalExpr(row.value ?? '0', vars);
              if ((b.dimensions || row.dimensions) === '2') {
                const j = Math.max(0, Math.floor(Number(evalExpr(row.index2 ?? '0', vars)) || 0));
                if (!Array.isArray(vars[name][i])) vars[name][i] = [];
                vars[name][i][j] = value;
              } else {
                vars[name][i] = value;
              }
            }
            break;
          }

          case 'input': {
            const vName = String(b.variable || '').trim();
            const ans = await askUserModal(renderTemplate(b.prompt, vars));
            if (sessionId !== runSessionId) throw new Error('__ABORTED__');
            if (vName) {
              vars[vName] = ans !== '' && !Number.isNaN(Number(ans)) ? Number(ans) : ans;
            }
            break;
          }

          case 'print': {
            for (const item of multiRowsForBlock(b)) {
              let txt;
              const raw = String(item.text ?? '').trim();
              if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
                txt = renderTemplate(raw.slice(1, -1), vars);
              } else if (raw.includes('{')) {
                txt = renderTemplate(raw, vars);
              } else {
                const v = evalExpr(raw, vars);
                txt = (v === undefined || v === null) ? '' : String(v);
              }
              const x = Number(evalExpr(item.x, vars)) || 0, y = Number(evalExpr(item.y, vars)) || 0;
              const sz = Math.max(8, Number(evalExpr(item.size, vars)) || 24);
              activeDrawCtx.fillStyle = resolveBlockColor({ ...b, ...item }, vars);
              activeDrawCtx.font = `bold ${sz}px sans-serif`;
              activeDrawCtx.fillText(txt, x, y);
              markScreenDirty();
            }
            break;
          }

          case 'clear':
            if (activeSpriteDrawing) activeDrawCtx.clearRect(0, 0, spriteSizePixels, spriteSizePixels);
            else {
              if (screenSpritesEnabled) { screenSpriteInstances = []; screenSpriteFrameOpen = true; screenBgInstances = []; screenBgFrameOpen = true; }
              clearScreenOnly();
            }
            break;

          case 'color':
            vars.__textColor = resolveBlockColor(b, vars);
            break;

          case 'screen': {
            const res = Number(evalExpr(b.resolution ?? 1, vars)) === 0 ? 0 : 1;
            const mode = Number(evalExpr(b.display ?? 1, vars));
            const requestedSpriteSize = Number(evalExpr(b.spriteSize ?? 0, vars)) === 1 ? 16 : 8;
            if (requestedSpriteSize !== spriteSizePixels) resetSpriteAtlas(requestedSpriteSize);
            screenGraphicsEnabled = mode !== 0;
            screenSpritesEnabled = mode === 3;
            screenBackgroundColor = resolveScreenColor(b, vars, 'bg');
            vars.__textColor = resolveScreenColor(b, vars, 'text');
            vars.__bgColor = screenBackgroundColor;
            const scale = res === 0 ? 2 : 1;
            screenScale = scale;
            if (screenSpritesEnabled) {
              screenBackCtx.setTransform(scale, 0, 0, scale, 0, 0);
              activeDrawCtx = screenBackCtx;
              screenBackDirty = false;
              screenSpriteInstances = [];
              screenSpriteFrameOpen = false;
              screenBgInstances = [];
              screenBgFrameOpen = false;
              startScreenRefresh();
            } else {
              stopScreenRefresh();
              activeDrawCtx = ctx;
              ctx.setTransform(scale, 0, 0, scale, 0, 0);
            }
            clearScreenOnly();
            break;
          }

          case 'sprite_register': {
            const base = Math.max(0, Math.floor(Number(evalExpr(b.number ?? 0, vars)) || 0));
            const cols = 256 / spriteSizePixels;
            for (let i = 0; i < (b.body || []).length; i++) {
              const slot = b.body[i]; const spriteNo = base + i; const col = spriteNo % cols; const row = Math.floor(spriteNo / cols);
              ensureSpriteAtlasRow(row);
              const off = document.createElement('canvas'); off.width = spriteSizePixels; off.height = spriteSizePixels;
              const offCtx = off.getContext('2d'); offCtx.clearRect(0, 0, off.width, off.height);
              const previousCtx = activeDrawCtx, previousSprite = activeSpriteDrawing, previousGraphics = screenGraphicsEnabled;
              activeDrawCtx = offCtx; activeSpriteDrawing = true; screenGraphicsEnabled = true;
              try { await executeSequence(slot.body || [], vars, callCtx, sessionId); } finally { activeDrawCtx = previousCtx; activeSpriteDrawing = previousSprite; screenGraphicsEnabled = previousGraphics; }

              // ★パレット0番（黒）を透明色として抜く
              const offData = offCtx.getImageData(0, 0, spriteSizePixels, spriteSizePixels);
              for (let px = 0; px < offData.data.length; px += 4) {
                if (offData.data[px] === 0 && offData.data[px + 1] === 0 && offData.data[px + 2] === 0) {
                  offData.data[px + 3] = 0;
                }
              }
              offCtx.putImageData(offData, 0, 0);

              spriteAtlasCtx.clearRect(col * spriteSizePixels, row * spriteSizePixels, spriteSizePixels, spriteSizePixels);
              spriteAtlasCtx.drawImage(off, col * spriteSizePixels, row * spriteSizePixels);
              spriteRegistry.set(spriteNo, { x: col * spriteSizePixels, y: row * spriteSizePixels });
            }
            break;
          }
          case 'bg_register': {
            const base = Math.max(0, Math.floor(Number(evalExpr(b.number ?? 0, vars)) || 0));
            const cols = 256 / spriteSizePixels;
            for (let i = 0; i < (b.body || []).length; i++) {
              const slot = b.body[i]; const tileNo = base + i; const col = tileNo % cols; const row = Math.floor(tileNo / cols);
              ensureBgAtlasRow(row);
              const off = document.createElement('canvas'); off.width = spriteSizePixels; off.height = spriteSizePixels;
              const offCtx = off.getContext('2d'); offCtx.clearRect(0, 0, off.width, off.height);
              const previousCtx = activeDrawCtx, previousSprite = activeSpriteDrawing, previousGraphics = screenGraphicsEnabled;
              activeDrawCtx = offCtx; activeSpriteDrawing = true; screenGraphicsEnabled = true;
              try { await executeSequence(slot.body || [], vars, callCtx, sessionId); } finally { activeDrawCtx = previousCtx; activeSpriteDrawing = previousSprite; screenGraphicsEnabled = previousGraphics; }

              // ★パレット0番（黒）を透明色として抜く
              const offData = offCtx.getImageData(0, 0, spriteSizePixels, spriteSizePixels);
              for (let px = 0; px < offData.data.length; px += 4) {
                if (offData.data[px] === 0 && offData.data[px + 1] === 0 && offData.data[px + 2] === 0) {
                  offData.data[px + 3] = 0;
                }
              }
              offCtx.putImageData(offData, 0, 0);

              bgAtlasCtx.clearRect(col * spriteSizePixels, row * spriteSizePixels, spriteSizePixels, spriteSizePixels);
              bgAtlasCtx.drawImage(off, col * spriteSizePixels, row * spriteSizePixels);
              bgRegistry.set(tileNo, { x: col * spriteSizePixels, y: row * spriteSizePixels });
            }
            break;
          }
          case 'bg_show': {
            const n = Math.max(0, Math.floor(Number(evalExpr(b.number ?? 0, vars)) || 0));
            const source = b.source === 'sprite' ? 'sprite' : 'bg';
            const map = source === 'sprite' ? spriteRegistry : bgRegistry;
            if (map.has(n)) {
              if (!screenSpritesEnabled) {
                screenSpritesEnabled = true;
                activeDrawCtx = screenBackCtx;
                startScreenRefresh();
              }
              // マス座標を画面ドット座標へ変換（8*8設定なら8倍、16*16設定なら16倍）
              const tileGridSize = Math.max(8, Number(spriteSizePixels) || 8);
              const tileX = Number(evalExpr(b.x ?? 0, vars)) || 0;
              const tileY = Number(evalExpr(b.y ?? 0, vars)) || 0;

              if (!screenBgFrameOpen) { screenBgInstances = []; screenBgFrameOpen = true; }
              screenBgInstances.push({
                number: n,
                x: Math.round(tileX * tileGridSize),
                y: Math.round(tileY * tileGridSize),
                source
              });
              screenBackDirty = true;
            }
            break;
          }
          case 'sprite_show': {
            const n = Math.max(0, Math.floor(Number(evalExpr(b.number ?? 0, vars)) || 0));
            const source = b.source === 'bg' ? 'bg' : 'sprite';
            const spriteMap = source === 'bg' ? bgRegistry : spriteRegistry;
            const pos = spriteMap.get(n);
            if (pos) {
              // ★スプライト/BG描画ループを自動起動
              if (!screenSpritesEnabled) {
                screenSpritesEnabled = true;
                activeDrawCtx = screenBackCtx;
                startScreenRefresh();
              }
              const x = Number(evalExpr(b.x ?? 0, vars)) || 0, y = Number(evalExpr(b.y ?? 0, vars)) || 0;
              const scale = Math.max(0.01, Number(evalExpr(b.scale ?? 1, vars)) || 1);
              const deg = Math.max(-360, Math.min(360, Number(evalExpr(b.deg ?? 0, vars)) || 0));
              if (!screenSpriteFrameOpen) {
                screenSpriteInstances = [];
                screenSpriteFrameOpen = true;
              }
              screenSpriteInstances.push({ number: n, x, y, scale, deg, source });
              screenBackDirty = true;
            }
            break;
          }

          case 'point_get': {
            if (!screenGraphicsEnabled) break;
            for (const item of multiRowsForBlock(b)) { const x=Math.round(Number(evalExpr(item.x,vars))||0),y=Math.round(Number(evalExpr(item.y,vars))||0);const scale=mainCanvasEl.width/(activeDrawCtx.getTransform&&activeDrawCtx.getTransform().a===2?320:640);const sx=Math.max(0,Math.min(mainCanvasEl.width-1,Math.round(x*scale))),sy=Math.max(0,Math.min(mainCanvasEl.height-1,Math.round(y*scale)));const pix=activeDrawCtx.getImageData(sx,sy,1,1).data;if(item.rVar)vars[String(item.rVar).trim()]=pix[0];if(item.gVar)vars[String(item.gVar).trim()]=pix[1];if(item.bVar)vars[String(item.bVar).trim()]=pix[2]; }
            break;
          }

          case 'point': {
            if (!screenGraphicsEnabled) break;
            for (const item of multiRowsForBlock(b)) { const x=Number(evalExpr(item.x,vars))||0, y=Number(evalExpr(item.y,vars))||0, rad=Math.max(1,Number(evalExpr(item.size,vars))||4); activeDrawCtx.fillStyle=resolveBlockColor({...b,...item},vars); activeDrawCtx.beginPath(); activeDrawCtx.arc(x,y,rad,0,Math.PI*2); activeDrawCtx.fill(); } markScreenDirty();
            break;
          }

          case 'rect': {
            if (!screenGraphicsEnabled) break;
            for (const item of multiRowsForBlock(b)) {
              const x = Number(evalExpr(item.x, vars)) || 0;
              const y = Number(evalExpr(item.y, vars)) || 0;
              const w = Number(evalExpr(item.w, vars)) || 0;
              const h = Number(evalExpr(item.h, vars)) || 0;
              const cx = Number(evalExpr(item.cx ?? 0, vars)) || 0;
              const cy = Number(evalExpr(item.cy ?? 0, vars)) || 0;
              const deg = Math.max(-360, Math.min(360, Number(evalExpr(item.deg ?? 0, vars)) || 0));
              const col = resolveBlockColor({ ...b, ...item }, vars);

              activeDrawCtx.save();
              // 左上(x, y)からの相対位置(cx, cy)を絶対回転軸とする
              activeDrawCtx.translate(x + cx, y + cy);
              if (deg !== 0) {
                activeDrawCtx.rotate((deg * Math.PI) / 180);
              }

              activeDrawCtx.fillStyle = col;
              activeDrawCtx.strokeStyle = col;
              activeDrawCtx.lineWidth = 2;

              const fm = evalExpr(item.fill ?? '0', vars);
              const isFilled = fm === 1 || fm === true || String(fm).trim() === '1' || String(fm).trim().toLowerCase() === 'true';

              if (isFilled) {
                activeDrawCtx.fillRect(-cx, -cy, w, h);
              } else {
                activeDrawCtx.strokeRect(-cx, -cy, w, h);
              }
              activeDrawCtx.restore();
            }
            markScreenDirty();
            break;
          }

          case 'circle': {
            if (!screenGraphicsEnabled) break;
            for (const item of multiRowsForBlock(b)) {
              const x = Number(evalExpr(item.x, vars)) || 0;
              const y = Number(evalExpr(item.y, vars)) || 0;
              const rad = Math.max(0, Number(evalExpr(item.r, vars)) || 0);
              const ex = Math.max(0.001, Number(evalExpr(item.ex ?? 1, vars)) || 1);
              const ey = Math.max(0.001, Number(evalExpr(item.ey ?? 1, vars)) || 1);
              const deg = Math.max(-360, Math.min(360, Number(evalExpr(item.deg ?? 0, vars)) || 0));
              const rotation = (deg * Math.PI) / 180;

              // ★開始角・終了角（度からラジアンに変換）
              const startDeg = Number(evalExpr(item.startAngle ?? 0, vars)) || 0;
              const endDeg = Number(evalExpr(item.endAngle ?? 360, vars)) || 360;
              const startRad = (startDeg * Math.PI) / 180;
              const endRad = (endDeg * Math.PI) / 180;
              const arcType = String(item.arcType ?? 'pie'); // 'arc': 弧のみ, 'pie': 弧と中心線

              const rx = rad * ex;
              const ry = rad * ey;
              const col = resolveBlockColor({ ...b, ...item }, vars);

              activeDrawCtx.fillStyle = col;
              activeDrawCtx.strokeStyle = col;
              activeDrawCtx.lineWidth = 2;
              activeDrawCtx.beginPath();

              const angleDiff = Math.abs(endDeg - startDeg);
              const isFullCircle = angleDiff >= 360;

              if (arcType === 'arc') {
                // 【弧のみ】中心線は引かず、塗りつぶしは常に無し（線のみ）
                activeDrawCtx.ellipse(x, y, rx, ry, rotation, startRad, endRad);
                activeDrawCtx.stroke();
              } else {
                // 【弧と中心までの線（扇形）】
                if (isFullCircle) {
                  activeDrawCtx.ellipse(x, y, rx, ry, rotation, startRad, endRad);
                } else {
                  // 中心から開始点へ移動 → 弧を描画 → closePathで中心へ閉じる
                  activeDrawCtx.moveTo(x, y);
                  activeDrawCtx.ellipse(x, y, rx, ry, rotation, startRad, endRad);
                  activeDrawCtx.closePath();
                }

                const rawFill = typeof item.fill === 'boolean' ? item.fill : evalExpr(item.fill ?? '0', vars);
                const isFilled = rawFill === true || rawFill === 1 || String(rawFill).trim().toLowerCase() === 'true' || String(rawFill).trim() === '1';

                if (isFilled) activeDrawCtx.fill();
                else activeDrawCtx.stroke();
              }
            }
            markScreenDirty();
            break;
          }

          case 'line': {
            if (!screenGraphicsEnabled) break;
            for (const item of multiRowsForBlock(b)) { const x1=Number(evalExpr(item.x1,vars))||0,y1=Number(evalExpr(item.y1,vars))||0,x2=Number(evalExpr(item.x2,vars))||0,y2=Number(evalExpr(item.y2,vars))||0;activeDrawCtx.strokeStyle=resolveBlockColor({...b,...item},vars);activeDrawCtx.lineWidth=Math.max(1,Number(evalExpr(item.width,vars))||2);activeDrawCtx.beginPath();activeDrawCtx.moveTo(x1,y1);activeDrawCtx.lineTo(x2,y2);activeDrawCtx.stroke(); } markScreenDirty();
            break;
          }

          case 'button': case 'textbox': case 'number_input': case 'radio': case 'checkbox': case 'slider':
            for (const item of multiRowsForBlock(b)) createRuntimeUiElement({ ...b, ...item, type: b.type }, vars, sessionId);
            break;

          case 'event_if': {
            const ok =
              String(vars.__EVENT_TYPE || '') === String(b.eventType || '') &&
              String(vars.__EVENT_NAME || '') === String(b.targetName || '') &&
              String(vars.__EVENT_PHASE || 'DOWN') === String(b.eventPhase || 'DOWN');
            if (ok) {
              const retSig = await executeSequence(b.body || [], vars, callCtx, sessionId);
              const flow = handleChildSignal(retSig);
              if (flow === 'return') return 'return';
              if (flow === 'propagate') return retSig;
            }
            break;
          }

          case 'if': {
            let cond = false;
            if (b.condMode === 'expr' && b.condExpr) {
              const res = evalExpr(b.condExpr, vars);
              cond = isTruthy(res);
            } else {
              const lhs = evalExpr(b.leftExpr, vars);
              const rhs = evalExpr(b.rightExpr, vars);
              cond = evalCondition(lhs, b.op, rhs);
            }
            const retSig = await executeSequence(cond ? (b.body || []) : (b.elseBody || []), vars, callCtx, sessionId);
            const flow = handleChildSignal(retSig);
            if (flow === 'return') return 'return';
            if (flow === 'propagate') return retSig;
            break;
          }

          case 'for': {
            const vName = String(b.variable || 'i').trim() || 'i';
            const stepVal = Number(evalExpr(b.step, vars)) || 1;
            const startVal = Number(evalExpr(b.start, vars)) || 0;
            const endVal = Number(evalExpr(b.end, vars)) || 0;
            let iter = 0;
            for (let cur = startVal; stepVal > 0 ? cur <= endVal : cur >= endVal; cur += stepVal) {
              if (sessionId !== runSessionId) throw new Error('__ABORTED__');
              if (++iter > 10000) throw new Error('FORループが上限(5000)を超えました');
              vars[vName] = cur;
              const retSig = await executeSequence(b.body || [], vars, callCtx, sessionId);
              const flow = handleChildSignal(retSig);
              if (flow === 'return') return 'return';
              if (flow === 'propagate') return retSig;
              if (flow === 'jump') break;
              if (iter % getAutoYieldInterval(32) === 0) await sleepMs(0, sessionId);
            }
            break;
          }

          case 'while': {
            let iter = 0;
            while (true) {
              if (sessionId !== runSessionId) throw new Error('__ABORTED__');
              const cVal = Number(evalExpr(b.cond, vars));
              if (Number.isNaN(cVal) || cVal !== 1) break;
              if (++iter > 3000) throw new Error('WHILEループが上限(3000)を超えました');
              const retSig = await executeSequence(b.body || [], vars, callCtx, sessionId);
              const flow = handleChildSignal(retSig);
              if (flow === 'return') return 'return';
              if (flow === 'propagate') return retSig;
              if (flow === 'jump') break;
              if (iter % getAutoYieldInterval(120) === 0) await sleepMs(0, sessionId);
            }
            break;
          }

          case 'loop_count': {
            const rawCount = Number(evalExpr(b.count, vars));
            const times = Number.isFinite(rawCount) ? Math.max(0, Math.floor(rawCount)) : 0;
            if (times > 10000) throw new Error('LOOP回数が上限(5000)を超えました');
            for (let i = 0; i < times; i++) {
              if (sessionId !== runSessionId) throw new Error('__ABORTED__');
              const retSig = await executeSequence(b.body || [], vars, callCtx, sessionId);
              const flow = handleChildSignal(retSig);
              if (flow === 'return') return 'return';
              if (flow === 'propagate') return retSig;
              if (flow === 'jump') break;
              if (i > 0 && i % getAutoYieldInterval(120) === 0) await sleepMs(0, sessionId);
            }
            break;
          }

          case 'select': {
            const targetVal = evalExpr(b.expr, vars);
            let matched = null;
            for (const c of (b.cases || [])) {
              // CASE dpad_up のような未定義の識別子は、イベント名リテラルとして扱う。
              // IVENT に格納された文字列 "dpad_up" と正しく比較できるようにする。
              const rawCaseValue = String(c.value ?? '').trim();
              const caseVal = /^[A-Za-z_][A-Za-z0-9_]*$/.test(rawCaseValue) &&
                !Object.prototype.hasOwnProperty.call(vars, rawCaseValue)
                  ? rawCaseValue
                  : evalExpr(c.value, vars);
              if (evalCondition(targetVal, '=', caseVal)) {
                matched = c;
                break;
              }
            }
            const branchList = matched ? (matched.body || []) : (b.elseBody || []);
            const retSig = await executeSequence(branchList, vars, callCtx, sessionId);
            const flow = handleChildSignal(retSig);
            if (flow === 'return') return 'return';
            if (flow === 'propagate') return retSig;
            break;
          }
        }
      }
      return null;
    }

    async function executeRootSequence(seq, vars, callCtx, sessionId) {
      const sig = await executeSequence(seq, vars, callCtx, sessionId);
      if (sig && sig.type === 'goto') {
        throw new Error(`GOTO先ラベル "${sig.target}" が見つかりません`);
      }
      return sig;
    }

    // HOLD対象の入力状態。スプライトモードのrequestAnimationFrameから毎フレーム参照する。
    const heldInputStates = new Map();
    const holdDispatchBusy = new Set();

    function setHeldInput(kind, target, pressed) {
      const key = `${kind}:${target}`;
      if (pressed) heldInputStates.set(key, { kind, target });
      else heldInputStates.delete(key);
    }

    function dispatchHeldInputEvents() {
      if (!screenSpritesEnabled || !runSessionId) return;
      for (const [key, input] of heldInputStates) {
        if (holdDispatchBusy.has(key)) continue;
        holdDispatchBusy.add(key);
        dispatchUiEvent(input.kind, input.target, runSessionId, 'HOLD')
          .catch(() => {})
          .finally(() => holdDispatchBusy.delete(key));
      }
    }

    async function dispatchUiEvent(evKind, evTarget, sessionId, evPhase = 'DOWN') {
      if (!sessionId || sessionId !== runSessionId) return;
      const matchedRules = program.filter(b => {
        if (b.type !== 'rule_event') return false;
        const kindOk = !b.eventType || b.eventType === 'any' || b.eventType === evKind;
        const targetName = String(b.targetName || '').trim();
        const nameOk = !targetName || targetName === '*' || targetName === String(evTarget || '').trim();
        const phaseOk = String(b.eventPhase || 'DOWN') === String(evPhase || 'DOWN');
        return kindOk && nameOk && phaseOk;
      });

      if (matchedRules.length === 0) return;
      rtVars.__EVENT_TYPE = evKind;
      rtVars.__EVENT_NAME = evTarget;
      rtVars.__EVENT_PHASE = evPhase;
      btnStop.disabled = false;
      execStatusEl.textContent = `イベント実行中 (${evTarget})`;
      try {
        for (const r of matchedRules) {
          // イベント名を「すべて」にしたルールだけ、実際に発生したイベント名を指定変数へ保存する。
          if (!String(r.targetName || '').trim() || String(r.targetName).trim() === '*') {
            const eventVarName = String(r.eventNameVar || '').trim();
            if (eventVarName) rtVars[eventVarName] = String(evTarget ?? '');
          }
          clearScreenOnly();
          await executeRootSequence(r.body || [], rtVars, { depth: 0 }, sessionId);
        }
        if (sessionId === runSessionId) {
          execStatusEl.textContent = t('statusEventWait');
        }
      } catch (err) {
        if (err.message === '__ABORTED__') {
          execStatusEl.textContent = t('statusStopped');
        } else {
          execStatusEl.textContent = t('statusError');
        }
      } finally {
        btnStop.disabled = true;
      }
    }

    const normalizeEventKey = e => ({
      ' ': 'SPACE',
      'Escape': 'ESC',
      'Control': 'CTRL',
      'ControlLeft': 'CTRL',
      'ControlRight': 'CTRL',
      'Shift': 'SHIFT',
      'Alt': 'ALT',
      'ArrowUp': 'UP',
      'ArrowDown': 'DOWN',
      'ArrowLeft': 'LEFT',
      'ArrowRight': 'RIGHT'
    }[e.key] || e.key.toUpperCase());

    // 入力イベントは実行画面の上にポインターがある間だけ受け付ける。
    // ワークスペースやパレット上でのクリック・キー入力はBASIC側へ伝播させない。
    const executionEventPanel = document.querySelector('.right-panel');
    let pointerInsideExecutionPanel = false;
    executionEventPanel?.addEventListener('pointerenter', () => { pointerInsideExecutionPanel = true; });
    executionEventPanel?.addEventListener('pointerleave', () => {
      pointerInsideExecutionPanel = false;
      for (const key of [...heldInputStates.keys()]) {
        if (key.startsWith('key:') || key.startsWith('mouse:')) heldInputStates.delete(key);
      }
    });

    document.addEventListener('keydown', e => {
      if (!pointerInsideExecutionPanel || !runSessionId) return;
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
      const keyName = normalizeEventKey(e);
      setHeldInput('key', keyName, true);
      if (!e.repeat && program.some(b => b.type === 'rule_event' && b.eventType === 'key' && String(b.targetName || '').toUpperCase() === keyName)) {
        dispatchUiEvent('key', keyName, runSessionId, 'DOWN');
      }
    });

    document.addEventListener('keyup', e => {
      const keyName = normalizeEventKey(e);
      setHeldInput('key', keyName, false);
      if (!pointerInsideExecutionPanel || !runSessionId) return;
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
      if (program.some(b => b.type === 'rule_event' && b.eventType === 'key' && String(b.targetName || '').toUpperCase() === keyName)) {
        dispatchUiEvent('key', keyName, runSessionId, 'UP');
      }
    });

    const mouseButtonName = e => e.button === 0 ? 'left' : e.button === 1 ? 'middle' : e.button === 2 ? 'right' : `button${e.button}`;
    executionEventPanel?.addEventListener('mousedown', e => {
      const name = mouseButtonName(e);
      if (runSessionId) {
        setHeldInput('mouse', name, true);
        dispatchUiEvent('mouse', name, runSessionId, 'DOWN');
      }
    });
    window.addEventListener('mouseup', e => {
      const name = mouseButtonName(e);
      setHeldInput('mouse', name, false);
      if (runSessionId && pointerInsideExecutionPanel) dispatchUiEvent('mouse', name, runSessionId, 'UP');
    });
    window.addEventListener('blur', () => heldInputStates.clear());
    mainCanvasEl.addEventListener('contextmenu', e => e.preventDefault());

    // 実行キャンバスのPNG保存とMP4録画
    const btnSaveExecutionPng = document.getElementById('btnSaveExecutionPng');
    const btnRecordExecution = document.getElementById('btnRecordExecution');
    let executionRecorder = null;
    let executionRecordChunks = [];

    function makeCaptureFileName(ext) {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      return `BlockBasic_${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.${ext}`;
    }

    function downloadCaptureBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    btnSaveExecutionPng.addEventListener('click', () => {
      try {
        mainCanvasEl.toBlob(blob => {
          if (!blob) {
            execStatusEl.textContent = 'PNG画像を保存できませんでした';
            return;
          }
          downloadCaptureBlob(blob, makeCaptureFileName('png'));
          execStatusEl.textContent = 'PNG画像を保存しました';
        }, 'image/png');
      } catch (err) {
        execStatusEl.textContent = 'PNG画像を保存できませんでした';
      }
    });

    function setRecordingUi(recording) {
      btnRecordExecution.classList.toggle('recording', recording);
      btnRecordExecution.title = recording ? 'MP4動画の録画を停止して保存' : 'MP4動画の録画を開始';
      btnRecordExecution.setAttribute('aria-label', recording ? '動画録画を停止して保存' : '動画録画を開始');
    }

    function startExecutionRecording() {
      if (!mainCanvasEl.captureStream || typeof MediaRecorder === 'undefined') {
        execStatusEl.textContent = 'このブラウザは動画録画に対応していません';
        return;
      }
      const mp4Types = [
        'video/mp4;codecs="avc1.42E01E"',
        'video/mp4;codecs="avc1.64001F"',
        'video/mp4'
      ];
      const mimeType = mp4Types.find(type => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type));
      if (!mimeType) {
        execStatusEl.textContent = 'このブラウザはMP4形式の録画に対応していません';
        return;
      }
      try {
        const stream = mainCanvasEl.captureStream(30);
        executionRecordChunks = [];
        executionRecorder = new MediaRecorder(stream, { mimeType });
        executionRecorder.addEventListener('dataavailable', event => {
          if (event.data && event.data.size > 0) executionRecordChunks.push(event.data);
        });
        executionRecorder.addEventListener('stop', () => {
          stream.getTracks().forEach(track => track.stop());
          const blob = new Blob(executionRecordChunks, { type: 'video/mp4' });
          executionRecordChunks = [];
          executionRecorder = null;
          setRecordingUi(false);
          if (blob.size > 0) {
            downloadCaptureBlob(blob, makeCaptureFileName('mp4'));
            execStatusEl.textContent = 'MP4動画を保存しました';
          } else {
            execStatusEl.textContent = '動画データがありません';
          }
        }, { once: true });
        executionRecorder.addEventListener('error', () => {
          stream.getTracks().forEach(track => track.stop());
          executionRecorder = null;
          executionRecordChunks = [];
          setRecordingUi(false);
          execStatusEl.textContent = '動画録画中にエラーが発生しました';
        }, { once: true });
        executionRecorder.start(250);
        setRecordingUi(true);
        execStatusEl.textContent = '● 録画中';
      } catch (err) {
        executionRecorder = null;
        setRecordingUi(false);
        execStatusEl.textContent = 'MP4録画を開始できませんでした';
      }
    }

    btnRecordExecution.addEventListener('click', () => {
      if (executionRecorder && executionRecorder.state !== 'inactive') {
        executionRecorder.stop();
      } else {
        startExecutionRecording();
      }
    });
    executionEventPanel?.addEventListener('wheel', e => {
      if (runSessionId) dispatchUiEvent('mouse', e.deltaY < 0 ? 'wheel_up' : 'wheel_down', runSessionId);
    }, { passive: true });

    let gamepadPrevious = {};
    let gamepadPollHandle = null;
    let gamepadEventsArmed = false;
    const gamepadConnectedLogged = new Set();

    function pollGamepads() {
      if (!navigator.getGamepads) return;
      let pads;
      try {
        pads = navigator.getGamepads();
      } catch (err) {
        return;
      }
      for (const pad of pads) {
        if (!pad || pad.connected === false) continue;
        if (!gamepadConnectedLogged.has(pad.index)) {
          gamepadConnectedLogged.add(pad.index);
        }
        pad.buttons.forEach((btn, i) => {
          const key = `${pad.index}:button${i}`;
          const pressed = !!btn && (!!btn.pressed || Number(btn.value) > 0.5);
          setHeldInput('gamepad', `button${i}`, pressed);
          const dpadNames = { 12: 'dpad_up', 13: 'dpad_down', 14: 'dpad_left', 15: 'dpad_right' };
          if (dpadNames[i]) setHeldInput('gamepad', dpadNames[i], pressed);
          if (gamepadEventsArmed && runSessionId && pressed !== !!gamepadPrevious[key]) {
            const phase = pressed ? 'DOWN' : 'UP';
            dispatchUiEvent('gamepad', `button${i}`, runSessionId, phase);
            if (dpadNames[i]) dispatchUiEvent('gamepad', dpadNames[i], runSessionId, phase);
          }
          gamepadPrevious[key] = pressed;
        });
        pad.axes.forEach((axis, i) => {
          const key = `${pad.index}:axis${i}`;
          const pressed = Math.abs(Number(axis) || 0) > 0.25;
          setHeldInput('gamepad', `axis${i}`, pressed);
          if (gamepadEventsArmed && runSessionId && pressed !== !!gamepadPrevious[key]) {
            dispatchUiEvent('gamepad', `axis${i}`, runSessionId, pressed ? 'DOWN' : 'UP');
          }
          gamepadPrevious[key] = pressed;
        });
      }
    }

    function startGamepadPolling() {
      if (gamepadPollHandle) return;
      pollGamepads();
      gamepadPollHandle = setInterval(() => {
        // スプライトモード中は画面更新ループ側で毎フレーム取得する。
        if (!screenSpritesEnabled) pollGamepads();
      }, 50);
    }

    window.addEventListener('gamepadconnected', e => {
      gamepadPrevious = {};
      gamepadConnectedLogged.add(e.gamepad.index);
      pollGamepads();
      startGamepadPolling();
    });

    window.addEventListener('gamepaddisconnected', e => {
      gamepadConnectedLogged.delete(e.gamepad.index);
      // 切断されたコントローラーのHOLD状態を解除
      for (const key of [...heldInputStates.keys()]) {
        if (key.startsWith('gamepad:')) heldInputStates.delete(key);
      }
      Object.keys(gamepadPrevious).forEach(key => {
        if (key.startsWith(`${e.gamepad.index}:`)) delete gamepadPrevious[key];
      });
    });

    window.addEventListener('focus', pollGamepads);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) pollGamepads();
    });
    startGamepadPolling();

    async function preloadSpriteImagesFromRestoredProgram() {
      try {
        const registrations = [];
        const bgRegistrations = [];
        let savedSize = 8;
        let foundScreenSize = false;
        const scan = list => {
          for (const b of (list || [])) {
            if (b.type === 'screen' && !foundScreenSize) { savedSize = Number(b.spriteSize ?? 0) === 1 ? 16 : 8; foundScreenSize = true; }
            if (b.type === 'sprite_register') registrations.push(b);
            if (b.type === 'bg_register') bgRegistrations.push(b);
            scan(b.body); scan(b.elseBody);
            if (Array.isArray(b.cases)) for (const c of b.cases) scan(c.body);
          }
        };
        scan(program);
        scan(subroutines);
        // SCREEN MODE の保存設定は、画像登録ブロックがなくても起動時に反映する。
        resetSpriteAtlas(savedSize);
        if (!registrations.length && !bgRegistrations.length) return;
        const preloadVars = { __color: '#0f172a', __textColor: '#0f172a' };
        for (const sv of setupVars || []) {
          const key = String(sv.name || '').trim();
          if (key) preloadVars[key] = evalExpr(sv.value, preloadVars);
        }
        const oldGraphics = screenGraphicsEnabled;
        screenGraphicsEnabled = true;
        for (const reg of registrations) { await executeSequence([reg], preloadVars, { depth: 0 }, runSessionId); }
        for (const reg of bgRegistrations) { await executeSequence([reg], preloadVars, { depth: 0 }, runSessionId); }
        screenGraphicsEnabled = oldGraphics;
      } catch (e) {
        // 起動時のプレビュー用プリロードに失敗しても、通常実行には影響させない。
      }
    }

    function applyRestoredScreenSettings() {
      let screenBlock = null;
      const scan = list => {
        for (const b of (list || [])) {
          if (!screenBlock && b.type === 'screen') screenBlock = b;
          if (!screenBlock) { scan(b.body); scan(b.elseBody); }
          if (!screenBlock && Array.isArray(b.cases)) for (const c of b.cases) scan(c.body);
          if (screenBlock) return;
        }
      };
      scan(program);
      if (!screenBlock) scan(subroutines);
      if (!screenBlock) return;

      const vars = { __color: '#0f172a', __textColor: '#0f172a' };
      for (const sv of setupVars || []) {
        const key = String(sv.name || '').trim();
        if (key) vars[key] = evalExpr(sv.value, vars);
      }
      const res = Number(evalExpr(screenBlock.resolution ?? 1, vars)) === 0 ? 0 : 1;
      const mode = Number(evalExpr(screenBlock.display ?? 1, vars));
      const requestedSize = Number(evalExpr(screenBlock.spriteSize ?? 0, vars)) === 1 ? 16 : 8;
      if (requestedSize !== spriteSizePixels) resetSpriteAtlas(requestedSize);
      screenGraphicsEnabled = mode !== 0;
      screenSpritesEnabled = mode === 3;
      screenBackgroundColor = resolveScreenColor(screenBlock, vars, 'bg');
      vars.__textColor = resolveScreenColor(screenBlock, vars, 'text');
      vars.__bgColor = screenBackgroundColor;
      screenScale = res === 0 ? 2 : 1;
      ctx.setTransform(screenScale, 0, 0, screenScale, 0, 0);
      if (screenSpritesEnabled) {
        screenBackCtx.setTransform(screenScale, 0, 0, screenScale, 0, 0);
        activeDrawCtx = screenBackCtx;
      } else {
        activeDrawCtx = ctx;
      }
      clearScreenOnly();
    }

    async function runProgram() {
      // 実行開始時にだけ、次回起動用のプログラムを保存
      saveProgramForNextLaunch();
      cancelAllSleeps();
      stopScreenRefresh();
      activeDrawCtx = ctx;
      screenBackCtx.setTransform(1, 0, 0, 1, 0, 0);
      screenBackCtx.clearRect(0, 0, screenBackCanvas.width, screenBackCanvas.height);
      resetSpriteAtlas(8);
      const sid = ++runSessionId;
      btnStop.disabled = false;
      execStatusEl.textContent = t('statusRunning');
      rtVars = { __color: '#0f172a', __textColor: '#0f172a' };
      screenGraphicsEnabled = true;
      screenSpritesEnabled = false;
      screenBackgroundColor = '#ffffff';
      screenScale = 1;
      screenSpriteInstances = [];
      screenSpriteFrameOpen = false;
      screenBgInstances = [];
      screenBgFrameOpen = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      activeDrawCtx = ctx;

      clearScreenOnly();
      clearUiStripsAndOverlay();

      for (const sv of setupVars) {
        const k = String(sv.name || '').trim();
        if (k) rtVars[k] = evalExpr(sv.value, rtVars);
      }

      gamepadEventsArmed = true;
      startGamepadPolling();
      const startRules = program.filter(b => b.type === 'rule_start');
      if (startRules.length === 0) {
        btnStop.disabled = true;
        execStatusEl.textContent = t('statusIdle');
        return;
      }

      try {
        for (const r of startRules) {
          await executeRootSequence(r.body || [], rtVars, { depth: 0 }, sid);
        }
        if (sid === runSessionId) {
          const hasEvents = program.some(b => b.type === 'rule_event');
          execStatusEl.textContent = hasEvents ? t('statusEventWait') : t('statusDone');
        }
      } catch (err) {
        if (err.message === '__ABORTED__') {
          execStatusEl.textContent = t('statusStopped');
        } else {
          execStatusEl.textContent = t('statusError');
        }
      } finally {
        btnStop.disabled = true;
        if (!program.some(b => b.type === 'rule_event')) stopScreenRefresh();
      }
    }

    const mainLayout = document.querySelector('main');
      const btnToggleExecution = document.getElementById('btnToggleExecution');
      const rightPanelEl = document.querySelector('.right-panel');
      const EXEC_PANEL_POS_KEY = 'blockbasic.executionPanel.position.v1';

      function saveExecutionPanelPosition() {
        if (!rightPanelEl) return;
        const r = rightPanelEl.getBoundingClientRect();
        try { localStorage.setItem(EXEC_PANEL_POS_KEY, JSON.stringify({ left: Math.round(r.left), top: Math.round(r.top) })); } catch (e) {}
      }

      function restoreExecutionPanelPosition() {
        try {
          const saved = JSON.parse(localStorage.getItem(EXEC_PANEL_POS_KEY) || 'null');
          if (!saved || !Number.isFinite(saved.left) || !Number.isFinite(saved.top)) return;
          const maxLeft = Math.max(8, window.innerWidth - rightPanelEl.offsetWidth - 8);
          const maxTop = Math.max(8, window.innerHeight - rightPanelEl.offsetHeight - 8);
          rightPanelEl.style.left = Math.max(8, Math.min(saved.left, maxLeft)) + 'px';
          rightPanelEl.style.top = Math.max(8, Math.min(saved.top, maxTop)) + 'px';
          rightPanelEl.style.transform = 'none';
        } catch (e) {}
      }

      // タイトルバーをドラッグして移動。位置はブラウザ内に保存。
      const executionPanelHead = rightPanelEl && rightPanelEl.querySelector('.panel-head');
      if (executionPanelHead) {
        executionPanelHead.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          if (e.target.closest('button, input, select, a')) return;
          const rect = rightPanelEl.getBoundingClientRect();
          const offsetX = e.clientX - rect.left;
          const offsetY = e.clientY - rect.top;
          rightPanelEl.style.left = rect.left + 'px';
          rightPanelEl.style.top = rect.top + 'px';
          rightPanelEl.style.transform = 'none';
          executionPanelHead.setPointerCapture(e.pointerId);
          const move = ev => {
            const left = Math.max(0, Math.min(window.innerWidth - rightPanelEl.offsetWidth, ev.clientX - offsetX));
            const top = Math.max(0, Math.min(window.innerHeight - 48, ev.clientY - offsetY));
            rightPanelEl.style.left = left + 'px';
            rightPanelEl.style.top = top + 'px';
          };
          const finish = () => {
            executionPanelHead.removeEventListener('pointermove', move);
            executionPanelHead.removeEventListener('pointerup', finish);
            executionPanelHead.removeEventListener('pointercancel', finish);
            saveExecutionPanelPosition();
          };
          executionPanelHead.addEventListener('pointermove', move);
          executionPanelHead.addEventListener('pointerup', finish);
          executionPanelHead.addEventListener('pointercancel', finish);
          e.preventDefault();
        });
      }
      window.addEventListener('resize', () => {
        if (!rightPanelEl || mainLayout.classList.contains('execution-hidden')) return;
        const r = rightPanelEl.getBoundingClientRect();
        rightPanelEl.style.left = Math.max(0, Math.min(r.left, window.innerWidth - rightPanelEl.offsetWidth)) + 'px';
        rightPanelEl.style.top = Math.max(0, Math.min(r.top, window.innerHeight - 48)) + 'px';
        saveExecutionPanelPosition();
      });

      function setExecutionPanelVisible(visible) {
        mainLayout.classList.toggle('execution-visible', visible);
        mainLayout.classList.toggle('execution-hidden', !visible);
        btnToggleExecution.textContent = visible ? t('toolbarExecutionOn') : t('toolbarExecutionOff');
        if (visible) restoreExecutionPanelPosition();

        requestAnimationFrame(() => {
          relayoutStrip(topUiStripEl, stripPlacements.top);
          relayoutStrip(bottomUiStripEl, stripPlacements.bottom);
        });
      }

      const btnCloseExecution =
          document.getElementById('btnCloseExecution');

        btnCloseExecution.addEventListener('click', () => {
          setExecutionPanelVisible(false);
        });
        
      btnToggleExecution.addEventListener('click', () => {
        const visible = mainLayout.classList.contains('execution-hidden');
        setExecutionPanelVisible(visible);
      });
      // =========================================================
