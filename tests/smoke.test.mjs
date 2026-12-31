import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const HTML_FILES = ['index.html', 'pages/room.html', 'pages/profile.html', 'pages/game-health.html', 'pages/layout.html', 'pages/favorites.html', 'pages/leaderboard.html', 'pages/changelog.html', 'pages/settings.html', 'pages/about.html', 'pages/admin-moderation.html', 'games/arrow-escape.html', 'games/candy-kingdom.html', 'games/classic-animal-matching-game.html', 'games/blockudoku.html', 'games/parking-jam.html', 'games/water-sort.html', 'games/fruit-ninja.html', 'games/tower-defense.html', 'games/vua-tu-vung.html', 'games/knife-hit.html', 'games/suika-merge.html', 'games/evoclash.html', 'games/mini-auto-chess.html', 'games/deep-miner.html', 'games/quiz-arena.html', 'games/slither-io.html', 'games/wood-bolts.html'];

function readHtml(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

function extractInlineScripts(html) {
  const re = /<script(?![^>]*\bsrc=)(?![^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/g;
  const scripts = [];
  let m;
  while ((m = re.exec(html))) scripts.push(m[1]);
  return scripts;
}

for (const file of HTML_FILES) {
  const html = readHtml(file);

  test(`${file}: valid HTML shell, balanced <script> tags, and zero JS syntax errors`, () => {
    assert.match(html, /<!DOCTYPE html>/i, `${file}: missing DOCTYPE`);
    assert.match(html, /<meta\s+name="viewport"/i, `${file}: missing viewport meta`);
    assert.match(html, /<title>.+<\/title>/is, `${file}: missing <title>`);
    assert.match(html, /<\/html>\s*$/i, `${file}: missing closing </html>`);
    assert.ok(!html.includes('cdn.tailwindcss.com'), `${file}: must use static styles/tailwind.css instead of CDN`);
    if (file !== 'pages/layout.html') assert.ok(html.includes('styles/tailwind.css'), `${file}: missing styles/tailwind.css link`);
    assert.ok(html.includes('js/cloud-save.js'), `${file}: missing js/cloud-save.js`);

    const openTags = (html.match(/<script\b/g) || []).length;
    const closeTags = (html.match(/<\/script>/g) || []).length;
    assert.equal(openTags, closeTags, `${file}: mismatched <script> tags (${openTags} vs ${closeTags})`);

    const scripts = extractInlineScripts(html);
    assert.ok(scripts.length > 0, `${file}: expected at least 1 inline script`);
    scripts.forEach((code, idx) => {
      assert.doesNotThrow(() => new Function(code), `${file}: JS syntax error in inline script #${idx + 1}`);
    });
  });

  test(`${file}: no duplicate element IDs in DOM and unguarded getElementById() targets exist`, () => {
    const domHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const idMatches = [...domHtml.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    const seen = new Set();
    const dupes = [];
    for (const id of idMatches) {
      if (seen.has(id)) dupes.push(id);
      seen.add(id);
    }
    assert.deepEqual(dupes, [], `${file}: duplicate IDs found: ${dupes.join(', ')}`);

    const scripts = extractInlineScripts(html).join('\n');
    const directCalls = [...scripts.matchAll(/document\.getElementById\(\s*['"]([^'"]+)['"]\s*\)\./g)].map(m => m[1]);
    const missingIds = [...new Set(directCalls)].filter(id => !seen.has(id));
    assert.deepEqual(missingIds, [], `${file}: unguarded getElementById() references missing IDs: ${missingIds.join(', ')}`);
  });
}

const GAME_FILES = [
  'games/fruit-ninja.html',
  'games/arrow-escape.html',
  'games/candy-kingdom.html',
  'games/classic-animal-matching-game.html',
  'games/blockudoku.html',
  'games/parking-jam.html',
  'games/water-sort.html',
  'games/tower-defense.html',
  'games/vua-tu-vung.html',
  'games/knife-hit.html',
  'games/suika-merge.html',
  'games/evoclash.html',
  'games/mini-auto-chess.html',
  'games/deep-miner.html',
  'games/quiz-arena.html',
  'games/slither-io.html',
  'games/vortex-city-3d.html',
  'games/wood-bolts.html',
];

test('index.html: all 18 game entries, pages/room.html, URLs, tags, and counts are valid', () => {
  const html = readHtml('index.html');
  for (const target of GAME_FILES) {
    assert.ok(html.includes(`url: "${target}"`), `index.html missing game URL: ${target}`);
    assert.ok(fs.existsSync(path.join(ROOT, target)), `Missing target HTML file: ${target}`);
  }
  assert.ok(html.includes('pages/room.html'), 'index.html should reference pages/room.html');
  assert.ok(html.includes('18 trò chơi'), 'index.html should display 18 trò chơi');
  assert.ok(html.includes('5.000+ Màn Chơi'), 'index.html should display 5.000+ Màn Chơi');
  assert.ok(html.includes('2.000 màn chơi'), 'index.html should describe Arrow Escape with 2.000 màn chơi');
  assert.ok(!html.includes('ta\\u0309i xu\\u00f4\\u0301ng.webp'), 'index.html should not reference accented Vietnamese image path');
});

test('All HTML pages have meta description and favicon, and games + room link back to index.html', () => {
  for (const file of HTML_FILES) {
    const html = readHtml(file);
    assert.match(html, /<meta\s+name="description"/i, `${file}: missing meta description`);
    assert.match(html, /<link[^>]+rel=["'](?:shortcut )?icon["']/i, `${file}: missing favicon`);
    if (file !== 'index.html') {
      assert.match(html, /href=["'](?:\.\.\/|\.\/)?index\.html["']/, `${file}: missing link back to index.html`);
    }
  }
});

test('tailwind.config.js includes new paths, and js/ helpers are syntactically valid', () => {
  const tw = fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf8');
  assert.ok(tw.includes('./pages/room.html'), 'tailwind.config.js missing ./pages/room.html');
  assert.ok(tw.includes('./games/*.html'), 'tailwind.config.js missing ./games/*.html');
  assert.ok(tw.includes('./js/*.js'), 'tailwind.config.js missing ./js/*.js');
  assert.doesNotThrow(() => new Function(fs.readFileSync(path.join(ROOT, 'js/cloud-save.js'), 'utf8')), 'js/cloud-save.js syntax error');
  assert.doesNotThrow(() => new Function(fs.readFileSync(path.join(ROOT, 'js/ui-helpers.js'), 'utf8')), 'js/ui-helpers.js syntax error');
  assert.ok(fs.existsSync(path.join(ROOT, 'package.json')), 'Missing package.json');
  assert.ok(fs.existsSync(path.join(ROOT, 'README.md')), 'Missing README.md');
});

test('arrow-escape.html: difficulty scaling, solvable level generation, and pinch-to-zoom', () => {
  const html = readHtml('games/arrow-escape.html');
  assert.ok(html.includes('const MAX_ERRORS = 3;'), 'arrow-escape.html must have MAX_ERRORS = 3');
  assert.ok(html.includes('pinchStartDist') && html.includes('lastPinchEnd'), 'arrow-escape.html missing pinch-to-zoom guard');
  assert.ok(html.includes('45 + (Level - 1) × 16 + (Màn - 1) × 14'), 'arrow-escape.html Admin formula text mismatch');

  const mainScript = extractInlineScripts(html).find(s => s.includes('function generateLevel'));
  assert.ok(mainScript, 'Could not locate Arrow Escape main script');

  // Extract pure level generation functions up to generateLevel
  const fnBlock = mainScript.slice(
    mainScript.indexOf('const DIRS ='),
    mainScript.indexOf('const simCanvas =')
  );
  const diffBlock = mainScript.slice(
    mainScript.indexOf('function getDifficultyParams('),
    mainScript.indexOf('const stageLabels =')
  );
  const sandbox = { Math, Set, Map, Array, Object, Number, console };
  vm.runInNewContext(`${fnBlock}\n${diffBlock}`, sandbox);

  assert.ok(html.includes('dotCacheCanvas') && html.includes('markSimDirty'), 'arrow-escape.html must cache dot grid and use dirty rendering');
  assert.ok(!html.includes('Admin!@#123'), 'arrow-escape.html must not contain hardcoded admin password');
  assert.doesNotThrow(() => new Function(fs.readFileSync(path.join(ROOT, 'js/cloud-save.js'), 'utf8')), 'js/cloud-save.js syntax error');
  const p1 = sandbox.getDifficultyParams(1, 1);
  const p2 = sandbox.getDifficultyParams(1, 20);
  const pMax = sandbox.getDifficultyParams(100, 20);
  assert.ok(p1.targetArrows >= 20 && p2.targetArrows > p1.targetArrows && pMax.targetArrows > p2.targetArrows, 'Difficulty must scale realistically');
  assert.ok(pMax.size >= 40, 'High level grid size must scale up');

  const lv1 = sandbox.generateLevel(1, 1);
  assert.ok(lv1 && lv1.arrows.length > 0, 'generateLevel(1,1) failed');
  assert.ok(lv1.fillPct >= 80, `generateLevel(1,1) fillPct too low: ${lv1.fillPct}`);
  const solved1 = sandbox.solveWaves(lv1.W, lv1.arrows);
  assert.equal(solved1.ok, true, 'generateLevel(1,1) must be 100% solvable');

  for (const st of [1, 2, 9, 10, 20]) {
    const lv = sandbox.generateLevel(1, st);
    assert.ok(lv && lv.arrows.length > 0, `generateLevel(1,${st}) must not return null/empty`);
    assert.equal(sandbox.solveWaves(lv.W, lv.arrows).ok, true, `generateLevel(1,${st}) must be 100% solvable`);
  }
  assert.ok(sandbox.generateLevel(1, 9).arrows.length > lv1.arrows.length, 'L1-M9 must have more arrows than L1-M1');
});

test('candy-kingdom.html: 2000-level generator, booster shop, JSON backup, and clean CSS', () => {
  const html = readHtml('games/candy-kingdom.html');
  assert.ok(fs.existsSync(path.join(ROOT, 'images/candy-kingdom/candy-kingdom-bg.webp')), 'Missing images/candy-kingdom/candy-kingdom-bg.webp');
  assert.ok(!html.includes('#gameScreen > .contents'), 'Legacy #gameScreen > .contents CSS must be removed');
  assert.ok(!html.includes("playState = 'ANIMATING'"), "playState should use 'BUSY' instead of 'ANIMATING'");
  assert.ok(html.includes('exportSaveBtn') && html.includes('importSaveBtn'), 'Missing JSON backup buttons');
  assert.ok(html.includes('tryBuyBooster'), 'Missing Gold booster purchase logic');

  const script = extractInlineScripts(html)[0];
  const start = script.indexOf('function buildLevelData(');
  const end = script.indexOf('// -------------------- 4. SAVE STATE');
  const sandbox = { Math };
  vm.runInNewContext(script.slice(start, end), sandbox);

  const l1 = sandbox.buildLevelData(1);
  const l2 = sandbox.buildLevelData(2);
  const l2000 = sandbox.buildLevelData(2000);
  assert.equal(l1.mode, 'SCORE');
  assert.equal(l2.mode, 'JELLY');
  assert.ok(l1.moves >= 12 && l2000.moves >= 12);
  assert.ok(html.includes('candySpriteCache'), 'candy-kingdom.html must cache candy sprites offscreen');
  assert.ok(!html.includes('Fredoka One'), 'candy-kingdom.html should use loaded fonts instead of Fredoka One');
  assert.ok(l2000.targetScore > l1.targetScore && l2000.targetScore <= 15000, 'Level 2000 targetScore must scale reasonably');
  const l355 = sandbox.buildLevelData(355);
  assert.ok(l355.orders.every(o => o.count <= 34), 'Order counts must remain achievable');
});

test('classic-animal-matching-game.html: 1000-level grid config, timer pause, and guide/pause controls', () => {
  const html = readHtml('games/classic-animal-matching-game.html');
  assert.ok(html.includes('gameState.isBusy || gameState.isPaused'), 'startTimer() must pause on isBusy or isPaused');
  assert.ok(html.includes('btnPauseGame') && html.includes('pauseBoardOverlay'), 'Missing pause button or board cover');
  assert.ok(html.includes('btnGuideModal') && html.includes('guideBoardOverlay'), 'Missing guide button or modal');

  const mainScript = extractInlineScripts(html).find(s => s.includes('function getLevelConfig('));
  assert.ok(mainScript, 'Could not locate Nối Thú main script');
  const fnBlock = mainScript.slice(
    mainScript.indexOf('function getLevelConfig('),
    mainScript.indexOf('function saveProgress(')
  );
  const sandbox = {
    Math,
    window: { innerWidth: 1280, addEventListener: () => {} },
    GRAVITY_MODES: ['NONE', 'UP', 'DOWN', 'LEFT', 'RIGHT'],
    getActiveCreatures: () => Array.from({ length: 48 }, (_, i) => i)
  };
  vm.runInNewContext(fnBlock, sandbox);

  assert.ok(html.includes('new Int8Array(totalStates)'), 'findPathMax4Turns must use flat Int8Array');
  for (const lvl of [1, 5, 25, 100, 1000]) {
    const cfg = sandbox.getLevelConfig(lvl);
    assert.equal(cfg.totalTiles % 2, 0, `Level ${lvl}: totalTiles must be even`);
    assert.ok(cfg.totalTiles <= 320, `Level ${lvl}: totalTiles (${cfg.totalTiles}) must be capped <= 320`);
    assert.equal(cfg.rows * cfg.cols, cfg.totalTiles, `Level ${lvl}: rows * cols must equal totalTiles`);
    assert.ok(cfg.totalTime > 0 && cfg.totalTime <= 400 && cfg.speciesCount >= 14, `Level ${lvl}: invalid time/species`);
  }
});

test('index.html & pages/profile.html: profile nav, hidden widget, and gated admin health link', () => {
  const indexHtml = readHtml('index.html');
  assert.match(indexHtml, /<a\b[^>]*id="profileNavBtn"[^>]*href="pages\/profile\.html"/, 'index.html missing #profileNavBtn link to pages/profile.html');
  assert.match(indexHtml, /id="profileAuthDot"[^>]*class="[^"]*\bhidden\b[^"]*"/, 'index.html #profileAuthDot must start hidden');
  assert.match(indexHtml, /hideFloatingWidget:\s*true/, 'index.html must pass hideFloatingWidget: true to CloudSave.init');
  const profileHtml = readHtml('pages/profile.html');
  assert.match(profileHtml, /<a\b[^>]*id="profileHealthItem"[^>]*href="game-health\.html"[^>]*class="[^"]*\bhidden\b[^"]*"/, 'pages/profile.html #profileHealthItem must start hidden and link to game-health.html');
});

test('js/game-health.js: 18 matching games, computeHealth, summarize, and probeAll', async () => {
  const gh = require(path.join(ROOT, 'js/game-health.js'));
  const indexIds = [...readHtml('index.html').matchAll(/^\s*id:\s*"([a-z0-9-]+)",/gm)].map(m => m[1]);
  assert.equal(gh.GAMES.length, 18, 'Expected 18 games in GameHealth.GAMES');
  assert.deepEqual(gh.GAMES.map(g => g.id), indexIds, 'GameHealth.GAMES IDs must match index.html');

  const healthy = gh.computeHealth({ statusCode: 200, httpOk: true, latencyMs: 50, sizeKB: 80, iconOk: true, hasCloudSave: true, hasResponsiveViewport: true, plays: 500, online: 2, ratingAvg: 4.8, ratingCount: 10, statsAvailable: true });
  assert.equal(healthy.status, 'healthy');
  assert.equal(healthy.score, 100);

  const warning = gh.computeHealth({ statusCode: 200, httpOk: true, latencyMs: 900, sizeKB: 400, iconOk: true, hasCloudSave: false, hasResponsiveViewport: true, statsAvailable: false });
  assert.equal(warning.status, 'warning');
  assert.ok(warning.score >= 50 && warning.score < 80, `Expected warning score 50-79, got ${warning.score}`);

  const critical = gh.computeHealth({ statusCode: 500, httpOk: false, iconOk: false, hasCloudSave: false, hasResponsiveViewport: false, statsAvailable: true, plays: 0, online: 0, ratingAvg: 2, ratingCount: 5 });
  assert.equal(critical.status, 'critical');
  assert.ok(critical.score < 50, `Expected critical score <50, got ${critical.score}`);

  const summary = gh.summarize([
    { metrics: { plays: 100, online: 2, ratingAvg: 5, ratingCount: 2 }, health: healthy },
    { metrics: { plays: 50, online: 1, ratingAvg: 4, ratingCount: 2 }, health: warning },
    { metrics: { plays: 0, online: 0, ratingAvg: 0, ratingCount: 0 }, health: critical },
  ]);
  assert.deepEqual(summary, {
    total: 3, healthy: 1, warning: 1, critical: 1,
    avgScore: Math.round((healthy.score + warning.score + critical.score) / 3),
    totalPlays: 150, totalOnline: 3, avgRating: 4.5,
    gamesWithIssues: 2, totalIssues: 9, errorIssues: 5, warnIssues: 3, infoIssues: 1,
  });

  const progressCalls = [];
  const sample = gh.GAMES.slice(0, 2);
  const mockFetch = async (url) => {
    if (url === sample[1].url) throw new Error('network fail');
    if (url.endsWith('.html')) return { ok: true, status: 200, text: async () => '<!DOCTYPE html><html><head><title>G</title><meta name="description" content="D"><meta name="viewport" content="width=device-width"><link rel="icon" href="f.svg"><link rel="stylesheet" href="styles/tailwind.css"></head><body><a href="index.html">Back</a><script src="../js/cloud-save.js"></script></body></html>' };
    return { ok: true, status: 200 };
  };
  const results = await gh.probeAll(sample, {
    fetchFn: mockFetch,
    statsMap: { [sample[0].id]: { playCount: 600, avgRating: 4.6, ratingCount: 5 } },
    onlineMap: { [sample[0].id]: 3 },
    onProgress: (done, total) => progressCalls.push([done, total]),
    concurrency: 2,
  });
  assert.equal(results.length, 2);
  assert.equal(results[0].health.status, 'healthy');
  assert.equal(results[0].metrics.plays, 600);
  assert.equal(results[0].metrics.online, 3);
  assert.equal(results[1].health.status, 'critical');
  assert.equal(results[1].metrics.error, 'network fail');
  assert.equal(progressCalls.length, 2);
  assert.deepEqual(progressCalls[1], [2, 2]);
});

test('js/game-health.js: runDeepDebug clean/buggy HTML and computeHealth penalty/compat', () => {
  const gh = require(path.join(ROOT, 'js/game-health.js'));
  const cleanHtml = '<!DOCTYPE html><html><head><title>T</title><meta name="description" content="D"><link rel="icon" href="f.svg"><link rel="stylesheet" href="styles/tailwind.css"></head><body><a href="index.html">Back</a><div id="ok"></div><script>document.getElementById("ok").textContent="hi";</script></body></html>';
  const clean = gh.runDeepDebug(cleanHtml, { id: 'demo' });
  assert.equal(clean.scriptTagBalanced, true);
  assert.equal(clean.inlineScriptCount, 1);
  assert.deepEqual(clean.syntaxErrors, []);
  assert.deepEqual(clean.duplicateIds, []);
  assert.deepEqual(clean.missingElementIds, []);
  assert.equal(clean.issueCount, 0);

  const buggyHtml = '<!DOCTYPE html><html><head><title>T</title></head><body><div id="dup"></div><div id="dup"></div><script>const x = (;</script><script>document.getElementById("ghost").click();</script><script></body></html>';
  const buggy = gh.runDeepDebug(buggyHtml, { id: 'bad' });
  assert.equal(buggy.scriptTagBalanced, false);
  assert.equal(buggy.syntaxErrors.length, 1);
  assert.deepEqual(buggy.duplicateIds, ['dup']);
  assert.deepEqual(buggy.missingElementIds, ['ghost']);
  assert.ok(buggy.issueCount >= 4);

  const baseMetrics = { statusCode: 200, httpOk: true, latencyMs: 50, sizeKB: 80, iconOk: true, hasCloudSave: true, hasResponsiveViewport: true, statsAvailable: false };
  const withoutDd = gh.computeHealth(baseMetrics);
  const withCleanDd = gh.computeHealth({ ...baseMetrics, deepDebug: clean });
  const withBuggyDd = gh.computeHealth({ ...baseMetrics, deepDebug: buggy });
  assert.equal(withoutDd.score, withCleanDd.score, 'Clean deepDebug must match omitted score');
  assert.ok(!withoutDd.checks.some(c => c.key === 'deepDebug'), 'Omitted deepDebug must not add check');
  assert.ok(withBuggyDd.checks.some(c => c.key === 'deepDebug' && !c.passed), 'Buggy deepDebug must add failed check');
  assert.equal(withBuggyDd.status, 'critical', 'Buggy deepDebug with syntax/DOM errors must be flagged critical regardless of score');
  assert.ok(withBuggyDd.score < withoutDd.score, 'Buggy deepDebug must penalize score');
});
