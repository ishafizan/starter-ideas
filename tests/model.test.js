// Run with: node --test
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const M = require('../js/model.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '../data', f), 'utf8');
const alts = M.readDecision(read('decision_scores.csv')), ones = Object.fromEntries(M.AREAS.map(([k]) => [k, 1])), base = M.sliderWeights(ones);

test('CSV reader handles quotes, commas and line breaks', () => {
  assert.deepEqual(M.parseCSV('a,b\r\n"x, ""y""","1\n2"\r\n'), [{ a: 'x, "y"', b: '1\n2' }]);
});
test('totals match the saved decision scores', () => {
  alts.forEach((a) => assert.ok(Math.abs(M.total100(a.points, base) - a.total) < 0.06, `${a.code}: ${M.total100(a.points, base)} vs ${a.total}`));
});
test('the parser is first under all seven weightings', () => {
  M.SCENARIOS.forEach(([name, p]) => assert.equal(M.rankAlts(alts, M.scenarioWeights(p))[0].code, '1+8', name));
});
test('error runs repeat and give the recorded shares', () => {
  const r = M.errorRuns(alts, base); assert.deepEqual(r['1+8'], { first: 52.3, top3: 92 });
});
test('a file without the needed columns is refused with their names', () => {
  assert.throws(() => M.readIdeas('name,x\nA,1'), /domain or idea, revenue, evidence/);
});
test('a full-marks idea scores 100 and duplicate ids are kept apart', () => {
  const rows = M.readIdeas('id,domain,revenue,evidence,team,start_cost,model,growth\na,x.example,20000,Reported,1,100,SaaS,SEO\na,y.example,,None,,,,');
  const w = Object.fromEntries(M.SIGNALS.map(([k, , v]) => [k, v]));
  assert.equal(M.scoreIdeas(rows, w, {})[0].score, 100); assert.notEqual(rows[0].id, rows[1].id);
});
test('final theme scores match the saved decision scores and draft totals match their file', () => {
  const themes = M.readThemes(read('theme_scores.csv')), saved = M.parseCSV(read('theme_scores.csv'));
  assert.equal(themes.length, 29);
  themes.forEach((x, i) => assert.ok(Math.abs(x.total - saved[i].total_100) < 0.11, x.name));
  themes.filter((x) => !x.draft).forEach((x) => assert.ok(Math.abs(x.total - alts.find((a) => a.code === String(x.code)).total) < 0.11, x.name));
});
test('an idea is found under every one of its themes and scored by the first', () => {
  const rows = M.readIdeas('domain,revenue,evidence,themes,shortlisted\nx.example,20000,Reported,15 Video|11 Social,yes\ny.example,20000,Reported,11 Social,');
  const s = M.scoreIdeas(rows, Object.fromEntries(M.SIGNALS.map(([k, , v]) => [k, v])), { 15: { total: 47.7, draft: true }, 11: { total: 59.1, draft: true } });
  const find = (theme) => M.filterIdeas(s, { ...M.DEFAULT_FILTERS, theme }, 2025, false).length;
  assert.deepEqual([find('15'), find('11'), find('1'), find('*')], [1, 2, 0, 1]); assert.equal(s[0].decision, 47.7);
});
test('dates are read into a year, and each undated reason has its own words', () => {
  const r = M.readIdeas('domain,revenue,evidence,rev_date,rev_basis\na.example,20000,Reported,2025-03,asof\nb.example,20000,Reported,,unsourced\nc.example,20000,Reported,,');
  assert.deepEqual(r.map((x) => [x.year, x.dated]), [[2025, 'Mar 2025'], [null, 'Not sourced'], [null, 'Not checked']]);
  assert.equal(M.readIdeas('domain,revenue,evidence,url\na.example,1,None,https://a.example')[0].url, 'https://a.example');
});

const T = require('../js/takeaways.js'), themeList = M.readThemes(read('theme_scores.csv')), scores = Object.fromEntries(themeList.map((t) => [t.code, t]));
const sample = M.scoreIdeas(M.readIdeas(read('sample_ideas.csv')), Object.fromEntries(M.SIGNALS.map(([k, , w]) => [k, w])), scores);
const look = (theme) => { const f = { ...M.DEFAULT_FILTERS, theme }; return T.forIdeas({ rows: M.filterIdeas(sample, f, 2025), anyTheme: M.filterIdeas(sample, { ...f, theme: '' }, 2025), theme, themeList, recentYear: 2025 }); };
test('takeaways have three parts each and no broken values', () => {
  const all = look(''); assert.ok(all.list.length >= 4 && all.list.length <= 5);
  [...all.list, ...T.forCompare(sample.slice(0, 8), themeList).list].forEach((t) => { assert.equal(t.length, 3); t.forEach((x) => { assert.ok(x.length > 10); assert.doesNotMatch(x, /NaN|undefined|null|Infinity/); }); });
});
test('takeaways change with the filter, and say so when there are too few ideas', () => {
  assert.notDeepEqual(look('').list, look('8').list);
  const few = T.forIdeas({ rows: sample.slice(0, 3), anyTheme: sample, theme: '', themeList, recentYear: 2025 }); assert.equal(few.list.length, 0); assert.ok(few.few <= 3);
});

test('every theme has two or three questions of its own, with different labels', () => {
  const q = M.parseCSV(read('theme_questions.csv'));
  themeList.forEach((t) => { const own = q.filter((x) => +x.theme === t.code); assert.ok(own.length >= 2 && own.length <= 3, t.name); assert.equal(new Set(own.map((x) => x.label)).size, own.length); own.forEach((x) => assert.match(x.question, /\?$/)); });
});

test('each draft score is the average of its two panel readings', () => {
  const p = M.parseCSV(read('theme_panel.csv'));
  themeList.filter((t) => t.draft).forEach((t) => { const two = p.filter((x) => +x.theme === t.code); assert.equal(two.length, 2, t.name); M.CRITERIA.forEach((c) => { if (c.k !== 'cost') assert.equal(t.points[c.k], (+two[0][c.k] + +two[1][c.k]) / 2, t.name + ' ' + c.k); }); });
});

test('index.html is stamped with the current style sheet and scripts (if not, run scripts/build_data.py)', () => {
  const root = path.join(__dirname, '..'), found = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/(?:href|src)="((?:style\.css|(?:js|data)\/[\w./]+\.js))(?:\?v=(\w+))?"/g)];
  assert.ok(found.length >= 9);
  found.forEach(([, file, code]) => assert.equal(code, require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8), file));
});
