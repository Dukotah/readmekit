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
  {
    key: 'library',
    label: 'Library / package',
    project: {
      name: 'usefetch',
      tagline: 'A tiny, typed data-fetching hook for React with caching built in.',
      problem:
        'Every project reinvents loading/error/cache state around fetch. You copy the same 40 lines into each component and it drifts.',
      audience: 'React developers who want a dependency-light data hook without adopting a whole state library.',
      features: [
        'One hook: loading, error and data in a single line',
        'Automatic in-memory cache with stale-while-revalidate',
        'Fully typed — infers the response type from your fetcher',
        'Zero dependencies, tree-shakeable, under 2kb gzipped',
      ],
      stack: 'TypeScript, React',
      repo: 'your-username/usefetch',
      npm: 'usefetch',
      install: 'npm install usefetch',
      usage:
        "import { useFetch } from 'usefetch';\n\nfunction Profile({ id }) {\n  const { data, loading, error } = useFetch(`/api/users/${id}`);\n  if (loading) return <Spinner />;\n  if (error) return <Error err={error} />;\n  return <h1>{data.name}</h1>;\n}",
      usageLang: 'tsx',
      config: [],
      roadmap: [
        { text: 'Core hook + cache', done: true },
        { text: 'SSR hydration support', done: false },
        { text: 'Optimistic mutations', done: false },
      ],
      acknowledgments: ['Inspired by SWR and React Query'],
      license: 'MIT',
      author: 'Your Name',
      includeContributing: true,
      includeToc: true,
      includeBuildBadge: true,
      includeDownloadsBadge: true,
    },
  },
  {
    key: 'action',
    label: 'GitHub Action',
    project: {
      name: 'label-triage',
      tagline: 'Auto-label new issues and pull requests from a simple rules file.',
      problem:
        'Triaging every incoming issue by hand does not scale. Maintainers want labels applied consistently the moment something is opened.',
      audience: 'Open-source maintainers who want zero-config issue and PR triage in CI.',
      features: [
        'Label issues and PRs from a YAML rules file',
        'Match on title, body, changed paths or author',
        'Runs in seconds on the free GitHub-hosted runners',
        'No external service or token beyond the built-in GITHUB_TOKEN',
      ],
      stack: 'TypeScript, GitHub Actions',
      repo: 'your-username/label-triage',
      install: '',
      usage:
        "# .github/workflows/triage.yml\nname: Triage\non: [issues, pull_request]\njobs:\n  triage:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: your-username/label-triage@v1\n        with:\n          rules: .github/triage.yml",
      usageLang: 'yaml',
      config: [
        { key: 'rules', desc: 'Path to your triage rules file (default .github/triage.yml)' },
        { key: 'token', desc: 'GitHub token (defaults to the built-in GITHUB_TOKEN)' },
      ],
      roadmap: [
        { text: 'Title and body matchers', done: true },
        { text: 'Changed-path matchers', done: true },
        { text: 'Auto-assign reviewers', done: false },
      ],
      license: 'MIT',
      author: 'Your Name',
      includeContributing: true,
      includeToc: true,
    },
  },
  {
    key: 'api',
    label: 'REST API / SDK',
    project: {
      name: 'shipping-api',
      tagline: 'A REST API and SDK for real-time shipping rates across every major carrier.',
      problem:
        'Each carrier has a different, poorly documented API. Integrating rates from UPS, FedEx and USPS means three integrations and three sets of edge cases.',
      audience: 'Backend and e-commerce teams that need one consistent shipping-rate interface.',
      features: [
        'One endpoint for rates across every supported carrier',
        'Typed SDKs for JavaScript and Python',
        'Webhook events for tracking updates',
        'Sandbox mode with deterministic test rates',
      ],
      stack: 'Go, PostgreSQL, Redis, Docker',
      repo: 'your-username/shipping-api',
      install: '',
      usage:
        "curl https://api.example.com/v1/rates \\\n  -H 'Authorization: Bearer $API_KEY' \\\n  -d '{\"from\":\"94107\",\"to\":\"10001\",\"weight_oz\":32}'",
      usageLang: 'bash',
      config: [
        { key: 'API_KEY', desc: 'Your secret API key from the dashboard' },
        { key: 'DATABASE_URL', desc: 'PostgreSQL connection string' },
        { key: 'REDIS_URL', desc: 'Redis connection string for rate caching' },
      ],
      roadmap: [
        { text: 'UPS, FedEx, USPS carriers', done: true },
        { text: 'DHL and regional carriers', done: false },
        { text: 'Address validation endpoint', done: false },
      ],
      license: 'Apache-2.0',
      author: 'Your Name',
      includeContributing: true,
      includeToc: true,
      includeBuildBadge: true,
    },
  },
  {
    key: 'ml',
    label: 'Data / ML',
    project: {
      name: 'churn-forecast',
      tagline: 'Train and serve a customer-churn model from a single CSV in minutes.',
      problem:
        'Getting from a raw events CSV to a deployed churn model usually means gluing together notebooks, feature code and a serving script by hand.',
      audience: 'Data scientists and ML engineers who want a fast, reproducible baseline churn model.',
      features: [
        'One command from CSV to trained model',
        'Automatic feature engineering for common event schemas',
        'Exports to ONNX for portable serving',
        'Built-in evaluation report with calibration curves',
      ],
      stack: 'Python, FastAPI, Docker',
      repo: 'your-username/churn-forecast',
      install: '',
      usage:
        "from churn_forecast import train, predict\n\nmodel = train('events.csv', target='churned')\nprint(model.metrics)  # {'auc': 0.87, ...}\n\nrisk = predict(model, customer_id='c_123')",
      usageLang: 'python',
      config: [
        { key: 'MODEL_DIR', desc: 'Where trained model artifacts are written' },
        { key: 'RANDOM_SEED', desc: 'Seed for reproducible training runs' },
      ],
      roadmap: [
        { text: 'Gradient-boosted baseline', done: true },
        { text: 'Time-series feature windows', done: false },
        { text: 'Model drift monitoring', done: false },
      ],
      acknowledgments: ['Built on scikit-learn and ONNX Runtime'],
      license: 'MIT',
      author: 'Your Name',
      includeContributing: true,
      includeToc: true,
    },
  },
];
