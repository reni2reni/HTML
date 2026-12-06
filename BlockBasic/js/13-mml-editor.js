// MMLシーケンサー
    // Visual MML Sequencer Editor (6-Part Piano Roll & Drums)
    // =========================================================
    (function initVisualMmlEditor() {
      const modalEl = document.getElementById('mmlSequencerModal');
      if (!modalEl) return;

      const PART_DEFS = {
        melody: { id: 'melody', label: 'メロディ', isDrum: false, defaultWave: '0', defaultVol: '12' },
        chord:  { id: 'chord',  label: 'コード',   isDrum: false, defaultWave: '2', defaultVol: '9'  },
        bass:   { id: 'bass',   label: 'ベース',   isDrum: false, defaultWave: '13', defaultVol: '11' },
        drum1:  { id: 'drum1',  label: 'ドラム1',  isDrum: true,  drumBank: 1, defaultVol: '13' },
        drum2:  { id: 'drum2',  label: 'ドラム2',  isDrum: true,  drumBank: 2, defaultVol: '11' },
        drum3:  { id: 'drum3',  label: 'ドラム3',  isDrum: true,  drumBank: 3, defaultVol: '13' }
      };

      const DRUM_ROWS = {
        drum1: [
          { row: 11, pitchIdx: 11, name: 'B: クラップ残響', note: 'b' },
          { row: 10, pitchIdx: 10, name: 'A#: ハイスネア',  note: 'a+' },
          { row: 9,  pitchIdx: 9,  name: 'A: ハンドクラップ', note: 'a' },
          { row: 8,  pitchIdx: 8,  name: 'G#: リムショット', note: 'g+' },
          { row: 7,  pitchIdx: 7,  name: 'G: ロー・スネア', note: 'g' },
          { row: 6,  pitchIdx: 6,  name: 'F#: タイトスネア', note: 'f+' },
          { row: 5,  pitchIdx: 5,  name: 'F: 標準スネア',  note: 'f' },
          { row: 4,  pitchIdx: 4,  name: 'E: ライトキック', note: 'e' },
          { row: 3,  pitchIdx: 3,  name: 'D#: サブベースBD', note: 'd+' },
          { row: 2,  pitchIdx: 2,  name: 'D: パンチBD',    note: 'd' },
          { row: 1,  pitchIdx: 1,  name: 'C#: 重厚バスドラ', note: 'c+' },
          { row: 0,  pitchIdx: 0,  name: 'C: 標準バスドラ', note: 'c' }
        ],
        drum2: [
          { row: 11, pitchIdx: 11, name: 'B: チャイナシンバル', note: 'b' },
          { row: 10, pitchIdx: 10, name: 'A#: クラッシュ2',    note: 'a+' },
          { row: 9,  pitchIdx: 9,  name: 'A: ライドベル',     note: 'a' },
          { row: 8,  pitchIdx: 8,  name: 'G#: ライドシンバル', note: 'g+' },
          { row: 7,  pitchIdx: 7,  name: 'G: クラッシュ1',    note: 'g' },
          { row: 6,  pitchIdx: 6,  name: 'F#: オープンHH(長)', note: 'f+' },
          { row: 5,  pitchIdx: 5,  name: 'F: オープンHH(中)', note: 'f' },
          { row: 4,  pitchIdx: 4,  name: 'E: オープンHH(短)', note: 'e' },
          { row: 3,  pitchIdx: 3,  name: 'D#: チキ音(鋭)',    note: 'd+' },
          { row: 2,  pitchIdx: 2,  name: 'D: ペダルHH',       note: 'd' },
          { row: 1,  pitchIdx: 1,  name: 'C#: クローズHH(中)', note: 'c+' },
          { row: 0,  pitchIdx: 0,  name: 'C: クローズHH(短)', note: 'c' }
        ],
        drum3: [
          { row: 11, pitchIdx: 11, name: 'B: エレタム(ハイQ)',    note: 'b' },
          { row: 10, pitchIdx: 10, name: 'A#: エレタム(高)',     note: 'a+' },
          { row: 9,  pitchIdx: 9,  name: 'A: エレタム(中)',      note: 'a' },
          { row: 8,  pitchIdx: 8,  name: 'G#: エレタム(低)',     note: 'g+' },
          { row: 7,  pitchIdx: 7,  name: 'G: 小太鼓・締太鼓(高)', note: 'g' },
          { row: 6,  pitchIdx: 6,  name: 'F#: 小太鼓・締太鼓(低)', note: 'f+' },
          { row: 5,  pitchIdx: 5,  name: 'F: 中太鼓・長胴(高)',   note: 'f' },
          { row: 4,  pitchIdx: 4,  name: 'E: 中太鼓・長胴(中)',   note: 'e' },
          { row: 3,  pitchIdx: 3,  name: 'D#: 中太鼓・長胴(低)',  note: 'd+' },
          { row: 2,  pitchIdx: 2,  name: 'D: 大太鼓・桶胴',      note: 'd' },
          { row: 1,  pitchIdx: 1,  name: 'C#: 大太鼓・宮太鼓',    note: 'c+' },
          { row: 0,  pitchIdx: 0,  name: 'C: 大太鼓・重低音',     note: 'c' }
        ]
      };

      const NOTE_NAMES_12 = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const MML_NAMES_12  = ['c', 'c+', 'd', 'd+', 'e', 'f', 'f+', 'g', 'g+', 'a', 'a+', 'b'];
      const BLACK_SET = new Set([1, 3, 6, 8, 10]);

      // Build 60 melodic rows from O6 B (midi 95) down to O2 C (midi 36)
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
        parts: {
          melody: { waveform: '0', volume: '12', mute: false, notes: [] },
          chord:  { waveform: '2', volume: '9',  mute: false, notes: [] },
          bass:   { waveform: '13', volume: '11', mute: false, notes: [] },
          drum1:  { waveform: '0', volume: '13', mute: false, notes: [] },
          drum2:  { waveform: '0', volume: '11', mute: false, notes: [] },
          drum3:  { waveform: '0', volume: '13', mute: '0' === '1', notes: [] }
        },
        dragInfo: null,
        previewTimer: null,
        playheadRaf: null
      };
      seqState.parts.drum3.mute = false;

      const tempoEl = document.getElementById('mmlSeqTempo');
      const barsEl = document.getElementById('mmlSeqBars');
      const waveEl = document.getElementById('mmlPartWaveform');
      const volEl = document.getElementById('mmlPartVolume');
      const muteEl = document.getElementById('mmlPartMute');
      const rulerEl = document.getElementById('mmlSeqRuler');
      const rowsEl = document.getElementById('mmlSeqRows');
      const playheadEl = document.getElementById('mmlSeqPlayhead');
      const previewCodeEl = document.getElementById('mmlSeqGeneratedPreview');
      const rollWrapEl = document.getElementById('mmlSeqRollWrap');

      function totalSteps() {
        return Math.max(16, (Number(seqState.bars) || 2) * 16);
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
        } catch (e) {}
      }

      function updateBadgesAndControls() {
        Object.keys(PART_DEFS).forEach(pid => {
          const badge = document.getElementById(`badge-${pid}`);
          if (badge) badge.textContent = String(seqState.parts[pid].notes.length);
        });
        document.querySelectorAll('#mmlSeqPartTabs .mml-part-tab').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.part === seqState.activePart);
        });
        const def = PART_DEFS[seqState.activePart];
        const pData = seqState.parts[seqState.activePart];
        waveEl.parentElement.style.display = def.isDrum ? 'none' : 'inline-flex';
        waveEl.value = String(pData.waveform ?? def.defaultWave ?? '0');
        volEl.value = String(pData.volume ?? def.defaultVol ?? '11');
        muteEl.checked = Boolean(pData.mute);
        document.getElementById('mmlPartHintText').textContent = def.isDrum
          ? 'ドラム打ち込み：1マス＝16分音符 / 複数行の同時打ち込みOK'
          : (seqState.activePart === 'chord'
              ? 'コード打ち込み：同じ列に複数音を重ねて和音を作成できます'
              : 'メロディ/ベース打ち込み：クリックで配置・右ドラッグで音の長さを延長');
      }

      function stepLengthToMmlTokens(steps, baseNoteStr) {
        // Decompose 16th-note steps into standard MML lengths tied with &
        const table = [
          { s: 16, tok: '1' },
          { s: 12, tok: '2.' },
          { s: 8,  tok: '2' },
          { s: 6,  tok: '4.' },
          { s: 4,  tok: '4' },
          { s: 3,  tok: '8.' },
          { s: 2,  tok: '8' },
          { s: 1,  tok: '16' }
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
          { s: 8,  tok: 'r2' },
          { s: 6,  tok: 'r4.' },
          { s: 4,  tok: 'r4' },
          { s: 3,  tok: 'r8.' },
          { s: 2,  tok: 'r8' },
          { s: 1,  tok: 'r16' }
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
        if (!pData || pData.mute || !pData.notes.length) return '';

        const stepsMax = totalSteps();
        const notes = pData.notes
          .filter(n => n.step >= 0 && n.step < stepsMax)
          .map(n => ({ ...n, len: Math.max(1, Math.min(stepsMax - n.step, n.len || 1)) }))
          .sort((a, b) => a.step - b.step || a.pitch - b.pitch);

        if (!notes.length) return '';

        const header = def.isDrum
          ? `t${seqState.tempo} @d${def.drumBank} v${pData.volume} o4 l16`
          : `t${seqState.tempo} @w${pData.waveform} v${pData.volume} l16`;

        if (def.isDrum) {
          // Group simultaneous drum hits per step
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

        // Melodic / Chord / Bass
        // Group notes starting at the same step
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
            // Chord bracket with octave shifts inside if needed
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
        const order = ['melody', 'chord', 'bass', 'drum1', 'drum2', 'drum3'];
        const compiled = order.map(compilePartToMml).filter(Boolean);
        const result = compiled.join(' / ');
        previewCodeEl.textContent = result || '(ノートが配置されていません)';
        return result;
      }

      function parseMmlIntoEditor(mmlText) {
        // Reset parts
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
        let maxEndStep = 32;
        const melodicSlots = ['melody', 'chord', 'bass'];
        let melodicIdx = 0;

        tracks.forEach((tr, idx) => {
          const lower = tr.toLowerCase();
          const tMatch = lower.match(/t(\d+)/);
          if (tMatch && idx === 0) detectedTempo = Math.max(40, Math.min(300, Number(tMatch[1]) || 120));

          const dMatch = lower.match(/@d([1-3])/);
          const wMatch = lower.match(/@w?(1[0-5]|[0-9])/);
          const vMatch = lower.match(/v(\d+)/);

          let targetPart = null;
          if (dMatch) {
            targetPart = `drum${dMatch[1]}`;
          } else {
            targetPart = melodicSlots[Math.min(melodicIdx++, melodicSlots.length - 1)];
            if (wMatch) seqState.parts[targetPart].waveform = wMatch[1];
          }
          if (vMatch) {
            seqState.parts[targetPart].volume = String(Math.max(5, Math.min(15, Number(vMatch[1]) || 11)));
          }

          const parsed = parseSingleMmlTrack(tr, waveformName(seqState.parts[targetPart].waveform));
          const secPer16th = (60 / detectedTempo) / 4;
          const isDrum = PART_DEFS[targetPart].isDrum;

          for (const ev of parsed.events) {
            if (!(ev.volume > 0)) continue;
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
        const neededBars = maxEndStep <= 16 ? 1 : maxEndStep <= 32 ? 2 : maxEndStep <= 64 ? 4 : 8;
        seqState.bars = neededBars;
        barsEl.value = String(neededBars);
      }

      function renderRoll() {
        const steps = totalSteps();
        const partId = seqState.activePart;
        const def = PART_DEFS[partId];
        const pData = seqState.parts[partId];

        // 1. Ruler
        let rulerHtml = `<div class="mml-seq-ruler-corner">${def.isDrum ? 'ドラム音色' : '音階 (O2〜O6)'}</div><div class="mml-seq-ruler-cells">`;
        for (let s = 0; s < steps; s++) {
          const isBar = s % 16 === 0;
          const isBeat = s % 4 === 0;
          const label = isBar ? `${Math.floor(s / 16) + 1}小節` : (isBeat ? `${(s % 16) / 4 + 1}` : '');
          rulerHtml += `<div class="mml-ruler-step ${isBar ? 'bar-start' : isBeat ? 'beat-start' : ''}">${label}</div>`;
        }
        rulerHtml += `</div>`;
        rulerEl.innerHTML = rulerHtml;

        // 2. Rows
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
          const keyTitle = def.isDrum ? r.name : r.label;
          let cellsHtml = '';
          for (let s = 0; s < steps; s++) {
            const isBar = s % 16 === 0;
            const isBeat = s % 4 === 0;
            const n = noteMap.get(`${pitchVal}:${s}`);
            let barHtml = '';
            if (n) {
              const wPx = Math.max(24, n.len * 28 - 3);
              const barLabel = def.isDrum ? '●' : r.label;
              barHtml = `<div class="mml-note-bar part-${partId}" data-note-step="${s}" data-note-pitch="${pitchVal}" style="width:${wPx}px;">${barLabel}</div>`;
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
        playheadEl.style.display = 'none';
        if (soundAudioContext && soundAudioContext.state === 'running') {
          try { soundAudioContext.close(); } catch (e) {}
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
        const totalSec = Math.max(parsed.total, (totalSteps() * (60 / seqState.tempo)) / 4);

        for (const ev of parsed.events) {
          if (ev.volume > 0) {
            if (ev.drumBank > 0) {
              playDrumAt(ctx, ev.drumBank, ev.pitchIdx, start + ev.start, 0.26 * (ev.volume / 15));
            } else if (ev.frequency > 0) {
              playToneAt(ctx, ev.frequency, start + ev.start, ev.duration, 0.15, ev.waveform || getInstrumentDef(0), 0.22 * (ev.volume / 15));
            }
          }
        }

        const secPerStep = (60 / seqState.tempo) / 4;
        const stepsMax = totalSteps();
        playheadEl.style.display = 'block';
        const tick = () => {
          if (!soundAudioContext) return;
          const elapsed = soundAudioContext.currentTime - start;
          const curStep = elapsed / secPerStep;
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

      // Grid mouse interactions (add, drag-extend, click-delete)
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
        if (noteBar) {
          e.stopPropagation();
          const st = Number(noteBar.dataset.noteStep);
          const pt = Number(noteBar.dataset.notePitch);
          const pData = seqState.parts[seqState.activePart];
          pData.notes = pData.notes.filter(n => !(n.step === st && n.pitch === pt));
          renderRoll();
          return;
        }

        const cell = e.target.closest('.mml-seq-cell');
        if (!cell) return;
        const step = Number(cell.dataset.step);
        const pitch = Number(cell.dataset.pitch);
        const def = PART_DEFS[seqState.activePart];
        const pData = seqState.parts[seqState.activePart];

        // Remove overlapping note on same pitch if any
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
      });

      window.addEventListener('mousemove', e => {
        if (!seqState.dragInfo) return;
        const rect = rowsEl.getBoundingClientRect();
        const x = e.clientX - rect.left - 138;
        const hoverStep = Math.max(seqState.dragInfo.startStep, Math.min(totalSteps() - 1, Math.floor(x / 28)));
        const newLen = Math.max(1, hoverStep - seqState.dragInfo.startStep + 1);
        if (seqState.dragInfo.note.len !== newLen) {
          seqState.dragInfo.note.len = newLen;
          renderRoll();
        }
      });

      window.addEventListener('mouseup', () => {
        seqState.dragInfo = null;
      });

      // Part tab switching
      document.getElementById('mmlSeqPartTabs').addEventListener('click', e => {
        const btn = e.target.closest('.mml-part-tab');
        if (!btn) return;
        seqState.activePart = btn.dataset.part;
        renderRoll();
      });

      tempoEl.addEventListener('change', () => {
        seqState.tempo = Math.max(40, Math.min(300, Number(tempoEl.value) || 120));
        tempoEl.value = String(seqState.tempo);
        compileAllMml();
      });

      barsEl.addEventListener('change', () => {
        seqState.bars = Number(barsEl.value) || 2;
        renderRoll();
      });

      waveEl.addEventListener('change', () => {
        seqState.parts[seqState.activePart].waveform = waveEl.value;
        compileAllMml();
      });

      volEl.addEventListener('change', () => {
        seqState.parts[seqState.activePart].volume = volEl.value;
        compileAllMml();
      });

      muteEl.addEventListener('change', () => {
        seqState.parts[seqState.activePart].mute = muteEl.checked;
        compileAllMml();
      });

      document.getElementById('btnMmlSeqPlay').addEventListener('click', playEditorPreview);
      document.getElementById('btnMmlSeqStop').addEventListener('click', stopEditorPreview);

      document.getElementById('btnMmlSeqClearPart').addEventListener('click', () => {
        seqState.parts[seqState.activePart].notes = [];
        renderRoll();
      });

      document.getElementById('btnMmlSeqClearAll').addEventListener('click', () => {
        Object.keys(PART_DEFS).forEach(pid => { seqState.parts[pid].notes = []; });
        renderRoll();
      });

      document.getElementById('btnMmlSeqSample').addEventListener('click', () => {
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

      // Delegate click on "🎹 MMLエディタ" button inside any play block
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
        parseMmlIntoEditor(blk.mml || '');
        if (!blk.mml && blk.waveform != null) {
          seqState.parts.melody.waveform = String(blk.waveform);
        }
        modalEl.style.display = 'flex';
        renderRoll();
        // Scroll melodic roll to middle C4 (row index ~35)
        setTimeout(() => {
          rollWrapEl.scrollTop = 26 * 22;
        }, 10);
      });
    })();
