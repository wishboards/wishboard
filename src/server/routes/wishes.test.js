/** @vitest-environment node */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

// Write the test rules copy to a throwaway temp dir (reaped in afterAll) rather
// than into the repo's data/ directory.
const tmpRulesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wishboard-wishes-'));
const rulesPath = path.join(tmpRulesDir, 'rules.test.yaml');

process.env.WISHBOARD_DB_PATH = ':memory:';
process.env.NODE_ENV = 'test';
process.env.RULES_PATH = rulesPath;

import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

const request = (await import('supertest')).default;
const appModule = await import('../index.js');
const app = appModule.default;
const db = (await import('../db.js')).default;
const { addRule, reloadRules, stopWatchingRules } = await import('../rulesManager.js');
const {
  normalizeToken,
  escapeRegExp,
  hasToken,
  parseJsonSafe,
  parseAttributesInput,
  getExclusionConflicts,
} = await import('./wishes.js');
const { createRule } = await import('../../../tests/testUtils.ts');

const clearTestData = async () => {
  await db.exec('DELETE FROM sessions');
  await db.exec('DELETE FROM wishes');
  await db.exec("DELETE FROM users WHERE role != 'admin'");
  await reloadRules();
};

beforeEach(async () => {
  await clearTestData();
});

afterEach(async () => {
  await clearTestData();
});

afterAll(() => {
  stopWatchingRules();
  fs.rmSync(tmpRulesDir, { recursive: true, force: true });
});

describe('Authenticated wish creation', () => {
  it('applies logged-in user identity attributes to created wishes', async () => {
    const register = await request(app)
      .post('/api/users/register')
      .send({
        username: 'user3',
        passphrase: 'secret',
        identity_attributes: { gender: ['woman'], orientation: ['queer'], role: ['speaker'] },
      })
      .set('Accept', 'application/json');

    expect(register.status).toBe(200);
    const login = await request(app)
      .post('/api/users/login')
      .send({ username: 'user3', passphrase: 'secret' })
      .set('Accept', 'application/json');

    expect(login.status).toBe(200);
    const token = login.body.token;
    expect(token).toBeTypeOf('string');

    const wishResponse = await request(app)
      .post('/api/wishes')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Help me' })
      .set('Accept', 'application/json');

    expect(wishResponse.status).toBe(201);
    expect(wishResponse.body.id).toBeTypeOf('string');

    const dbRow = await db
      .prepare('SELECT creator_attributes FROM wishes WHERE id = ?')
      .get(wishResponse.body.id);
    const creatorAttrs = JSON.parse(dbRow.creator_attributes);
    expect(creatorAttrs.gender).toEqual(['woman']);
    expect(creatorAttrs.orientation).toEqual(['queer']);
    expect(creatorAttrs.role).toEqual(['speaker']);
  });

  it('saves contacts and wishmail_enabled flag', async () => {
    const wishResponse = await request(app)
      .post('/api/wishes')
      .send({
        content: 'Contact test',
        contacts: [{ type: 'Email', value: 'test@example.com' }],
        wishmail_enabled: true,
      })
      .set('Accept', 'application/json');

    expect(wishResponse.status).toBe(201);

    const row = await db
      .prepare('SELECT contacts, wishmail_enabled FROM wishes WHERE id = ?')
      .get(wishResponse.body.id);
    expect(JSON.parse(row.contacts)).toEqual([{ type: 'Email', value: 'test@example.com' }]);
    expect(row.wishmail_enabled).toBe(1);
  });

  it('accepts multipart form data with image and returns image_id', async () => {
    // Create a 1x1 transparent PNG buffer
    const dummyImage = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64'
    );

    const wishResponse = await request(app)
      .post('/api/wishes')
      .attach('image', dummyImage, 'test.png')
      .field('content', 'This is my handwritten wish')
      .field('wishmail_enabled', 'true')
      .set('Accept', 'application/json');

    expect(wishResponse.status).toBe(201);
    expect(wishResponse.body.id).toBeTypeOf('string');

    const row = await db
      .prepare('SELECT content, wishmail_enabled, image_id FROM wishes WHERE id = ?')
      .get(wishResponse.body.id);
    expect(row.content).toBe('This is my handwritten wish');
    expect(row.wishmail_enabled).toBe(1);
    expect(row.image_id).toBeTypeOf('string');
    expect(row.image_id).toMatch(/image-.*\.png/);
  });

  it('rejects uploads of invalid file types', async () => {
    const dummyText = Buffer.from('this is not an image');
    const wishResponse = await request(app)
      .post('/api/wishes')
      .attach('image', dummyText, 'test.txt')
      .field('content', 'This should fail')
      .set('Accept', 'application/json');

    expect(wishResponse.status).toBe(400);
    expect(wishResponse.text).toMatch(/Invalid file type/);
  });
});

describe('Matchmaking logic', () => {
  it('correctly filters mutually compatible and incompatible wishes based on gender and orientation', async () => {
    // 1. Create Lesbian Woman wish
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Lesbian wish',
        creator_attributes: { gender: ['woman'], orientation: ['lesbian'] },
        desired_attributes: { gender: ['woman'] },
      });

    // 2. Create Straight Woman wish
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Straight Woman wish',
        creator_attributes: { gender: ['woman'], orientation: ['straight'] },
        desired_attributes: { gender: ['man'] },
      });

    // 3. Search as a Straight Man
    const resSearch1 = await request(app).get('/api/wishes').query({
      sg: 'man',
      so: 'straight',
      q: 'wish',
    });

    // Straight man should see "Straight Woman wish" but NOT "Lesbian wish".
    const contents1 = resSearch1.body.map((w) => w.content);
    expect(contents1).toContain('Straight Woman wish');
    expect(contents1).not.toContain('Lesbian wish');

    // 4. Search as a Lesbian Woman
    const resSearch2 = await request(app).get('/api/wishes').query({
      sg: 'woman',
      so: 'lesbian',
      q: 'wish',
    });

    // Lesbian woman should see "Lesbian wish" but NOT "Straight Woman wish".
    const contents2 = resSearch2.body.map((w) => w.content);
    expect(contents2).toContain('Lesbian wish');
    expect(contents2).not.toContain('Straight Woman wish');
  });

  it('correctly matches role preferences (dom/sub)', async () => {
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Sub looking for dom',
        creator_attributes: { role: ['sub'] },
        desired_attributes: { role: ['dom'] },
      });

    const resSearchDom = await request(app).get('/api/wishes').query({
      sr: 'dom',
      q: 'Sub',
    });
    expect(resSearchDom.body.map((w) => w.content)).toContain('Sub looking for dom');

    const resSearchSub = await request(app).get('/api/wishes').query({
      sr: 'sub',
      q: 'Sub',
    });
    expect(resSearchSub.body.map((w) => w.content)).not.toContain('Sub looking for dom');
  });

  it('correctly uses implicit preferences when desired_genders is empty', async () => {
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Implicit Lesbian wish',
        creator_attributes: { gender: ['woman'], orientation: ['lesbian'] },
      });

    const resSearch1 = await request(app).get('/api/wishes').query({
      sg: 'man',
      so: 'straight',
      q: 'Implicit Lesbian wish',
    });

    expect(resSearch1.body).toHaveLength(0);
  });

  it('prevents straight users from matching their own gender implicitly', async () => {
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Straight Man wish',
        creator_attributes: { gender: ['man'], orientation: ['straight'] },
      });

    const resSearch1 = await request(app).get('/api/wishes').query({
      sg: 'man',
      so: 'straight',
      q: 'Straight Man wish',
    });

    expect(resSearch1.body).toHaveLength(0);
  });

  it('allows explicit desired_genders to override implicit orientation preferences', async () => {
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Lesbian looking for man',
        creator_attributes: { gender: ['woman'], orientation: ['lesbian'] },
        desired_attributes: { gender: ['man'] },
      });

    const resSearch1 = await request(app).get('/api/wishes').query({
      sg: 'man',
      so: 'straight',
      q: 'Lesbian looking for man',
    });

    expect(resSearch1.body).toHaveLength(1);
  });

  it('does not match when neither orientation nor a desired gender is specified (#199)', async () => {
    // Previously an unspecified orientation meant "accepts all genders", which
    // over-matched — a woman's wish with no stated orientation and no desired
    // gender was shown to a straight man. With no basis to infer a preference,
    // it must not match; the user should set an orientation or a desired gender.
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'No orientation wish',
        creator_attributes: { gender: ['woman'], orientation: [''] },
      });

    const resSearch1 = await request(app).get('/api/wishes').query({
      sg: 'man',
      so: 'straight',
      q: 'No orientation wish',
    });

    expect(resSearch1.body).toHaveLength(0);
  });

  it('still matches a no-orientation wish when the searcher fits an explicit desired gender', async () => {
    // Tightening the implicit path must not harm wishes that DO state who they
    // want: no orientation, but an explicit desired gender still matches.
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'No orientation but wants men',
        creator_attributes: { gender: ['woman'], orientation: [''] },
        desired_attributes: { gender: ['man'] },
      });

    const resSearch1 = await request(app).get('/api/wishes').query({
      sg: 'man',
      so: 'straight',
      q: 'No orientation but wants men',
    });

    expect(resSearch1.body).toHaveLength(1);
  });

  it('correctly uses rule engine for expansions and cross-matches (handler/pet/pup)', async () => {
    // 1. Add rules via rulesManager
    addRule(createRule('r1', 'expansion', 'role', 'role', 'pet', 'pup, kitten'));
    addRule(createRule('r2', 'cross_match', 'role', 'role', 'handler', 'pet'));

    // 2. Create wish wanting a pet
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Looking for pet',
        desired_attributes: { role: ['pet'] },
      });

    // 3. Search as pup (expansion match)
    const resPup = await request(app).get('/api/wishes').query({ sr: 'pup', q: 'Looking for pet' });
    expect(resPup.body).toHaveLength(1);

    // 4. Search as handler (cross match)
    const resHandler = await request(app)
      .get('/api/wishes')
      .query({ sr: 'handler', q: 'Looking for pet' });
    expect(resHandler.body).toHaveLength(1);

    // 5. Create wish wanting a handler
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Looking for handler',
        desired_attributes: { role: ['handler'] },
      });

    // 6. Search as pet (cross match)
    const resPet = await request(app)
      .get('/api/wishes')
      .query({ sr: 'pet', q: 'Looking for handler' });
    expect(resPet.body).toHaveLength(1);

    // 7. Search as pup (expansion of cross match!)
    const resPupCross = await request(app)
      .get('/api/wishes')
      .query({ sr: 'pup', q: 'Looking for handler' });
    expect(resPupCross.body).toHaveLength(1);

    // Cleanup rules
    // Rules are handled by the afterEach hook
  });
});

describe('Claiming wishes', () => {
  it('allows an authenticated user to claim an anonymous wish with the correct passphrase', async () => {
    // 1. Create anonymous wish
    const wishRes = await request(app).post('/api/wishes').send({ content: 'Anonymous wish' });
    expect(wishRes.status).toBe(201);
    const wishId = wishRes.body.id;
    const secret = wishRes.body.secret;

    // 2. Create and login user
    await request(app)
      .post('/api/users/register')
      .send({ username: 'claimuser', passphrase: 'pwd' });
    const loginRes = await request(app)
      .post('/api/users/login')
      .send({ username: 'claimuser', passphrase: 'pwd' });
    const token = loginRes.body.token;

    // 3. Claim the wish
    const claimRes = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .set('Authorization', `Bearer ${token}`)
      .send({ secret });

    expect(claimRes.status).toBe(200);
    expect(claimRes.body.success).toBe(true);

    // 4. Verify wish is now owned by the user
    const userWishesRes = await request(app)
      .get('/api/users/me/wishes')
      .set('Authorization', `Bearer ${token}`);
    expect(userWishesRes.body).toHaveLength(1);
    expect(userWishesRes.body[0].id).toBe(wishId);
  });

  it('allows managing wish with contacts and wishmail_enabled', async () => {
    const wishRes = await request(app).post('/api/wishes').send({ content: 'Manage test' });
    const { id, secret } = wishRes.body;

    const manageRes = await request(app)
      .post(`/api/wishes/${id}/manage`)
      .send({
        secret,
        content: 'Updated content',
        contacts: [{ type: 'Phone', value: '123' }],
        wishmail_enabled: true,
        action: 'update',
      });

    expect(manageRes.status).toBe(200);

    const viewRes = await request(app).get(`/api/wishes/${id}`);
    expect(viewRes.body.content).toBe('Updated content');
    expect(viewRes.body.contacts).toEqual([{ type: 'Phone', value: '123' }]);
    expect(viewRes.body.wishmail_enabled).toBe(true);
  });

  it('prevents claiming with wrong passphrase or without auth', async () => {
    const wishRes = await request(app).post('/api/wishes').send({ content: 'Anon' });
    const wishId = wishRes.body.id;

    // Unauthenticated
    const noAuth = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .send({ secret: wishRes.body.secret });
    expect(noAuth.status).toBe(401);

    // Wrong passphrase
    await request(app).post('/api/users/register').send({ username: 'u2', passphrase: 'p' });
    const loginRes = await request(app)
      .post('/api/users/login')
      .send({ username: 'u2', passphrase: 'p' });
    const token = loginRes.body.token;

    const wrongPass = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .set('Authorization', `Bearer ${token}`)
      .send({ secret: 'wrong' });
    expect(wrongPass.status).toBe(403);
  });

  it('correctly matches gender synonyms and variants using rules engine', async () => {
    // 1. Wish desiring 'nonbinary', searcher is 'enby' (should match)
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Wish for nonbinary',
        creator_attributes: { gender: ['woman'], orientation: ['pan'] },
        desired_attributes: { gender: ['nonbinary'] },
      });
    const resEnby = await request(app).get('/api/wishes').query({
      sg: 'enby',
      so: 'pan',
      q: 'Wish for nonbinary',
    });
    expect(resEnby.body.length).toBe(1);

    // 2. Wish desiring 'woman', searcher is 'female' (should match)
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Wish for woman',
        creator_attributes: { gender: ['man'], orientation: ['straight'] },
        desired_attributes: { gender: ['woman'] },
      });
    const resFemale = await request(app).get('/api/wishes').query({
      sg: 'female',
      so: 'straight',
      q: 'Wish for woman',
    });
    expect(resFemale.body.length).toBe(1);

    // 3. Wish desiring 'man', searcher is 'male' (should match)
    await request(app)
      .post('/api/wishes')
      .send({
        content: 'Wish for man',
        creator_attributes: { gender: ['woman'], orientation: ['straight'] },
        desired_attributes: { gender: ['man'] },
      });
    const resMale = await request(app).get('/api/wishes').query({
      sg: 'male',
      so: 'straight',
      q: 'Wish for man',
    });
    expect(resMale.body.length).toBe(1);
  });
});

describe('wishes route helper functions & file filter', () => {
  it('normalizeToken trims, lowercases, and handles nullish input', () => {
    expect(normalizeToken('  Hello WORLD  ')).toBe('hello world');
    expect(normalizeToken('')).toBe('');
    expect(normalizeToken(null)).toBe('');
    expect(normalizeToken(undefined)).toBe('');
  });

  it('escapeRegExp correctly escapes special regex characters', () => {
    expect(escapeRegExp('.*+?^${}()|[]\\')).toBe(String.raw`\.\*\+\?\^\$\{\}\(\)\|\[\]\\`);
    expect(escapeRegExp('normalText')).toBe('normalText');
  });

  it('hasToken performs word boundary matching', () => {
    expect(hasToken('Hello world of coding', 'world')).toBe(true);
    expect(hasToken('Hello world of coding', 'WORLD')).toBe(true);
    expect(hasToken('Hello worldof coding', 'world')).toBe(false);
    expect(hasToken('', 'test')).toBe(false);
  });

  it('parseJsonSafe parses valid JSON and handles invalid/non-string inputs', () => {
    expect(parseJsonSafe('{"a":1}')).toEqual({ a: 1 });
    expect(parseJsonSafe('')).toEqual({});
    expect(parseJsonSafe(null)).toEqual({});
    expect(parseJsonSafe(123)).toBe(123);
    expect(parseJsonSafe('{invalid json}')).toEqual({});
  });

  it('parseAttributesInput normalizes JSON strings, objects, and edge case inputs', () => {
    expect(parseAttributesInput(null)).toEqual({});
    expect(parseAttributesInput('')).toEqual({});
    expect(parseAttributesInput('{"gender": "woman"}')).toEqual({ gender: ['woman'] });
    expect(parseAttributesInput({ gender: 'woman', role: ['speaker'] })).toEqual({
      gender: ['woman'],
      role: ['speaker'],
    });
    expect(parseAttributesInput('["not an object"]')).toEqual({});
    expect(parseAttributesInput(42)).toEqual({});
  });

  it('rejects file uploads with disallowed extensions', async () => {
    const res = await request(app)
      .post('/api/wishes')
      .field('content', 'Wish with invalid image')
      .attach('image', Buffer.from('fake data'), 'malicious.sh');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid file type/i);
  });

  it('getExclusionConflicts identifies conflicting attributes based on rules', () => {
    const rules = [
      createRule(1, 'exclusion', 'orientation', 'orientation', 'gay', 'straight'),
      createRule(2, 'exclusion', 'orientation', 'gender', 'lesbian', 'man', {
        context_attribute: 'gender',
        context_value: 'woman',
      }),
    ];

    // Conflict 1: gay + straight
    const conflicts1 = getExclusionConflicts({ orientation: ['gay', 'straight'] }, rules);
    expect(conflicts1.length).toBe(1);
    expect(conflicts1[0].rule_id).toBe(1);

    // Conflict 2: lesbian woman + man
    const conflicts2 = getExclusionConflicts(
      { orientation: ['lesbian'], gender: ['woman', 'man'] },
      rules
    );
    expect(conflicts2.length).toBe(1);
    expect(conflicts2[0].rule_id).toBe(2);

    // No conflict: lesbian woman without man
    const conflicts3 = getExclusionConflicts(
      { orientation: ['lesbian'], gender: ['woman'] },
      rules
    );
    expect(conflicts3.length).toBe(0);
  });
});

describe('Wish creation, claim, and management API edge cases', () => {
  it('rejects wish creation when neither content nor image is provided', async () => {
    const res = await request(app)
      .post('/api/wishes')
      .send({ content: '   ' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Wish content is required/i);
  });

  it('handles claim wish API validation and error scenarios', async () => {
    const registerUser = await request(app)
      .post('/api/users/register')
      .send({ username: 'claimer1', passphrase: 'usersecret' });
    const token = registerUser.body.token;

    // Create an anonymous wish with passphrase
    const createRes = await request(app)
      .post('/api/wishes')
      .send({ content: 'Anonymous wish to claim', passphrase: 'claim-wish-passphrase' })
      .set('Accept', 'application/json');

    expect(createRes.status).toBe(201);
    const wishId = createRes.body.id;

    // 1. Claim non-existent wish -> 404
    const notFoundRes = await request(app)
      .post('/api/wishes/nonexistentid/claim')
      .set('Authorization', `Bearer ${token}`)
      .send({ secret: 'claim-wish-passphrase' });
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error).toMatch(/Wish not found/i);

    // 2. Claim with missing secret -> 403
    const missingSecretRes = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .set('Authorization', `Bearer ${token}`)
      .send({ secret: '   ' });
    expect(missingSecretRes.status).toBe(403);
    expect(missingSecretRes.body.error).toBe('Invalid passphrase.');

    // 3. Claim with wrong secret -> 403
    const wrongSecretRes = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .set('Authorization', `Bearer ${token}`)
      .send({ secret: 'WrongSecret' });
    expect(wrongSecretRes.status).toBe(403);
    expect(wrongSecretRes.body.error).toBe('Invalid passphrase.');

    // 4. Claim valid wish with correct secret -> 200
    const claimRes = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .set('Authorization', `Bearer ${token}`)
      .send({ secret: 'claim-wish-passphrase' });
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.success).toBe(true);

    // 5. Claim already claimed wish -> 403
    const reClaimRes = await request(app)
      .post(`/api/wishes/${wishId}/claim`)
      .set('Authorization', `Bearer ${token}`)
      .send({ secret: 'claim-wish-passphrase' });
    expect(reClaimRes.status).toBe(403);
    expect(reClaimRes.body.error).toBe('This wish has already been claimed by a user.');
  });

  it('handles manage wish actions (deactivate, delete, invalid action)', async () => {
    const createRes = await request(app)
      .post('/api/wishes')
      .send({ content: 'Wish to manage', passphrase: 'ManagePassphrase123' });
    const wishId = createRes.body.id;

    // 1. Invalid action -> 400
    const invalidActionRes = await request(app)
      .post(`/api/wishes/${wishId}/manage`)
      .send({ action: 'unknown_action', secret: 'ManagePassphrase123' });
    expect(invalidActionRes.status).toBe(400);
    expect(invalidActionRes.body.error).toBe('Invalid update payload.');

    // 2. Manage non-existent wish -> 404
    const notFoundRes = await request(app)
      .post('/api/wishes/badid/manage')
      .send({ action: 'delete', secret: 'ManagePassphrase123' });
    expect(notFoundRes.status).toBe(404);

    // 3. Manage with wrong passphrase -> 403
    const wrongPassRes = await request(app)
      .post(`/api/wishes/${wishId}/manage`)
      .send({ action: 'delete', secret: 'WrongSecret' });
    expect(wrongPassRes.status).toBe(403);
    expect(wrongPassRes.body.error).toBe('Invalid secret token or unauthorized.');

    // 4. Deactivate wish -> 200
    const deactivateRes = await request(app)
      .post(`/api/wishes/${wishId}/deactivate`)
      .send({ secret: 'ManagePassphrase123' });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.success).toBe(true);

    // 5. Delete wish -> 200
    const deleteRes = await request(app)
      .post(`/api/wishes/${wishId}/manage`)
      .send({ action: 'delete', secret: 'ManagePassphrase123' });
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.success).toBe(true);
  });

  it('supports querying wishes by explicit IDs array with ignore_attributes', async () => {
    const wish1 = await request(app).post('/api/wishes').send({ content: 'Specific wish A' });
    const wish2 = await request(app).post('/api/wishes').send({ content: 'Specific wish B' });

    const queryRes = await request(app)
      .get('/api/wishes')
      .query({ ids: `${wish1.body.id},${wish2.body.id}`, ignore_attributes: '1' });

    expect(queryRes.status).toBe(200);
    expect(queryRes.body.length).toBe(2);
  });

  describe('Card style validation and persistence', () => {
    it('persists default card style when omitted or null', async () => {
      const omittedRes = await request(app)
        .post('/api/wishes')
        .send({ content: 'Wish without card style' });
      expect(omittedRes.status).toBe(201);

      const getRes1 = await request(app).get(`/api/wishes/${omittedRes.body.id}`);
      expect(getRes1.status).toBe(200);
      expect(getRes1.body.card_style).toEqual({ paperColor: 'ivory', pinColor: 'ruby' });

      const nullRes = await request(app)
        .post('/api/wishes')
        .send({ content: 'Wish with null card style', card_style: null });
      expect(nullRes.status).toBe(201);

      const getRes2 = await request(app).get(`/api/wishes/${nullRes.body.id}`);
      expect(getRes2.status).toBe(200);
      expect(getRes2.body.card_style).toEqual({ paperColor: 'ivory', pinColor: 'ruby' });
    });

    it('persists explicit card style correctly', async () => {
      const createRes = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Rose and sapphire wish',
          card_style: { paperColor: 'rose', pinColor: 'sapphire' },
        });
      expect(createRes.status).toBe(201);

      const getRes = await request(app).get(`/api/wishes/${createRes.body.id}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.card_style).toEqual({ paperColor: 'rose', pinColor: 'sapphire' });
    });

    it('defaults missing properties when partial card style is provided', async () => {
      const paperOnlyRes = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Sky paper only',
          card_style: { paperColor: 'sky' },
        });
      expect(paperOnlyRes.status).toBe(201);

      const getRes1 = await request(app).get(`/api/wishes/${paperOnlyRes.body.id}`);
      expect(getRes1.status).toBe(200);
      expect(getRes1.body.card_style).toEqual({ paperColor: 'sky', pinColor: 'ruby' });

      const pinOnlyRes = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Emerald pin only',
          card_style: { pinColor: 'emerald' },
        });
      expect(pinOnlyRes.status).toBe(201);

      const getRes2 = await request(app).get(`/api/wishes/${pinOnlyRes.body.id}`);
      expect(getRes2.status).toBe(200);
      expect(getRes2.body.card_style).toEqual({ paperColor: 'ivory', pinColor: 'emerald' });
    });

    it('rejects invalid paperColor with HTTP 400', async () => {
      const res = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Bad paper color',
          card_style: { paperColor: 'hotpink' },
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('paperColor');
    });

    it('rejects invalid pinColor with HTTP 400', async () => {
      const res = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Bad pin color',
          card_style: { pinColor: 'black' },
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('pinColor');
    });

    it('parses stringified card_style from multipart/form-data upload', async () => {
      const res = await request(app)
        .post('/api/wishes')
        .field('content', 'Multipart with card style')
        .field('card_style', JSON.stringify({ paperColor: 'sage', pinColor: 'amber' }));

      expect(res.status).toBe(201);

      const getRes = await request(app).get(`/api/wishes/${res.body.id}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.card_style).toEqual({ paperColor: 'sage', pinColor: 'amber' });
    });

    it('rejects malformed JSON string card_style with HTTP 400', async () => {
      const res = await request(app)
        .post('/api/wishes')
        .field('content', 'Malformed json style')
        .field('card_style', '{ not-valid-json');

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Invalid card_style payload');
    });

    it('returns default card_style for legacy wishes with NULL in database', async () => {
      const now = new Date().toISOString();
      await db
        .prepare(
          'INSERT INTO wishes (id, content, created_at, updated_at, card_style) VALUES (?, ?, ?, ?, NULL)'
        )
        .run('legacy_wish_1', 'Legacy wish without style', now, now);

      const getRes = await request(app).get('/api/wishes/legacy_wish_1');
      expect(getRes.status).toBe(200);
      expect(getRes.body.card_style).toEqual({ paperColor: 'ivory', pinColor: 'ruby' });

      const listRes = await request(app).get('/api/wishes').query({ ignore_attributes: '1' });
      expect(listRes.status).toBe(200);
      const legacyInList = listRes.body.find((w) => w.id === 'legacy_wish_1');
      expect(legacyInList).toBeDefined();
      expect(legacyInList.card_style).toEqual({ paperColor: 'ivory', pinColor: 'ruby' });

      const randomRes = await request(app).get('/api/wishes/random').query({ limit: 10 });
      expect(randomRes.status).toBe(200);
      const legacyInRandom = randomRes.body.find((w) => w.id === 'legacy_wish_1');
      if (legacyInRandom) {
        expect(legacyInRandom.card_style).toEqual({ paperColor: 'ivory', pinColor: 'ruby' });
      }
    });
  });

  describe('Manage wish attribute overrides', () => {
    it('returns creator_attributes and desired_attributes on GET /api/wishes/:id and updates them via /manage', async () => {
      const createRes = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Looking for rope play',
          creator_attributes: { gender: 'Woman', role: 'Switch' },
          desired_attributes: { role: 'Rigger' },
        });
      expect(createRes.status).toBe(201);
      const { id, secret } = createRes.body;

      const getRes = await request(app).get(`/api/wishes/${id}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.creator_attributes).toEqual({ gender: ['Woman'], role: ['Switch'] });
      expect(getRes.body.desired_attributes).toEqual({ role: ['Rigger'] });

      const updateRes = await request(app)
        .post(`/api/wishes/${id}/manage`)
        .send({
          secret,
          action: 'update',
          content: 'Updated rope play wish',
          creator_attributes: { gender: 'Woman', orientation: 'Queer', role: 'Switch' },
          desired_attributes: { role: 'Rigger, Top' },
        });
      expect(updateRes.status).toBe(200);

      const getAfter = await request(app).get(`/api/wishes/${id}`);
      expect(getAfter.body.creator_attributes).toEqual({
        gender: ['Woman'],
        orientation: ['Queer'],
        role: ['Switch'],
      });
      expect(getAfter.body.desired_attributes).toEqual({ role: ['Rigger', 'Top'] });

      // Conflicting exclusion attributes should be rejected with 400
      const conflictRes = await request(app)
        .post(`/api/wishes/${id}/manage`)
        .send({
          secret,
          action: 'update',
          content: 'Conflicting wish',
          creator_attributes: { orientation: 'gay, straight' },
        });
      expect(conflictRes.status).toBe(400);
      expect(conflictRes.body.error).toContain('conflict');
    });

    it('deduplicates merged suggestion attributes case-insensitively on accept and allows explicit replacement on modify', async () => {
      const createRes = await request(app)
        .post('/api/wishes')
        .send({
          content: 'Looking for tabletop games',
          creator_attributes: { orientation: 'Gay', role: 'Switch' },
        });
      expect(createRes.status).toBe(201);
      const { id, secret } = createRes.body;

      const now = new Date().toISOString();
      await db
        .prepare(
          'INSERT INTO wish_ai_suggestions (id, wish_id, suggested_creator_attributes, suggested_desired_attributes, reasoning, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          'sugg-dedup-1',
          id,
          JSON.stringify({ role: ['switch', 'Top'] }),
          JSON.stringify({}),
          'Detected role terms',
          'pending',
          now,
          now
        );

      const acceptRes = await request(app)
        .post(`/api/wishes/${id}/suggestions/accept`)
        .send({ secret });
      expect(acceptRes.status).toBe(200);

      const afterAccept = await request(app).get(`/api/wishes/${id}`);
      expect(afterAccept.body.creator_attributes).toEqual({
        orientation: ['Gay'],
        role: ['Switch', 'Top'],
      });

      // Stage a second suggestion that conflicts with existing orientation ('Straight' vs 'Gay')
      await db
        .prepare(
          'INSERT INTO wish_ai_suggestions (id, wish_id, suggested_creator_attributes, suggested_desired_attributes, reasoning, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          'sugg-replace-2',
          id,
          JSON.stringify({ orientation: ['Straight'] }),
          JSON.stringify({ role: ['Bottom'] }),
          'Detected straight orientation',
          'pending',
          now,
          now
        );

      // Replacing conflicting existing orientation and leaving desired explicitly empty succeeds via modify
      const modifyRes = await request(app)
        .post(`/api/wishes/${id}/suggestions/modify`)
        .send({
          secret,
          creator_attributes: { orientation: ['Straight'], role: ['Switch', 'Top'] },
          desired_attributes: {},
        });
      expect(modifyRes.status).toBe(200);

      const afterModify = await request(app).get(`/api/wishes/${id}`);
      expect(afterModify.body.creator_attributes).toEqual({
        orientation: ['Straight'],
        role: ['Switch', 'Top'],
      });
      expect(afterModify.body.desired_attributes).toEqual({});
    });

    it('supports signed-in Account Profile sync with auth and conflict validation on suggestion apply', async () => {
      const regRes = await request(app)
        .post('/api/users/register')
        .send({
          username: 'scope_tester',
          passphrase: 'scope-tester-passphrase',
          identity_attributes: { orientation: 'Gay' },
        });
      expect(regRes.status).toBe(200);
      const token = regRes.body.token;

      const otherReg = await request(app).post('/api/users/register').send({
        username: 'other_scope_user',
        passphrase: 'other-scope-passphrase',
      });
      const otherToken = otherReg.body.token;

      // Create an anonymous wish and verify update_profile without auth fails with 401
      const anonRes = await request(app).post('/api/wishes').send({
        content: 'Anon wish for profile test',
        passphrase: 'anon-profile-secret',
      });
      const now = new Date().toISOString();
      await db
        .prepare(
          'INSERT INTO wish_ai_suggestions (id, wish_id, suggested_creator_attributes, suggested_desired_attributes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          'sugg-anon-prof',
          anonRes.body.id,
          JSON.stringify({ role: ['Switch'] }),
          JSON.stringify({}),
          'pending',
          now,
          now
        );

      const unauthProfRes = await request(app)
        .post(`/api/wishes/${anonRes.body.id}/suggestions/accept`)
        .send({ secret: 'anon-profile-secret', update_profile: true });
      expect(unauthProfRes.status).toBe(401);

      // Create a wish owned by scope_tester
      const ownedRes = await request(app)
        .post('/api/wishes')
        .set('Authorization', `Bearer ${token}`)
        .send({
          content: 'Owned wish for profile sync',
          passphrase: 'owned-wish-secret',
        });
      expect(ownedRes.status).toBe(201);
      const ownedWishId = ownedRes.body.id;

      await db
        .prepare(
          'INSERT INTO wish_ai_suggestions (id, wish_id, suggested_creator_attributes, suggested_desired_attributes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          'sugg-owned-conflict',
          ownedWishId,
          JSON.stringify({ orientation: ['Straight'], role: ['Switch'] }),
          JSON.stringify({}),
          'pending',
          now,
          now
        );

      // Another logged-in user holding the wish secret cannot sync into their own profile on another owner's wish
      const nonOwnerRes = await request(app)
        .post(`/api/wishes/${ownedWishId}/suggestions/modify`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          secret: 'owned-wish-secret',
          creator_attributes: { role: ['Switch'] },
          desired_attributes: {},
          update_profile: true,
        });
      expect(nonOwnerRes.status).toBe(403);

      // Profile conflict (Gay existing in profile + Straight incoming) fails with 400 before mutating
      const conflictProfRes = await request(app)
        .post(`/api/wishes/${ownedWishId}/suggestions/modify`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          creator_attributes: { orientation: ['Straight'], role: ['Switch'] },
          desired_attributes: {},
          update_profile: true,
        });
      expect(conflictProfRes.status).toBe(400);
      expect(conflictProfRes.body.error).toContain('Account Profile attributes conflict');

      // Explicit resolved profile_attributes replaces conflicting value and updates Account Profile
      const resolvedRes = await request(app)
        .post(`/api/wishes/${ownedWishId}/suggestions/modify`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          creator_attributes: { orientation: ['Straight'], role: ['Switch'] },
          desired_attributes: {},
          update_profile: true,
          profile_attributes: { orientation: ['Straight'], role: ['Switch'] },
        });
      expect(resolvedRes.status).toBe(200);
      expect(resolvedRes.body.profile_updated).toBe(true);
      expect(resolvedRes.body.identity_attributes).toEqual({
        orientation: ['Straight'],
        role: ['Switch'],
      });

      const meRes = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.identity_attributes).toEqual({
        orientation: ['Straight'],
        role: ['Switch'],
      });
    });

    it('returns suggested_content and supports optional streamlined content update with validation', async () => {
      const createRes = await request(app).post('/api/wishes').send({
        content: 'Hey all, 30yo queer switch looking for board games at the hotel lounge!',
        passphrase: 'streamline-wish-secret',
      });
      expect(createRes.status).toBe(201);
      const wishId = createRes.body.id;

      const now = new Date().toISOString();
      await db
        .prepare(
          'INSERT INTO wish_ai_suggestions (id, wish_id, suggested_creator_attributes, suggested_desired_attributes, suggested_content, reasoning, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          'sugg-streamline',
          wishId,
          JSON.stringify({ orientation: ['Queer'], role: ['Switch'] }),
          JSON.stringify({}),
          '30yo switch looking for board games at the hotel lounge!',
          'Trimmed greeting filler and stickered orientation label while preserving age and role.',
          'pending',
          now,
          now
        );

      const getRes = await request(app)
        .get(`/api/wishes/${wishId}/suggestions`)
        .query({ secret: 'streamline-wish-secret' });
      expect(getRes.status).toBe(200);
      expect(getRes.body[0].suggested_content).toBe(
        '30yo switch looking for board games at the hotel lounge!'
      );

      // Blank content rejected with 400
      const blankRes = await request(app)
        .post(`/api/wishes/${wishId}/suggestions/modify`)
        .send({
          secret: 'streamline-wish-secret',
          creator_attributes: { orientation: ['Queer'], role: ['Switch'] },
          desired_attributes: {},
          content: '   ',
        });
      expect(blankRes.status).toBe(400);
      expect(blankRes.body.error).toContain('between 1 and 500 characters');

      // Over-length content rejected with 400
      const tooLongRes = await request(app)
        .post(`/api/wishes/${wishId}/suggestions/modify`)
        .send({
          secret: 'streamline-wish-secret',
          creator_attributes: { orientation: ['Queer'], role: ['Switch'] },
          desired_attributes: {},
          content: 'a'.repeat(501),
        });
      expect(tooLongRes.status).toBe(400);

      // Valid streamlined content updates wishes.content and returns content_updated: true
      const applyRes = await request(app)
        .post(`/api/wishes/${wishId}/suggestions/modify`)
        .send({
          secret: 'streamline-wish-secret',
          creator_attributes: { orientation: ['Queer'], role: ['Switch'] },
          desired_attributes: {},
          content: '30yo switch looking for board games at the hotel lounge!',
        });
      expect(applyRes.status).toBe(200);
      expect(applyRes.body.content_updated).toBe(true);

      const updatedWish = await request(app).get(`/api/wishes/${wishId}`);
      expect(updatedWish.status).toBe(200);
      expect(updatedWish.body.content).toBe(
        '30yo switch looking for board games at the hotel lounge!'
      );
      expect(updatedWish.body.creator_attributes).toEqual({
        orientation: ['Queer'],
        role: ['Switch'],
      });
    });

    it('supports limit and offset pagination with X-Total-Count and X-Has-More headers (#703)', async () => {
      for (let i = 1; i <= 3; i += 1) {
        await request(app)
          .post('/api/wishes')
          .send({ content: `Paginated wish ${i}` });
      }

      const page1 = await request(app)
        .get('/api/wishes')
        .query({ limit: 2, offset: 0, ignore_attributes: 1 });
      expect(page1.status).toBe(200);
      expect(page1.body).toHaveLength(2);
      expect(Number(page1.headers['x-total-count'])).toBeGreaterThanOrEqual(3);
      expect(page1.headers['x-has-more']).toBe('true');

      const page2 = await request(app)
        .get('/api/wishes')
        .query({ limit: 2, offset: 2, ignore_attributes: 1 });
      expect(page2.status).toBe(200);
      expect(page2.body.length).toBeGreaterThanOrEqual(1);
    });

    it('excludes expired wishes, supports owner renew, and supports admin prune-expired (#704)', async () => {
      const created = await request(app)
        .post('/api/wishes')
        .send({ content: 'Expiring wish', passphrase: 'alpha bravo charlie' });
      expect(created.status).toBe(201);
      const wishId = created.body.id;

      // Force expiration in the past
      const pastIso = new Date(Date.now() - 3600_000).toISOString();
      await db.prepare('UPDATE wishes SET expires_at = ? WHERE id = ?').run(pastIso, wishId);

      // Excluded from GET /api/wishes
      const searchRes = await request(app)
        .get('/api/wishes')
        .query({ q: 'Expiring wish', ignore_attributes: 1 });
      expect(searchRes.body.some((w) => w.id === wishId)).toBe(false);

      // Owner can renew
      const renewRes = await request(app)
        .post(`/api/wishes/${wishId}/manage`)
        .send({ secret: 'alpha bravo charlie', action: 'renew' });
      expect(renewRes.status).toBe(200);
      expect(renewRes.body.expires_at).toBeTruthy();

      // Now visible again
      const searchAfterRenew = await request(app)
        .get('/api/wishes')
        .query({ q: 'Expiring wish', ignore_attributes: 1 });
      expect(searchAfterRenew.body.some((w) => w.id === wishId)).toBe(true);

      // Force expiration again and prune as admin
      await db.prepare('UPDATE wishes SET expires_at = ? WHERE id = ?').run(pastIso, wishId);
      const adminLogin = await request(app)
        .post('/api/users/login')
        .send({
          username: 'admin',
          passphrase: process.env.WISHBOARD_ADMIN_SECRET || 'admin-board',
        });
      const pruneRes = await request(app)
        .post('/api/admin/wishes/prune-expired')
        .set('Authorization', `Bearer ${adminLogin.body.token}`);
      expect(pruneRes.status).toBe(200);
      expect(pruneRes.body.pruned).toBeGreaterThanOrEqual(1);
    });
  });
});
