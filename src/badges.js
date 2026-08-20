// badges.js — pure shields.io badge URL/markdown builders. No DOM access.
//
// Everything here produces stable, deterministic shields.io URLs so the tests
// can assert exact strings. The badge text is URL-encoded the shields.io way:
// spaces -> underscore, dash -> double-dash, underscore -> double-underscore.

import { TECH_STACKS, TECH_ALIASES } from '../data/techstacks.js';
import { LICENSES } from '../data/licenses.js';

/** Escape a string for use as shields.io badge text (label or message). */
export function shieldEscape(text) {
  return String(text)
    .replace(/_/g, '__')
    .replace(/-/g, '--')
    .replace(/ /g, '_');
}

/** Resolve a user-typed tech string to a known tech object, or null. */
export function resolveTech(raw) {
  if (raw == null) return null;
  const key = String(raw).trim().toLowerCase();
  if (!key) return null;
  const canonical = TECH_ALIASES[key] || key;
  return TECH_STACKS.find((t) => t.id === canonical) || null;
}

/**
 * Parse a free-form tech-stack string ("React, Node.js, PostgreSQL") into an
 * ordered, de-duplicated list of { id, label, known, raw } entries. Unknown
 * entries are preserved (known:false) so the user's typed text is never lost.
 */
export function parseTechStack(input) {
  if (!input) return [];
  const seen = new Set();
  const out = [];
  for (const part of String(input).split(/[,\n]/)) {
    const raw = part.trim();
    if (!raw) continue;
    const tech = resolveTech(raw);
    const id = tech ? tech.id : raw.toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      label: tech ? tech.label : raw,
      known: !!tech,
      raw,
    });
  }
  return out;
}

/** Build the shields.io image URL for one tech entry. */
export function techBadgeUrl(entry) {
  const tech = resolveTech(entry.raw ?? entry.id ?? entry.label);
  if (tech) {
    const parts = [
      'https://img.shields.io/badge/',
      shieldEscape(tech.label),
      '-',
      tech.color,
      '?style=for-the-badge&logo=',
      encodeURIComponent(tech.logo),
      '&logoColor=',
      encodeURIComponent(tech.logoColor || 'white'),
    ];
    return parts.join('');
  }
  // Unknown tech → plain grey badge, no logo.
  const label = entry.label || entry.raw || entry.id || 'tech';
  return `https://img.shields.io/badge/${shieldEscape(label)}-lightgrey?style=for-the-badge`;
}

/** Build a markdown image tag for one tech badge. */
export function techBadgeMarkdown(entry) {
  const label = entry.label || entry.raw || entry.id || 'tech';
  return `![${label}](${techBadgeUrl(entry)})`;
}

/** Look up a license descriptor by id. */
export function findLicense(id) {
  return LICENSES.find((l) => l.id === id) || null;
}

/** Build the license badge markdown, or '' if the license has no badge. */
export function licenseBadgeMarkdown(licenseId, repoUrl) {
  const lic = findLicense(licenseId);
  if (!lic || !lic.shield) return '';
  const url = `https://img.shields.io/badge/License-${lic.shield}-${lic.color}.svg`;
  const link = repoUrl ? `${repoUrl.replace(/\/$/, '')}/blob/main/LICENSE` : '#license';
  return `[![License: ${lic.id}](${url})](${link})`;
}

/**
 * Build the standard repo-status badges (stars, issues, PRs) from a GitHub
 * "owner/repo" slug. Returns [] when no valid slug is given.
 */
export function repoBadgesMarkdown(ownerRepo) {
  const slug = normalizeRepoSlug(ownerRepo);
  if (!slug) return [];
  const enc = slug.split('/').map(encodeURIComponent).join('/');
  const repoUrl = `https://github.com/${slug}`;
  return [
    `[![Stars](https://img.shields.io/github/stars/${enc}?style=social)](${repoUrl}/stargazers)`,
    `[![Issues](https://img.shields.io/github/issues/${enc})](${repoUrl}/issues)`,
    `[![Pull Requests](https://img.shields.io/github/issues-pr/${enc})](${repoUrl}/pulls)`,
  ];
}

/**
 * Optional/opt-in badges developers expect on polished repos: npm version,
 * CI build status, coverage and downloads. Each returns '' when it lacks the
 * data it needs, so callers can spread the result unconditionally.
 * `types` is an object like { npm:'my-pkg', build:true, coverage:true,
 * downloads:true }. `slug` is a normalized owner/repo used for build/downloads.
 */
export function extraBadgesMarkdown(types, slug) {
  const t = types || {};
  const out = [];
  const clean = normalizeRepoSlug(slug);
  const enc = clean ? clean.split('/').map(encodeURIComponent).join('/') : null;
  const repoUrl = clean ? `https://github.com/${clean}` : null;

  if (t.npm) {
    const pkg = String(t.npm).trim();
    if (pkg) {
      const p = encodeURIComponent(pkg);
      out.push(`[![npm version](https://img.shields.io/npm/v/${p}.svg)](https://www.npmjs.com/package/${p})`);
    }
  }
  if (t.build && enc) {
    // GitHub Actions default workflow status badge.
    out.push(`[![Build](https://img.shields.io/github/actions/workflow/status/${enc}/ci.yml?branch=main)](${repoUrl}/actions)`);
  }
  if (t.coverage && enc) {
    out.push(`[![Coverage](https://img.shields.io/codecov/c/github/${enc})](https://codecov.io/gh/${clean})`);
  }
  if (t.downloads) {
    if (t.npm) {
      const p = encodeURIComponent(String(t.npm).trim());
      out.push(`[![Downloads](https://img.shields.io/npm/dm/${p}.svg)](https://www.npmjs.com/package/${p})`);
    } else if (enc) {
      out.push(`[![Downloads](https://img.shields.io/github/downloads/${enc}/total)](${repoUrl}/releases)`);
    }
  }
  return out;
}

/**
 * Accepts "owner/repo", a full "https://github.com/owner/repo(.git)?" URL, or a
 * "github.com/owner/repo" string and returns a clean "owner/repo" slug, or null
 * if it can't be parsed.
 */
export function normalizeRepoSlug(input) {
  if (!input) return null;
  let s = String(input).trim();
  if (!s) return null;
  s = s.replace(/^https?:\/\//i, '').replace(/^git@github\.com:/i, '');
  s = s.replace(/^github\.com\//i, '');
  s = s.replace(/\.git$/i, '').replace(/\/+$/, '');
  const m = s.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!m) return null;
  return `${m[1]}/${m[2]}`;
}

/** Build the canonical https repo URL from any repo input, or null. */
export function repoUrlFrom(input) {
  const slug = normalizeRepoSlug(input);
  return slug ? `https://github.com/${slug}` : null;
}
