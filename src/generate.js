// generate.js — the heart of ReadmeKit. Pure function: takes a project state
// object, returns a complete, well-structured README.md as a Markdown string.
// No DOM access, no browser globals — importable and testable under node.
//
// Design goals:
//  - Deterministic output (same input → byte-identical output) so tests can
//    assert exact fragments.
//  - Sections that have no content are omitted entirely (no empty headings).
//  - Every user string is passed through untouched into Markdown; we do NOT
//    HTML-escape because README.md is Markdown, but we DO guard the fenced code
//    blocks against ``` fences inside user code (see fenceFor).
//  - A table of contents is generated from the sections that actually render.

import {
  parseTechStack,
  techBadgeMarkdown,
  licenseBadgeMarkdown,
  repoBadgesMarkdown,
  normalizeRepoSlug,
  repoUrlFrom,
  findLicense,
} from './badges.js';
import { defaultInstallSteps, usageLangHint } from './install.js';

/** Default empty project state. Any generate() input is merged over this. */
export function emptyProject() {
  return {
    name: '',
    tagline: '',
    problem: '',
    audience: '',
    features: [],
    stack: '',
    repo: '',
    install: '',
    usage: '',
    usageLang: '',
    config: [],
    license: 'MIT',
    author: '',
    includeContributing: true,
    includeToc: true,
  };
}

/** Coerce any value to a trimmed string (null/undefined/objects → ''). */
function str(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return String(v);
  // objects/arrays/functions are not sensible text — drop them rather than
  // emitting "[object Object]" into the README.
  return '';
}

/**
 * Normalize any partial project object into a full, sane state. Every string
 * field is coerced to a real string so a non-string value (e.g. a number, or
 * corrupt/tampered localStorage JSON like {"name": 123}) can never crash the
 * generator downstream.
 */
export function normalizeProject(input) {
  const src = input && typeof input === 'object' ? input : {};
  const base = emptyProject();
  const p = { ...base };
  // Copy string-typed fields with coercion.
  for (const key of ['name', 'tagline', 'problem', 'audience', 'stack', 'repo', 'install', 'usage', 'usageLang', 'license', 'author']) {
    p[key] = str(src[key] != null ? src[key] : base[key]);
  }
  // Booleans keep their meaning; default true when absent.
  p.includeContributing = src.includeContributing !== false;
  p.includeToc = src.includeToc !== false;

  p.features = Array.isArray(src.features)
    ? src.features.map(str).filter((f) => f.trim())
    : [];
  p.config = Array.isArray(src.config)
    ? src.config
        .filter((c) => c && typeof c === 'object' && (c.key || c.name))
        .map((c) => ({ key: str(c.key || c.name).trim(), desc: str(c.desc || c.description).trim() }))
    : [];
  return p;
}

/**
 * Choose a safe fence for a code block: if the body contains a run of
 * backticks, use one more backtick than the longest run (min 3).
 */
export function fenceFor(body) {
  const runs = String(body || '').match(/`+/g) || [];
  let longest = 0;
  for (const r of runs) longest = Math.max(longest, r.length);
  return '`'.repeat(Math.max(3, longest + 1));
}

/** Build a fenced code block with a language hint. */
export function codeBlock(body, lang = '') {
  const fence = fenceFor(body);
  const trimmed = String(body ?? '').replace(/\s+$/, '');
  return `${fence}${lang}\n${trimmed}\n${fence}`;
}

/** GitHub-style anchor slug for a heading (for the table of contents). */
export function anchorSlug(heading) {
  return String(heading)
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

/**
 * Main generator. Returns { markdown, sections, badges } where `sections` is
 * the ordered list of section titles that were rendered.
 */
export function generateReadme(input) {
  const p = normalizeProject(input);
  const slug = normalizeRepoSlug(p.repo);
  const repoUrl = repoUrlFrom(p.repo);
  const techEntries = parseTechStack(p.stack);
  const sections = [];
  const out = [];

  // ── Title + tagline ────────────────────────────────────────────────────────
  const title = p.name.trim() || 'Project Name';
  out.push(`# ${title}`);
  if (p.tagline && p.tagline.trim()) {
    out.push('');
    out.push(`> ${p.tagline.trim()}`);
  }

  // ── Badge row ──────────────────────────────────────────────────────────────
  const badges = buildBadgeRow(techEntries, p.license, slug, repoUrl);
  if (badges.length) {
    out.push('');
    out.push(badges.join(' '));
  }

  // ── Table of contents (built after we know which sections render) ──────────
  // We render a placeholder now and splice the real TOC in at the end.
  const tocIndex = out.length;

  // ── Problem / About ────────────────────────────────────────────────────────
  if (p.problem && p.problem.trim()) {
    sections.push('About');
    out.push('', '## About', '', p.problem.trim());
    if (p.audience && p.audience.trim()) {
      out.push('', `**Who it's for:** ${p.audience.trim()}`);
    }
  } else if (p.audience && p.audience.trim()) {
    sections.push('About');
    out.push('', '## About', '', `**Who it's for:** ${p.audience.trim()}`);
  }

  // ── Features ───────────────────────────────────────────────────────────────
  if (p.features.length) {
    sections.push('Features');
    out.push('', '## Features', '');
    for (const f of p.features) out.push(`- ${f.trim()}`);
  }

  // ── Tech stack ─────────────────────────────────────────────────────────────
  if (techEntries.length) {
    sections.push('Tech Stack');
    out.push('', '## Tech Stack', '');
    out.push(techEntries.map((t) => techBadgeMarkdown(t)).join(' '));
  }

  // ── Installation ───────────────────────────────────────────────────────────
  {
    sections.push('Installation');
    out.push('', '## Installation', '');
    const body =
      p.install && p.install.trim()
        ? p.install.trim()
        : defaultInstallSteps({ repoSlug: slug, projectName: p.name, techEntries });
    out.push(codeBlock(body, 'bash'));
  }

  // ── Usage ──────────────────────────────────────────────────────────────────
  if (p.usage && p.usage.trim()) {
    sections.push('Usage');
    out.push('', '## Usage', '');
    const lang = p.usageLang || usageLangHint(techEntries);
    out.push(codeBlock(p.usage, lang));
  }

  // ── Configuration ──────────────────────────────────────────────────────────
  if (p.config.length) {
    sections.push('Configuration');
    out.push('', '## Configuration', '');
    out.push('| Option | Description |', '| --- | --- |');
    for (const c of p.config) {
      out.push(`| \`${escapeCell(c.key)}\` | ${escapeCell(c.desc) || '—'} |`);
    }
  }

  // ── Contributing ───────────────────────────────────────────────────────────
  if (p.includeContributing) {
    sections.push('Contributing');
    out.push('', '## Contributing', '');
    out.push(
      'Contributions are welcome! Please open an issue to discuss a change, then submit a pull request.'
    );
    if (repoUrl) {
      out.push('', `1. Fork the repository`, `2. Create your feature branch (\`git checkout -b feature/amazing\`)`, `3. Commit your changes (\`git commit -m 'Add amazing feature'\`)`, `4. Push to the branch (\`git push origin feature/amazing\`)`, `5. Open a Pull Request`);
    }
  }

  // ── License ────────────────────────────────────────────────────────────────
  const lic = findLicense(p.license);
  if (lic) {
    sections.push('License');
    out.push('', '## License', '', lic.blurb);
    if (lic.id !== 'none' && p.author && p.author.trim()) {
      out.push('', `Copyright © ${currentYear()} ${p.author.trim()}`);
    }
  }

  // ── Splice the table of contents in ────────────────────────────────────────
  if (p.includeToc && sections.length >= 3) {
    const toc = ['', '## Table of Contents', ''];
    for (const s of sections) toc.push(`- [${s}](#${anchorSlug(s)})`);
    out.splice(tocIndex, 0, ...toc);
  }

  const markdown = out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  return { markdown, sections, badges };
}

/** Build the top badge row: repo status badges then license badge. */
function buildBadgeRow(techEntries, license, slug, repoUrl) {
  const badges = [];
  if (slug) badges.push(...repoBadgesMarkdown(slug));
  const lb = licenseBadgeMarkdown(license, repoUrl);
  if (lb) badges.push(lb);
  return badges;
}

function escapeCell(text) {
  return String(text || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function currentYear() {
  return new Date().getFullYear();
}
