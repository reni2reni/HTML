// MMLシーケンサー
// Visual MML Sequencer Editor (Multilingual: 日本語 / English 対応版)
// =========================================================
(function initVisualMmlEditor() {
  const modalEl = document.getElementById('mmlSequencerModal');
  if (!modalEl) return;

  const isEn = () => (typeof currentLang !== 'undefined' ? currentLang === 'en' : false);

  const PART_DEFS = {
    melody: { id: 'melody', labelJa: '🎵 メロディ', labelEn: '🎵 Melody', isDrum: false, defaultWave: '0', defaultVol: '12' },
    chord: { id: 'chord', labelJa: '🎹 コード', labelEn: '🎹 Chord', isDrum: false, defaultWave: '2', defaultVol: '9' },
    bass: { id: 'bass', labelJa: '🎸 ベース', labelEn: '🎸 Bass', isDrum: false, defaultWave: '13', defaultVol: '11' },
    drum1: { id: 'drum1', labelJa: '🥁 ドラム1 (BD/SD)', labelEn: '🥁 Drum 1 (BD/SD)', isDrum: true, drumBank: 1, defaultVol: '13' },
    drum2: { id: 'drum2', labelJa: '🥂 ドラム2 (HH/CYM)', labelEn: '🥂 Drum 2 (HH/CYM)', isDrum: true, drumBank: 2, defaultVol: '11' },
    drum3: { id: 'drum3', labelJa: '🪘 ドラム3 (太鼓/タム)', labelEn: '🪘 Drum 3 (Toms)', isDrum: true, drumBank: 3, defaultVol: '13' }
  };

  const DRUM_ROWS = {
    drum1: [
      { row: 11, pitchIdx: 11, ja: 'B: クラップ残響', en: 'B: Clap Reverb', note: 'b' },
      { row: 10, pitchIdx: 10, ja: 'A#: ハイスネア', en: 'A#: High Snare', note: 'a+' },
      { row: 9, pitchIdx: 9, ja: 'A: ハンドクラップ', en: 'A: Hand Clap', note: 'a' },
      { row: 8, pitchIdx: 8, ja: 'G#: リムショット', en: 'G#: Rimshot', note: 'g+' },
      { row: 7, pitchIdx: 7, ja: 'G: ロー・スネア', en: 'G: Low Snare', note: 'g' },
      { row: 6, pitchIdx: 6, ja: 'F#: タイトスネア', en: 'F#: Tight Snare', note: 'f+' },
      { row: 5, pitchIdx: 5, ja: 'F: 標準スネア', en: 'F: Standard Snare', note: 'f' },
      { row: 4, pitchIdx: 4, ja: 'E: ライトキック', en: 'E: Light Kick', note: 'e' },
      { row: 3, pitchIdx: 3, ja: 'D#: サブベースBD', en: 'D#: Sub Bass BD', note: 'd+' },
      { row: 2, pitchIdx: 2, ja: 'D: パンチBD', en: 'D: Punch BD', note: 'd' },
      { row: 1, pitchIdx: 1, ja: 'C#: 重厚バスドラ', en: 'C#: Heavy BD', note: 'c+' },
      { row: 0, pitchIdx: 0, ja: 'C: 標準バスドラ', en: 'C: Standard BD', note: 'c' }
    ],
    drum2: [
      { row: 11, pitchIdx: 11, ja: 'B: チャイナシンバル', en: 'B: China Cymbal', note: 'b' },
      { row: 10, pitchIdx: 10, ja: 'A#: クラッシュ2', en: 'A#: Crash 2', note: 'a+' },
      { row: 9, pitchIdx: 9, ja: 'A: ライドベル', en: 'A: Ride Bell', note: 'a' },
      { row: 8, pitchIdx: 8, ja: 'G#: ライドシンバル', en: 'G#: Ride Cymbal', note: 'g+' },
      { row: 7, pitchIdx: 7, ja: 'G: クラッシュ1', en: 'G: Crash 1', note: 'g' },
      { row: 6, pitchIdx: 6, ja: 'F#: オープンHH(長)', en: 'F#: Open HH (Long)', note: 'f+' },
      { row: 5, pitchIdx: 5, ja: 'F: オープンHH(中)', en: 'F#: Open HH (Mid)', note: 'f' },
      { row: 4, pitchIdx: 4, ja: 'E: オープンHH(短)', en: 'E: Open HH (Short)', note: 'e' },
      { row: 3, pitchIdx: 3, ja: 'D#: チキ音(鋭)', en: 'D#: Sharp Pedal', note: 'd+' },
      { row: 2, pitchIdx: 2, ja: 'D: ペダルHH', en: 'D: Pedal HH', note: 'd' },
      { row: 1, pitchIdx: 1, ja: 'C#: クローズHH(中)', en: 'C#: Closed HH (Mid)', note: 'c+' },
      { row: 0, pitchIdx: 0, ja: 'C: クローズHH(短)', en: 'C: Closed HH (Short)', note: 'c' }
    ],
    drum3: [
      { row: 11, pitchIdx: 11, ja: 'B: エレタム(ハイQ)', en: 'B: Ele-Tom (Hi-Q)', note: 'b' },
      { row: 10, pitchIdx: 10, ja: 'A#: エレタム(高)', en: 'A#: Ele-Tom (High)', note: 'a+' },
      { row: 9, pitchIdx: 9, ja: 'A: エレタム(中)', en: 'A: Ele-Tom (Mid)', note: 'a' },
      { row: 8, pitchIdx: 8, ja: 'G#: エレタム(低)', en: 'G#: Ele-Tom (Low)', note: 'g+' },
      { row: 7, pitchIdx: 7, ja: 'G: 小太鼓(高)', en: 'G: Small Taiko (Hi)', note: 'g' },
      { row: 6, pitchIdx: 6, ja: 'F#: 小太鼓(低)', en: 'F#: Small Taiko (Lo)', note: 'f+' },
      { row: 5, pitchIdx: 5, ja: 'F: 中太鼓(高)', en: 'F: Mid Taiko (Hi)', note: 'f' },
      { row: 4, pitchIdx: 4, ja: 'E: 中太鼓(中)', en: 'E: Mid Taiko (Mid)', note: 'e' },
      { row: 3, pitchIdx: 3, ja: 'D#: 中太鼓(低)', en: 'D#: Mid Taiko (Lo)', note: 'd+' },
      { row: 2, pitchIdx: 2, ja: 'D: 大太鼓(高)', en: 'D: Big Taiko (Hi)', note: 'd' },
      { row: 1, pitchIdx: 1, ja: 'C#: 大太鼓(中)', en: 'C#: Big Taiko (Mid)', note: 'c+' },
      { row: 0, pitchIdx: 0, ja: 'C: 大太鼓(重低音)', en: 'C: Big Taiko (Deep)', note: 'c' }
    ]
  };

  const NOTE_NAMES_12 = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const MML_NAMES_12 = ['c', 'c+', 'd', 'd+', 'e', 'f', 'f+', 'g', 'g+', 'a', 'a+', 'b'];
  const BLACK_SET = new Set([1, 3, 6, 8, 10]);

  const MELODIC_ROWS = [];
  for (let midi = 95; midi >= 36; midi--) {
    const oct = Math.floor(midi / 12) - 1;
    const pc = midi % 12;
    MELODIC_ROWS.push({
      midi,
      oct,
      pc,
      label: `${NOTE_NAMES_12[pc]}${oct}`,
      isBlack: BLACK_SET.has(pc),
      isC: pc === 0
    });
  }

  const seqState = {
    targetBlockId: null,
    activePart: 'melody',
    tempo: 120,
    bars: 2,
    startStep: 0, // ★ 再生開始ステップ（初期値0）
    parts: {
      melody: { waveform: '0', volume: '12', mute: false, notes: [] },
      chord: { waveform: '2', volume: '9', mute: false, notes: [] },
      bass: { waveform: '13', volume: '11', mute: false, notes: [] },
      drum1: { waveform: '0', volume: '13', mute: false, notes: [] },
      drum2: { waveform: '0', volume: '11', mute: false, notes: [] },
      drum3: { waveform: '0', volume: '13', mute: false, notes: [] }
    },
    dragInfo: null,
    noteDragInfo: null,
    previewTimer: null,
    playheadRaf: null
  };

  const undoStack = [];
  const redoStack = [];
  const MAX_HISTORY = 40;

  const tempoEl = document.getElementById('mmlSeqTempo');
  const masterVolEl = document.getElementById('mmlSeqMasterVolume'); // ★追加
  const barsEl = document.getElementById('mmlSeqBars');
  const waveEl = document.getElementById('mmlPartWaveform');
  const volEl = document.getElementById('mmlPartVolume');
  const muteEl = document.getElementById('mmlPartMute');
  const rulerEl = document.getElementById('mmlSeqRuler');
  const rowsEl = document.getElementById('mmlSeqRows');
  const playheadEl = document.getElementById('mmlSeqPlayhead');
  const previewCodeEl = document.getElementById('mmlSeqGeneratedPreview');
  const rollWrapEl = document.getElementById('mmlSeqRollWrap');
  const undoBtn = document.getElementById('btnMmlSeqUndo');
  const redoBtn = document.getElementById('btnMmlSeqRedo');

  function getSnapshot() {
    return JSON.stringify({
      activePart: seqState.activePart,
      tempo: seqState.tempo,
      bars: seqState.bars,
      parts: seqState.parts
    });
  }

  function applySnapshot(snapStr) {
    try {
      const data = JSON.parse(snapStr);
      seqState.activePart = data.activePart || seqState.activePart;
      seqState.tempo = data.tempo || 120;
      seqState.bars = data.bars || 2;
      seqState.parts = data.parts;

      tempoEl.value = String(seqState.tempo);
      barsEl.value = String(seqState.bars);
      renderRoll();
    } catch (e) { }
  }

  function pushHistory() {
    undoStack.push(getSnapshot());
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack.length = 0;
    updateUndoRedoUI();
  }

  function updateUndoRedoUI() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  function doUndo() {
    if (!undoStack.length) return;
    redoStack.push(getSnapshot());
    const prev = undoStack.pop();
    applySnapshot(prev);
    updateUndoRedoUI();
  }

  function doRedo() {
    if (!redoStack.length) return;
    undoStack.push(getSnapshot());
    const next = redoStack.pop();
    applySnapshot(next);
    updateUndoRedoUI();
  }

  function totalSteps() {
    return Math.max(16, (Number(seqState.bars) || 2) * 16);
  }

  // ★ 言語切り替え：MMLエディタ内の固定UIテキストを更新
  function updateStaticUiLanguage() {
    const en = isEn();
    const titleEl = modalEl.querySelector('.mml-seq-title span');
    if (titleEl) titleEl.textContent = en ? '🎹 Visual MML Sequencer' : '🎹 ビジュアル MML シーケンサー';

    const playBtn = document.getElementById('btnMmlSeqPlay');
    if (playBtn) playBtn.textContent = en ? '▶ Preview' : '▶ エディタ試聴';

    const stopBtn = document.getElementById('btnMmlSeqStop');
    if (stopBtn) stopBtn.textContent = en ? '■ Stop' : '■ 停止';

    const tempoLabel = tempoEl?.closest('label');
    if (tempoLabel) {
      tempoLabel.childNodes[0].textContent = en ? 'Tempo(BPM) ' : 'テンポ(BPM) ';
    }

    const barsLabel = barsEl?.closest('label');
    if (barsLabel) {
      barsLabel.childNodes[0].textContent = en ? 'Bars ' : '小節数 ';
      const options = barsEl.querySelectorAll('option');
      if (options.length >= 4) {
        options[0].textContent = en ? '1 Bar' : '1小節';
        options[1].textContent = en ? '2 Bars' : '2小節';
        options[2].textContent = en ? '4 Bars' : '4小節';
        options[3].textContent = en ? '8 Bars' : '8小節';
      }
    }

    if (undoBtn) undoBtn.textContent = en ? '↶ Undo' : '↶ 元に戻す';
    if (redoBtn) redoBtn.textContent = en ? '↷ Redo' : '↷ やり直し';

    const clearPartBtn = document.getElementById('btnMmlSeqClearPart');
    if (clearPartBtn) clearPartBtn.textContent = en ? 'Clear Part' : 'このパート消去';

    const clearAllBtn = document.getElementById('btnMmlSeqClearAll');
    if (clearAllBtn) clearAllBtn.textContent = en ? 'Clear All' : '全パート消去';

    // パートタブ内のテキストノードのみ安全に更新（内部のチェックボックスやバッジを破壊しない）
    Object.keys(PART_DEFS).forEach(pid => {
      const tabBtn = modalEl.querySelector(`.mml-part-tab[data-part="${pid}"]`);
      if (tabBtn) {
        const textNode = Array.from(tabBtn.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
        const newText = (en ? PART_DEFS[pid].labelEn : PART_DEFS[pid].labelJa) + ' ';
        if (textNode) {
          textNode.textContent = newText;
        } else {
          tabBtn.insertBefore(document.createTextNode(newText), tabBtn.firstChild);
        }
      }
    });

    // パートコントロール
    const waveLabel = waveEl?.closest('label');
    if (waveLabel) waveLabel.childNodes[0].textContent = en ? 'Waveform ' : '音源（波形） ';

    const volLabel = volEl?.closest('label');
    if (volLabel) volLabel.childNodes[0].textContent = en ? 'Volume ' : '音量 ';

    if (muteEl) {
      const muteLabel = muteEl.closest('label');
      if (muteLabel && muteLabel.lastChild) muteLabel.lastChild.textContent = en ? ' Mute' : ' ミュート';
    }

    // フッターボタン
    const sampleBtn = document.getElementById('btnMmlSeqSample');
    if (sampleBtn) sampleBtn.textContent = en ? '✨ Load Sample' : '✨ サンプル読込';

    const cancelBtn = document.getElementById('btnMmlSeqCancel');
    if (cancelBtn) cancelBtn.textContent = en ? 'Cancel' : 'キャンセル';

    const applyBtn = document.getElementById('btnMmlSeqApply');
    if (applyBtn) applyBtn.textContent = en ? '✅ Apply to MML' : '✅ MMLに変換して反映';
  }

  function previewSingleTrigger(partId, rowObj) {
    try {
      const ctx = getSoundAudioContext();
      if (ctx.state === 'suspended') ctx.resume();
      const def = PART_DEFS[partId];
      const pData = seqState.parts[partId];
      const vol = 0.22 * ((Number(pData.volume) || 11) / 15);
      if (def.isDrum) {
        playDrumAt(ctx, def.drumBank, rowObj.pitchIdx, ctx.currentTime + 0.01, vol * 1.15);
      } else {
        const freq = 440 * Math.pow(2, (rowObj.midi - 69) / 12);
        playToneAt(ctx, freq, ctx.currentTime + 0.01, 0.22, 0.14, getInstrumentDef(pData.waveform), vol);
      }
    } catch (e) { }
  }

  function previewNoteTrigger(partId, pitch, lenSteps) {
    try {
      const ctx = getSoundAudioContext();
      if (ctx.state === 'suspended') ctx.resume();
      const def = PART_DEFS[partId];
      const pData = seqState.parts[partId];
      const secPer16th = (60 / seqState.tempo) / 4;
      const durSec = Math.max(0.08, (lenSteps || 1) * secPer16th);
      const vol = 0.22 * ((Number(pData.volume) || 11) / 15);
      if (def.isDrum) {
        playDrumAt(ctx, def.drumBank, pitch, ctx.currentTime + 0.01, vol * 1.15);
      } else {
        const freq = 440 * Math.pow(2, (pitch - 69) / 12);
        playToneAt(ctx, freq, ctx.currentTime + 0.01, durSec, 0.14, getInstrumentDef(pData.waveform), vol);
      }
    } catch (e) { }
  }

  function updateBadgesAndControls() {
    updateStaticUiLanguage();
    const en = isEn();

    Object.keys(PART_DEFS).forEach(pid => {
      // 各パートの「有効」チェックボックス状態を反映
      const chk = modalEl.querySelector(`.part-enable-chk[data-part="${pid}"]`);
      if (chk) {
        chk.checked = !seqState.parts[pid].mute;
      }
    });

    document.querySelectorAll('#mmlSeqPartTabs .mml-part-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.part === seqState.activePart);
    });

    const def = PART_DEFS[seqState.activePart];
    const pData = seqState.parts[seqState.activePart];
    waveEl.parentElement.style.display = def.isDrum ? 'none' : 'inline-flex';
    waveEl.value = String(pData.waveform ?? def.defaultWave ?? '0');
    volEl.value = String(pData.volume ?? def.defaultVol ?? '11');
    if (muteEl) muteEl.checked = Boolean(pData.mute);

    const hintEl = document.getElementById('mmlPartHintText');
    if (hintEl) {
      hintEl.textContent = en
        ? 'Left Click: Place / Test / Drag to Move | Ctrl+Drag (or Edge): Resize | Right Click: Delete'
        : '左クリック:音確認・配置 | 左ドラッグ:移動+音 | Ctrl+左ドラッグ(または右端):長さ調整 | 右クリック:削除';
    }
    updateUndoRedoUI();
  }

  function stepLengthToMmlTokens(steps, baseNoteStr) {
    const table = [
      { s: 16, tok: '1' },
      { s: 12, tok: '2.' },
      { s: 8, tok: '2' },
      { s: 6, tok: '4.' },
      { s: 4, tok: '4' },
      { s: 3, tok: '8.' },
      { s: 2, tok: '8' },
      { s: 1, tok: '16' }
    ];
    let rem = Math.max(1, Math.round(steps));
    const parts = [];
    while (rem > 0) {
      const found = table.find(item => item.s <= rem) || { s: 1, tok: '16' };
      parts.push(`${baseNoteStr}${found.tok}`);
      rem -= found.s;
    }
    return parts.join('&');
  }

  function restStepsToMml(steps) {
    const table = [
      { s: 16, tok: 'r1' },
      { s: 12, tok: 'r2.' },
      { s: 8, tok: 'r2' },
      { s: 6, tok: 'r4.' },
      { s: 4, tok: 'r4' },
      { s: 3, tok: 'r8.' },
      { s: 2, tok: 'r8' },
      { s: 1, tok: 'r16' }
    ];
    let rem = Math.max(1, Math.round(steps));
    const out = [];
    while (rem > 0) {
      const found = table.find(item => item.s <= rem) || { s: 1, tok: 'r16' };
      out.push(found.tok);
      rem -= found.s;
    }
    return out.join('');
  }

  function compilePartToMml(partId) {
    const def = PART_DEFS[partId];
    const pData = seqState.parts[partId];
    if (!pData || !pData.notes.length) return '';

    const stepsMax = totalSteps();
    const notes = pData.notes
      .filter(n => n.step >= 0 && n.step < stepsMax)
      .map(n => ({ ...n, len: Math.max(1, Math.min(stepsMax - n.step, n.len || 1)) }))
      .sort((a, b) => a.step - b.step || a.pitch - b.pitch);

    if (!notes.length) return '';

    // ★ エディタ上部のマスターボリューム（1〜10）を取得し、各パートの音量(1〜15)に比例配分する
    const masterVol10 = masterVolEl ? (Number(masterVolEl.value) || 8) : 8;
    const baseVol15 = pData.mute ? 0 : (Number(pData.volume) || Number(def.defaultVol) || 11);
    // 1〜15の範囲にスケーリング
    const scaledVol = pData.mute ? 0 : Math.max(1, Math.min(15, Math.round(baseVol15 * (masterVol10 / 10))));

    const header = def.isDrum
      ? `t${seqState.tempo} @d${def.drumBank} v${scaledVol} o4 l16`
      : `t${seqState.tempo} @w${pData.waveform} v${scaledVol} l16`;

    if (def.isDrum) {
      const byStep = new Map();
      for (const n of notes) {
        if (!byStep.has(n.step)) byStep.set(n.step, []);
        byStep.get(n.step).push(n);
      }
      const sortedSteps = [...byStep.keys()].sort((a, b) => a - b);
      let cursor = 0;
      const tokens = [header];
      for (const st of sortedSteps) {
        if (st > cursor) tokens.push(restStepsToMml(st - cursor));
        const hits = byStep.get(st);
        if (hits.length === 1) {
          tokens.push(`${MML_NAMES_12[hits[0].pitch % 12]}16`);
        } else {
          tokens.push(`[${hits.map(h => MML_NAMES_12[h.pitch % 12]).join('')}]16`);
        }
        cursor = st + 1;
      }
      return tokens.join(' ');
    }

    const byStep = new Map();
    for (const n of notes) {
      if (!byStep.has(n.step)) byStep.set(n.step, []);
      byStep.get(n.step).push(n);
    }
    const sortedSteps = [...byStep.keys()].sort((a, b) => a - b);
    let cursor = 0;
    let curOct = null;
    const tokens = [header];

    for (let idx = 0; idx < sortedSteps.length; idx++) {
      const st = sortedSteps[idx];
      if (st > cursor) {
        tokens.push(restStepsToMml(st - cursor));
        cursor = st;
      }
      const group = byStep.get(st);
      const nextStep = idx + 1 < sortedSteps.length ? sortedSteps[idx + 1] : stepsMax;
      const maxAvail = Math.max(1, nextStep - st);
      const durSteps = Math.min(maxAvail, Math.max(...group.map(g => g.len)));

      if (group.length === 1) {
        const midi = group[0].pitch;
        const oct = Math.floor(midi / 12) - 1;
        const pc = midi % 12;
        if (curOct !== oct) {
          tokens.push(`o${oct}`);
          curOct = oct;
        }
        tokens.push(stepLengthToMmlTokens(durSteps, MML_NAMES_12[pc]));
      } else {
        let inner = '';
        for (const g of group) {
          const oct = Math.floor(g.pitch / 12) - 1;
          const pc = g.pitch % 12;
          if (curOct !== oct) {
            inner += `o${oct}`;
            curOct = oct;
          }
          inner += MML_NAMES_12[pc];
        }
        tokens.push(stepLengthToMmlTokens(durSteps, `[${inner}]`));
      }
      cursor = st + durSteps;
    }
    return tokens.join(' ');
  }

  function compileAllMml() {
    const en = isEn();
    const order = ['melody', 'chord', 'bass', 'drum1', 'drum2', 'drum3'];
    const compiled = order.map(compilePartToMml).filter(Boolean);
    if (!compiled.length) {
      previewCodeEl.textContent = en ? '(No notes placed)' : '(ノートが配置されていません)';
      return '';
    }
    // 各パートのヘッダーに音量が内包されるため、結合するだけでOK
    const result = compiled.join(' / ');
    previewCodeEl.textContent = result;
    return result;
  }

  function parseMmlIntoEditor(mmlText) {
    Object.keys(PART_DEFS).forEach(pid => {
      const def = PART_DEFS[pid];
      seqState.parts[pid].waveform = def.defaultWave || '0';
      seqState.parts[pid].volume = def.defaultVol || '11';
      seqState.parts[pid].mute = false;
      seqState.parts[pid].notes = [];
    });

    const raw = String(mmlText || '').trim();
    if (!raw) return;

    const tracks = raw.split(/\s*\/\s*/).filter(Boolean);
    let detectedTempo = 120;
    let detectedMasterVol = 8;
    let maxEndStep = 32;
    const melodicSlots = ['melody', 'chord', 'bass'];
    let melodicIdx = 0;

    tracks.forEach((tr, idx) => {
      const lower = tr.toLowerCase();
      const tMatch = lower.match(/t(\d+)/);
      const vMasterMatch = lower.match(/^v(\d+)/);
      if (tMatch && idx === 0) detectedTempo = Math.max(40, Math.min(300, Number(tMatch[1]) || 120));

      const dMatch = lower.match(/@d([1-3])/);
      const wMatch = lower.match(/@w?(\d+)/);
      const vMatch = lower.match(/v(\d+)/);

      let targetPart = null;
      if (dMatch) {
        targetPart = `drum${dMatch[1]}`;
      } else {
        targetPart = melodicSlots[Math.min(melodicIdx++, melodicSlots.length - 1)];
        if (wMatch) seqState.parts[targetPart].waveform = wMatch[1];
      }
      if (vMatch) {
        const vVal = Number(vMatch[1]);
        if (vVal === 0) {
          seqState.parts[targetPart].mute = true;
        } else {
          seqState.parts[targetPart].mute = false;
          seqState.parts[targetPart].volume = String(Math.max(1, Math.min(15, vVal)));
        }
      }

      const parsed = parseSingleMmlTrack(tr, waveformName(seqState.parts[targetPart].waveform));
      const secPer16th = (60 / detectedTempo) / 4;
      const isDrum = PART_DEFS[targetPart].isDrum;

      for (const ev of parsed.events) {
        if (ev.pitchIdx == null) continue;
        const step = Math.round(ev.start / secPer16th);
        const len = Math.max(1, Math.round(ev.duration / secPer16th));
        if (step + len > maxEndStep) maxEndStep = step + len;
        if (isDrum) {
          const pitch = ((ev.pitchIdx % 12) + 12) % 12;
          seqState.parts[targetPart].notes.push({ step, pitch, len: 1 });
        } else if (ev.midi >= 36 && ev.midi <= 95) {
          seqState.parts[targetPart].notes.push({ step, pitch: ev.midi, len });
        }
      }
    });

    seqState.tempo = detectedTempo;
    tempoEl.value = String(detectedTempo);
    if (masterVolEl) masterVolEl.value = String(detectedMasterVol);
    const neededBars = maxEndStep <= 16 ? 1 : maxEndStep <= 32 ? 2 : maxEndStep <= 64 ? 4 : 8;
    seqState.bars = neededBars;
    barsEl.value = String(neededBars);
  }

  function renderRoll() {
    const en = isEn();
    const steps = totalSteps();
    const partId = seqState.activePart;
    const def = PART_DEFS[partId];
    const pData = seqState.parts[partId];

    const cornerTitle = def.isDrum
      ? (en ? 'Drum Sounds' : 'ドラム音色')
      : (en ? 'Pitch (O2-O6)' : '音階 (O2〜O6)');

    let rulerHtml = `<div class="mml-seq-ruler-corner">${cornerTitle}</div><div class="mml-seq-ruler-cells">`;
    for (let s = 0; s < steps; s++) {
      const isBar = s % 16 === 0;
      const isBeat = s % 4 === 0;
      const barNum = Math.floor(s / 16) + 1;
      const label = isBar ? (en ? `Bar ${barNum}` : `${barNum}小節`) : (isBeat ? `${(s % 16) / 4 + 1}` : '');
      // ★ data-step="${s}" と cursor:pointer スタイルを追加
      rulerHtml += `<div class="mml-ruler-step ${isBar ? 'bar-start' : isBeat ? 'beat-start' : ''}" data-step="${s}" style="cursor:pointer;">${label}</div>`;
    }
    rulerHtml += `</div>`;
    rulerEl.innerHTML = rulerHtml;

    // ★ 黄色線の初期・待機位置を設定
    if (seqState.startStep >= steps) seqState.startStep = 0;
    playheadEl.style.display = 'block';
    playheadEl.style.left = `${138 + seqState.startStep * 28}px`;
    const rowList = def.isDrum ? DRUM_ROWS[partId] : MELODIC_ROWS;
    const noteMap = new Map();
    for (const n of pData.notes) {
      noteMap.set(`${n.pitch}:${n.step}`, n);
    }

    let rowsHtml = '';
    for (const r of rowList) {
      const pitchVal = def.isDrum ? r.pitchIdx : r.midi;
      const keyClass = def.isDrum
        ? 'drum-key'
        : (r.isC ? 'c-key' : r.isBlack ? 'black-key' : 'white-key');
      const keyTitle = def.isDrum ? (en ? r.en : r.ja) : r.label;
      let cellsHtml = '';
      for (let s = 0; s < steps; s++) {
        const isBar = s % 16 === 0;
        const isBeat = s % 4 === 0;
        const n = noteMap.get(`${pitchVal}:${s}`);
        let barHtml = '';
        if (n) {
          const wPx = Math.max(24, n.len * 28 - 3);
          const barLabel = def.isDrum ? '●' : r.label;
          const handleHtml = !def.isDrum
            ? `<span class="mml-resize-tab" style="position:absolute;right:0;top:0;bottom:0;width:8px;background:rgba(255,255,255,0.28);border-left:1px solid rgba(0,0,0,0.4);border-radius:0 3px 3px 0;cursor:ew-resize;" title="ドラッグで長さ調整"></span>`
            : '';
          barHtml = `<div class="mml-note-bar part-${partId}" data-note-step="${s}" data-note-pitch="${pitchVal}" style="width:${wPx}px;position:relative;">${barLabel}${handleHtml}</div>`;
        }
        cellsHtml += `<div class="mml-seq-cell ${!def.isDrum && r.isBlack ? 'black-row' : ''} ${isBar ? 'bar-start' : isBeat ? 'beat-start' : ''}" data-step="${s}" data-pitch="${pitchVal}">${barHtml}</div>`;
      }
      rowsHtml += `<div class="mml-seq-row"><div class="mml-seq-key ${keyClass}" data-key-pitch="${pitchVal}"><span>${esc(keyTitle)}</span><span style="opacity:.6;font-size:10px;">♪</span></div><div class="mml-seq-cells">${cellsHtml}</div></div>`;
    }
    rowsEl.innerHTML = rowsHtml;

    updateBadgesAndControls();
    compileAllMml();
  }

  function stopEditorPreview() {
    if (seqState.previewTimer) {
      clearTimeout(seqState.previewTimer);
      seqState.previewTimer = null;
    }
    if (seqState.playheadRaf) {
      cancelAnimationFrame(seqState.playheadRaf);
      seqState.playheadRaf = null;
    }
    // ★ 線を消さずに指定の開始位置へ戻す
    playheadEl.style.display = 'block';
    playheadEl.style.left = `${138 + (seqState.startStep || 0) * 28}px`;
    if (soundAudioContext && soundAudioContext.state === 'running') {
      try { soundAudioContext.close(); } catch (e) { }
      soundAudioContext = null;
    }
  }

  async function playEditorPreview() {
    stopEditorPreview();
    const mml = compileAllMml();
    if (!mml) return;
    const ctx = getSoundAudioContext();
    if (ctx.state === 'suspended') await ctx.resume();
    const parsed = parseMmlSequence(mml, 'square');
    const start = ctx.currentTime + 0.03;

    const secPerStep = (60 / seqState.tempo) / 4;
    const offsetSec = (seqState.startStep || 0) * secPerStep; // ★ 開始オフセット秒数
    const stepsMax = totalSteps();
    const totalSec = Math.max(0, (stepsMax - (seqState.startStep || 0)) * secPerStep);

    // ★ startStep 以降のノートのみをタイミングを詰めてスケジュール再生
    for (const ev of parsed.events) {
      if (ev.start >= offsetSec - 0.005) {
        const schedTime = start + (ev.start - offsetSec);
        if (ev.volume > 0) {
          if (ev.drumBank > 0) {
            playDrumAt(ctx, ev.drumBank, ev.pitchIdx, schedTime, 0.26 * (ev.volume / 15));
          } else if (ev.frequency > 0) {
            playToneAt(ctx, ev.frequency, schedTime, ev.duration, 0.15, ev.waveform || getInstrumentDef(0), 0.22 * (ev.volume / 15));
          }
        }
      }
    }

    playheadEl.style.display = 'block';
    const tick = () => {
      if (!soundAudioContext) return;
      const elapsed = soundAudioContext.currentTime - start;
      const curStep = (seqState.startStep || 0) + (elapsed / secPerStep);
      if (curStep >= stepsMax) {
        stopEditorPreview();
        return;
      }
      playheadEl.style.left = `${138 + Math.max(0, curStep) * 28}px`;
      seqState.playheadRaf = requestAnimationFrame(tick);
    };
    seqState.playheadRaf = requestAnimationFrame(tick);
    seqState.previewTimer = setTimeout(stopEditorPreview, (totalSec + 0.15) * 1000);
  }

  modalEl.addEventListener('contextmenu', e => {
    e.preventDefault();
  });

  // ★ 上部目盛りバーをクリックで開始位置（黄色線）を設定
  rulerEl.addEventListener('mousedown', e => {
    const stepEl = e.target.closest('.mml-ruler-step');
    if (!stepEl) return;
    const s = Number(stepEl.dataset.step);
    if (!isNaN(s)) {
      seqState.startStep = Math.max(0, Math.min(totalSteps() - 1, s));
      stopEditorPreview(); // 試聴中なら停止し、新しい位置に黄色線を固定
    }
  });
  
  // グリッド・マウス操作
  rowsEl.addEventListener('mousedown', e => {
    const keyEl = e.target.closest('.mml-seq-key');
    if (keyEl) {
      const pitch = Number(keyEl.dataset.keyPitch);
      const def = PART_DEFS[seqState.activePart];
      const rowObj = def.isDrum
        ? DRUM_ROWS[seqState.activePart].find(r => r.pitchIdx === pitch)
        : MELODIC_ROWS.find(r => r.midi === pitch);
      if (rowObj) previewSingleTrigger(seqState.activePart, rowObj);
      return;
    }

    const noteBar = e.target.closest('.mml-note-bar');
    const cell = e.target.closest('.mml-seq-cell');

    // 右クリック: ノート削除
    if (e.button === 2) {
      if (!noteBar) return;
      e.preventDefault();
      e.stopPropagation();
      pushHistory();
      const st = Number(noteBar.dataset.noteStep);
      const pt = Number(noteBar.dataset.notePitch);
      const pData = seqState.parts[seqState.activePart];
      pData.notes = pData.notes.filter(n => !(n.step === st && n.pitch === pt));
      renderRoll();
      return;
    }

    // 左クリック
    if (e.button === 0) {
      if (noteBar) {
        e.stopPropagation();
        const st = Number(noteBar.dataset.noteStep);
        const pt = Number(noteBar.dataset.notePitch);
        const pData = seqState.parts[seqState.activePart];
        const note = pData.notes.find(n => n.step === st && n.pitch === pt);
        if (!note) return;

        previewNoteTrigger(seqState.activePart, note.pitch, note.len);

        const barRect = noteBar.getBoundingClientRect();
        const isRightEdge = (e.clientX - barRect.left) >= (barRect.width - 8);
        const isCtrl = e.ctrlKey || e.metaKey;
        seqState.noteDragInfo = {
          mode: (isCtrl || isRightEdge) ? 'resize' : 'move',
          note,
          origStep: note.step,
          origPitch: note.pitch,
          origLen: note.len,
          startX: e.clientX,
          startY: e.clientY,
          hasMoved: false,
          snapBefore: getSnapshot()
        };
        return;
      }

      if (!cell) return;
      const step = Number(cell.dataset.step);
      const pitch = Number(cell.dataset.pitch);
      const def = PART_DEFS[seqState.activePart];
      const pData = seqState.parts[seqState.activePart];

      pushHistory();
      pData.notes = pData.notes.filter(n => !(n.pitch === pitch && step >= n.step && step < n.step + n.len));
      const newNote = { step, pitch, len: 1 };
      pData.notes.push(newNote);

      const rowObj = def.isDrum
        ? DRUM_ROWS[seqState.activePart].find(r => r.pitchIdx === pitch)
        : MELODIC_ROWS.find(r => r.midi === pitch);
      if (rowObj) previewSingleTrigger(seqState.activePart, rowObj);

      if (!def.isDrum) {
        seqState.dragInfo = { note: newNote, startStep: step };
      }
      renderRoll();
    }
  });

  window.addEventListener('mousemove', e => {
    if (seqState.noteDragInfo) {
      const info = seqState.noteDragInfo;
      const dist = Math.hypot(e.clientX - info.startX, e.clientY - info.startY);
      if (dist > 3) info.hasMoved = true;

      const def = PART_DEFS[seqState.activePart];

      if (info.mode === 'move') {
        const targetEl = document.elementFromPoint(e.clientX, e.clientY);
        const hoverCell = targetEl ? targetEl.closest('.mml-seq-cell') : null;
        if (!hoverCell) return;

        const hoverStep = Number(hoverCell.dataset.step);
        const hoverPitch = Number(hoverCell.dataset.pitch);
        const maxStep = totalSteps() - info.note.len;
        const newStep = Math.max(0, Math.min(maxStep, hoverStep));
        if (info.note.step !== newStep || info.note.pitch !== hoverPitch) {
          info.note.step = newStep;
          info.note.pitch = hoverPitch;
          renderRoll();
          previewNoteTrigger(seqState.activePart, info.note.pitch, info.note.len);
        }
      } else if (info.mode === 'resize' && !def.isDrum) {
        const rect = rowsEl.getBoundingClientRect();
        const x = e.clientX - rect.left - 138;
        const hoverStep = Math.max(info.note.step, Math.min(totalSteps() - 1, Math.floor(x / 28)));
        const newLen = Math.max(1, hoverStep - info.note.step + 1);
        if (info.note.len !== newLen) {
          info.note.len = newLen;
          renderRoll();
        }
      }
      return;
    }

    if (seqState.dragInfo) {
      const rect = rowsEl.getBoundingClientRect();
      const x = e.clientX - rect.left - 138;
      const hoverStep = Math.max(seqState.dragInfo.startStep, Math.min(totalSteps() - 1, Math.floor(x / 28)));
      const newLen = Math.max(1, hoverStep - seqState.dragInfo.startStep + 1);
      if (seqState.dragInfo.note.len !== newLen) {
        seqState.dragInfo.note.len = newLen;
        renderRoll();
      }
    }
  });

  window.addEventListener('mouseup', () => {
    if (seqState.noteDragInfo) {
      const info = seqState.noteDragInfo;
      if (info.hasMoved) {
        undoStack.push(info.snapBefore);
        if (undoStack.length > MAX_HISTORY) undoStack.shift();
        redoStack.length = 0;
        updateUndoRedoUI();
        renderRoll();
      }
      seqState.noteDragInfo = null;
    }
    if (seqState.dragInfo) {
      seqState.dragInfo = null;
    }
  });

  if (undoBtn) undoBtn.addEventListener('click', doUndo);
  if (redoBtn) redoBtn.addEventListener('click', doRedo);

  window.addEventListener('keydown', e => {
    if (modalEl.style.display !== 'flex') return;
    const isCtrl = e.ctrlKey || e.metaKey;
    if (!isCtrl) return;

    if (e.key === 'z' || e.key === 'Z') {
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    } else if (e.key === 'y' || e.key === 'Y') {
      e.preventDefault();
      doRedo();
    }
  });

  document.getElementById('btnLanguage')?.addEventListener('click', () => {
    if (modalEl.style.display === 'flex') {
      renderRoll();
    }
  });

  function scrollToActivePartNotes() {
    const partId = seqState.activePart;
    const def = PART_DEFS[partId];
    if (def.isDrum) {
      rollWrapEl.scrollTop = 0;
      return;
    }
    const notes = seqState.parts[partId].notes;
    let centerRow = 30;
    if (notes.length > 0) {
      const pitches = notes.map(n => n.pitch);
      const midPitch = (Math.min(...pitches) + Math.max(...pitches)) / 2;
      centerRow = 95 - midPitch;
    }
    const rowY = centerRow * 22;
    const viewH = rollWrapEl.clientHeight || 400;
    rollWrapEl.scrollTop = Math.max(0, Math.round(rowY - (viewH / 2) + 11));
  }

  // タブ切り替えと「有効」チェックボックスの制御
  document.getElementById('mmlSeqPartTabs').addEventListener('click', e => {
    // チェックボックスをクリックした場合はタブ切り替えを行わない
    if (e.target.closest('.part-enable-chk') || e.target.closest('.mml-part-enable')) {
      return;
    }
    const btn = e.target.closest('.mml-part-tab');
    if (!btn) return;
    seqState.activePart = btn.dataset.part;
    renderRoll();
    scrollToActivePartNotes();
  });

  // タブ内の「有効」チェックボックス変更イベント（チェックOFFでミュート、チェックONで発音）
  document.querySelectorAll('.part-enable-chk').forEach(chk => {
    chk.addEventListener('change', e => {
      const partName = e.target.dataset.part;
      if (seqState.parts && seqState.parts[partName]) {
        pushHistory();
        seqState.parts[partName].mute = !e.target.checked;
        if (muteEl && seqState.activePart === partName) {
          muteEl.checked = seqState.parts[partName].mute;
        }
        compileAllMml();
      }
    });
  });

  tempoEl.addEventListener('change', () => {
    pushHistory();
    seqState.tempo = Math.max(40, Math.min(300, Number(tempoEl.value) || 120));
    tempoEl.value = String(seqState.tempo);
    compileAllMml();
  });

  if (masterVolEl) {
    masterVolEl.addEventListener('change', () => {
      pushHistory();
      compileAllMml();
    });
  }

  barsEl.addEventListener('change', () => {
    pushHistory();
    seqState.bars = Number(barsEl.value) || 2;
    renderRoll();
  });

  waveEl.addEventListener('change', () => {
    pushHistory();
    seqState.parts[seqState.activePart].waveform = waveEl.value;
    compileAllMml();
  });

  volEl.addEventListener('change', () => {
    pushHistory();
    seqState.parts[seqState.activePart].volume = volEl.value;
    compileAllMml();
  });

  if (muteEl) {
    muteEl.addEventListener('change', () => {
      pushHistory();
      seqState.parts[seqState.activePart].mute = muteEl.checked;
      const chk = modalEl.querySelector(`.part-enable-chk[data-part="${seqState.activePart}"]`);
      if (chk) chk.checked = !muteEl.checked;
      compileAllMml();
    });
  }

  document.getElementById('btnMmlSeqPlay').addEventListener('click', playEditorPreview);
  document.getElementById('btnMmlSeqStop').addEventListener('click', stopEditorPreview);

  document.getElementById('btnMmlSeqClearPart').addEventListener('click', () => {
    if (!seqState.parts[seqState.activePart].notes.length) return;
    pushHistory();
    seqState.parts[seqState.activePart].notes = [];
    renderRoll();
  });

  document.getElementById('btnMmlSeqClearAll').addEventListener('click', () => {
    const hasAny = Object.keys(PART_DEFS).some(pid => seqState.parts[pid].notes.length > 0);
    if (!hasAny) return;
    pushHistory();
    Object.keys(PART_DEFS).forEach(pid => { seqState.parts[pid].notes = []; });
    renderRoll();
  });

  document.getElementById('btnMmlSeqSample').addEventListener('click', () => {
    pushHistory();
    seqState.tempo = 128;
    tempoEl.value = '128';
    seqState.bars = 2;
    barsEl.value = '2';
    seqState.parts.melody.waveform = '0';
    seqState.parts.melody.volume = '12';
    seqState.parts.melody.notes = [
      { step: 0, pitch: 72, len: 2 }, { step: 2, pitch: 76, len: 2 }, { step: 4, pitch: 79, len: 2 }, { step: 6, pitch: 84, len: 2 },
      { step: 8, pitch: 83, len: 2 }, { step: 10, pitch: 79, len: 2 }, { step: 12, pitch: 76, len: 4 },
      { step: 16, pitch: 74, len: 2 }, { step: 18, pitch: 77, len: 2 }, { step: 20, pitch: 81, len: 2 }, { step: 22, pitch: 86, len: 2 },
      { step: 24, pitch: 84, len: 2 }, { step: 26, pitch: 83, len: 2 }, { step: 28, pitch: 84, len: 4 }
    ];
    seqState.parts.chord.waveform = '2';
    seqState.parts.chord.volume = '8';
    seqState.parts.chord.notes = [
      { step: 0, pitch: 60, len: 8 }, { step: 0, pitch: 64, len: 8 }, { step: 0, pitch: 67, len: 8 },
      { step: 8, pitch: 57, len: 8 }, { step: 8, pitch: 60, len: 8 }, { step: 8, pitch: 64, len: 8 },
      { step: 16, pitch: 53, len: 8 }, { step: 16, pitch: 57, len: 8 }, { step: 16, pitch: 60, len: 8 },
      { step: 24, pitch: 55, len: 8 }, { step: 24, pitch: 59, len: 8 }, { step: 24, pitch: 62, len: 8 }
    ];
    seqState.parts.bass.waveform = '1';
    seqState.parts.bass.volume = '11';
    seqState.parts.bass.notes = [
      { step: 0, pitch: 48, len: 2 }, { step: 4, pitch: 48, len: 2 }, { step: 8, pitch: 45, len: 2 }, { step: 12, pitch: 45, len: 2 },
      { step: 16, pitch: 41, len: 2 }, { step: 20, pitch: 41, len: 2 }, { step: 24, pitch: 43, len: 2 }, { step: 28, pitch: 43, len: 2 }
    ];
    seqState.parts.drum1.notes = [
      { step: 0, pitch: 0, len: 1 }, { step: 4, pitch: 5, len: 1 }, { step: 8, pitch: 0, len: 1 }, { step: 10, pitch: 0, len: 1 }, { step: 12, pitch: 5, len: 1 },
      { step: 16, pitch: 0, len: 1 }, { step: 20, pitch: 5, len: 1 }, { step: 24, pitch: 0, len: 1 }, { step: 26, pitch: 0, len: 1 }, { step: 28, pitch: 5, len: 1 }, { step: 30, pitch: 6, len: 1 }
    ];
    seqState.parts.drum2.notes = [
      { step: 0, pitch: 0, len: 1 }, { step: 2, pitch: 0, len: 1 }, { step: 4, pitch: 0, len: 1 }, { step: 6, pitch: 5, len: 1 },
      { step: 8, pitch: 0, len: 1 }, { step: 10, pitch: 0, len: 1 }, { step: 12, pitch: 0, len: 1 }, { step: 14, pitch: 5, len: 1 },
      { step: 16, pitch: 0, len: 1 }, { step: 18, pitch: 0, len: 1 }, { step: 20, pitch: 0, len: 1 }, { step: 22, pitch: 5, len: 1 },
      { step: 24, pitch: 0, len: 1 }, { step: 26, pitch: 0, len: 1 }, { step: 28, pitch: 0, len: 1 }, { step: 30, pitch: 7, len: 1 }
    ];
    seqState.parts.drum3.notes = [
      { step: 14, pitch: 9, len: 1 }, { step: 15, pitch: 5, len: 1 }, { step: 30, pitch: 1, len: 1 }, { step: 31, pitch: 0, len: 1 }
    ];
    renderRoll();
  });

  function closeModal() {
    stopEditorPreview();
    modalEl.style.display = 'none';
    seqState.targetBlockId = null;
    seqState.noteDragInfo = null;
    undoStack.length = 0;
    redoStack.length = 0;
  }

  document.getElementById('btnMmlSeqClose').addEventListener('click', closeModal);
  document.getElementById('btnMmlSeqCancel').addEventListener('click', closeModal);

  function findAnyBlockById(blockId) {
    const numId = Number(blockId);
    return (typeof findBlock === 'function' ? (findBlock(program, numId) || findBlock(subroutines, numId)) : null);
  }

  document.getElementById('btnMmlSeqApply').addEventListener('click', () => {
    const mml = compileAllMml();
    if (seqState.targetBlockId) {
      const blk = findAnyBlockById(seqState.targetBlockId);
      if (blk) {
        if (typeof mutateWithUndo === 'function') {
          mutateWithUndo(() => {
            blk.mml = mml;
            if (seqState.parts.melody.notes.length > 0) {
              blk.waveform = String(seqState.parts.melody.waveform || '0');
            }
          });
        } else {
          blk.mml = mml;
          if (seqState.parts.melody.notes.length > 0) {
            blk.waveform = String(seqState.parts.melody.waveform || '0');
          }
        }
        if (typeof renderAll === 'function') renderAll();
      }
    }
    closeModal();
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-act="open-mml-editor"]');
    if (!btn) return;
    const node = btn.closest('.block-node');
    if (!node) return;
    const blockId = Number(node.dataset.id);
    const blk = findAnyBlockById(blockId);
    if (!blk) return;

    seqState.targetBlockId = blockId;
    seqState.activePart = 'melody';
    undoStack.length = 0;
    redoStack.length = 0;

    parseMmlIntoEditor(blk.mml || '');
    if (!blk.mml && blk.waveform != null) {
      seqState.parts.melody.waveform = String(blk.waveform);
    }
    modalEl.style.display = 'flex';
    renderRoll();
    setTimeout(() => {
      scrollToActivePartNotes();
    }, 10);
  });
})();