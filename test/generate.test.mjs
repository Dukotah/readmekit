import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyProject,
  normalizeProject,
  fenceFor,
  codeBlock,
  anchorSlug,
  generateReadme,
} from '../src/generate.js';

test('emptyProject has sane defaults', () => {
  const p = emptyProject();
  assert.equal(p.license, 'MIT');
  assert.deepEqual(p.features, []);
  assert.deepEqual(p.config, []);
  assert.equal(p.includeContributing, true);
});

test('normalizeProject filters blank features', () => {
  const p = normalizeProject({ features: ['a', '', '  ', 'b'] });
  assert.deepEqual(p.features, ['a', 'b']);
});

test('normalizeProject normalizes config entries', () => {
  const p = normalizeProject({
    config: [
      { name: 'FOO', description: 'the foo' },
      { key: 'BAR', desc: 'the bar' },
      { key: '', desc: 'dropped' },
    ],
  });
  assert.equal(p.config.length, 2);
  assert.deepEqual(p.config[0], { key: 'FOO', desc: 'the foo' });
  assert.deepEqual(p.config[1], { key: 'BAR', desc: 'the bar' });
});

test('fenceFor returns three backticks for plain text', () => {
  assert.equal(fenceFor('hello world'), '```');
});

test('fenceFor grows past inner backtick runs', () => {
  assert.equal(fenceFor('a ``` b'), '````');
  assert.equal(fenceFor('a ```` b'), '`````');
});

test('codeBlock wraps body with language hint', () => {
  const b = codeBlock('npm install', 'bash');
  assert.equal(b, '```bash\nnpm install\n```');
});

test('codeBlock uses a longer fence when body has a triple backtick', () => {
  const b = codeBlock('```js\nx\n```', 'md');
  assert.ok(b.startsWith('````md\n'));
  assert.ok(b.endsWith('\n````'));
});

test('anchorSlug matches github anchors', () => {
  assert.equal(anchorSlug('Tech Stack'), 'tech-stack');
  assert.equal(anchorSlug('Table of Contents'), 'table-of-contents');
  assert.equal(anchorSlug("What's New?"), 'whats-new');
});

test('generateReadme renders the title and tagline', () => {
  const { markdown } = generateReadme({ name: 'MyTool', tagline: 'Does things.' });
  assert.match(markdown, /^# MyTool\n/);
  assert.match(markdown, /> Does things\./);
});

test('generateReadme falls back to placeholder title', () => {
  const { markdown } = generateReadme({});
  assert.match(markdown, /^# Project Name/);
});

test('generateReadme omits About when no problem or audience', () => {
  const { markdown, sections } = generateReadme({ name: 'X' });
  assert.ok(!sections.includes('About'));
  assert.doesNotMatch(markdown, /## About/);
});

test('generateReadme renders About with audience callout', () => {
  const { markdown } = generateReadme({
    name: 'X',
    problem: 'It hurts.',
    audience: 'Everyone.',
  });
  assert.match(markdown, /## About\n\nIt hurts\./);
  assert.match(markdown, /\*\*Who it's for:\*\* Everyone\./);
});

test('generateReadme renders About with only audience', () => {
  const { markdown, sections } = generateReadme({ name: 'X', audience: 'Devs.' });
  assert.ok(sections.includes('About'));
  assert.match(markdown, /\*\*Who it's for:\*\* Devs\./);
});

test('generateReadme renders a features list', () => {
  const { markdown } = generateReadme({ name: 'X', features: ['Fast', 'Small'] });
  assert.match(markdown, /## Features\n\n- Fast\n- Small/);
});

test('generateReadme renders tech badges', () => {
  const { markdown } = generateReadme({ name: 'X', stack: 'React, Python' });
  assert.match(markdown, /## Tech Stack/);
  assert.match(markdown, /!\[React\]/);
  assert.match(markdown, /!\[Python\]/);
});

test('generateReadme always includes an Installation section', () => {
  const { markdown, sections } = generateReadme({ name: 'X' });
  assert.ok(sections.includes('Installation'));
  assert.match(markdown, /## Installation/);
  assert.match(markdown, /```bash/);
});

test('generateReadme uses provided install steps verbatim', () => {
  const { markdown } = generateReadme({ name: 'X', install: 'make build\nmake run' });
  assert.match(markdown, /```bash\nmake build\nmake run\n```/);
});

test('generateReadme auto-fills install from repo + python stack', () => {
  const { markdown } = generateReadme({ name: 'X', repo: 'a/b', stack: 'Python' });
  assert.match(markdown, /git clone https:\/\/github\.com\/a\/b\.git/);
  assert.match(markdown, /cd b/);
  assert.match(markdown, /pip install -r requirements\.txt/);
});

test('generateReadme renders usage with inferred language', () => {
  const { markdown } = generateReadme({
    name: 'X',
    stack: 'Python',
    usage: 'print("hi")',
  });
  assert.match(markdown, /## Usage\n\n```python\nprint\("hi"\)\n```/);
});

test('generateReadme respects an explicit usageLang', () => {
  const { markdown } = generateReadme({ name: 'X', usage: 'echo hi', usageLang: 'bash' });
  assert.match(markdown, /```bash\necho hi\n```/);
});

test('generateReadme omits Usage when empty', () => {
  const { sections } = generateReadme({ name: 'X' });
  assert.ok(!sections.includes('Usage'));
});

test('generateReadme renders a configuration table', () => {
  const { markdown } = generateReadme({
    name: 'X',
    config: [{ key: 'DATABASE_URL', desc: 'connection string' }],
  });
  assert.match(markdown, /## Configuration/);
  assert.match(markdown, /\| Option \| Description \|/);
  assert.match(markdown, /\| `DATABASE_URL` \| connection string \|/);
});

test('generateReadme escapes pipe characters in config cells', () => {
  const { markdown } = generateReadme({
    name: 'X',
    config: [{ key: 'MODE', desc: 'a | b' }],
  });
  assert.match(markdown, /a \\\| b/);
});

test('generateReadme uses an em dash for empty config descriptions', () => {
  const { markdown } = generateReadme({ name: 'X', config: [{ key: 'FOO', desc: '' }] });
  assert.match(markdown, /\| `FOO` \| — \|/);
});

test('generateReadme includes Contributing by default and can skip it', () => {
  const withIt = generateReadme({ name: 'X' });
  assert.ok(withIt.sections.includes('Contributing'));
  const without = generateReadme({ name: 'X', includeContributing: false });
  assert.ok(!without.sections.includes('Contributing'));
});

test('generateReadme renders the MIT license blurb and copyright', () => {
  const { markdown } = generateReadme({ name: 'X', license: 'MIT', author: 'Dukotah' });
  assert.match(markdown, /## License/);
  assert.match(markdown, /MIT License/);
  assert.match(markdown, /Copyright © \d{4} Dukotah/);
});

test('generateReadme handles the none license without copyright', () => {
  const { markdown } = generateReadme({ name: 'X', license: 'none', author: 'Dukotah' });
  assert.match(markdown, /All rights reserved/);
  assert.doesNotMatch(markdown, /Copyright ©/);
});

test('generateReadme adds a TOC when there are 3+ sections', () => {
  const { markdown } = generateReadme({
    name: 'X',
    problem: 'p',
    features: ['f'],
    usage: 'u',
  });
  assert.match(markdown, /## Table of Contents/);
  assert.match(markdown, /- \[About\]\(#about\)/);
  assert.match(markdown, /- \[Installation\]\(#installation\)/);
});

test('generateReadme can suppress the TOC', () => {
  const { markdown } = generateReadme({
    name: 'X',
    problem: 'p',
    features: ['f'],
    usage: 'u',
    includeToc: false,
  });
  assert.doesNotMatch(markdown, /## Table of Contents/);
});

test('generateReadme includes repo status badges when repo is set', () => {
  const { markdown, badges } = generateReadme({ name: 'X', repo: 'Dukotah/readmekit' });
  assert.ok(badges.length >= 3);
  assert.match(markdown, /github\/stars\/Dukotah\/readmekit/);
});

test('generateReadme output ends with a single trailing newline', () => {
  const { markdown } = generateReadme({ name: 'X' });
  assert.ok(markdown.endsWith('\n'));
  assert.ok(!markdown.endsWith('\n\n'));
});

test('generateReadme never leaves 3+ consecutive newlines', () => {
  const { markdown } = generateReadme({
    name: 'X',
    problem: 'p',
    features: ['a', 'b'],
    stack: 'React',
    usage: 'u',
    config: [{ key: 'K', desc: 'd' }],
  });
  assert.doesNotMatch(markdown, /\n{3,}/);
});

test('generateReadme is deterministic for identical input', () => {
  const input = { name: 'X', problem: 'p', features: ['a'], stack: 'Go', usage: 'x' };
  assert.equal(generateReadme(input).markdown, generateReadme(input).markdown);
});
