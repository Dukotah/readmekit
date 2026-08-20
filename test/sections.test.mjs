import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateReadme, normalizeProject, buildHero, htmlEscape, safeUrl } from '../src/generate.js';
import { extraBadgesMarkdown } from '../src/badges.js';
import { renderMarkdown } from '../src/markdown.js';

test('normalizeProject carries new optional fields', () => {
  const p = normalizeProject({
    screenshot: 'https://x/y.png',
    screenshotAlt: 'shot',
    demo: 'https://demo',
    contact: 'me@x.com',
    npm: 'pkg',
    roadmap: ['done thing', { text: 'todo', done: false }, { text: 'shipped', done: true }],
    acknowledgments: ['thanks a', '', '  '],
    includeHero: true,
    includeBuildBadge: true,
  });
  assert.equal(p.screenshot, 'https://x/y.png');
  assert.equal(p.includeHero, true);
  assert.equal(p.includeBuildBadge, true);
  assert.deepEqual(p.roadmap, [
    { text: 'done thing', done: false },
    { text: 'todo', done: false },
    { text: 'shipped', done: true },
  ]);
  assert.deepEqual(p.acknowledgments, ['thanks a']);
});

test('opt-in fields default off / empty', () => {
  const p = normalizeProject({});
  assert.equal(p.includeHero, false);
  assert.equal(p.includeBuildBadge, false);
  assert.deepEqual(p.roadmap, []);
  assert.deepEqual(p.acknowledgments, []);
});

test('screenshot section renders with alt and demo link', () => {
  const { markdown, sections } = generateReadme({
    name: 'Thing',
    screenshot: 'https://img/a.png',
    screenshotAlt: 'the app',
    demo: 'https://thing.app',
  });
  assert.ok(sections.includes('Screenshots'));
  assert.ok(markdown.includes('## Screenshots'));
  assert.ok(markdown.includes('![the app](https://img/a.png)'));
  assert.ok(markdown.includes('[Live demo](https://thing.app)'));
});

test('screenshot alt falls back to project name', () => {
  const { markdown } = generateReadme({ name: 'Boardly', screenshot: 'https://img/a.png' });
  assert.ok(markdown.includes('![Boardly screenshot](https://img/a.png)'));
});

test('roadmap renders as a checkbox list', () => {
  const { markdown, sections } = generateReadme({
    name: 'X',
    roadmap: [{ text: 'ship', done: true }, { text: 'later', done: false }],
  });
  assert.ok(sections.includes('Roadmap'));
  assert.ok(markdown.includes('- [x] ship'));
  assert.ok(markdown.includes('- [ ] later'));
});

test('acknowledgments and contact render as their own sections', () => {
  const { markdown, sections } = generateReadme({
    name: 'X',
    acknowledgments: ['Thanks A', 'Thanks B'],
    contact: 'Ping @me on GitHub',
  });
  assert.ok(sections.includes('Acknowledgments'));
  assert.ok(sections.includes('Contact'));
  assert.ok(markdown.includes('## Acknowledgments'));
  assert.ok(markdown.includes('- Thanks A'));
  assert.ok(markdown.includes('## Contact'));
  assert.ok(markdown.includes('Ping @me on GitHub'));
});

test('omitted optional sections do not appear', () => {
  const { markdown, sections } = generateReadme({ name: 'X' });
  assert.ok(!sections.includes('Screenshots'));
  assert.ok(!sections.includes('Roadmap'));
  assert.ok(!sections.includes('Acknowledgments'));
  assert.ok(!sections.includes('Contact'));
  assert.ok(!markdown.includes('## Screenshots'));
});

test('hero renders a centered HTML block and no plain # title', () => {
  const { markdown } = generateReadme({
    name: 'Thing',
    tagline: 'A great thing',
    repo: 'me/thing',
    includeHero: true,
  });
  assert.ok(markdown.includes('<div align="center">'));
  assert.ok(markdown.includes('<h1>Thing</h1>'));
  assert.ok(markdown.includes('<em>A great thing</em>'));
  // no markdown H1 when hero is on
  assert.ok(!markdown.startsWith('# Thing'));
});

test('buildHero escapes user values (no raw HTML injection)', () => {
  const hero = buildHero('<script>x</script>', 'a & b <b>', [], null, '');
  assert.ok(hero.includes('&lt;script&gt;'));
  assert.ok(hero.includes('a &amp; b &lt;b&gt;'));
  assert.ok(!hero.includes('<script>x</script>'));
});

test('htmlEscape covers the dangerous characters', () => {
  assert.equal(htmlEscape(`<>&"'`), '&lt;&gt;&amp;&quot;&#39;');
  assert.equal(htmlEscape(null), '');
});

test('extraBadgesMarkdown builds npm, build, coverage, downloads', () => {
  const b = extraBadgesMarkdown({ npm: 'my-pkg', build: true, coverage: true, downloads: true }, 'me/repo');
  const joined = b.join(' ');
  assert.ok(joined.includes('npm/v/my-pkg'));
  assert.ok(joined.includes('actions/workflow/status/me/repo'));
  assert.ok(joined.includes('codecov/c/github/me/repo'));
  assert.ok(joined.includes('npm/dm/my-pkg'));
});

test('extraBadgesMarkdown returns [] when nothing requested', () => {
  assert.deepEqual(extraBadgesMarkdown({}, null), []);
});

test('build/coverage badges require a repo slug', () => {
  const b = extraBadgesMarkdown({ build: true, coverage: true }, null);
  assert.deepEqual(b, []);
});

test('downloads badge falls back to github releases without npm', () => {
  const b = extraBadgesMarkdown({ downloads: true }, 'me/repo');
  assert.ok(b[0].includes('github/downloads/me/repo/total'));
});

test('generated badge row includes opt-in npm badge', () => {
  const { markdown } = generateReadme({ name: 'X', repo: 'me/x', npm: 'x', includeBuildBadge: true });
  assert.ok(markdown.includes('npm/v/x'));
  assert.ok(markdown.includes('actions/workflow/status/me/x'));
});

test('renderMarkdown renders task-list checkboxes', () => {
  const html = renderMarkdown('- [x] done\n- [ ] todo');
  assert.ok(html.includes('type="checkbox"'));
  assert.ok(html.includes('checked'));
  assert.ok(html.includes('done'));
  assert.ok(html.includes('todo'));
});

test('output stays deterministic (same input -> same output)', () => {
  const input = { name: 'X', roadmap: [{ text: 'a', done: true }], acknowledgments: ['b'] };
  assert.equal(generateReadme(input).markdown, generateReadme(input).markdown);
});

test('safeUrl drops dangerous schemes but keeps http(s)/mailto/relative', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,<script>'), '');
  assert.equal(safeUrl('vbscript:msgbox'), '');
  assert.equal(safeUrl('  JavaScript:alert(1)'), '');
  assert.equal(safeUrl('https://ok.app'), 'https://ok.app');
  assert.equal(safeUrl('http://ok.app'), 'http://ok.app');
  assert.equal(safeUrl('//cdn.app/x'), '//cdn.app/x');
  assert.equal(safeUrl('/local/path'), '/local/path');
  assert.equal(safeUrl('mailto:a@b.com'), 'mailto:a@b.com');
  assert.equal(safeUrl(''), '');
  assert.equal(safeUrl(null), '');
});

test('hero never emits a javascript: demo href', () => {
  const hero = buildHero('T', 'tag', [], 'https://github.com/a/b', 'javascript:alert(1)');
  assert.ok(!hero.includes('javascript:'));
  assert.ok(!/Live Demo/.test(hero)); // dropped entirely since URL is unsafe
});

test('Screenshots demo link drops dangerous scheme and omits empty section', () => {
  // demo-only with a dangerous scheme => no Screenshots section at all
  const { markdown, sections } = generateReadme({ name: 'X', demo: 'javascript:alert(1)' });
  assert.ok(!markdown.includes('javascript:'));
  assert.ok(!sections.includes('Screenshots'));
});

test('Screenshots demo link keeps safe scheme', () => {
  const { markdown } = generateReadme({ name: 'X', demo: 'https://thing.app' });
  assert.ok(markdown.includes('[Live demo](https://thing.app)'));
});

test('screenshot image with dangerous scheme is dropped', () => {
  const { markdown, sections } = generateReadme({ name: 'X', screenshot: 'javascript:alert(1)' });
  assert.ok(!markdown.includes('javascript:'));
  assert.ok(!sections.includes('Screenshots'));
});
