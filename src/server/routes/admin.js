import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db, { mapArg } from '../db.js';
import { requireAdmin } from '../auth.js';
import { generateDemoData } from '../demoSeeder.js';
import logger, { stringifyIfNotEmpty } from '../logger.js';
import { emitWishDeleted, emitBrandingUpdated } from '../socket.js';
import { getEventProfile, setProfileOverride, clearProfileOverrides } from '../configManager.js';
import { reloadRules } from '../rulesManager.js';
import { getMergedBranding, updateBranding, resetBranding } from '../brandingManager.js';
import { createUploadMiddleware, processUploadedImage } from '../utils/imageStorage.js';
import { sanitizeSvg, sanitizeStickerImageSrc } from '../../shared/svgSanitizer.js';
import {
  listProposals,
  updateProposalPayload,
  convertProposalToRule,
  approveProposal,
  mapProposalAsAlias,
  dismissProposal,
  seedTestProposal,
  clearTestProposals,
  ProposalValidationError,
} from '../proposalsManager.js';
import { matchOrSynthesizeSticker, synthesizeGeometricSvg } from '../stickerMatcher.js';
import { exportTaxonomyBundle } from '../taxonomyExporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Admin responses reflect live, privileged state — never let a browser or proxy
// cache them (e.g. serving a stale 403 after a session is fixed, or stale data
// after a mutation). CloudFront already bypasses /api/*, this covers the rest.
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const checkResult = (result, res, entityName) => {
  if (result.changes === 0) {
    return res.status(404).json({ error: `${entityName} not found.` });
  }
  res.json({ success: true });
};

router.get('/flags', requireAdmin, async (req, res) => {
  const rows = await db
    .prepare(
      'SELECT id, content, flagged, created_at, user_id FROM wishes WHERE flagged > 0 ORDER BY flagged DESC'
    )
    .all();
  res.json(rows);
});

router.post('/wishes/:id/remove', requireAdmin, async (req, res) => {
  const result = await db.prepare('DELETE FROM wishes WHERE id = ?').run(req.params.id);
  logger.info('Admin removed wish', { admin_user_id: req.user.id, wish_id: req.params.id });
  if (result.changes > 0) {
    emitWishDeleted(req.params.id);
  }
  checkResult(result, res, 'Wish');
});

router.post('/wishes/:id/clear-flag', requireAdmin, async (req, res) => {
  const result = await db.prepare('UPDATE wishes SET flagged = 0 WHERE id = ?').run(req.params.id);
  logger.info('Admin cleared flag for wish', {
    admin_user_id: req.user.id,
    wish_id: req.params.id,
  });
  checkResult(result, res, 'Wish');
});

router.post('/wishes/clear-all-flags', requireAdmin, async (req, res) => {
  await db.prepare('UPDATE wishes SET flagged = 0').run();
  logger.info('Admin cleared all flags', { admin_user_id: req.user.id });
  res.json({ success: true });
});

router.post('/users/:username/reset-password', requireAdmin, async (req, res, next) => {
  try {
    const { username } = req.params;
    let passphrase = req.body?.passphrase;

    const user = await db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const id = user.id;

    if (!passphrase) {
      const { generatePassphrase } = await import('../../client/src/passphrase.js');
      passphrase = generatePassphrase();
    }

    const { createSalt, hashPassphrase } = await import('../auth.js');
    const salt = createSalt();
    const hash = await hashPassphrase(passphrase, salt);

    await db
      .prepare('UPDATE users SET passphrase_hash = ?, passphrase_salt = ? WHERE id = ?')
      .run(hash, salt, id);
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);

    logger.info('Admin reset user passphrase', { admin_user_id: req.user.id, target_user_id: id });
    res.json({ success: true, new_passphrase: passphrase });
  } catch (error) {
    next(error);
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  const users = await db
    .prepare('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC')
    .all();
  res.json(users);
});

router.post('/users/:id/role', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role || !['user', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Role must be user or admin.' });
  }

  const result = await db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  logger.info('Admin updated user role', {
    admin_user_id: req.user.id,
    target_user_id: id,
    new_role: role,
  });
  checkResult(result, res, 'User');
});

router.get('/users/:id/delete-preview', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const wishesCount = (
    await db.prepare('SELECT COUNT(*) as count FROM wishes WHERE user_id = ?').get(id)
  ).count;
  const wishmailsCount = (
    await db
      .prepare(
        'SELECT COUNT(*) as count FROM wishmails WHERE wish_id IN (SELECT id FROM wishes WHERE user_id = ?)'
      )
      .get(id)
  ).count;
  res.json({ wishesCount, wishmailsCount });
});

router.post('/users/:id/delete', requireAdmin, async (req, res) => {
  const { id } = req.params;

  // Never delete the account you're signed in as: it also deletes your own
  // session below, orphaning your token — you'd keep seeing the admin UI while
  // every request 401s. Delete a different admin, or use the self-service
  // account-deletion flow (which guards against removing the last admin).
  if (id === req.user.id) {
    return res.status(409).json({ error: "You can't delete the account you're signed in as." });
  }

  await db
    .prepare('DELETE FROM wishmails WHERE wish_id IN (SELECT id FROM wishes WHERE user_id = ?)')
    .run(id);
  await db.prepare('DELETE FROM wishes WHERE user_id = ?').run(id);
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  const result = await db.prepare('DELETE FROM users WHERE id = ?').run(id);
  logger.info('Admin deleted user', { admin_user_id: req.user.id, target_user_id: id });
  checkResult(result, res, 'User');
});

// POST /api/admin/reset-demo
// Protected by await requireAdmin so only the 'admin' account can trigger it
router.post('/reset-demo', requireAdmin, async (req, res) => {
  if (
    process.env.NODE_ENV === 'production' &&
    req.query.force !== 'true' &&
    req.body?.force !== true
  ) {
    return res.status(403).json({
      error: 'Demo reset is disabled in production unless force is explicitly requested.',
    });
  }

  try {
    const stats = await generateDemoData();
    res.status(200).json({
      message: 'Demo environment successfully seeded.',
      stats,
    });
  } catch (error) {
    console.error('Failed to seed demo data:', error);
    res.status(500).json({ error: 'Internal Server Error during seeding' });
  }
});

// POST /api/admin/reset-rules
// Clears and re-seeds the matching rules table with bundled defaults.
// Protected by requireAdmin; force-gated in production to prevent accidental resets.
router.post('/reset-rules', requireAdmin, async (req, res) => {
  if (
    process.env.NODE_ENV === 'production' &&
    req.query.force !== 'true' &&
    req.body?.force !== true
  ) {
    return res.status(403).json({
      error: 'Matching rules reset is disabled in production unless force is explicitly requested.',
    });
  }

  try {
    // Clear existing rules
    await db.prepare('DELETE FROM rules').run();

    // Re-seed default rules from profile
    const profileRules = getEventProfile().rules;

    const stmts = profileRules.map((rule) => {
      return {
        sql: `INSERT INTO rules (id, rule_type, trigger_attribute, trigger_value, context_attribute, context_value, target_attribute, target_value)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          rule.id,
          rule.rule_type,
          rule.trigger_attribute,
          rule.trigger_value,
          rule.context_attribute,
          rule.context_value,
          rule.target_attribute,
          rule.target_value,
        ].map((a) => mapArg(a)),
      };
    });

    const BATCH_SIZE = 1000;
    for (let i = 0; i < stmts.length; i += BATCH_SIZE) {
      const batch = stmts.slice(i, i + BATCH_SIZE);
      await db.batch(batch, 'write'); // NOSONAR
    }

    // Synchronize the memory cache
    await reloadRules();

    logger.info('Admin reset matching rules to defaults', {
      admin_user_id: req.user.id,
      rules_count: profileRules.length,
    });
    res.status(200).json({
      message: 'Matching rules successfully reset to defaults.',
      rules_count: profileRules.length,
    });
  } catch (error) {
    logger.error('Failed to reset rules:', { error: error.message, admin_user_id: req.user.id });
    res.status(500).json({ error: 'Internal Server Error during rules reset' });
  }
});

// GET /api/admin/logs
router.get('/logs', requireAdmin, async (req, res) => {
  // Prevent CloudFront and browsers from caching log responses
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.set('Pragma', 'no-cache');
  const isLambda = !!process.env.AWS_LAMBDA_FUNCTION_NAME;

  // In serverless mode, pull recent logs from CloudWatch Logs
  if (isLambda) {
    try {
      const { CloudWatchLogsClient, FilterLogEventsCommand } =
        await import('@aws-sdk/client-cloudwatch-logs');
      const region = process.env.AWS_REGION || 'us-east-1';
      const client = new CloudWatchLogsClient({ region });
      const apiLogGroupName = `/aws/lambda/${process.env.AWS_LAMBDA_FUNCTION_NAME}`;
      const wsFunctionName = process.env.AWS_LAMBDA_FUNCTION_NAME.replace(
        /-express-api$/,
        '-websocket-mgr'
      );
      const wsLogGroupName = `/aws/lambda/${wsFunctionName}`;
      const startTime = Date.now() - 60 * 60 * 1000; // last hour

      // Helper to fetch logs for a specific log group
      const fetchGroupLogs = async (logGroupName) => {
        const command = new FilterLogEventsCommand({
          logGroupName,
          startTime,
          limit: 300,
        });
        const response = await client.send(command);
        return response.events ?? [];
      };

      // Fetch both in parallel
      const [apiEvents, wsEvents] = await Promise.all([
        fetchGroupLogs(apiLogGroupName).catch((err) => {
          logger.error(`Error querying log group ${apiLogGroupName}:`, { error: err.message });
          return [];
        }),
        fetchGroupLogs(wsLogGroupName).catch((err) => {
          logger.error(`Error querying log group ${wsLogGroupName}:`, { error: err.message });
          return [];
        }),
      ]);

      // Tag and combine events
      const taggedEvents = [
        ...apiEvents.map((e) => ({ ...e, group: 'api' })),
        ...wsEvents.map((e) => ({ ...e, group: 'ws' })),
      ];

      // Sort chronologically
      taggedEvents.sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));

      // Limit combined output
      const finalEvents = taggedEvents.slice(-500);

      // Strip Lambda START/END/REPORT lines; keep application log lines only
      const lines = finalEvents
        .map((e) => {
          const prefix = e.group === 'ws' ? '[WS] ' : '';
          return prefix + e.message?.trim();
        })
        .filter(
          (m) => m && !m.startsWith('START ') && !m.startsWith('END ') && !m.startsWith('REPORT ')
        )
        .join('\n');

      return res.json({
        logs: lines || 'No log entries found in the last hour.',
        source: 'cloudwatch',
        fetchedAt: new Date().toISOString(),
      });
    } catch (error) {
      logger.error('Failed to read CloudWatch logs:', { error: error.message });
      return res.status(500).json({ error: `Failed to read CloudWatch logs: ${error.message}` });
    }
  }

  // Local mode: read from filesystem log files
  const logsDir = path.join(__dirname, '../../../data/logs');
  try {
    if (!fs.existsSync(logsDir)) {
      return res.json({ logs: 'Logs directory not found.' });
    }
    const files = fs.readdirSync(logsDir).filter((f) => f.endsWith('.log'));
    if (!files.length) {
      return res.json({ logs: 'No logs found.' });
    }

    files.sort(
      (a, b) =>
        fs.statSync(path.join(logsDir, b)).mtimeMs - fs.statSync(path.join(logsDir, a)).mtimeMs
    );
    const newestFile = files[0];

    const content = fs.readFileSync(path.join(logsDir, newestFile), 'utf-8');
    const rawLines = content.split('\n').filter(Boolean);
    const formattedLines = rawLines.map((line) => {
      try {
        const parsed = JSON.parse(line);
        const { timestamp, level, message, ...meta } = parsed;
        const metaStr = stringifyIfNotEmpty(meta);
        return `[${timestamp || ''}] ${level || ''}: ${message || ''}${metaStr ? ' ' + metaStr : ''}`;
      } catch {
        return line;
      }
    });

    const lastLines = formattedLines.slice(-500).join('\n');
    res.json({ logs: lastLines, fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error('Failed to read logs:', error);
    res.status(500).json({ error: 'Failed to read logs' });
  }
});

router.get('/config', requireAdmin, async (req, res) => {
  const config = getEventProfile();
  res.json({
    isProduction: process.env.NODE_ENV === 'production',
    hasDemoSeeds: config.demo_seeds != null,
  });
});

router.get('/branding', requireAdmin, async (req, res) => {
  const branding = await getMergedBranding();
  res.json(branding);
});

router.put('/branding', requireAdmin, async (req, res) => {
  const updated = await updateBranding(req.body);
  emitBrandingUpdated(updated);
  logger.info('Admin updated branding', { admin_user_id: req.user.id });
  res.json({ success: true, branding: updated });
});

router.delete('/branding', requireAdmin, async (req, res) => {
  const reset = await resetBranding();
  emitBrandingUpdated(reset);
  logger.info('Admin reset branding to profile defaults', { admin_user_id: req.user.id });
  res.json({ success: true, branding: reset });
});

const brandingUpload = createUploadMiddleware('branding');

router.post('/branding/upload', requireAdmin, brandingUpload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded.' });
  }
  const processed = await processUploadedImage(req.file);
  if (processed.error) {
    return res.status(500).json({ error: processed.error });
  }
  res.json({
    success: true,
    url: processed.url,
    filename: processed.filename,
  });
});

// ── Taxonomy Governance Queue ─────────────────────────────────────────────────

const handleProposalError = (err, res) => {
  if (err instanceof ProposalValidationError) {
    return res.status(err.status).json({
      error: err.message,
      errors: err.errors,
      warnings: err.warnings,
    });
  }
  throw err;
};

router.get('/proposals', requireAdmin, async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
  const minQuorum = req.query.minQuorum !== undefined ? Number(req.query.minQuorum) : undefined;
  const includeBelowQuorum =
    req.query.includeBelowQuorum === 'true' || req.query.includeBelowQuorum === '1';

  const result = await listProposals({
    status,
    ...(Number.isFinite(minQuorum) ? { minQuorum } : {}),
    includeBelowQuorum,
  });
  res.json(result);
});

router.patch('/proposals/:id', requireAdmin, async (req, res) => {
  try {
    const payload =
      req.body && typeof req.body === 'object' && 'payload' in req.body
        ? req.body.payload
        : req.body;
    const updated = await updateProposalPayload(req.params.id, payload);
    if (!updated) {
      return res.status(404).json({ error: 'Proposal not found.' });
    }
    logger.info('Admin updated proposal payload', {
      admin_user_id: req.user.id,
      proposal_id: updated.id,
    });
    res.json({ success: true, proposal: updated });
  } catch (err) {
    return handleProposalError(err, res);
  }
});

router.post('/proposals/:id/convert', requireAdmin, async (req, res) => {
  try {
    const payload =
      req.body && typeof req.body === 'object' && 'payload' in req.body
        ? req.body.payload
        : req.body;
    const converted = await convertProposalToRule(req.params.id, payload);
    if (!converted) {
      return res.status(404).json({ error: 'Proposal not found.' });
    }
    logger.info('Admin converted taxonomy proposal to rule', {
      admin_user_id: req.user.id,
      proposal_id: converted.id,
    });
    res.json({ success: true, proposal: converted });
  } catch (err) {
    return handleProposalError(err, res);
  }
});

router.post('/proposals/:id/approve', requireAdmin, async (req, res) => {
  try {
    const result = await approveProposal(req.params.id, {
      payloadOverride: req.body?.payloadOverride,
      sticker: req.body?.sticker,
    });
    if (!result) {
      return res.status(404).json({ error: 'Proposal not found.' });
    }
    logger.info('Admin approved taxonomy proposal', {
      admin_user_id: req.user.id,
      proposal_id: result.proposal.id,
      proposal_type: result.proposal.proposal_type,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    return handleProposalError(err, res);
  }
});

router.post('/proposals/:id/alias', requireAdmin, async (req, res) => {
  try {
    const result = await mapProposalAsAlias(req.params.id, req.body ?? {});
    if (!result) {
      return res.status(404).json({ error: 'Proposal not found.' });
    }
    logger.info('Admin mapped taxonomy proposal as alias rule', {
      admin_user_id: req.user.id,
      proposal_id: result.proposal.id,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    return handleProposalError(err, res);
  }
});

router.post('/proposals/:id/dismiss', requireAdmin, async (req, res) => {
  const dismissed = await dismissProposal(req.params.id);
  if (!dismissed) {
    return res.status(404).json({ error: 'Proposal not found.' });
  }
  logger.info('Admin dismissed taxonomy proposal', {
    admin_user_id: req.user.id,
    proposal_id: dismissed.id,
  });
  res.json({ success: true, proposal: dismissed });
});

// ── Sticker Matching & Taxonomy Export ────────────────────────────────────────

router.post('/stickers/match', requireAdmin, (req, res) => {
  const { label, tag, category } = req.body ?? {};
  const result = matchOrSynthesizeSticker({ label, tag, category });
  res.json(result);
});

router.post('/stickers/synthesize', requireAdmin, (req, res) => {
  const { label, tag, category } = req.body ?? {};
  const svg = synthesizeGeometricSvg({ label, tag, category });
  res.json({
    svg,
    license: 'CC0-1.0',
    sticker: { type: 'svg', svg },
  });
});

router.get('/taxonomy/export', requireAdmin, async (req, res, next) => {
  try {
    const overridesOnly = req.query.overridesOnly === 'true' || req.query.overridesOnly === '1';
    const bundle = await exportTaxonomyBundle({ overridesOnly });
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

router.post('/proposals/test-seed', requireAdmin, async (req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    return res.status(404).json({ error: 'Not found.' });
  }
  try {
    const proposal = await seedTestProposal(req.body ?? {});
    res.json({ proposal });
  } catch (err) {
    try {
      handleProposalError(err, res);
    } catch (unhandled) {
      next(unhandled);
    }
  }
});

router.delete('/proposals/test-seed', requireAdmin, async (req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    return res.status(404).json({ error: 'Not found.' });
  }
  try {
    const keys = Array.isArray(req.body?.normalizedKeys) ? req.body.normalizedKeys : [];
    await clearTestProposals(keys);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ── Profile Overrides (DB-over-YAML) ─────────────────────────────────────────

const DISALLOWED_OVERRIDE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (val) => Boolean(val) && typeof val === 'object' && !Array.isArray(val);

const validateSingleCategoryOverride = (cat) => {
  if (!isPlainObject(cat) || typeof cat.id !== 'string' || !cat.id.trim()) {
    return { error: 'Each category override must have a non-empty string id.' };
  }
  const id = cat.id.trim();
  if (DISALLOWED_OVERRIDE_KEYS.has(id)) {
    return { error: `Invalid category id: ${id}` };
  }
  if (cat.label !== undefined && typeof cat.label !== 'string') {
    return { error: `Category "${id}" label must be a string.` };
  }
  if (cat.type !== undefined && typeof cat.type !== 'string') {
    return { error: `Category "${id}" type must be a string.` };
  }
  if (
    cat.suggestions !== undefined &&
    (!Array.isArray(cat.suggestions) || cat.suggestions.some((s) => typeof s !== 'string'))
  ) {
    return { error: `Category "${id}" suggestions must be an array of strings.` };
  }
  return {
    value: {
      id,
      ...(cat.label !== undefined ? { label: cat.label } : {}),
      ...(cat.type !== undefined ? { type: cat.type } : {}),
      ...(cat.suggestions !== undefined ? { suggestions: cat.suggestions } : {}),
    },
  };
};

const validateCategoriesOverride = (categories) => {
  if (!Array.isArray(categories)) {
    return { error: 'categories must be an array of { id, label?, type?, suggestions? }.' };
  }
  const normalized = [];
  for (const cat of categories) {
    const result = validateSingleCategoryOverride(cat);
    if (result.error) return result;
    normalized.push(result.value);
  }
  return { value: normalized };
};

const validateSuggestionsOverride = (suggestions) => {
  if (!isPlainObject(suggestions)) {
    return { error: 'suggestions must be a record mapping category IDs to string arrays.' };
  }
  const normalized = {};
  for (const catId of Object.keys(suggestions)) {
    if (DISALLOWED_OVERRIDE_KEYS.has(catId)) {
      return { error: `Invalid category id: ${catId}` };
    }
    const list = suggestions[catId];
    if (!Array.isArray(list) || list.some((s) => typeof s !== 'string')) {
      return { error: `suggestions["${catId}"] must be an array of strings.` };
    }
    normalized[catId] = list;
  }
  return { value: normalized };
};

const sanitizeSingleStickerRule = (cat, term, rule) => {
  if (!isPlainObject(rule)) {
    return { error: `Sticker "${cat}.${term}" must be an object.` };
  }
  if (rule.type === 'svg') {
    if (typeof rule.svg !== 'string') {
      return { error: `Sticker "${cat}.${term}" with type "svg" must include an svg string.` };
    }
    const sanitized = sanitizeSvg(rule.svg);
    if (!sanitized) {
      return { error: `Sticker "${cat}.${term}" contains invalid or unsafe SVG.` };
    }
    return { value: { ...rule, type: 'svg', svg: sanitized } };
  }
  if (rule.type === 'image') {
    if (typeof rule.src !== 'string') {
      return { error: `Sticker "${cat}.${term}" with type "image" must include a src string.` };
    }
    const safeSrc = sanitizeStickerImageSrc(rule.src);
    if (!safeSrc) {
      return { error: `Sticker "${cat}.${term}" contains invalid or unsafe image src.` };
    }
    return { value: { ...rule, type: 'image', src: safeSrc } };
  }
  return { value: { ...rule } };
};

const validateAndSanitizeStickersOverride = (stickers) => {
  if (!isPlainObject(stickers)) {
    return { error: 'stickers must be a record mapping categories to term sticker rules.' };
  }
  const sanitized = {};
  for (const cat of Object.keys(stickers)) {
    if (DISALLOWED_OVERRIDE_KEYS.has(cat)) {
      return { error: `Invalid sticker category: ${cat}` };
    }
    const termMap = stickers[cat];
    if (!isPlainObject(termMap)) {
      return { error: `stickers["${cat}"] must be an object mapping terms to sticker rules.` };
    }
    sanitized[cat] = {};
    for (const term of Object.keys(termMap)) {
      if (DISALLOWED_OVERRIDE_KEYS.has(term)) {
        return { error: `Invalid sticker term: ${term}` };
      }
      const result = sanitizeSingleStickerRule(cat, term, termMap[term]);
      if (result.error) return result;
      sanitized[cat][term] = result.value;
    }
  }
  return { value: sanitized };
};

router.put('/profile-overrides', requireAdmin, async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }
    const { categories, suggestions, stickers } = req.body;
    const toPersist = {};

    if (categories !== undefined) {
      const checked = validateCategoriesOverride(categories);
      if (checked.error) return res.status(400).json({ error: checked.error });
      toPersist.categories = checked.value;
    }
    if (suggestions !== undefined) {
      const checked = validateSuggestionsOverride(suggestions);
      if (checked.error) return res.status(400).json({ error: checked.error });
      toPersist.suggestions = checked.value;
    }
    if (stickers !== undefined) {
      const checked = validateAndSanitizeStickersOverride(stickers);
      if (checked.error) return res.status(400).json({ error: checked.error });
      toPersist.stickers = checked.value;
    }

    await Promise.all(
      Object.entries(toPersist).map(([section, value]) => setProfileOverride(section, value))
    );

    logger.info('Admin updated profile overrides', {
      admin_user_id: req.user.id,
      sections: Object.keys(toPersist),
    });

    res.json({ success: true, ...toPersist });
  } catch (err) {
    next(err);
  }
});

router.delete('/profile-overrides', requireAdmin, async (req, res, next) => {
  try {
    await clearProfileOverrides();
    logger.info('Admin cleared profile overrides', { admin_user_id: req.user.id });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/wishes/prune-expired', requireAdmin, async (req, res, next) => {
  try {
    const now = new Date().toISOString();
    const result = await db
      .prepare('DELETE FROM wishes WHERE expires_at IS NOT NULL AND expires_at <= ?')
      .run(now);
    const pruned = Number(result?.changes ?? 0);
    logger.info('Admin pruned expired wishes', { admin_user_id: req.user.id, pruned });
    res.json({ success: true, pruned });
  } catch (err) {
    next(err);
  }
});

export default router;
