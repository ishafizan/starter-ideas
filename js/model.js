// Pure calculations: CSV reading, idea scores, filters and the decision matrix. No page code in here.
(function (root) {
  const num = (v) => (v == null || String(v).trim() === '' || isNaN(v) ? null : +v);
  const sum = (list, fn) => list.reduce((t, x) => t + fn(x), 0);
  const round = (v, places) => { const f = 10 ** places; return Math.round(v * f) / f; };

  // ---- CSV
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map((h) => h.trim());
    return rows.filter((r) => r.some((c) => c !== '')).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  }

  // ---- ideas
  const SIGNALS = [
    ['evidence', 'Revenue evidence', 3], ['size', 'Reachable size', 2], ['lean', 'Lean team', 3],
    ['cost', 'Low starting cost', 1], ['model', 'Recurring model', 2], ['growth', 'Organic growth', 2],
  ];
  const ORGANIC = /seo|word of mouth|content|product hunt|reddit|organic|referral|affiliate|community|newsletter|hacker news|twitter|linkedin|youtube|video|podcast|press|earned|inbound|viral|product-led|email/i;
  const PAID = /advertising|pay per click|paid|(^|[^a-z])ads([^a-z]|$)|sponsor/i;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function readIdeas(text) {
    const raw = parseCSV(text);
    if (!raw.length) throw new Error('The file has no rows.');
    const missing = ['revenue', 'evidence'].filter((c) => !(c in raw[0]));
    if (!('domain' in raw[0]) && !('idea' in raw[0])) missing.unshift('domain or idea');
    if (missing.length) throw new Error('The file has no column called ' + missing.join(', ') + '. The Method tab lists the columns.');
    const used = new Set();
    return raw.map((r, i) => {
      let id = r.id || r.url || 'row' + (i + 1);
      while (used.has(id)) id += '+';
      used.add(id);
      const date = /^\d{4}-(0[1-9]|1[0-2])/.test(r.rev_date || '') ? r.rev_date.slice(0, 7) : null;
      const revenue = num(r.revenue), basis = r.rev_basis || '';
      return {
        id, name: r.domain || r.idea, description: r.description || r.idea || '', revenue,
        evidence: r.evidence === 'Reported' || r.evidence === 'Estimated' ? r.evidence : 'None',
        model: r.model || '', growth: r.growth || '', customers: r.customers || '', team: num(r.team), founded: num(r.founded),
        startCost: num(r.start_cost), solo: num(r.solo_score), type: r.type === 'Other' ? 'Non-software' : r.type || 'Software', shortlisted: /^(yes|true|1)$/i.test(r.shortlisted || ''), lists: (r.lists || '').split('+').filter(Boolean),
        themes: (r.themes || r.theme || '').split('|').map((t) => t.trim()).filter(Boolean),
        url: /^https?:\/\//.test(r.url || '') ? r.url : '', date, year: date ? +date.slice(0, 4) : null, basis,
        dated: date ? MONTHS[+date.slice(5) - 1] + ' ' + date.slice(0, 4) : basis === 'unsourced' ? 'Not sourced' : basis === 'unknown' ? 'Unknown' : revenue == null ? '' : 'Not checked',
      };
    });
  }

  function signalsOf(r) {
    const v = r.revenue, organic = ORGANIC.test(r.growth), paid = PAID.test(r.growth);
    return {
      evidence: r.evidence === 'Reported' ? 1 : r.evidence === 'Estimated' ? 0.4 : 0,
      size: v == null ? 0 : v < 5000 ? 0.2 : v < 10000 ? 0.5 : v <= 100000 ? 1 : v <= 300000 ? 0.7 : 0.4,
      lean: r.team == null ? (r.solo == null ? 0.5 : r.solo / 100) : r.team <= 1 ? 1 : r.team <= 2 ? 0.85 : r.team <= 5 ? 0.6 : r.team <= 10 ? 0.3 : 0,
      cost: r.startCost == null ? 0.5 : r.startCost <= 1000 ? 1 : r.startCost <= 5000 ? 0.7 : r.startCost <= 20000 ? 0.4 : 0.1,
      model: /saas|subscription|freemium|software|usage/i.test(r.model) ? 1 : /one[- ]time|digital|membership|transaction/i.test(r.model) ? 0.5 : 0.2,
      growth: organic && !paid ? 1 : organic ? 0.6 : paid ? 0.3 : 0.5,
    };
  }

  // Score out of 100: the weighted average of the six signals.
  // An idea takes the score of its main theme, the first one listed.
  function scoreIdeas(ideas, weights, themeScores) {
    const all = sum(SIGNALS, ([k]) => weights[k]) || 1;
    return ideas.map((r) => {
      const signals = signalsOf(r), main = r.themes.length ? themeScores[parseInt(r.themes[0], 10)] : null;
      return { ...r, signals, score: Math.round((100 * sum(SIGNALS, ([k]) => weights[k] * signals[k])) / all), decision: main ? main.total : null, draft: !!main && main.draft };
    });
  }

  const BANDS = { any: [0.01, Infinity], '10k': [10000, Infinity], '10-50k': [10000, 50000], '10-300k': [10000, 300000], lt10k: [0, 9999.99] };
  const DEFAULT_FILTERS = { q: '', rev: 'any', ev: '', age: '', type: 'Software', list: '', team: '', theme: '', decision: '', sort: 'score' };
  const SORT_FIELD = { score: 'score', revenue: 'revenue', dated: 'date', team: 'team', cost: 'startCost', solo: 'solo', founded: 'founded', decision: 'decision', name: 'name' };
  const ASCENDING = new Set(['team', 'cost', 'name']);   // these read best smallest first

  function filterIdeas(rows, f, recentYear, flip) {
    const q = f.q.toLowerCase().trim(), band = BANDS[f.rev];
    const kept = rows.filter((r) => {
      if (f.type && r.type !== f.type) return false;
      if (f.list && !r.lists.includes(f.list)) return false;
      if (band && (r.revenue == null || r.revenue < band[0] || r.revenue > band[1])) return false;
      if (f.ev && r.evidence !== f.ev) return false;
      if (f.age === 'recent' && (r.year == null || r.year < recentYear)) return false;
      if (f.age === '2020' && (r.year == null || r.year < 2020)) return false;
      if (f.age === 'old' && (r.year == null || r.year >= 2020)) return false;
      if (f.age === 'none' && r.year != null) return false;
      if (f.team && (r.team == null || r.team > +f.team)) return false;
      if (f.theme === '*' && !r.shortlisted) return false;
      if (f.theme && f.theme !== '*' && !r.themes.some((t) => parseInt(t, 10) === +f.theme)) return false;
      if (f.decision && (r.decision == null || r.decision < +f.decision)) return false;
      return !q || (r.name + ' ' + r.description + ' ' + r.customers + ' ' + r.model).toLowerCase().includes(q);
    });
    const field = SORT_FIELD[f.sort] || 'score', dir = (ASCENDING.has(f.sort) ? 1 : -1) * (flip ? -1 : 1);
    return kept.sort((a, b) => {
      const x = a[field], y = b[field];
      if (x == null || y == null) { if (x != null) return -1; if (y != null) return 1; } else if (x !== y) return (x < y ? -1 : 1) * dir;
      return b.score - a.score || (b.revenue ?? -1) - (a.revenue ?? -1);   // ties: higher score, then higher revenue
    });
  }

  // ---- decision matrix: ten alternatives on 13 criteria
  const AREAS = [['biz', 'Business and regional fit', 30], ['tech', 'Technical', 25], ['fin', 'Financial', 25], ['grant', 'Grants', 20], ['cost', 'Near-zero running cost', 10]];
  const AREA_MAX = Object.fromEntries(AREAS.map(([k, , max]) => [k, max]));
  const CRITERIA = [
    ['pricing', 'Pricing power', 10, 'biz'], ['distribution', 'Distribution', 10, 'biz'], ['moat', 'Local moat', 10, 'biz'],
    ['build', 'Build speed', 10, 'tech'], ['data', 'Data', 8, 'tech'], ['ai', 'AI efficiency', 7, 'tech'],
    ['path', 'Path to target', 10, 'fin'], ['cogs', 'Cost to serve', 10, 'fin'], ['capital', 'Capital', 5, 'fin'],
    ['align', 'Policy fit', 8, 'grant'], ['track', 'Grant track', 7, 'grant'], ['ip', 'Own technology', 5, 'grant'], ['cost', 'Near-zero cost', 10, 'cost'],
  ].map(([k, label, max, area]) => ({ k, label, max, area }));
  const COST_CEILING = 200, PUGH_TOLERANCE = 0.05, RUNS = 20000, SEED = 20261122, SLIDER_MAX = 5;
  const SCENARIOS = [
    ['Original weights', [30, 25, 25, 20, 10]], ['Equal areas', [25, 25, 25, 25, 10]], ['Market first', [40, 20, 20, 20, 10]], ['Build and money first', [20, 30, 30, 20, 10]],
    ['Grants ignored', [30, 25, 25, 0, 10]], ['Running cost ignored', [30, 25, 25, 20, 0]], ['Running cost doubled', [30, 25, 25, 20, 20]],
  ];
  const clamp = (v, max) => Math.min(Math.max(+v || 0, 0), max);

  function readDecision(text) {
    return parseCSV(text).map((r) => ({
      code: r.alternative, name: r.name, cost: num(r.est_monthly_cost_usd), total: num(r.dar_total_100),
      mustHaves: r.clears_business_technical_financial === 'yes', grants: r.clears_grants === 'yes',
      points: Object.fromEntries(CRITERIA.map((c) => [c.k, clamp(r[c.k], c.max)])),
    }));
  }
  // Theme scores use the same 13 criteria at the original weights. Drafts are still to be reviewed.
  function readThemes(text) {
    const base = Object.fromEntries(AREAS.map(([k, , max]) => [k, max]));
    return parseCSV(text).map((r) => {
      const points = Object.fromEntries(CRITERIA.map((c) => [c.k, clamp(r[c.k], c.max)]));
      return { code: +r.theme, name: r.name, group: r.group, draft: r.status !== 'final', points, cost: num(r.est_monthly_cost_usd), total: round(total100(points, base), 1), reason: r.reason };
    });
  }
  const sliderWeights = (s) => Object.fromEntries(AREAS.map(([k, , max]) => [k, max * s[k]]));
  // Total out of 100: each criterion counts for its share of its area, each area for its weight.
  function total100(points, w) {
    const all = sum(AREAS, ([k]) => w[k]);
    return all > 0 ? (100 * sum(CRITERIA, (c) => (points[c.k] * w[c.area]) / AREA_MAX[c.area])) / all : 0;
  }
  const rankAlts = (alts, w) => alts.map((a) => ({ ...a, now: total100(a.points, w) })).sort((x, y) => y.now - x.now);
  const scenarioWeights = (points) => Object.fromEntries(AREAS.map(([k], i) => [k, points[i]]));
  const rating = (points, max) => round(1 + (4 * points) / max, 1);

  function pugh(alts, baseCode, w) {
    const base = alts.find((a) => a.code === baseCode) || alts[0];
    return alts.map((a) => {
      const signs = {}; let net = 0, weighted = 0;
      CRITERIA.forEach((c) => {
        const gap = a.points[c.k] - base.points[c.k], same = PUGH_TOLERANCE * c.max, s = gap > same ? 1 : gap < -same ? -1 : 0;
        signs[c.k] = s; net += s; weighted += (s * c.max * w[c.area]) / AREA_MAX[c.area];
      });
      return { ...a, signs, net, weighted, isBase: a.code === base.code };
    });
  }

  function oneStep(alts, sliders) {
    const now = rankAlts(alts, sliderWeights(sliders))[0].code, out = [];
    AREAS.forEach(([k, label]) => [-1, 1].forEach((step) => {
      const to = sliders[k] + step;
      if (to < 0 || to > SLIDER_MAX) return;
      const first = rankAlts(alts, sliderWeights({ ...sliders, [k]: to }))[0];
      out.push({ label, step, first, changed: first.code !== now });
    }));
    return out;
  }

  // Every rubric score moves by -1, 0 or +1 and every cost by a factor of 0.5 to 2. The seed is fixed, so results repeat.
  function errorRuns(alts, w) {
    const n = alts.length, rubric = CRITERIA.filter((c) => c.k !== 'cost'), factor = rubric.map((c) => w[c.area] / AREA_MAX[c.area]), costFactor = w.cost / AREA_MAX.cost;
    const base = alts.map((a) => rubric.map((c) => a.points[c.k])), first = Array(n).fill(0), top3 = Array(n).fill(0), total = Array(n);
    let state = SEED;
    const random = () => { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let run = 0; run < RUNS; run++) {
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let j = 0; j < rubric.length; j++) s += clamp(base[i][j] + Math.floor(random() * 3) - 1, rubric[j].max) * factor[j];
        const cost = alts[i].cost == null ? null : alts[i].cost * (0.5 + 1.5 * random());
        total[i] = s + costFactor * (cost == null ? alts[i].points.cost : clamp(10 * (1 - cost / COST_CEILING), 10));
      }
      const order = [-1, -1, -1];
      for (let i = 0; i < n; i++) for (let p = 0; p < 3; p++) if (order[p] < 0 || total[i] > total[order[p]]) { order.splice(p, 0, i); order.length = 3; break; }
      first[order[0]]++; order.forEach((i) => { if (i >= 0) top3[i]++; });
    }
    return Object.fromEntries(alts.map((a, i) => [a.code, { first: round((100 * first[i]) / RUNS, 1), top3: round((100 * top3[i]) / RUNS, 1) }]));
  }

  const Model = { num, round, parseCSV, SIGNALS, readIdeas, scoreIdeas, filterIdeas, DEFAULT_FILTERS, AREAS, CRITERIA, SCENARIOS, RUNS, SLIDER_MAX, readDecision, readThemes, sliderWeights, scenarioWeights, total100, rankAlts, rating, pugh, oneStep, errorRuns };
  if (typeof module !== 'undefined' && module.exports) module.exports = Model; else root.Model = Model;
})(this);
