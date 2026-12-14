import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { games } from '../dist/adventure-data.js';

test('rebuilding the climb from the classic portfolio reproduces the published projects', async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'portfolio-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'dist'));
  for (const file of ['index.html', 'app.js']) {
    copyFileSync(new URL(`../dist/${file}`, import.meta.url), join(cwd, 'dist', file));
  }
  const builder = fileURLToPath(new URL('../build-adventure-data.cjs', import.meta.url));
  execFileSync(process.execPath, [builder], { cwd });
  const rebuilt = await import(pathToFileURL(join(cwd, 'dist/adventure-data.js')));
  assert.deepEqual(rebuilt.games, games);
  for (const project of games) {
    assert.ok(existsSync(new URL(`../dist/${project.image}`, import.meta.url)), project.title);
  }
});
