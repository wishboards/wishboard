import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DIST_DIR = path.resolve(__dirname, '..', 'dist');

/**
 * Initial-load gzipped payload baselines (bytes) measured from `vite build` (#750).
 */
export const BASELINES = {
  js: 276009,
  css: 10568,
};

/**
 * Maximum allowed initial-load gzipped payload sizes (baseline + 10% headroom).
 * Lazy-loaded chunks (e.g., WishScanner / OpenCV) are excluded because they are
 * not referenced in `dist/index.html`.
 */
export const BUDGET_CAPS = {
  js: Math.ceil(BASELINES.js * 1.1), // 303,610 B
  css: Math.ceil(BASELINES.css * 1.1), // 11,625 B
};

/**
 * Extracts initial-load `/assets/...` JS and CSS paths from `dist/index.html`.
 * Matches `<script type="module" ... src="/assets/...">`,
 * `<link rel="modulepreload" ... href="/assets/...">`, and
 * `<link rel="stylesheet" ... href="/assets/...">`.
 *
 * @param {string} html
 * @returns {{ js: string[], css: string[] }}
 */
export function parseEntryAssets(html) {
  const jsSet = new Set();
  const cssSet = new Set();

  const scriptRegex = /<script\b([^>]*)>/gi;
  for (const match of html.matchAll(scriptRegex)) {
    const attrs = match[1];
    if (!/\btype\s*=\s*["']module["']/i.test(attrs)) continue;
    const srcMatch = /\bsrc\s*=\s*["'](\/assets\/[^"']+)["']/i.exec(attrs);
    if (srcMatch) {
      jsSet.add(srcMatch[1]);
    }
  }

  const linkRegex = /<link\b([^>]*)>/gi;
  for (const match of html.matchAll(linkRegex)) {
    const attrs = match[1];
    const relMatch = /\brel\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (!relMatch) continue;
    const rel = relMatch[1].toLowerCase();
    const hrefMatch = /\bhref\s*=\s*["'](\/assets\/[^"']+)["']/i.exec(attrs);
    if (!hrefMatch) continue;

    if (rel === 'modulepreload') {
      jsSet.add(hrefMatch[1]);
    } else if (rel === 'stylesheet') {
      cssSet.add(hrefMatch[1]);
    }
  }

  return {
    js: [...jsSet],
    css: [...cssSet],
  };
}

/**
 * Measures raw and gzipped byte sizes for a single asset file.
 *
 * @param {string} filePath
 * @returns {{ rawBytes: number, gzipBytes: number }}
 */
export function measureFileBytes(filePath) {
  const buf = fs.readFileSync(filePath);
  return {
    rawBytes: buf.length,
    gzipBytes: zlib.gzipSync(buf).length,
  };
}

/**
 * Formats a summary table for initial-load payload budget results.
 *
 * @param {Array<{ label: string, gzipBytes: number, capBytes: number, baselineBytes: number, status: string }>} rows
 * @returns {string}
 */
export function formatBudgetTable(rows) {
  const header = ['Category', 'Gzip (B)', 'Baseline (B)', 'Cap (B)', 'Headroom', 'Status'];
  const stringRows = rows.map((r) => {
    const remaining = r.capBytes - r.gzipBytes;
    const headroom = remaining >= 0 ? `+${remaining} B` : `${remaining} B`;
    return [
      r.label,
      String(r.gzipBytes),
      String(r.baselineBytes),
      String(r.capBytes),
      headroom,
      r.status,
    ];
  });

  const widths = header.map((col, idx) =>
    Math.max(col.length, ...stringRows.map((row) => row[idx].length))
  );

  const formatRow = (cols) => cols.map((col, idx) => col.padEnd(widths[idx])).join(' | ');
  const separator = widths.map((w) => '-'.repeat(w)).join('-+-');

  return [formatRow(header), separator, ...stringRows.map(formatRow)].join('\n');
}

/**
 * Checks initial-load JS and CSS gzipped payload sizes against `caps`.
 *
 * @param {{
 *   distDir?: string,
 *   caps?: { js: number, css: number },
 *   baselines?: { js: number, css: number },
 *   logger?: ((msg: string) => void) | null
 * }} [options]
 */
export function checkBundleBudget({
  distDir = DEFAULT_DIST_DIR,
  caps = BUDGET_CAPS,
  baselines = BASELINES,
  logger = console.log,
} = {}) {
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Missing build output: ${indexPath}. Run "npm run build" first.`);
  }

  const html = fs.readFileSync(indexPath, 'utf8');
  const entryAssets = parseEntryAssets(html);

  if (entryAssets.js.length === 0 && entryAssets.css.length === 0) {
    throw new Error(`No initial /assets/ JS or CSS entries found in ${indexPath}.`);
  }

  const assets = [];
  let jsBytes = 0;
  let cssBytes = 0;

  for (const relAsset of entryAssets.js) {
    const assetPath = path.join(distDir, ...relAsset.replace(/^\//, '').split('/'));
    const { rawBytes, gzipBytes } = measureFileBytes(assetPath);
    jsBytes += gzipBytes;
    assets.push({ type: 'js', asset: relAsset, rawBytes, gzipBytes });
  }

  for (const relAsset of entryAssets.css) {
    const assetPath = path.join(distDir, ...relAsset.replace(/^\//, '').split('/'));
    const { rawBytes, gzipBytes } = measureFileBytes(assetPath);
    cssBytes += gzipBytes;
    assets.push({ type: 'css', asset: relAsset, rawBytes, gzipBytes });
  }

  const rows = [
    {
      label: 'Initial JS',
      gzipBytes: jsBytes,
      baselineBytes: baselines.js,
      capBytes: caps.js,
      status: jsBytes <= caps.js ? 'OK' : 'FAIL',
    },
    {
      label: 'Initial CSS',
      gzipBytes: cssBytes,
      baselineBytes: baselines.css,
      capBytes: caps.css,
      status: cssBytes <= caps.css ? 'OK' : 'FAIL',
    },
  ];

  const failures = rows.filter((r) => r.status === 'FAIL');
  const ok = failures.length === 0;

  if (logger) {
    logger('Client Initial Payload Budget Report (gzip)');
    logger(formatBudgetTable(rows));
    logger('\nIncluded entry assets:');
    for (const item of assets) {
      logger(
        `  [${item.type.toUpperCase()}] ${item.asset} — ${item.gzipBytes} B gzip (${item.rawBytes} B raw)`
      );
    }
    if (!ok) {
      logger('\nFAILED: Client initial payload exceeded budget:');
      for (const f of failures) {
        logger(
          `  - ${f.label}: ${f.gzipBytes} B > cap ${f.capBytes} B (+${f.gzipBytes - f.capBytes} B)`
        );
      }
    }
  }

  return {
    ok,
    jsBytes,
    cssBytes,
    jsCap: caps.js,
    cssCap: caps.css,
    assets,
    rows,
    failures,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  try {
    const result = checkBundleBudget();
    if (!result.ok) {
      process.exit(1);
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
