// Drawings for the Ideas, Compare and Decision tabs. Each takes a box, the rows to draw and what to do when something is pressed.
// Green ink means one thing everywhere: the founder reported the figure.
(function () {
  const M = window.Model, NS = 'http://www.w3.org/2000/svg';
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat().filter((x) => x != null));
    return e;
  };
  const count = (v) => (v == null ? '–' : v.toLocaleString('en-US'));
  const money = (v) => (v == null ? '–' : '$' + v.toLocaleString('en-US'));
  const short = (v) => (v >= 1e9 ? '$' + M.round(v / 1e9, 1) + 'B' : v >= 1e6 ? '$' + M.round(v / 1e6, 1) + 'M' : v >= 1000 ? '$' + M.round(v / 1000, 1) + 'K' : '$' + Math.round(v));
  const one = (v) => (v == null ? '–' : v.toFixed(1));
  const quantile = (list, p) => { const s = [...list].sort((a, b) => a - b), at = (s.length - 1) * p, i = Math.floor(at); return s.length ? s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (at - i) : null; };
  const reported = (r) => r.evidence === 'Reported';
  const nudge = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 - 0.5; };
  const FEW = 10;   // below this many ideas a theme's middle says little
  const themeNames = (r) => r.themes.map((t) => t.replace(/^\d+ /, ''));

  // ---- shared parts
  function canvas(box, W, H, label) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label);
    const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; svg.append(e); return e; };
    box.append(svg); return { svg, add };
  }
  const nothing = (box, text) => { box.append(el('p', { class: 'empty' }, text || 'Nothing to draw. Remove a filter to see ideas here.')); };
  const logScale = (values) => { let lo = Math.log10(Math.min(...values)), hi = Math.log10(Math.max(...values)); if (hi - lo < 0.6) { const m = (lo + hi) / 2; lo = m - 0.3; hi = m + 0.3; } return { lo: lo - 0.08, hi: hi + 0.08, pos: (v) => (Math.log10(v) - (lo - 0.08)) / (hi - lo + 0.16) }; };
  const logTicks = (s, most = 6) => {
    const inside = (v) => Math.log10(v) >= s.lo && Math.log10(v) <= s.hi, all = (steps) => { const out = []; for (let p = Math.floor(s.lo); p <= s.hi; p++) steps.forEach((m) => { if (inside(m * 10 ** p)) out.push(m * 10 ** p); }); return out; };
    const tens = all([1]), list = tens.length > 2 ? tens : all([1, 3]).length > 2 ? all([1, 3]) : all([1, 2, 3, 5, 7]), every = Math.ceil(list.length / most);
    return list.filter((v, i) => i % every === 0);
  };
  // One tooltip per drawing, shown for the nearest point.
  function hover(box, svg, points, words, onPick) {
    const tip = el('div', { class: 'tip', hidden: true }), W = svg.clientWidth || +svg.getAttribute('width');
    const near = (event) => { const b = svg.getBoundingClientRect(), px = event.clientX - b.left, py = event.clientY - b.top; let best = null, d = 16; points.forEach((p) => { const q = Math.hypot(p.x - px, p.y - py) - (p.r || 0); if (q <= d) { d = q; best = p; } }); return best; };
    svg.addEventListener('pointermove', (event) => {
      const p = near(event); svg.style.cursor = p && onPick ? 'pointer' : ''; tip.hidden = !p; if (!p) return;
      const [title, text] = words(p.item); tip.replaceChildren(el('b', {}, title), text);
      tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, p.x - tip.offsetWidth / 2)) + 'px'; tip.style.top = (p.y > tip.offsetHeight + 14 ? p.y - tip.offsetHeight - 12 : p.y + 12) + 'px';
    });
    svg.addEventListener('pointerleave', () => { tip.hidden = true; });
    if (onPick) svg.addEventListener('click', (event) => { const p = near(event); if (p) onPick(p.item); });
    box.append(tip);
  }
  const ideaWords = (r) => [r.name, `${money(r.revenue)} a month, ${reported(r) ? 'founder-reported' : 'estimate'}. ${r.date ? 'Dated ' + r.dated : 'No date'}. Score ${r.score}${r.themes.length ? '. ' + themeNames(r)[0] : ''}.`];
  // Places labels so that none overlap another label or a point; what doesn't fit is left to the tooltip.
  function labels(add, W, H, items) {
    const taken = items.map((p) => [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]), hits = (b) => taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
    items.forEach((p) => {
      const t = add('text', { class: 'name' }, p.label), w = t.getComputedTextLength(), g = p.r + 5;
      const spots = [[p.x + g, p.y + 4, 'start'], [p.x - g - w, p.y + 4, 'start'], [p.x - w / 2, p.y - g - 1, 'start'], [p.x - w / 2, p.y + g + 11, 'start']];
      const ok = spots.find(([x, y]) => { const b = [x - 1, y - 11, x + w + 1, y + 3]; return b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && !hits(b); });
      if (!ok) { t.remove(); return; }
      t.setAttribute('x', ok[0]); t.setAttribute('y', ok[1]); taken.push([ok[0] - 1, ok[1] - 11, ok[0] + w + 1, ok[1] + 3]);
    });
  }
  // Rows of an HTML chart: a name to press, then a strip on a shared money scale, then a number.
  function strips(box, scale, rows, heads) {
    const ticks = logTicks(scale, box.clientWidth < 600 ? 3 : 6), at = (v) => `left:${scale.pos(v) * 100}%`;
    box.append(el('div', { class: 'strips' },
      el('div', { class: 'srow shead' }, el('span', {}, heads[0]), el('span', { class: 'axis' }, ticks.map((v) => el('i', { style: at(v) }, short(v)))), el('span', { class: 'n' }, heads[1])),
      rows.map((r) => el('div', { class: 'srow' + (r.faint ? ' faint' : '') + (r.on ? ' on' : '') }, el('button', { type: 'button', onclick: r.pick, 'aria-pressed': r.on == null ? null : String(!!r.on) }, r.name, r.sub ? el('small', {}, r.sub) : null),
        el('span', { class: 'track', role: 'img', 'aria-label': r.aria, title: r.aria }, ticks.map((v) => el('u', { style: at(v) })), r.marks(at, scale)), el('span', { class: 'n' }, r.value)))));
  }

  // ---- ideas: the first 20 rows of the table
  function top(box, c) {
    const rows = c.rows.slice(0, 20).filter((r) => r.revenue > 0);
    if (!rows.length) return nothing(box, 'No idea with a revenue figure matches these filters.');
    strips(box, logScale(rows.map((r) => r.revenue)), rows.map((r) => ({
      name: `${c.rows.indexOf(r) + 1}. ${r.name}`, sub: themeNames(r)[0] || '', pick: () => c.onIdea(r.id), on: r.id === c.open, aria: ideaWords(r)[1], value: String(r.score),
      marks: (at, scale) => [el('span', { class: 'dot' + (reported(r) ? ' solid' : ''), style: at(r.revenue) }), el('em', { class: scale.pos(r.revenue) > 0.8 ? 'before' : '', style: at(r.revenue) }, short(r.revenue))],
    })), ['Idea', 'Score']);
  }

  // ---- ideas: revenue against the date of the figure, undated ones in a strip of their own
  function dates(box, c) {
    const rows = c.rows.filter((r) => r.revenue > 0), W = box.clientWidth, H = W < 600 ? 320 : 380;
    if (!rows.length) return nothing(box);
    const { svg, add } = canvas(box, W, H, `Scatter chart of ${count(rows.length)} ideas: revenue a month against the date of the figure. The table below lists the same ideas.`);
    const top = 14, bottom = H - 30, left = 56, stripW = W < 600 ? 62 : 120, x0 = left + stripW + 18, x1 = W - 14, s = logScale(rows.map((r) => r.revenue)), y = (v) => bottom - s.pos(v) * (bottom - top);
    const dated = rows.filter((r) => r.date), at = (r) => r.year + (+r.date.slice(5) - 0.5) / 12;
    const start = dated.length ? Math.min(...dated.map((r) => r.year)) : c.recentYear, end = Math.max(start + 1, dated.length ? Math.max(...dated.map((r) => r.year)) + 1 : 0), x = (t) => x0 + ((t - start) / (end - start)) * (x1 - x0);
    add('rect', { class: 'undated', x: left, y: top - 8, width: stripW, height: bottom - top + 8 });
    logTicks(s).forEach((v) => { add('line', { class: 'grid', x1: left, x2: x1, y1: y(v), y2: y(v) }); add('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(v)); });
    const every = Math.ceil((end - start) / Math.max(1, Math.floor((x1 - x0) / 48)));
    for (let year = start; year < end; year += every) add('text', { x: Math.min(x(year + 0.5), x1 - 14), y: H - 8, 'text-anchor': 'middle' }, year);
    add('text', { x: left + stripW / 2, y: H - 8, 'text-anchor': 'middle' }, 'No date');
    const first = new Set(c.rows.slice(0, 20).map((r) => r.id));
    const points = rows.slice().sort((a, b) => first.has(a.id) - first.has(b.id) || reported(a) - reported(b)).map((r) => {
      const p = { item: r, x: r.date ? Math.max(x0, Math.min(x1, x(at(r) + nudge(r.id) * 0.14))) : left + stripW / 2 + nudge(r.id) * (stripW - 16), y: y(r.revenue) };
      add('circle', { cx: p.x, cy: p.y, r: reported(r) ? 4 : 3.4, class: (reported(r) ? 'solid' : '') + (first.has(r.id) || rows.length <= 20 ? '' : ' back') });
      if (first.has(r.id) && rows.length > 20) add('circle', { cx: p.x, cy: p.y, r: 7.5, class: 'ring' });
      if (r.id === c.open) add('circle', { cx: p.x, cy: p.y, r: 11, class: 'ring thick' });
      return p;
    });
    hover(box, svg, points, ideaWords, (r) => c.onIdea(r.id));
  }

  // ---- themes. An idea with several themes counts in each, as in the theme filter.
  function byTheme(rows, themeList) {
    const info = Object.fromEntries(themeList.map((t) => [t.code, t])), found = {};
    rows.forEach((r) => { if (r.revenue > 0) r.themes.forEach((t) => { const code = parseInt(t, 10); (found[code] = found[code] || { code, name: t.replace(/^\d+ /, ''), info: info[code], rows: [] }).rows.push(r); }); });
    return Object.values(found).map((t) => { const v = t.rows.map((r) => r.revenue); return { ...t, n: v.length, low: quantile(v, 0.25), mid: quantile(v, 0.5), high: quantile(v, 0.75) }; });
  }
  function themes(box, c) {
    const list = byTheme(c.anyTheme, c.themeList).sort((a, b) => (b.n >= FEW) - (a.n >= FEW) || b.mid - a.mid);
    if (!list.length) return nothing(box);
    strips(box, logScale(list.flatMap((t) => [t.low, t.high])), list.map((t) => ({
      name: t.name, sub: count(t.n) + (t.n === 1 ? ' idea' : ' ideas') + (t.n < FEW ? ', too few to judge' : ''), pick: () => c.onTheme(t.code), on: String(t.code) === c.theme, faint: t.n < FEW, value: short(t.mid),
      aria: `${t.name}: half the ideas make between ${short(t.low)} and ${short(t.high)} a month, with ${short(t.mid)} in the middle`,
      marks: (at, s) => [el('span', { class: 'box', style: `left:${s.pos(t.low) * 100}%;width:${(s.pos(t.high) - s.pos(t.low)) * 100}%` }), el('span', { class: 'mid', style: at(t.mid) })],
    })), ['Theme', 'Middle']);
  }
  function map(box, c) {
    const list = byTheme(c.anyTheme, c.themeList).filter((t) => t.info && t.n >= FEW), W = box.clientWidth, H = W < 600 ? 420 : 500;
    if (list.length < 2) return nothing(box, `Not enough to compare. This chart needs at least two themes with ${FEW} ideas each.`);
    const { svg, add } = canvas(box, W, H, 'Chart of themes: II Venture Score against the middle revenue of their ideas. The Themes chart lists the same revenue figures.');
    const top = 20, bottom = H - 40, left = 56, right = W - 16, xs = list.map((t) => t.info.total), x0 = Math.floor(Math.min(...xs) / 5) * 5 - 1, x1 = Math.ceil(Math.max(...xs) / 5) * 5 + 1;
    const x = (v) => left + ((v - x0) / (x1 - x0)) * (right - left), s = logScale(list.map((t) => t.mid)), y = (v) => bottom - s.pos(v) * (bottom - top), most = Math.max(...list.map((t) => t.n));
    logTicks(s).forEach((v) => { add('line', { class: 'grid', x1: left, x2: right, y1: y(v), y2: y(v) }); add('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(v)); });
    for (let v = Math.ceil(x0 / 10) * 10; v <= x1; v += 10) add('text', { x: x(v), y: H - 20, 'text-anchor': 'middle' }, v);
    add('text', { x: right, y: H - 4, 'text-anchor': 'end' }, W < 600 ? 'II Venture Score (dashed: draft)' : 'II Venture Score, higher suits the author better. Dashed outline: draft score');
    const mx = quantile(xs, 0.5), my = quantile(list.map((t) => t.mid), 0.5);
    add('line', { class: 'half', x1: x(mx), x2: x(mx), y1: top, y2: bottom }); add('line', { class: 'half', x1: left, x2: right, y1: y(my), y2: y(my) });
    add('text', { class: 'corner', x: right, y: top - 6, 'text-anchor': 'end' }, 'Suits better, earns more');
    const points = list.sort((a, b) => b.n - a.n).map((t) => ({ item: t, label: t.name, x: x(t.info.total), y: y(t.mid), r: 4 + 14 * Math.sqrt(t.n / most) }));
    points.forEach((p) => add('circle', { cx: p.x, cy: p.y, r: p.r, class: 'bubble' + (p.item.info.draft ? ' draft' : '') + (String(p.item.code) === c.theme ? ' on' : '') }));
    if (W >= 600) labels(add, W, H - 40, points.slice().sort((a, b) => b.item.info.total * Math.log10(b.item.mid) - a.item.info.total * Math.log10(a.item.mid)));
    hover(box, svg, points, (t) => [t.name, `II Venture Score ${one(t.info.total)}${t.info.draft ? ' (draft)' : ''}. Middle revenue ${short(t.mid)} a month across ${count(t.n)} ideas.`], (t) => c.onTheme(t.code));
  }

  // ---- flow: three columns of the same ideas, split in different ways
  const BANDS = [['Under $10K', 0, 1e4, 'lt10k'], ['$10K to $50K', 1e4, 5e4 + 1], ['$50K to $300K', 5e4 + 1, 3e5 + 1], ['$300K to $1M', 3e5 + 1, 1e6 + 1], ['Over $1M', 1e6 + 1, Infinity]];
  function flow(box, c) {
    const rows = c.rows.filter((r) => r.revenue > 0), W = box.clientWidth;
    if (!rows.length) return nothing(box);
    const groupOf = Object.fromEntries(c.themeList.map((t) => [t.code, t.group]));
    const first = (r) => (!r.themes.length ? 'No theme' : c.fine ? themeNames(r)[0] : groupOf[parseInt(r.themes[0], 10)] || 'Other themes');
    const split = [first, (r) => (reported(r) ? 'Founder-reported' : 'Estimate'), (r) => BANDS.find((b) => r.revenue >= b[1] && r.revenue < b[2])[0]];
    const order = [null, ['Founder-reported', 'Estimate'], BANDS.map((b) => b[0]).reverse()];
    const cols = split.map((f, i) => { const n = {}; rows.forEach((r) => { const k = f(r); n[k] = (n[k] || 0) + 1; }); const keys = order[i] ? order[i].filter((k) => n[k]) : Object.keys(n).sort((a, b) => n[b] - n[a]); return keys.map((k) => ({ k, n: n[k], out: 0, in: 0 })); });
    const gap = 14, most = Math.max(...cols.map((l) => l.length)), H = Math.max(340, most * 34), unit = (H - 20 - gap * (most - 1)) / rows.length, xs = [0, W * 0.46, W - 10];
    const { svg, add } = canvas(box, W, H, `Flow chart of ${count(rows.length)} ideas from ${c.fine ? 'theme' : 'theme group'} to evidence to revenue band.`);
    cols.forEach((l) => { let y = (H - l.reduce((t, n) => t + n.n * unit, 0) - gap * (l.length - 1)) / 2; l.forEach((n) => { n.y = y; n.h = Math.max(1.5, n.n * unit); y += n.h + gap; }); });
    const points = [];
    [0, 1].forEach((i) => cols[i].forEach((a) => cols[i + 1].forEach((b) => ['Founder-reported', 'Estimate'].forEach((ev) => {
      if ((i === 0 && b.k !== ev) || (i === 1 && a.k !== ev)) return;
      const n = rows.filter((r) => split[i](r) === a.k && split[i + 1](r) === b.k).length; if (!n) return;
      const h = n * unit, y0 = a.y + a.out + h / 2, y1 = b.y + b.in + h / 2, x0 = xs[i] + 10, x1 = xs[i + 1], m = (x0 + x1) / 2; a.out += h; b.in += h;
      add('path', { d: `M${x0},${y0}C${m},${y0} ${m},${y1} ${x1},${y1}`, 'stroke-width': Math.max(1, h), class: 'link' + (ev === 'Founder-reported' ? ' solid' : '') });
      points.push({ item: [`${a.k} to ${b.k}`, `${count(n)} ${n === 1 ? 'idea' : 'ideas'}, ${Math.round((100 * n) / a.n)}% of ${a.k}.`], x: m, y: (y0 + y1) / 2, r: Math.max(4, h / 2) });
    }))));
    cols.forEach((l, i) => l.forEach((n) => { add('rect', { x: xs[i], y: n.y, width: 10, height: n.h, class: 'node' }); add('text', { class: 'name', x: i === 2 ? xs[i] - 7 : xs[i] + 17, y: n.y + n.h / 2 + 4, 'text-anchor': i === 2 ? 'end' : 'start' }, W < 600 && i === 0 ? n.k : `${n.k} (${count(n.n)})`); }));
    hover(box, svg, points, (t) => t);
  }

  // ---- revenue by team size
  const TEAMS = [['One person', 1, 1], ['Two', 2, 2], ['3 to 5', 3, 5], ['6 to 10', 6, 10], ['11 or more', 11, Infinity]];
  function team(box, c) {
    const rows = c.rows.filter((r) => r.revenue > 0 && r.team != null && r.team > 0), W = box.clientWidth, rowH = 62, H = TEAMS.length * rowH + 34;
    if (!rows.length) return nothing(box, 'None of these ideas has a known team size.');
    const { svg, add } = canvas(box, W, H, 'Chart of monthly revenue by team size. The middle of each row is written beside it.');
    const left = W < 600 ? 92 : 170, right = W - 14, s = logScale(rows.map((r) => r.revenue)), x = (v) => left + s.pos(v) * (right - left), points = [];
    logTicks(s, W < 600 ? 4 : 6).forEach((v) => { add('line', { class: 'grid', x1: x(v), x2: x(v), y1: 4, y2: H - 26 }); add('text', { x: x(v), y: H - 8, 'text-anchor': 'middle' }, short(v)); });
    TEAMS.forEach(([name, lo, hi], i) => {
      const inside = rows.filter((r) => r.team >= lo && r.team <= hi), cy = i * rowH + rowH / 2;
      add('text', { class: 'name', x: 0, y: cy - 2 }, name); add('text', { x: 0, y: cy + 15 }, count(inside.length) + (inside.length === 1 ? ' idea' : ' ideas'));
      inside.sort((a, b) => reported(a) - reported(b)).forEach((r) => { const p = { item: r, x: x(r.revenue) + nudge(r.id) * 8, y: cy + nudge(r.id + 'y') * (rowH - 22) }; add('circle', { cx: p.x, cy: p.y, r: reported(r) ? 3.8 : 3.2, class: reported(r) ? 'solid' : '' }); points.push(p); });
      if (inside.length) { const m = quantile(inside.map((r) => r.revenue), 0.5); add('line', { class: 'midline', x1: x(m), x2: x(m), y1: cy - rowH / 2 + 5, y2: cy + rowH / 2 - 5 }); add('text', { class: 'name', x: Math.min(x(m) + 6, right - 40), y: cy - rowH / 2 + 14 }, short(m)); }
    });
    hover(box, svg, points, (r) => [r.name, `${money(r.revenue)} a month with a team of ${count(r.team)}.`], (r) => c.onIdea(r.id));
  }

  // ---- grids: one row per thing, one bar per column. Used where numbers side by side matter more than a total.
  function grid(box, name, cols, rows, lastHead) {
    box.append(el('div', { class: 'scroll' }, el('table', { class: 'grid bars' },
      el('thead', {}, el('tr', {}, el('th', { class: 'name' }, name), cols.map((h) => el('th', {}, h)), lastHead ? el('th', { class: 'n' }, lastHead) : null)),
      el('tbody', {}, rows.map((r) => el('tr', { class: r.on ? 'base' : '' }, el('td', { class: 'name' }, r.pick ? el('button', { type: 'button', class: 'plain', onclick: r.pick }, r.name) : r.name, r.sub ? el('small', {}, r.sub) : null),
        r.cells.map(([share, text, dim]) => el('td', {}, el('span', { class: 'cell' + (dim ? ' dim' : '') }, el('i', {}, el('b', { style: `width:${Math.max(0, Math.min(1, share)) * 100}%` })), text))), lastHead ? el('td', { class: 'n strong' }, r.last) : null))))));
  }
  const CHANNELS = [['Word of mouth', /word of mouth|referral/i], ['Search and content', /seo|content|blog|inbound/i], ['Social media', /social media|twitter|linkedin|youtube|instagram|tiktok|reddit|facebook community|influencer/i, /advertis/i], ['Paid ads', /advertis|pay per click|paid|(^|[^a-z])ads([^a-z]|$)|sponsor/i], ['Email', /email|newsletter/i], ['Sales and partners', /direct sales|affiliate|partner|outbound|cold/i]];
  const uses = (r, [, yes, not]) => r.growth.split(',').some((g) => yes.test(g) && !(not && not.test(g)));
  function growth(box, c) {
    const list = byTheme(c.anyTheme.filter((r) => r.growth), c.themeList).filter((t) => t.n >= FEW).sort((a, b) => b.n - a.n);
    if (!list.length) return nothing(box, `Not enough to compare. Each theme here needs at least ${FEW} ideas with a known growth channel.`);
    grid(box, 'Theme', CHANNELS.map((h) => h[0]), list.map((t) => {
      const shares = CHANNELS.map((h) => t.rows.filter((r) => uses(r, h)).length / t.n), best = Math.max(...shares);
      return { name: t.name, sub: count(t.n) + ' ideas', pick: () => c.onTheme(t.code), on: String(t.code) === c.theme, cells: shares.map((v) => [v, Math.round(v * 100) + '%', v < best]) };
    }));
  }

  // ---- compare
  function pairs(box, c) {
    const rows = c.rows.filter((r) => r.revenue > 0), W = box.clientWidth, H = W < 600 ? 400 : 460;
    if (!rows.length) return nothing(box, 'None of the chosen ideas has a revenue figure.');
    const { svg, add } = canvas(box, W, H, 'Scatter chart of the chosen ideas: screen score against revenue a month. The table below has the same figures.');
    const top = 18, bottom = H - 40, left = 56, right = W - 16, xs = rows.map((r) => r.score), x0 = Math.max(0, Math.min(...xs) - 4), x1 = Math.min(102, Math.max(...xs) + 4), x = (v) => left + ((v - x0) / (x1 - x0)) * (right - left), s = logScale(rows.map((r) => r.revenue)), y = (v) => bottom - s.pos(v) * (bottom - top);
    logTicks(s).forEach((v) => { add('line', { class: 'grid', x1: left, x2: right, y1: y(v), y2: y(v) }); add('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(v)); });
    const step = x1 - x0 > 40 ? 10 : x1 - x0 > 14 ? 5 : 2; for (let v = Math.ceil(x0 / step) * step; v <= Math.min(100, x1); v += step) add('text', { x: x(v), y: H - 20, 'text-anchor': 'middle' }, v);
    add('text', { x: right, y: H - 4, 'text-anchor': 'end' }, 'Screen score');
    const seen = {}, points = rows.map((r) => { const k = r.score + '/' + r.revenue, i = (seen[k] = (seen[k] || 0) + 1) - 1; return { item: r, label: r.name, x: Math.max(left + 6, x(r.score) - i * 11), y: y(r.revenue), r: 5 }; });
    points.forEach((p) => add('circle', { cx: p.x, cy: p.y, r: 5, class: reported(p.item) ? 'solid' : '' }));
    labels(add, W, H - 34, points); hover(box, svg, points, ideaWords, c.onIdea ? (r) => c.onIdea(r.id) : null);
  }
  const signals = (box, c) => grid(box, 'Idea', M.SIGNALS.map((s) => s[1]), c.rows.map((r) => ({ name: r.name, sub: short(r.revenue || 0) + ' a month', cells: M.SIGNALS.map(([k]) => [r.signals[k], String(M.round(r.signals[k], 2)), r.signals[k] >= 1]), last: String(r.score) })), 'Score');

  window.Charts = { el, count, money, short, one, quantile, reported, byTheme, uses, CHANNELS, FEW, themeNames, grid,
    draw(kind, box, c) { box.replaceChildren(); if (box.clientWidth) ({ top, dates, themes, map, flow, team, growth, pairs, signals })[kind](box, c); } };
})();
