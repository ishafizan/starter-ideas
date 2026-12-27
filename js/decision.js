// The Decision tab: the ticked options ranked by a weighted matrix, with checks on how firm the order is.
(function () {
  const M = window.Model, { el, one, money, count, grid } = window.Charts, { alts, themeList, shade } = window.App, $ = (id) => document.getElementById(id);
  const LOW = 50, HIGH = 90;   // ends of the total axis, widened if a total falls outside
  const sum = (points, area) => M.CRITERIA.filter((c) => c.area === area).reduce((t, c) => t + points[c.k], 0);
  // The ten options scored in November, then every theme that has only a draft score. Final themes repeat one of the ten, so they are left out.
  const drafts = themeList.filter((t) => t.draft).map((t) => ({ code: 't' + t.code, name: t.name, group: t.group, cost: t.cost, points: t.points, draft: true, mustHaves: sum(t.points, 'biz') >= 21 && sum(t.points, 'tech') >= 18 && sum(t.points, 'fin') >= 20, grants: sum(t.points, 'grant') >= 12 }));
  const all = [...alts, ...drafts], usual = alts.map((a) => a.code);
  let on = new Set(usual), sliders = Object.fromEntries(M.AREAS.map(([k]) => [k, 1]));
  const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + M.round(Math.abs(v), 1);
  const table = (heads, rows) => el('table', { class: 'grid' }, el('thead', {}, el('tr', {}, heads.map(([label, cls]) => el('th', { class: cls }, label)))), el('tbody', {}, rows));
  const label = (a) => [a.name, a.draft ? el('small', {}, 'draft') : null];

  // ---- which options take part
  const tick = (a) => el('label', { class: 'pick' }, el('input', { type: 'checkbox', checked: on.has(a.code), 'data-code': a.code, onchange: (event) => { if (event.target.checked) on.add(a.code); else on.delete(a.code); draw(); } }), a.name);
  function drawPicks() {
    $('d-options').replaceChildren(...alts.map(tick));
    $('d-themes-pick').replaceChildren(...[...new Set(drafts.map((d) => d.group))].map((g) => el('div', {}, el('h4', {}, g), el('div', { class: 'picks' }, drafts.filter((d) => d.group === g).map(tick)))));
  }
  const choose = (codes) => { on = new Set(codes); drawPicks(); draw(); };
  $('d-default').addEventListener('click', () => choose(usual));
  $('d-none').addEventListener('click', () => choose([]));

  function draw() {
    const w = M.sliderWeights(sliders), active = all.filter((a) => on.has(a.code)), extra = active.filter((a) => a.draft).length;
    $('d-more-count').textContent = extra ? `${extra} of ${drafts.length} added` : `${drafts.length} drafts`;
    const why = active.length < 2 ? 'Tick at least two options to rank them' : !Object.values(w).some(Boolean) ? 'Every area is at 0, so there is nothing to rank' : '';
    document.querySelectorAll('#d-results, #decision > details:not(#theme-scores), #d-lede').forEach((e) => { e.hidden = !!why; });
    if (why) { $('d-title').textContent = why; return; }
    const tested = M.SCENARIOS.map(([name, points]) => ({ name, points, order: M.rankAlts(active, M.scenarioWeights(points)) })), totalsOf = (code) => tested.map((t) => t.order.find((a) => a.code === code).now);
    const ranked = M.rankAlts(active, w), top = ranked[0], runs = M.errorRuns(active, w), rival = ranked.slice(1).sort((a, b) => runs[b.code].first - runs[a.code].first)[0], wins = tested.filter((t) => t.order[0].code === top.code).length;
    $('d-title').textContent = `${top.name} comes first of ${active.length}, with ${one(top.now)} out of 100`;
    $('d-lede').textContent = `It comes first under ${wins === tested.length ? 'all ' + wins : wins + ' of the ' + tested.length} weightings tested. If every score could be off by a point, it would win ${Math.round(runs[top.code].first)}% of the time; the next most frequent winner is ${rival.name} at ${Math.round(runs[rival.code].first)}%.`;

    const ranges = ranked.map((a) => totalsOf(a.code)), lo = Math.min(LOW, ...ranked.map((a) => Math.floor(a.now / 10) * 10)), hi = Math.max(HIGH, ...ranked.map((a) => Math.ceil(a.now / 10) * 10)), pos = (v) => ((v - lo) / (hi - lo)) * 100;
    document.querySelector('.strip-h').replaceChildren('Total out of 100', el('span', { class: 'ends' }, el('span', {}, String(lo)), el('span', {}, String(hi))));
    $('d-rank').replaceChildren(...ranked.map((a, i) => {
      const min = Math.max(lo, Math.min(...ranges[i])), max = Math.min(hi, Math.max(...ranges[i]));
      return el('tr', {}, el('td', { class: 'n' }, i + 1), el('td', { class: i ? '' : 'strong' }, label(a)),
        el('td', {}, el('div', { class: 'strip', role: 'img', 'aria-label': `From ${one(min)} to ${one(max)} across the seven weightings` }, el('i', { style: `left:${pos(min)}%;width:${pos(max) - pos(min)}%` }), el('b', { style: `left:${pos(a.now)}%` }))),
        el('td', { class: 'n strong' }, one(a.now)), el('td', { class: 'n' }, money(a.cost)), el('td', {}, a.mustHaves ? (a.grants ? 'All' : 'All but grants') : a.grants ? 'Grants only' : 'No'));
    }));

    const share = (a, [k, , max]) => sum(a.points, k) / max, best = M.AREAS.map((area) => Math.max(...ranked.map((a) => share(a, area))));
    $('d-areas').replaceChildren(); grid($('d-areas'), 'Option', M.AREAS.map(([, name]) => name), ranked.map((a) => ({ name: a.name, sub: a.draft ? 'draft' : '', last: one(a.now), cells: M.AREAS.map((area, i) => [share(a, area), `${M.round(sum(a.points, area[0]), 1)}/${area[2]}`, share(a, area) < best[i] - 1e-9]) })), 'Total');

    $('d-matrix').replaceChildren(table([['Option', 'name'], ...M.CRITERIA.map((c) => [`${c.label} (${c.max})`, 'n']), ['Total', 'n']], ranked.map((a) => el('tr', {}, el('td', { class: 'name' }, label(a)),
      M.CRITERIA.map((c) => { const v = M.rating(a.points[c.k], c.max); return el('td', { class: 'n', style: shade(v) }, one(v)); }), el('td', { class: 'n strong' }, one(a.now))))));

    const pick = $('d-base'), before = pick.value || '1'; pick.replaceChildren(...active.map((a) => new Option(a.name, a.code))); pick.value = on.has(before) ? before : active[0].code;
    $('d-pugh').replaceChildren(table([['Option', 'name'], ...M.CRITERIA.map((c) => [c.label, 'n']), ['Net', 'n'], ['Weighted net', 'n']], M.pugh(ranked, pick.value, w).map((a) => el('tr', { class: a.isBase ? 'base' : '' }, el('td', { class: 'name' }, label(a)),
      M.CRITERIA.map((c) => { const s = a.signs[c.k]; return el('td', { class: 'n ' + (s > 0 ? 'plus' : s < 0 ? 'minus' : 'zero') }, s > 0 ? '+' : s < 0 ? '−' : '0'); }), el('td', { class: 'n strong' }, signed(a.net)), el('td', { class: 'n strong' }, signed(a.weighted))))));

    const place = (a) => `${a.name} (${one(a.now)})`, rows = tested.map((t) => [t.name, t.points, t.order]).concat([['Weights set above', M.AREAS.map(([k]) => w[k]), ranked]]);
    $('d-scenarios').replaceChildren(table([['Weighting', 'name'], ['Weights', 'n'], ['First', ''], ['Second', ''], ['Third', '']], rows.map(([name, points, order], i) =>
      el('tr', { class: i === rows.length - 1 ? 'base' : '' }, el('td', { class: 'name' }, name), el('td', { class: 'n' }, points.join(' / ')), [0, 1, 2].map((j) => el('td', {}, order[j] ? place(order[j]) : ''))))));
    const steps = M.oneStep(active, sliders), changed = steps.filter((s) => s.changed);
    $('d-steps').textContent = (changed.length ? `First place changes in ${changed.length} of ${steps.length} cases: ` + changed.map((s) => `moving ${s.label.toLowerCase()} ${s.step > 0 ? 'up' : 'down'} puts ${s.first.name} first`).join('; ') : `First place holds in all ${steps.length} cases`) + '.';
    $('d-runs').replaceChildren(table([['Option', 'name'], ['Comes first', 'n'], ['In the top three', 'n']], ranked.slice().sort((a, b) => runs[b.code].first - runs[a.code].first).map((a) =>
      el('tr', {}, el('td', { class: 'name' }, a.name), el('td', { class: 'n' }, one(runs[a.code].first) + '%'), el('td', { class: 'n' }, one(runs[a.code].top3) + '%')))));
  }

  const inputs = M.AREAS.map(([k, name]) => {
    const out = el('output', { for: 'a-' + k }, '1'), input = el('input', { type: 'range', id: 'a-' + k, min: 0, max: M.SLIDER_MAX, step: 1, value: 1, oninput: () => { sliders[k] = +input.value; out.textContent = input.value; draw(); } });
    return { k, input, out, node: el('label', {}, name, input, out) };
  });
  $('d-sliders').append(...inputs.map((i) => i.node));
  $('d-reset').addEventListener('click', () => { inputs.forEach((i) => { sliders[i.k] = 1; i.input.value = 1; i.out.textContent = '1'; }); draw(); });
  $('d-base').addEventListener('change', draw);
  $('d-themes').replaceChildren(table([['Theme', 'name'], ['II Venture Score', 'n'], ['Status', ''], ['Why', 'why'], ...M.CRITERIA.map((c) => [`${c.label} (${c.max})`, 'n'])], themeList.slice().sort((a, b) => b.total - a.total).map((t) => el('tr', {},
    el('td', { class: 'name' }, el('button', { type: 'button', class: 'plain', onclick: () => window.App.showTheme(t.code) }, t.name)), el('td', { class: 'n strong' }, one(t.total)), el('td', {}, t.draft ? 'Draft' : 'Signed off'), el('td', { class: 'why' }, t.reason), M.CRITERIA.map((c) => el('td', { class: 'n', style: shade(M.rating(t.points[c.k], c.max)) }, M.round(t.points[c.k], 1)))))));

  // ---- questions that only make sense inside one theme, answered by the visitor
  const questions = {}, KEEP = window.App.KEY + ':fit', FIRST = 5;
  M.parseCSV(window.QUESTIONS_CSV).forEach((q) => (questions[q.theme] = questions[q.theme] || []).push(q));
  let fit = {}; try { fit = JSON.parse(localStorage.getItem(KEEP)) || {}; } catch { /* starts empty */ }
  const has = (r, code) => r.themes.some((t) => String(parseInt(t, 10)) === String(code)), fitPick = $('fit-theme');
  themeList.slice().sort((a, b) => b.total - a.total).forEach((t) => { if (questions[t.code]) fitPick.append(new Option(t.name, t.code)); });
  function drawFit() {
    const code = fitPick.value, qs = questions[code], chosen = window.App.chosen().filter((r) => has(r, code));
    const rows = chosen.length ? chosen : window.App.scored().filter((r) => has(r, code) && r.revenue > 0).sort((a, b) => b.score - a.score || b.revenue - a.revenue).slice(0, FIRST);
    const totals = rows.map(() => el('td', { class: 'n strong' })), mark = () => rows.forEach((r, i) => {
      const given = qs.map((q) => (fit[r.id] || {})[code + q.label]).filter(Boolean);
      totals[i].textContent = given.length === qs.length ? Math.round((100 * given.reduce((a, b) => a + b - 1, 0)) / (4 * qs.length)) : '–';
    });
    mark();
    $('fit').replaceChildren(el('p', { class: 'note' }, !rows.length ? 'No idea in this theme yet.' : chosen.length ? 'Showing the ideas you ticked for Compare in this theme.' : `Showing the ${rows.length} highest-scoring ideas in this theme. Tick ideas in the Ideas tab to rate those instead.`),
      ...(rows.length ? [el('dl', {}, qs.flatMap((q) => [el('dt', {}, q.label), el('dd', {}, q.question)])), el('div', { class: 'scroll' }, table([['Idea', 'name'], ...qs.map((q) => [q.label, '']), ['Out of 100', 'n']], rows.map((r, i) => el('tr', {}, el('td', { class: 'name' }, r.name),
        qs.map((q) => { const s = el('select', { 'aria-label': `${q.label} for ${r.name}`, onchange: () => { (fit[r.id] = fit[r.id] || {})[code + q.label] = +s.value; try { localStorage.setItem(KEEP, JSON.stringify(fit)); } catch { /* works without saving */ } mark(); } }, ['–', 1, 2, 3, 4, 5].map((v) => new Option(v, v === '–' ? 0 : v))); s.value = (fit[r.id] || {})[code + q.label] || 0; return el('td', {}, s); }), totals[i]))))] : []));
  }
  fitPick.addEventListener('change', drawFit); window.drawFit = drawFit; drawFit();
  drawPicks(); draw();
})();
