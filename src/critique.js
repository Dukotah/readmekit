// critique.js — answer-level coaching. This is ReadmeKit's true differentiator:
// no section-picker (readme.so) or auto-filler (readmecodegen) actually critiques
// what you WROTE. Given a project state object, emit specific, friendly, ordered
// tips about the content itself. Pure function, no DOM, fully unit-testable.
//
// Each tip is { id, field, severity, message } where severity is one of
// 'high' | 'medium' | 'low'. Tips are ordered high→low so the UI can surface the
// most impactful advice first. `field` names the step id the tip belongs to so
// the UI can attach it inline to the relevant step.

import { completeness } from './steps.js';
import { parseTechStack, normalizeRepoSlug } from './badges.js';

const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };

/** Count words in a trimmed string. */
export function wordCount(s) {
  const t = String(s || '').trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

/**
 * Produce an ordered array of critique tips for a project state. The list is
 * deterministic for a given input so it can be asserted in tests.
 */
export function critique(state) {
  const s = state || {};
  const tips = [];
  const add = (id, field, severity, message) => tips.push({ id, field, severity, message });

  const name = String(s.name || '').trim();
  const tagline = String(s.tagline || '').trim();
  const problem = String(s.problem || '').trim();
  const audience = String(s.audience || '').trim();
  const features = Array.isArray(s.features) ? s.features.filter((f) => String(f).trim()) : [];
  const stack = String(s.stack || '').trim();
  const usage = String(s.usage || '').trim();
  const repoSlug = normalizeRepoSlug(s.repo);
  const hasScreenshot = !!(s.screenshot && String(s.screenshot).trim());

  // ── Highest impact: the usage example ──────────────────────────────────────
  if (!usage) {
    add('usage-missing', 'usage', 'high',
      'No usage example yet — a working snippet is the single highest-impact section. Add one.');
  }

  // ── Screenshot (most star-correlated element) ──────────────────────────────
  if (!hasScreenshot) {
    add('screenshot-missing', 'screenshot', 'high',
      'No screenshot or demo — repos with a screenshot get roughly 42% more stars. Add an image URL.');
  }

  // ── Name ───────────────────────────────────────────────────────────────────
  if (!name) {
    add('name-missing', 'name', 'high', 'Add a project name — it becomes the README title.');
  }

  // ── Tagline length ─────────────────────────────────────────────────────────
  const twc = wordCount(tagline);
  if (!tagline) {
    add('tagline-missing', 'name', 'medium',
      'Add a one-line tagline — it is the first thing visitors read.');
  } else if (twc > 15) {
    add('tagline-long', 'name', 'medium',
      `Tagline is ${twc} words — aim for under 15 so it reads as a punchy one-liner.`);
  }

  // ── Repo slug unlocks badges ───────────────────────────────────────────────
  if (!repoSlug) {
    add('repo-missing', 'stack', 'medium',
      'Add a GitHub repo (owner/repo) to unlock stars, issues and build-status badges plus a clone command.');
  }

  // ── Features count ─────────────────────────────────────────────────────────
  if (features.length === 0) {
    add('features-missing', 'features', 'medium',
      'List a few key features — three to six concrete capabilities beat a wall of prose.');
  } else if (features.length < 3) {
    add('features-few', 'features', 'low',
      `You have ${features.length} feature${features.length === 1 ? '' : 's'} — aim for 3 to 6 so the value is obvious.`);
  } else if (features.length > 8) {
    add('features-many', 'features', 'low',
      `You have ${features.length} features — trim to the 6 or so that matter most so the list stays scannable.`);
  }

  // ── Problem statement ──────────────────────────────────────────────────────
  if (!problem) {
    add('problem-missing', 'problem', 'medium',
      'Describe the problem it solves — people adopt tools that fix a pain they recognise.');
  } else if (wordCount(problem) < 8) {
    add('problem-thin', 'problem', 'low',
      'The problem statement is very short — add a sentence on what was painful before this existed.');
  }

  // ── Audience ───────────────────────────────────────────────────────────────
  if (!audience) {
    add('audience-missing', 'audience', 'low',
      'Name who it is for — it makes the README feel written for the reader.');
  }

  // ── Tech stack ─────────────────────────────────────────────────────────────
  if (!stack) {
    add('stack-missing', 'stack', 'low',
      'Add your tech stack — known technologies become coloured badges automatically.');
  } else {
    const parsed = parseTechStack(stack);
    const unknown = parsed.filter((t) => !t.known);
    if (parsed.length && unknown.length === parsed.length) {
      add('stack-unknown', 'stack', 'low',
        'None of your listed technologies matched a known badge — check spelling (e.g. "Node.js", "PostgreSQL") to get coloured logos.');
    }
  }

  tips.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return tips;
}

/**
 * A single headline summary combining completeness + the top tip, for the
 * summary shown before copy/download. Returns { percent, missing, topTip, tips }.
 */
export function critiqueSummary(state) {
  const comp = completeness(state);
  const tips = critique(state);
  return {
    percent: comp.percent,
    missing: comp.missing,
    topTip: tips[0] || null,
    tips,
  };
}
