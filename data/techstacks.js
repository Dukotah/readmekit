// techstacks.js — catalogue of known technologies with their shields.io badge
// metadata. Pure data, no DOM. `id` is a stable lowercase slug used in URLs and
// tests. `label` is the human name. `logo` is the shields.io "logo" slug (from
// simpleicons.org). `color` is the badge background hex (no leading #). `badge`
// (optional) overrides the left text shown on the badge; otherwise `label`.
//
// This list intentionally covers the technologies most individual developers,
// open-source contributors and students actually publish on GitHub. Anything
// not in the list is still supported: the generator falls back to a plain
// grey badge with the raw text the user typed.

export const TECH_STACKS = [
  // Languages
  { id: 'javascript', label: 'JavaScript', logo: 'javascript', color: 'F7DF1E', logoColor: 'black' },
  { id: 'typescript', label: 'TypeScript', logo: 'typescript', color: '3178C6' },
  { id: 'python', label: 'Python', logo: 'python', color: '3776AB' },
  { id: 'go', label: 'Go', logo: 'go', color: '00ADD8' },
  { id: 'rust', label: 'Rust', logo: 'rust', color: '000000' },
  { id: 'java', label: 'Java', logo: 'openjdk', color: 'ED8B00' },
  { id: 'kotlin', label: 'Kotlin', logo: 'kotlin', color: '7F52FF' },
  { id: 'swift', label: 'Swift', logo: 'swift', color: 'F05138' },
  { id: 'c', label: 'C', logo: 'c', color: 'A8B9CC', logoColor: 'black' },
  { id: 'cpp', label: 'C++', logo: 'cplusplus', color: '00599C' },
  { id: 'csharp', label: 'C#', logo: 'csharp', color: '512BD4' },
  { id: 'php', label: 'PHP', logo: 'php', color: '777BB4' },
  { id: 'ruby', label: 'Ruby', logo: 'ruby', color: 'CC342D' },
  { id: 'dart', label: 'Dart', logo: 'dart', color: '0175C2' },
  { id: 'elixir', label: 'Elixir', logo: 'elixir', color: '4B275F' },
  { id: 'scala', label: 'Scala', logo: 'scala', color: 'DC322F' },
  { id: 'haskell', label: 'Haskell', logo: 'haskell', color: '5D4F85' },
  { id: 'lua', label: 'Lua', logo: 'lua', color: '2C2D72' },
  { id: 'r', label: 'R', logo: 'r', color: '276DC3' },
  { id: 'shell', label: 'Shell', logo: 'gnubash', color: '121011' },
  { id: 'html', label: 'HTML5', logo: 'html5', color: 'E34F26' },
  { id: 'css', label: 'CSS3', logo: 'css3', color: '1572B6' },

  // Frontend frameworks / libraries
  { id: 'react', label: 'React', logo: 'react', color: '20232A' },
  { id: 'vue', label: 'Vue.js', logo: 'vuedotjs', color: '35495E' },
  { id: 'angular', label: 'Angular', logo: 'angular', color: 'DD0031' },
  { id: 'svelte', label: 'Svelte', logo: 'svelte', color: 'FF3E00' },
  { id: 'solid', label: 'SolidJS', logo: 'solid', color: '2C4F7C' },
  { id: 'nextjs', label: 'Next.js', logo: 'nextdotjs', color: '000000' },
  { id: 'nuxt', label: 'Nuxt', logo: 'nuxtdotjs', color: '00DC82' },
  { id: 'astro', label: 'Astro', logo: 'astro', color: 'BC52EE' },
  { id: 'remix', label: 'Remix', logo: 'remix', color: '000000' },
  { id: 'vite', label: 'Vite', logo: 'vite', color: '646CFF' },
  { id: 'tailwind', label: 'Tailwind CSS', logo: 'tailwindcss', color: '38B2AC' },
  { id: 'redux', label: 'Redux', logo: 'redux', color: '764ABC' },

  // Backend frameworks
  { id: 'nodejs', label: 'Node.js', logo: 'nodedotjs', color: '339933' },
  { id: 'express', label: 'Express', logo: 'express', color: '000000' },
  { id: 'nestjs', label: 'NestJS', logo: 'nestjs', color: 'E0234E' },
  { id: 'fastify', label: 'Fastify', logo: 'fastify', color: '000000' },
  { id: 'deno', label: 'Deno', logo: 'deno', color: '000000' },
  { id: 'bun', label: 'Bun', logo: 'bun', color: '000000' },
  { id: 'django', label: 'Django', logo: 'django', color: '092E20' },
  { id: 'flask', label: 'Flask', logo: 'flask', color: '000000' },
  { id: 'fastapi', label: 'FastAPI', logo: 'fastapi', color: '009688' },
  { id: 'rails', label: 'Rails', logo: 'rubyonrails', color: 'CC0000' },
  { id: 'laravel', label: 'Laravel', logo: 'laravel', color: 'FF2D20' },
  { id: 'spring', label: 'Spring', logo: 'spring', color: '6DB33F' },
  { id: 'dotnet', label: '.NET', logo: 'dotnet', color: '512BD4' },
  { id: 'gin', label: 'Gin', logo: 'gin', color: '008ECF' },
  { id: 'graphql', label: 'GraphQL', logo: 'graphql', color: 'E10098' },

  // Databases / data
  { id: 'postgres', label: 'PostgreSQL', logo: 'postgresql', color: '4169E1' },
  { id: 'mysql', label: 'MySQL', logo: 'mysql', color: '4479A1' },
  { id: 'sqlite', label: 'SQLite', logo: 'sqlite', color: '003B57' },
  { id: 'mongodb', label: 'MongoDB', logo: 'mongodb', color: '47A248' },
  { id: 'redis', label: 'Redis', logo: 'redis', color: 'DC382D' },
  { id: 'prisma', label: 'Prisma', logo: 'prisma', color: '2D3748' },
  { id: 'supabase', label: 'Supabase', logo: 'supabase', color: '3FCF8E' },
  { id: 'firebase', label: 'Firebase', logo: 'firebase', color: 'FFCA28', logoColor: 'black' },

  // Infra / tooling / cloud
  { id: 'docker', label: 'Docker', logo: 'docker', color: '2496ED' },
  { id: 'kubernetes', label: 'Kubernetes', logo: 'kubernetes', color: '326CE5' },
  { id: 'aws', label: 'AWS', logo: 'amazonwebservices', color: '232F3E' },
  { id: 'gcp', label: 'Google Cloud', logo: 'googlecloud', color: '4285F4' },
  { id: 'azure', label: 'Azure', logo: 'microsoftazure', color: '0078D4' },
  { id: 'vercel', label: 'Vercel', logo: 'vercel', color: '000000' },
  { id: 'netlify', label: 'Netlify', logo: 'netlify', color: '00C7B7' },
  { id: 'githubactions', label: 'GitHub Actions', logo: 'githubactions', color: '2088FF' },
  { id: 'terraform', label: 'Terraform', logo: 'terraform', color: '7B42BC' },
  { id: 'nginx', label: 'Nginx', logo: 'nginx', color: '009639' },

  // Testing / build
  { id: 'jest', label: 'Jest', logo: 'jest', color: 'C21325' },
  { id: 'vitest', label: 'Vitest', logo: 'vitest', color: '6E9F18' },
  { id: 'playwright', label: 'Playwright', logo: 'playwright', color: '2EAD33' },
  { id: 'cypress', label: 'Cypress', logo: 'cypress', color: '69D3A7', logoColor: 'black' },
  { id: 'webpack', label: 'Webpack', logo: 'webpack', color: '8DD6F9', logoColor: 'black' },
];

// Aliases: strings a user might type mapped to a canonical tech id. All keys
// are compared case-insensitively after trimming.
export const TECH_ALIASES = {
  js: 'javascript',
  'node.js': 'nodejs',
  node: 'nodejs',
  ts: 'typescript',
  py: 'python',
  golang: 'go',
  'c++': 'cpp',
  'c#': 'csharp',
  'c sharp': 'csharp',
  'react.js': 'react',
  reactjs: 'react',
  'vue.js': 'vue',
  vuejs: 'vue',
  'next.js': 'nextjs',
  next: 'nextjs',
  nuxtjs: 'nuxt',
  tailwindcss: 'tailwind',
  postgresql: 'postgres',
  psql: 'postgres',
  mongo: 'mongodb',
  k8s: 'kubernetes',
  'amazon web services': 'aws',
  'google cloud': 'gcp',
  'google cloud platform': 'gcp',
  bash: 'shell',
  sh: 'shell',
  'asp.net': 'dotnet',
  '.net': 'dotnet',
  'ruby on rails': 'rails',
  springboot: 'spring',
  'spring boot': 'spring',
};
