// 命令パレット描画
    // 5. Left Palette Rendering & Math Template Insertion
    // =========================================================
    function insertTemplateIntoFocused(tpl) {
      if (focusedTextInput && document.body.contains(focusedTextInput)) {
        const el = focusedTextInput;
        const s = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
        const e = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
        if (editStartSnapshot === null) {
          editStartSnapshot = snapshotState();
        }
        el.value = el.value.slice(0, s) + tpl + el.value.slice(e);
        const pos = s + tpl.length;
        el.focus();
        if (typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(pos, pos);
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }

      const helper = document.createElement('textarea');
      helper.value = tpl;
      helper.style.position = 'fixed';
      helper.style.left = '-9999px';
      document.body.appendChild(helper);
      helper.select();
      try {
        document.execCommand('copy');
      } catch {
      }
      document.body.removeChild(helper);
    }

    function renderPalette() {
      paletteListEl.innerHTML = '';
      for (const cat of CATEGORIES) {
        const isOpen = openCatId === cat.id;
        const wrap = document.createElement('div');
        wrap.className = 'acc-item';

        const trig = document.createElement('button');
        trig.type = 'button';
        trig.className = 'acc-trigger' + (isOpen ? ' open' : '');
        const catTitle = currentLang === 'en' ? (CAT_TITLES_EN[cat.id] || cat.title) : cat.title;
        trig.innerHTML = `<span>${esc(catTitle)}</span><span>${isOpen ? '▾' : '▸'}</span>`;
        trig.addEventListener('click', () => {
          openCatId = isOpen ? null : cat.id;
          renderPalette();
        });
        wrap.appendChild(trig);

        if (isOpen) {
          const body = document.createElement('div');
          body.className = 'acc-content';

          if (cat.isMath) {
            const grid = document.createElement('div');
            grid.className = 'math-grid';
            for (const fn of cat.items) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'math-fn-btn';
              const fnDesc = currentLang === 'en' ? (MATH_DESC_EN[fn.sig] || fn.desc) : fn.desc;
              btn.title = `${fn.sig} : ${fnDesc}`;
              btn.innerHTML = `<span class="fn-sig">${esc(fn.sig)}</span><span class="fn-meta">${esc(fnDesc)}</span>`;
              btn.addEventListener('click', () => insertTemplateIntoFocused(fn.insert));
              grid.appendChild(btn);
            }
            body.appendChild(grid);
          } else {
            for (const item of cat.blocks) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'pal-block-btn';
              btn.draggable = true;
              const pName = currentLang === 'en' && PALETTE_EN[item.type] ? PALETTE_EN[item.type].name : item.name;
              const pDesc = currentLang === 'en' && PALETTE_EN[item.type] ? PALETTE_EN[item.type].desc : item.desc;
              btn.innerHTML = `
                <span class="pal-icon">${item.icon}</span>
                <div>
                  <div class="pal-title">${esc(pName)}</div>
                  <small>${esc(pDesc)}</small>
                </div>
              `;
              btn.addEventListener('click', e => {
                e.preventDefault();
              });
              btn.addEventListener('dragstart', e => beginPaletteDrag(e, item.type, pName));
              btn.addEventListener('dragend', finishDrag);
              body.appendChild(btn);
            }
            if (cat.funcs) {
              const head = document.createElement('div');
              head.style.cssText = 'font-size:11.5px;color:var(--text-muted);font-weight:700;margin:6px 0 2px 2px;';
              head.textContent = '文字列関数';
              body.appendChild(head);

              const grid = document.createElement('div');
              grid.className = 'math-grid';
              for (const fn of cat.funcs) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'math-fn-btn';
                btn.title = `${fn.sig} : ${fn.desc}`;
                btn.innerHTML = `<span class="fn-sig">${esc(fn.sig)}</span><span class="fn-meta">${esc(fn.desc)}</span>`;
                btn.addEventListener('click', () => insertTemplateIntoFocused(fn.insert));
                grid.appendChild(btn);
              }
              body.appendChild(grid);
            }
          }
          wrap.appendChild(body);
        }
        paletteListEl.appendChild(wrap);
      }
    }

    function addBlockFromPaletteClick(type) {
      
    }

    // =========================================================
