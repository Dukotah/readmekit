import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  renderInline,
  sanitizeUrl,
  renderMarkdown,
} from '../src/markdown.js';
import { generateReadme } from '../src/generate.js';

test('escapeHtml neutralizes angle brackets and quotes', () => {
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
  assert.equal(escapeHtml('a & "b" \'c\''), 'a &amp; &quot;b&quot; &#39;c&#39;');
});

test('renderInline renders bold and inline code', () => {
  assert.equal(renderInline('a **bold** b'), 'a <strong>bold</strong> b');
  assert.equal(renderInline('use `npm`'), 'use <code>npm</code>');
});

test('renderInline renders links and images', () => {
  assert.match(renderInline('[go](https://x.com)'), /<a href="https:\/\/x\.com"/);
  assert.match(renderInline('![alt](https://x.com/i.png)'), /<img src="https:\/\/x\.com\/i\.png" alt="alt"/);
});

test('sanitizeUrl allows http, anchors, mailto and blocks javascript', () => {
  assert.equal(sanitizeUrl('https://x.com'), 'https://x.com');
  assert.equal(sanitizeUrl('//x.com'), '//x.com');
  assert.equal(sanitizeUrl('#license'), '#license');
  assert.equal(sanitizeUrl('mailto:a@b.com'), 'mailto:a@b.com');
  assert.equal(sanitizeUrl('javascript:alert(1)'), '#');
  assert.equal(sanitizeUrl('data:text/html,x'), '#');
});

test('renderMarkdown escapes raw html in a heading (no injection)', () => {
  const out = renderMarkdown('# <img src=x onerror=alert(1)>');
  assert.doesNotMatch(out, /<img src=x/);
  assert.match(out, /&lt;img/);
});

test('renderMarkdown renders headings at the right level', () => {
  assert.match(renderMarkdown('# Title'), /<h1>Title<\/h1>/);
  assert.match(renderMarkdown('### Sub'), /<h3>Sub<\/h3>/);
});

test('renderMarkdown renders a bullet list', () => {
  const out = renderMarkdown('- one\n- two');
  assert.match(out, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
});

test('renderMarkdown renders an ordered list', () => {
  const out = renderMarkdown('1. first\n2. second');
  assert.match(out, /<ol><li>first<\/li><li>second<\/li><\/ol>/);
});

test('renderMarkdown renders a blockquote', () => {
  assert.match(renderMarkdown('> quoted'), /<blockquote>quoted<\/blockquote>/);
});

test('renderMarkdown renders a fenced code block without interpreting markup', () => {
  const out = renderMarkdown('```js\nconst x = **1**;\n```');
  assert.match(out, /<pre><code>const x = \*\*1\*\*;<\/code><\/pre>/);
});

test('renderMarkdown code block escapes html', () => {
  const out = renderMarkdown('```\n<b>hi</b>\n```');
  assert.match(out, /&lt;b&gt;hi&lt;\/b&gt;/);
});

test('renderMarkdown renders a table', () => {
  const out = renderMarkdown('| Option | Description |\n| --- | --- |\n| `FOO` | the foo |');
  assert.match(out, /<table>/);
  assert.match(out, /<th>Option<\/th>/);
  assert.match(out, /<td><code>FOO<\/code><\/td>/);
});

test('renderMarkdown renders a paragraph', () => {
  assert.match(renderMarkdown('just some prose here'), /<p>just some prose here<\/p>/);
});

test('renderMarkdown handles empty input', () => {
  assert.equal(renderMarkdown(''), '');
  assert.equal(renderMarkdown(null), '');
});

test('renderMarkdown round-trips a full generated README without throwing', () => {
  const { markdown } = generateReadme({
    name: 'Demo',
    tagline: 'A demo.',
    problem: 'It hurt.',
    audience: 'Devs.',
    features: ['fast', 'small'],
    stack: 'React, Node.js',
    repo: 'a/b',
    usage: 'console.log(1)',
    config: [{ key: 'PORT', desc: 'the port' }],
    license: 'MIT',
    author: 'Dukotah',
  });
  const html = renderMarkdown(markdown);
  assert.match(html, /<h1>Demo<\/h1>/);
  assert.match(html, /<table>/);
  assert.match(html, /<pre><code>/);
  assert.doesNotMatch(html, /onerror/);
});
