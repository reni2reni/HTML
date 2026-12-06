// ブロックツリー操作
    // 3. Tree Manipulation Helpers
    // =========================================================
    function makeBlock(type) {
      const blk = {
        id: idCounter++,
        type,
        collapsed: false,
        ...(DEFAULTS[type] ? structuredClone(DEFAULTS[type]) : {})
      };
      if (CONTAINER_TYPES.has(type)) blk.body = [];
      if (type === 'sprite_register') { const slot = makeBlock('sprite_slot'); slot.slot = '0'; blk.body = [slot]; }
      if (type === 'bg_register') { const slot = makeBlock('bg_slot'); slot.slot = '0'; blk.body = [slot]; }
      if (type === 'if' || type === 'event_if' || type === 'select') blk.elseBody = [];
      if (type === 'select') {
        blk.cases = [
          { id: idCounter++, value: '1', body: [] },
          { id: idCounter++, value: '2', body: [] }
        ];
      }
      return blk;
    }

    function reindexTreeIds(list) {
      if (!Array.isArray(list)) return;
      for (const b of list) {
        if (typeof b.id !== 'number') b.id = idCounter++;
        else if (b.id >= idCounter) idCounter = b.id + 1;
        if (Array.isArray(b.cases)) {
          for (const c of b.cases) {
            if (typeof c.id !== 'number') c.id = idCounter++;
            else if (c.id >= idCounter) idCounter = c.id + 1;
            reindexTreeIds(c.body);
          }
        }
        reindexTreeIds(b.body);
        reindexTreeIds(b.elseBody);
      }
    }

    function countBlocks(list) {
      if (!Array.isArray(list)) return 0;
      return list.reduce((acc, b) => {
        const caseSum = Array.isArray(b.cases)
          ? b.cases.reduce((s, c) => s + countBlocks(c.body || []), 0)
          : 0;
        return acc + 1 + countBlocks(b.body) + countBlocks(b.elseBody) + caseSum;
      }, 0);
    }

    function findBlock(list, id) {
      if (!Array.isArray(list)) return null;
      for (const b of list) {
        if (b.id === id) return b;
        const r1 = findBlock(b.body, id);
        if (r1) return r1;
        const r2 = findBlock(b.elseBody, id);
        if (r2) return r2;
        if (Array.isArray(b.cases)) {
          for (const c of b.cases) {
            const rc = findBlock(c.body, id);
            if (rc) return rc;
          }
        }
      }
      return null;
    }

    function findOwnerList(list, id) {
      if (!Array.isArray(list)) return null;
      for (const b of list) {
        if (b.id === id) return list;
        const r1 = findOwnerList(b.body, id);
        if (r1) return r1;
        const r2 = findOwnerList(b.elseBody, id);
        if (r2) return r2;
        if (Array.isArray(b.cases)) {
          for (const c of b.cases) {
            const rc = findOwnerList(c.body, id);
            if (rc) return rc;
          }
        }
      }
      return null;
    }

    function deleteFromList(list, id) {
      if (!Array.isArray(list)) return false;
      for (let i = 0; i < list.length; i++) {
        if (list[i].id === id) {
          list.splice(i, 1);
          return true;
        }
        if (deleteFromList(list[i].body, id)) return true;
        if (deleteFromList(list[i].elseBody, id)) return true;
        if (Array.isArray(list[i].cases)) {
          for (const c of list[i].cases) {
            if (deleteFromList(c.body, id)) return true;
          }
        }
      }
      return false;
    }

    function deleteBlockById(id) {
      return deleteFromList(program, id) || deleteFromList(subroutines, id);
    }

    function containsId(parentBlock, targetId) {
      if (!parentBlock) return false;
      if (parentBlock.id === targetId) return true;
      if (Array.isArray(parentBlock.body) && parentBlock.body.some(ch => containsId(ch, targetId))) return true;
      if (Array.isArray(parentBlock.elseBody) && parentBlock.elseBody.some(ch => containsId(ch, targetId))) return true;
      if (Array.isArray(parentBlock.cases) && parentBlock.cases.some(c => (c.body || []).some(ch => containsId(ch, targetId)))) return true;
      return false;
    }

    // =========================================================
