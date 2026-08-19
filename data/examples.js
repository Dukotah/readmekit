// examples.js — a couple of fully-filled example projects the UI can load with
// one click so users see what a good answer looks like (coaching by example).
// Pure data.

export const EXAMPLES = [
  {
    key: 'cli',
    label: 'CLI tool',
    project: {
      name: 'envsync',
      tagline: 'Keep your .env files in sync across every environment from a single source of truth.',
      problem:
        'Managing environment variables across dev, staging and prod meant copy-pasting .env files and hoping nothing drifted. One missing key and a deploy silently breaks.',
      audience:
        'Backend teams running multiple deployment environments who want one canonical config and no more "works on my machine" surprises.',
      features: [
        'Single source-of-truth config with per-environment overrides',
        'Diff and sync .env files with one command',
        'Encrypted secrets committed safely to git',
        'CI-friendly: fails the build on missing keys',
      ],
      stack: 'TypeScript, Node.js',
      repo: 'your-username/envsync',
      install: '',
      usage: "npx envsync pull --env production\nnpx envsync diff dev staging",
      usageLang: 'bash',
      config: [
        { key: 'ENVSYNC_TOKEN', desc: 'API token used to fetch remote secrets' },
        { key: 'ENVSYNC_ENV', desc: 'Default environment when --env is omitted' },
      ],
      license: 'MIT',
      author: 'Your Name',
      includeContributing: true,
      includeToc: true,
    },
  },
  {
    key: 'webapp',
    label: 'Web app',
    project: {
      name: 'Boardly',
      tagline: 'A realtime kanban board for small teams — no accounts, no clutter, just boards.',
      problem:
        'Existing project tools are bloated with features a two-person team never touches. You just want a shared board that updates instantly.',
      audience: 'Indie makers and small teams who want a lightweight, self-hostable kanban board.',
      features: [
        'Realtime drag-and-drop updates over WebSockets',
        'Shareable board links, no signup required',
        'Markdown cards with checklists',
        'Self-host with a single Docker command',
      ],
      stack: 'React, Node.js, PostgreSQL, Docker',
      repo: 'your-username/boardly',
      install: '',
      usage: "// Connect to a board and listen for card updates\nimport { connect } from 'boardly-client';\n\nconst board = connect('https://boardly.app/b/abc123');\nboard.on('card:moved', (card) => console.log(card));",
      usageLang: 'js',
      config: [{ key: 'DATABASE_URL', desc: 'PostgreSQL connection string' }],
      license: 'Apache-2.0',
      author: 'Your Name',
      includeContributing: true,
      includeToc: true,
    },
  },
];
