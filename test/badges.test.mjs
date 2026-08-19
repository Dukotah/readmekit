import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  shieldEscape,
  resolveTech,
  parseTechStack,
  techBadgeUrl,
  techBadgeMarkdown,
  findLicense,
  licenseBadgeMarkdown,
  repoBadgesMarkdown,
  normalizeRepoSlug,
  repoUrlFrom,
} from '../src/badges.js';

test('shieldEscape converts spaces to underscores', () => {
  assert.equal(shieldEscape('Google Cloud'), 'Google_Cloud');
});

test('shieldEscape doubles dashes and underscores', () => {
  assert.equal(shieldEscape('a-b_c'), 'a--b__c');
  assert.equal(shieldEscape('BSD-3-Clause'), 'BSD--3--Clause');
});

test('resolveTech matches canonical ids', () => {
  assert.equal(resolveTech('react').id, 'react');
  assert.equal(resolveTech('TypeScript').id, 'typescript');
});

test('resolveTech resolves aliases case-insensitively', () => {
  assert.equal(resolveTech('Node.js').id, 'nodejs');
  assert.equal(resolveTech('JS').id, 'javascript');
  assert.equal(resolveTech('golang').id, 'go');
  assert.equal(resolveTech('c++').id, 'cpp');
  assert.equal(resolveTech('K8s').id, 'kubernetes');
});

test('resolveTech returns null for unknown and empty', () => {
  assert.equal(resolveTech('cobolt-9000'), null);
  assert.equal(resolveTech(''), null);
  assert.equal(resolveTech(null), null);
});

test('parseTechStack splits on commas and newlines', () => {
  const r = parseTechStack('React, Node.js\nPostgreSQL');
  assert.equal(r.length, 3);
  assert.deepEqual(r.map((x) => x.id), ['react', 'nodejs', 'postgres']);
});

test('parseTechStack de-duplicates by canonical id', () => {
  const r = parseTechStack('React, react, React.js');
  assert.equal(r.length, 1);
});

test('parseTechStack preserves unknown entries', () => {
  const r = parseTechStack('React, WumboFramework');
  assert.equal(r.length, 2);
  const unknown = r.find((x) => x.id === 'wumboframework');
  assert.ok(unknown);
  assert.equal(unknown.known, false);
  assert.equal(unknown.label, 'WumboFramework');
});

test('parseTechStack ignores blanks', () => {
  assert.deepEqual(parseTechStack('  ,, \n '), []);
  assert.deepEqual(parseTechStack(''), []);
});

test('techBadgeUrl builds a shields.io url with logo for known tech', () => {
  const [entry] = parseTechStack('TypeScript');
  const url = techBadgeUrl(entry);
  assert.match(url, /^https:\/\/img\.shields\.io\/badge\//);
  assert.match(url, /TypeScript-3178C6/);
  assert.match(url, /logo=typescript/);
  assert.match(url, /style=for-the-badge/);
});

test('techBadgeUrl falls back to grey badge for unknown tech', () => {
  const [entry] = parseTechStack('WumboFramework');
  const url = techBadgeUrl(entry);
  assert.match(url, /WumboFramework-lightgrey/);
  assert.doesNotMatch(url, /logo=/);
});

test('techBadgeMarkdown wraps the url in image markdown with alt text', () => {
  const [entry] = parseTechStack('React');
  const md = techBadgeMarkdown(entry);
  assert.match(md, /^!\[React\]\(https:\/\/img\.shields\.io/);
});

test('findLicense returns descriptors and null', () => {
  assert.equal(findLicense('MIT').id, 'MIT');
  assert.equal(findLicense('Apache-2.0').label, 'Apache License 2.0');
  assert.equal(findLicense('nonexistent'), null);
});

test('licenseBadgeMarkdown builds a badge for MIT', () => {
  const md = licenseBadgeMarkdown('MIT', 'https://github.com/a/b');
  assert.match(md, /License-MIT-green/);
  assert.match(md, /a\/b\/blob\/main\/LICENSE/);
});

test('licenseBadgeMarkdown returns empty for the none license', () => {
  assert.equal(licenseBadgeMarkdown('none', 'https://github.com/a/b'), '');
});

test('licenseBadgeMarkdown links to #license when no repo', () => {
  const md = licenseBadgeMarkdown('MIT', '');
  assert.match(md, /\(#license\)/);
});

test('normalizeRepoSlug handles owner/repo', () => {
  assert.equal(normalizeRepoSlug('Dukotah/readmekit'), 'Dukotah/readmekit');
});

test('normalizeRepoSlug strips https, .git and trailing slash', () => {
  assert.equal(normalizeRepoSlug('https://github.com/Dukotah/readmekit.git'), 'Dukotah/readmekit');
  assert.equal(normalizeRepoSlug('github.com/Dukotah/readmekit/'), 'Dukotah/readmekit');
});

test('normalizeRepoSlug handles git@ ssh form', () => {
  assert.equal(normalizeRepoSlug('git@github.com:Dukotah/readmekit.git'), 'Dukotah/readmekit');
});

test('normalizeRepoSlug rejects garbage', () => {
  assert.equal(normalizeRepoSlug('not a repo'), null);
  assert.equal(normalizeRepoSlug('onlyonepart'), null);
  assert.equal(normalizeRepoSlug(''), null);
  assert.equal(normalizeRepoSlug(null), null);
});

test('repoUrlFrom builds a github url', () => {
  assert.equal(repoUrlFrom('a/b'), 'https://github.com/a/b');
  assert.equal(repoUrlFrom('bad'), null);
});

test('repoBadgesMarkdown builds three social/status badges', () => {
  const badges = repoBadgesMarkdown('Dukotah/readmekit');
  assert.equal(badges.length, 3);
  assert.match(badges[0], /github\/stars\/Dukotah\/readmekit/);
  assert.match(badges[1], /github\/issues\/Dukotah\/readmekit/);
  assert.match(badges[2], /issues-pr\/Dukotah\/readmekit/);
});

test('repoBadgesMarkdown returns empty for invalid slug', () => {
  assert.deepEqual(repoBadgesMarkdown('garbage'), []);
});
