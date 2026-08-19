// install.js — infers sensible install / run commands from the chosen tech
// stack and package manager. Pure logic, no DOM. Used to pre-fill the
// installation step so the user starts from a correct default instead of a
// blank box (the "coaching" the spec asks for).

import { resolveTech } from './badges.js';

/** Package managers we know how to scaffold commands for. */
export const PACKAGE_MANAGERS = {
  npm: { install: 'npm install', run: 'npm start', dev: 'npm run dev', test: 'npm test' },
  yarn: { install: 'yarn', run: 'yarn start', dev: 'yarn dev', test: 'yarn test' },
  pnpm: { install: 'pnpm install', run: 'pnpm start', dev: 'pnpm dev', test: 'pnpm test' },
  bun: { install: 'bun install', run: 'bun start', dev: 'bun dev', test: 'bun test' },
  pip: { install: 'pip install -r requirements.txt', run: 'python main.py', dev: null, test: 'pytest' },
  poetry: { install: 'poetry install', run: 'poetry run start', dev: null, test: 'poetry run pytest' },
  cargo: { install: 'cargo build', run: 'cargo run', dev: null, test: 'cargo test' },
  go: { install: 'go mod download', run: 'go run .', dev: null, test: 'go test ./...' },
  maven: { install: './mvnw install', run: './mvnw spring-boot:run', dev: null, test: './mvnw test' },
  gradle: { install: './gradlew build', run: './gradlew bootRun', dev: null, test: './gradlew test' },
  bundler: { install: 'bundle install', run: 'bundle exec rails server', dev: null, test: 'bundle exec rspec' },
  composer: { install: 'composer install', run: 'php artisan serve', dev: null, test: 'php artisan test' },
};

// Which package manager a language/framework tech id implies by default.
const TECH_TO_PM = {
  python: 'pip',
  django: 'pip',
  flask: 'pip',
  fastapi: 'pip',
  rust: 'cargo',
  go: 'go',
  gin: 'go',
  java: 'maven',
  kotlin: 'gradle',
  spring: 'maven',
  ruby: 'bundler',
  rails: 'bundler',
  php: 'composer',
  laravel: 'composer',
  deno: 'npm',
  bun: 'bun',
};

/**
 * Guess the best package manager id for a parsed tech stack (array of entries
 * with `.id`). Returns 'npm' as the default for JS/TS/web projects.
 */
export function inferPackageManager(techEntries) {
  for (const entry of techEntries || []) {
    const pm = TECH_TO_PM[entry.id];
    if (pm) return pm;
  }
  return 'npm';
}

/**
 * Build a default multi-line install snippet for a repo + tech stack. It always
 * starts with a `git clone` (if a repo slug is known) then a `cd`, then the
 * install command for the inferred package manager, then the run command.
 * Returns a plain string (shell block body).
 */
export function defaultInstallSteps({ repoSlug, projectName, techEntries } = {}) {
  const lines = [];
  let dir = 'my-project';
  if (repoSlug && repoSlug.includes('/')) {
    dir = repoSlug.split('/')[1];
    lines.push(`git clone https://github.com/${repoSlug}.git`);
  } else if (projectName) {
    dir = slugifyName(projectName);
    lines.push(`git clone https://github.com/your-username/${dir}.git`);
  } else {
    lines.push('git clone https://github.com/your-username/my-project.git');
  }
  lines.push(`cd ${dir}`);

  const pmId = inferPackageManager(techEntries);
  const pm = PACKAGE_MANAGERS[pmId];
  if (pm) {
    lines.push(pm.install);
    lines.push(pm.dev || pm.run);
  }
  return lines.join('\n');
}

/** Convert a project name into a filesystem/URL-safe slug. */
export function slugifyName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'my-project';
}

/**
 * Pick the shell language hint for a fenced code block from the tech stack.
 * Returns 'bash' for shell installs but 'js'/'python'/etc. can be requested by
 * the caller for usage examples via `usageLangHint`.
 */
export function usageLangHint(techEntries) {
  const first = (techEntries || [])[0];
  if (!first) return '';
  const tech = resolveTech(first.raw ?? first.id);
  if (!tech) return '';
  const map = {
    javascript: 'js',
    typescript: 'ts',
    python: 'python',
    go: 'go',
    rust: 'rust',
    java: 'java',
    ruby: 'ruby',
    php: 'php',
  };
  return map[tech.id] || '';
}
