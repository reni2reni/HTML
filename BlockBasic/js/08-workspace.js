// ワークスペース描画・編集
    // 7. Workspace Rendering, Summary Mode & Controls
    // =========================================================
    function esc(v) {
      return String(v ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[ch]));
    }

    function hexOrDefault(c) {
      return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : '#0f172a';
    }

    const varDropdownMenuEl = document.getElementById('varDropdownMenu');
    let activeVarTargetInput = null;
    let activeVarInsertMode = 'expr';
    let wasTargetFocusedAtOpen = false;
    let savedSelStart = null;
    let savedSelEnd = null;

    function getAvailableVariables() {
      const vars = new Set();
      (setupVars || []).forEach(v => {
        const name = String(v.name || '').trim();
        if (name) vars.add(name);
      });
      const scan = list => {
        if (!Array.isArray(list)) return;
        for (const b of list) {
          if (
            (b.type === 'let' || b.type === 'input' || b.type === 'textbox' ||
              b.type === 'radio' || b.type === 'checkbox' || b.type === 'slider' || b.type === 'for') &&
            b.variable
          ) {
            vars.add(String(b.variable).trim());
          }
          if (b.type === 'point_get') {
            if (b.rVar) vars.add(String(b.rVar).trim());
            if (b.gVar) vars.add(String(b.gVar).trim());
            if (b.bVar) vars.add(String(b.bVar).trim());
          }
          scan(b.body);
          scan(b.elseBody);
          if (Array.isArray(b.cases)) {
            for (const c of b.cases) scan(c.body);
          }
        }
      };
      scan(program);
      scan(subroutines);
      return Array.from(vars).filter(Boolean);
    }

    function recordSelectionPos(el) {
      if (el && typeof el.selectionStart === 'number') {
        savedSelStart = el.selectionStart;
        savedSelEnd = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.selectionStart;
      }
    }

    function openVarDropdown(btnEl, inputEl, mode = 'expr') {
      wasTargetFocusedAtOpen = (document.activeElement === inputEl);
      if (wasTargetFocusedAtOpen) {
        recordSelectionPos(inputEl);
      } else {
        savedSelStart = null;
        savedSelEnd = null;
      }
      const vars = getAvailableVariables();
      activeVarTargetInput = inputEl;
      activeVarInsertMode = mode;

      if (vars.length === 0) {
        varDropdownMenuEl.innerHTML = `<div class="var-empty">${esc(t('varEmpty'))}</div>`;
      } else {
        varDropdownMenuEl.innerHTML = vars.map(v =>
          `<button type="button" data-var-name="${esc(v)}"><span>𝑥 ${esc(v)}</span></button>`
        ).join('');
      }

      const rect = btnEl.getBoundingClientRect();
      varDropdownMenuEl.style.display = 'block';
      const menuW = Math.max(140, varDropdownMenuEl.offsetWidth || 150);
      const menuH = varDropdownMenuEl.offsetHeight || 160;
      const left = Math.min(rect.left, window.innerWidth - menuW - 8);
      const top = (rect.bottom + menuH > window.innerHeight)
        ? Math.max(8, rect.top - menuH - 4)
        : rect.bottom + 4;
      varDropdownMenuEl.style.left = left + 'px';
      varDropdownMenuEl.style.top = top + 'px';
    }

    function hideVarDropdown() {
      varDropdownMenuEl.style.display = 'none';
      activeVarTargetInput = null;
    }

    varDropdownMenuEl.addEventListener('mousedown', e => e.preventDefault());

    document.addEventListener('selectionchange', () => {
      const ae = document.activeElement;
      if (ae && ae.tagName === 'INPUT' && ae.type === 'text' && wsBodyEl.contains(ae)) {
        focusedTextInput = ae;
        recordSelectionPos(ae);
      }
    });

    varDropdownMenuEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-var-name]');
      if (!btn || !activeVarTargetInput) return;
      const varName = btn.dataset.varName;
      const el = activeVarTargetInput;

      if (editStartSnapshot === null) {
        editStartSnapshot = snapshotState();
      }

      const isCursorActive = wasTargetFocusedAtOpen || (document.activeElement === el);

      if (activeVarInsertMode === 'replace' || !isCursorActive) {
        el.value = varName;
        el.focus();
        if (typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(varName.length, varName.length);
        }
        savedSelStart = varName.length;
        savedSelEnd = varName.length;
      } else {
        const s = (document.activeElement === el && typeof el.selectionStart === 'number')
          ? el.selectionStart
          : (savedSelStart !== null ? savedSelStart : el.value.length);
        const end = (document.activeElement === el && typeof el.selectionEnd === 'number')
          ? el.selectionEnd
          : (savedSelEnd !== null ? savedSelEnd : s);
        const safeS = Math.max(0, Math.min(s, el.value.length));
        const safeE = Math.max(safeS, Math.min(end, el.value.length));

        el.value = el.value.slice(0, safeS) + varName + el.value.slice(safeE);
        const pos = safeS + varName.length;
        el.focus();
        if (typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(pos, pos);
        }
        savedSelStart = pos;
        savedSelEnd = pos;
      }

      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      hideVarDropdown();
    });

    document.addEventListener('click', e => {
      if (!varDropdownMenuEl.contains(e.target) && !e.target.closest('.var-picker-btn')) {
        hideVarDropdown();
      }
    });

    function fld(key, label, value, cls = '', varMode = null) {
      const dispLabel = trFieldLabel(label);
      const btnTitle = varMode === 'replace' ? t('varPickSelect') : t('varPickInsert');
      const btnHtml = varMode
        ? `<button type="button" class="var-picker-btn" data-var-mode="${varMode}" title="${esc(btnTitle)}">𝑥▾</button>`
        : '';
      return `<label>${esc(dispLabel)}<span class="var-input-wrap"><input type="text" class="${cls}" data-key="${key}" value="${esc(value)}">${btnHtml}</span></label>`;
    }

    function angleFld(key, label, value) {
      return `<label>${esc(trFieldLabel(label))}<span class="var-input-wrap"><input type="number" min="-360" max="360" step="1" class="narrow" data-key="${key}" value="${esc(value ?? '0')}" title="-360〜360度"></span></label>`;
    }

    function eventVariableOptionsHtml() {
      const names = new Set();
      function scan(list) {
        if (!Array.isArray(list)) return;
        for (const b of list) {
          if (b.type === 'rule_event' && (!String(b.targetName || '').trim() || String(b.targetName || '').trim() === '*') && String(b.eventNameVar || '').trim()) {
            names.add(String(b.eventNameVar).trim());
          }
          scan(b.body); scan(b.elseBody);
          for (const c of (b.cases || [])) scan(c.body);
        }
      }
      scan(program);
      const opts = ['<option value="__EVENT_NAME">発生したイベント名（共通）</option>'];
      for (const name of [...names].sort()) opts.push(`<option value="${esc(name)}">${esc(name)}</option>`);
      return opts.join('');
    }

    function eventNameExprField(key, label, value) {
      const dispLabel = trFieldLabel(label);
      return `<label>${esc(dispLabel)}<span class="var-input-wrap"><input type="text" data-key="${key}" value="${esc(value)}"><button type="button" class="var-picker-btn" data-var-mode="expr" title="${esc(t('varPickInsert'))}">𝑥▾</button><select class="event-variable-select" data-target-key="${key}" title="イベント名変数を選択"><option value="">イベント名▼</option>${eventVariableOptionsHtml()}</select></span></label>`;
    }

    function colorControls(b) {
      const mode = b.colorMode || 'picker';
      const rk = b.type === 'circle' ? 'cr' : 'r';
      const gk = b.type === 'circle' ? 'cg' : 'g';
      const bk = b.type === 'circle' ? 'cb' : 'b';
      const modeSel = `<label>${esc(trFieldLabel('色指定'))}<select data-key="colorMode">
        <option value="screen" ${mode === 'screen' ? 'selected' : ''}>SCREEN TEXT色</option>
        <option value="picker" ${mode === 'picker' ? 'selected' : ''}>Picker</option>
        <option value="rgb" ${mode === 'rgb' ? 'selected' : ''}>${esc(trOptionText('RGB(変数可)'))}</option>
        <option value="palette" ${mode === 'palette' ? 'selected' : ''}>${esc(trOptionText('256色パレット'))}</option>
        <option value="expr" ${mode === 'expr' ? 'selected' : ''}>${esc(trOptionText('式を保持'))}</option>
      </select></label>`;
      if (mode === 'screen') return modeSel;
      if (mode === 'expr') return modeSel + fld('colorExpr', '色の式', b.colorExpr ?? 'RGB(0, 0, 0)', '', 'expr');
      if (mode === 'palette') {
        const idx = b.paletteIndex ?? '0';
        return modeSel + fld('paletteIndex', 'パレット番号', idx, 'narrow', 'expr') +
          `<button type="button" class="palette-picker-trigger" title="${esc(trOptionText('256色レインボーパレット'))}" style="width:24px;height:24px;padding:0;border:1px solid #334155;border-radius:5px;background:linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red);cursor:pointer;flex:0 0 auto;"></button>`;
      }
      if (mode === 'rgb') {
        return modeSel +
          fld(rk, 'R', b[rk] ?? '0', 'narrow', 'expr') +
          fld(gk, 'G', b[gk] ?? '0', 'narrow', 'expr') +
          fld(bk, 'B', b[bk] ?? '0', 'narrow', 'expr');
      }
      return modeSel + `<label>${esc(trFieldLabel('色'))}<input type="color" data-key="color" value="${esc(hexOrDefault(b.color))}"></label>`;
    }

    function screenColorControls(b, prefix, caption) {
      const cap = prefix === 'text' ? 'text' : 'bg';
      const modeKey = `${cap}ColorMode`, colorKey = `${cap}Color`, exprKey = `${cap}ColorExpr`, palKey = `${cap}PaletteIndex`;
      const mode = b[modeKey] || 'picker';
      let html = `<div class="screen-color-group"><strong>${esc(trFieldLabel(caption))}</strong><label>${esc(trFieldLabel('色指定'))}<select data-key="${modeKey}"><option value="picker" ${mode==='picker'?'selected':''}>${esc(trOptionText('Picker'))}</option><option value="rgb" ${mode==='rgb'?'selected':''}>${esc(trOptionText('RGB(変数可)'))}</option><option value="palette" ${mode==='palette'?'selected':''}>${esc(trOptionText('256色パレット'))}</option><option value="expr" ${mode==='expr'?'selected':''}>${esc(trOptionText('式を保持'))}</option></select></label>`;
      if (mode === 'rgb') html += fld(`${cap}R`, 'R', b[`${cap}R`] ?? '0', 'narrow', 'expr') + fld(`${cap}G`, 'G', b[`${cap}G`] ?? '0', 'narrow', 'expr') + fld(`${cap}B`, 'B', b[`${cap}B`] ?? '0', 'narrow', 'expr');
      else if (mode === 'palette') html += fld(palKey, 'パレット番号', b[palKey] ?? '0', 'narrow', 'expr') +
        `<button type="button" class="palette-picker-trigger" title="${esc(trOptionText('256色レインボーパレット'))}" style="width:24px;height:24px;padding:0;border:1px solid #334155;border-radius:5px;background:linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red);cursor:pointer;flex:0 0 auto;"></button>`;

      else if (mode === 'expr') html += fld(exprKey, '色の式', b[exprKey] ?? '#ffffff', '', 'expr');
      else html += `<label>${esc(trFieldLabel('色'))}<input type="color" data-key="${colorKey}" value="${esc(hexOrDefault(b[colorKey] || (prefix==='text'?'#0f172a':'#ffffff')))}"></label>`;
      return html + '</div>';
    }

    function resolveScreenColor(block, vars, prefix) {
      const mode = block[`${prefix}ColorMode`] || 'picker';
      if (mode === 'rgb') {
        const r = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[`${prefix}R`] ?? 0, vars)) || 0)));
        const g = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[`${prefix}G`] ?? 0, vars)) || 0)));
        const b = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[`${prefix}B`] ?? 0, vars)) || 0)));
        return `rgb(${r}, ${g}, ${b})`;
      }
      if (mode === 'palette') {
        const n = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[`${prefix}PaletteIndex`] ?? 0, vars)) || 0)));
        return palette256Color(n);
      }
      if (mode === 'expr') return evalColorValue(block[`${prefix}ColorExpr`], vars) || (prefix==='text'?'#0f172a':'#ffffff');
      return evalColorValue(block[`${prefix}Color`], vars) || (prefix==='text'?'#0f172a':'#ffffff');
    }

    function colorDesc(b) {
      if (b.colorMode === 'screen') return 'SCREEN TEXT色';
      if (b.colorMode === 'expr') return b.colorExpr || '色の式';
      if (b.colorMode === 'palette') return `PAL(${b.paletteIndex ?? '0'})`;
      if (b.colorMode === 'rgb') {
        const rk = b.type === 'circle' ? 'cr' : 'r';
        const gk = b.type === 'circle' ? 'cg' : 'g';
        const bk = b.type === 'circle' ? 'cb' : 'b';
        return `rgb(${b[rk]},${b[gk]},${b[bk]})`;
      }
      return b.color || '#0f172a';
    }

    function normalizeAlignMode(align) {
      if (align === 'coord') return 'coord';
      if (align === 'right' || align === 'right-auto') return 'right-auto';
      return 'left-auto';
    }

    function uiPlacementFields(b) {
      const mode = normalizeAlignMode(b.align);
      const isCoord = mode === 'coord';
      const xFieldHtml = fld('x', 'X座標', b.x, 'narrow', 'expr')
        .replace('<input ', `<input ${isCoord ? '' : 'disabled '}style="${isCoord ? '' : 'opacity:0.5;cursor:not-allowed;'}" `);

      return `
        <label>${esc(trFieldLabel('配置'))}<select data-key="placement">
          <option value="top" ${b.placement === 'top' ? 'selected' : ''}>${esc(trOptionText('実行パネルの上'))}</option>
          <option value="bottom" ${b.placement === 'bottom' ? 'selected' : ''}>${esc(trOptionText('実行パネルの下'))}</option>
          <option value="canvas" ${b.placement === 'canvas' ? 'selected' : ''}>${esc(trOptionText('パネル内'))}</option>
        </select></label>
        <label>${esc(trFieldLabel('行'))}<select data-key="row">
          <option value="1" ${String(b.row) !== '2' ? 'selected' : ''}>${esc(trOptionText('1行目'))}</option>
          <option value="2" ${String(b.row) === '2' ? 'selected' : ''}>${esc(trOptionText('2行目'))}</option>
        </select></label>
        <label>${esc(trFieldLabel('整列'))}<select data-key="align">
          <option value="left-auto" ${mode === 'left-auto' ? 'selected' : ''}>${esc(trOptionText('左詰め自動'))}</option>
          <option value="right-auto" ${mode === 'right-auto' ? 'selected' : ''}>${esc(trOptionText('右詰め自動'))}</option>
          <option value="coord" ${mode === 'coord' ? 'selected' : ''}>${esc(trOptionText('座標'))}</option>
        </select></label>
        ${xFieldHtml}
        ${fld('width', '幅', b.width, 'narrow', 'expr')}
        ${fld('canvasY', 'パネル内Y', b.canvasY, 'narrow', 'expr')}
      `;
    }

    function blockTitle(type) {
      if (currentLang === 'en' && BLOCK_TITLES_EN[type]) return BLOCK_TITLES_EN[type];
      return {
        rule_start: '▶ ルール：起動時（上から1回実行）',
        rule_event: '⚡ ルール：イベント発生時',
        event_if: '⚡ EventIF イベント判定',
        sub: '🧩 SUB サブルーチン定義',
        wait: '⏱ WAIT 待機', play: '🎵 PLAY 音楽再生（MML）', beep: '🔔 BEEP 単音再生',
        label: '🏷 LABEL ラベル',
        print: '📝 PRINT 表示',
        input: '⌨ INPUT 入力取得',
        clear: '🧽 CLS 画面クリア',
        point: '• PSET 点描画',
        point_get: '🎨 POINT 色取得',
        rect: '▰ RECT 四角形',
        circle: '◯ CIRCLE 円',
        line: '／ LINE 線',
        screen: '🖥️ SCREEN MODE 画面設定',
        sprite_register: '🧩 SPRITE REGISTER スプライト登録', sprite_slot: '🧩 スプライト画像スロット', sprite_show: '👾 SPRITE SHOW スプライト表示',
        bg_register: '🧱 BG REGISTER BGタイル登録', bg_slot: '🧱 BGタイル画像スロット', bg_show: '🌄 BG SHOW BGタイル表示',
        button: '🔘 BUTTON ボタン',
        textbox: '🔤 TEXTBOX テキスト欄',
        number_input: '🔢 NUMINPUT 数値入力',
        radio: '🔘 RADIO ラジオボタン',
        checkbox: '☑ CHECKBOX チェック',
        slider: '🎚 SLIDER スライダー',
        if: '🔶 IF / ELSE 条件分岐',
        for: '🔁 FOR / NEXT 繰り返し',
        while: '🔄 WHILE 条件繰り返し',
        loop_count: '🔂 LOOP 回数繰り返し',
        select: '🔀 SELECT 複数分岐',
        let: '🔢 LET 変数代入',
        array_set: '▦ 配列 代入',
        gosub: '📞 GOSUB サブルーチン呼出',
        goto: '↪ GOTO ラベル移動',
        return: '↩ RETURN 戻る'
      }[type] || type;
    }

    function blockSummary(b) {
      switch (b.type) {
        case 'rule_start': return `[${countBlocks(b.body)}件]`;
        case 'rule_event': return `種別:${b.eventType} ${b.eventPhase || 'DOWN'} 対象:${b.targetName || 'すべて'} [${countBlocks(b.body)}件]`;
        case 'event_if': return `${b.eventType}:${b.targetName} ${b.eventPhase || 'DOWN'} [${countBlocks(b.body)}件]`;
        case 'sub': return `${b.name} [${countBlocks(b.body)}件]`;
        case 'wait': return `${b.ms} ms`;
        case 'play': return `音量:${b.volume ?? 8} / ${String(b.mml || '').slice(0, 36)}`;
        case 'beep': return `${b.frequency}Hz / ${b.duration}ms`;
        case 'label': return `${b.name}`;
        case 'print': return `${b.text} (${b.x},${b.y}) ${colorDesc(b)}`;
        case 'input': return `"${b.prompt}" → ${b.variable}`;
        case 'clear': return '';
        case 'point': return `(${b.x},${b.y}) r:${b.size} ${colorDesc(b)}`;
        case 'point_get': return `(${b.x},${b.y}) → R:${b.rVar} G:${b.gVar} B:${b.bVar}`;
        case 'rect': return `(${b.x},${b.y}) ${b.w}x${b.h} 中心:(${b.cx ?? 0},${b.cy ?? 0}) θ:${b.deg ?? 0}° 塗り:${b.fill ?? '0'} ${colorDesc(b)}`;
        case 'circle': return `(${b.x},${b.y}) r:${b.r} 比率:${b.ex ?? 1}:${b.ey ?? 1} θ:${b.deg ?? 0}° 範囲:${b.startAngle ?? 0}°〜${b.endAngle ?? 360}° [${b.arcType === 'arc' ? '弧のみ' : '扇形'}] 塗り:${b.fill ?? '0'} ${colorDesc(b)}`;
        case 'line': return `(${b.x1},${b.y1})→(${b.x2},${b.y2}) ${colorDesc(b)}`;
        case 'screen': return `解像度:${b.resolution} 表示:${b.display} スプライト:${b.spriteSize ?? 0}`;
        case 'sprite_register': return `番号:${b.number} / ${ (b.body || []).length }スロット`;
        case 'sprite_slot': return `スロット ${b.slot ?? 0}`;
        case 'sprite_show': return `番号:${b.number} X:${b.x} Y:${b.y} 倍率:${b.scale} 回転:${b.deg ?? 0}°`;
        case 'bg_register': return `番号:${b.number} / ${(b.body || []).length}タイル`;
        case 'bg_slot': return `BGタイル ${b.slot ?? 0}`;
        case 'bg_show': return `番号:${b.number} マス:(${b.x},${b.y}) [1マス=${spriteSizePixels}px]`;
        case 'button': return `"${b.label}" [${b.placement}/R${b.row}/${normalizeAlignMode(b.align)} X:${b.x} W:${b.width}]`;
        case 'textbox': return `var:${b.variable} [${b.placement}/R${b.row}/${normalizeAlignMode(b.align)} X:${b.x} W:${b.width}]`;
        case 'number_input':
          return `数値:${b.variable} [${b.min}～${b.max} step:${b.step}]`;
        case 'radio': return `grp:${b.groupName} (${b.options}) → ${b.variable} W:${b.width}`;
        case 'checkbox': return `"${b.label}" → ${b.variable} (${b.checkedVal}/${b.uncheckedVal}) W:${b.width}`;
        case 'slider': return `var:${b.variable} [${b.min}..${b.max} step:${b.step}] W:${b.width}`;
        case 'if': {
          const condText = (b.condMode === 'expr' && b.condExpr) ? b.condExpr : `${b.leftExpr} ${b.op} ${b.rightExpr}`;
          return `${condText} [THEN:${countBlocks(b.body)} / ELSE:${countBlocks(b.elseBody)}]`;
        }
        case 'for': return `${b.variable}=${b.start} TO ${b.end} STEP ${b.step} [${countBlocks(b.body)}件]`;
        case 'while': return `(${b.cond}) [${countBlocks(b.body)}件]`;
        case 'loop_count': return `(${b.count}回) [${countBlocks(b.body)}件]`;
        case 'select': {
          const sum = (b.cases || []).reduce((s, c) => s + countBlocks(c.body), 0);
          return `(${b.expr}) [CASE:${(b.cases || []).length}(${sum}) / ELSE:${countBlocks(b.elseBody)}]`;
        }
        case 'let': {
          const rows = Array.isArray(b.assignments) && b.assignments.length ? b.assignments : [{ variable: b.variable, value: b.value }];
          return rows.map(a => `${a.variable}=${a.value}`).join(' / ');
        }
        case 'array_set': return Array.isArray(b.mapData) ? `${b.name || 'A'} マップ ${b.mapX || b.mapData[0]?.length || 0}×${b.mapY || b.mapData.length || 0}` : `${b.name || 'A'} ${b.dimensions === '2' ? '2次元' : '1次元'}: ` + (b.assignments || []).map(a => `[${a.index1}${b.dimensions === '2' ? ',' + a.index2 : ''}]=${a.value}`).join(' / ');
        case 'gosub': return `→ ${b.target}`;
        case 'goto': return `→ ${b.target}`;
        case 'return': return '';
        default: return '';
      }
    }

    function blockColorClass(type) {
      return {
        rule_start: 'blk-rule-start',
        rule_event: 'blk-rule-event',
        sub: 'blk-sub',
        print: 'blk-statement',
        input: 'blk-statement',
        clear: 'blk-drawing',
        point: 'blk-drawing',
        point_get: 'blk-drawing',
        rect: 'blk-drawing',
        circle: 'blk-drawing',
        line: 'blk-drawing',
        color: 'blk-drawing',
        button: 'blk-ui',
        textbox: 'blk-ui',
        slider: 'blk-ui',
        number_input: 'blk-ui',
        radio: 'blk-ui',
        checkbox: 'blk-ui',
        slider: 'blk-ui',
        event_if: 'blk-condition',
        if: 'blk-condition',
        select: 'blk-condition',
        for: 'blk-loop',
        while: 'blk-loop',
        loop_count: 'blk-loop',
        let: 'blk-variable',
        array_set: 'blk-variable',
        gosub: 'blk-flow',
        goto: 'blk-flow',
        return: 'blk-flow',
        label: 'blk-flow',
        wait: 'blk-flow', play: 'blk-statement', beep: 'blk-statement'
      }[type] || 'blk-statement';
    }

    function eventTargetDisplayName(name) {
      const labels = {
        left: 'LEFT',
        right: 'RIGHT',
        middle: 'CENTER',
        wheel_up: 'WHEEL UP',
        wheel_down: 'WHEEL DOWN',
        dpad_up: '方向キー：上',
        dpad_down: '方向キー：下',
        dpad_left: '方向キー：左',
        dpad_right: '方向キー：右'
      };
      return labels[name] || name;
    }

    function eventTargetOptionsForType(evType) {
        if (evType === 'any') {
          return ['*'];
        }

        if (evType === 'mouse') {
          return ['*', 'left', 'right', 'middle', 'wheel_up', 'wheel_down'];
        }

        if (evType === 'key') {
          return ['*',
            'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
            'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
            '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
            'SHIFT', 'CTRL', 'ALT', 'SPACE', 'ESC', 'ENTER',
            'UP', 'DOWN', 'LEFT', 'RIGHT', 'TAB', 'BACKSPACE'
          ];
        }

        if (evType === 'gamepad') {
          return ['*', ...[...Array(16)].map((_, i) => 'button' + i)]
            .concat(['dpad_up', 'dpad_down', 'dpad_left', 'dpad_right'])
            .concat([...Array(6)].map((_, i) => 'axis' + i));
        }

        // UI部品に設定されている実際のイベント名を取得する
        if (
          ['button', 'textbox', 'numberinput', 'radio', 'checkbox', 'slider'].includes(evType)
        ) {
          return ['*', ...getEventNamesForType(evType)];
        }

        return [''];
      }

  // UIブロックに設定されているイベント名を取得する
  function getEventNamesForType(eventType) {
    const typeMap = {
      button: 'button',
      textbox: 'textbox',
      numberinput: 'number_input',
      radio: 'radio',
      checkbox: 'checkbox',
      slider: 'slider'
    };

    const blockType = typeMap[eventType];
    if (!blockType) return [];

    const names = new Set();

    function scanBlocks(list) {
      if (!Array.isArray(list)) return;

      for (const b of list) {
        if (b.type === blockType && b.eventName) {
          names.add(String(b.eventName));
        }

        scanBlocks(b.body);
        scanBlocks(b.elseBody);

        if (Array.isArray(b.cases)) {
          for (const c of b.cases) {
            scanBlocks(c.body);
          }
        }
      }
    }

    scanBlocks(program);
    scanBlocks(subroutines);

    return [...names];
  }

    function enclosingRuleEventType(targetBlockId) {
      let found = null;
      function scan(list, activeType = null) {
        if (!Array.isArray(list) || found !== null) return;
        for (const b of list) {
          const nextType = b.type === 'rule_event' ? (b.eventType || 'any') : activeType;
          if (b.id === targetBlockId) {
            found = nextType || 'any';
            return;
          }
          scan(b.body, nextType);
          scan(b.elseBody, nextType);
          for (const c of (b.cases || [])) scan(c.body, nextType);
          if (found !== null) return;
        }
      }
      scan(program);
      return found || 'any';
    }

    function caseEventOptionsForRuleType(evType) {
      const types = evType === 'any'
        ? ['mouse', 'key', 'gamepad', 'button', 'textbox', 'numberinput', 'radio', 'checkbox', 'slider']
        : [evType];
      const values = [];
      for (const type of types) {
        for (const value of eventTargetOptionsForType(type)) {
          if (value && value !== '*' && !values.includes(value)) values.push(value);
        }
      }
      return values;
    }

    const MULTI_BLOCK_TYPES = new Set(['print', 'point', 'point_get', 'rect', 'circle', 'line', 'button', 'textbox', 'number_input', 'radio', 'checkbox', 'slider']);
    function multiRowsForBlock(b) {
      if (Array.isArray(b.items) && b.items.length) return b.items;
      return [{ id: 0, ...Object.fromEntries(Object.keys(b).filter(k => k !== 'items' && k !== 'id' && k !== 'type' && k !== 'collapsed' && k !== 'body' && k !== 'elseBody' && k !== 'cases').map(k => [k, b[k]])) }];
    }
    // すべてのブロックを横断して、イベント名の未使用連番を取得する
    function nextGlobalEventName(baseName) {
      const base = String(baseName || '').trim();
      if (!base) return baseName;
      const used = new Set();
      function scan(list) {
        if (!Array.isArray(list)) return;
        for (const b of list) {
          if (b.eventName) used.add(String(b.eventName).trim());
          if (Array.isArray(b.items)) {
            for (const item of b.items) if (item.eventName) used.add(String(item.eventName).trim());
          }
          scan(b.body);
          scan(b.elseBody);
          if (Array.isArray(b.cases)) for (const c of b.cases) scan(c.body);
        }
      }
      scan(program);
      scan(subroutines);
      let n = 2;
      while (used.has(`${base}${n}`)) n++;
      return `${base}${n}`;
    }
    function renderMultiItemFields(type, item) {
      let h = '';
      const c = (key, label, cls='narrow') => fld(key, label, item[key], cls, 'expr');
      switch (type) {
        case 'print': h = fld('text', '文字', item.text, 'wide', 'expr') + c('x', 'X') + c('y', 'Y') + c('size', 'サイズ') + colorControls({ ...item, type }); break;
        case 'point': h = c('x','X') + c('y','Y') + c('size','半径') + colorControls({...item,type}); break;
        case 'point_get': h = c('x','X') + c('y','Y') + fld('rVar','R格納変数',item.rVar,'','replace') + fld('gVar','G格納変数',item.gVar,'','replace') + fld('bVar','B格納変数',item.bVar,'','replace'); break;
        case 'rect': h = c('x', 'X') + c('y', 'Y') + c('w', '幅W') + c('h', '高H') + c('cx', '中心X(cx)') + c('cy', '中心Y(cy)') + angleFld('deg', '回転θ(度)', item.deg ?? '0') + c('fill', '塗り指定（枠=0 / 塗る=1）') + colorControls({ ...item, type }); break;
        case 'circle':
          h = c('x', '中心X') + c('y', '中心Y') + c('r', '半径R') +
            c('ex', '比率X(ex)') + c('ey', '比率Y(ey)') +
            angleFld('deg', '回転θ(度)', item.deg ?? '0') +
            angleFld('startAngle', '開始角(度)', item.startAngle ?? '0') +
            angleFld('endAngle', '終了角(度)', item.endAngle ?? '360') +
            `<label>円弧<select data-key="arcType">
                <option value="pie" ${(item.arcType ?? 'pie') === 'pie' ? 'selected' : ''}>弧と中心線（扇形）</option>
                <option value="arc" ${item.arcType === 'arc' ? 'selected' : ''}>弧のみ（線のみ）</option>
              </select></label>` +
            c('fill', '塗り指定（枠=0 / 塗る=1）') +
            colorControls({ ...item, type });
          break;
        case 'line': h = c('x1','X1') + c('y1','Y1') + c('x2','X2') + c('y2','Y2') + c('width','太さ') + colorControls({...item,type}); break;
        case 'button': h = fld('label','表示文字',item.label) + fld('eventName','イベント名',item.eventName) + uiPlacementFields(item); break;
        case 'textbox': h = fld('variable','変数',item.variable,'','replace') + fld('placeholder','案内',trFieldValue(item.placeholder)) + fld('eventName','イベント名',item.eventName) + uiPlacementFields(item); break;
        case 'number_input': h = fld('variable','変数',item.variable,'','replace') + c('min','最小') + c('max','最大') + c('step','刻み') + c('initialVal','初期値') + fld('placeholder','案内',trFieldValue(item.placeholder)) + fld('eventName','イベント名',item.eventName) + uiPlacementFields(item); break;
        case 'radio': h = fld('groupName','グループ名',item.groupName) + fld('options','選択肢ラベル(,区切)',item.options,'wide') + fld('optionValues','内部数値(,区切)',item.optionValues || '1,2,3','wide') + fld('variable','変数',item.variable,'','replace') + fld('eventName','イベント名',item.eventName) + uiPlacementFields(item); break;
        case 'checkbox': h = fld('label','ラベル',item.label) + fld('variable','変数',item.variable,'','replace') + c('checkedVal','ON値') + c('uncheckedVal','OFF値') + `<label>初期<select data-key="defaultChecked"><option value="true" ${item.defaultChecked?'selected':''}>ON</option><option value="false" ${!item.defaultChecked?'selected':''}>OFF</option></select></label>` + fld('eventName','イベント名',item.eventName) + uiPlacementFields(item); break;
        case 'slider': h = fld('variable','変数',item.variable,'','replace') + c('min','最小') + c('max','最大') + c('step','刻み') + c('initialVal','初期値') + fld('eventName','イベント名',item.eventName) + uiPlacementFields(item); break;
      }
      return h.replace(/data-key="([^"]+)"/g, 'data-item-key="$1" data-item-id="'+item.id+'"');
    }
    function renderMultiBlockFields(b) {
      const rows = multiRowsForBlock(b);
      return `<div class="multi-item-list">${rows.map((item,i)=>`<div class="multi-item" data-multi-item="${item.id}"><div class="multi-item-fields">${renderMultiItemFields(b.type,item)}</div><button type="button" class="small-action-btn" data-act="del-multi-item" data-item-id="${item.id}" title="この項目を削除">✕</button></div>`).join('')}</div>`;
    }

    function renderBlocksHtml(list) {
      if (!Array.isArray(list)) return '';
      return list.map(b => {
        let fields = '';
        let nested = '';

        switch (b.type) {
          case 'rule_start':
            nested = `<div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div>`;
            break;
          case 'event_if': {
            const opts = eventTargetOptionsForType(b.eventType || 'mouse');
            fields = `
              <label>${esc(trFieldLabel('イベント種別'))}<select data-key="eventType">
                ${['mouse', 'key', 'gamepad', 'button', 'textbox', 'radio', 'checkbox', 'slider', 'any'].map(v => `<option value="${v}" ${b.eventType === v ? 'selected' : ''}>${esc(trEventType(v))}</option>`).join('')}
              </select></label>
              <label>${esc(trFieldLabel('入力タイミング'))}<select data-key="eventPhase">
                <option value="DOWN" ${(b.eventPhase || 'DOWN') === 'DOWN' ? 'selected' : ''}>${esc(trOptionText('DOWN（押した時）'))}</option>
                <option value="UP" ${b.eventPhase === 'UP' ? 'selected' : ''}>${esc(trOptionText('UP（離した時）'))}</option>
                <option value="HOLD" ${b.eventPhase === 'HOLD' ? 'selected' : ''}>${esc(trOptionText('HOLD（押している間・スプライトモード）'))}</option>
              </select></label>
              <label class="wide">${esc(trFieldLabel('イベント名'))}<select data-key="targetName">
                ${opts.map(v => `<option value="${esc(v)}" ${b.targetName === v ? 'selected' : ''}>${esc(eventTargetDisplayName(v))}</option>`).join('')}
              </select></label>
            `;
            nested = `<div class="nested-label">${esc(t('matchedLabel'))}</div><div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div>`;
            break;
          }
          case 'rule_event': {
            const opts = eventTargetOptionsForType(b.eventType || 'any');
            fields = `
              <label>${esc(trFieldLabel('イベント種別'))}<select data-key="eventType">
                <option value="any" ${b.eventType === 'any' ? 'selected' : ''}>${esc(trOptionText('すべてのイベント'))}</option>
                <option value="mouse" ${b.eventType === 'mouse' ? 'selected' : ''}>${esc(trOptionText('マウス'))}</option>
                <option value="key" ${b.eventType === 'key' ? 'selected' : ''}>${esc(trOptionText('キーボード'))}</option>
                <option value="gamepad" ${b.eventType === 'gamepad' ? 'selected' : ''}>${esc(trOptionText('コントローラー'))}</option>
                <option value="button" ${b.eventType === 'button' ? 'selected' : ''}>${esc(trOptionText('ボタン押下'))}</option>
                <option value="textbox" ${b.eventType === 'textbox' ? 'selected' : ''}>${esc(trOptionText('テキスト入力'))}</option>
                <option value="numberinput" ${b.eventType === 'numberinput' ? 'selected' : ''}>${esc(trOptionText('数値入力'))}</option>
                <option value="radio" ${b.eventType === 'radio' ? 'selected' : ''}>${esc(trOptionText('ラジオ選択'))}</option>
                <option value="checkbox" ${b.eventType === 'checkbox' ? 'selected' : ''}>${esc(trOptionText('チェック切替'))}</option>
                <option value="slider" ${b.eventType === 'slider' ? 'selected' : ''}>${esc(trOptionText('スライダー操作'))}</option>
              </select></label>
              <label>${esc(trFieldLabel('入力タイミング'))}<select data-key="eventPhase">
                <option value="DOWN" ${(b.eventPhase || 'DOWN') === 'DOWN' ? 'selected' : ''}>${esc(trOptionText('DOWN（押した時）'))}</option>
                <option value="UP" ${b.eventPhase === 'UP' ? 'selected' : ''}>${esc(trOptionText('UP（離した時）'))}</option>
                <option value="HOLD" ${b.eventPhase === 'HOLD' ? 'selected' : ''}>${esc(trOptionText('HOLD（押している間・スプライトモード）'))}</option>
              </select></label>
              <label class="wide event-target-label">${esc(trFieldLabel('イベント名'))}<select class="event-target-select" data-key="targetName">
                ${opts.map((v, i) => `<option value="${esc(v)}" ${(String(b.targetName || '') === v || (!b.targetName && v === '*')) ? 'selected' : ''}>${v === '*' ? esc(trOptionText('すべて')) : esc(v ? (currentLang === 'en' ? ({dpad_up:'D-pad: Up',dpad_down:'D-pad: Down',dpad_left:'D-pad: Left',dpad_right:'D-pad: Right'}[v] || eventTargetDisplayName(v)) : eventTargetDisplayName(v)) : trOptionText('(すべて)'))}</option>`).join('')}
              </select></label>
              <label class="wide">${esc(trFieldLabel('イベント名変数'))}<span class="var-input-wrap"><input type="text" data-key="eventNameVar" value="${esc(b.eventNameVar || '')}" ${(!b.targetName || b.targetName === '*') ? '' : 'disabled'} placeholder="例：EVENT$"><button type="button" class="var-picker-btn" data-var-mode="replace" title="${esc(t('varPickSelect'))}" ${(!b.targetName || b.targetName === '*') ? '' : 'disabled'}>𝑥▾</button></span></label>
            `;
            nested = `<div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div>`;
            break;
          }
          case 'sub':
            fields = fld('name', 'サブルーチン名', b.name, 'wide');
            nested = `<div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div><div class="nested-label">END SUB</div>`;
            break;
          case 'wait':
            fields = fld('ms', '待機時間(ms)', b.ms, '', 'expr');
            break;
          case 'play':
            fields = `<label>マスターボリューム(0-10)<input type="number" data-key="volume" min="0" max="10" step="1" value="${esc(b.volume ?? '8')}" class="narrow"></label>` +
              fld('loop', 'LOOP(0/1)', b.loop ?? '0', 'narrow', 'expr') +
              `<button type="button" class="mml-editor-btn" data-act="open-mml-editor" title="MIDIシーケンサー風の画面でメロディ・コード・ベース・ドラムを打ち込みます">🎹 MMLエディタ</button><label class="mml-field">MML入力<textarea data-key="mml" spellcheck="false" placeholder="t120 o4 l4 c d e f g a b">${esc(b.mml ?? '')}</textarea></label>`;
            break;
          case 'beep':
            fields = `<label>音色<select data-key="waveform">${buildInstrumentOptionsHtml(b.waveform ?? 0, 'short')}</select></label>` + fld('frequency', '音の高さ(Hz)', b.frequency ?? '440', 'narrow', 'expr') + fld('duration', '音長(ms)', b.duration ?? '200', 'narrow', 'expr') + fld('tail', '余音(ms)', b.tail ?? '120', 'narrow', 'expr');
            break;
          case 'input':
            fields = fld('prompt', '案内文', b.prompt, 'wide') +
              fld('variable', '格納変数', b.variable, 'narrow', 'replace');
            break;

          case 'print': case 'point': case 'point_get': case 'rect': case 'circle': case 'line':
          case 'button': case 'textbox': case 'number_input': case 'radio': case 'checkbox': case 'slider':
            fields = renderMultiBlockFields(b);
            break;
          case 'sprite_register':
            fields = fld('number', '開始スプライト番号', b.number ?? '0', 'narrow', 'expr');
            nested = `<div class="sprite-slot-list">${(b.body || []).map((slot, i) => `<div class="sprite-slot-wrap"><div class="nested-label">${esc(trFieldLabel('スロット'))} ${i + 1}（番号 ${esc(Number.isFinite(Number(b.number)) ? String(Number(b.number) + i) : `${b.number}+${i}`)}）</div>${`<div class="nested-dropzone" data-parent-id="${slot.id}" data-slot="body">${renderBlocksHtml(slot.body || [])}</div>`}</div>`).join('')}</div>`;
            break;
          case 'sprite_slot':
            nested = `<div class="nested-dropzone" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div>`;
            break;
          case 'sprite_show':
            fields = fld('number', 'スプライト番号', b.number ?? '0', 'narrow', 'expr') +
              `<button type="button" class="atlas-picker-trigger atlas-preview-btn" data-atlas-type="sprite" title="現在の画像を表示。クリックで画像を変更" style="margin-right:4px;padding:2px;width:38px;height:38px;line-height:0;"><canvas width="32" height="32" style="display:block;width:32px;height:32px;image-rendering:pixelated;"></canvas></button>` +
              fld('x', '表示X座標', b.x ?? '0', 'narrow', 'expr') + fld('y', '表示Y座標', b.y ?? '0', 'narrow', 'expr') + fld('scale', '表示倍率', b.scale ?? '1', 'narrow', 'expr') + angleFld('deg', '回転角度(度)', b.deg ?? '0') + `<label>読み出す画像<select data-key=\"source\"><option value=\"sprite\" ${(b.source ?? 'sprite') === 'sprite' ? 'selected' : ''}>スプライト画像</option><option value=\"bg\" ${b.source === 'bg' ? 'selected' : ''}>BG画像</option></select></label>`;
            break;
          case 'bg_register':
            fields = fld('number', '開始BG番号', b.number ?? '0', 'narrow', 'expr');
            nested = `<div class="sprite-slot-list">${(b.body || []).map((slot, i) => `<div class="sprite-slot-wrap"><div class="nested-label">BGタイル ${i + 1}（番号 ${esc(Number.isFinite(Number(b.number)) ? String(Number(b.number) + i) : `${b.number}+${i}`)}）</div><div class="nested-dropzone" data-parent-id="${slot.id}" data-slot="body">${renderBlocksHtml(slot.body || [])}</div></div>`).join('')}</div>`;
            break;
          case 'bg_show':
            fields = fld('number', 'BG番号', b.number ?? '0', 'narrow', 'expr') +
              `<button type="button" class="atlas-picker-trigger atlas-preview-btn" data-atlas-type="bg" title="現在の画像を表示。クリックで画像を変更" style="margin-right:4px;padding:2px;width:38px;height:38px;line-height:0;"><canvas width="32" height="32" style="display:block;width:32px;height:32px;image-rendering:pixelated;"></canvas></button>` +
              fld('x', 'マスX', b.x ?? '0', 'narrow', 'expr') + fld('y', 'マスY', b.y ?? '0', 'narrow', 'expr') + `<label>読み出す画像<select data-key=\"source\"><option value=\"bg\" ${(b.source ?? 'bg') === 'bg' ? 'selected' : ''}>BG画像</option><option value=\"sprite\" ${b.source === 'sprite' ? 'selected' : ''}>スプライト画像</option></select></label>`;
            break;
          
          case 'screen': {
            const resolution = String(b.resolution ?? '1');
            const display = String(b.display ?? '1');
            fields = `
              <label>${esc(trFieldLabel('解像度'))}<select data-key="resolution">
                <option value="0" ${resolution === '0' ? 'selected' : ''}>${esc(trOptionText('320×240（2倍表示）'))}</option>
                <option value="1" ${resolution === '1' ? 'selected' : ''}>${esc(trOptionText('640×480'))}</option>
              </select></label>
              <label>${esc(trFieldLabel('表示モード'))}<select data-key="display">
                <option value="0" ${display === '0' ? 'selected' : ''}>${esc(trOptionText('TEXTのみ'))}</option>
                <option value="1" ${display === '1' ? 'selected' : ''}>${esc(trOptionText('TEXT＋グラフィック'))}</option>
                <option value="3" ${display === '3' ? 'selected' : ''}>${esc(trOptionText('TEXT＋グラフィック＋スプライト'))}</option>
              </select></label>
              <label>${esc(trFieldLabel('スプライトサイズ'))}<select data-key="spriteSize"><option value="0" ${String(b.spriteSize ?? '0') === '0' ? 'selected' : ''}>0（8×8）</option><option value="1" ${String(b.spriteSize ?? '0') === '1' ? 'selected' : ''}>1（16×16）</option></select></label>
              ${screenColorControls(b, 'text', 'TEXT色')}
              ${screenColorControls(b, 'bg', '背景色')}
            `;
            break;
          }
          case 'if': {
            const toggleBtn = `<button type="button" class="small-action-btn" data-act="toggle-if-mode" style="margin-right:6px;">${b.condMode === 'expr' ? '切替：標準' : '切替：式直接'}</button>`;
            if (b.condMode === 'expr') {
              const currentExpr = b.condExpr || `${b.leftExpr || ''} ${b.op || '='} ${b.rightExpr || ''}`.trim();
              fields = toggleBtn + fld('condExpr', '条件式', currentExpr, 'wide', 'expr');
            } else {
              fields = toggleBtn + eventNameExprField('leftExpr', '左辺', b.leftExpr) +
                `<label>${esc(trFieldLabel('比較'))}<select data-key="op">
                          ${['<', '<=', '=', '!=', '<>', '>', '>='].map(op => `<option value="${op}" ${b.op === op ? 'selected' : ''}>${op}</option>`).join('')}
                        </select></label>` +
                fld('rightExpr', '右辺', b.rightExpr, '', 'expr');
            }
            nested = `
              <div class="nested-label">THEN</div>
              <div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div>
              <div class="nested-label">ELSE</div>
              <div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'elseBody' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="elseBody">${renderBlocksHtml(b.elseBody)}</div>
              <div class="nested-label">END IF</div>
            `;
            break;
          }
          case 'for':
            fields = fld('variable', '変数', b.variable, 'narrow', 'replace') +
              fld('start', '開始', b.start, 'narrow', 'expr') +
              fld('end', '終了', b.end, 'narrow', 'expr') +
              fld('step', '増分', b.step, 'narrow', 'expr');
            nested = `<div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div><div class="nested-label">NEXT ${esc(b.variable)}</div>`;
            break;
          case 'while':
            fields = fld('cond', '条件式(1で真)', b.cond, 'wide', 'expr');
            nested = `<div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div><div class="nested-label">WEND</div>`;
            break;
          case 'loop_count':
            fields = fld('count', '回数', b.count, '', 'expr');
            nested = `<div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'body' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="body">${renderBlocksHtml(b.body)}</div><div class="nested-label">END LOOP</div>`;
            break;
          case 'select': {
            fields = fld('expr', '対象式', b.expr, 'wide', 'expr');
            const ruleEventType = enclosingRuleEventType(b.id);
            const caseEventOptions = caseEventOptionsForRuleType(ruleEventType);
            const casesHtml = (b.cases || []).map((c, idx) => `
              <div class="case-card">
                <div class="case-card-head">
                  <label>${esc(t('caseLabel'))} ${idx + 1} ${esc(t('caseValLabel'))}
                    <span class="var-input-wrap"><input type="text" data-case-id="${c.id}" data-case-key="value" value="${esc(c.value)}"><button type="button" class="var-picker-btn" data-var-mode="expr" title="${esc(t('varPickInsert'))}">𝑥▾</button><select class="case-event-select" data-case-id="${c.id}" title="ルールイベントのイベント名を選択"><option value="">イベント名▼</option>${caseEventOptions.map(v => `<option value="${esc(v)}">${esc(eventTargetDisplayName(v))}</option>`).join('')}</select></span>
                  </label>
                  <button type="button" class="small-action-btn" data-act="del-case" data-case-id="${c.id}">${esc(t('btnDelCase'))}</button>
                </div>
                <div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'case' && selectedSlot.caseId === c.id ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="case" data-case-id="${c.id}">${renderBlocksHtml(c.body)}</div>
              </div>
            `).join('');
            nested = `
              ${casesHtml}
              <div class="nested-label">ELSE</div>
              <div class="nested-dropzone ${selectedSlot && selectedSlot.parentId === b.id && selectedSlot.slot === 'elseBody' ? 'is-slot-selected' : ''}" data-parent-id="${b.id}" data-slot="elseBody">${renderBlocksHtml(b.elseBody)}</div>
              <div class="nested-label">END SELECT</div>
            `;
            break;
          }
          case 'let': {
            const rows = Array.isArray(b.assignments) && b.assignments.length
              ? b.assignments
              : [{ id: 1, variable: b.variable || 'n', value: b.value ?? '0' }];
            fields = `<div class="multi-edit-head"></div>` +
              `<div class="multi-edit-list">` + rows.map(a => `<div class="multi-edit-row">
                <span class="var-input-wrap"><input type="text" data-assignment-id="${a.id}" data-assignment-key="variable" value="${esc(a.variable ?? '')}" placeholder="変数名" aria-label="変数名">
                <button type="button" class="var-picker-btn" data-var-mode="replace" data-var-target="variable" title="${esc(t('varPickSelect'))}">𝑥▾</button></span>
                <span>=</span>
                <span class="var-input-wrap"><input type="text" data-assignment-id="${a.id}" data-assignment-key="value" value="${esc(a.value ?? '0')}" placeholder="値/式" aria-label="値/式">
                <button type="button" class="var-picker-btn" data-var-mode="expr" data-var-target="value" title="${esc(t('varPickInsert'))}">𝑥▾</button></span>
                <button type="button" class="small-action-btn" data-act="del-let-row" data-assignment-id="${a.id}" title="削除">✕</button>
              </div>`).join('') + `</div>`;
            break;
          }
          case 'array_set': {
            const rows = Array.isArray(b.assignments) && b.assignments.length ? b.assignments : [{ id: 1, index1: '0', index2: '0', value: '0' }];
            fields = `<div class="array-config">
                <strong>配列</strong>
                <input type="text" data-array-config="name" value="${esc(b.name ?? 'A')}" placeholder="配列名" aria-label="配列名">
                <select data-array-config="dimensions" aria-label="配列の次元">
                  <option value="1" ${b.dimensions !== '2' ? 'selected' : ''}>1次元</option>
                  <option value="2" ${b.dimensions === '2' ? 'selected' : ''}>2次元</option>
                </select>
                <button type="button" class="small-action-btn" data-act="toggle-array-input">${b.inputMode === 'literal' ? '入力方法：一覧' : '入力方法：テキスト(MAP)'}</button>
                <button type="button" class="small-action-btn"
  data-act="open-array-map"
  ${b.inputMode !== 'literal' ? 'hidden' : ''}>
  🗺 マップ作成
</button>
                <button type="button" class="small-action-btn" data-act="add-array-row" ${b.inputMode === 'literal' ? 'hidden' : ''}>${esc(t('btnAddItem'))}</button>
              </div>` +
              (b.inputMode === 'literal'
                ? `<textarea class="array-literal-input" data-array-literal="1" rows="1" spellcheck="false" placeholder="1次元: {1,2,3}&#10;2次元: {{1,2,3},{4,5,6}}">${esc(b.literal ?? (b.dimensions === '2' ? '{{0}}' : '{0}'))}</textarea>`
                : `<div class="array-edit-list">` + rows.map(a => `<div class="array-edit-row">
                <span>[</span>
                <input type="text" data-assignment-id="${a.id}" data-assignment-key="index1" value="${esc(a.index1 ?? '0')}" placeholder="A" aria-label="配列番号A">
                <span class="array-index2" ${b.dimensions === '2' ? '' : 'hidden'}>,</span>
                <input type="text" data-assignment-id="${a.id}" data-assignment-key="index2" value="${esc(a.index2 ?? '0')}" placeholder="B" aria-label="配列番号B" ${b.dimensions === '2' ? '' : 'hidden'}>
                <span>]</span><span>=</span>
                <input type="text" data-assignment-id="${a.id}" data-assignment-key="value" value="${esc(a.value ?? '0')}" placeholder="入れる数" aria-label="入れる数">
                <button type="button" class="small-action-btn" data-act="del-array-row" data-assignment-id="${a.id}" title="削除">✕</button>
              </div>`).join('') + `</div>`);
            break;
          }
          case 'gosub': {
            const subNames = [...new Set((subroutines || [])
              .filter(item => item && item.type === 'sub' && String(item.name || '').trim())
              .map(item => String(item.name).trim()))];
            const currentTarget = String(b.target || '').trim();
            if (currentTarget && !subNames.includes(currentTarget)) subNames.unshift(currentTarget);
            fields = `<label class="wide">サブルーチン名<select data-key="target">` +
              `<option value="" ${!currentTarget ? 'selected' : ''}>選択してください</option>` +
              subNames.map(name => `<option value="${esc(name)}" ${currentTarget === name ? 'selected' : ''}>${esc(name)}</option>`).join('') +
              `</select></label>`;
            break;
          }
          case 'goto':
            fields = fld('target', 'LABEL名', b.target, 'wide');
            break;
          case 'return':
            break;
        }

        return `
          <div class="block-node ${blockColorClass(b.type)} ${b.collapsed ? 'collapsed' : ''} ${selectedBlockId === b.id ? 'is-selected' : ''}" data-id="${b.id}">
            <div class="left-drag-tab" draggable="true" title="${esc(t('dragTabTitle'))}">⋮⋮</div>
            <div class="block-main">
              <div class="block-title-bar">
              <button type="button" class="summary-toggle-btn" title="${esc(t('summaryToggleTitle'))}">${b.collapsed ? '▸' : '▾'}</button>
              <button type="button" data-act="down" title="下へ">↓</button>
              <button type="button" data-act="up" title="上へ">↑</button>
              ${b.type === 'let'
                ? `<button type="button" class="small-action-btn let-add-top" data-act="add-let-row">＋追加</button>`
                : MULTI_BLOCK_TYPES.has(b.type) ? `<button type="button" class="small-action-btn let-add-top" data-act="add-multi-item">＋追加</button>`
                : b.type === 'sprite_register' ? `<button type="button" class="small-action-btn let-add-top" data-act="add-sprite-slot">＋追加</button>`
                : b.type === 'bg_register' ? `<button type="button" class="small-action-btn let-add-top" data-act="add-bg-slot">＋追加</button>`
                : b.type === 'select' ? `<button type="button" class="small-action-btn let-add-top" data-act="add-case">＋追加</button>` : ''}
              <span class="block-title-text">${esc(blockTitle(b.type))}</span>
              <span class="block-summary-text">${esc(blockSummary(b))}</span>
              <span class="block-title-spacer"></span>
              <button type="button" data-act="del">${esc(t('btnDel'))}</button>
            </div>
              ${fields ? `<div class="block-fields">${fields}</div>` : ''}
              ${nested}
            </div>
          </div>
        `;
      }).join('');
    }

    function renderSetupHtml() {
      const compactList = setupVars.map(v => `${v.name}=${v.value}`).join(', ');
      const rows = setupVars.map(v => `
        <div class="setup-var-row" data-vid="${v.id}">
          <input type="text" data-vkey="name" value="${esc(v.name)}" placeholder="${esc(t('varNamePh'))}">
          <span>=</span>
          <input type="text" data-vkey="value" value="${esc(v.value)}" placeholder="${esc(t('varValPh'))}">
          <button type="button" class="small-action-btn" data-vdel="${v.id}">✕</button>
        </div>
      `).join('');

      return `
        <div class="setup-card ${setupCollapsed ? 'collapsed' : ''}" id="setupCard">
          <div class="setup-top">
            <div style="display:flex;align-items:center;gap:7px;">
              <button type="button" class="summary-toggle-btn" id="btnToggleSetup">${setupCollapsed ? '▸' : '▾'}</button>
              <span>${esc(t('setupTitle'))}</span>
            </div>
            <button type="button" class="small-action-btn" id="btnAddVar">${esc(t('btnAddVar'))}</button>
          </div>
          ${setupCollapsed ? `<div class="setup-compact-summary">${esc(compactList || t('noVars'))}</div>` : ''}
          <div class="setup-vars">${rows}</div>
        </div>
      `;
    }

    function allCollapsed() {
      const root = wsMode === 'main' ? program : subroutines;
      const check = arr => arr.every(b =>
        b.collapsed &&
        check(b.body || []) &&
        check(b.elseBody || []) &&
        (!Array.isArray(b.cases) || b.cases.every(c => check(c.body || [])))
      );
      return (wsMode === 'main' ? setupCollapsed : true) && check(root);
    }

    function setAllCollapsed(arr, flag) {
      if (!Array.isArray(arr)) return;
      for (const b of arr) {
        b.collapsed = flag;
        setAllCollapsed(b.body, flag);
        setAllCollapsed(b.elseBody, flag);
        if (Array.isArray(b.cases)) {
          for (const c of b.cases) setAllCollapsed(c.body, flag);
        }
      }
    }

    function formatScreenColorExpr(b, prefix) {
      const mode = b[`${prefix}ColorMode`] || 'picker';
      if (mode === 'rgb') return `RGB(${b[`${prefix}R`] ?? 0}, ${b[`${prefix}G`] ?? 0}, ${b[`${prefix}B`] ?? 0})`;
      if (mode === 'palette') return `PAL(${b[`${prefix}PaletteIndex`] ?? 0})`;
      if (mode === 'expr') return String(b[`${prefix}ColorExpr`] ?? (prefix === 'text' ? '#0f172a' : '#ffffff'));
      return String(b[`${prefix}Color`] ?? (prefix === 'text' ? '#0f172a' : '#ffffff'));
    }

    function formatColorExpr(b, fallback = '#222222') {
      if (b.colorMode === 'screen') return 'TEXT';
      if (b.colorMode === 'expr') return b.colorExpr || fallback;
      if (b.colorMode === 'palette') return `PAL(${b.paletteIndex ?? '0'})`;
      if (b.colorMode === 'rgb') {
        const rk = b.type === 'circle' ? 'cr' : 'r';
        const gk = b.type === 'circle' ? 'cg' : 'g';
        const bk = b.type === 'circle' ? 'cb' : 'b';
        return `RGB(${b[rk] ?? 0}, ${b[gk] ?? 0}, ${b[bk] ?? 0})`;
      }
      return b.color || fallback;
    }

    function emitGroupedRows(out, pad, token, rows, makeLine) {
      const lines = rows.map(item => `${pad}${makeLine(item)}`);
      if (rows.length > 1) {
        out.push(`${pad}${token}START`);
        for (const line of lines) out.push(`  ${line}`);
        out.push(`${pad}END${token}`);
      } else if (lines.length) out.push(lines[0]);
    }

    function blocksToBasicLines(list, indent = 0, out = []) {
      const pad = '  '.repeat(indent);
      for (const b of (list || [])) {
        switch (b.type) {
          case 'init_vars': out.push(`${pad}REM === 初期設定（変数定義） ===`); break;
          case 'rule_start':
            out.push(`${pad}REM --- [起動時ルール: ${b.name || 'START'}] ---`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}REM --- END START ---`);
            break;
          case 'event_if':
            out.push(`${pad}EVENTIF ${b.eventType || 'mouse'} ${JSON.stringify(b.targetName || '')} ${b.eventPhase || 'DOWN'} THEN`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}ENDEVENTIF`);
            break;
          case 'rule_event':
            out.push(`${pad}REM --- [イベントルール: ${b.eventType || 'CLICK'} "${b.targetName || ''}"] ---`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}REM --- END EVENT ---`);
            break;
          case 'print':
            emitGroupedRows(out, pad, 'PRINT', multiRowsForBlock(b), item => {
              const raw = String(item.text ?? '').trim();
              const isQuoted = (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"));
              const exprText = isQuoted ? raw : (/^[\w$+\-*/%().,\s]+$/.test(raw) && !raw.includes('{') ? raw : `"${raw.replace(/"/g, '""')}"`);
              return `PRINT ${exprText}, ${item.x ?? 0}, ${item.y ?? 0}, ${item.size ?? 24}, ${formatColorExpr({ ...b, ...item })}`;
            });
            break;
          case 'input':
            out.push(`${pad}INPUT "${String(b.prompt ?? '').replace(/"/g, '""')}", ${b.variable || 'A$'}`);
            break;
          case 'clear':
            out.push(`${pad}CLS`);
            break;
          case 'point':
            emitGroupedRows(out, pad, 'PSET', multiRowsForBlock(b), item => `PSET (${item.x ?? 0}, ${item.y ?? 0}), ${item.size ?? 4}, ${formatColorExpr({ ...b, ...item })}`);
            break;
          case 'point_get':
            emitGroupedRows(out, pad, 'POINT', multiRowsForBlock(b), item => `POINT (${item.x ?? 0}, ${item.y ?? 0}) -> ${item.rVar || 'R'}, ${item.gVar || 'G'}, ${item.bVar || 'B'}`);
            break;
          case 'rect':
            emitGroupedRows(out, pad, 'RECT', multiRowsForBlock(b), item => `RECT (${item.x ?? 0}, ${item.y ?? 0}), ${item.w ?? 0}, ${item.h ?? 0}, ${formatColorExpr({ ...b, ...item })}, ${item.fill === true ? '1' : item.fill === false ? '0' : (item.fill ?? '0')}, ${item.cx ?? 0}, ${item.cy ?? 0}, ${item.deg ?? 0}`);
            break;
          case 'circle':
            emitGroupedRows(out, pad, 'CIRCLE', multiRowsForBlock(b), item => `CIRCLE (${item.x ?? 0}, ${item.y ?? 0}), ${item.r ?? 20}, ${formatColorExpr({ ...b, ...item })}, ${item.fill === true ? '1' : item.fill === false ? '0' : (item.fill ?? '0')}, ${item.ex ?? 1}, ${item.ey ?? 1}, ${item.deg ?? 0}, ${item.startAngle ?? 0}, ${item.endAngle ?? 360}, ${item.arcType ?? 'pie'}`);
            break;
          case 'line':
            emitGroupedRows(out, pad, 'LINE', multiRowsForBlock(b), item => `DRAWLINE (${item.x1 ?? 0}, ${item.y1 ?? 0})-(${item.x2 ?? 0}, ${item.y2 ?? 0}), ${formatColorExpr({ ...b, ...item })}, ${item.width ?? 1}`);
            break;
          case 'color':
            out.push(`${pad}COLOR TEXT=${formatColorExpr(b)}, BG=#ffffff`);
            break;
          case 'sprite_register':
            out.push(`${pad}SPRITEREG ${b.number ?? 0}`);
            (b.body || []).forEach((slot, i) => { out.push(`${pad}SPRITESLOT ${i}`); blocksToBasicLines(slot.body || [], indent + 2, out); out.push(`${pad}ENDSPRITESLOT`); });
            out.push(`${pad}ENDSPRITEREG`);
            break;
          case 'sprite_show':
            out.push(`${pad}SPRITESHOW ${b.number ?? 0}, ${b.x ?? 0}, ${b.y ?? 0}, ${b.scale ?? 1}, ${b.deg ?? 0}, ${b.source ?? 'sprite'}`);
            break;
          case 'bg_register':
            out.push(`${pad}BGREG ${b.number ?? 0}`);
            (b.body || []).forEach((slot, i) => { out.push(`${pad}BGTILE ${i}`); blocksToBasicLines(slot.body || [], indent + 2, out); out.push(`${pad}ENDBGTILE`); });
            out.push(`${pad}ENDBGREG`);
            break;
          case 'bg_show':
            out.push(`${pad}BGSHOW ${b.number ?? 0}, ${b.x ?? 0}, ${b.y ?? 0}, ${b.source ?? 'bg'}`);
            break;
          case 'screen':
            out.push(`${pad}SCREEN MODE, ${b.resolution ?? 1}, ${b.display ?? 1}, ${b.spriteSize ?? 0}`);
            out.push(`${pad}COLOR TEXT=${formatScreenColorExpr(b, 'text')}, BG=${formatScreenColorExpr(b, 'bg')}`);
            break;
          case 'let': {
            const rows = Array.isArray(b.assignments) && b.assignments.length
              ? b.assignments : [{ variable: b.variable || 'X', value: b.value ?? 0 }];
            if (rows.length > 1) out.push(`${pad}LETSTART`);
            for (const row of rows) out.push(`${pad}${rows.length > 1 ? '  ' : ''}LET ${row.variable || 'X'} = ${row.value ?? 0}`);
            if (rows.length > 1) out.push(`${pad}ENDLET`);
            break;
          }
          case 'array_set': {
            if (Array.isArray(b.mapData)) out.push(`${pad}ARRAYDATA ${b.name || 'A'} = ${JSON.stringify(b.mapData).replace(/\[/g, '{').replace(/\]/g, '}')}`);
            else if (b.inputMode === 'literal') out.push(`${pad}ARRAYDATA ${b.name || 'A'} = ${b.literal || (b.dimensions === '2' ? '{{0}}' : '{0}')}`);
            else {
              const rows = b.assignments || [];
              const makeLine = row => { const dims = b.dimensions || row.dimensions; const ix = dims === '2' ? `${row.index1 ?? 0},${row.index2 ?? 0}` : `${row.index1 ?? 0}`; return `LET ${b.name || row.name || 'A'}(${ix}) = ${row.value ?? 0}`; };
              emitGroupedRows(out, pad, 'ARRAYSET', rows, makeLine);
            }
            break;
          }
          case 'wait':
            out.push(`${pad}WAIT ${b.ms ?? 500}`);
            break;
          case 'play':
            out.push(`${pad}PLAY ${b.volume ?? 8}, ${b.loop ?? 0}, ${JSON.stringify(b.mml ?? '')}`);
            break;
          case 'beep':
            out.push(`${pad}BEEP ${b.frequency ?? 440}, ${b.duration ?? 200}, ${b.tail ?? 120}, ${b.waveform ?? 0}`);
            break;
          case 'label':
            out.push(`${pad}*${b.name || 'LABEL1'}`);
            break;
          case 'goto':
            out.push(`${pad}GOTO ${b.target || 'LABEL1'}`);
            break;
          case 'sub':
            out.push(`${pad}SUB ${b.name || 'SUB1'}`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}END SUB`);
            break;
          case 'gosub':
            out.push(`${pad}GOSUB ${b.target || 'SUB1'}`);
            break;
          case 'return':
            out.push(`${pad}RETURN`);
            break;
          case 'if': {
            const condText = (b.condMode === 'expr' && b.condExpr)
              ? b.condExpr
              : `${b.leftExpr || 'I'} ${b.op || '='} ${b.rightExpr ?? 0}`;
            out.push(`${pad}IF ${condText} THEN`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            if (b.elseBody?.length) {
              out.push(`${pad}ELSE`);
              blocksToBasicLines(b.elseBody, indent + 1, out);
            }
            out.push(`${pad}END IF`);
            break;
          }
          case 'for':
            out.push(`${pad}FOR ${b.variable || 'I'} = ${b.start ?? 0} TO ${b.end ?? 5} STEP ${b.step ?? 1}`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}NEXT ${b.variable || 'I'}`);
            break;
          case 'while':
            out.push(`${pad}WHILE ${b.cond ?? 1}`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}WEND`);
            break;
          case 'loop_count':
            out.push(`${pad}LOOP (${b.count ?? 5})`);
            blocksToBasicLines(b.body || [], indent + 1, out);
            out.push(`${pad}END LOOP`);
            break;
          case 'select':
            out.push(`${pad}SELECT CASE ${b.expr || 'X'}`);
            for (const c of b.cases || []) {
              out.push(`${pad}  CASE ${c.value ?? 0}`);
              blocksToBasicLines(c.body || [], indent + 2, out);
            }
            if (b.elseBody?.length) {
              out.push(`${pad}  CASE ELSE`);
              blocksToBasicLines(b.elseBody, indent + 2, out);
            }
            out.push(`${pad}END SELECT`);
            break;
          case 'button':
            emitGroupedRows(out, pad, 'BUTTON', multiRowsForBlock(b), item => `UI BUTTON "${item.eventName || 'btn1'}", "${item.label || 'ボタン'}", ${item.placement || 'top'}, ${item.row || 1}, ${item.x ?? 0}, ${item.width ?? 80}`);
            break;
          case 'textbox':
            emitGroupedRows(out, pad, 'TEXTBOX', multiRowsForBlock(b), item => `UI TEXTBOX "${item.eventName || 'txt1'}", ${item.variable || 'IN$'}, ${item.placement || 'top'}, ${item.row || 1}, ${item.x ?? 0}, ${item.width ?? 80}`);
            break;
          case 'number_input':
            emitGroupedRows(out, pad, 'NUMINPUT', multiRowsForBlock(b), item => `UI NUMINPUT "${item.eventName || 'numEvent'}", ${item.variable || 'numVal'}, ${item.min ?? 0}, ${item.max ?? 100}, ${item.step ?? 1}, ${item.initialVal ?? 0}, "${item.placeholder || ''}", ${item.placement || 'top'}, ${item.row || 1}, ${item.x ?? 0}, ${item.width ?? 100}`);
            break;
          case 'radio':
            emitGroupedRows(out, pad, 'RADIO', multiRowsForBlock(b), item => `UI RADIO "${item.eventName || 'rad1'}", "${item.groupName || 'grp1'}", "${item.options || ''}", "${item.optionValues || '1,2,3'}", ${item.variable || 'SEL'}, ${item.placement || 'top'}, ${item.row || 1}, ${item.x ?? 0}, ${item.width ?? 80}`);
            break;
          case 'checkbox':
            emitGroupedRows(out, pad, 'CHECKBOX', multiRowsForBlock(b), item => `UI CHECKBOX "${item.eventName || 'chk1'}", "${item.label || 'チェック'}", ${item.variable || 'CHK'}, ${item.placement || 'top'}, ${item.row || 1}, ${item.x ?? 0}, ${item.width ?? 80}`);
            break;
          case 'slider':
            emitGroupedRows(out, pad, 'SLIDER', multiRowsForBlock(b), item => `UI SLIDER "${item.eventName || 'sld1'}", ${item.min ?? 0}, ${item.max ?? 100}, ${item.step ?? 1}, ${item.variable || 'VAL'}, ${item.placement || 'top'}, ${item.row || 1}, ${item.x ?? 0}, ${item.width ?? 140}`);
            break;
          default:
            out.push(`${pad}REM ${String(b.type || '').toUpperCase()}`);
        }
      }
      return out;
    }

    function buildBasicCode() {
      const out = ['REM === Block BASIC (STRUCTURED) ===', 'INITIALIZE'];
      for (const v of setupVars || []) if (v.name) out.push(`  LET ${v.name} = ${v.value ?? 0}`);
      out.push('ENDINITIALIZE', '');
      for (const b of (program || [])) {
        if (b.type === 'rule_start') {
          out.push(`ONSTART ${b.name || 'START'}`);
          blocksToBasicLines(b.body || [], 1, out);
          out.push('ENDONSTART', '');
        } else if (b.type === 'rule_event') {
          const ruleTarget = (!String(b.targetName || '').trim() || String(b.targetName).trim() === '*') ? 'ALL' : JSON.stringify(b.targetName);
          const ruleEventVar = String(b.eventNameVar || '').trim();
          const rulePhase = String(b.eventPhase || 'DOWN').trim().toUpperCase();
          out.push(`RULE ${String(b.eventType || 'CLICK').toUpperCase()} ${ruleTarget}${ruleEventVar ? ` EVENTVAR ${JSON.stringify(ruleEventVar)}` : ''}${rulePhase !== 'DOWN' ? ` PHASE ${rulePhase}` : ''}`);
          blocksToBasicLines(b.body || [], 1, out);
          out.push('ENDRULE', '');
        } else if (b.type !== 'init_vars') {
          blocksToBasicLines([b], 0, out);
        }
      }
      for (const b of (subroutines || [])) {
        if (b.type === 'sub') {
          out.push(`SUB ${b.name || 'SUB1'}`);
          blocksToBasicLines(b.body || [], 1, out);
          out.push('ENDSUB', '');
        } else {
          blocksToBasicLines([b], 0, out);
        }
      }
      return out.join('\n');
    }

    function toggleBasicView() {
      basicViewMode = !basicViewMode;
      wsBodyEl.style.display = basicViewMode ? 'none' : '';
      const codeView = document.getElementById('basicCodeView');
      codeView.style.display = basicViewMode ? 'flex' : 'none';
      const headTools = document.getElementById('btnToggleAllSummary').parentElement;
      headTools.style.display = basicViewMode ? 'none' : 'flex';
      document.getElementById('btnBasicView').textContent = basicViewMode ? t('btnBasicViewBlock') : t('btnBasicViewCode');
      if (basicViewMode) {
        document.getElementById('basicCodeText').value = buildBasicCode();
      }
    }

    document.getElementById('btnBasicView').addEventListener('click', toggleBasicView);

    let basicParseTimer = null;
    document.getElementById('basicCodeText').addEventListener('input', () => {
      clearTimeout(basicParseTimer);
      basicParseTimer = setTimeout(() => {
        try {
          const prevSnap = snapshotState();
          const parsed = parseBasicToBlocks(document.getElementById('basicCodeText').value);
          if (parsed?.__structured) {
            program = parsed.program;
            subroutines = parsed.subroutines;
          } else {
            program = parsed || [];
            subroutines = [];
          }
          reindexTreeIds(program);
          reindexTreeIds(subroutines);
          wsMode = 'main';
          const nextSnap = snapshotState();
          if (prevSnap !== nextSnap) recordUndo(prevSnap);
          renderAll();
        } catch (err) {
        }
      }, 180);
    });

    // BASIC引数を括弧・文字列の入れ子を考慮して分割する共通スキャナ。
    function parseBasicArgs(text) {
      const args = [];
      let cur = '', quoted = false, depth = 0;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"') {
          cur += ch;
          if (quoted && text[i + 1] === '"') { cur += text[++i]; continue; }
          quoted = !quoted;
          continue;
        }
        if (!quoted && ch === '(') depth++;
        else if (!quoted && ch === ')') depth--;
        if (ch === ',' && !quoted && depth === 0) {
          args.push(parseBasicArg(cur.trim())); cur = ''; continue;
        }
        cur += ch;
      }
      if (cur.trim() || text.endsWith(',')) args.push(parseBasicArg(cur.trim()));
      return args;
    }

    function parseBasicArg(v) {
      if (v.length >= 2 && v[0] === '"' && v[v.length - 1] === '"')
        return v.slice(1, -1).replace(/""/g, '"');
      return v;
    }

    function parseBasicPair(text) {
      const a = parseBasicArgs(text);
      return a.length >= 2 ? [a[0], a[1]] : null;
    }

    // 先頭の括弧ペアと、その後ろの引数群を安全に切り出す。
    function parseBasicCoordinateCommand(line, keyword) {
      const m = line.match(new RegExp('^' + keyword + '\\s*\\(' , 'i'));
      if (!m) return null;
      let depth = 0, quoted = false, close = -1;
      for (let i = m[0].length - 1; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (quoted && line[i + 1] === '"') { i++; continue; }
          quoted = !quoted;
        } else if (!quoted && ch === '(') depth++;
        else if (!quoted && ch === ')' && --depth === 0) { close = i; break; }
      }
      if (close < 0) return null;
      return { pair: parseBasicPair(line.slice(m[0].length, close)), tail: line.slice(close + 1).replace(/^\s*,?\s*/, '') };
    }

    function applyParsedColor(block, colorExpr, circle = false) {
      const c = String(colorExpr ?? '#222222').trim();
      block.color = c;
      if (/^TEXT$/i.test(c)) { block.colorMode = 'screen'; return; }
      const rgb = c.match(/^RGB\s*\((.*)\)$/i);
      if (rgb) {
        const a = parseBasicArgs(rgb[1]);
        if (a.length === 3) {
          block.colorMode = 'rgb';
          if (circle) { block.cr = a[0]; block.cg = a[1]; block.cb = a[2]; }
          else { block.r = a[0]; block.g = a[1]; block.b = a[2]; }
          return;
        }
      }
      // PAL() は空白・大文字小文字を許容し、括弧の対応を確認して式を保持する。
      const palMatch = c.match(/^\s*PAL\s*\(([\s\S]*)\)\s*$/i);
      if (palMatch) {
        block.colorMode = 'palette';
        block.paletteIndex = palMatch[1].trim();
        return;
      }
      const namedColors = new Set(['black','silver','gray','grey','white','maroon','red','purple','fuchsia','green','lime','olive','yellow','navy','blue','teal','aqua','orange','pink','cyan','magenta','transparent']);
      if (/^#[0-9a-f]{3,8}$/i.test(c) || namedColors.has(c.toLowerCase())) block.colorMode = 'picker';
      else { block.colorMode = 'expr'; block.colorExpr = c; }
    }

    function parseBasicLegacy(source) {
      const metaLine = source.split(/\r?\n/).map(x => x.trim()).find(x => /^REM Block_STATE_JSON:/i.test(x));
      if (metaLine) {
        try {
          const state = JSON.parse(decodeURIComponent(escape(atob(metaLine.slice(metaLine.indexOf(':') + 1)))));
          if (state && Array.isArray(state.program) && Array.isArray(state.subroutines)) {
            return { __BlockState: true, state };
          }
        } catch (e) { }
      }
      const lines = source.split(/\r?\n/).map(x => x.trim()).filter(x => x && !/^REM\b/i.test(x));
      const root = [], stack = [{ list: root, block: null }];
      let activeMultiGroup = null;
      const add = b => {
        b.id = idCounter++;
        stack[stack.length - 1].list.push(b);
      };
      for (const line of lines) {
        const groupTypes = { LET: 'let', PRINT: 'print', PSET: 'point', POINT: 'point_get', RECT: 'rect', CIRCLE: 'circle', LINE: 'line', BUTTON: 'button', TEXTBOX: 'textbox', NUMINPUT: 'number_input', RADIO: 'radio', CHECKBOX: 'checkbox', SLIDER: 'slider', ARRAYSET: 'array_set' };
        const groupStart = line.match(/^(LET|PRINT|PSET|POINT|RECT|CIRCLE|LINE|BUTTON|TEXTBOX|NUMINPUT|RADIO|CHECKBOX|SLIDER|ARRAYSET)START$/i);
        const groupEnd = line.match(/^END(LET|PRINT|PSET|POINT|RECT|CIRCLE|LINE|BUTTON|TEXTBOX|NUMINPUT|RADIO|CHECKBOX|SLIDER|ARRAYSET)$/i);
        if (groupStart) {
          const token = groupStart[1].toUpperCase();
          const group = token === 'LET'
            ? { type: 'let', assignments: [], variable: '', value: '' }
            : token === 'ARRAYSET'
              ? { type: 'array_set', name: 'A', dimensions: '1', assignments: [] }
              : { type: groupTypes[token], items: [] };
          add(group);
          activeMultiGroup = { token, block: group };
          continue;
        }
        if (groupEnd) {
          if (activeMultiGroup && activeMultiGroup.token === groupEnd[1].toUpperCase()) activeMultiGroup = null;
          continue;
        }
        // 以前の「LET START」表記も読み込み可能にする
        if (/^LET\s+START$/i.test(line)) {
          const group = { type: 'let', assignments: [], variable: '', value: '' };
          add(group); activeMultiGroup = { token: 'LET', block: group }; continue;
        }
        if (/^ENDSPRITEREG$/i.test(line) || /^ENDSPRITESLOT$/i.test(line) || /^ENDBGTILE$/i.test(line) || /^ENDBGREG$/i.test(line)) { if (stack.length > 1) stack.pop(); continue; }
        if (/^END SELECT$/i.test(line)) {
          while (stack.length > 1 && stack[stack.length - 1].block?.type !== 'select') stack.pop();
          if (stack.length > 1) stack.pop();
          continue;
        }
        if (/^END SUB$/i.test(line) || /^ENDEVENTIF$/i.test(line) || /^END IF$/i.test(line) ||
          /^NEXT\b/i.test(line) || /^WEND$/i.test(line) || /^END LOOP$/i.test(line) ||
          /^END EVENT$/i.test(line) || /^END START$/i.test(line)) {
          if (stack.length > 1) stack.pop();
          continue;
        }
        if (/^ELSE$/i.test(line)) {
          const c = stack[stack.length - 1];
          if (c.block) {
            c.block.elseBody = [];
            c.list = c.block.elseBody;
          }
          continue;
        }
        if (/^CASE ELSE$/i.test(line)) {
          let si = -1;
          for (let j = stack.length - 1; j >= 0; j--) {
            if (stack[j].block?.type === 'select') { si = j; break; }
          }
          if (si >= 0) {
            stack.length = si + 1;
            const sel = stack[si].block;
            sel.elseBody = [];
            stack.push({ list: sel.elseBody, block: { type: 'case_else', parent: sel } });
          }
          continue;
        }
        let b = null, m;
        if ((m = line.match(/^SPRITEREG\s+(.+)$/i))) b = { type: 'sprite_register', number: m[1], body: [] };
        else if ((m = line.match(/^BGREG\s+(.+)$/i))) b = { type: 'bg_register', number: m[1], body: [] };
        else if ((m = line.match(/^BGTILE\s*(.*)$/i))) b = { type: 'bg_slot', slot: m[1] || '0', body: [] };
        else if ((m = line.match(/^BGSHOW\s*(.*)$/i))) { const a = parseBasicArgs(m[1]); b = { type: 'bg_show', number: a[0] ?? '0', x: a[1] ?? '0', y: a[2] ?? '0', source: a[3] === 'sprite' ? 'sprite' : 'bg' }; }
        else if ((m = line.match(/^SPRITESLOT\s*(.*)$/i))) b = { type: 'sprite_slot', slot: m[1] || '0', body: [] };
        else if ((m = line.match(/^SPRITESHOW\s*(.*)$/i))) { const a = parseBasicArgs(m[1]); const hasRotation = a.length >= 6 || (a.length >= 5 && !['sprite','bg'].includes(String(a[4]).toLowerCase())); b = { type: 'sprite_show', number: a[0] ?? '0', x: a[1] ?? '0', y: a[2] ?? '0', scale: a[3] ?? '1', deg: hasRotation ? (a[4] ?? '0') : '0', source: (hasRotation ? a[5] : a[4]) === 'bg' ? 'bg' : 'sprite' }; }
        else if ((m = line.match(/^SUB\s+(\S+)/i))) b = { type: 'sub', name: m[1], body: [] };
        else if ((m = line.match(/^EVENTIF\s+(\S+)\s+("(?:[^"]|"")*"|\S*)(?:\s+(UP|DOWN))?\s+THEN$/i))) {
          let target = m[2];
          try { target = JSON.parse(target); } catch (e) { target = target.replace(/^['"]|['"]$/g, ''); }
          b = { type: 'event_if', eventType: m[1], targetName: target, eventPhase: (m[3] || 'DOWN').toUpperCase(), body: [] };
        }
        else if ((m = line.match(/^IF\s+(.+?)\s+THEN$/i))) {
          const fullCond = m[1].trim();
          const isComplex = /\b(AND|OR|NOT)\b/i.test(fullCond) || fullCond.includes('(');
          const simple = !isComplex && fullCond.match(/^(.+?)\s*(<=|>=|<>|!=|=|<|>)\s*(.+)$/);
          if (simple) {
            b = { type: 'if', condMode: 'parts', leftExpr: simple[1].trim(), op: simple[2], rightExpr: simple[3].trim(), body: [], elseBody: [] };
          } else {
            b = { type: 'if', condMode: 'expr', condExpr: fullCond, leftExpr: '', op: '=', rightExpr: '', body: [], elseBody: [] };
          }
        }
        else if ((m = line.match(/^FOR\s+(\w+)\s*=\s*(.*?)\s+TO\s+(.*?)\s+STEP\s+(.*)$/i))) b = { type: 'for', variable: m[1], start: m[2], end: m[3], step: m[4], body: [] };
        else if ((m = line.match(/^WHILE\s+(.+)$/i))) b = { type: 'while', cond: m[1], body: [] };
        else if ((m = line.match(/^LOOP\s*\((.*?)\)$/i))) b = { type: 'loop_count', count: m[1], body: [] };
        else if ((m = line.match(/^SELECT CASE\s+(.+)$/i))) b = { type: 'select', expr: m[1], cases: [], elseBody: [] };
        else if ((m = line.match(/^CASE\s+(.+)$/i))) {
          let si = -1;
          for (let j = stack.length - 1; j >= 0; j--) {
            if (stack[j].block?.type === 'select') { si = j; break; }
          }
          if (si >= 0) {
            stack.length = si + 1;
            const sel = stack[si].block;
            const ca = { id: idCounter++, type: 'case', value: m[1], body: [] };
            sel.cases.push(ca);
            stack.push({ list: ca.body, block: ca });
          }
          continue;
        }
        else if ((m = line.match(/^ARRAYDATA\s+([A-Za-z_][\w$]*)\s*=\s*(.+)$/i))) b = { type: 'array_set', name: m[1], dimensions: m[2].trim().startsWith('{{') ? '2' : '1', inputMode: 'literal', literal: m[2].trim(), assignments: [] };
        else if ((m = line.match(/^LET\s+([A-Za-z_][\w$]*)(?:\s*\((.*)\))?\s*=\s*(.+)$/i))) {
          if (m[2] !== undefined) { const ix = parseBasicArgs(m[2]); b = { type: 'array_set', name: m[1], dimensions: ix.length > 1 ? '2' : '1', assignments: [{ index1: ix[0] ?? '0', index2: ix[1] ?? '0', value: m[3] }] }; }
          else b = { type: 'let', assignments: [{ id: idCounter++, variable: m[1], value: m[3] }], variable: m[1], value: m[3] };
        }
        else if ((m = line.match(/^INPUT\s+(.+)$/i))) { const a = parseBasicArgs(m[1]); if (a.length >= 2) b = { type: 'input', prompt: a[0], variable: a[1] }; }
        else if (/^CLS$/i.test(line)) b = { type: 'clear' };
        else if ((m = line.match(/^WAIT\s+(.*)$/i))) b = { type: 'wait', ms: m[1] };
        else if ((m = line.match(/^PLAY\s*(.*)$/i))) { const a = parseBasicArgs(m[1]); if (a.length >= 3) { b = { type: 'play', volume: a[0] ?? '8', loop: a[1] ?? '0', mml: a[2] ?? '' }; } else { b = { type: 'play', volume: a[0] ?? '8', loop: '0', mml: a[1] ?? '' }; } }
        else if ((m = line.match(/^BEEP\s*(.*)$/i))) { const a = parseBasicArgs(m[1]); b = { type: 'beep', frequency: a[0] ?? '440', duration: a[1] ?? '200', tail: a[2] ?? '120', waveform: a[3] ?? '0' }; }
        else if ((m = line.match(/^GOTO\s+(\S+)$/i))) b = { type: 'goto', target: m[1] };
        else if ((m = line.match(/^GOSUB\s+(\S+)$/i))) b = { type: 'gosub', target: m[1] };
        else if (/^RETURN$/i.test(line)) b = { type: 'return' };
        else if ((m = line.match(/^\*([\w]+)$/))) b = { type: 'label', name: m[1] };
        else if ((m = line.match(/^([\w]+):$/))) b = { type: 'label', name: m[1] }; // 旧形式も読み込み対応
        else if ((m = line.match(/^SCREEN\s+MODE\s*,?\s*(.*)$/i))) { const a = parseBasicArgs(m[1]); b = { type: 'screen', resolution: a[0] ?? '1', display: a[1] ?? '1', spriteSize: a[2] ?? '0', textColorMode: 'picker', textColor: '#0f172a', bgColorMode: 'picker', bgColor: '#ffffff' }; }
        else if ((m = line.match(/^COLOR\s+TEXT\s*=\s*(.+?)\s*,?\s*BG\s*=\s*(.+)$/i))) {
          let target = stack[stack.length - 1].list; let prev = target.length ? target[target.length - 1] : null;
          if (!prev || prev.type !== 'screen') { b = { type: 'screen', resolution: '1', display: '1' }; add(b); prev = b; }
          const applyPref = (block, prefix, value) => { const tmp = { type: 'screen' }; applyParsedColor(tmp, value); block[`${prefix}ColorMode`] = tmp.colorMode || 'picker'; if (tmp.colorMode === 'rgb') { block[`${prefix}R`] = tmp.r; block[`${prefix}G`] = tmp.g; block[`${prefix}B`] = tmp.b; } else if (tmp.colorMode === 'palette') block[`${prefix}PaletteIndex`] = tmp.paletteIndex; else if (tmp.colorMode === 'expr') block[`${prefix}ColorExpr`] = tmp.colorExpr; else block[`${prefix}Color`] = tmp.color; };
          applyPref(prev, 'text', m[1]); applyPref(prev, 'bg', m[2]); continue;
        }
        else if ((m = line.match(/^COLOR\s+(.+)$/i))) { /* Legacy COLOR is retained as a no-op compatibility command. */ continue; }
        else if ((m = line.match(/^PRINT\s+(.+)$/i))) {
          const a = parseBasicArgs(m[1]);
          if (a.length >= 5) {
            // ★先頭引数がもともと "..." で囲まれていた場合は、ダブルクォーテーションを復元して変数扱いを防ぐ
            const firstRaw = m[1].trim();
            const isQuoted = firstRaw.startsWith('"');
            const textVal = isQuoted ? `"${a[0]}"` : a[0];
            b = { type: 'print', text: textVal, x: a[1], y: a[2], size: a[3] };
            applyParsedColor(b, a.slice(4).join(', '));
          }
        }
        else if ((m = line.match(/^RECT\s*(.+)$/i))) {
          const coord = parseBasicCoordinateCommand('RECT ' + m[1], 'RECT');
          if (coord && coord.pair) {
            const sep = coord.tail.indexOf('-(');
            if (sep >= 0) {
              // 【旧形式 -(x2, y2) の互換読み込み】
              const rest = coord.tail.slice(sep + 2);
              const close = rest.indexOf(')');
              const xy2 = parseBasicPair(rest.slice(0, close));
              const tail = parseBasicArgs(rest.slice(close + 1).replace(/^\s*,\s*/, ''));
              const n1x = Number(coord.pair[0]), n2x = Number(xy2[0]);
              const n1y = Number(coord.pair[1]), n2y = Number(xy2[1]);
              b = {
                type: 'rect',
                x: coord.pair[0],
                y: coord.pair[1],
                w: (!Number.isNaN(n1x) && !Number.isNaN(n2x)) ? String(n2x - n1x) : `${xy2[0]}-(${coord.pair[0]})`,
                h: (!Number.isNaN(n1y) && !Number.isNaN(n2y)) ? String(n2y - n1y) : `${xy2[1]}-(${coord.pair[1]})`,
                fill: tail[1] ?? '0',
                cx: tail[2] ?? '0',
                cy: tail[3] ?? '0',
                deg: tail[4] ?? '0'
              };
              applyParsedColor(b, tail[0]);
            } else {
              // 【新形式】RECT (x, y), w, h, color, fill, cx, cy, deg
              const a = parseBasicArgs(coord.tail);
              b = {
                type: 'rect',
                x: coord.pair[0],
                y: coord.pair[1],
                w: a[0] ?? '0',
                h: a[1] ?? '0',
                fill: a[3] ?? '0',
                cx: a[4] ?? '0',
                cy: a[5] ?? '0',
                deg: a[6] ?? '0'
              };
              applyParsedColor(b, a[2]);
            }
          }
        }
        else if ((m = line.match(/^DRAWLINE\s*(.+)$/i))) {
          const coord = parseBasicCoordinateCommand('DRAWLINE ' + m[1], 'DRAWLINE');
          if (coord) {
            const rest = coord.tail;
            const sep = rest.indexOf('-(');
            if (sep >= 0) {
              const after = rest.slice(sep + 2);
              let depth = 1, close = -1;
              for (let i = 0; i < after.length; i++) { if (after[i] === '(') depth++; else if (after[i] === ')' && --depth === 0) { close = i; break; } }
              if (close >= 0) {
                const xy2 = parseBasicPair(after.slice(0, close));
                const tail = parseBasicArgs(after.slice(close + 1).replace(/^\s*,\s*/, ''));
                if (coord.pair && xy2 && tail.length >= 2) {
                  b = { type: 'line', x1: coord.pair[0], y1: coord.pair[1], x2: xy2[0], y2: xy2[1], width: tail[1] };
                  applyParsedColor(b, tail[0]);
                }
              }
            }
          }
        }
        else if ((m = line.match(/^POINT\s*(.+)$/i))) {
          const coord = parseBasicCoordinateCommand('POINT ' + m[1], 'POINT');
          const outMatch = coord?.tail.match(/^->\s*(.+)$/);
          if (coord?.pair && outMatch) {
            const vars = parseBasicArgs(outMatch[1]);
            if (vars.length >= 3) b = { type: 'point_get', x: coord.pair[0], y: coord.pair[1], rVar: vars[0], gVar: vars[1], bVar: vars[2] };
          }
        }
        else if ((m = line.match(/^PSET\s*(.+)$/i))) {
          const coord = parseBasicCoordinateCommand('PSET ' + m[1], 'PSET');
          if (coord && coord.pair) {
            const a = parseBasicArgs(coord.tail);
            if (a.length >= 2) {
              // 旧形式/逆順形式の両方を受け付ける: PSET (x,y), size, color または color, size
              const colorAt = a.findIndex(v => /^\s*(?:PAL|RGB)\s*\(/i.test(String(v)) || /^\s*#[0-9a-f]{3,8}\s*$/i.test(String(v)) || /^(?:black|silver|gray|grey|white|maroon|red|purple|fuchsia|green|lime|olive|yellow|navy|blue|teal|aqua|orange|pink|cyan|magenta|transparent)$/i.test(String(v).trim()));
              const colorIndex = colorAt >= 0 ? colorAt : a.length - 1;
              const colorValue = a[colorIndex];
              const sizeValue = a.find((_, i) => i !== colorIndex) ?? '4';
              b = { type: 'point', x: coord.pair[0], y: coord.pair[1], size: sizeValue };
              applyParsedColor(b, colorValue);
            }
          }
        }
        else if ((m = line.match(/^CIRCLE\s*(.+)$/i))) {
          const coord = parseBasicCoordinateCommand('CIRCLE ' + m[1], 'CIRCLE');
          if (coord && coord.pair) {
            const a = parseBasicArgs(coord.tail);
            if (a.length >= 2) {
              const fillRaw = String(a[2] ?? '0').trim();
              b = {
                type: 'circle',
                x: coord.pair[0],
                y: coord.pair[1],
                r: a[0],
                fill: /^(F|BF)$/i.test(fillRaw) ? '1' : /^B$/i.test(fillRaw) ? '0' : fillRaw,
                ex: a[3] ?? '1',
                ey: a[4] ?? '1',
                deg: a[5] ?? '0',
                startAngle: a[6] ?? '0',     // ★追加
                endAngle: a[7] ?? '360',     // ★追加
                arcType: a[8] ?? 'pie'       // ★追加
              };
              applyParsedColor(b, a[1], true);
            }
          }
        }
        else if ((m = line.match(/^UI\s+(BUTTON|TEXTBOX|NUMINPUT|RADIO|CHECKBOX|SLIDER)\s+(.+)$/i))) {
          const kind = m[1].toUpperCase(), args = parseBasicArgs(m[2]);
          const val = i => args[i] ?? '';
          if (kind === 'BUTTON' && args.length >= 6) b = { type: 'button', eventName: val(0), label: val(1), placement: val(2) || 'top', row: val(3) || 1, x: val(4) || 0, width: val(5) || '80' };
          else if (kind === 'TEXTBOX' && args.length >= 6) b = { type: 'textbox', eventName: val(0), variable: val(1), placement: val(2) || 'top', row: val(3) || 1, x: val(4) || 0, width: val(5) || '80' };
          else if (kind === 'NUMINPUT' && args.length >= 11) b = { type: 'number_input', eventName: val(0), variable: val(1), min: val(2), max: val(3), step: val(4), initialVal: val(5), placeholder: val(6), placement: val(7), row: val(8), x: val(9), width: val(10) };
          else if (kind === 'RADIO' && args.length >= 8) {
            const hasVals = args.length >= 9;
            b = {
              type: 'radio',
              eventName: val(0),
              groupName: val(1),
              options: val(2),
              optionValues: hasVals ? val(3) : String(val(2)).split(',').map((_, i) => i + 1).join(','),
              variable: hasVals ? val(4) : val(3),
              placement: hasVals ? val(5) : (val(4) || 'top'),
              row: hasVals ? (val(6) || 1) : (val(5) || 1),
              x: hasVals ? (val(7) || 0) : (val(6) || 0),
              width: hasVals ? (val(8) || '80') : (val(7) || '80')
            };
          }
          else if (kind === 'CHECKBOX' && args.length >= 7) b = { type: 'checkbox', eventName: val(0), label: val(1), variable: val(2), placement: val(3) || 'top', row: val(4) || 1, x: val(5) || 0, width: val(6) || '80' };
          else if (kind === 'SLIDER' && args.length >= 9) b = { type: 'slider', eventName: val(0), min: val(1), max: val(2), step: val(3), variable: val(4), placement: val(5) || 'top', row: val(6) || 1, x: val(7) || 0, width: val(8) || '140' };
        }
        if (b) {
          if (activeMultiGroup && b.type === activeMultiGroup.block.type) {
            if (b.type === 'let') {
              const row = (b.assignments || [])[0];
              if (row) activeMultiGroup.block.assignments.push({ id: idCounter++, variable: row.variable, value: row.value });
            } else if (b.type === 'array_set') {
              const row = (b.assignments || [])[0];
              if (row) { activeMultiGroup.block.name = b.name || activeMultiGroup.block.name; activeMultiGroup.block.dimensions = b.dimensions || activeMultiGroup.block.dimensions; activeMultiGroup.block.assignments.push({ id: idCounter++, index1: row.index1, index2: row.index2, value: row.value }); }
            } else {
              const item = { ...b };
              delete item.id; delete item.type;
              activeMultiGroup.block.items.push({ id: idCounter++, ...item });
            }
          } else {
            add(b);
            if (b.body || b.elseBody || b.cases) stack.push({ list: b.body || b.cases?.[0]?.body || [], block: b });
          }
        }
      }
      return root;
    }

    function safeDecodeBasicName(value) { try { return decodeURIComponent(value); } catch (e) { return value; } }

    function parseBasicToBlocks(source) {
      const raw = source.split(/\r?\n/);
      let inInit = false;
      const initVars = [];
      const converted = [];
      for (const line of raw) {
        const trimLine = line.trim();
        if (/^INITIALIZE$/i.test(trimLine)) { inInit = true; converted.push('REM === 初期設定 ==='); continue; }
        if (/^ENDINITIALIZE$/i.test(trimLine)) { inInit = false; continue; }
        if (inInit) {
          const m = trimLine.match(/^LET\s+([\w$]+)\s*=\s*(.+)$/i);
          if (m) initVars.push({ id: idCounter++, name: m[1], value: m[2] });
          continue;
        }
        let m;
        if ((m = trimLine.match(/^ONSTART\s*(.*)$/i))) { converted.push(`SUB __ONSTART__${encodeURIComponent(m[1] || 'START')}`); continue; }
        if (/^ENDONSTART$/i.test(trimLine)) { converted.push('END SUB'); continue; }
        if ((m = trimLine.match(/^RULE\s+(\S+)\s+(ALL|\*|"(?:\\\\.|[^"])*"|\S+)(?:\s+EVENTVAR\s+("(?:\\\\.|[^"])*"|\S+))?(?:\s+PHASE\s+(\S+))?$/i))) {
          let target = m[2];
          if (/^(ALL|\*)$/i.test(target)) target = '*';
          else { try { target = JSON.parse(target); } catch (e) { target = target.replace(/^['"]|['"]$/g, ''); } }
          let eventVar = '';
          if (m[3]) { try { eventVar = JSON.parse(m[3]); } catch (e) { eventVar = m[3].replace(/^['"]|['"]$/g, ''); } }
          const phase = String(m[4] || 'DOWN').toUpperCase();
          converted.push(`SUB __RULE__${String(m[1]).toLowerCase()}__${encodeURIComponent(target)}__EVENTVAR__${encodeURIComponent(eventVar)}__PHASE__${encodeURIComponent(phase)}`);
          continue;
        }
        if (/^ENDRULE$/i.test(trimLine) || /^ENDSUB$/i.test(trimLine)) { converted.push('END SUB'); continue; }
        converted.push(line);
      }
      const parsed = parseBasicLegacy(converted.join('\n'));
      const main = [], subs = [];
      for (const b of parsed || []) {
        if (b.type === 'sub' && b.name.startsWith('__ONSTART__')) {
          main.push({ id: idCounter++, type: 'rule_start', name: safeDecodeBasicName(b.name.slice('__ONSTART__'.length)), body: b.body || [] });
        } else if (b.type === 'sub' && b.name.startsWith('__RULE__')) {
          const v = b.name.slice('__RULE__'.length), ix = v.indexOf('__');
          main.push({
            id: idCounter++,
            type: 'rule_event',
            eventType: ix >= 0 ? v.slice(0, ix) : 'CLICK',
            targetName: ix >= 0 ? safeDecodeBasicName(v.slice(ix + 2).split('__EVENTVAR__')[0]) : '',
            eventNameVar: v.includes('__EVENTVAR__') ? safeDecodeBasicName(v.slice(v.indexOf('__EVENTVAR__') + '__EVENTVAR__'.length).split('__PHASE__')[0]) : '',
            eventPhase: v.includes('__PHASE__') ? safeDecodeBasicName(v.slice(v.indexOf('__PHASE__') + '__PHASE__'.length)) : 'DOWN',
            body: b.body || []
          });
        } else if (b.type === 'sub') {
          subs.push(b);
        } else {
          main.push(b);
        }
      }
      setupVars = initVars;
      setupCollapsed = false;
      return { __structured: true, program: main, subroutines: subs };
    }

    function saveBas() {
      const code = buildBasicCode();
      const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'program.TXT';
      a.click();
      URL.revokeObjectURL(url);
    }

    document.getElementById('btnBasSave').addEventListener('click', saveBas);
    document.getElementById('btnBasLoad').addEventListener('click', () => document.getElementById('basFileInput').click());
    document.getElementById('basFileInput').addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          mutateWithUndo(() => {
            const parsed = parseBasicToBlocks(String(r.result || ''));
            if (parsed?.__structured) {
              program = parsed.program;
              subroutines = parsed.subroutines;
              wsMode = 'main';
            } else if (parsed?.__BlockState) {
              const st = parsed.state;
              setupCollapsed = !!st.setupCollapsed;
              setupVars = Array.isArray(st.setupVars) ? st.setupVars : [];
              program = st.program;
              subroutines = st.subroutines;
              wsMode = st.wsMode === 'sub' ? 'sub' : 'main';
            } else {
              program = parsed;
              subroutines = [];
              setupVars = [];
              wsMode = 'main';
            }
            reindexTreeIds(program);
            reindexTreeIds(subroutines);
            activeProgramId = null;
          });
          renderAll();
        } catch (err) {
        }
        e.target.value = '';
      };
      r.readAsText(f);
    });

    function fitBlockParameterWidths(root = wsBodyEl) {
      if (!root) return;
      const canvas = fitBlockParameterWidths.canvas || (fitBlockParameterWidths.canvas = document.createElement('canvas'));
      const ctx = canvas.getContext('2d');
      const controls = root.querySelectorAll(
        '.block-fields input:not([type="color"]), .block-fields select, .multi-edit-row input, .array-edit-row input, .array-config input, .array-config select, .case-card input[data-case-key], .setup-var-row input[data-vkey]'
      );
      controls.forEach(el => {
        const style = getComputedStyle(el);
        ctx.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        let value;
        if (el.tagName === 'SELECT') {
          const option = el.options[el.selectedIndex];
          value = option ? option.text : el.value;
        } else {
          value = el.value || ''; // 空欄時にplaceholder文字列で幅が広がらないようにする
        }
        const extra = el.tagName === 'SELECT' ? 34 : 22;
        const min = el.dataset.vkey ? 24 :
                    el.classList.contains('narrow') ? 54 : 64;
        const measured = Math.ceil(ctx.measureText(String(value)).width + extra);
        const width = Math.max(min, Math.min(200, measured));
        el.style.width = `${width}px`;
        el.style.maxWidth = '200px';
      });
    }

    function renderAll() {
      tabMain.classList.toggle('active', !basicViewMode && wsMode === 'main');
      tabSub.classList.toggle('active', !basicViewMode && wsMode === 'sub');

      const root = wsMode === 'main' ? program : subroutines;
      blockCounterEl.textContent = `${countBlocks(root)}${t('blocksSuffix')}`;
      btnToggleAllSummary.textContent = allCollapsed() ? t('expandAll') : t('collapseAll');

      const setupPart = wsMode === 'main' ? renderSetupHtml() : '';
      const emptyPart = root.length === 0
        ? `<div style="text-align:center;padding:28px 12px;color:var(--text-muted);">
            ${esc(wsMode === 'main' ? t('emptyMain') : t('emptySub'))}
           </div>`
        : '';

      wsBodyEl.innerHTML = setupPart + renderBlocksHtml(root) + emptyPart;
      syncAtlasPreviewButtons();
      fitBlockParameterWidths(wsBodyEl);
      // 入力中も文字列の長さに応じて即時に幅を追従させる
      wsBodyEl.querySelectorAll('input:not([type="color"])').forEach(inp => {
        inp.addEventListener('input', () => fitBlockParameterWidths(inp.closest('.block-node') || wsBodyEl));
      });
      wsBodyEl.querySelectorAll('select').forEach(sel => {
        sel.addEventListener('change', () => fitBlockParameterWidths(sel.closest('.block-node') || wsBodyEl));
      });
      bindAllWorkspaceHandlers();
      const codeTextarea = document.getElementById('basicCodeText');
      if (basicViewMode && document.activeElement !== codeTextarea) {
        codeTextarea.value = buildBasicCode();
      }
    }

    function bindAllWorkspaceHandlers() {
      const btnSetupToggle = document.getElementById('btnToggleSetup');
      if (btnSetupToggle) {
        btnSetupToggle.addEventListener('click', () => {
          setupCollapsed = !setupCollapsed;
          renderAll();
        });
      }

      const btnAddVar = document.getElementById('btnAddVar');
      if (btnAddVar) {
        btnAddVar.addEventListener('click', () => {
          mutateWithUndo(() => {
            setupCollapsed = false;
            setupVars.push({ id: idCounter++, name: 'var' + (setupVars.length + 1), value: '0' });
          });
          renderAll();
        });
      }

      wsBodyEl.querySelectorAll('[data-vdel]').forEach(delBtn => {
        delBtn.addEventListener('click', () => {
          const vid = Number(delBtn.dataset.vdel);
          mutateWithUndo(() => {
            setupVars = setupVars.filter(v => v.id !== vid);
          });
          renderAll();
        });
      });

      wsBodyEl.querySelectorAll('.setup-var-row input').forEach(inp => {
        const vid = Number(inp.closest('.setup-var-row').dataset.vid);
        const vkey = inp.dataset.vkey;
        const vObj = setupVars.find(v => v.id === vid);
        if (!vObj) return;

        inp.addEventListener('focus', () => {
          focusedTextInput = inp;
          if (editStartSnapshot === null) editStartSnapshot = snapshotState();
        });
        inp.addEventListener('input', () => {
          vObj[vkey] = inp.value;
        });
        inp.addEventListener('change', () => {
          const prev = editStartSnapshot || snapshotState();
          vObj[vkey] = inp.value;
          const next = snapshotState();
          if (prev !== next) recordUndo(prev);
          editStartSnapshot = null;
        });
      });

      wsBodyEl.querySelectorAll('.var-picker-btn').forEach(vBtn => {
        vBtn.addEventListener('mousedown', e => e.preventDefault());
        vBtn.addEventListener('click', e => {
          e.preventDefault();
          e.stopPropagation();
          const rowEl = vBtn.closest('.multi-edit-row');
          const labelEl = vBtn.closest('label');
          const targetKey = vBtn.dataset.varTarget;
          const inputEl = rowEl && targetKey
            ? rowEl.querySelector(`input[data-assignment-key="${targetKey}"]`)
            : (labelEl ? labelEl.querySelector('input[type="text"]') : null);
          if (!inputEl) return;
          if (varDropdownMenuEl.style.display === 'block' && activeVarTargetInput === inputEl) {
            hideVarDropdown();
          } else {
            openVarDropdown(vBtn, inputEl, vBtn.dataset.varMode || 'expr');
          }
        });
      });

      wsBodyEl.querySelectorAll('.event-variable-select').forEach(sel => {
        sel.addEventListener('change', () => {
          const label = sel.closest('label');
          const input = label && label.querySelector(`input[data-key="${sel.dataset.targetKey}"]`);
          if (!input || !sel.value) return;
          input.value = sel.value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          sel.value = '';
        });
      });

      wsBodyEl.querySelectorAll('.case-event-select').forEach(sel => {
        sel.addEventListener('change', () => {
          if (!sel.value) return;
          const caseCard = sel.closest('.case-card');
          const input = caseCard && caseCard.querySelector(`input[data-case-id="${sel.dataset.caseId}"][data-case-key="value"]`);
          if (!input) return;
          input.value = sel.value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          sel.value = '';
        });
      });

      const root = wsMode === 'main' ? program : subroutines;
      wsBodyEl.querySelectorAll('.nested-dropzone').forEach(zone => {
        zone.addEventListener('contextmenu', e => {
          e.preventDefault();
          e.stopPropagation();
          selectedSlot = {
            parentId: Number(zone.dataset.parentId),
            slot: zone.dataset.slot || 'body',
            ...(zone.dataset.caseId ? { caseId: Number(zone.dataset.caseId) } : {})
          };
          selectedBlockId = null;
          contextBlockId = null;
          showBlockContextMenu(e.clientX, e.clientY, null);
          wsBodyEl.querySelectorAll('.nested-dropzone.is-slot-selected').forEach(el => el.classList.remove('is-slot-selected'));
          zone.classList.add('is-slot-selected');
        });
        zone.addEventListener('click', e => {
          if (e.target.closest('.block-node')) return;
          e.stopPropagation();
          selectedSlot = {
            parentId: Number(zone.dataset.parentId),
            slot: zone.dataset.slot || 'body',
            ...(zone.dataset.caseId ? { caseId: Number(zone.dataset.caseId) } : {})
          };
          selectedBlockId = null;
          wsBodyEl.querySelectorAll('.nested-dropzone.is-slot-selected').forEach(el => el.classList.remove('is-slot-selected'));
          zone.classList.add('is-slot-selected');
          wsBodyEl.querySelectorAll('.block-node.is-selected').forEach(el => el.classList.remove('is-selected'));
        });
      });

      wsBodyEl.querySelectorAll('.block-node').forEach(nodeEl => {
        const bid = Number(nodeEl.dataset.id);
        const blk = findBlock(root, bid);
        if (!blk) return;

        nodeEl.addEventListener('click', e => {
          if (e.target.closest('.block-node') !== nodeEl) return;
          if (e.target.closest('input,select,button')) return;
          selectedBlockId = bid;
          selectedSlot = null;
          renderAll();
        });

        nodeEl.addEventListener('contextmenu', e => {
          e.preventDefault();
          e.stopPropagation();
          selectedBlockId = bid;
          selectedSlot = null;
          showBlockContextMenu(e.clientX, e.clientY, bid);
          wsBodyEl.querySelectorAll('.block-node.is-selected').forEach(el => el.classList.remove('is-selected'));
          nodeEl.classList.add('is-selected');
        });

        const tab = nodeEl.querySelector(':scope > .left-drag-tab');
        if (tab) {
          tab.addEventListener('dragstart', e => {
            e.stopPropagation();
            beginWorkspaceDrag(e, bid, blockTitle(blk.type));
          });
          tab.addEventListener('dragend', e => {
            e.stopPropagation();
            finishDrag();
          });
        }

        const sumBtn = nodeEl.querySelector(':scope > .block-main > .block-title-bar .summary-toggle-btn');
        if (sumBtn) {
          sumBtn.addEventListener('click', e => {
            e.stopPropagation();
            blk.collapsed = !blk.collapsed;
            renderAll();
          });
        }

        nodeEl.querySelectorAll(':scope > .block-main > .block-title-bar button[data-act="up"], :scope > .block-main > .block-title-bar button[data-act="down"], :scope > .block-main > .block-title-bar button[data-act="del"]').forEach(actBtn => {
          actBtn.addEventListener('click', e => {
            e.stopPropagation();
            const act = actBtn.dataset.act;
            const ownerList = findOwnerList(root, bid);
            if (!ownerList) return;
            const idx = ownerList.indexOf(blk);
            if (idx === -1) return;

            if (act === 'del') {
              mutateWithUndo(() => deleteBlockById(bid));
              syncStripRowHeights();
              renderAll();
            } else if (act === 'up' && idx > 0) {
              mutateWithUndo(() => {
                [ownerList[idx - 1], ownerList[idx]] = [ownerList[idx], ownerList[idx - 1]];
              });
              renderAll();
            } else if (act === 'down' && idx < ownerList.length - 1) {
              mutateWithUndo(() => {
                [ownerList[idx + 1], ownerList[idx]] = [ownerList[idx], ownerList[idx + 1]];
              });
              renderAll();
            }
          });
        });

        nodeEl.querySelectorAll('[data-key]').forEach(ctrl => {
          if (ctrl.closest('.block-node') !== nodeEl) return;
          const k = ctrl.dataset.key;

          ctrl.addEventListener('focus', () => {
            if (ctrl.tagName === 'INPUT' && ctrl.type === 'text') {
              focusedTextInput = ctrl;
            }
            if (editStartSnapshot === null) editStartSnapshot = snapshotState();
          });

          const applyVal = () => {
            if (k === 'defaultChecked') {
              blk[k] = ctrl.value === 'true';
            } else {
              blk[k] = ctrl.value;
            }
            // 読み込み時に保持した矩形の終点式は、対応する寸法を編集したら無効化する。
            if (blk.type === 'rect') {
              if (k === 'x' || k === 'w') delete blk.rawX2;
              if (k === 'y' || k === 'h') delete blk.rawY2;
            }
          };

          ctrl.addEventListener('input', () => {
            applyVal();
            const sumEl = nodeEl.querySelector(':scope > .block-main > .block-title-bar .block-summary-text');
            if (sumEl) sumEl.textContent = blockSummary(blk);
          });

          ctrl.addEventListener('change', () => {
            const prev = editStartSnapshot || snapshotState();

            applyVal();

            // イベント種別を変更した場合、イベント名を確認・更新する
            if (
              k === 'eventType' &&
              (blk.type === 'event_if' || blk.type === 'rule_event')
            ) {
              const opts = eventTargetOptionsForType(
                blk.eventType || (blk.type === 'event_if' ? 'mouse' : 'any')
              );

              // 現在のイベント名が新しい種別の候補に存在しない場合は、
              // 最初の候補に変更する
              if (!opts.includes(String(blk.targetName ?? ''))) {
                blk.targetName = opts.length > 0 ? opts[0] : '';
              }
            }

            const next = snapshotState();

            if (prev !== next) {
              recordUndo(prev);
            }

            editStartSnapshot = null;

            if (
              k === 'eventType' ||
              k === 'targetName' ||
              k === 'eventNameVar' ||
              k === 'colorMode' ||
              k === 'placement' ||
              k === 'row' ||
              k === 'align' ||
              k === 'width'
            ) {
              syncStripRowHeights();
              renderAll();
            }
          });
        });

        // PRINT / 描画 / UI の複数項目編集
        nodeEl.querySelectorAll('[data-item-id][data-item-key]').forEach(ctrl => {
          if (ctrl.closest('.block-node') !== nodeEl) return;
          const itemId = Number(ctrl.dataset.itemId), key = ctrl.dataset.itemKey;
          const item = itemId === 0 ? blk : (blk.items || []).find(r => Number(r.id) === itemId);
          if (!item) return;
          const apply = () => { item[key] = key === 'defaultChecked' ? ctrl.value === 'true' : ctrl.value; };
          ctrl.addEventListener('focus', () => { if (editStartSnapshot === null) editStartSnapshot = snapshotState(); });
          ctrl.addEventListener('input', apply);
          ctrl.addEventListener('change', () => {
            const prev = editStartSnapshot || snapshotState(); apply();
            const next = snapshotState(); if (prev !== next) recordUndo(prev);
            editStartSnapshot = null;
            if (['colorMode','placement','row','align'].includes(key)) renderAll();
          });
        });
        nodeEl.querySelectorAll('[data-act="toggle-if-mode"]').forEach(btn => {
          if (btn.closest('.block-node') !== nodeEl) return;
          btn.addEventListener('click', e => {
            e.stopPropagation();
            mutateWithUndo(() => {
              if (blk.condMode === 'expr') {
                blk.condMode = 'parts';
              } else {
                blk.condMode = 'expr';
                if (!blk.condExpr) {
                  blk.condExpr = `${blk.leftExpr || ''} ${blk.op || '='} ${blk.rightExpr || ''}`.trim();
                }
              }
            });
            renderAll();
          });
        });

        nodeEl.querySelectorAll('[data-act="add-multi-item"],[data-act="del-multi-item"]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            mutateWithUndo(() => {
              if (!Array.isArray(blk.items) || !blk.items.length) {
                const first = multiRowsForBlock(blk)[0];
                blk.items = [{ ...first, id: idCounter++ }];
              }
              if (btn.dataset.act === 'add-multi-item') {
                const defaults = makeBlock(blk.type);
                const fresh = { ...defaults, id: idCounter++ };
                delete fresh.type; delete fresh.collapsed; delete fresh.body; delete fresh.elseBody; delete fresh.cases; delete fresh.items;
                // ＋追加で作成した項目は、数値入力欄を空白にする。
                // select系の設定（配置・行・整列・色指定など）はDEFAULTSの値を維持する。
                const numericFieldsByType = {
                  print: ['x', 'y', 'size', 'r', 'g', 'b', 'paletteIndex'],
                  point: ['x', 'y', 'size', 'r', 'g', 'b', 'paletteIndex'],
                  point_get: ['x', 'y'],
                  rect: ['x', 'y', 'w', 'h', 'cx', 'cy', 'deg', 'fill', 'r', 'g', 'b', 'paletteIndex'],
                  circle: ['x', 'y', 'r', 'ex', 'ey', 'deg', 'startAngle', 'endAngle', 'fill', 'cr', 'cg', 'cb', 'paletteIndex'],
                  line: ['x1', 'y1', 'x2', 'y2', 'width', 'r', 'g', 'b', 'paletteIndex'],
                  button: ['x', 'width', 'canvasY'],
                  textbox: ['x', 'width', 'canvasY'],
                  number_input: ['min', 'max', 'step', 'initialVal', 'x', 'width', 'canvasY'],
                  radio: ['x', 'width', 'canvasY'],
                  checkbox: ['checkedVal', 'uncheckedVal', 'x', 'width', 'canvasY'],
                  slider: ['min', 'max', 'step', 'initialVal', 'x', 'width', 'canvasY']
                };
                for (const key of (numericFieldsByType[blk.type] || [])) {
                  if (Object.prototype.hasOwnProperty.call(fresh, key)) fresh[key] = '';
                }
                const suffix = String(blk.items.length + 1);
                if (MULTI_BLOCK_TYPES.has(blk.type) && ['button','textbox','number_input','radio','checkbox','slider'].includes(blk.type)) {
                  if (fresh.eventName) fresh.eventName = nextGlobalEventName(fresh.eventName);
                  if (fresh.variable) fresh.variable = `${fresh.variable}${suffix}`;
                  if (fresh.groupName) fresh.groupName = `${fresh.groupName}_${suffix}`;
                }
                blk.items.push(fresh);
              } else if (blk.items.length > 1) {
                blk.items = blk.items.filter(r => Number(r.id) !== Number(btn.dataset.itemId));
              }
            });
            renderAll();
          });
        });

        // LET / 配列の複数行編集
        nodeEl.querySelectorAll('[data-assignment-id][data-assignment-key]').forEach(ctrl => {
          if (ctrl.closest('.block-node') !== nodeEl) return;
          const rowId = Number(ctrl.dataset.assignmentId);
          const key = ctrl.dataset.assignmentKey;

          // BASIC読込由来の旧形式LET（variable/value）を、
          // 入力欄のイベントを結び付ける前に複数行形式へ正規化する。
          if (blk.type === 'let' && (!Array.isArray(blk.assignments) || blk.assignments.length === 0)) {
            blk.assignments = [{
              id: rowId || 1,
              variable: blk.variable ?? '',
              value: blk.value ?? '0'
            }];
          }
          const rows = Array.isArray(blk.assignments) ? blk.assignments : [];
          const row = rows.find(r => Number(r.id) === rowId);
          if (!row) return;
          const apply = () => {
            row[key] = ctrl.value;
            if (blk.type === 'array_set') blk.mapData = null;
            if (blk.type === 'array_set' && key === 'dimensions') {
              const rowEl = ctrl.closest('.array-edit-row');
              const idx2 = rowEl && rowEl.querySelector('[data-assignment-key="index2"]');
              if (idx2) idx2.disabled = ctrl.value !== '2';
            }
            const sumEl = nodeEl.querySelector(':scope > .block-main > .block-title-bar .block-summary-text');
            if (sumEl) sumEl.textContent = blockSummary(blk);
          };
          ctrl.addEventListener('focus', () => {
            if (ctrl.tagName === 'INPUT') focusedTextInput = ctrl;
            if (editStartSnapshot === null) editStartSnapshot = snapshotState();
          });
          ctrl.addEventListener('input', apply);
          ctrl.addEventListener('change', () => {
            apply();
            const prev = editStartSnapshot || snapshotState();
            const next = snapshotState();
            if (prev !== next) recordUndo(prev);
            editStartSnapshot = null;
          });
        });

        nodeEl.querySelectorAll('[data-array-config]').forEach(ctrl => {
          const key = ctrl.dataset.arrayConfig;
          const applyConfig = () => {
            blk[key] = ctrl.value;
            if (key === 'dimensions') {
              blk.mapData = null;
              nodeEl.querySelectorAll('.array-index2,.array-edit-row [data-assignment-key="index2"]').forEach(el => {
                el.hidden = ctrl.value !== '2';
              });
            }
            const sumEl = nodeEl.querySelector(':scope > .block-main > .block-title-bar .block-summary-text');
            if (sumEl) sumEl.textContent = blockSummary(blk);
          };
          ctrl.addEventListener('focus', () => { if (editStartSnapshot === null) editStartSnapshot = snapshotState(); });
          ctrl.addEventListener('input', applyConfig);
          ctrl.addEventListener('change', () => {
            applyConfig();
            const prev = editStartSnapshot || snapshotState(), next = snapshotState();
            if (prev !== next) recordUndo(prev);
            editStartSnapshot = null;
          });
        });

        const bindMultiRowAction = (selector, action) => {
          nodeEl.querySelectorAll(selector).forEach(btn => {
            if (btn.closest('.block-node') !== nodeEl) return;
            btn.addEventListener('click', e => {
              e.stopPropagation();
              const rid = Number(btn.dataset.assignmentId);
              mutateWithUndo(() => {
                if (!Array.isArray(blk.assignments) || !blk.assignments.length) {
                  if (blk.type === 'let') {
                    blk.assignments = [{ id: idCounter++, variable: blk.variable || 'n', value: blk.value ?? '0' }];
                  } else {
                    blk.assignments = [{ id: idCounter++, index1: '0', index2: '0', value: '0' }];
                  }
                }
                if (action === 'add-let-row') {
                  blk.assignments.push({ id: idCounter++, variable: '', value: '' });
                } else if (action === 'del-let-row' || action === 'del-array-row') {
                  if (blk.assignments.length > 1) blk.assignments = blk.assignments.filter(r => Number(r.id) !== rid);
                } else if (action === 'add-array-row') {
                  blk.assignments.push({ id: idCounter++, index1: '0', index2: '0', value: '0' });
                }
              });
              renderAll();
            });
          });
        };
        bindMultiRowAction('[data-act="add-let-row"]', 'add-let-row');
        bindMultiRowAction('[data-act="del-let-row"]', 'del-let-row');
        bindMultiRowAction('[data-act="add-array-row"]', 'add-array-row');
        bindMultiRowAction('[data-act="del-array-row"]', 'del-array-row');
        nodeEl.querySelectorAll('[data-act="toggle-array-input"]').forEach(btn => {
          if (btn.closest('.block-node') !== nodeEl) return;
          btn.addEventListener('click', e => { e.stopPropagation(); mutateWithUndo(() => { blk.inputMode = blk.inputMode === 'literal' ? 'rows' : 'literal'; blk.mapData = null; }); renderAll(); });
        });
        nodeEl.querySelectorAll('[data-act="open-array-map"]').forEach(btn => {
          if (btn.closest('.block-node') !== nodeEl) return;
          btn.addEventListener('click', e => { e.stopPropagation(); openArrayMapEditor(blk.id); });
        });
        const arrayLiteralArea = nodeEl.querySelector('[data-array-literal]');
        if (arrayLiteralArea) {
          const adjustHeight = () => {
            arrayLiteralArea.style.height = 'auto';
            arrayLiteralArea.style.height = Math.max(38, arrayLiteralArea.scrollHeight + 2) + 'px';
          };
          adjustHeight(); // 初期表示時の高さ調整

          const saveArrayLiteral = () => { blk.literal = arrayLiteralArea.value; };
          arrayLiteralArea.addEventListener('focus', () => { if (editStartSnapshot === null) editStartSnapshot = snapshotState(); });
          arrayLiteralArea.addEventListener('input', () => {
            adjustHeight(); // 改行や文字増加に合わせて自動伸張
            saveArrayLiteral();
          });
          arrayLiteralArea.addEventListener('change', () => { saveArrayLiteral(); const prev = editStartSnapshot || snapshotState(), next = snapshotState(); if (prev !== next) recordUndo(prev); editStartSnapshot = null; });
        }

        nodeEl.querySelectorAll('[data-act="add-sprite-slot"]').forEach(addBtn => {
          if (addBtn.closest('.block-node') !== nodeEl) return;
          addBtn.addEventListener('click', e => { e.stopPropagation(); mutateWithUndo(() => { if (!Array.isArray(blk.body)) blk.body = []; const slot = makeBlock('sprite_slot'); slot.slot = String(blk.body.length); blk.body.push(slot); }); renderAll(); });
        });
        nodeEl.querySelectorAll('[data-act="add-bg-slot"]').forEach(addBtn => {
          if (addBtn.closest('.block-node') !== nodeEl) return;
          addBtn.addEventListener('click', e => { e.stopPropagation(); mutateWithUndo(() => { if (!Array.isArray(blk.body)) blk.body = []; const slot = makeBlock('bg_slot'); slot.slot = String(blk.body.length); blk.body.push(slot); }); renderAll(); });
        });
        nodeEl.querySelectorAll('[data-act="add-case"]').forEach(addBtn => {
          if (addBtn.closest('.block-node') !== nodeEl) return;
          addBtn.addEventListener('click', e => {
            e.stopPropagation();
            mutateWithUndo(() => {
              if (!Array.isArray(blk.cases)) blk.cases = [];
              blk.cases.push({ id: idCounter++, value: String(blk.cases.length + 1), body: [] });
            });
            renderAll();
          });
        });

        nodeEl.querySelectorAll('[data-act="del-case"]').forEach(delBtn => {
          if (delBtn.closest('.block-node') !== nodeEl) return;
          delBtn.addEventListener('click', e => {
            e.stopPropagation();
            const cid = Number(delBtn.dataset.caseId);
            mutateWithUndo(() => {
              if (Array.isArray(blk.cases)) {
                blk.cases = blk.cases.filter(c => c.id !== cid);
              }
            });
            renderAll();
          });
        });

        nodeEl.querySelectorAll('[data-case-key]').forEach(cInp => {
          if (cInp.closest('.block-node') !== nodeEl) return;
          const cid = Number(cInp.dataset.caseId);
          const cKey = cInp.dataset.caseKey;
          const cObj = (blk.cases || []).find(c => c.id === cid);
          if (!cObj) return;

          cInp.addEventListener('focus', () => {
            focusedTextInput = cInp;
            if (editStartSnapshot === null) editStartSnapshot = snapshotState();
          });
          cInp.addEventListener('input', () => {
            cObj[cKey] = cInp.value;
          });
          cInp.addEventListener('change', () => {
            const prev = editStartSnapshot || snapshotState();
            cObj[cKey] = cInp.value;
            const next = snapshotState();
            if (prev !== next) recordUndo(prev);
            editStartSnapshot = null;
          });
        });
      });
    }
// =========================================================
// BASICコード入力アシスタント（統合完成・重複排除版）
// =========================================================
(function initBasicCodeEditorAssistant() {
  const textarea = document.getElementById('basicCodeText');
  const container = document.getElementById('basicCodeView');
  if (!textarea || !container) return;

  // 1. スタイルの注入
  if (!document.getElementById('basic-editor-assistant-style')) {
    const style = document.createElement('style');
    style.id = 'basic-editor-assistant-style';
    style.textContent = `
      #basicCodeView { position: relative !important; display: flex !important; flex-direction: column !important; }
      
      /* タイピング補完ポップアップ */
      .bea-typing-pop {
        position: absolute; z-index: 10000; background: #0f172a; border: 1.5px solid #38bdf8;
        border-radius: 8px; box-shadow: 0 12px 36px rgba(0,0,0,0.85); max-height: 220px;
        width: 440px; max-width: 90%; overflow-y: auto; display: none; padding: 4px 0; user-select: none;
      }
      .bea-item {
        padding: 7px 11px; cursor: pointer; display: flex; flex-direction: column; gap: 2px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }
      .bea-item:hover, .bea-item.selected { background: #1e3a5f; }
      .bea-cmd { font-family: monospace; font-size: 14px; font-weight: 800; color: #38bdf8; pointer-events: none; }
      .bea-syntax { font-family: monospace; font-size: 11px; color: #cbd5e1; pointer-events: none; }
      .bea-desc { font-size: 11px; color: #94a3b8; pointer-events: none; }

      /* 右クリック全コマンドメニュー */
      .bea-context-pop {
        position: fixed; z-index: 100005; background: #0f172a; border: 1.5px solid #38bdf8;
        border-radius: 8px; box-shadow: 0 16px 40px rgba(0,0,0,0.85); width: 450px; max-width: 92vw;
        max-height: 380px; display: none; flex-direction: column; overflow: hidden; user-select: none;
      }
      .bea-search-wrap {
        padding: 8px; background: #1e293b; border-bottom: 1px solid #334760; flex: 0 0 auto;
      }
      .bea-search-input {
        width: 100%; box-sizing: border-box; background: #0b111a; border: 1px solid #475569;
        border-radius: 6px; color: #f8fafc; padding: 6px 10px; font-size: 13px; outline: none;
      }
      .bea-search-input:focus { border-color: #38bdf8; }
      .bea-context-list {
        flex: 1 1 auto; overflow-y: auto; padding: 4px 0;
      }

      /* パラメータ案内バー */
      .bea-guide-bar {
        flex: 0 0 auto; background: #111c2b; border-top: 1px solid #334760; padding: 6px 12px;
        font-family: monospace; font-size: 12px; color: #7dd3fc; display: none; align-items: center;
        gap: 8px; overflow-x: auto; white-space: nowrap; z-index: 10;
      }
      .bea-guide-bar strong { color: #facc15; }
    `;
    document.head.appendChild(style);
  }

  // 2. UI要素の生成
  let guideBar = document.getElementById('basicParamGuideBar');
  if (!guideBar) {
    guideBar = document.createElement('div');
    guideBar.id = 'basicParamGuideBar';
    guideBar.className = 'bea-guide-bar';
    container.appendChild(guideBar);
  }

  let typingPop = document.getElementById('basicTypingPop');
  if (!typingPop) {
    typingPop = document.createElement('div');
    typingPop.id = 'basicTypingPop';
    typingPop.className = 'bea-typing-pop';
    container.appendChild(typingPop);
  }

  let contextPop = document.getElementById('basicContextPop');
  if (!contextPop) {
    contextPop = document.createElement('div');
    contextPop.id = 'basicContextPop';
    contextPop.className = 'bea-context-pop';
    contextPop.innerHTML = `
      <div class="bea-search-wrap">
        <input type="text" class="bea-search-input" placeholder="🔍 コマンドを絞り込み（スクロール選択もOK）...">
      </div>
      <div class="bea-context-list"></div>
    `;
    document.body.appendChild(contextPop);
  }

  const searchInput = contextPop.querySelector('.bea-search-input');
  const contextListWrap = contextPop.querySelector('.bea-context-list');

  // 3. 全コマンド辞書（A-Z順、重複なし）
  const COMMANDS = [
    { cmd: 'ARRAYDATA', syntax: 'ARRAYDATA <配列名> = {値1, 値2...}', desc: '配列にテキスト・マップデータを一括代入' },
    { cmd: 'BEEP', syntax: 'BEEP <周波数(Hz)>, <音長(ms)>, <余音(ms)>, <音色(0〜20)>', desc: '単音・効果音を再生' },
    { cmd: 'BGREG', syntax: 'BGREG <開始BG番号>', desc: 'BGタイル登録ブロックの開始' },
    { cmd: 'BGSHOW', syntax: 'BGSHOW <番号>, <マスX>, <マスY>, <画像元(bg/sprite)>', desc: 'BGタイルをマス座標に表示' },
    { cmd: 'CASE', syntax: 'CASE <値>', desc: 'SELECT内の値一致分岐' },
    { cmd: 'CASE ELSE', syntax: 'CASE ELSE', desc: 'SELECT内のどれにも一致しない場合' },
    { cmd: 'CIRCLE', syntax: 'CIRCLE (<X>, <Y>), <半径>, <色>, <塗り(0/1)>, <比率X>, <比率Y>, <回転θ>, <開始角>, <終了角>, <形状(pie/arc)>', desc: '円・楕円・扇形・円弧を描画' },
    { cmd: 'CLS', syntax: 'CLS', desc: '画面全体を背景色でクリア' },
    { cmd: 'COLOR', syntax: 'COLOR TEXT=<文字色>, BG=<背景色>', desc: 'SCREEN標準文字色と背景色を設定' },
    { cmd: 'DRAWLINE', syntax: 'DRAWLINE (<X1>, <Y1>)-(<X2>, <Y2>), <色>, <太さ>', desc: '2点間に直線を描画' },
    { cmd: 'ELSE', syntax: 'ELSE', desc: '条件不一致時の分岐' },
    { cmd: 'END IF', syntax: 'END IF', desc: 'IFブロックを終了' },
    { cmd: 'END LOOP', syntax: 'END LOOP', desc: 'LOOPブロックの終端' },
    { cmd: 'END SELECT', syntax: 'END SELECT', desc: 'SELECTブロックを終了' },
    { cmd: 'END SUB', syntax: 'END SUB', desc: 'サブルーチン定義を終了' },
    { cmd: 'ENDONSTART', syntax: 'ENDONSTART', desc: 'ONSTARTブロックの終了' },
    { cmd: 'ENDRULE', syntax: 'ENDRULE', desc: 'RULEブロックの終了' },
    { cmd: 'FOR', syntax: 'FOR <変数> = <開始> TO <終了> STEP <増分>', desc: 'カウンタ繰り返しを開始' },
    { cmd: 'GOSUB', syntax: 'GOSUB <サブルーチン名>', desc: '指定サブルーチンを呼出' },
    { cmd: 'GOTO', syntax: 'GOTO <ラベル名>', desc: '指定*ラベルへジャンプ' },
    { cmd: 'IF', syntax: 'IF <条件式> THEN', desc: '条件分岐を開始' },
    { cmd: 'INPUT', syntax: 'INPUT "<案内文>", <変数名>', desc: 'ダイアログでユーザー入力を取得' },
    { cmd: 'LET', syntax: 'LET <変数名> = <値または式>', desc: '変数へ計算結果や値を代入' },
    { cmd: 'LOOP', syntax: 'LOOP (<回数>)', desc: '指定回数繰り返し' },
    { cmd: 'NEXT', syntax: 'NEXT <変数>', desc: 'FORループの終端' },
    { cmd: 'ONSTART', syntax: 'ONSTART <ルール名>', desc: '起動時実行ルールの開始' },
    { cmd: 'PLAY', syntax: 'PLAY <マスター音量(0-10)>, <LOOP(0/1)>, "<MML楽譜>"', desc: 'MML形式で音楽を再生' },
    { cmd: 'POINT', syntax: 'POINT (<X>, <Y>) -> <R変数>, <G変数>, <B変数>', desc: '指定座標のピクセル色成分を取得' },
    { cmd: 'PRINT', syntax: 'PRINT <式/文字>, <X>, <Y>, <サイズ>, <色>', desc: '画面に文字を描画。文字列は "文字"、変数はそのまま記述' },
    { cmd: 'PSET', syntax: 'PSET (<X>, <Y>), <半径>, <色>', desc: '指定座標に点を描画' },
    { cmd: 'RECT', syntax: 'RECT (<X>, <Y>), <幅W>, <高H>, <色>, <塗り(0/1)>, <中心X>, <中心Y>, <回転θ>', desc: '四角形を描画' },
    { cmd: 'RETURN', syntax: 'RETURN', desc: 'GOSUB呼出元へ戻る' },
    { cmd: 'RULE', syntax: 'RULE <イベント種別> <対象名> [EVENTVAR <変数>] [PHASE <DOWN/UP/HOLD>]', desc: 'イベント駆動ルールブロックの開始' },
    { cmd: 'SCREEN MODE', syntax: 'SCREEN MODE, <解像度(0:320/1:640)>, <表示(0/1/3)>, <スプライトサイズ(0:8/1:16)>', desc: '画面モード・解像度を設定' },
    { cmd: 'SELECT CASE', syntax: 'SELECT CASE <判定対象の式/変数>', desc: '多岐分岐を開始' },
    { cmd: 'SPRITEREG', syntax: 'SPRITEREG <開始スプライト番号>', desc: 'スプライト登録ブロックの開始' },
    { cmd: 'SPRITESHOW', syntax: 'SPRITESHOW <番号>, <X>, <Y>, <倍率>, <回転θ>, <画像元(sprite/bg)>', desc: 'スプライトを画面に表示' },
    { cmd: 'SUB', syntax: 'SUB <サブルーチン名>', desc: 'サブルーチン定義を開始' },
    { cmd: 'UI BUTTON', syntax: 'UI BUTTON "<イベント名>", "<表示文字>", <配置(top/bottom/canvas)>, <行(1/2)>, <X>, <幅>', desc: 'ボタン部品を配置' },
    { cmd: 'UI CHECKBOX', syntax: 'UI CHECKBOX "<イベント名>", "<表示文字>", <変数名>, <配置>, <行>, <X>, <幅>', desc: 'チェックボックスを配置' },
    { cmd: 'UI NUMINPUT', syntax: 'UI NUMINPUT "<イベント名>", <変数名>, <最小>, <最大>, <刻み>, <初期値>, "<案内>", <配置>, <行>, <X>, <幅>', desc: '数値スピン入力欄を配置' },
    { cmd: 'UI RADIO', syntax: 'UI RADIO "<イベント名>", "<グループ名>", "<選択肢1,2...>", "<値1,2...>", <変数名>, <配置>, <行>, <X>, <幅>', desc: 'ラジオボタンを配置' },
    { cmd: 'UI SLIDER', syntax: 'UI SLIDER "<イベント名>", <最小>, <最大>, <刻み>, <変数名>, <配置>, <行>, <X>, <幅>', desc: 'スライダー部品を配置' },
    { cmd: 'UI TEXTBOX', syntax: 'UI TEXTBOX "<イベント名>", <変数名>, <配置>, <行>, <X>, <幅>', desc: '1行入力欄を配置' },
    { cmd: 'WAIT', syntax: 'WAIT <ミリ秒>', desc: '指定ミリ秒処理を待機' },
    { cmd: 'WEND', syntax: 'WEND', desc: 'WHILEループの終端' },
    { cmd: 'WHILE', syntax: 'WHILE <条件式(1で継続)>', desc: '条件が真の間ループ' }
  ];

  COMMANDS.sort((a, b) => a.cmd.localeCompare(b.cmd));

  let typingMatches = [];
  let typingActiveIdx = 0;
  let typingDebounceTimer = null;
  let contextInsertPos = 0;

  // 4. カーソル位置計算
  let mirrorEl = null;
  function getCaretXY() {
    if (!mirrorEl) {
      mirrorEl = document.createElement('div');
      mirrorEl.style.position = 'fixed';
      mirrorEl.style.visibility = 'hidden';
      mirrorEl.style.pointerEvents = 'none';
      mirrorEl.style.whiteSpace = 'pre-wrap';
      mirrorEl.style.wordWrap = 'break-word';
      document.body.appendChild(mirrorEl);
    }
    const s = window.getComputedStyle(textarea);
    const props = ['boxSizing', 'width', 'fontStyle', 'fontWeight', 'fontSize', 'lineHeight', 'fontFamily', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'letterSpacing', 'tabSize'];
    props.forEach(p => { mirrorEl.style[p] = s[p]; });
    const pos = textarea.selectionStart;
    mirrorEl.textContent = textarea.value.slice(0, pos);
    const span = document.createElement('span');
    span.textContent = textarea.value.slice(pos) || '.';
    mirrorEl.appendChild(span);
    return {
      x: span.offsetLeft - textarea.scrollLeft,
      y: span.offsetTop - textarea.scrollTop
    };
  }

  // 5. コマンド挿入の共通実行処理（上書き対応）
  function insertCommand(cmdName, isFromContextMenu = false) {
    if (!cmdName) return;
    const doc = COMMANDS.find(d => d.cmd === cmdName);
    recordUndo();

    const text = textarea.value;
    const pos = isFromContextMenu ? contextInsertPos : textarea.selectionStart;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    const before = text.slice(lineStart, pos);

    // タイピング補完の場合は直前の入力途中英字を置換対象にする
    const m = before.match(/([A-Za-z0-9_]+)$/);
    const replaceLen = (!isFromContextMenu && m) ? m[0].length : 0;
    const replaceStart = pos - replaceLen;

    const hasParam = doc && (doc.syntax.includes(' ') || doc.syntax.includes(','));
    const insertCode = cmdName + (hasParam ? ' ' : '');

    textarea.value = text.slice(0, replaceStart) + insertCode + text.slice(pos);
    const nextPos = replaceStart + insertCode.length;
    textarea.setSelectionRange(nextPos, nextPos);
    textarea.focus();

    hideTypingPop();
    hideContextPop();
    updateGuide();
    recordUndo();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // --- タイピング補完ポップアップ ---
  function hideTypingPop() {
    typingPop.style.display = 'none';
    typingMatches = [];
  }

  function showTypingPop(list) {
    typingMatches = list;
    typingActiveIdx = 0;
    typingPop.innerHTML = list.map((m, i) => `
      <div class="bea-item ${i === 0 ? 'selected' : ''}" data-idx="${i}" data-cmd="${esc(m.cmd)}">
        <span class="bea-cmd">${esc(m.cmd)}</span>
        <span class="bea-syntax">${esc(m.syntax)}</span>
        <span class="bea-desc">${esc(m.desc)}</span>
      </div>
    `).join('');

    typingPop.style.display = 'block';
    typingPop.style.visibility = 'hidden';

    const caret = getCaretXY();
    const viewRect = container.getBoundingClientRect();
    const popW = typingPop.offsetWidth || 420;
    const popH = typingPop.offsetHeight || 200;
    const guideH = guideBar.offsetHeight || 0;
    const availW = viewRect.width;
    const availH = viewRect.height - guideH;

    let tx = caret.x + 20;
    let ty = caret.y;

    if (tx + popW > availW - 12) tx = Math.max(10, availW - popW - 16);
    if (ty + popH > availH - 8) ty = Math.max(8, availH - popH - 8);
    if (ty < 8) ty = 8;

    typingPop.style.left = `${Math.round(tx)}px`;
    typingPop.style.top = `${Math.round(ty)}px`;
    typingPop.style.visibility = 'visible';
  }

  // タイピング補完の1クリック確定
  typingPop.addEventListener('pointerdown', e => {
    const item = e.target.closest('.bea-item');
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    insertCommand(item.getAttribute('data-cmd'), false);
  });

  // --- 右クリック全メニュー ---
  function hideContextPop() {
    contextPop.style.display = 'none';
  }

  function renderContextList(filterText = '') {
    const q = filterText.trim().toUpperCase();
    const filtered = COMMANDS.filter(d => !q || d.cmd.toUpperCase().includes(q) || d.desc.includes(q));
    contextListWrap.innerHTML = filtered.map(m => `
      <div class="bea-item" data-cmd="${esc(m.cmd)}">
        <span class="bea-cmd">${esc(m.cmd)}</span>
        <span class="bea-syntax">${esc(m.syntax)}</span>
        <span class="bea-desc">${esc(m.desc)}</span>
      </div>
    `).join('');
  }

  function showContextMenu(x, y) {
    hideTypingPop();
    contextInsertPos = textarea.selectionStart;
    searchInput.value = '';
    renderContextList('');

    contextPop.style.display = 'flex';
    contextPop.style.visibility = 'hidden';

    const menuW = contextPop.offsetWidth || 450;
    const menuH = contextPop.offsetHeight || 380;
    let left = x + 4;
    let top = y + 4;

    if (left + menuW > window.innerWidth - 12) left = Math.max(10, window.innerWidth - menuW - 12);
    if (top + menuH > window.innerHeight - 12) top = Math.max(10, window.innerHeight - menuH - 12);

    contextPop.style.left = `${Math.round(left)}px`;
    contextPop.style.top = `${Math.round(top)}px`;
    contextPop.style.visibility = 'visible';
    searchInput.focus();
  }

  // 右クリックメニューの1クリック確定
  contextListWrap.addEventListener('pointerdown', e => {
    const item = e.target.closest('.bea-item');
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    insertCommand(item.getAttribute('data-cmd'), true);
  });

  searchInput.addEventListener('input', () => renderContextList(searchInput.value));
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const first = contextListWrap.querySelector('.bea-item');
      if (first) insertCommand(first.getAttribute('data-cmd'), true);
    }
    if (e.key === 'Escape') {
      hideContextPop();
      textarea.focus();
    }
  });

  // 右クリックイベント
  textarea.addEventListener('contextmenu', e => {
    e.preventDefault();
    e.stopPropagation();
    showContextMenu(e.clientX, e.clientY);
  });

  // 外側クリックで閉じる
  document.addEventListener('pointerdown', e => {
    if (typingPop.style.display === 'block' && !typingPop.contains(e.target) && e.target !== textarea) {
      hideTypingPop();
    }
    if (contextPop.style.display === 'flex' && !contextPop.contains(e.target)) {
      hideContextPop();
    }
  });

  // 6. 下部パラメータガイドバー
  function updateGuide() {
    const text = textarea.value;
    const pos = textarea.selectionStart;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    let lineEnd = text.indexOf('\n', pos);
    if (lineEnd === -1) lineEnd = text.length;
    const curLine = text.slice(lineStart, lineEnd).trim().toUpperCase();

    const matched = COMMANDS.find(d => {
      const c = d.cmd.toUpperCase();
      return curLine === c || curLine.startsWith(c + ' ') || curLine.startsWith(c + '(') || curLine.startsWith(c + ',');
    });

    if (matched) {
      guideBar.innerHTML = `<strong>💡 [${esc(matched.cmd)}]</strong> 構文: <span>${esc(matched.syntax)}</span> <span style="color:#94a3b8;margin-left:8px;">(${esc(matched.desc)})</span>`;
      guideBar.style.display = 'flex';
    } else {
      guideBar.style.display = 'none';
    }
  }

  // 7. UNDO / REDO (Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y)
  const undoStack = [];
  const redoStack = [];
  let undoTimer = null;

  function recordUndo() {
    const snap = { text: textarea.value, pos: textarea.selectionStart };
    const last = undoStack[undoStack.length - 1];
    if (!last || last.text !== snap.text) {
      undoStack.push(snap);
      if (undoStack.length > 100) undoStack.shift();
      redoStack.length = 0;
    }
  }

  function triggerUndo() {
    if (undoStack.length === 0) return;
    redoStack.push({ text: textarea.value, pos: textarea.selectionStart });
    let snap = undoStack.pop();
    if (snap.text === textarea.value && undoStack.length > 0) snap = undoStack.pop();
    textarea.value = snap.text;
    textarea.setSelectionRange(snap.pos, snap.pos);
    hideTypingPop();
    hideContextPop();
    updateGuide();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function triggerRedo() {
    if (redoStack.length === 0) return;
    undoStack.push({ text: textarea.value, pos: textarea.selectionStart });
    const snap = redoStack.pop();
    textarea.value = snap.text;
    textarea.setSelectionRange(snap.pos, snap.pos);
    hideTypingPop();
    hideContextPop();
    updateGuide();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // 8. 入力イベント（タイピング補完の制御）
  textarea.addEventListener('input', () => {
    clearTimeout(typingDebounceTimer);
    clearTimeout(undoTimer);
    undoTimer = setTimeout(recordUndo, 400);
    updateGuide();

    const text = textarea.value;
    const pos = textarea.selectionStart;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    const before = text.slice(lineStart, pos);

    // ★重要：「?」や「？」のときは絶対に補完リストを出さない！
    if (/[?？]$/.test(before)) {
      hideTypingPop();
      return;
    }

    // 英字入力（SやPなど）の場合のみ絞り込みサジェストを表示
    typingDebounceTimer = setTimeout(() => {
      const curText = textarea.value;
      const curPos = textarea.selectionStart;
      const curLineStart = curText.lastIndexOf('\n', curPos - 1) + 1;
      const curBefore = curText.slice(curLineStart, curPos);

      // 行頭（またはインデント後）の英字のみマッチ
      const m = curBefore.match(/^(\s*)([A-Za-z][A-Za-z0-9_]*)$/);
      if (!m) {
        hideTypingPop();
        return;
      }

      const prefix = m[2].toUpperCase();
      const list = COMMANDS.filter(d => d.cmd.toUpperCase().startsWith(prefix));
      if (list.length > 0) {
        showTypingPop(list);
      } else {
        hideTypingPop();
      }
    }, 180);
  });

  // 9. キーボード操作
  textarea.addEventListener('keydown', e => {
    const isCtrl = e.ctrlKey || e.metaKey;

    if (isCtrl && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (e.shiftKey) triggerRedo();
      else triggerUndo();
      return;
    }
    if (isCtrl && (e.key === 'y' || e.key === 'Y')) {
      e.preventDefault();
      triggerRedo();
      return;
    }

    // タイピング補完表示中のキーボード操作
    if (typingPop.style.display === 'block') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        typingActiveIdx = (typingActiveIdx + 1) % typingMatches.length;
        refreshTypingHighlight();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        typingActiveIdx = (typingActiveIdx - 1 + typingMatches.length) % typingMatches.length;
        refreshTypingHighlight();
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const activeEl = typingPop.querySelector(`.bea-item[data-idx="${typingActiveIdx}"]`);
        if (activeEl) {
          insertCommand(activeEl.getAttribute('data-cmd'), false);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        hideTypingPop();
        return;
      }
    }

    setTimeout(updateGuide, 10);
  });

  function refreshTypingHighlight() {
    const items = typingPop.querySelectorAll('.bea-item');
    items.forEach((it, i) => {
      it.classList.toggle('selected', i === typingActiveIdx);
      if (i === typingActiveIdx) it.scrollIntoView({ block: 'nearest' });
    });
  }

  textarea.addEventListener('click', () => { hideTypingPop(); updateGuide(); });
})();