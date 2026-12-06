// ツールバー・ショートカット・画面制御
        // 9. Toolbar, Shortcuts, Resize & Sample Program
        // =========================================================
        btnRun.addEventListener('click', () => {
          setExecutionPanelVisible(true);
          runProgram();
        });

        btnStop.addEventListener('click', () => {
          gamepadEventsArmed = false;
          runSessionId++;
          cancelAllSleeps();
          stopScreenRefresh();
          activeDrawCtx = ctx;
          btnStop.disabled = true;
          execStatusEl.textContent = t('statusStopped');
        });

        document.getElementById('btnClearScreen').addEventListener('click', () => {
          clearScreenOnly();
          clearUiStripsAndOverlay();
        });

        btnUndo.addEventListener('click', doUndo);
        btnRedo.addEventListener('click', doRedo);

        document.addEventListener('keydown', e => {
          if (!(e.ctrlKey || e.metaKey)) return;
          const k = e.key.toLowerCase();
          const chrModal = document.getElementById('bbSpriteCharEditorModal');
          if (chrModal && chrModal.style.display === 'flex') {
            if (k === 'z' && !e.shiftKey) {
              e.preventDefault();
              e.stopPropagation();
              bbChrUndo();
              return;
            } else if ((k === 'z' && e.shiftKey) || k === 'y') {
              e.preventDefault();
              e.stopPropagation();
              bbChrRedo();
              return;
            }
          }
          if (k === 'z' && !e.shiftKey) {
            e.preventDefault();
            doUndo();
          } else if ((k === 'z' && e.shiftKey) || k === 'y') {
            e.preventDefault();
            doRedo();
          }
        });

        tabMain.addEventListener('click', () => {
          if (basicViewMode) toggleBasicView();
          wsMode = 'main';
          renderAll();
        });

        tabSub.addEventListener('click', () => {
          if (basicViewMode) toggleBasicView();
          wsMode = 'sub';
          renderAll();
        });

        btnToggleAllSummary.addEventListener('click', () => {
          const nextFlag = !allCollapsed();
          if (wsMode === 'main') {
            setupCollapsed = nextFlag;
            setAllCollapsed(program, nextFlag);
          } else {
            setAllCollapsed(subroutines, nextFlag);
          }
          renderAll();
        });

        document.getElementById('btnReset').addEventListener('click', () => {
          if (!window.confirm('現在の編集内容を全消去します。ストレージに保存済みの過去のプログラムは残ります。よろしいですか？')) return;
          runSessionId++;
          cancelAllSleeps();
          mutateWithUndo(() => {
            setupVars = [];
            program = [];
            subroutines = [];
          });
          activeProgramId = null;
          try { localStorage.removeItem(LAST_PROGRAM_KEY); localStorage.removeItem(ACTIVE_PROGRAM_KEY); localStorage.removeItem('blockbasic.lastProgram.v1'); } catch (e) {}
          clearScreenOnly();
          clearUiStripsAndOverlay();
          renderAll();
        });

        window.addEventListener('resize', () => {
          relayoutStrip(topUiStripEl, stripPlacements.top);
          relayoutStrip(bottomUiStripEl, stripPlacements.bottom);
        });

        function initDefaultDemo() {
          const rStart = makeBlock('rule_start');
          const bBtn = makeBlock('button');
          bBtn.label = '再描画';
          bBtn.eventName = 'redrawEv';
          bBtn.placement = 'top';
          bBtn.row = '1';
          bBtn.align = 'left';
          bBtn.width = '90';

          const bRad = makeBlock('radio');
          bRad.groupName = 'modeGrp';
          bRad.options = '円,四角,波';
          bRad.optionValues = '1,2,3';
          bRad.variable = 'shapeMode';
          bRad.eventName = 'redrawEv';
          bRad.placement = 'top';
          bRad.row = '1';
          bRad.align = 'right';
          bRad.width = '150';

          const bChk = makeBlock('checkbox');
          bChk.label = '塗りつぶし';
          bChk.variable = 'fillMode';
          bChk.checkedVal = '1';
          bChk.uncheckedVal = '0';
          bChk.defaultChecked = true;
          bChk.eventName = 'redrawEv';
          bChk.placement = 'bottom';
          bChk.row = '1';
          bChk.align = 'left';
          bChk.width = '110';

          const bSld = makeBlock('slider');
          bSld.variable = 'val';
          bSld.min = '10';
          bSld.max = '120';
          bSld.step = '5';
          bSld.initialVal = '55';
          bSld.eventName = 'redrawEv';
          bSld.placement = 'bottom';
          bSld.row = '1';
          bSld.align = 'right';
          bSld.width = '160';

          const bCall = makeBlock('gosub');
          bCall.target = 'renderScene';
          rStart.body.push(bBtn, bRad, bChk, bSld, bCall);

          const rEv = makeBlock('rule_event');
          rEv.eventType = 'any';
          rEv.targetName = 'redrawEv';
          const evCall = makeBlock('gosub');
          evCall.target = 'renderScene';
          rEv.body.push(evCall);

          program = [rStart, rEv];

          const subScene = makeBlock('sub');
          subScene.name = 'renderScene';
          const cls = makeBlock('clear');
          const prt = makeBlock('print');
          prt.text = '図形={shapeMode} / 半径={val} / 塗={fillMode}';
          prt.x = '30';
          prt.y = '52';
          prt.size = '24';

          const sel = makeBlock('select');
          sel.expr = 'shapeMode';
          sel.cases = [
            { id: idCounter++, value: '1', body: [] },
            { id: idCounter++, value: '2', body: [] },
            { id: idCounter++, value: '3', body: [] }
          ];

          const c1 = makeBlock('circle');
          c1.x = '400';
          c1.y = '320';
          c1.r = 'val + 20';
          c1.colorMode = 'rgb';
          c1.cr = 'clamp(val * 2, 0, 255)';
          c1.cg = '120';
          c1.cb = '220';
          sel.cases[0].body.push(c1);

          const r1 = makeBlock('rect');
          r1.x = '400 - (val + 30)';
          r1.y = '320 - (val + 20)';
          r1.w = '(val + 30) * 2';
          r1.h = '(val + 20) * 2';
          r1.color = '#3b82f6';
          sel.cases[1].body.push(r1);

          const lp = makeBlock('loop_count');
          lp.count = '12';
          const incN = makeBlock('let');
          incN.variable = 'n';
          incN.value = 'n + 1';
          const pt = makeBlock('point');
          pt.x = '120 + n * 48';
          pt.y = '320 + sin(n * 0.8) * val';
          pt.size = '10';
          pt.color = '#ec4899';
          lp.body.push(incN, pt);
          sel.cases[2].body.push(lp);

          const resetN = makeBlock('let');
          resetN.variable = 'n';
          resetN.value = '0';

          subScene.body.push(cls, prt, resetN, sel);
          subroutines = [subScene];
        }

        const settingsMenu = document.querySelector('.settings-menu');
        const settingsDropdown = document.querySelector('.settings-dropdown');

        settingsDropdown.addEventListener('click', e => {
          if (e.target.closest('button')) {
            settingsMenu.open = false;
          }
        });

        document.addEventListener('click', e => {
          if (!settingsMenu.contains(e.target)) {
            settingsMenu.open = false;
          }
        });

        document.addEventListener('keydown', e => {
          if (e.key === 'Escape') {
            settingsMenu.open = false;
          }
        });

        document.getElementById('btnStorage').addEventListener('click', openStorageModal);
        document.getElementById('btnStorageClose').addEventListener('click', () => { document.getElementById('storageModal').style.display = 'none'; });
        document.getElementById('btnBulkBackup').addEventListener('click', () => { document.getElementById('backupModal').style.display = 'flex'; });
        document.getElementById('btnBackupCancel').addEventListener('click', () => { document.getElementById('backupModal').style.display = 'none'; });
        document.getElementById('btnBackupExport').addEventListener('click', () => { exportProgramBackup(); document.getElementById('backupModal').style.display = 'none'; });
        document.getElementById('btnBackupImport').addEventListener('click', () => { document.getElementById('backupModal').style.display = 'none'; document.getElementById('backupFileInput').click(); });
        document.getElementById('backupFileInput').addEventListener('change', e => {
          const file = e.target.files?.[0]; if (file) importProgramBackup(file); e.target.value = '';
        });

        document.getElementById('btnLanguage').addEventListener('click', () => {
          currentLang = currentLang === 'ja' ? 'en' : 'ja';
          try {
            localStorage.setItem('Block_basic_lang', currentLang);
          } catch (e) { }
          applyStaticTranslations();
          renderPalette();
          renderAll();
        });

        function applyHalfWidthInputAttrs(rootEl = document) {
          const targets = rootEl.querySelectorAll('input[type="text"], textarea');
          targets.forEach(el => {
            if (!el.hasAttribute('inputmode')) el.setAttribute('inputmode', 'url');
            if (!el.hasAttribute('autocapitalize')) el.setAttribute('autocapitalize', 'none');
            if (!el.hasAttribute('spellcheck')) el.setAttribute('spellcheck', 'false');
          });
        }

        function installHalfWidthInputAttrs() {
          applyHalfWidthInputAttrs(document);
          const obs = new MutationObserver(mutations => {
            for (const m of mutations) {
              for (const node of m.addedNodes) {
                if (node.nodeType === 1) {
                  applyHalfWidthInputAttrs(node);
                }
              }
            }
          });
          obs.observe(document.body, { childList: true, subtree: true });
        }

        // =========================================================
