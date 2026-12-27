// The Ideas and Compare tabs, opening a CSV, and moving between tabs.
(function () {
  const M = window.Model, C = window.Charts, T = window.Takeaways, { el, count, money, short, one, themeNames } = C, $ = (id) => document.getElementById(id);
  const PAGE = 50, TRAY_MAX = 20, SET = window.IDEAS, KEY = SET.sample ? 'starter-ideas:v1' : 'starter-ideas:' + SET.key, TARGETS = [10000, 20000];
  const plural = (n, word) => count(n) + ' ' + word + (n === 1 ? '' : 's');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const themeScore = (r) => (r.decision == null ? '' : el('span', {}, one(r.decision), r.draft ? el('small', {}, 'draft') : null));
  const shade = (rating) => `background:color-mix(in srgb,var(--ink) ${Math.round(((rating - 1) / 4) * 20)}%,transparent)`;

  const alts = M.readDecision(window.DECISION_CSV), themeList = M.readThemes(window.THEMES_CSV), themeScores = Object.fromEntries(themeList.map((t) => [t.code, t]));
  const defaultWeights = () => Object.fromEntries(M.SIGNALS.map(([k, , w]) => [k, w]));
  let ideas = [], scored = [], view = [], anyTheme = [], recentYear = 2025, isBuiltIn = true;
  let filters = { ...M.DEFAULT_FILTERS }, flip = false, shown = PAGE, open = null, price = 49, weights = defaultWeights(), tray = (SET.compare || []).slice(0, TRAY_MAX), chart = 'top', compareChart = 'pairs';

  // ---- saved between visits: the compare list, the weights and the chosen charts
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    if (Array.isArray(s.tray)) tray = s.tray.map(String).slice(0, TRAY_MAX);
    M.SIGNALS.forEach(([k]) => { if (s.weights && s.weights[k] >= 0 && s.weights[k] <= 5) weights[k] = +s.weights[k]; });
    if (s.chart) chart = s.chart; if (s.compareChart) compareChart = s.compareChart;
  } catch { /* starts fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ tray, weights, chart, compareChart })); } catch { /* works without saving */ } };

  // ---- the window for takeaways and short explanations
  const info = $('info');
  function showInfo(title, ...body) { $('info-title').textContent = title; $('info-body').replaceChildren(...body); info.showModal(); info.scrollTop = 0; }
  $('info-close').addEventListener('click', () => info.close());
  info.addEventListener('click', (event) => { if (event.target === info) info.close(); });
  function showTakeaways(title, about, result, fewText) {
    const heads = ['What the data says', 'What it means for you', 'What to consider'];
    showInfo(title, el('p', { class: 'note' }, about), result.list.length ? el('div', { class: 'takes' }, el('div', { class: 'take heads', 'aria-hidden': 'true' }, heads.map((h) => el('b', {}, h))),
      result.list.map((t) => el('div', { class: 'take' }, t.map((text, i) => el('p', {}, el('b', {}, heads[i]), text))))) : el('p', {}, fewText));
  }
  const HELP = {
    score: ['The screen score', 'A first filter from 0 to 100. It rewards founder-reported revenue, a reachable size, a small team, a low starting cost, recurring income and free ways to find customers. Press "Change score weights" to decide how much each one counts. It can\'t see competition or how hard something is to sell.'],
    ii: ['The II Venture Score', 'Ishafizan\'s Index for ventures. It rates an idea\'s theme, from 0 to 100, as a venture for one Python developer working alone from Malaysia. It does not rate the business itself, so ideas with the same main theme share it. Claude, an AI model, gave the scores using the author\'s rubric. "Draft" means the author hasn\'t reviewed it yet. Treat themes less than 5 points apart as level. The Decision tab shows every score and the reason for it.'],
  };

  // ---- data
  function load(text, label) {
    ideas = M.readIdeas(text); isBuiltIn = !label;
    const years = ideas.map((r) => r.year).filter(Boolean);
    recentYear = (years.length ? Math.max(...years) : new Date().getFullYear()) - 1;
    $('recent-option').textContent = recentYear + ' or later';
    $('source').textContent = !label ? (SET.sample ? `Sample data: ${count(ideas.length)} made-up businesses.` : `${count(ideas.length)} businesses, collected from ${SET.from}. Last update: ${SET.updated}`) : `Showing ${label}, ${count(ideas.length)} businesses. It stays in this browser tab.`;
    $('back').hidden = isBuiltIn; $('file-error').hidden = true;
    open = null; filters = { ...M.DEFAULT_FILTERS }; $('f-q').value = ''; rescore();
  }
  $('file').addEventListener('change', async (event) => {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    try { load(await file.text(), file.name); } catch (error) { $('file-error').textContent = `Couldn't open ${file.name}. ${error.message}`; $('file-error').hidden = false; }
  });
  $('back').addEventListener('click', () => load(SET.csv));

  function rescore() { scored = M.scoreIdeas(ideas, weights, themeScores); refresh(); drawCompare(); }
  function refresh() {
    view = M.filterIdeas(scored, filters, recentYear, flip);
    anyTheme = filters.theme ? M.filterIdeas(scored, { ...filters, theme: '' }, recentYear) : view;
    drawThemeMenu(); drawControls(); drawLede(); drawChart(); drawTable();
  }
  function setFilters(change, fresh) { filters = { ...(fresh ? M.DEFAULT_FILTERS : filters), ...change }; if ('sort' in change || fresh) flip = false; if (fresh || 'q' in change) $('f-q').value = filters.q; shown = PAGE; refresh(); }

  // ---- filters
  const controls = [...document.querySelectorAll('[data-f]')];
  let typing;
  controls.forEach((c) => {
    if (c.type === 'search') c.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { filters.q = c.value; shown = PAGE; refresh(); }, 200); });
    else c.addEventListener('change', () => setFilters({ [c.dataset.f]: c.value }));
  });
  const STARTS = { solo: ['Run by one person', { team: '1' }], fresh: ['Recent and founder-reported', { ev: 'Reported', age: 'recent' }], short: ['Shortlisted by the author', { theme: '*' }] };
  const sameFilters = (a, b) => Object.keys(M.DEFAULT_FILTERS).every((k) => k === 'sort' || a[k] === b[k]);
  document.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => { const f = STARTS[b.dataset.start][1]; setFilters(sameFilters(filters, { ...M.DEFAULT_FILTERS, ...f }) ? {} : f, true); }));

  function drawControls() {
    controls.forEach((c) => { if (c.type !== 'search') c.value = filters[c.dataset.f]; });
    document.querySelectorAll('[data-start]').forEach((b) => { const [label, f] = STARTS[b.dataset.start], all = { ...M.DEFAULT_FILTERS, ...f }; b.textContent = `${label} (${count(M.filterIdeas(scored, all, recentYear).length)})`; b.setAttribute('aria-pressed', String(sameFilters(filters, all))); });
    const used = Object.keys(M.DEFAULT_FILTERS).filter((k) => k !== 'sort' && filters[k] !== M.DEFAULT_FILTERS[k]);
    const words = (k) => { if (k === 'q') return `Search: ${filters.q}`; const c = $('f-' + k), text = c.selectedOptions[0] ? c.selectedOptions[0].textContent.replace(/ \([\d,]+\)$/, '') : filters[k]; return `${c.closest('label').firstChild.textContent.trim()}: ${text}`; };
    $('tags').replaceChildren(...(used.length ? [...used.map((k) => el('button', { type: 'button', 'aria-label': 'Remove filter. ' + words(k), onclick: () => setFilters({ [k]: M.DEFAULT_FILTERS[k] }) }, words(k), el('span', { 'aria-hidden': 'true' }, ' ×'))), el('button', { type: 'button', class: 'plain', onclick: () => setFilters({}, true) }, 'Clear all')] : []));
  }
  // Themes in their groups, each with the number of ideas it would show under the other filters in use.
  function drawThemeMenu() {
    const n = {}, names = {}, groups = {};
    ideas.forEach((r) => r.themes.forEach((t) => { const k = parseInt(t, 10); n[k] = 0; names[k] = t.replace(/^\d+ /, ''); }));
    anyTheme.forEach((r) => r.themes.forEach((t) => { n[parseInt(t, 10)]++; }));
    Object.keys(n).forEach((k) => { const g = themeScores[k] ? themeScores[k].group : 'Other themes'; (groups[g] = groups[g] || []).push(+k); });
    const order = [...new Set(themeList.map((t) => t.group)), 'Other themes'].filter((g) => groups[g]);
    $('f-theme').replaceChildren(new Option('Any', ''), new Option('Shortlisted only', '*'), ...order.map((g) => { const box = el('optgroup', { label: g }); groups[g].forEach((k) => box.append(new Option(`${names[k]} (${count(n[k])})`, String(k)))); return box; }));
  }
  function drawLede() {
    const w = view.filter((r) => r.revenue > 0), n = w.length, reported = w.filter(C.reported).length, checked = w.filter((r) => r.date || r.basis).length, recent = w.filter((r) => r.year != null && r.year >= recentYear).length;
    $('lede').textContent = !n ? 'No idea with a revenue figure matches these filters.'
      : (n === 1 ? 'One idea matches, with ' + (reported ? 'a figure from its founder.' : 'an estimated figure.') : (reported === n ? `All ${count(n)} of these revenue figures come from the founders.` : `${reported ? count(reported) : 'None'} of these ${count(n)} revenue figures come from the founders; the rest are estimates.`))
        + (checked ? ` ${recent ? count(recent) : 'None'} of the ${count(checked)} with a checked date ${recent === 1 ? 'is' : 'are'} from ${recentYear} or later.` : '');
  }

  // ---- charts
  const CHARTS = {
    top: ['Top 20', 'What do the first 20 ideas earn?', 'Ideas appear in the same order as the table, so this chart follows your filters and sorting. Further right means more revenue. The scale grows in steps: each labelled line is several times the one before it, so a small gap on the right is a large amount of money. Press a name to see the idea.'],
    themes: ['Themes', 'What does a typical business in each theme earn?', 'The bar covers the middle half of a theme\'s ideas: a quarter earn less, a quarter earn more. The dark mark is the idea in the middle. A long bar means earnings vary widely, so the theme alone tells you little. An idea with several themes counts in each. Press a theme to filter by it.'],
    map: ['Best themes', 'Which themes suit a solo developer and also earn well?', 'Each circle is a theme. Further right means a higher II Venture Score, so it suits one developer in Malaysia better. Higher means its middle idea earns more. Bigger means more ideas. Themes in the top right do well on both. A dashed outline means the II Venture Score is a draft. Themes with fewer than 10 ideas are left out.'],
    flow: ['Flow', 'Where does the reliable evidence sit?', 'Follow a band from left to right. Its thickness is the number of ideas. The same ideas appear in all three columns: first by theme group, then by who gave the revenue figure, then by how much they earn. Green bands are founder-reported.'],
    dates: ['Dates', 'How old are the revenue figures?', 'Each dot is an idea. Further right means a more recent figure, and higher means more revenue. Ideas whose date is unknown or not checked sit in the strip on the left. Dots are nudged sideways by up to a few weeks so that they don\'t hide each other. An old figure says little about today.'],
    team: ['Team size', 'What can a small team reach?', 'Each dot is an idea, placed by revenue, in the row for its team size. The dark line is the idea in the middle, with its revenue beside it. Only ideas with a known team size are shown, so treat this as a sample.'],
    growth: ['Finding customers', 'How do businesses in each theme find customers?', 'Each bar shows the share of a theme\'s ideas that list a channel. The most common channel in each row is darker. The source lists only the first one or two channels per business, so real use is higher than shown. Themes with fewer than 10 ideas are left out.'],
  };
  const COMPARE = {
    pairs: ['Scatter', 'Which one combines a good score with good revenue?', 'Each dot is an idea you chose. Further right means a higher screen score, and higher means more revenue. The top right has both. If a name is missing, point at its dot.'],
    signals: ['Signals', 'What pulls each idea\'s score down?', 'Each bar shows how well an idea does on one signal, from 0 to 1. Full bars are faded so that the weak spots stand out. A weak spot matters more if you gave that signal a high weight.'],
    flow: ['Flow', 'How do the chosen ideas split?', 'Follow a band from left to right. Its thickness is the number of ideas: first by main theme, then by who gave the revenue figure, then by how much they earn. Green bands are founder-reported.'],
  };
  function switcher(box, list, now, choose) { box.replaceChildren(...Object.entries(list).map(([k, v]) => el('button', { type: 'button', 'aria-pressed': String(k === now), onclick: () => choose(k) }, v[0]))); }
  function drawChart() {
    if (!CHARTS[chart]) chart = 'top';
    const [, title, how] = CHARTS[chart];
    switcher($('switch'), CHARTS, chart, (k) => { chart = k; save(); drawChart(); });
    $('chart-title').textContent = title; $('chart-how').textContent = how;
    $('legend').hidden = !['top', 'dates', 'team', 'flow'].includes(chart); $('legend-top').hidden = chart !== 'dates' || view.length <= 20;
    C.draw(chart, $('chart'), { rows: view, anyTheme, themeList, theme: filters.theme, recentYear, open, onTheme: (code) => setFilters({ theme: filters.theme === String(code) ? '' : String(code) }), onIdea: (id) => { setOpen(id, true); const row = $('rows').querySelector('.open'); if (row) row.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); } });
  }
  $('key-ideas').addEventListener('click', () => {
    const tags = [...$('tags').querySelectorAll('button:not(.plain)')].map((b) => b.firstChild.textContent), result = T.forIdeas({ rows: view, anyTheme, theme: filters.theme, themeList, recentYear });
    showTakeaways('Key takeaways', tags.length ? `For ${plural(view.length, 'idea')} with these filters: ${tags.join('; ')}. Change the filters and these change too.` : `For all ${plural(view.length, 'idea')} shown. Filter the list and these change too.`, result, `Only ${plural(result.few, 'idea')} with a revenue figure ${result.few === 1 ? 'matches' : 'match'}. That is too few to draw a lesson from. Remove a filter to see takeaways.`);
  });

  // ---- table
  const heads = [...document.querySelectorAll('[data-sort]')];
  heads.forEach((th) => { const label = th.textContent, help = HELP[th.dataset.help]; th.replaceChildren(el('button', { type: 'button', onclick: () => { const k = th.dataset.sort; flip = filters.sort === k ? !flip : false; filters.sort = k; shown = PAGE; refresh(); } }, label), ...(help ? [el('button', { type: 'button', class: 'help', 'aria-label': 'What is the ' + label + '?', onclick: () => showInfo(help[0], el('p', {}, help[1])) }, '?')] : [])); });
  const columns = () => [...document.querySelectorAll('.ideas th')].filter((th) => th.offsetParent).length || 8;   // narrow screens hide some
  function setOpen(id, keep) { open = open === id && !keep ? null : id; drawChart(); drawTable(); }
  const tickBox = (r) => el('input', { type: 'checkbox', 'aria-label': 'Compare ' + r.name, checked: tray.includes(r.id), disabled: tray.length >= TRAY_MAX && !tray.includes(r.id), onchange: (event) => setTray(event.target.checked ? tray.concat(r.id) : tray.filter((x) => x !== r.id)) });
  const revenueCell = (r) => el('span', { class: 'rev' }, r.evidence === 'None' ? null : el('span', { class: 'dot' + (C.reported(r) ? ' solid' : ''), role: 'img', 'aria-label': C.reported(r) ? 'Founder-reported' : 'Estimate' }), money(r.revenue));

  function drawTable() {
    $('count').textContent = plural(view.length, 'idea');
    heads.forEach((th) => { if (th.dataset.sort === filters.sort) { const up = ['team', 'cost', 'name'].includes(filters.sort) !== flip; th.setAttribute('aria-sort', up ? 'ascending' : 'descending'); } else th.removeAttribute('aria-sort'); });
    const best = view[0], tied = best && filters.sort === 'score' && !flip ? view.filter((r) => r.score === best.score).length : 0;
    $('ties').textContent = tied > 1 ? `${count(tied)} ideas tie for first with a score of ${best.score}. Among ties, higher revenue comes first, so the order at the top means little.` : '';
    const rows = view.slice(0, shown), picked = open && !rows.some((r) => r.id === open) ? view.find((r) => r.id === open) : null;
    const body = $('rows'); body.replaceChildren();
    (picked ? [picked, ...rows] : rows).forEach((r) => {
      const isOpen = r.id === open, toggle = () => setOpen(r.id);
      const tr = el('tr', { class: 'row' + (isOpen ? ' open' : ''), onclick: (event) => { if (!event.target.closest('button,input,a')) toggle(); } },
        el('td', {}, tickBox(r)),
        el('td', {}, el('div', { class: 'idea' }, el('button', { type: 'button', 'aria-expanded': String(isOpen), onclick: () => { toggle(); const b = body.querySelector('.open .idea button'); if (b) b.focus({ preventScroll: true }); } }, r.name), isOpen ? null : el('span', {}, r.description))),
        el('td', { class: 'n' }, revenueCell(r)), el('td', { class: 'date' }, r.dated + (r.date && r.basis === 'story' ? ' story' : '')),
        el('td', { class: 'n team' }, count(r.team)), el('td', { class: 'n cost' }, money(r.startCost)), el('td', { class: 'theme' }, r.type === 'Non-software' ? 'Non-software' : themeNames(r)[0] || 'Unclear', r.themes.length > 1 ? el('span', { title: themeNames(r).slice(1).join(', ') }, ` +${r.themes.length - 1}`) : null), el('td', { class: 'n strong' }, r.score), el('td', { class: 'n dec' }, themeScore(r)));
      body.append(tr); if (isOpen) body.append(detailRow(r));
    });
    if (!rows.length) body.append(el('tr', {}, el('td', { colspan: columns(), class: 'empty' }, 'No ideas match. Remove one of the filters above the chart, or press "Clear all".')));
    $('shown').textContent = view.length ? `Showing ${count(rows.length)} of ${count(view.length)}` : '';
    $('more').hidden = view.length <= shown; $('fill').disabled = !view.length;
  }
  $('more').addEventListener('click', () => { shown += PAGE; drawTable(); });

  function detailRow(r) {
    const need = TARGETS.map(() => el('b')), work = () => need.forEach((b, i) => { b.textContent = price > 0 ? count(Math.ceil(TARGETS[i] / price)) : '–'; });
    const fact = (label, value) => (value == null || value === '' || value === '–' ? [] : [el('dt', {}, label), el('dd', {}, value)]);
    work();
    return el('tr', { class: 'detail' }, el('td', { colspan: columns() }, el('div', {}, r.description),
      el('div', { class: 'detail-grid' },
        el('div', {}, el('dl', { class: 'facts' }, fact('Evidence', { Reported: 'Founder-reported', Estimated: 'Estimate', None: 'No figure' }[r.evidence]), fact('Figure dated', r.date && r.basis === 'story' ? r.dated + ', when the story was published' : r.dated), fact('Business model', r.model), fact('Growth', r.growth), fact('Customers', r.customers),
          fact('Team', count(r.team)), fact('Founded', r.founded == null ? '' : String(r.founded)), fact('Cost to start', money(r.startCost)), fact('Solo score', count(r.solo)), fact('Type', r.type), fact(r.themes.length > 1 ? 'Themes' : 'Theme', themeNames(r).join(', ')),
          r.decision == null ? [] : [el('dt', {}, 'II Venture Score'), el('dd', {}, one(r.decision) + (r.draft ? ' (draft) ' : ' '), el('button', { type: 'button', class: 'plain', onclick: () => { go('decision'); const d = $('theme-scores'); d.open = true; d.scrollIntoView(); } }, 'See why'))], fact('Shortlisted', r.shortlisted ? 'Yes' : '')),
          r.url ? el('p', {}, el('a', { href: r.url, target: '_blank', rel: 'noopener' }, 'Open the listing')) : null),
        el('div', {}, el('h3', {}, `Why it scores ${r.score}`), M.SIGNALS.map(([k, label]) => el('div', { class: 'bar' }, label, el('i', {}, el('b', { style: `width:${r.signals[k] * 100}%` })), String(M.round(r.signals[k], 2))))),
        el('div', { class: 'calc' }, el('h3', {}, 'Customers needed'), el('label', {}, 'Price a month in US dollars', el('input', { type: 'number', id: 'price', min: 1, value: price, oninput: (event) => { price = +event.target.value; work(); } })),
          TARGETS.map((t, i) => el('p', {}, need[i], ` to reach ${short(t)} a month`))))));
  }

  // ---- score weights
  const sliders = M.SIGNALS.map(([k, label]) => {
    const out = el('output', { for: 'w-' + k }, String(weights[k])), input = el('input', { type: 'range', id: 'w-' + k, min: 0, max: 5, step: 1, value: weights[k], oninput: () => { weights[k] = +input.value; out.textContent = input.value; save(); rescore(); } });
    return { k, input, out, node: el('label', {}, label, input, out) };
  });
  $('weights').append(...sliders.map((s) => s.node), el('button', { type: 'button', onclick: () => { weights = defaultWeights(); sliders.forEach((s) => { s.input.value = weights[s.k]; s.out.textContent = weights[s.k]; }); save(); rescore(); } }, 'Back to the starting weights'));
  $('weights-toggle').addEventListener('click', () => { const w = $('weights'); w.hidden = !w.hidden; $('weights-toggle').setAttribute('aria-expanded', String(!w.hidden)); $('weights-toggle').textContent = w.hidden ? 'Change score weights' : 'Hide score weights'; });

  // ---- compare
  function setTray(ids) { tray = ids.slice(0, TRAY_MAX); save(); drawTable(); drawCompare(); }
  $('fill').addEventListener('click', () => { setTray(view.slice(0, TRAY_MAX).map((r) => r.id)); go('compare'); });
  $('tray-clear').addEventListener('click', () => setTray([]));
  const chosen = () => scored.filter((r) => tray.includes(r.id)).sort((a, b) => b.score - a.score || (b.revenue ?? -1) - (a.revenue ?? -1));
  function drawCompareChart() {
    if (!COMPARE[compareChart]) compareChart = 'pairs';
    const [, title, how] = COMPARE[compareChart];
    switcher($('compare-switch'), COMPARE, compareChart, (k) => { compareChart = k; save(); drawCompareChart(); });
    $('compare-chart-title').textContent = title; $('compare-how').textContent = how; $('compare-legend').hidden = compareChart === 'signals';
    C.draw(compareChart, $('compare-chart'), { rows: chosen(), themeList, fine: true });
  }
  $('key-compare').addEventListener('click', () => showTakeaways('Key takeaways', `For the ${plural(tray.length, 'idea')} you chose. Add or remove one and these change too.`, T.forCompare(chosen(), themeList), 'Choose at least two ideas to compare.'));
  function drawCompare() {
    const rows = chosen(), some = rows.length > 1;
    $('tray-count').textContent = rows.length ? `(${rows.length})` : '';
    $('compare-title').textContent = rows.length ? `${plural(rows.length, 'idea')} side by side` : 'Nothing to compare yet';
    $('compare-empty').hidden = some; $('tray-clear').hidden = !rows.length; $('key-compare').hidden = !some; $('compare-figure').hidden = !some;
    if (some) drawCompareChart();
    $('compare-body').replaceChildren(...(!rows.length ? [] : [
      el('p', { class: 'note' }, 'Signals are rated from 1 (poor) to 5 (excellent). Stronger shading is better.'),
      el('div', { class: 'scroll' }, el('table', { class: 'grid' },
        el('thead', {}, el('tr', {}, el('th', { class: 'name' }, 'Idea'), el('th', { class: 'n' }, 'Revenue a month'), M.SIGNALS.map(([, label]) => el('th', { class: 'n' }, label)), el('th', { class: 'n' }, 'Score'), el('th', {}, 'Main theme'), el('th', { class: 'n' }, 'II Venture Score'), el('th', {}, el('span', { class: 'sr' }, 'Remove')))),
        el('tbody', {}, rows.map((r) => el('tr', {}, el('td', { class: 'name' }, r.name), el('td', { class: 'n' }, revenueCell(r)),
          M.SIGNALS.map(([k]) => { const v = 1 + 4 * r.signals[k]; return el('td', { class: 'n', style: shade(v) }, one(v)); }),
          el('td', { class: 'n strong' }, r.score), el('td', {}, themeNames(r)[0] || ''), el('td', { class: 'n' }, themeScore(r)),
          el('td', {}, el('button', { type: 'button', 'aria-label': 'Remove ' + r.name, onclick: () => setTray(tray.filter((x) => x !== r.id)) }, 'Remove'))))))),
    ]));
  }

  // ---- tabs, each with its own address
  const tabs = [...document.querySelectorAll('[data-tab]')].filter((t) => SET.sample || t.dataset.when !== 'sample');
  function show(name) {
    if (!tabs.some((t) => t.dataset.tab === name)) name = 'ideas';
    tabs.forEach((t) => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $(t.dataset.tab).hidden = !on; });
    if (name === 'ideas') { drawChart(); drawTable(); } else if (name === 'compare' && tray.length > 1) drawCompareChart(); else if (name === 'decision' && window.drawFit) window.drawFit();
  }
  function go(name) { show(name); if (location.hash.slice(1) !== name) location.hash = name; }
  tabs.forEach((t, i) => { t.addEventListener('click', () => go(t.dataset.tab)); t.addEventListener('keydown', (event) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (d) { const next = tabs[(i + d + tabs.length) % tabs.length]; next.focus(); go(next.dataset.tab); } }); });
  addEventListener('hashchange', () => show(location.hash.slice(1)));

  window.App = { alts, themeList, shade, KEY, chosen, scored: () => scored, showTheme: (code) => { setFilters({ theme: String(code) }, true); go('ideas'); $('switch').scrollIntoView(); } };
  // A page built around a collected list always shows that list, so it has no "Open your own CSV".
  $('open-own').hidden = !SET.sample;
  document.querySelectorAll('[data-when]').forEach((e) => { e.hidden = (e.dataset.when === 'sample') !== !!SET.sample; });
  if (!SET.sample) $('collected-note').textContent = `This page shows ${count(M.parseCSV(SET.csv).length)} businesses, collected from ${SET.from}. Last update: ${SET.updated}. The list belongs to its source, so keep this page private unless you have permission to share it.`;
  load(SET.csv);
  show(location.hash.slice(1));
  $('btc-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('btc').textContent); $('btc-said').textContent = 'Copied. Check it after you paste.'; }
    catch { getSelection().selectAllChildren($('btc')); $('btc-said').textContent = 'Selected. Copy it from here.'; }
  });
  // Charts are drawn to the width they have, so they are drawn again when it changes.
  [['chart', () => { drawChart(); drawTable(); }], ['compare-chart', drawCompareChart]].forEach(([id, draw]) => { let width = $(id).clientWidth; new ResizeObserver(() => { const w = $(id).clientWidth; if (w && w !== width) { width = w; draw(); } }).observe($(id)); });
})();
