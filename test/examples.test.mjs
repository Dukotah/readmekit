import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../data/examples.js';
import { generateReadme } from '../src/generate.js';
import { findLicense } from '../src/badges.js';

test('there are presets for the main project archetypes', () => {
  const keys = EXAMPLES.map((e) => e.key);
  for (const k of ['cli', 'webapp', 'library', 'action', 'api', 'ml']) {
    assert.ok(keys.includes(k), `missing preset: ${k}`);
  }
});

test('every example has a label and a project', () => {
  for (const ex of EXAMPLES) {
    assert.ok(ex.label && typeof ex.label === 'string');
    assert.ok(ex.project && typeof ex.project === 'object');
  }
});

test('every example generates a non-trivial README with core sections', () => {
  for (const ex of EXAMPLES) {
    const { markdown, sections } = generateReadme(ex.project);
    assert.ok(markdown.length > 200, `${ex.key} README too short`);
    for (const s of ['Features', 'Installation', 'Usage', 'License']) {
      assert.ok(sections.includes(s), `${ex.key} missing ${s}`);
    }
  }
});

test('example licenses are all valid picker ids', () => {
  for (const ex of EXAMPLES) {
    assert.ok(findLicense(ex.project.license), `${ex.key} has unknown license`);
  }
});
