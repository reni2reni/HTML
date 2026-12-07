// 数式評価・安全な式パーサー
    // 4. Safe Math & Expression Evaluator
    // =========================================================
    // BMPから抽出した256色パレット（インデックス0〜255）
    const BMP_PALETTE = [
      "#000000", "#000000", "#5FC000", "#80FF80", "#FFFF00", "#FFFFBF", "#0100FF", "#007FFF", "#00FFFF", "#FF0000", "#FF4040", "#F97291", "#FF40FF", "#C000C0", "#A9A9A9", "#FEFEFE", "#010101", "#111111", "#222222", "#333333", "#444444", "#555555", "#666666", "#777777", "#878787", "#989898", "#A9A9A9", "#BABABA", "#CBCBCB", "#DCDCDC", "#EDEDED", "#FEFEFE", "#EEDFDA", "#F0CDBD", "#F2BBA0", "#F4A883", "#EBB0AA", "#E99B93", "#E7867C", "#E47165", "#FFE7E5", "#D5A8A7", "#AB6969", "#812A2A", "#CF798A", "#B75467", "#9E2E44", "#850820", "#F3948A", "#E9636A", "#DF324A", "#D50129", "#F97291", "#C34C63", "#8D2635", "#560007", "#EA6E67", "#E04744", "#D62020", "#AB0219", "#FF0039", "#F5030F", "#810309", "#4E000F", "#FFBFBF", "#FF8080", "#FF4040", "#FF0000", "#C80000", "#900000", "#580000", "#200000", "#FFCFBF", "#FFA080", "#FF7040", "#FF4000", "#C03000", "#8B2300", "#561600", "#200800", "#FFDFBF", "#FFBF80", "#FF9F40", "#FF7F00", "#C05F00", "#8B4500", "#562A00", "#200F00", "#FFEFBF", "#FFE080", "#FFD040", "#FFC000", "#C09000", "#8B6800", "#564000", "#201800", "#FFFFBF", "#FFFF80", "#FFFF40", "#FFFF00", "#C0C000", "#8B8B00", "#565600", "#202000", "#EFFFBF", "#E0FF80", "#D0FF40", "#C0FF00", "#90C000", "#688B00", "#405600", "#182000", "#DFFFBF", "#BFFF80", "#9FFF40", "#7FFF00", "#5FC000", "#458B00", "#2A5600", "#0F2000", "#CFFFBF", "#A0FF80", "#70FF40", "#40FF00", "#30C000", "#258B00", "#1A5600", "#082000", "#BFFFBF", "#80FF80", "#40FF40", "#00FF00", "#00C000", "#008B00", "#005600", "#002000", "#BFFFBF", "#80FFA0", "#40FF70", "#00FF40", "#00C030", "#008B23", "#005616", "#002008", "#BFFFD7", "#80FFBF", "#40FF9F", "#00FF7F", "#00C05F", "#008B45", "#00562A", "#00200F", "#BFFFEF", "#80FFF0", "#40FFD0", "#00FFC0", "#00C090", "#008B68", "#005640", "#002018", "#BFFFFF", "#80FFF0", "#40FFFF", "#00FFFF", "#00C0C0", "#008B8B", "#005656", "#002020", "#BFEFFF", "#80DFFF", "#40CFFF", "#00BFFF", "#008FC0", "#00688B", "#004056", "#001820", "#BFEFFF", "#80B0FF", "#409FFF", "#007FFF", "#005FC0", "#00458B", "#002A56", "#000F20", "#BFBFFF", "#80B0FF", "#4070FF", "#0040FF", "#0030C0", "#00238B", "#001656", "#000820", "#BFBFFF", "#8080FF", "#4140FF", "#0100FF", "#0000C0", "#00008B", "#000056", "#000020", "#BFBFFF", "#A080FF", "#7040FF", "#4000FF", "#3000C0", "#23008B", "#160056", "#080020", "#D7BFFF", "#BF80FF", "#9F40FF", "#7F00FF", "#5F00C0", "#45008B", "#2A0056", "#0F0020", "#EFBFFF", "#F080FF", "#D040FF", "#C000FF", "#9000C0", "#68008B", "#400056", "#180020", "#FFBFFF", "#F080FF", "#FF40FF", "#FF00FF", "#C000C0", "#8B008B", "#560056", "#200020", "#FFBFEF", "#FF80DF", "#FF40CF", "#FF00BF", "#C0008F", "#8B0067", "#56003F", "#200017", "#FFBFD7", "#FF80BF", "#FF409F", "#FF007F", "#C0005F", "#8B0045", "#56002A", "#20000F", "#FFBFBF", "#FF80A0", "#FF4070", "#FF0040", "#C00030", "#8B0023", "#560016", "#000000"
    ];

    function palette256Rgb(index) {
      const n = Math.max(0, Math.min(255, Math.round(Number(index) || 0)));
      const hex = BMP_PALETTE[n];
      return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    }

    function palette256Color(index) {
      const [r, g, b] = palette256Rgb(index);
      return `rgb(${r}, ${g}, ${b})`;
    }

    const MATH_LIBRARY = {
      PAL: index => {
        const [r, g, b] = palette256Rgb(index);
        return (r << 16) | (g << 8) | b;
      },
      abs: x => Math.abs(x),
      floor: x => Math.floor(x),
      ceil: x => Math.ceil(x),
      round: x => Math.round(x),
      trunc: x => Math.trunc(x),
      sign: x => Math.sign(x),
      min: (...a) => (a.length ? Math.min(...a) : 0),
      max: (...a) => (a.length ? Math.max(...a) : 0),
      clamp: (x, lo, hi) => Math.min(Math.max(x, lo), hi),
      sqrt: x => Math.sqrt(x),
      pow: (x, y) => Math.pow(x, y),
      sin: x => Math.sin(x),
      cos: x => Math.cos(x),
      tan: x => Math.tan(x),
      atan2: (y, x) => Math.atan2(y, x),
      rad: d => (d * Math.PI) / 180,
      deg: r => (r * 180) / Math.PI,
      rand: () => Math.random(),
      HEX_R: h => (Math.floor(Number(h)) >> 16) & 255,
      HEX_G: h => (Math.floor(Number(h)) >> 8) & 255,
      HEX_B: h => Math.floor(Number(h)) & 255,
      RGBHEX: (r, g, b) => (
        (Math.max(0, Math.min(255, Math.round(r))) << 16) |
        (Math.max(0, Math.min(255, Math.round(g))) << 8) |
        Math.max(0, Math.min(255, Math.round(b)))
      ),
      irand: (lo, hi) => {
        const minInt = Math.ceil(Number(lo) || 0);
        const maxInt = Math.floor(Number(hi) || 0);
        return Math.floor(Math.random() * (maxInt - minInt + 1)) + minInt;
      },
       'RIGHT$': (s, n) => { const str = String(s ?? ''); const len = Math.max(0, Math.floor(Number(n) || 0)); return str.slice(Math.max(0, str.length - len)); },
      'LEFT$': (s, n) => String(s ?? '').slice(0, Math.max(0, Math.floor(Number(n) || 0))),
      'MID$': (s, p, n) => {
        const str = String(s ?? '');
        const pos = Math.max(0, Math.floor(Number(p) || 1) - 1);
        return n !== undefined ? str.slice(pos, pos + Math.max(0, Math.floor(Number(n) || 0))) : str.slice(pos);
      },
      'ASC': s => String(s ?? '').charCodeAt(0) || 0,
      'STR$': n => String(n ?? ''),
      'LEN': s => String(s ?? '').length,
      'INSTR': (...args) => {
        let start = 1, str = '', target = '';
        if (args.length >= 3) {
          start = Math.max(1, Math.floor(Number(args[0]) || 1));
          str = String(args[1] ?? '');
          target = String(args[2] ?? '');
        } else {
          str = String(args[0] ?? '');
          target = String(args[1] ?? '');
        }
        const idx = str.indexOf(target, start - 1);
        return idx >= 0 ? idx + 1 : 0;
      }
    };

    function lexExpression(exprStr) {
        const out = [];
        let i = 0;
        while (i < exprStr.length) {
          const ch = exprStr[i];
          if (/\s/.test(ch)) {
            i++;
            continue;
          }
          // ★ここから追加（" " や ' ' の文字列を読み取る）
          if (ch === '"' || ch === "'") {
            const q = ch;
            i++;
            let s = '';
            while (i < exprStr.length && exprStr[i] !== q) {
              s += exprStr[i++];
            }
            if (i < exprStr.length && exprStr[i] === q) i++;
            out.push({ kind: 'str', val: s });
            continue;
          }
          // ★ここまで追加
          if (/[0-9.]/.test(ch)) {
          let buf = '';
          let dots = 0;
          while (i < exprStr.length && /[0-9.]/.test(exprStr[i])) {
            if (exprStr[i] === '.') dots++;
            if (dots > 1) break;
            buf += exprStr[i++];
          }
          out.push({ kind: 'num', val: Number(buf) });
          continue;
        }
        if (/[a-zA-Z_]/.test(ch)) {
          let idBuf = '';
          while (i < exprStr.length && /[a-zA-Z0-9_$]/.test(exprStr[i])) {
            idBuf += exprStr[i++];
          }
          out.push({ kind: 'id', val: idBuf });
          continue;
        }
        if ('+-*/%(),^'.includes(ch) || '＾（）'.includes(ch)) {
            const norm = ch === '＾' ? '^' : ch === '（' ? '(' : ch === '）' ? ')' : ch;
            out.push({ kind: 'op', val: norm });
            i++;
            continue;
          }
          // ★ここから追加（比較記号 =, <>, !=, <=, >=, <, >）
          if (ch === '<' || ch === '>' || ch === '=' || ch === '!') {
            let op = ch;
            if (i + 1 < exprStr.length) {
              const nextCh = exprStr[i + 1];
              if ((ch === '<' && (nextCh === '=' || nextCh === '>')) ||
                (ch === '>' && nextCh === '=') ||
                (ch === '!' && nextCh === '=')) {
                op += nextCh;
                i++;
              }
            }
            out.push({ kind: 'op', val: op });
            i++;
            continue;
          }
        return null;
      }
      return out;
    }

    // 同じ式をループ内で繰り返し評価するとき、字句解析結果を再利用する。
    // 上限付きFIFOキャッシュで、動的な式入力によるメモリ増加を抑える。
    const expressionTokenCache = new Map();
    function getExpressionTokens(text) {
      if (expressionTokenCache.has(text)) return expressionTokenCache.get(text);
      const tokens = lexExpression(text);
      if (expressionTokenCache.size >= 2048) expressionTokenCache.delete(expressionTokenCache.keys().next().value);
      expressionTokenCache.set(text, tokens);
      return tokens;
    }

    function parseArrayLiteral(text, vars) {
      const src = String(text ?? '').trim();
      function splitTop(body) {
        const out = []; let cur = '', depth = 0, quote = false;
        for (let i = 0; i < body.length; i++) {
          const ch = body[i];
          if (ch === '"' && body[i - 1] !== '\\') quote = !quote;
          if (!quote) { if (ch === '{' || ch === '(' || ch === '[') depth++; else if (ch === '}' || ch === ')' || ch === ']') depth--; }
          if (ch === ',' && !quote && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
        }
        if (cur.trim()) out.push(cur.trim());
        return out;
      }
      function parse(part) { const t = part.trim(); if (t.startsWith('{') && t.endsWith('}')) return splitTop(t.slice(1, -1)).map(parse); return evalExpr(t, vars); }
      if (!src.startsWith('{') || !src.endsWith('}')) throw new Error('配列データは { } で囲んでください');
      return parse(src);
    }

    function setRuntimeVar(vars, name, value) {
        if (!vars || !name) return;
        const lower = name.toLowerCase();
        const existingKey = Object.keys(vars).find(k => k.toLowerCase() === lower);
        vars[existingKey || name] = value;
      }

      function getVarValue(vars, name) {
          if (!vars || !name) return undefined;
          if (name in vars) return vars[name];
          const lower = String(name).toLowerCase();
          for (const k of Object.keys(vars)) {
            if (k.toLowerCase() === lower) return vars[k];
          }
          return undefined;
        }

    function evalExpr(raw, vars) {
        if (typeof raw === 'number') return raw;
        if (typeof raw === 'boolean') return raw ? 1 : 0;
        const text = String(raw ?? '').trim();
        if (text.toLowerCase() === 'true') return 1;
        if (text.toLowerCase() === 'false') return 0;
        if (text === '') return 0;

        if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
          return text.slice(1, -1);
        }

        // ★単独の変数（A や a）のとき、大文字小文字を問わず中身を返す
        if (/^[a-zA-Z_][a-zA-Z0-9_$]*$/.test(text)) {
          const dv = getVarValue(vars, text);
          if (dv !== undefined) {
            if (typeof dv === 'string' && Number.isNaN(Number(dv))) return dv;
          }
        }

        const tokens = getExpressionTokens(text);
        if (!tokens || tokens.length === 0) return text;

        let cursor = 0;
        const peek = () => tokens[cursor] || null;
        const next = () => tokens[cursor++];


        const isId = (tok, name) => tok && tok.kind === 'id' && tok.val.toUpperCase() === name;
      const isTruthy = v => (typeof v === 'string' ? (v.trim() !== '' && v !== '0') : (Number(v) !== 0));

      function exprLogicalOr() {
        let left = exprLogicalAnd();
        while (peek() && (isId(peek(), 'OR') || (peek().kind === 'op' && peek().val === '||'))) {
          next();
          const right = exprLogicalAnd();
          left = (isTruthy(left) || isTruthy(right)) ? 1 : 0;
        }
        return left;
      }

      function exprLogicalAnd() {
        let left = exprLogicalNot();
        while (peek() && (isId(peek(), 'AND') || (peek().kind === 'op' && peek().val === '&&'))) {
          next();
          const right = exprLogicalNot();
          left = (isTruthy(left) && isTruthy(right)) ? 1 : 0;
        }
        return left;
      }

      function exprLogicalNot() {
        if (peek() && (isId(peek(), 'NOT') || (peek().kind === 'op' && peek().val === '!'))) {
          next();
          const val = exprLogicalNot();
          return isTruthy(val) ? 0 : 1;
        }
        return exprRelational();
      }

      function exprRelational() {
        let left = exprAdditive();
        while (peek() && peek().kind === 'op' && ['=', '<>', '!=', '<=', '>=', '<', '>'].includes(peek().val)) {
          const op = next().val;
          const right = exprAdditive();
          left = evalCondition(left, op, right) ? 1 : 0;
        }
        return left;
      }

      function exprAdditive() {
        let left = exprMultiplicative();
        while (peek() && peek().kind === 'op' && (peek().val === '+' || peek().val === '-')) {
          const op = next().val;
          const right = exprMultiplicative();
          left = op === '+' ? left + right : (Number(left) || 0) - (Number(right) || 0);
        }
        return left;
      }

        function exprMultiplicative() {
        let left = exprPower(); // ★exprUnary から exprPower に変更
        while (peek() && peek().kind === 'op' && (peek().val === '*' || peek().val === '/' || peek().val === '%')) {
          const op = next().val;
          const right = exprPower(); // ★exprUnary から exprPower に変更
          if (op === '*') left = left * right;
          else if (op === '/') left = right === 0 ? 0 : left / right;
          else left = right === 0 ? 0 : left % right;
        }
        return left;
      }

      // ★ここから追加（べき乗 ^ の処理）
      function exprPower() {
        let left = exprUnary();
        if (peek() && peek().kind === 'op' && peek().val === '^') {
          next(); // '^' を消費
          const right = exprPower(); // 右結合（2^3^2 = 2^9）
          return Math.pow(Number(left) || 0, Number(right) || 0);
        }
        return left;
      }
      // ★ここまで追加

      function exprUnary() {
        if (peek() && peek().kind === 'op' && (peek().val === '+' || peek().val === '-')) {
          const op = next().val;
          const val = exprUnary();
          return op === '-' ? -val : val;
        }
        return exprPrimary();
      }

        function exprPrimary() {
          const tok = peek();
          if (!tok) throw new Error('式が不完全です');

          if (tok.kind === 'str') {
            next();
            return tok.val;
          }

          if (tok.kind === 'num') {
            next();
            return tok.val;
          }

          if (tok.kind === 'op' && tok.val === '(') {
            next();
            const inside = exprLogicalOr(); // ★exprAdditive() から exprLogicalOr() に変更
            if (!peek() || peek().kind !== 'op' || peek().val !== ')') {
              throw new Error('閉じカッコ ) が不足しています');
            }
            next();
            return inside;
          }

          if (tok.kind === 'id') {
            next();
            const ident = tok.val;

            // ★関数または配列の呼び出し: ident(...)
            if (peek() && peek().kind === 'op' && peek().val === '(') {
              next();
              const args = [];
              if (peek() && !(peek().kind === 'op' && peek().val === ')')) {
                args.push(exprLogicalOr()); // ★exprLogicalOr() に変更
                while (peek() && peek().kind === 'op' && peek().val === ',') {
                  next();
                  args.push(exprLogicalOr()); // ★exprLogicalOr() に変更
                }
              }
              if (!peek() || peek().kind !== 'op' || peek().val !== ')') {
                throw new Error(`関数 ${ident} の閉じカッコ ) がありません`);
              }
              next();

              // 1. 配列チェック（大文字小文字無視）
              const arr = getVarValue(vars, ident);
              if (Array.isArray(arr)) {
                const i = Math.max(0, Math.floor(Number(args[0]) || 0));
                if (args.length >= 2) {
                  const j = Math.max(0, Math.floor(Number(args[1]) || 0));
                  return (Array.isArray(arr[i]) ? arr[i][j] : 0) ?? 0;
                }
                return arr[i] ?? 0;
              }

              // 2. 関数チェック（大文字小文字無視）
              const fnKey = Object.keys(MATH_LIBRARY).find(k => k.toLowerCase() === ident.toLowerCase());
              const fn = fnKey ? MATH_LIBRARY[fnKey] : null;
              if (!fn) throw new Error(`未対応の関数: ${ident}`);
              return fn(...args);
            }

            if (ident.toLowerCase() === 'true') return 1;
            if (ident.toLowerCase() === 'false') return 0;
            if (ident.toUpperCase() === 'PI') return Math.PI;

            // ★変数チェック（大文字小文字無視で取得）
            const v = getVarValue(vars, ident);
            if (v !== undefined) {
              if (typeof v === 'string') {
                const num = Number(v);
                return (v.trim() !== '' && !Number.isNaN(num) && /^-?\d+(\.\d+)?$/.test(v.trim())) ? num : v;
              }
              return v ?? 0;
            }

            return 0;
          }

          throw new Error('不正な式');
        }

        try {
        const res = exprLogicalOr(); // ★exprAdditive() から exprLogicalOr() に変更
        if (cursor !== tokens.length) return text;
        if (typeof res === 'string') return res;
        return Number.isFinite(res) ? res : 0;
      } catch {
        return text;
      }
      }

       const isTruthy = v => (typeof v === 'string' ? (v.trim() !== '' && v !== '0') : (Number(v) !== 0));
    function evalCondition(aRaw, op, bRaw) {
      const numA = Number(aRaw);
      const numB = Number(bRaw);
      const numeric = !Number.isNaN(numA) && !Number.isNaN(numB) && String(aRaw).trim() !== '' && String(bRaw).trim() !== '';
      const a = numeric ? numA : String(aRaw);
      const b = numeric ? numB : String(bRaw);
      switch (op) {
        case '<': return a < b;
        case '<=': return a <= b;
        case '=': return a == b;
        case '<>':
        case '!=': return a != b;
        case '>': return a > b;
        case '>=': return a >= b;
        default: return false;
      }
    }

    function evalColorValue(raw, vars) {
      if (raw === undefined || raw === null) return null;
      const s = String(raw).trim();
      if (!s) return null;
      const isCssColorName = /^[a-z]+$/i.test(s) && !Object.prototype.hasOwnProperty.call(vars, s) && !MATH_LIBRARY[s];
      if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\s*\(/i.test(s) || isCssColorName) {
        return s;
      }
      const val = evalExpr(s, vars);
      if (typeof val === 'number' && Number.isFinite(val)) {
        const n = Math.max(0, Math.min(0xffffff, Math.floor(val)));
        return '#' + n.toString(16).padStart(6, '0');
      }
      if (typeof val === 'string' && val.trim() !== '') {
        return val.trim();
      }
      return null;
    }

    function resolveBlockColor(block, vars) {
      if (block.colorMode === 'screen') return vars.__textColor || '#0f172a';
      if (block.colorMode === 'expr') {
        return evalColorValue(block.colorExpr, vars) || evalColorValue(block.color, vars) || vars.__color || '#0f172a';
      }
      if (block.colorMode === 'palette') {
        const index = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block.paletteIndex ?? '0', vars)) || 0)));
        if (activeSpriteDrawing && index === 0) return 'rgba(0,0,0,0)';
        return palette256Color(index);
      }
      if (block.colorMode === 'rgb') {
        const rk = block.type === 'circle' ? 'cr' : 'r';
        const gk = block.type === 'circle' ? 'cg' : 'g';
        const bk = block.type === 'circle' ? 'cb' : 'b';
        const r = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[rk], vars)) || 0)));
        const g = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[gk], vars)) || 0)));
        const b = Math.max(0, Math.min(255, Math.round(Number(evalExpr(block[bk], vars)) || 0)));
        return `rgb(${r}, ${g}, ${b})`;
      }
      return evalColorValue(block.color, vars) || vars.__color || '#0f172a';
    }

    function getSlotList(root, slotRef) {
      if (!slotRef) return null;
      const parent = findBlock(root, Number(slotRef.parentId));
      if (!parent || !CONTAINER_TYPES.has(parent.type)) return null;
      if (slotRef.slot === 'case') {
        const c = (parent.cases || []).find(x => x.id === Number(slotRef.caseId));
        return c ? c.body : null;
      }
      return Array.isArray(parent[slotRef.slot]) ? parent[slotRef.slot] : null;
    }

    function canPlaceInSlot(type, slotRef, root) {
      return !!getSlotList(root, slotRef) && !ROOT_TYPES.has(type);
    }

    function insertBlockAtSelectedSlot(block) {
      const root = wsMode === 'main' ? program : subroutines;
      const list = getSlotList(root, selectedSlot);
      if (!list || !canPlaceInSlot(block.type, selectedSlot, root)) return false;
      const parent = findBlock(root, Number(selectedSlot.parentId));
      if (parent) parent.collapsed = false;
      list.push(block);
      return true;
    }

    function showBlockContextMenu(x, y, blockId) {
      contextBlockId = blockId;
      blockContextMenuEl.style.display = 'block';
      blockContextMenuEl.style.left = Math.min(x, window.innerWidth - 170) + 'px';
      blockContextMenuEl.style.top = Math.min(y, window.innerHeight - 145) + 'px';
      blockContextMenuEl.querySelector('[data-menu-act="paste"]').disabled = !blockClipboard;
    }

    function hideBlockContextMenu() {
      blockContextMenuEl.style.display = 'none';
    }

    function cloneBlockForInsert(source) {
      const copy = JSON.parse(JSON.stringify(source));
      const reset = b => {
        b.id = idCounter++;
        (b.cases || []).forEach(c => {
          c.id = idCounter++;
          (c.body || []).forEach(reset);
        });
        (b.body || []).forEach(reset);
        (b.elseBody || []).forEach(reset);
      };
      reset(copy);
      return copy;
    }

    function insertClipboardBlock() {
      if (!blockClipboard) return;
      const root = wsMode === 'main' ? program : subroutines;
      const item = cloneBlockForInsert(blockClipboard);
      let inserted = false;
      mutateWithUndo(() => {
        if (selectedSlot && canPlaceInSlot(item.type, selectedSlot, root)) {
          inserted = insertBlockAtSelectedSlot(item);
        }
        if (!inserted) {
          const refId = contextBlockId ?? selectedBlockId;
          const owner = refId != null ? findOwnerList(root, refId) : null;
          if (owner) {
            owner.splice(owner.findIndex(b => b.id === refId) + 1, 0, item);
          } else if (ROOT_TYPES.has(item.type)) {
            root.push(item);
          } else {
            const parent = [...root].reverse().find(b => ROOT_TYPES.has(b.type));
            if (parent && Array.isArray(parent.body)) parent.body.push(item);
          }
        }
      });
      selectedBlockId = item.id;
      selectedSlot = null;
      renderAll();
    }

    blockContextMenuEl.addEventListener('click', e => {
      const act = e.target.closest('[data-menu-act]')?.dataset.menuAct;
      if (!act) return;
      const root = wsMode === 'main' ? program : subroutines;
      const id = contextBlockId;
      const blk = id != null ? findBlock(root, id) : null;
      if (act === 'copy' && blk) blockClipboard = JSON.parse(JSON.stringify(blk));
      if (act === 'cut' && blk) {
        blockClipboard = JSON.parse(JSON.stringify(blk));
        mutateWithUndo(() => deleteBlockById(id));
        selectedBlockId = null;
        renderAll();
      }
      if (act === 'paste') insertClipboardBlock();
      hideBlockContextMenu();
    });

    document.addEventListener('click', e => {
      if (!blockContextMenuEl.contains(e.target)) hideBlockContextMenu();
    });

    // ★キーボードのコピー (CTRL+C) / 貼り付け (CTRL+V) リスナー
      document.addEventListener('keydown', e => {
        
        if (arrayMapModalEl.style.display !== 'flex') return;

        // コピー (CTRL+C)
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
          if (!arrayMapSelection) return;
          e.preventDefault();
          const { r1, c1, r2, c2 } = arrayMapSelection;
          const w = c2 - c1 + 1, h = r2 - r1 + 1;
          const tiles = [];
          for (let r = 0; r < h; r++) {
            tiles[r] = [];
            for (let c = 0; c < w; c++) {
              tiles[r][c] = Number(arrayMapWorkingData[r1 + r]?.[c1 + c] ?? 0);
            }
          }
          arrayMapClipboard = { w, h, tiles };
          arrayMapStamp = arrayMapClipboard;
          arrayMapSelectedLabelEl.textContent = `コピー完了：${w}×${h} マップ（MAP上でクリックして貼り付け）`;
        }

        // 貼り付け (CTRL+V)
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
          if (!arrayMapClipboard) return;
          e.preventDefault();
          arrayMapStamp = arrayMapClipboard;
          arrayMapSelectedLabelEl.textContent = `貼り付け待機：${arrayMapStamp.w}×${arrayMapStamp.h}（MAP上でクリックして確定）`;
        }

        // 選択解除 (ESC)
        if (e.key === 'Escape') {
          arrayMapSelection = null;
          arrayMapStamp = { w: 1, h: 1, tiles: [[arrayMapSelectedTile ?? 0]] };
          renderArrayMapGrid();
        }
      });

document.addEventListener('contextmenu', e => {
  const inputEl = e.target.closest('input, textarea');
  if (inputEl) {
    const start = inputEl.selectionStart ?? 0;
    const end = inputEl.selectionEnd ?? 0;
    // 文字が選択されている時は、他のリスナーの preventDefault を止めてブラウザ標準メニューを出す
    if (end > start) {
      e.stopImmediatePropagation();
      if (typeof hideBlockContextMenu === 'function') hideBlockContextMenu();
      return;
    }
  }

  // 文字が未選択でブロック上を右クリックした時は、独自メニューを出す
  const node = e.target.closest('.block-node');
  if (!node || typeof wsBodyEl === 'undefined' || !wsBodyEl.contains(node)) return;

  e.preventDefault();
  e.stopPropagation();

  const blockId = Number(node.dataset.id);
  const block = findBlock(program, blockId) || findBlock(subroutines, blockId);
  if (!block) return;

  if (typeof selectBlock === 'function') selectBlock(blockId);
  if (typeof showBlockContextMenu === 'function') showBlockContextMenu(e.clientX, e.clientY, blockId);
}, true);

    // =========================================================
