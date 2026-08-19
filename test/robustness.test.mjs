// robustness.test.mjs — adversarial QA regression tests. These lock in the
// fixes for crashes on non-string / corrupt input and confirm the preview
// renderer's XSS defenses for user-supplied project text.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { generateReadme, normalizeProject } from '../src/generate.js';
import { renderMarkdown, renderInline, escapeHtml, sanitizeUrl } from '../src/markdown.js';
import { normalizeRepoSlug } from '../src/badges.js';
import { completeness } from '../src/steps.js';

// ── normalizeProject / generateReadme must never throw on hostile input ──────

test('generateReadme survives non-string scalar fields (number/boolean)', () => {
  const { markdown } = generateReadme({
    name: 123,
    tagline: true,
    problem: 0,
    stack: 42,
    install: '',
    license: 'MIT',
  });
  assert.match(markdown, /^# 123/);
});

test('generateReadme survives object / array shaped fields without emitting [object Object]', () => {
  const { markdown } = generateReadme({
    name: { a: 1 },
    tagline: [1, 2, 3],
    features: 'not-an-array',
    config: 'not-an-array',
    install: '',
    license: 'MIT',
  });
  assert.doesNotMatch(markdown, /\[object Object\]/);
  // name coerced away to the fallback title
  assert.match(markdown, /^# Project Name/);
});

test('normalizeProject drops non-string feature entries instead of crashing', () => {
  const p = normalizeProject({ features: [null, '', { x: 1 }, 'keep me', '   '] });
  assert.deepEqual(p.features, ['keep me']);
});

test('generateReadme renders only the valid feature bullets', () => {
  const { markdown } = generateReadme({
    name: 'x',
    features: [null, '', { x: 1 }, 'ok'],
    install: '',
    license: 'MIT',
  });
  const bullets = markdown.match(/^- ok$/gm) || [];
  assert.equal(bullets.length, 1);
});

test('normalizeProject drops malformed config rows and coerces keys', () => {
  const p = normalizeProject({
    config: [{ key: 123, desc: {} }, null, 'string', { name: 'K', description: 'D' }],
  });
  assert.deepEqual(p.config, [
    { key: '123', desc: '' },
    { key: 'K', desc: 'D' },
  ]);
});

test('normalizeProject tolerates null / array / primitive top-level input', () => {
  for (const bad of [null, undefined, [1, 2, 3], 'string', 42, true]) {
    const p = normalizeProject(bad);
    assert.equal(typeof p.name, 'string');
    assert.equal(p.name, '');
    assert.equal(p.license, 'MIT');
  }
});

test('normalizeProject preserves boolean toggles and defaults them to true', () => {
  assert.equal(normalizeProject({}).includeToc, true);
  assert.equal(normalizeProject({}).includeContributing, true);
  assert.equal(normalizeProject({ includeToc: false }).includeToc, false);
  assert.equal(normalizeProject({ includeContributing: false }).includeContributing, false);
});

test('completeness handles null / undefined / empty state', () => {
  for (const s of [null, undefined, {}]) {
    const c = completeness(s);
    assert.equal(c.complete, 0);
    assert.equal(c.total, 7);
    assert.equal(c.percent, 0);
  }
});

// ── XSS / injection defenses in the preview renderer ─────────────────────────

test('script tags in project name are escaped, never executed, in the preview', () => {
  const { markdown } = generateReadme({
    name: '<script>alert(1)</script>',
    install: '',
    license: 'MIT',
  });
  const html = renderMarkdown(markdown);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('img-injection in a feature cannot break out of an attribute in the preview', () => {
  const html = renderInline(escapeHtml('![x"onerror=alert(1) ](http://a)'));
  // the stray quote is entity-encoded, so the alt attribute cannot be escaped
  assert.match(html, /alt="x&quot;onerror=alert\(1\) "/);
  assert.doesNotMatch(html, /onerror=alert\(1\)"/);
});

test('javascript:/data:/vbscript: urls are neutralized to # in links and images', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '#');
  assert.equal(sanitizeUrl('JavaScript:alert(1)'), '#');
  assert.equal(sanitizeUrl('  javascript:alert(1)'), '#');
  assert.equal(sanitizeUrl('vbscript:msgbox(1)'), '#');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '#');
  // legitimate urls survive
  assert.equal(sanitizeUrl('https://example.com'), 'https://example.com');
  assert.equal(sanitizeUrl('#anchor'), '#anchor');
  assert.equal(sanitizeUrl('mailto:a@b.com'), 'mailto:a@b.com');
});

test('a huge project name is handled without error', () => {
  const big = 'x'.repeat(500000);
  const { markdown } = generateReadme({ name: big, install: '', license: 'MIT' });
  assert.ok(markdown.length >= big.length);
});

// ── repo slug parsing edge cases ─────────────────────────────────────────────

test('normalizeRepoSlug rejects path traversal and non-slug input', () => {
  assert.equal(normalizeRepoSlug('../../etc/passwd'), null);
  assert.equal(normalizeRepoSlug('owner/repo/extra'), null);
  assert.equal(normalizeRepoSlug(''), null);
  assert.equal(normalizeRepoSlug(null), null);
});

test('normalizeRepoSlug accepts common real-world forms', () => {
  assert.equal(normalizeRepoSlug('owner/repo'), 'owner/repo');
  assert.equal(normalizeRepoSlug('https://github.com/owner/repo.git'), 'owner/repo');
  assert.equal(normalizeRepoSlug('git@github.com:owner/repo.git'), 'owner/repo');
  assert.equal(normalizeRepoSlug('github.com/owner/repo/'), 'owner/repo');
});
