// ドラッグ＆ドロップ
    // 6. Drag & Drop with Real-Time Insertion Navigation
    // =========================================================
    let dragCtx = { active: false, from: null, type: null, id: null, label: '' };
    let dropPlan = { ok: false, list: null, index: 0, expandTarget: null, msg: '' };

    function beginPaletteDrag(e, type, label) {
      dragCtx = { active: true, from: 'palette', type, id: null, label };
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', type);
      dragGhostEl.textContent = label;
      dragGhostEl.style.display = 'block';
    }

    function beginWorkspaceDrag(e, id, label) {
      const root = wsMode === 'main' ? program : subroutines;
      const blk = findBlock(root, id);
      if (!blk) return;
      dragCtx = { active: true, from: 'workspace', type: blk.type, id, label };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));
      const el = wsBodyEl.querySelector(`.block-node[data-id="${id}"]`);
      if (el) el.classList.add('dragging-source');
      dragGhostEl.textContent = label;
      dragGhostEl.style.display = 'block';
    }

    function clearNavIndicators() {
      wsBodyEl.querySelectorAll('.insert-line, .nav-banner').forEach(el => el.remove());
      wsBodyEl.querySelectorAll('.drop-active, .collapsed-drop-target').forEach(el => {
        el.classList.remove('drop-active', 'collapsed-drop-target');
      });
    }

    function finishDrag() {
      dragCtx = { active: false, from: null, type: null, id: null, label: '' };
      dropPlan = { ok: false, list: null, index: 0, expandTarget: null, msg: '' };
      dragGhostEl.style.display = 'none';
      wsBodyEl.querySelectorAll('.dragging-source').forEach(el => el.classList.remove('dragging-source'));
      clearNavIndicators();
    }

    function formatContainerName(parentBlk, slot, caseId) {
      if (!parentBlk) {
        return wsMode === 'main' ? 'メインプログラム一覧' : 'サブルーチン定義一覧';
      }
      if (parentBlk.type === 'rule_start') return '▶ ルール：起動時 の中';
      if (parentBlk.type === 'rule_event') return `⚡ ルール：イベント (${parentBlk.targetName}) の中`;
      if (parentBlk.type === 'sub') return `🧩 SUB ${parentBlk.name} の中`;
      if (parentBlk.type === 'if') {
        const branch = slot === 'elseBody' ? 'ELSE' : 'THEN';
        return `IF ${parentBlk.leftExpr} ${parentBlk.op} ${parentBlk.rightExpr} → ${branch} の中`;
      }
      if (parentBlk.type === 'for') return `FOR ${parentBlk.variable} (${parentBlk.start}→${parentBlk.end}) の中`;
      if (parentBlk.type === 'while') return `WHILE (${parentBlk.cond}) の中`;
      if (parentBlk.type === 'loop_count') return `LOOP (${parentBlk.count}回) の中`;
      if (parentBlk.type === 'select') {
        if (slot === 'case' && caseId != null) {
          const cObj = (parentBlk.cases || []).find(c => c.id === caseId);
          return `SELECT (${parentBlk.expr}) → CASE (${cObj ? cObj.value : ''}) の中`;
        }
        return `SELECT (${parentBlk.expr}) → ELSE の中`;
      }
      return 'ブロック内';
    }

    function findInsertIndex(containerEl, clientY) {
      const directNodes = Array.from(containerEl.querySelectorAll(':scope > .block-node')).filter(
        el => Number(el.dataset.id) !== dragCtx.id
      );
      let idx = directNodes.length;
      let beforeEl = null;
      for (let i = 0; i < directNodes.length; i++) {
        const rect = directNodes[i].getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        if (clientY < mid) {
          idx = i;
          beforeEl = directNodes[i];
          break;
        }
      }
      return { idx, beforeEl };
    }

    document.addEventListener('dragover', e => {
      if (!dragCtx.active) return;
      dragGhostEl.style.left = e.clientX + 'px';
      dragGhostEl.style.top = e.clientY + 'px';
    });

    wsBodyEl.addEventListener('dragover', e => {
      if (!dragCtx.active) return;
      e.preventDefault();
      clearNavIndicators();

      const root = wsMode === 'main' ? program : subroutines;
      const draggedObj = dragCtx.from === 'workspace' ? findBlock(root, dragCtx.id) : null;
      const isRootOnly = ROOT_TYPES.has(dragCtx.type);

      if (!isRootOnly) {
        const collapsedEls = Array.from(wsBodyEl.querySelectorAll('.block-node.collapsed'));
        let hitCollapsed = null;
        for (const el of collapsedEls) {
          const cid = Number(el.dataset.id);
          if (cid === dragCtx.id) continue;
          const bObj = findBlock(root, cid);
          if (!bObj || !CONTAINER_TYPES.has(bObj.type)) continue;
          if (draggedObj && containsId(draggedObj, cid)) continue;
          const r = el.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
            hitCollapsed = { el, bObj };
          }
        }
        if (hitCollapsed) {
          hitCollapsed.el.classList.add('collapsed-drop-target');
          const targetBlk = hitCollapsed.bObj;
          let targetList = targetBlk.body;
          let slotName = 'body';
          let cId = null;
          if (targetBlk.type === 'select') {
            if (!Array.isArray(targetBlk.cases) || targetBlk.cases.length === 0) {
              targetBlk.cases = [{ id: idCounter++, value: '1', body: [] }];
            }
            targetList = targetBlk.cases[0].body;
            slotName = 'case';
            cId = targetBlk.cases[0].id;
          }
          const desc = formatContainerName(targetBlk, slotName, cId);
          const msg = `↳ 折りたたみ「${desc}」に挿入（自動展開）`;
          dropPlan = { ok: true, list: targetList, index: targetList.length, expandTarget: targetBlk, msg };

          const banner = document.createElement('div');
          banner.className = 'nav-banner';
          banner.textContent = `📍 ${msg}`;
          wsBodyEl.prepend(banner);
          dragGhostEl.textContent = `${dragCtx.label} ${msg}`;
          return;
        }
      }

      let deepZone = null;
      if (!isRootOnly) {
        const zones = Array.from(wsBodyEl.querySelectorAll('.nested-dropzone'));
        let minArea = Infinity;
        for (const z of zones) {
          const pId = Number(z.dataset.parentId);
          if (pId === dragCtx.id) continue;
          if (draggedObj && containsId(draggedObj, pId)) continue;
          const r = z.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
            const area = r.width * r.height;
            if (area <= minArea) {
              minArea = area;
              deepZone = z;
            }
          }
        }
      }

      let containerEl = wsBodyEl;
      let targetList = root;
      let parentBlk = null;
      let slot = 'body';
      let caseId = null;

      if (deepZone) {
        const pId = Number(deepZone.dataset.parentId);
        slot = deepZone.dataset.slot || 'body';
        parentBlk = findBlock(root, pId);
        if (!parentBlk) return;
        if (slot === 'case') {
          caseId = Number(deepZone.dataset.caseId);
          const cObj = (parentBlk.cases || []).find(c => c.id === caseId);
          if (!cObj) return;
          targetList = cObj.body;
        } else {
          targetList = parentBlk[slot];
        }
        containerEl = deepZone;
        deepZone.classList.add('drop-active');
      } else if (!isRootOnly && root.length > 0) {
        const warn = document.createElement('div');
        warn.className = 'nav-banner warn';
        warn.textContent = wsMode === 'main'
          ? '⚠️ 通常ブロックは「▶ ルール：起動時」または「⚡ ルール：イベント発生時」の中へドロップしてください'
          : '⚠️ サブルーチン内ブロックは「🧩 SUB サブルーチン定義」の中へドロップしてください';
        wsBodyEl.prepend(warn);
        dropPlan = { ok: false, list: null, index: 0, expandTarget: null, msg: '枠外' };
        dragGhostEl.textContent = `${dragCtx.label}（枠内へ）`;
        return;
      }

      const { idx, beforeEl } = findInsertIndex(containerEl, e.clientY);
      const desc = formatContainerName(parentBlk, slot, caseId);
      const orderStr = idx === 0 ? '先頭（1番目）' : `${idx + 1}番目`;
      const msg = `↳ 「${desc}」の ${orderStr} に挿入`;

      dropPlan = { ok: true, list: targetList, index: idx, expandTarget: null, msg };

      const line = document.createElement('div');
      line.className = 'insert-line';
      const tag = document.createElement('span');
      tag.className = 'insert-tag';
      tag.textContent = msg;
      line.appendChild(tag);

      if (beforeEl) containerEl.insertBefore(line, beforeEl);
      else containerEl.appendChild(line);

      const banner = document.createElement('div');
      banner.className = 'nav-banner';
      banner.textContent = `📍 ${msg}`;
      wsBodyEl.prepend(banner);
      dragGhostEl.textContent = `${dragCtx.label} ${msg}`;
    });

    wsBodyEl.addEventListener('dragleave', e => {
      if (!wsBodyEl.contains(e.relatedTarget)) {
        clearNavIndicators();
      }
    });

    wsBodyEl.addEventListener('drop', e => {
      e.preventDefault();
      e.stopPropagation();
      if (!dragCtx.active) return;

      const root = wsMode === 'main' ? program : subroutines;
      let targetList = dropPlan.list;
      let insertAt = dropPlan.index;
      const expandBlk = dropPlan.expandTarget;

      if (!dropPlan.ok && root.length === 0 && !ROOT_TYPES.has(dragCtx.type)) {
        const autoParent = makeBlock(wsMode === 'main' ? 'rule_start' : 'sub');
        mutateWithUndo(() => {
          root.push(autoParent);
          const item = dragCtx.from === 'palette' ? makeBlock(dragCtx.type) : findBlock(root, dragCtx.id);
          if (dragCtx.from === 'workspace') deleteBlockById(dragCtx.id);
          if (item) autoParent.body.push(item);
        });
        finishDrag();
        syncStripRowHeights();
        renderAll();
        return;
      }

      if (!dropPlan.ok || !Array.isArray(targetList)) {
        finishDrag();
        return;
      }

      mutateWithUndo(() => {
        let movedOrNew = null;
        if (dragCtx.from === 'palette') {
          movedOrNew = makeBlock(dragCtx.type);
        } else {
          movedOrNew = findBlock(root, dragCtx.id);
          if (!movedOrNew) return;
          const oldList = findOwnerList(root, dragCtx.id);
          const oldIdx = oldList ? oldList.indexOf(movedOrNew) : -1;
          deleteBlockById(dragCtx.id);
          if (oldList === targetList && oldIdx !== -1 && oldIdx < insertAt) {
            insertAt = Math.max(0, insertAt - 1);
          }
        }
        if (expandBlk) expandBlk.collapsed = false;
        const safeIndex = Math.max(0, Math.min(insertAt, targetList.length));
        targetList.splice(safeIndex, 0, movedOrNew);
      });

      finishDrag();
      syncStripRowHeights();
      renderAll();
    });

    // =========================================================
