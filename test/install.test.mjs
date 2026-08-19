import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PACKAGE_MANAGERS,
  inferPackageManager,
  defaultInstallSteps,
  slugifyName,
  usageLangHint,
} from '../src/install.js';
import { parseTechStack } from '../src/badges.js';
import { STEPS, STEP_COUNT, stepById, completeness } from '../src/steps.js';

test('inferPackageManager defaults to npm', () => {
  assert.equal(inferPackageManager([]), 'npm');
  assert.equal(inferPackageManager(parseTechStack('React')), 'npm');
});

test('inferPackageManager picks pip for python stacks', () => {
  assert.equal(inferPackageManager(parseTechStack('Python, Django')), 'pip');
});

test('inferPackageManager picks cargo for rust', () => {
  assert.equal(inferPackageManager(parseTechStack('Rust')), 'cargo');
});

test('inferPackageManager picks go, maven, bundler, composer', () => {
  assert.equal(inferPackageManager(parseTechStack('Go')), 'go');
  assert.equal(inferPackageManager(parseTechStack('Java, Spring')), 'maven');
  assert.equal(inferPackageManager(parseTechStack('Ruby, Rails')), 'bundler');
  assert.equal(inferPackageManager(parseTechStack('PHP, Laravel')), 'composer');
});

test('every package manager entry has an install command', () => {
  for (const [id, pm] of Object.entries(PACKAGE_MANAGERS)) {
    assert.ok(pm.install, `${id} missing install`);
    assert.ok(pm.run, `${id} missing run`);
  }
});

test('defaultInstallSteps clones from a known repo slug', () => {
  const s = defaultInstallSteps({ repoSlug: 'a/cool-repo', techEntries: parseTechStack('React') });
  assert.match(s, /git clone https:\/\/github\.com\/a\/cool-repo\.git/);
  assert.match(s, /cd cool-repo/);
  assert.match(s, /npm install/);
});

test('defaultInstallSteps uses project name slug when no repo', () => {
  const s = defaultInstallSteps({ projectName: 'My Cool Tool', techEntries: [] });
  assert.match(s, /cd my-cool-tool/);
});

test('defaultInstallSteps falls back fully when nothing is known', () => {
  const s = defaultInstallSteps({});
  assert.match(s, /git clone/);
  assert.match(s, /cd my-project/);
});

test('slugifyName produces url-safe slugs', () => {
  assert.equal(slugifyName('My Cool Tool!'), 'my-cool-tool');
  assert.equal(slugifyName('  A--B  '), 'a-b');
  assert.equal(slugifyName(''), 'my-project');
  assert.equal(slugifyName('###'), 'my-project');
});

test('usageLangHint maps first tech to a fence language', () => {
  assert.equal(usageLangHint(parseTechStack('Python')), 'python');
  assert.equal(usageLangHint(parseTechStack('TypeScript')), 'ts');
  assert.equal(usageLangHint(parseTechStack('Go')), 'go');
  assert.equal(usageLangHint([]), '');
  assert.equal(usageLangHint(parseTechStack('Docker')), '');
});

test('STEPS is a guided multi-step form and STEP_COUNT matches', () => {
  assert.ok(STEPS.length >= 8);
  assert.equal(STEP_COUNT, STEPS.length);
});

test('every step has id, title, prompt and kind', () => {
  for (const s of STEPS) {
    assert.ok(s.id, 'missing id');
    assert.ok(s.title, `${s.id} missing title`);
    assert.ok(s.prompt, `${s.id} missing prompt`);
    assert.ok(s.kind, `${s.id} missing kind`);
  }
});

test('step ids are unique', () => {
  const ids = STEPS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('stepById finds steps and returns null otherwise', () => {
  assert.equal(stepById('name').title, 'Name & tagline');
  assert.equal(stepById('nope'), null);
});

test('completeness reports all missing for empty state', () => {
  const c = completeness({});
  assert.equal(c.percent, 0);
  assert.ok(c.missing.includes('name'));
  assert.ok(c.missing.includes('features'));
});

test('completeness treats a filled features array as complete', () => {
  const c = completeness({
    name: 'X',
    problem: 'p',
    audience: 'a',
    features: ['one'],
    stack: 'React',
    install: 'npm i',
    usage: 'x',
  });
  assert.equal(c.percent, 100);
  assert.deepEqual(c.missing, []);
});

test('completeness ignores optional config in the count', () => {
  const c = completeness({
    name: 'X',
    problem: 'p',
    audience: 'a',
    features: ['one'],
    stack: 'React',
    install: 'npm i',
    usage: 'x',
    config: [],
  });
  assert.equal(c.percent, 100);
});

test('completeness counts an empty features array as missing', () => {
  const c = completeness({ name: 'X', features: [] });
  assert.ok(c.missing.includes('features'));
});
