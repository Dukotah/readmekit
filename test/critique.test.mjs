import { test } from 'node:test';
import assert from 'node:assert/strict';
import { critique, critiqueSummary, wordCount } from '../src/critique.js';

test('wordCount counts words, tolerant of whitespace', () => {
  assert.equal(wordCount(''), 0);
  assert.equal(wordCount('   '), 0);
  assert.equal(wordCount('one'), 1);
  assert.equal(wordCount('  one   two  three '), 3);
});

test('empty state produces high-severity tips first', () => {
  const tips = critique({});
  assert.ok(tips.length > 0);
  // First tip must be a high-severity one.
  assert.equal(tips[0].severity, 'high');
  const ids = tips.map((t) => t.id);
  assert.ok(ids.includes('usage-missing'));
  assert.ok(ids.includes('screenshot-missing'));
  assert.ok(ids.includes('name-missing'));
});

test('tips are ordered high -> medium -> low', () => {
  const tips = critique({});
  const rank = { high: 0, medium: 1, low: 2 };
  for (let i = 1; i < tips.length; i++) {
    assert.ok(rank[tips[i - 1].severity] <= rank[tips[i].severity]);
  }
});

test('long tagline triggers a length tip with the count', () => {
  const tagline = Array.from({ length: 20 }, (_, i) => `w${i}`).join(' ');
  const tips = critique({ tagline });
  const t = tips.find((x) => x.id === 'tagline-long');
  assert.ok(t);
  assert.match(t.message, /20 words/);
});

test('one feature suggests adding more; six features do not', () => {
  const one = critique({ features: ['a'] });
  assert.ok(one.find((t) => t.id === 'features-few'));
  const six = critique({ features: ['a', 'b', 'c', 'd', 'e', 'f'] });
  assert.ok(!six.find((t) => t.id === 'features-few'));
  assert.ok(!six.find((t) => t.id === 'features-missing'));
});

test('too many features triggers a trim tip', () => {
  const many = critique({ features: Array.from({ length: 10 }, (_, i) => `f${i}`) });
  assert.ok(many.find((t) => t.id === 'features-many'));
});

test('missing repo slug suggests unlocking badges', () => {
  const tips = critique({ repo: '' });
  assert.ok(tips.find((t) => t.id === 'repo-missing'));
  const withRepo = critique({ repo: 'owner/repo' });
  assert.ok(!withRepo.find((t) => t.id === 'repo-missing'));
});

test('providing a usage example removes the usage tip', () => {
  const tips = critique({ usage: 'run()' });
  assert.ok(!tips.find((t) => t.id === 'usage-missing'));
});

test('a screenshot removes the screenshot tip', () => {
  const tips = critique({ screenshot: 'https://x/y.png' });
  assert.ok(!tips.find((t) => t.id === 'screenshot-missing'));
});

test('all-unknown stack triggers a spelling tip', () => {
  const tips = critique({ stack: 'Frobnicator, Wibble' });
  assert.ok(tips.find((t) => t.id === 'stack-unknown'));
  const known = critique({ stack: 'React, Node.js' });
  assert.ok(!known.find((t) => t.id === 'stack-unknown'));
});

test('a fully filled project yields few or no tips', () => {
  const tips = critique({
    name: 'Thing',
    tagline: 'A short punchy tagline here',
    problem: 'It solves a real and clearly described painful problem for people',
    audience: 'developers',
    features: ['a', 'b', 'c', 'd'],
    stack: 'React, Node.js',
    usage: 'thing()',
    repo: 'me/thing',
    screenshot: 'https://x/y.png',
  });
  assert.equal(tips.length, 0);
});

test('critiqueSummary combines completeness and top tip', () => {
  const s = critiqueSummary({});
  assert.equal(typeof s.percent, 'number');
  assert.ok(Array.isArray(s.missing));
  assert.ok(s.topTip);
  assert.equal(s.topTip.severity, 'high');
});

test('critique never throws on garbage input', () => {
  assert.doesNotThrow(() => critique(null));
  assert.doesNotThrow(() => critique({ features: 'not-an-array', tagline: 123 }));
});
