/* يحكم على الورق بترتيب اللاعب نفسه: ما يبدّل مكان أي ورقة.
   يمشي على الورق من اليسار لليمين ويلكَى البيرات المتتالية بترتيبك (مرتب أو متشابه)،
   والورق اللي ما يكوّن بير بمكانه ينحسب باطل.
   الورقة: {r:1..13, s:'S'|'H'|'D'|'C'} أو {j:1}.  الآص 10 دائماً، الصور 10. */
(function (root) {
  const SUITS = ['S', 'H', 'D', 'C'];
  const SNAME = { S: 'سبيت', H: 'هارت', D: 'ديمن', C: 'سنك' };
  const val = r => (r === 1 || r >= 11) ? 10 : r;
  const posVal = p => val(p === 14 ? 1 : p);

  // مرتب: نفس النوع، 3 أو أكثر، متسلسل بالترتيب اللي حاطه (صاعد أو نازل)، الجوكر ياخذ مكانه
  function asRun(seg) {
    if (seg.length < 3) return null;
    const reals = seg.map((c, i) => [c, i]).filter(([c]) => !c.j);
    if (!reals.length) return null;
    const s = reals[0][0].s;
    if (reals.some(([c]) => c.s !== s)) return null;
    let best = null;
    const [c0, i0] = reals[0];
    for (const dir of [1, -1]) for (const p0 of (c0.r === 1 ? [1, 14] : [c0.r])) {
      const start = p0 - dir * i0; let ok = true, pts = 0; const as = [];
      for (let i = 0; i < seg.length && ok; i++) {
        const p = start + dir * i;
        if (p < 1 || p > 14) { ok = false; break }
        const r = p === 14 ? 1 : p;
        if (!seg[i].j && seg[i].r !== r) ok = false;
        if (seg[i].j) as.push({ r, s });
        pts += posVal(p);
      }
      if (ok && (!best || pts > best.pts)) best = { type: 'run', pts, as };
    }
    return best;
  }

  // متشابه: نفس الرقم، 3 أو 4، كل ورقة نوع غير
  function asSet(seg) {
    if (seg.length < 3 || seg.length > 4) return null;
    const reals = seg.filter(c => !c.j);
    if (!reals.length) return null;
    const r = reals[0].r;
    if (reals.some(c => c.r !== r)) return null;
    const ss = reals.map(c => c.s);
    if (new Set(ss).size !== ss.length) return null;
    const free = SUITS.filter(s => !ss.includes(s));
    return { type: 'set', pts: seg.length * val(r), as: seg.filter(c => c.j).map((_, i) => ({ r, s: free[i] })) };
  }

  function meld(seg) {
    const a = asRun(seg), b = asSet(seg);
    if (a && b) return a.pts >= b.pts ? a : b;
    return a || b;
  }

  // ليش هاي الورق باطلة
  function why(ch) {
    const reals = ch.filter(c => !c.j);
    if (ch.length === 1) return 'ورقة وحدها';
    if (ch.length === 2) return 'ورقتين بس، البير يحتاج 3';
    if (reals.length && reals.every(c => c.r === reals[0].r)) {
      const seen = {}; for (const c of reals) seen[c.s] = (seen[c.s] || 0) + 1;
      const dup = Object.keys(seen).find(s => seen[s] > 1);
      if (dup) return `${SNAME[dup]} مكرر، والمتشابه لازم كل ورقة نوع`;
      if (ch.length > 4) return 'المتشابه ما يصير أكثر من 4';
    }
    if (reals.length && reals.every(c => c.s === reals[0].s)) {
      const rs = reals.map(c => c.r);
      if (rs.includes(13) && rs.includes(1) && rs.includes(2)) return 'ممنوع الدوران (K ثم A ثم 2)';
      return 'مو متسلسلة بهذا الترتيب';
    }
    return 'مو بير';
  }

  // الورق الباطل المتلاصق نقسمه لكتل مفهومة (نفس الرقم سوية، نفس النوع سوية)
  function chunks(cards) {
    const out = [];
    for (const c of cards) {
      const cur = out[out.length - 1];
      const rr = cur && cur.filter(x => !x.j);
      if (cur && (c.j || !rr.length || rr.every(x => x.r === c.r))) cur.push(c);
      else out.push([c]);
    }
    // كتل الورقة الوحدة من نفس النوع نلزكهن سوية
    const res = [];
    for (const ch of out) {
      const prev = res[res.length - 1];
      const one = x => x.length === 1 && !x[0].j;
      if (prev && one(ch) && prev.every(x => !x.j && x.s === ch[0].s) && new Set(prev.map(x => x.r)).size === prev.length) prev.push(ch[0]);
      else res.push(ch);
    }
    return res;
  }

  function judge(cards) {
    const n = cards.length, B = new Array(n + 1).fill(null);
    B[0] = { sc: 0 };
    for (let i = 1; i <= n; i++) {
      B[i] = { sc: B[i - 1].sc, from: i - 1, m: null };
      for (let j = i - 3; j >= Math.max(0, i - 14); j--) {
        const m = meld(cards.slice(j, i)); if (!m) continue;
        const sc = B[j].sc + m.pts * 1000 + (i - j) * 10 - 1;
        if (sc > B[i].sc) B[i] = { sc, from: j, m };
      }
    }
    const blocks = []; let i = n, bad = [];
    const flush = () => { if (bad.length) { for (const ch of chunks(bad.reverse()).reverse()) blocks.push({ type: 'bad', cards: ch, pts: 0, why: why(ch) }); bad = [] } };
    while (i > 0) {
      const b = B[i];
      if (b.m) { flush(); blocks.push({ ...b.m, cards: cards.slice(b.from, i) }) }
      else bad.push(cards[i - 1]);
      i = b.from;
    }
    flush();
    blocks.reverse();
    return { pts: blocks.reduce((a, b) => a + b.pts, 0), blocks };
  }

  // ورقة تصلح لبيرين (مثل J Q K K K: الـ K الأولى للمرتب أو للمتشابه): نطلع كل احتمال ونقاطه، واللاعب يختار
  function options(cards) {
    const main = judge(cards), n = cards.length, opts = [main];
    const spans = []; let p = 0; for (const b of main.blocks) { spans.push([p, p + b.cards.length, b]); p += b.cards.length }
    const sig = r => r.blocks.map(b => b.type + b.cards.length).join(',');
    const seen = new Set([sig(main)]);
    for (const [ma, mb, M] of spans) {
      if (M.type === 'bad') continue;
      for (let a = Math.max(0, ma - 13); a < mb; a++) for (let b = Math.max(a + 3, ma + 1); b <= Math.min(n, a + 14); b++) {
        if (a >= ma && b <= mb) continue;                 // جزء من نفس البير، مو احتمال ثاني
        if (b <= ma || a >= mb) continue;                 // لازم يشارك البير بورقة
        const m = meld(cards.slice(a, b)); if (!m) continue;
        const L = judge(cards.slice(0, a)), R = judge(cards.slice(b));
        const alt = { pts: L.pts + m.pts + R.pts, blocks: [...L.blocks, { ...m, cards: cards.slice(a, b) }, ...R.blocks] };
        if (alt.pts < main.pts - 30) continue;
        const k = sig(alt); if (seen.has(k)) continue; seen.add(k);
        const shared = []; for (let i = Math.max(a, ma); i < Math.min(b, mb); i++) shared.push(i);
        alt.shared = shared; alt.pick = { a, b }; if (!main.pick) { main.pick = { a: ma, b: mb }; main.shared = shared }
        opts.push(alt);
      }
    }
    // نشيل الاحتمالات الأضعف اللي بس تخرّب ورق زيادة على احتمال ثاني
    const spanOf = r => { const o = []; let q = 0; for (const b of r.blocks) { for (let i = 0; i < b.cards.length; i++) o.push(b.type === 'bad' ? '-' : q + ':' + (q + b.cards.length)); q += b.cards.length } return o };
    const base = spanOf(main);
    const alts = opts.slice(1).map(r => { const sp = spanOf(r); r.changed = new Set(sp.map((v, i) => v === '-' && base[i] !== '-' ? i : -1).filter(i => i >= 0)); return r });
    const keep = alts.filter(r => !alts.some(o => o !== r && o.pts >= r.pts && [...o.changed].every(i => r.changed.has(i)) && (o.changed.size < r.changed.size || o.pts > r.pts)));
    keep.sort((x, y) => y.pts - x.pts);
    return [main, ...keep].slice(0, 4);
  }

  const api = { judge, meld, val, options };
  if (typeof module !== 'undefined') module.exports = api; else root.Arrange = api;
})(this);
