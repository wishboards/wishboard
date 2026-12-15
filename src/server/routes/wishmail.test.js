/** @vitest-environment node */
process.env.WISHBOARD_DB_PATH = ':memory:';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
const request = (await import('supertest')).default;
const appModule = await import('../index.js');
const db = (await import('../db.js')).default;
const app = appModule.default;

const clearTestData = async () => {
  await db.exec('DELETE FROM wishmails');
  await db.exec('DELETE FROM sessions');
  await db.exec('DELETE FROM wishes');
  await db.exec("DELETE FROM users WHERE role != 'admin'");
};

beforeEach(async () => await clearTestData());
afterEach(async () => await clearTestData());

describe('Wishmail routes', () => {
  it('allows sending wishmail to a wish with wishmail enabled', async () => {
    const wishRes = await request(app).post('/api/wishes').send({
      content: 'Wishmail test',
      wishmail_enabled: true,
    });
    expect(wishRes.status).toBe(201);
    const wishId = wishRes.body.id;

    const mailRes = await request(app)
      .post(`/api/wishes/${wishId}/mail`)
      .send({
        content: 'Hello creator',
        return_contacts: [{ type: 'Email', value: 'test@example.com' }],
      });
    expect(mailRes.status).toBe(200);
    expect(mailRes.body.success).toBe(true);
    expect(mailRes.body.id).toBeTypeOf('string');
  });

  it('rejects sending wishmail to a wish with wishmail disabled', async () => {
    const wishRes = await request(app).post('/api/wishes').send({
      content: 'Wishmail disabled test',
      wishmail_enabled: false,
    });
    const wishId = wishRes.body.id;

    const mailRes = await request(app).post(`/api/wishes/${wishId}/mail`).send({
      content: 'Hello',
    });
    expect(mailRes.status).toBe(403);
    expect(mailRes.body.error).toMatch(/not enabled/i);
  });

  it('allows creator to view and manage their wishmail using wish secret', async () => {
    const wishRes = await request(app).post('/api/wishes').send({
      content: 'My wish',
      wishmail_enabled: true,
    });
    const { id: wishId, secret } = wishRes.body;

    await request(app)
      .post(`/api/wishes/${wishId}/mail`)
      .send({
        content: 'Incoming msg',
        return_contacts: [{ type: 'Phone', value: '123' }],
      });

    const viewResFail = await request(app)
      .get(`/api/wishes/${wishId}/mail`)
      .set('x-wish-secret', 'wrong');
    expect(viewResFail.status).toBe(403);

    const viewResSuccess = await request(app)
      .get(`/api/wishes/${wishId}/mail`)
      .set('x-wish-secret', secret);
    expect(viewResSuccess.status).toBe(200);
    expect(viewResSuccess.body).toHaveLength(1);
    expect(viewResSuccess.body[0].content).toBe('Incoming msg');
    expect(viewResSuccess.body[0].return_contacts[0].type).toBe('Phone');
    expect(viewResSuccess.body[0].read).toBe(false);

    const mailId = viewResSuccess.body[0].id;

    const readRes = await request(app)
      .post(`/api/wishes/${wishId}/mail/${mailId}/read`)
      .send({ secret });
    expect(readRes.status).toBe(200);

    const viewResAfter = await request(app)
      .get(`/api/wishes/${wishId}/mail`)
      .set('x-wish-secret', secret);
    expect(viewResAfter.body[0].read).toBe(true);
  });

  it('returns aggregate wishmail inbox across all user wishes via GET /api/users/me/wishmail (#698)', async () => {
    const regRes = await request(app)
      .post('/api/users/register')
      .send({ username: 'inboxuser', passphrase: 'alpha bravo charlie' });
    expect(regRes.status).toBe(200);
    const { token } = regRes.body;

    const w1 = await request(app)
      .post('/api/wishes')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'First wish', wishmail_enabled: true });
    const w2 = await request(app)
      .post('/api/wishes')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Second wish', wishmail_enabled: true });

    await request(app).post(`/api/wishes/${w1.body.id}/mail`).send({ content: 'Hello on wish 1' });
    await request(app).post(`/api/wishes/${w2.body.id}/mail`).send({ content: 'Hello on wish 2' });

    const inboxRes = await request(app)
      .get('/api/users/me/wishmail')
      .set('Authorization', `Bearer ${token}`);
    expect(inboxRes.status).toBe(200);
    expect(inboxRes.body.unreadCount).toBe(2);
    expect(inboxRes.body.wishes).toHaveLength(2);
  });
});
