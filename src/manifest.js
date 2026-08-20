// manifest.js — zero-secret, browser-only auto-fill. Paste a package.json,
// requirements.txt, Cargo.toml, go.mod or pyproject.toml and we extract the
// name, description, license, install command and a tech-stack string. This is
// the shareable "magic auto-fill" that matches readmecodegen's bar WITHOUT any
// API key or network call — it parses text the user pastes, in the browser.
//
// Pure logic, no DOM, no fetch. Returns a partial project patch that the app
// layers over the current state. `detected` names which manifest kind we
// recognised so the UI can show "Detected: package.json".

import { resolveTech } from './badges.js';

/**
 * Map a raw dependency / package name to a known ReadmeKit tech id when it is
 * one we can badge. Returns the tech id or null. We only surface techs that
 * resolve to a real badge so the stack line stays clean and meaningful rather
 * than listing every transitive utility.
 */
const DEP_TO_TECH = {
  // JS/TS ecosystem
  react: 'react', 'react-dom': 'react', vue: 'vue', '@angular/core': 'angular',
  svelte: 'svelte', 'solid-js': 'solid', next: 'nextjs', nuxt: 'nuxt',
  astro: 'astro', 'remix': 'remix', '@remix-run/react': 'remix', vite: 'vite',
  tailwindcss: 'tailwind', redux: 'redux', '@reduxjs/toolkit': 'redux',
  express: 'express', '@nestjs/core': 'nestjs', fastify: 'fastify',
  typescript: 'typescript', graphql: 'graphql', prisma: 'prisma',
  '@prisma/client': 'prisma', jest: 'jest', vitest: 'vitest',
  playwright: 'playwright', '@playwright/test': 'playwright', cypress: 'cypress',
  webpack: 'webpack', pg: 'postgres', mysql: 'mysql', mysql2: 'mysql',
  sqlite3: 'sqlite', 'better-sqlite3': 'sqlite', mongodb: 'mongodb',
  mongoose: 'mongodb', redis: 'redis', ioredis: 'redis',
  '@supabase/supabase-js': 'supabase', 'firebase': 'firebase',
  'firebase-admin': 'firebase',
  // Python
  django: 'django', flask: 'flask', fastapi: 'fastapi', 'redis-py': 'redis',
  psycopg2: 'postgres', 'psycopg2-binary': 'postgres', pymongo: 'mongodb',
  pytest: 'jest', // no pytest badge; skip mapping to a wrong logo -> handled below
  // Rust
  actix: 'rust', tokio: 'rust', serde: 'rust', axum: 'rust',
  // Ruby
  rails: 'rails',
};

// Deps we never want to add noise for.
const IGNORE_TECH = new Set(['pytest']);

/** Detect which manifest kind a pasted blob is. Returns a string id or null. */
export function detectManifestKind(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  if (/^\s*\{[\s\S]*\}\s*$/.test(t)) {
    try {
      const j = JSON.parse(t);
      if (j && typeof j === 'object' && ('dependencies' in j || 'name' in j || 'scripts' in j || 'devDependencies' in j)) {
        return 'package.json';
      }
    } catch { /* not json */ }
  }
  if (/^module\s+\S+/m.test(t) && /^go\s+\d/m.test(t)) return 'go.mod';
  if (/^\[package\]/m.test(t) && /name\s*=/.test(t)) {
    if (/\[tool\.poetry\]|\[project\]/.test(t)) return 'pyproject.toml';
    return 'Cargo.toml';
  }
  if (/\[tool\.poetry\]|^\[project\]/m.test(t)) return 'pyproject.toml';
  // requirements.txt: to avoid matching arbitrary prose, require either a
  // version specifier on some line (foo==1, bar>=2) or several package-like
  // lines with no spaces (a real requirements file, not a sentence).
  if (!t.includes('{') && !/\s\s/.test(t)) {
    const lines = t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const hasSpecifier = lines.some((l) => /^[A-Za-z0-9_.\-]+\s*[=<>!~]=/.test(l));
    const allPkgLike = lines.length >= 2 &&
      lines.every((l) => /^-?[A-Za-z0-9_.\-]+(\s*[=<>!~]=.*)?$/.test(l) && !/\s/.test(l.replace(/\s*[=<>!~]=.*/, '')));
    if (hasSpecifier || allPkgLike) return 'requirements.txt';
  }
  return null;
}

/**
 * Parse any supported manifest text into a project patch:
 * { detected, name?, description?, license?, stack?, install?, tech:[] }.
 * Never throws — malformed input yields { detected:null, tech:[] }.
 */
export function parseManifest(text) {
  const kind = detectManifestKind(text);
  switch (kind) {
    case 'package.json': return parsePackageJson(text);
    case 'requirements.txt': return parseRequirements(text);
    case 'Cargo.toml': return parseCargo(text);
    case 'go.mod': return parseGoMod(text);
    case 'pyproject.toml': return parsePyproject(text);
    default: return { detected: null, tech: [] };
  }
}

function techListToStack(ids, extra = []) {
  const labels = [];
  const seen = new Set();
  for (const id of [...extra, ...ids]) {
    if (!id || seen.has(id) || IGNORE_TECH.has(id)) continue;
    seen.add(id);
    const tech = resolveTech(id);
    labels.push(tech ? tech.label : id);
  }
  return labels;
}

function depsToTech(names) {
  const ids = [];
  for (const raw of names) {
    const name = String(raw).toLowerCase().trim();
    const id = DEP_TO_TECH[name];
    if (id && !IGNORE_TECH.has(id)) ids.push(id);
  }
  return ids;
}

// ── package.json ─────────────────────────────────────────────────────────────
export function parsePackageJson(text) {
  let j;
  try { j = JSON.parse(text); } catch { return { detected: null, tech: [] }; }
  if (!j || typeof j !== 'object') return { detected: null, tech: [] };

  const patch = { detected: 'package.json', tech: [] };
  if (j.name) patch.name = String(j.name).replace(/^@[^/]+\//, '');
  if (j.description) patch.description = String(j.description);
  if (j.license && typeof j.license === 'string') patch.license = normalizeLicense(j.license);
  else if (j.license && j.license.type) patch.license = normalizeLicense(String(j.license.type));

  const deps = Object.keys(j.dependencies || {}).concat(Object.keys(j.devDependencies || {}));
  const techIds = depsToTech(deps);
  // Base language: TS if typescript present, else Node.js.
  const base = deps.some((d) => d.toLowerCase() === 'typescript') ? ['typescript'] : ['nodejs'];
  patch.tech = dedupe([...base, ...techIds]);
  patch.stack = techListToStack(patch.tech).join(', ');

  // Install command from scripts.
  const scripts = j.scripts || {};
  const runScript = scripts.dev ? 'npm run dev' : scripts.start ? 'npm start' : null;
  const lines = ['npm install'];
  if (runScript) lines.push(runScript);
  patch.install = lines.join('\n');
  return patch;
}

// ── requirements.txt ─────────────────────────────────────────────────────────
export function parseRequirements(text) {
  const names = [];
  for (const line of String(text).split(/\r?\n/)) {
    const l = line.trim();
    if (!l || l.startsWith('#') || l.startsWith('-')) continue;
    const m = l.match(/^([A-Za-z0-9_.\-]+)/);
    if (m) names.push(m[1]);
  }
  const techIds = depsToTech(names);
  const tech = dedupe(['python', ...techIds]);
  return {
    detected: 'requirements.txt',
    tech,
    stack: techListToStack(tech).join(', '),
    install: 'pip install -r requirements.txt',
  };
}

// ── Cargo.toml ───────────────────────────────────────────────────────────────
export function parseCargo(text) {
  const patch = { detected: 'Cargo.toml', tech: [] };
  const name = matchToml(text, 'name');
  if (name) patch.name = name;
  const desc = matchToml(text, 'description');
  if (desc) patch.description = desc;
  const license = matchToml(text, 'license');
  if (license) patch.license = normalizeLicense(license);
  const deps = tomlSectionKeys(text, 'dependencies');
  const techIds = depsToTech(deps);
  patch.tech = dedupe(['rust', ...techIds]);
  patch.stack = techListToStack(patch.tech).join(', ');
  patch.install = 'cargo build\ncargo run';
  return patch;
}

// ── go.mod ───────────────────────────────────────────────────────────────────
export function parseGoMod(text) {
  const patch = { detected: 'go.mod', tech: ['go'] };
  const m = String(text).match(/^module\s+(\S+)/m);
  if (m) {
    const parts = m[1].split('/');
    patch.name = parts[parts.length - 1];
  }
  patch.stack = techListToStack(patch.tech).join(', ');
  patch.install = 'go mod download\ngo run .';
  return patch;
}

// ── pyproject.toml ───────────────────────────────────────────────────────────
export function parsePyproject(text) {
  const patch = { detected: 'pyproject.toml', tech: [] };
  const name = matchToml(text, 'name');
  if (name) patch.name = name;
  const desc = matchToml(text, 'description');
  if (desc) patch.description = desc;
  const license = matchToml(text, 'license');
  if (license) patch.license = normalizeLicense(license);
  // [tool.poetry.dependencies] or [project] dependencies list
  const deps = tomlSectionKeys(text, 'tool.poetry.dependencies')
    .concat(tomlSectionKeys(text, 'dependencies'));
  const techIds = depsToTech(deps);
  patch.tech = dedupe(['python', ...techIds]);
  patch.stack = techListToStack(patch.tech).join(', ');
  const poetry = /\[tool\.poetry\]/.test(text);
  patch.install = poetry ? 'poetry install\npoetry run start' : 'pip install .';
  return patch;
}

// ── TOML helpers (tiny, only what we need) ───────────────────────────────────
function matchToml(text, key) {
  // key = "value"  (first occurrence, top-level-ish)
  const re = new RegExp(`^\\s*${key}\\s*=\\s*"([^"]*)"`, 'm');
  const m = String(text).match(re);
  return m ? m[1].trim() : null;
}

function tomlSectionKeys(text, section) {
  const lines = String(text).split(/\r?\n/);
  const header = `[${section}]`;
  const keys = [];
  let inSection = false;
  for (const line of lines) {
    const l = line.trim();
    if (/^\[/.test(l)) {
      inSection = l === header;
      continue;
    }
    if (inSection) {
      const m = l.match(/^([A-Za-z0-9_.\-]+)\s*=/);
      if (m && m[1].toLowerCase() !== 'python') keys.push(m[1]);
    }
  }
  return keys;
}

function normalizeLicense(raw) {
  const s = String(raw).trim();
  const up = s.toUpperCase();
  if (up === 'MIT') return 'MIT';
  if (/APACHE.*2/.test(up)) return 'Apache-2.0';
  if (/AGPL/.test(up)) return 'AGPL-3.0';
  if (/GPL.*3/.test(up)) return 'GPL-3.0';
  if (/BSD.*3/.test(up)) return 'BSD-3-Clause';
  if (/BSD.*2/.test(up)) return 'BSD-2-Clause';
  if (/MPL/.test(up)) return 'MPL-2.0';
  if (/UNLICENSE/.test(up)) return 'Unlicense';
  if (up === 'ISC') return 'ISC';
  return s; // fall back to whatever they wrote; picker keeps default otherwise
}

function dedupe(arr) {
  const seen = new Set();
  const out = [];
  for (const x of arr) {
    if (x && !seen.has(x)) { seen.add(x); out.push(x); }
  }
  return out;
}
