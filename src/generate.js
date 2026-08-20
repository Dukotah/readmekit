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
  extraBadgesMarkdown,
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
    // Optional high-value sections (v1.1).
    screenshot: '',      // image URL for the Screenshots/Demo section
    screenshotAlt: '',   // alt text for the screenshot
    demo: '',            // live demo / GIF link
    roadmap: [],         // array of { text, done }
    acknowledgments: [], // array of strings
    contact: '',         // contact line (handle, email, url)
    npm: '',             // npm package name for version/downloads badges
    includeContributing: true,
    includeToc: true,
    includeHero: false,      // opt-in centered HTML hero block
    includeBuildBadge: false,
    includeCoverageBadge: false,
    includeDownloadsBadge: false,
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
  for (const key of ['name', 'tagline', 'problem', 'audience', 'stack', 'repo', 'install', 'usage', 'usageLang', 'license', 'author', 'screenshot', 'screenshotAlt', 'demo', 'contact', 'npm']) {
    p[key] = str(src[key] != null ? src[key] : base[key]);
  }
  // Booleans keep their meaning; default true when absent.
  p.includeContributing = src.includeContributing !== false;
  p.includeToc = src.includeToc !== false;
  // Opt-in booleans default false when absent.
  p.includeHero = src.includeHero === true;
  p.includeBuildBadge = src.includeBuildBadge === true;
  p.includeCoverageBadge = src.includeCoverageBadge === true;
  p.includeDownloadsBadge = src.includeDownloadsBadge === true;

  p.features = Array.isArray(src.features)
    ? src.features.map(str).filter((f) => f.trim())
    : [];
  p.config = Array.isArray(src.config)
    ? src.config
        .filter((c) => c && typeof c === 'object' && (c.key || c.name))
        .map((c) => ({ key: str(c.key || c.name).trim(), desc: str(c.desc || c.description).trim() }))
    : [];
  p.roadmap = Array.isArray(src.roadmap)
    ? src.roadmap
        .map((r) => {
          if (r && typeof r === 'object') return { text: str(r.text).trim(), done: r.done === true };
          const text = str(r).trim();
          return text ? { text, done: false } : null;
        })
        .filter((r) => r && r.text)
    : [];
  p.acknowledgments = Array.isArray(src.acknowledgments)
    ? src.acknowledgments.map(str).filter((a) => a.trim())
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

  const title = p.name.trim() || 'Project Name';
  const badges = buildBadgeRow(techEntries, p.license, slug, repoUrl, p);

  // ── Hero (opt-in, centered HTML) or plain title + tagline ──────────────────
  if (p.includeHero) {
    out.push(buildHero(title, p.tagline, badges, repoUrl, p.demo));
  } else {
    out.push(`# ${title}`);
    if (p.tagline && p.tagline.trim()) {
      out.push('');
      out.push(`> ${p.tagline.trim()}`);
    }
    if (badges.length) {
      out.push('');
      out.push(badges.join(' '));
    }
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

  // ── Screenshots / Demo ─────────────────────────────────────────────────────
  const shotUrl = safeUrl(p.screenshot);
  const demoUrlSafe = safeUrl(p.demo);
  if (shotUrl || demoUrlSafe) {
    sections.push('Screenshots');
    out.push('', '## Screenshots', '');
    if (shotUrl) {
      const alt = (p.screenshotAlt && p.screenshotAlt.trim()) || `${title} screenshot`;
      out.push(`![${alt}](${shotUrl})`);
    }
    if (demoUrlSafe) {
      if (shotUrl) out.push('');
      out.push(`▶️ [Live demo](${demoUrlSafe})`);
    }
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

  // ── Roadmap ────────────────────────────────────────────────────────────────
  if (p.roadmap.length) {
    sections.push('Roadmap');
    out.push('', '## Roadmap', '');
    for (const item of p.roadmap) {
      out.push(`- [${item.done ? 'x' : ' '}] ${item.text}`);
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

  // ── Contact ────────────────────────────────────────────────────────────────
  if (p.contact && p.contact.trim()) {
    sections.push('Contact');
    out.push('', '## Contact', '', p.contact.trim());
  }

  // ── Acknowledgments ────────────────────────────────────────────────────────
  if (p.acknowledgments.length) {
    sections.push('Acknowledgments');
    out.push('', '## Acknowledgments', '');
    for (const a of p.acknowledgments) out.push(`- ${a.trim()}`);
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

/** Build the top badge row: repo status, opt-in extras, then license badge. */
function buildBadgeRow(techEntries, license, slug, repoUrl, p) {
  const badges = [];
  if (slug) badges.push(...repoBadgesMarkdown(slug));
  const extras = extraBadgesMarkdown(
    {
      npm: p && p.npm ? p.npm.trim() : '',
      build: !!(p && p.includeBuildBadge),
      coverage: !!(p && p.includeCoverageBadge),
      downloads: !!(p && p.includeDownloadsBadge),
    },
    slug
  );
  badges.push(...extras);
  const lb = licenseBadgeMarkdown(license, repoUrl);
  if (lb) badges.push(lb);
  return badges;
}

/**
 * Sanitize a user-supplied URL destined for the generated README. Only http(s),
 * protocol-relative, root-relative and mailto URLs pass; anything else (notably
 * javascript:, data:, vbscript:) is dropped to '' so the tool never writes a
 * dangerous scheme into someone's README. GitHub sanitizes these too, but we
 * refuse to emit them in the first place.
 */
export function safeUrl(url) {
  const u = String(url == null ? '' : url).trim();
  if (!u) return '';
  if (/^(https?:)?\/\//i.test(u)) return u;
  if (/^(mailto:|\/)/i.test(u)) return u;
  return '';
}

/** HTML-escape a value destined for the fixed hero template (never user HTML). */
export function htmlEscape(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Build a centered HTML hero block from a FIXED template. Every user value is
 * HTML-escaped; no user-typed HTML is ever interpolated raw, so the hero cannot
 * introduce markup the user did not intend. Badges are already-built markdown
 * image tags produced by this module (not user HTML), rendered as-is.
 */
export function buildHero(title, tagline, badges, repoUrl, demo) {
  const lines = ['<div align="center">', '', `<h1>${htmlEscape(title)}</h1>`];
  const tag = String(tagline || '').trim();
  if (tag) lines.push('', `<p><em>${htmlEscape(tag)}</em></p>`);
  if (badges && badges.length) lines.push('', `<p>${badges.join(' ')}</p>`);
  const links = [];
  if (repoUrl) {
    links.push(`<a href="${htmlEscape(repoUrl)}">Repository</a>`);
    links.push(`<a href="${htmlEscape(repoUrl)}/issues">Report Bug</a>`);
    links.push(`<a href="${htmlEscape(repoUrl)}/issues">Request Feature</a>`);
  }
  const demoUrl = safeUrl(demo);
  if (demoUrl) links.unshift(`<a href="${htmlEscape(demoUrl)}">Live Demo</a>`);
  if (links.length) lines.push('', `<p>${links.join(' · ')}</p>`);
  lines.push('', '</div>');
  return lines.join('\n');
}

function escapeCell(text) {
  return String(text || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function currentYear() {
  return new Date().getFullYear();
}
