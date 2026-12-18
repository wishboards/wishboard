import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  BASELINE_CEILINGS,
  checkE2eSeedBudget,
  countSeedLines,
  formatBudgetTable,
} from './check-e2e-seed-budget.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('check-e2e-seed-budget script', () => {
  const tempDirs = [];

  function createTempWorkspace(files) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-seed-budget-test-'));
    tempDirs.push(dir);
    for (const [relPath, content] of Object.entries(files)) {
      const fullPath = path.join(dir, ...relPath.split('/'));
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, content, 'utf8');
    }
    return dir;
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir && fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  describe('countSeedLines', () => {
    it('ignores provenance JSDoc headers, block comments, and single-line comments', () => {
      const source = `/**
 * Provenance header:
 * - Consumer-only (test-seed): uses seedProposal / harvestTestSignals / seedTestProposal.
 */
// Another comment mentioning seedProposal and test-seed
/* Inline block comment with harvestTestSignals */
import { test } from '@playwright/test';
`;
      expect(countSeedLines(source)).toBe(0);
    });

    it('counts all four seed patterns on code lines including URLs with http://', () => {
      const source = `
await seedProposal({ key: 'a' });
await seedTestProposal({ key: 'b' });
await harvestTestSignals(['c']);
await fetch('http://localhost:3000/api/admin/proposals/test-seed');
const x = 1; // trailing comment with seedProposal
await seedProposal({ key: 'd' }); // inline comment after real call
`;
      expect(countSeedLines(source)).toBe(5);
    });

    it('handles escaped quotes and multi-line template literals without breaking comment detection', () => {
      const source = `
const a = 'escaped \\' quote // not a comment';
const b = "escaped \\" quote /* not a block comment */";
const c = \`multi-line
/* still inside template */
\`;
await seedProposal({ a, b, c });
`;
      expect(countSeedLines(source)).toBe(1);
    });
  });

  describe('checkE2eSeedBudget', () => {
    it('passes when all files are at or below baseline ceilings', () => {
      const rootDir = createTempWorkspace({
        'tests/e2e/sample.spec.ts': 'await seedProposal({});\n',
        'tests/e2e/fixtures/db.ts': 'await harvestTestSignals([]);\nawait seedProposal({});\n',
        'tests/e2e/organic.spec.ts': '// clean spec\ntest("organic", async () => {});\n',
      });

      const logs = [];
      const result = checkE2eSeedBudget({
        rootDir,
        baselines: {
          'tests/e2e/sample.spec.ts': 2,
          'tests/e2e/fixtures/db.ts': 2,
        },
        exemptions: {},
        logger: (msg) => logs.push(msg),
      });

      expect(result.ok).toBe(true);
      expect(result.failures).toHaveLength(0);
      expect(result.totalCount).toBe(3);
      expect(result.totalBaseline).toBe(4);
      expect(logs.join('\n')).toContain('File');
      expect(logs.join('\n')).toContain('Status');
    });

    it('fails when a baselined file exceeds its ceiling without an exemption', () => {
      const rootDir = createTempWorkspace({
        'tests/e2e/sample.spec.ts': 'await seedProposal({});\nawait seedProposal({});\n',
      });

      const result = checkE2eSeedBudget({
        rootDir,
        baselines: { 'tests/e2e/sample.spec.ts': 1 },
        exemptions: {},
        logger: () => {},
      });

      expect(result.ok).toBe(false);
      expect(result.failures).toHaveLength(1);
      expect(result.failures[0]).toMatchObject({
        file: 'tests/e2e/sample.spec.ts',
        count: 2,
        baseline: 1,
        delta: 1,
        status: 'FAIL',
      });
    });

    it('fails when a new unbaselined spec or fixture introduces seed calls', () => {
      const rootDir = createTempWorkspace({
        'tests/e2e/new-feature.spec.ts': 'await harvestTestSignals(["x"]);\n',
      });

      const result = checkE2eSeedBudget({
        rootDir,
        baselines: {},
        exemptions: {},
        logger: () => {},
      });

      expect(result.ok).toBe(false);
      expect(result.failures).toHaveLength(1);
      expect(result.failures[0]).toMatchObject({
        file: 'tests/e2e/new-feature.spec.ts',
        count: 1,
        baseline: 0,
        delta: 1,
        status: 'FAIL',
      });
    });

    it('allows over-baseline usage only when a non-empty exemption reason is provided', () => {
      const rootDir = createTempWorkspace({
        'tests/e2e/sample.spec.ts': 'await seedProposal({});\nawait seedProposal({});\n',
      });

      const exemptResult = checkE2eSeedBudget({
        rootDir,
        baselines: { 'tests/e2e/sample.spec.ts': 1 },
        exemptions: { 'tests/e2e/sample.spec.ts': 'Temporary exemption for #999' },
        logger: () => {},
      });
      expect(exemptResult.ok).toBe(true);
      expect(exemptResult.results[0].status).toBe('EXEMPT');

      const blankExemptResult = checkE2eSeedBudget({
        rootDir,
        baselines: { 'tests/e2e/sample.spec.ts': 1 },
        exemptions: { 'tests/e2e/sample.spec.ts': '   ' },
        logger: () => {},
      });
      expect(blankExemptResult.ok).toBe(false);
      expect(blankExemptResult.results[0].status).toBe('FAIL');
    });

    it('passes against the real repository baseline and CLI entrypoint exits 0', () => {
      expect(Object.keys(BASELINE_CEILINGS)).toHaveLength(5);
      const scriptPath = path.resolve(__dirname, 'check-e2e-seed-budget.js');
      const stdout = execSync(`node "${scriptPath}"`, { stdio: 'pipe' }).toString();
      expect(stdout).toContain('E2E Test-Seed Budget Report');
      expect(stdout).toContain('tests/e2e/adr-0013-harvester-governance.spec.ts');
    });

    it('backfills missing baselined files as 0 and logs EXEMPT and FAIL details', () => {
      const rootDir = createTempWorkspace({
        'tests/e2e/exempt.spec.ts': 'await seedProposal({});\nawait seedProposal({});\n',
        'tests/e2e/over.spec.ts': 'await seedProposal({});\nawait seedProposal({});\n',
      });

      const logs = [];
      const result = checkE2eSeedBudget({
        rootDir,
        baselines: {
          'tests/e2e/exempt.spec.ts': 1,
          'tests/e2e/over.spec.ts': 1,
          'tests/e2e/missing.spec.ts': 4,
        },
        exemptions: {
          'tests/e2e/exempt.spec.ts': 'Tracked in #999',
        },
        logger: (msg) => logs.push(msg),
      });

      expect(result.ok).toBe(false);
      expect(result.results.find((r) => r.file === 'tests/e2e/missing.spec.ts')).toMatchObject({
        count: 0,
        baseline: 4,
        delta: -4,
        status: 'OK',
      });
      const output = logs.join('\n');
      expect(output).toContain('EXEMPT: tests/e2e/exempt.spec.ts (+1) — Tracked in #999');
      expect(output).toContain('FAILED: 1 file(s) exceeded test-seed budget without an exemption:');
      expect(output).toContain('tests/e2e/over.spec.ts: count 2 > baseline 1 (+1)');
    });
  });

  describe('formatBudgetTable', () => {
    it('formats columns with File, Count, Baseline, Delta, and Status', () => {
      const table = formatBudgetTable([
        { file: 'tests/e2e/a.spec.ts', count: 3, baseline: 5, delta: -2, status: 'OK' },
      ]);
      expect(table).toContain('File');
      expect(table).toContain('Count');
      expect(table).toContain('Baseline');
      expect(table).toContain('Delta');
      expect(table).toContain('Status');
      expect(table).toContain('-2');
    });
  });
});
