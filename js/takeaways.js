// Key takeaways, worked out from whatever is on screen. Each has three parts: what the data says, what it means, what to consider.
(function (root) {
  const M = root.Model || require('./model.js');
  const count = (v) => v.toLocaleString('en-US'), pct = (a, b) => Math.round((100 * a) / b) + '%';
  const short = (v) => (v >= 1e9 ? '$' + M.round(v / 1e9, 1) + 'B' : v >= 1e6 ? '$' + M.round(v / 1e6, 1) + 'M' : v >= 1000 ? '$' + M.round(v / 1000, 1) + 'K' : '$' + Math.round(v));
  const quantile = (list, p) => { const s = [...list].sort((a, b) => a - b), at = (s.length - 1) * p, i = Math.floor(at); return s.length ? s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (at - i) : null; };
  const reported = (r) => r.evidence === 'Reported', FEW = 10, ideas = (n) => count(n) + (n === 1 ? ' idea' : ' ideas');
  const mainTheme = (r) => (r.themes[0] || '').replace(/^\d+ /, '');
  const middle = (rows) => quantile(rows.map((r) => r.revenue), 0.5);

  // c: rows in table order, anyTheme (same filters without the theme), theme, themeList, recentYear
  function forIdeas(c) {
    const rows = c.rows.filter((r) => r.revenue > 0), out = [];
    if (rows.length < FEW) return { few: rows.length, list: [] };
    const rep = rows.filter(reported), v = rows.map((r) => r.revenue), mid = quantile(v, 0.5), low = quantile(v, 0.25), high = quantile(v, 0.75);
    const checked = rows.filter((r) => r.basis || r.date), recent = rows.filter((r) => r.year != null && r.year >= c.recentYear);
    out.push([`${count(rep.length)} of these ${count(rows.length)} revenue figures (${pct(rep.length, rows.length)}) come from founders; the rest are estimates.${checked.length ? ` ${count(recent.length)} of the ${count(checked.length)} with a checked date are from ${c.recentYear} or later.` : ''}`,
      rep.length * 2 >= rows.length ? 'Most of the amounts here rest on something a founder said.' : 'Most of the amounts here are someone else\'s guess, so small differences between ideas mean little.',
      rep.length === rows.length ? 'Founders can still round up or quote their best month, and nobody has audited these.' : 'Set Evidence to "Founder-reported" before comparing two ideas closely, and look at the date beside each amount.']);
    out.push([`The middle idea makes ${short(mid)} a month. Half of them fall between ${short(low)} and ${short(high)}, and the largest makes ${short(Math.max(...v))}.`,
      `${short(mid)} is a fairer picture of success here than the big names at the top.`,
      'The list covers businesses that were interesting enough to write about. Failed ones are missing, so real odds are lower than this suggests.']);
    const picked = c.theme && c.theme !== '*' ? c.themeList.find((t) => String(t.code) === c.theme) : null;
    if (picked) {
      const others = c.anyTheme.filter((r) => r.revenue > 0 && !r.themes.some((t) => parseInt(t, 10) === picked.code)), o = others.length >= FEW ? middle(others) : null;
      if (o) out.push([`${picked.name} has a middle revenue of ${short(mid)}, against ${short(o)} for all other themes under the same filters.`,
        mid > o * 1.25 ? 'A typical business in this theme earns more than elsewhere.' : mid < o * 0.8 ? 'A typical business in this theme earns less than elsewhere.' : 'This theme earns about the same as the rest, so choose it for other reasons.',
        `Its II Venture Score is ${picked.total.toFixed(1)}${picked.draft ? ', still a draft' : ''}. ${picked.reason}`]);
    } else {
      const by = {}; rows.forEach((r) => r.themes.forEach((t) => (by[t] = by[t] || []).push(r)));
      const list = Object.entries(by).filter(([, l]) => l.length >= FEW).map(([t, l]) => ({ code: parseInt(t, 10), name: t.replace(/^\d+ /, ''), n: l.length, mid: middle(l) })).sort((a, b) => b.mid - a.mid);
      if (list.length > 1 && list[0].mid > list[list.length - 1].mid) {
        const best = list.filter((x) => x.mid === list[0].mid), worst = list.filter((x) => x.mid === list[list.length - 1].mid), say = (l) => (l.length > 3 ? l.length + ' themes' : l.map((x) => x.name).join(l.length === 3 ? ', ' : ' and ').replace(/, ([^,]*)$/, l.length === 3 ? ' and $1' : ', $1'));
        const fit = best.map((x) => c.themeList.find((i) => i.code === x.code)).filter(Boolean).sort((x, y) => y.total - x.total)[0];
        out.push([`${say(best)} ${best.length === 1 ? 'has' : 'share'} the highest middle revenue, ${short(best[0].mid)} a month. ${say(worst)} ${worst.length === 1 ? 'has' : 'share'} the lowest, ${short(worst[0].mid)}.`, 'Typical earnings differ a lot from one theme to another.',
          `High earnings don't make a theme a good fit for you.${fit ? ` ${best.length > 1 ? 'Of those at the top, ' + fit.name + ' has the best II Venture Score' : 'Its II Venture Score is'}${best.length > 1 ? ',' : ''} ${fit.total.toFixed(1)}${fit.draft ? ' (draft)' : ''}.` : ''} The "Best themes" chart shows both together.`]);
      }
    }
    const known = rows.filter((r) => r.team > 0), solo = known.filter((r) => r.team <= 2), big = known.filter((r) => r.team > 10);
    if (solo.length >= FEW) out.push([`The middle idea run by one or two people makes ${short(middle(solo))} a month (${ideas(solo.length)}).${big.length >= FEW ? ` With more than ten people it is ${short(middle(big))}.` : ''}`,
      `${count(solo.filter((r) => r.revenue >= 10000).length)} of these small teams make $10K or more, so it can be done alone or in a pair.`,
      `Team size is known for only ${pct(known.length, rows.length)} of these ideas. A bigger team may be the result of more revenue, not its cause.`]);
    const first = c.rows.slice(0, 20), tally = {}; first.forEach((r) => { const t = mainTheme(r); if (t) tally[t] = (tally[t] || 0) + 1; });
    const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
    if (best && first.length === 20) out.push([`In the first 20 rows, ${count(first.filter(reported).length)} are founder-reported and ${count(first.filter((r) => r.team > 0 && r.team <= 2).length)} are run by one or two people. The most common theme is ${best[0]} (${best[1]}).`,
      'These are the ideas that fit the current filters and order best.', 'The order follows the score weights. Change them and see which ideas stay near the top: those are the safer picks.']);
    return { few: 0, list: out.slice(0, 5) };
  }

  function forCompare(rows, themeList) {
    const out = [], info = Object.fromEntries(themeList.map((t) => [t.code, t])), earning = rows.filter((r) => r.revenue > 0);
    if (rows.length < 2) return { few: rows.length, list: [] };
    const top = Math.max(...rows.map((r) => r.score)), leaders = rows.filter((r) => r.score === top), names = (l) => (l.length > 3 ? `${l.slice(0, 3).map((r) => r.name).join(', ')} and ${l.length - 3} more` : l.map((r) => r.name).join(l.length === 2 ? ' and ' : ', '));
    out.push([`${names(leaders)} ${leaders.length === 1 ? 'has' : 'share'} the highest score, ${top}. The lowest is ${Math.min(...rows.map((r) => r.score))}.`, leaders.length > 1 ? 'The score can\'t separate the leaders. Something else has to.' : 'It is the best match for the current weights, not proof of a better business.', 'Read what each one sells and who pays. The score can\'t see that.']);
    if (earning.length > 1) { const most = [...earning].sort((a, b) => b.revenue - a.revenue)[0]; out.push([`${most.name} earns the most, ${short(most.revenue)} a month${reported(most) ? ', by the founder\'s account' : ', by an estimate'}. The middle of this group is ${short(middle(earning))}.`,
      most.score === top ? 'It also has the top score, so it is the first one to study.' : `Its score is ${most.score}, so it earns more but fits the weights less well.`, most.team > 5 ? `It has a team of ${count(most.team)}. Ask what one person could copy.` : 'Check how long it took to get there before using it as a target.']); }
    const guess = rows.filter((r) => !reported(r)); out.push([guess.length ? `${count(guess.length)} of the ${count(rows.length)} rest on an estimate or have no figure.` : `All ${count(rows.length)} amounts come from founders.`, guess.length ? 'Those are the weakest part of this comparison.' : 'The amounts are on an equal footing.', guess.length ? `Look for the founder's own number first for ${names(guess)}.` : 'Check the dates next. An old figure and a new one are not alike.']);
    const weak = M.SIGNALS.map(([k, label]) => ({ label, avg: rows.reduce((t, r) => t + r.signals[k], 0) / rows.length })).sort((a, b) => a.avg - b.avg)[0];
    if (weak.avg < 0.95) out.push([`Across the group, the weakest signal is ${weak.label.toLowerCase()}, at ${M.round(weak.avg, 2)} out of 1.`, 'It pulls most of these ideas down in the same way.', 'If it matters to you, look for ideas outside this group that do better on it.']);
    const scored = rows.filter((r) => r.decision != null); if (scored.length) { const b = [...scored].sort((a, z) => z.decision - a.decision)[0], t = info[parseInt(b.themes[0], 10)], n = new Set(rows.map(mainTheme).filter(Boolean)).size;
      out.push([`The ideas cover ${n} main ${n === 1 ? 'theme' : 'themes'}. The best II Venture Score is ${b.decision.toFixed(1)}, for ${mainTheme(b)}.`, `By that index, ${mainTheme(b)} suits one developer in Malaysia best among these.`, (t && t.draft ? 'That score is still a draft. ' : '') + 'It rates the whole theme, so two ideas in one theme get the same II Venture Score.']); }
    return { few: 0, list: out.slice(0, 5) };
  }
  const T = { forIdeas, forCompare };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.Takeaways = T;
})(typeof window !== 'undefined' ? window : globalThis);
