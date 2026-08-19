// steps.js — the 8-step guided form definition. Pure data + a small validator.
// index.html renders these; tests assert their shape. Each step has an `id`
// (state key), a `title`, a coaching `prompt` (the WHY/HOW question), a
// `placeholder`, an optional `hint`, and a `kind` for the widget to render.

export const STEPS = [
  {
    id: 'name',
    kind: 'nameTagline',
    title: 'Name & tagline',
    prompt: 'What is your project called, and how would you describe it in one sentence?',
    placeholder: 'Awesome CLI',
    hint: 'The tagline is the first thing visitors read. Say what it does and for whom, not how it works.',
  },
  {
    id: 'problem',
    kind: 'textarea',
    title: 'The problem',
    prompt: 'What problem does this solve? What was painful or missing before it existed?',
    placeholder: 'Managing environment variables across dev, staging and prod meant copy-pasting .env files and hoping nothing drifted.',
    hint: 'Lead with the pain. People adopt tools that fix a problem they recognise.',
  },
  {
    id: 'audience',
    kind: 'textarea',
    title: 'Who it is for',
    prompt: 'Who is this for? Describe the developer or user who benefits most.',
    placeholder: 'Backend teams running multiple deployment environments who want a single source of truth for config.',
    hint: 'Naming your audience makes the README feel written for the reader.',
  },
  {
    id: 'features',
    kind: 'list',
    title: 'Key features',
    prompt: 'What are the standout features? List the things it does that matter.',
    placeholder: 'Type a feature and press Enter',
    hint: 'Three to six concrete capabilities beat a wall of prose. Start each with a verb.',
  },
  {
    id: 'stack',
    kind: 'stack',
    title: 'Tech stack',
    prompt: 'What is it built with? We will turn these into language and framework badges automatically.',
    placeholder: 'React, Node.js, PostgreSQL',
    hint: 'Comma-separated. Known technologies get coloured shields.io badges.',
  },
  {
    id: 'install',
    kind: 'code',
    title: 'Installation',
    prompt: 'How does someone install and start it? We pre-filled the usual clone + install steps for your stack.',
    placeholder: 'npm install\nnpm run dev',
    hint: 'These become a copy-paste shell block. Edit them to match your project exactly.',
  },
  {
    id: 'usage',
    kind: 'codeLang',
    title: 'Usage example',
    prompt: 'Show it in action. Paste the smallest snippet that demonstrates the core value.',
    placeholder: "import { greet } from 'awesome-cli';\n\ngreet('world');",
    hint: 'A working example is the single highest-impact thing in a README.',
  },
  {
    id: 'config',
    kind: 'config',
    title: 'Configuration',
    prompt: 'Any configuration or environment variables? Add each option with a short description.',
    placeholder: 'DATABASE_URL',
    hint: 'Optional. Leave empty if there is nothing to configure — the section will be omitted.',
  },
  {
    id: 'license',
    kind: 'license',
    title: 'License',
    prompt: 'Which license are you publishing under?',
    placeholder: '',
    hint: 'No license means all rights reserved — most open-source projects use MIT.',
  },
];

/** Total number of steps (used by the progress UI and tests). */
export const STEP_COUNT = STEPS.length;

/** Return the step definition for an id, or null. */
export function stepById(id) {
  return STEPS.find((s) => s.id === id) || null;
}

/**
 * Compute completeness of a project state object. Returns
 * { complete, total, missing:[stepId], percent }. A step counts as complete if
 * its corresponding state is non-empty. License is always considered answered
 * (there is a default). Config is optional and never counted as missing.
 */
export function completeness(state) {
  const required = ['name', 'problem', 'audience', 'features', 'stack', 'install', 'usage'];
  const missing = [];
  for (const id of required) {
    if (!isFilled(id, state)) missing.push(id);
  }
  const total = required.length;
  const complete = total - missing.length;
  return {
    complete,
    total,
    missing,
    percent: Math.round((complete / total) * 100),
  };
}

function isFilled(id, state) {
  if (!state) return false;
  switch (id) {
    case 'name':
      return !!(state.name && state.name.trim());
    case 'features':
      return Array.isArray(state.features) && state.features.length > 0;
    case 'stack':
      return !!(state.stack && state.stack.trim());
    default:
      return !!(state[id] && String(state[id]).trim());
  }
}
