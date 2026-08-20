// app.js — thin DOM glue. All logic lives in the pure modules it imports.
// User input is only ever inserted via textContent / value (never innerHTML)
// so there is no XSS surface from typed project details. The generated
// Markdown is shown in a <textarea> and rendered to a preview via a tiny,
// deliberately-limited Markdown renderer that escapes HTML first.

import { generateReadme, normalizeProject, emptyProject } from './generate.js';
import { STEPS, STEP_COUNT, completeness } from './steps.js';
import { defaultInstallSteps } from './install.js';
import { parseTechStack, normalizeRepoSlug, findLicense } from './badges.js';
import { EXAMPLES } from '../data/examples.js';
import { LICENSES } from '../data/licenses.js';
import { renderMarkdown } from './markdown.js';
import { critique } from './critique.js';
import { parseManifest } from './manifest.js';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'readmekit:project:v1';

// ── State ────────────────────────────────────────────────────────────────────
let state = emptyProject();
let stepIndex = 0; // which stepper card is currently visible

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

function bindCheck(id, key) {
  const el = $(id);
  if (!el) return;
  el.checked = state[key] === true || (key === 'includeContributing' || key === 'includeToc' ? state[key] !== false : false);
  el.addEventListener('change', () => {
    state[key] = el.checked;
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

// ── Roadmap list widget ──────────────────────────────────────────────────────
function renderRoadmap() {
  const wrap = $('roadmap-rows');
  if (!wrap) return;
  wrap.textContent = '';
  state.roadmap.forEach((row, i) => {
    const div = document.createElement('div');
    div.className = 'config-row';
    const done = document.createElement('input');
    done.type = 'checkbox';
    done.checked = row.done === true;
    done.setAttribute('aria-label', 'Roadmap item done');
    done.addEventListener('change', () => { state.roadmap[i].done = done.checked; update(); });
    const text = document.createElement('input');
    text.type = 'text';
    text.placeholder = 'Milestone or planned feature';
    text.value = row.text || '';
    text.setAttribute('aria-label', 'Roadmap item');
    text.addEventListener('input', () => { state.roadmap[i].text = text.value; update(); });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'chip-del';
    del.setAttribute('aria-label', 'Remove roadmap item');
    del.textContent = '×';
    del.addEventListener('click', () => { state.roadmap.splice(i, 1); renderRoadmap(); update(); });
    div.append(done, text, del);
    wrap.appendChild(div);
  });
}

// ── Acknowledgments list widget ──────────────────────────────────────────────
function renderAcks() {
  const list = $('ack-list');
  if (!list) return;
  list.textContent = '';
  state.acknowledgments.forEach((a, i) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = a;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'chip-del';
    del.setAttribute('aria-label', `Remove acknowledgment: ${a}`);
    del.textContent = '×';
    del.addEventListener('click', () => { state.acknowledgments.splice(i, 1); renderAcks(); update(); });
    li.append(span, del);
    list.appendChild(li);
  });
}

// ── Manifest auto-fill ───────────────────────────────────────────────────────
function importManifest() {
  const box = $('manifest-input');
  const status = $('manifest-status');
  if (!box) return;
  const patch = parseManifest(box.value);
  if (!patch.detected) {
    if (status) status.textContent = 'Could not detect a manifest. Paste a package.json, requirements.txt, Cargo.toml, go.mod or pyproject.toml.';
    return;
  }
  if (patch.name) state.name = patch.name;
  if (patch.description && !String(state.tagline).trim()) state.tagline = patch.description;
  if (patch.stack) state.stack = patch.stack;
  if (patch.install) state.install = patch.install;
  if (patch.license && findLicense(patch.license)) state.license = patch.license;
  if (patch.name && patch.detected === 'package.json') state.npm = patch.name;
  hydrateInputs();
  update();
  if (status) {
    const filled = ['name', patch.description ? 'tagline' : null, patch.stack ? 'stack' : null, 'install', findLicense(patch.license) ? 'license' : null]
      .filter(Boolean).join(', ');
    status.textContent = `Detected ${patch.detected} — filled ${filled}. Review each step and edit as needed.`;
  }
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
  setVal('screenshot', state.screenshot);
  setVal('screenshot-alt', state.screenshotAlt);
  setVal('demo', state.demo);
  setVal('contact', state.contact);
  setVal('npm', state.npm);
  setChecked('include-contributing', state.includeContributing !== false);
  setChecked('include-toc', state.includeToc !== false);
  setChecked('include-hero', state.includeHero === true);
  setChecked('include-build-badge', state.includeBuildBadge === true);
  setChecked('include-coverage-badge', state.includeCoverageBadge === true);
  setChecked('include-downloads-badge', state.includeDownloadsBadge === true);
  renderFeatures();
  renderConfig();
  renderRoadmap();
  renderAcks();
}

function setVal(id, v) {
  const el = $(id);
  if (el) el.value = v || '';
}
function setChecked(id, on) {
  const el = $(id);
  if (el) el.checked = !!on;
}

// ── Completeness meter + answer-level critique ───────────────────────────────
const STEP_LABELS = {
  name: 'name & tagline',
  problem: 'the problem',
  audience: 'who it is for',
  features: 'features',
  stack: 'tech stack',
  install: 'installation',
  usage: 'usage example',
};

function renderMeter() {
  const comp = completeness(state);
  const bar = $('meter-bar');
  const text = $('meter-text');
  const missing = $('meter-missing');
  if (bar) bar.style.width = `${comp.percent}%`;
  if (bar && bar.parentElement) bar.parentElement.setAttribute('aria-valuenow', String(comp.percent));
  if (text) text.textContent = `${comp.percent}% complete`;
  if (missing) {
    if (comp.missing.length) {
      const names = comp.missing.map((id) => STEP_LABELS[id] || id).join(', ');
      missing.textContent = `Still to add: ${names}`;
    } else {
      missing.textContent = 'All key sections filled — nice work.';
    }
  }
}

function renderCritique() {
  const wrap = $('critique-list');
  if (!wrap) return;
  wrap.textContent = '';
  const tips = critique(state);
  if (!tips.length) {
    const li = document.createElement('li');
    li.className = 'tip tip-none';
    li.textContent = 'No suggestions — this README is in great shape.';
    wrap.appendChild(li);
    return;
  }
  for (const tip of tips) {
    const li = document.createElement('li');
    li.className = `tip tip-${tip.severity}`;
    li.textContent = tip.message;
    wrap.appendChild(li);
  }
}

// ── Stepper ──────────────────────────────────────────────────────────────────
function showStep(idx) {
  const cards = document.querySelectorAll('.form-col .card[data-step]');
  if (!cards.length) return; // stepper markup absent (e.g. under test) → no-op
  stepIndex = Math.max(0, Math.min(idx, cards.length - 1));
  cards.forEach((c, i) => c.classList.toggle('hidden', i !== stepIndex));
  const rail = document.querySelectorAll('.rail-step');
  rail.forEach((r, i) => {
    r.classList.toggle('current', i === stepIndex);
    r.setAttribute('aria-current', i === stepIndex ? 'step' : 'false');
  });
  const back = $('step-back');
  const next = $('step-next');
  if (back) back.disabled = stepIndex === 0;
  if (next) next.textContent = stepIndex === cards.length - 1 ? 'Finish' : 'Next →';
  const pos = $('step-position');
  if (pos) pos.textContent = `Step ${stepIndex + 1} of ${cards.length}`;
}

function buildRail() {
  const rail = $('step-rail');
  if (!rail) return;
  rail.textContent = '';
  const cards = document.querySelectorAll('.form-col .card[data-step]');
  cards.forEach((card, i) => {
    const title = card.getAttribute('data-title') || `Step ${i + 1}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rail-step';
    b.textContent = `${i + 1}. ${title}`;
    b.addEventListener('click', () => showStep(i));
    rail.appendChild(b);
  });
}

// ── Render the output ────────────────────────────────────────────────────────
function update() {
  const { markdown } = generateReadme(state);
  $('output').value = markdown;
  $('preview').innerHTML = renderMarkdown(markdown);
  renderMeter();
  renderCritique();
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
  bindText('screenshot', 'screenshot');
  bindText('screenshot-alt', 'screenshotAlt');
  bindText('demo', 'demo');
  bindText('contact', 'contact');
  bindText('npm', 'npm');

  bindCheck('include-contributing', 'includeContributing');
  bindCheck('include-toc', 'includeToc');
  bindCheck('include-hero', 'includeHero');
  bindCheck('include-build-badge', 'includeBuildBadge');
  bindCheck('include-coverage-badge', 'includeCoverageBadge');
  bindCheck('include-downloads-badge', 'includeDownloadsBadge');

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

  // Roadmap + acknowledgments add controls (optional markup — guard each).
  on('roadmap-add', 'click', () => { state.roadmap.push({ text: '', done: false }); renderRoadmap(); update(); });
  on('ack-add', 'click', addAck);
  const ackInput = $('ack-input');
  if (ackInput) ackInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addAck(); }
  });

  // Manifest auto-fill.
  on('manifest-import', 'click', importManifest);

  // Stepper navigation.
  on('step-next', 'click', () => showStep(stepIndex + 1));
  on('step-back', 'click', () => showStep(stepIndex - 1));

  fillLicenseSelect();
  fillExamples();
  hydrateInputs();
  buildRail();
  showStep(0);
  update();
}

function addAck() {
  const input = $('ack-input');
  if (!input) return;
  const v = input.value.trim();
  if (!v) return;
  state.acknowledgments.push(v);
  input.value = '';
  renderAcks();
  update();
}

function on(id, ev, fn) {
  const el = $(id);
  if (el) el.addEventListener(ev, fn);
}

document.addEventListener('DOMContentLoaded', init);
