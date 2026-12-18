import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..');

export const SEED_PATTERN = /test-seed|seedProposal|seedTestProposal|harvestTestSignals/;

/**
 * Per-file non-comment line ceilings for E2E test-seed / harvester backdoor calls.
 * Established from the ADR-0013 follow-through audit (#727).
 * Do NOT raise these ceilings without an explicit exemption or architectural review.
 */
export const BASELINE_CEILINGS = {
  'tests/e2e/adr-0013-harvester-governance.spec.ts': 32,
  'tests/e2e/adr-0013-cross-feature.spec.ts': 8,
  'tests/e2e/adr-0013-scenarios.spec.ts': 5,
  'tests/e2e/adr-0013-sticker-matching-export-docs.spec.ts': 3,
  'tests/e2e/fixtures/taxonomyDb.ts': 7,
};

/**
 * Optional documented exemptions for files temporarily exceeding baseline.
 * Keys must be POSIX relative paths from repo root; values must be non-empty reason strings.
 */
export const EXEMPTIONS = {};

const QUOTE_CHARS = new Set(["'", '"', '`']);

function advanceBlockComment(ch, next, state) {
  if (ch === '*' && next === '/') {
    state.inBlockComment = false;
    return 1;
  }
  return 0;
}

function advanceInQuote(line, index, state) {
  const ch = line[index];
  if (ch === '\\' && index + 1 < line.length) {
    return { text: ch + line[index + 1], nextIndex: index + 1 };
  }
  if (ch === state.quote) {
    state.quote = null;
  }
  return { text: ch, nextIndex: index };
}

function advanceCodeChar(ch, next, state) {
  if (ch === '/' && next === '/') {
    return { done: true, skip: 0, text: '' };
  }
  if (ch === '/' && next === '*') {
    state.inBlockComment = true;
    return { done: false, skip: 1, text: '' };
  }
  if (QUOTE_CHARS.has(ch)) {
    state.quote = ch;
  }
  return { done: false, skip: 0, text: ch };
}

function stripCommentsFromLine(line, state) {
  if (state.quote !== '`') {
    state.quote = null;
  }
  let code = '';

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];

    if (state.inBlockComment) {
      i += advanceBlockComment(ch, next, state);
      continue;
    }

    if (state.quote) {
      const step = advanceInQuote(line, i, state);
      code += step.text;
      i = step.nextIndex;
      continue;
    }

    const step = advanceCodeChar(ch, next, state);
    if (step.done) {
      break;
    }
    code += step.text;
    i += step.skip;
  }

  return code;
}

/**
 * Counts non-comment lines in `source` that match `SEED_PATTERN`.
 * Header/provenance comments and inline `//` or `/* ... * /` comments are ignored.
 *
 * @param {string} source
 * @returns {number}
 */
export function countSeedLines(source) {
  const lines = source.split(/\r?\n/);
  const state = { inBlockComment: false, quote: null };
  let count = 0;

  for (const line of lines) {
    const code = stripCommentsFromLine(line, state);
    if (SEED_PATTERN.test(code)) {
      count++;
    }
  }

  return count;
}

/**
 * Recursively collects `tests/e2e/** /*.spec.ts` and `tests/e2e/fixtures/**` files.
 *
 * @param {string} rootDir
 * @returns {string[]} Sorted POSIX relative paths from `rootDir`.
 */
export function collectTargetFiles(rootDir = DEFAULT_ROOT_DIR) {
  const e2eDir = path.join(rootDir, 'tests', 'e2e');
  if (!fs.existsSync(e2eDir)) {
    return [];
  }

  const fixturesDir = path.join(e2eDir, 'fixtures');
  const results = [];

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile()) {
        continue;
      }
      const inFixtures =
        fullPath === fixturesDir || fullPath.startsWith(`${fixturesDir}${path.sep}`);
      if (inFixtures || entry.name.endsWith('.spec.ts')) {
        const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
        results.push(rel);
      }
    }
  }

  walk(e2eDir);
  results.sort((a, b) => a.localeCompare(b));
  return results;
}

/**
 * Formats the per-file budget summary table.
 *
 * @param {Array<{ file: string, count: number, baseline: number, delta: number, status: string }>} rows
 * @returns {string}
 */
export function formatBudgetTable(rows) {
  const headers = ['File', 'Count', 'Baseline', 'Delta', 'Status'];
  const stringRows = rows.map((r) => [
    r.file,
    String(r.count),
    String(r.baseline),
    r.delta > 0 ? `+${r.delta}` : String(r.delta),
    r.status,
  ]);

  const widths = headers.map((h, idx) =>
    Math.max(h.length, ...stringRows.map((row) => row[idx].length))
  );

  const formatRow = (cols) =>
    cols
      .map((col, idx) =>
        idx === 0 || idx === 4 ? col.padEnd(widths[idx]) : col.padStart(widths[idx])
      )
      .join(' | ');

  const separator = widths.map((w) => '-'.repeat(w)).join('-|-');
  return [formatRow(headers), separator, ...stringRows.map(formatRow)].join('\n');
}

function getExemptionReason(exemptions, relPath) {
  if (!Object.hasOwn(exemptions, relPath)) {
    return '';
  }
  const value = exemptions[relPath];
  return typeof value === 'string' ? value.trim() : '';
}

function evaluateTargetFile(relPath, { rootDir, baselines, exemptions }) {
  const fullPath = path.join(rootDir, ...relPath.split('/'));
  const source = fs.readFileSync(fullPath, 'utf8');
  const count = countSeedLines(source);
  const hasBaseline = Object.hasOwn(baselines, relPath);
  const baseline = hasBaseline ? baselines[relPath] : 0;

  if (!hasBaseline && count === 0) {
    return null;
  }

  const delta = count - baseline;
  const exemptionReason = getExemptionReason(exemptions, relPath);
  let status = 'OK';
  if (delta > 0) {
    status = exemptionReason ? 'EXEMPT' : 'FAIL';
  }

  return {
    file: relPath,
    count,
    baseline,
    delta,
    status,
    ...(exemptionReason ? { exemptionReason } : {}),
  };
}

function logBudgetReport({ allRows, failures, totalCount, totalBaseline, ok }, logger) {
  logger('E2E Test-Seed Budget Report');
  logger(formatBudgetTable(allRows));
  logger(`\nTotal: ${totalCount} / ${totalBaseline} baseline (${allRows.length} tracked files)`);

  for (const row of allRows) {
    if (row.status === 'EXEMPT' && row.exemptionReason) {
      logger(`EXEMPT: ${row.file} (+${row.delta}) — ${row.exemptionReason}`);
    }
  }

  if (!ok) {
    logger(`\nFAILED: ${failures.length} file(s) exceeded test-seed budget without an exemption:`);
    for (const f of failures) {
      logger(`  - ${f.file}: count ${f.count} > baseline ${f.baseline} (+${f.delta})`);
    }
  }
}

/**
 * Checks E2E test-seed / harvester backdoor usage against per-file baseline ceilings.
 *
 * @param {object} [options]
 * @param {string} [options.rootDir]
 * @param {Record<string, number>} [options.baselines]
 * @param {Record<string, string>} [options.exemptions]
 * @param {(msg: string) => void} [options.logger]
 * @returns {{
 *   ok: boolean,
 *   totalCount: number,
 *   totalBaseline: number,
 *   results: Array<{ file: string, count: number, baseline: number, delta: number, status: string, exemptionReason?: string }>,
 *   failures: Array<{ file: string, count: number, baseline: number, delta: number, status: string }>
 * }}
 */
export function checkE2eSeedBudget(options = {}) {
  const {
    rootDir = DEFAULT_ROOT_DIR,
    baselines = BASELINE_CEILINGS,
    exemptions = EXEMPTIONS,
    logger = console.log,
  } = options;

  const targetFiles = collectTargetFiles(rootDir);
  const seen = new Set(targetFiles);
  const allRows = [];

  for (const relPath of targetFiles) {
    const row = evaluateTargetFile(relPath, { rootDir, baselines, exemptions });
    if (row) {
      allRows.push(row);
    }
  }

  for (const [relPath, baseline] of Object.entries(baselines)) {
    if (!seen.has(relPath)) {
      allRows.push({
        file: relPath,
        count: 0,
        baseline,
        delta: -baseline,
        status: 'OK',
      });
    }
  }

  allRows.sort((a, b) => a.file.localeCompare(b.file));

  const failures = allRows.filter((r) => r.status === 'FAIL');
  const totalCount = allRows.reduce((sum, r) => sum + r.count, 0);
  const totalBaseline = allRows.reduce((sum, r) => sum + r.baseline, 0);
  const ok = failures.length === 0;

  if (logger) {
    logBudgetReport({ allRows, failures, totalCount, totalBaseline, ok }, logger);
  }

  return { ok, totalCount, totalBaseline, results: allRows, failures };
}

if (process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = checkE2eSeedBudget();
  if (!result.ok) {
    process.exit(1);
  }
}
