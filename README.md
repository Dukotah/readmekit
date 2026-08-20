# ReadmeKit

> Answer guided questions about your project — what it does, who it's for, how to install it — and get a complete, structured `README.md` with badges, install steps and usage examples in one click.

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/Dukotah/readmekit/blob/main/LICENSE)
[![CI](https://github.com/Dukotah/readmekit/actions/workflows/ci.yml/badge.svg)](https://github.com/Dukotah/readmekit/actions/workflows/ci.yml)

**Live demo → https://dukotah.github.io/readmekit/**

Every developer knows they need a good README, but few enjoy writing one — so most
projects ship with minimal or missing documentation. Section-picker tools give you
empty headings and leave you staring at a blank page. ReadmeKit is different: it
**coaches you with the right questions** ("What problem does this solve?", "Who is
this for?", "Show it in action") and assembles a complete, professional README from
your answers.

Everything runs in your browser. Nothing is uploaded, there is no build step, and
your last project is saved to `localStorage` so you can come back and finish it.

## Features

- **Guided stepper, not a wall of forms** — work one focused step at a time with Next/Back and a clickable step rail, so you always know what to answer next.
- **Live completeness meter + answer-level coaching** — a percent-done bar plus a "Coach's notes" panel that critiques *what you wrote*, not just which sections exist ("No usage example yet — the highest-impact section", "Tagline is 22 words, aim for under 15", "You have 1 feature, aim for 3-6", "No screenshot — repos with one get ~42% more stars"). No section-picker or auto-filler does this.
- **Paste-a-manifest auto-fill** — drop in a `package.json`, `requirements.txt`, `Cargo.toml`, `go.mod` or `pyproject.toml` and ReadmeKit fills the name, description, tech stack, install command and license. Parsed entirely in your browser — no API key, no upload, no network call.
- **Automatic shields.io badges** — type your tech stack ("React, Node.js, Postgres") and get coloured language/framework badges, plus GitHub star/issue/PR badges from your repo slug, and opt-in npm version, build-status, coverage and downloads badges.
- **Impressive-README sections** — an optional centered HTML hero, a Screenshots/Demo section, a checkbox Roadmap, Acknowledgments and Contact — the elements the star-worthy README templates treat as table stakes.
- **Smart installation steps** — infers the right package manager (npm, pip, cargo, go, maven, bundler, composer…) and pre-fills a `git clone` + install + run block.
- **Live GitHub-style preview** — see the rendered README update as you type (task-list checkboxes and all), or flip to the raw Markdown tab.
- **Copy or download** — one-click copy to clipboard or download as `README.md`.
- **Six worked presets** — CLI, web app, library/package, GitHub Action, REST API/SDK and data/ML, each pre-seeded with sensible sections and badges.
- **Zero dependencies, zero secrets, fully offline** — a single static page.

## How it works

1. Work through the guided steps one at a time — name & tagline, the problem, the audience, key features, tech stack, installation, a usage example, screenshots & demo, configuration, roadmap, and license & extras — or paste a manifest to auto-fill the basics first. A live completeness meter and coaching panel keep you moving.
2. As you answer, `src/generate.js` — a pure function — assembles a deterministic, well-formed Markdown document. Sections you leave blank are omitted entirely (no empty headings).
3. Your tech stack is parsed and each known technology becomes a shields.io badge; unknown entries fall back to a neutral grey badge so nothing you type is lost.
4. The preview pane renders the Markdown through a small, HTML-escaping renderer (`src/markdown.js`) — safe against injection from anything you paste.
5. Copy or download the result and drop it into your repo.

All the logic lives in pure ES modules under `src/` with **no browser globals**, which
is why the whole engine is unit-testable under Node.

### Project layout

```
index.html          complete tool UI (the only file that touches the DOM)
src/generate.js     assembles the README markdown (pure)
src/badges.js       shields.io badge + repo-slug logic (pure)
src/install.js      package-manager / install-command inference (pure)
src/markdown.js     safe markdown-to-HTML preview renderer (pure)
src/steps.js        the guided-form definition + completeness check (pure)
src/critique.js     answer-level coaching / critique engine (pure)
src/manifest.js     package.json / requirements / Cargo / go.mod parser (pure)
src/app.js          thin DOM glue that wires the UI to the pure modules
data/techstacks.js  known technologies + aliases
data/licenses.js    license descriptors
data/examples.js    worked example projects + project-type presets
```

## Run tests locally

```bash
node --test
```

The suite covers badge/URL generation, repo-slug normalization, package-manager
inference, README assembly (section inclusion/omission, tables, TOC, code fences,
determinism) and the safe Markdown renderer.

## Changelog

### v1.1.0 — the coaching upgrade

ReadmeKit's differentiator was always meant to be *coaching*, not just section
assembly. v1.1 makes that real and adds the elements that make a README look
star-worthy:

- **Guided stepper** — the flat single page is now a focused one-step-at-a-time flow with Next/Back and a clickable step rail (activates the previously-unused `STEPS`/`completeness()` code).
- **Live completeness meter** — a percent-done bar and a "still to add" list, driven by the unit-tested `completeness()`.
- **Answer-level critique** (`src/critique.js`) — friendly, specific tips about your actual input (tagline length, feature count, missing usage example, missing screenshot, missing repo slug). This is the differentiator no section-picker or AI auto-filler offers.
- **Paste-a-manifest auto-fill** (`src/manifest.js`) — parse `package.json`, `requirements.txt`, `Cargo.toml`, `go.mod` or `pyproject.toml` in-browser to pre-fill name, description, tech stack, install command and license. Zero secrets, no network.
- **Richer output** — an opt-in centered HTML hero (built from a fixed, HTML-escaped template so the renderer's XSS guarantee is untouched), Screenshots/Demo, Roadmap (checkbox list), Acknowledgments and Contact sections, plus opt-in npm/build/coverage/downloads badges.
- **More presets** — added library/package, GitHub Action, REST API/SDK and data/ML alongside the CLI and web-app examples.

Every change stays within the zero-dependency, browser-only, zero-secret
invariants, and the test suite grew from 103 to 148 passing tests.

## License

MIT © 2026 Dukotah — see [LICENSE](LICENSE).
