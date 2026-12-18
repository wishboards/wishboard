import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BASELINES,
  BUDGET_CAPS,
  checkBundleBudget,
  formatBudgetTable,
  parseEntryAssets,
} from './check-bundle-budget.js';

const tempDirs = [];

function makeTempDist(html, files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-bundle-budget-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  for (const [relPath, content] of Object.entries(files)) {
    const fullPath = path.join(dir, ...relPath.split('/'));
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content);
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('check-bundle-budget', () => {
  it('defines baseline + 10% headroom caps for initial JS and CSS', () => {
    expect(BASELINES.js).toBe(276009);
    expect(BASELINES.css).toBe(10568);
    expect(BUDGET_CAPS.js).toBe(303610);
    expect(BUDGET_CAPS.css).toBe(11625);
  });

  it('parses module scripts, modulepreload links, and stylesheets from index.html while ignoring non-asset links', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <link rel="stylesheet" href="/theme.css">
          <script type="module" crossorigin src="/assets/index-abc.js"></script>
          <link rel="modulepreload" crossorigin href="/assets/rolldown-runtime-def.js">
          <link rel="modulepreload" href="/assets/stickers-ghi.js">
          <link rel="stylesheet" crossorigin href="/assets/index-jkl.css">
          <script src="/legacy.js"></script>
        </head>
      </html>
    `;

    const parsed = parseEntryAssets(html);
    expect(parsed.js).toEqual([
      '/assets/index-abc.js',
      '/assets/rolldown-runtime-def.js',
      '/assets/stickers-ghi.js',
    ]);
    expect(parsed.css).toEqual(['/assets/index-jkl.css']);
  });

  it('passes when initial JS and CSS gzipped sizes are within budget and excludes unreferenced lazy chunks', () => {
    const html = `
      <script type="module" crossorigin src="/assets/index-main.js"></script>
      <link rel="modulepreload" crossorigin href="/assets/stickers.js">
      <link rel="stylesheet" crossorigin href="/assets/index-main.css">
    `;
    // Create a large lazy chunk not referenced in index.html
    const hugeLazyChunk = Buffer.from('x'.repeat(50000) + Math.random().toString());
    const distDir = makeTempDist(html, {
      'assets/index-main.js': 'console.log("hello");',
      'assets/stickers.js': 'export const s = [];',
      'assets/index-main.css': 'body { color: var(--wb-text-primary); }',
      'assets/cardProcessor-lazy.js': hugeLazyChunk,
    });

    const logs = [];
    const result = checkBundleBudget({
      distDir,
      caps: { js: 500, css: 500 },
      baselines: { js: 400, css: 400 },
      logger: (msg) => logs.push(msg),
    });

    expect(result.ok).toBe(true);
    expect(result.failures).toHaveLength(0);
    expect(result.assets.map((a) => a.asset)).toEqual([
      '/assets/index-main.js',
      '/assets/stickers.js',
      '/assets/index-main.css',
    ]);
    expect(logs.join('\n')).toContain('Client Initial Payload Budget Report (gzip)');
    expect(logs.join('\n')).toContain('OK');
  });

  it('fails when initial JS exceeds its cap', () => {
    const html = `
      <script type="module" src="/assets/index-main.js"></script>
      <link rel="stylesheet" href="/assets/index-main.css">
    `;
    // Incompressible pseudo-random-ish content
    const noisyJs = Array.from({ length: 400 }, (_, i) => `const v${i}=${i * 7919};`).join('');
    const distDir = makeTempDist(html, {
      'assets/index-main.js': noisyJs,
      'assets/index-main.css': 'body{}',
    });

    const logs = [];
    const result = checkBundleBudget({
      distDir,
      caps: { js: 100, css: 500 },
      baselines: { js: 90, css: 400 },
      logger: (msg) => logs.push(msg),
    });

    expect(result.ok).toBe(false);
    expect(result.failures.map((f) => f.label)).toEqual(['Initial JS']);
    expect(logs.join('\n')).toContain('FAILED: Client initial payload exceeded budget:');
  });

  it('fails when initial CSS exceeds its cap', () => {
    const html = `
      <script type="module" src="/assets/index-main.js"></script>
      <link rel="stylesheet" href="/assets/index-main.css">
    `;
    const noisyCss = Array.from({ length: 100 }, (_, i) => `.c${i}{z-index:${i * 31};}`).join('');
    const distDir = makeTempDist(html, {
      'assets/index-main.js': 'console.log(1);',
      'assets/index-main.css': noisyCss,
    });

    const result = checkBundleBudget({
      distDir,
      caps: { js: 500, css: 50 },
      baselines: { js: 400, css: 45 },
      logger: null,
    });

    expect(result.ok).toBe(false);
    expect(result.failures.map((f) => f.label)).toEqual(['Initial CSS']);
  });

  it('throws a helpful error when dist/index.html is missing', () => {
    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-empty-dist-'));
    tempDirs.push(emptyDir);
    expect(() => checkBundleBudget({ distDir: emptyDir, logger: null })).toThrow(
      /Missing build output/
    );
  });

  it('formats a readable budget table', () => {
    const table = formatBudgetTable([
      {
        label: 'Initial JS',
        gzipBytes: 276009,
        baselineBytes: 276009,
        capBytes: 303610,
        status: 'OK',
      },
    ]);
    expect(table).toContain('Initial JS');
    expect(table).toContain('+27601 B');
    expect(table).toContain('OK');
  });
});
