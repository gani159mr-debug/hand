/* حاسبة النزول: تلكَى أحسن ترتيب بيرات لأوراق اللاعب
   الورقة: {r:1..13, s:'S'|'H'|'D'|'C'} أو {j:1} للجوكر.  A=1, J=11, Q=12, K=13
   القيمة: الآص 10 دائماً، الصور 10، والباقي برقمه. الجوكر ياخذ قيمة الورقة اللي يعوّضها. */
(function (root) {
  const SUITS = ['S', 'H', 'D', 'C'];
  const val = r => (r === 1 || r >= 11) ? 10 : r;      // r = رتبة الورقة
  const posVal = p => val(p === 14 ? 1 : p);           // p = مكان بالتسلسل (1..14، و14 = آص بالنهاية)
  const key = c => c.j ? 'J' : c.s + c.r;

  function candidates(cnt, jokers) {
    const out = [];
    // البير المرتب: نفس النوع، 3 أوراق أو أكثر، من A(1) لـ A(14)، بدون دوران
    for (const s of SUITS) {
      for (let a = 1; a <= 12; a++) {
        const need = {}; let jUsed = 0, real = 0, pts = 0; const cards = [];
        for (let b = a; b <= 14; b++) {
          const r = b === 14 ? 1 : b, k = s + r;
          need[k] = (need[k] || 0) + 1;
          if ((cnt[k] || 0) >= need[k]) { real++; cards.push({ r, s }) }
          else { need[k]--; jUsed++; cards.push({ j: 1, as: { r, s } }) }
          if (jUsed > jokers) break;
          pts += posVal(b);
          if (b - a + 1 >= 3 && real >= 1) {
            const use = {}; for (const c of cards) if (!c.j) { const kk = key(c); use[kk] = (use[kk] || 0) + 1 }
            out.push({ type: 'run', cards: cards.slice(), use, j: jUsed, pts });
          }
        }
      }
    }
    // البير المتشابه: نفس الرقم، أنواع مختلفة، 3 أو 4
    for (let r = 1; r <= 13; r++) {
      const have = SUITS.filter(s => (cnt[s + r] || 0) > 0);
      const n = have.length;
      for (let m = 1; m < (1 << n); m++) {
        const ss = have.filter((_, i) => m >> i & 1);
        for (let jj = 0; jj <= Math.min(jokers, 2); jj++) {
          const size = ss.length + jj;
          if (size < 3 || size > 4) continue;
          const use = {}; ss.forEach(s => use[s + r] = 1);
          const free = SUITS.filter(s => !ss.includes(s));
          const cards = ss.map(s => ({ r, s })).concat(Array.from({ length: jj }, (_, i) => ({ j: 1, as: { r, s: free[i] } })));
          out.push({ type: 'set', cards, use, j: jj, pts: size * val(r) });
        }
      }
    }
    return out;
  }

  function solve(hand) {
    const cnt = {}; let jokers = 0;
    for (const c of hand) { if (c.j) jokers++; else cnt[key(c)] = (cnt[key(c)] || 0) + 1 }
    const C = candidates(cnt, jokers);
    const keys = Object.keys(cnt).sort();
    let best = { pts: 0, melds: [] };
    const left = { ...cnt }; let jLeft = jokers; const chosen = [];
    const byKey = {}; for (const k of keys) byKey[k] = C.filter(m => m.use[k]);
    const jOnly = C.filter(m => false);
    function dfs(i, pts) {
      while (i < keys.length && !left[keys[i]]) i++;
      if (i >= keys.length) { if (pts > best.pts) best = { pts, melds: chosen.slice() }; return }
      const k = keys[i];
      for (const m of byKey[k]) {
        if (m.j > jLeft) continue;
        let ok = true; for (const kk in m.use) if ((left[kk] || 0) < m.use[kk]) { ok = false; break }
        if (!ok) continue;
        for (const kk in m.use) left[kk] -= m.use[kk]; jLeft -= m.j; chosen.push(m);
        dfs(i, pts + m.pts);
        chosen.pop(); jLeft += m.j; for (const kk in m.use) left[kk] += m.use[kk];
      }
      // هاي الورقة (نسخة وحدة منها) تبقى بالإيد
      left[k]--; dfs(i, pts); left[k]++;
    }
    dfs(0, 0);
    // الأوراق اللي بقت
    const used = {}; let jU = 0;
    for (const m of best.melds) { for (const kk in m.use) used[kk] = (used[kk] || 0) + m.use[kk]; jU += m.j }
    const rest = [];
    for (const k of keys) for (let n = cnt[k] - (used[k] || 0); n > 0; n--) rest.push({ r: +k.slice(1), s: k[0] });
    for (let n = jokers - jU; n > 0; n--) rest.push({ j: 1 });
    best.melds.sort((a, b) => b.pts - a.pts);
    return { pts: best.pts, melds: best.melds, rest };
  }

  const api = { solve, val, SUITS };
  if (typeof module !== 'undefined') module.exports = api; else root.HandSolver = api;
})(this);
