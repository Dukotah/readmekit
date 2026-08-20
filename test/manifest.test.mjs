import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectManifestKind,
  parseManifest,
  parsePackageJson,
  parseRequirements,
  parseCargo,
  parseGoMod,
  parsePyproject,
} from '../src/manifest.js';

test('detectManifestKind recognises each manifest', () => {
  assert.equal(detectManifestKind('{"name":"x","dependencies":{}}'), 'package.json');
  assert.equal(detectManifestKind('flask==2.0\nrequests>=1'), 'requirements.txt');
  assert.equal(detectManifestKind('[package]\nname = "x"\nversion = "0.1.0"'), 'Cargo.toml');
  assert.equal(detectManifestKind('module github.com/me/x\n\ngo 1.21'), 'go.mod');
  assert.equal(detectManifestKind('[tool.poetry]\nname = "x"'), 'pyproject.toml');
  assert.equal(detectManifestKind(''), null);
  assert.equal(detectManifestKind('just some prose here'), null);
});

test('package.json: name, description, license, stack, install', () => {
  const patch = parsePackageJson(JSON.stringify({
    name: '@scope/awesome-lib',
    description: 'Does awesome things',
    license: 'MIT',
    dependencies: { react: '^18', express: '^4' },
    devDependencies: { typescript: '^5', vitest: '^1' },
    scripts: { dev: 'vite', build: 'tsc' },
  }));
  assert.equal(patch.detected, 'package.json');
  assert.equal(patch.name, 'awesome-lib'); // scope stripped
  assert.equal(patch.description, 'Does awesome things');
  assert.equal(patch.license, 'MIT');
  // typescript present -> base is TypeScript, not Node.js
  assert.ok(patch.stack.includes('TypeScript'));
  assert.ok(patch.stack.includes('React'));
  assert.ok(patch.stack.includes('Express'));
  assert.equal(patch.install, 'npm install\nnpm run dev');
});

test('package.json without typescript defaults to Node.js base', () => {
  const patch = parsePackageJson(JSON.stringify({
    name: 'x',
    dependencies: { express: '^4' },
    scripts: { start: 'node .' },
  }));
  assert.ok(patch.stack.startsWith('Node.js'));
  assert.equal(patch.install, 'npm install\nnpm start');
});

test('package.json with no scripts gives bare install', () => {
  const patch = parsePackageJson(JSON.stringify({ name: 'x' }));
  assert.equal(patch.install, 'npm install');
});

test('malformed package.json is handled, not thrown', () => {
  const patch = parsePackageJson('{ not json');
  assert.equal(patch.detected, null);
  assert.deepEqual(patch.tech, []);
});

test('requirements.txt -> python stack + pip install', () => {
  const patch = parseRequirements('# comment\nflask==2.0\ndjango>=4\n-r other.txt\npsycopg2-binary');
  assert.equal(patch.detected, 'requirements.txt');
  assert.ok(patch.stack.startsWith('Python'));
  assert.ok(patch.stack.includes('Flask'));
  assert.ok(patch.stack.includes('Django'));
  assert.ok(patch.stack.includes('PostgreSQL'));
  assert.equal(patch.install, 'pip install -r requirements.txt');
});

test('Cargo.toml -> rust stack + cargo build', () => {
  const patch = parseCargo('[package]\nname = "my-crate"\ndescription = "A crate"\nlicense = "Apache-2.0"\n\n[dependencies]\ntokio = "1"\nserde = "1"');
  assert.equal(patch.detected, 'Cargo.toml');
  assert.equal(patch.name, 'my-crate');
  assert.equal(patch.description, 'A crate');
  assert.equal(patch.license, 'Apache-2.0');
  assert.ok(patch.stack.startsWith('Rust'));
  assert.equal(patch.install, 'cargo build\ncargo run');
});

test('go.mod -> go stack, name from module path', () => {
  const patch = parseGoMod('module github.com/me/cooltool\n\ngo 1.21\n\nrequire (\n\tgithub.com/x/y v1.0.0\n)');
  assert.equal(patch.detected, 'go.mod');
  assert.equal(patch.name, 'cooltool');
  assert.equal(patch.stack, 'Go');
  assert.equal(patch.install, 'go mod download\ngo run .');
});

test('pyproject.toml (poetry) -> python stack + poetry install', () => {
  const patch = parsePyproject('[tool.poetry]\nname = "svc"\ndescription = "svc"\nlicense = "MIT"\n\n[tool.poetry.dependencies]\npython = "^3.11"\nfastapi = "^0.100"');
  assert.equal(patch.detected, 'pyproject.toml');
  assert.equal(patch.name, 'svc');
  assert.ok(patch.stack.includes('Python'));
  assert.ok(patch.stack.includes('FastAPI'));
  assert.equal(patch.install, 'poetry install\npoetry run start');
});

test('parseManifest routes by kind and never throws', () => {
  assert.equal(parseManifest('{"name":"z"}').detected, 'package.json');
  assert.equal(parseManifest('garbage').detected, null);
  assert.doesNotThrow(() => parseManifest(null));
  assert.doesNotThrow(() => parseManifest(undefined));
});

test('license normalization maps common spellings', () => {
  assert.equal(parsePackageJson('{"name":"a","license":"Apache License 2.0"}').license, 'Apache-2.0');
  assert.equal(parsePackageJson('{"name":"a","license":"mit"}').license, 'MIT');
  assert.equal(parsePackageJson('{"name":"a","license":"GPL-3.0"}').license, 'GPL-3.0');
});
