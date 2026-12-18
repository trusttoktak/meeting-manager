import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The image of the frontend is built from what .dockerignore lets through (Dockerfile: COPY . . then npm run build).
 * A file that the build reads but the image lacks breaks `docker compose up --build` while the build on a machine with
 * every file still works.
 */

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8');

/** Whether a path, relative to the folder of the frontend, reaches the image. The last pattern that matches decides. */
function reachesImage(file: string) {
  const patterns = read('.dockerignore')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  // A pattern for a folder is also for everything in it.
  const parts = file.split('/');
  const candidates = parts.map((_, i) => parts.slice(0, i + 1).join('/'));
  let included = true;
  for (const pattern of patterns) {
    const negated = pattern.startsWith('!');
    const glob = (negated ? pattern.slice(1) : pattern).replace(/^\/|\/$/g, '');
    const regex = new RegExp(
      `^${glob
        .split('**')
        .map((piece) =>
          piece
            .replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '[^/]*')
            .replace(/\?/g, '[^/]'),
        )
        .join('.*')}$`,
    );
    if (candidates.some((candidate) => regex.test(candidate))) included = negated;
  }
  return included;
}

interface TsConfig {
  extends?: string;
  references?: { path: string }[];
}

/** A TypeScript project and every project that it references or extends */
function projectsOf(file: string, found = new Set<string>()): Set<string> {
  const normal = path.posix.normalize(file);
  if (found.has(normal)) return found;
  found.add(normal);
  const config = JSON.parse(read(normal)) as TsConfig;
  const dir = path.posix.dirname(normal);
  const next = [...(config.references ?? []).map((reference) => reference.path), ...(config.extends?.startsWith('.') ? [config.extends] : [])];
  for (const item of next) {
    const target = path.posix.join(dir, item);
    projectsOf(target.endsWith('.json') ? target : path.posix.join(target, 'tsconfig.json'), found);
  }
  return found;
}

/** The projects that `tsc -b` checks in a script of package.json: those it names, or tsconfig.json */
function projectsOfScript(name: string) {
  const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;
  const command = /\btsc -b\b([^&|;]*)/.exec(scripts[name] ?? '');
  if (!command) throw new Error(`The script "${name}" does not run tsc -b`);
  const named = (command[1] ?? '').split(/\s+/).filter((word) => word && !word.startsWith('-'));
  const found = new Set<string>();
  for (const file of named.length > 0 ? named : ['tsconfig.json']) projectsOf(file, found);
  return [...found];
}

describe('the Docker image of the frontend', () => {
  it('has every TypeScript project that npm run build reads', () => {
    const missing = projectsOfScript('build').filter((file) => !reachesImage(file));
    expect(missing).toEqual([]);
  });

  it('leaves out the end-to-end tests', () => {
    for (const file of ['e2e/auth.setup.ts', 'e2e/report/excel-reporter.ts', 'playwright.config.ts', 'tsconfig.e2e.json']) {
      expect(reachesImage(file), file).toBe(false);
    }
  });

  it('has the app itself', () => {
    for (const file of ['src/main.tsx', 'index.html', 'vite.config.ts', 'package.json', 'nginx/default.conf.template']) {
      expect(reachesImage(file), file).toBe(true);
    }
  });
});

describe('npm run typecheck', () => {
  it('still checks the end-to-end tests, which the image leaves out', () => {
    expect(projectsOfScript('typecheck')).toEqual(expect.arrayContaining(['tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.e2e.json']));
  });
});
