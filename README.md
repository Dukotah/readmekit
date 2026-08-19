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

- **Guided prompts, not blank sections** — each step asks a WHY/HOW question that coaches what to actually write.
- **Automatic shields.io badges** — type your tech stack ("React, Node.js, Postgres") and get coloured language/framework badges, plus GitHub star/issue/PR badges from your repo slug.
- **Smart installation steps** — infers the right package manager (npm, pip, cargo, go, maven, bundler, composer…) and pre-fills a `git clone` + install + run block.
- **Live GitHub-style preview** — see the rendered README update as you type, or flip to the raw Markdown tab.
- **Copy or download** — one-click copy to clipboard or download as `README.md`.
- **Sensible structure** — auto table of contents, license blurb, configuration table, and an optional Contributing section.
- **Two worked examples** — load a CLI-tool or web-app example to see what good answers look like.
- **Zero dependencies, zero secrets, fully offline** — a single static page.

## How it works

1. Work through the 9 guided steps: name & tagline, the problem, the audience, key features, tech stack, installation, a usage example, configuration, and license.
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
src/app.js          thin DOM glue that wires the UI to the pure modules
data/techstacks.js  known technologies + aliases
data/licenses.js    license descriptors
data/examples.js    worked example projects
```

## Run tests locally

```bash
node --test
```

The suite covers badge/URL generation, repo-slug normalization, package-manager
inference, README assembly (section inclusion/omission, tables, TOC, code fences,
determinism) and the safe Markdown renderer.

## License

MIT © 2026 Dukotah — see [LICENSE](LICENSE).
