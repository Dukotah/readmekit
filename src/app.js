// app.js — thin DOM glue. All logic lives in the pure modules it imports.
// User input is only ever inserted via textContent / value (never innerHTML)
// so there is no XSS surface from typed project details. The generated
// Markdown is shown in a <textarea> and rendered to a preview via a tiny,
// deliberately-limited Markdown renderer that escapes HTML first.

import { generateReadme, normalizeProject, emptyProject } from './generate.js';
import { STEPS } from './steps.js';
import { defaultInstallSteps } from './install.js';
import { parseTechStack, normalizeRepoSlug } from './badges.js';
import { EXAMPLES } from '../data/examples.js';
import { LICENSES } from '../data/licenses.js';
import { renderMarkdown } from './markdown.js';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'readmekit:project:v1';

// ── State ────────────────────────────────────────────────────────────────────
let state = emptyProject();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...emptyProject(), ...normalizeProject(JSON.parse(raw)) };
  } catch {
    /* ignore corrupt storage */
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage may be unavailable; non-fatal */
  }
}

// ── Field wiring helpers ─────────────────────────────────────────────────────
function bindText(id, key) {
  const el = $(id);
  if (!el) return;
  el.value = state[key] ?? '';
  el.addEventListener('input', () => {
    state[key] = el.value;
    update();
  });
}

// ── Feature list widget ──────────────────────────────────────────────────────
function renderFeatures() {
  const list = $('feature-list');
  list.textContent = '';
  state.features.forEach((feat, i) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = feat;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'chip-del';
    del.setAttribute('aria-label', `Remove feature: ${feat}`);
    del.textContent = '×';
    del.addEventListener('click', () => {
      state.features.splice(i, 1);
      renderFeatures();
      update();
    });
    li.append(span, del);
    list.appendChild(li);
  });
}

function addFeature() {
  const input = $('feature-input');
  const v = input.value.trim();
  if (!v) return;
  state.features.push(v);
  input.value = '';
  renderFeatures();
  update();
}

// ── Config rows widget ───────────────────────────────────────────────────────
function renderConfig() {
  const wrap = $('config-rows');
  wrap.textContent = '';
  state.config.forEach((row, i) => {
    const div = document.createElement('div');
    div.className = 'config-row';

    const key = document.createElement('input');
    key.type = 'text';
    key.placeholder = 'OPTION_NAME';
    key.value = row.key || '';
    key.setAttribute('aria-label', 'Configuration option name');
    key.addEventListener('input', () => {
      state.config[i].key = key.value;
      update();
    });

    const desc = document.createElement('input');
    desc.type = 'text';
    desc.placeholder = 'What it does';
    desc.value = row.desc || '';
    desc.setAttribute('aria-label', 'Configuration option description');
    desc.addEventListener('input', () => {
      state.config[i].desc = desc.value;
      update();
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'chip-del';
    del.setAttribute('aria-label', 'Remove configuration option');
    del.textContent = '×';
    del.addEventListener('click', () => {
      state.config.splice(i, 1);
      renderConfig();
      update();
    });

    div.append(key, desc, del);
    wrap.appendChild(div);
  });
}

function addConfigRow() {
  state.config.push({ key: '', desc: '' });
  renderConfig();
}

// ── License select ───────────────────────────────────────────────────────────
function fillLicenseSelect() {
  const sel = $('license');
  sel.textContent = '';
  for (const lic of LICENSES) {
    const opt = document.createElement('option');
    opt.value = lic.id;
    opt.textContent = lic.label;
    if (lic.id === state.license) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.addEventListener('change', () => {
    state.license = sel.value;
    update();
  });
}

// ── Examples ─────────────────────────────────────────────────────────────────
function fillExamples() {
  const wrap = $('examples');
  wrap.textContent = '';
  for (const ex of EXAMPLES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'example-btn';
    btn.textContent = `Load example: ${ex.label}`;
    btn.addEventListener('click', () => {
      state = { ...emptyProject(), ...normalizeProject(ex.project) };
      hydrateInputs();
      update();
      $('output').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    wrap.appendChild(btn);
  }
}

// ── Prefill install button ───────────────────────────────────────────────────
function prefillInstall() {
  const slug = normalizeRepoSlug(state.repo);
  state.install = defaultInstallSteps({
    repoSlug: slug,
    projectName: state.name,
    techEntries: parseTechStack(state.stack),
  });
  $('install').value = state.install;
  update();
}

// ── Push state back into every input (after load / example) ──────────────────
function hydrateInputs() {
  $('name').value = state.name || '';
  $('tagline').value = state.tagline || '';
  $('problem').value = state.problem || '';
  $('audience').value = state.audience || '';
  $('stack').value = state.stack || '';
  $('repo').value = state.repo || '';
  $('install').value = state.install || '';
  $('usage').value = state.usage || '';
  $('usage-lang').value = state.usageLang || '';
  $('author').value = state.author || '';
  $('license').value = state.license || 'MIT';
  $('include-contributing').checked = state.includeContributing !== false;
  $('include-toc').checked = state.includeToc !== false;
  renderFeatures();
  renderConfig();
}

// ── Render the output ────────────────────────────────────────────────────────
function update() {
  const { markdown } = generateReadme(state);
  $('output').value = markdown;
  $('preview').innerHTML = renderMarkdown(markdown);
  save();
}

// ── Copy / download ──────────────────────────────────────────────────────────
async function copyOutput() {
  const text = $('output').value;
  try {
    await navigator.clipboard.writeText(text);
    flash($('copy-btn'), 'Copied!');
  } catch {
    $('output').select();
    document.execCommand && document.execCommand('copy');
    flash($('copy-btn'), 'Copied!');
  }
}

function downloadOutput() {
  const blob = new Blob([$('output').value], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'README.md';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function flash(btn, msg) {
  const original = btn.dataset.label || btn.textContent;
  btn.dataset.label = original;
  btn.textContent = msg;
  btn.classList.add('flash');
  setTimeout(() => {
    btn.textContent = original;
    btn.classList.remove('flash');
  }, 1400);
}

function resetAll() {
  if (!confirm('Clear all fields and start a fresh README?')) return;
  state = emptyProject();
  hydrateInputs();
  update();
}

// ── Boot ─────────────────────────────────────────────────────────────────────
function init() {
  load();

  bindText('name', 'name');
  bindText('tagline', 'tagline');
  bindText('problem', 'problem');
  bindText('audience', 'audience');
  bindText('stack', 'stack');
  bindText('repo', 'repo');
  bindText('install', 'install');
  bindText('usage', 'usage');
  bindText('usage-lang', 'usageLang');
  bindText('author', 'author');

  $('include-contributing').addEventListener('change', (e) => {
    state.includeContributing = e.target.checked;
    update();
  });
  $('include-toc').addEventListener('change', (e) => {
    state.includeToc = e.target.checked;
    update();
  });

  $('feature-add').addEventListener('click', addFeature);
  $('feature-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addFeature();
    }
  });
  $('config-add').addEventListener('click', addConfigRow);
  $('install-prefill').addEventListener('click', prefillInstall);
  $('copy-btn').addEventListener('click', copyOutput);
  $('download-btn').addEventListener('click', downloadOutput);
  $('reset-btn').addEventListener('click', resetAll);

  fillLicenseSelect();
  fillExamples();
  hydrateInputs();
  update();
}

document.addEventListener('DOMContentLoaded', init);
