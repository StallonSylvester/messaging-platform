process.env.NODE_ENV = 'test';
process.env.DATABASE_STORAGE = ':memory:';
const request = require('supertest');
const app = require('../app');
const sequelize = require('../src/config/database');
require('../src/models');

beforeAll(async () => { await sequelize.authenticate(); await sequelize.sync({ force: true }); });
afterEach(async () => { await sequelize.models.WebhookEvent.destroy({ where: {}, truncate: true }); await sequelize.models.Message.destroy({ where: {}, truncate: true }); });
afterAll(async () => { await sequelize.close(); });
const tenant = { 'x-tenant-id': 'tenant-a' };
const createPayload = { tenantId: 'tenant-a', conversationId: 'conv-1', to: '+919876543210', text: 'Order shipped' };

it('creates and retrieves a persisted queued message', async () => {
  const created = await request(app).post('/api/v1/messages').set(tenant).send(createPayload).expect(201);
  expect(created.body.data.message.status).toBe('QUEUED');
  await request(app).get(`/api/v1/messages/${created.body.data.message.id}`).set(tenant).expect(200);
});

it('rejects invalid payloads with 400', async () => {
  const response = await request(app).post('/api/v1/messages').set(tenant).send({ ...createPayload, to: 'not-a-phone' }).expect(400);
  expect(response.body.success).toBe(false);
});

it('enforces tenant isolation for message retrieval', async () => {
  const created = await request(app).post('/api/v1/messages').set(tenant).send(createPayload).expect(201);
  await request(app).get(`/api/v1/messages/${created.body.data.message.id}`).set({ 'x-tenant-id': 'tenant-b' }).expect(404);
});

it('deduplicates webhook event IDs and prevents out-of-order status regression', async () => {
  const created = await request(app).post('/api/v1/messages').set(tenant).send(createPayload).expect(201);
  const messageId = created.body.data.message.id;
  const event = { eventId: 'evt-delivered', messageId, status: 'DELIVERED', occurredAt: '2026-10-16T08:30:00.000Z' };
  await request(app).post('/api/v1/webhooks/provider').send(event).expect(200);
  const duplicate = await request(app).post('/api/v1/webhooks/provider').send(event).expect(200);
  expect(duplicate.body.data.duplicate).toBe(true);
  await request(app).post('/api/v1/webhooks/provider').send({ eventId: 'evt-old-sent', messageId, status: 'SENT', occurredAt: '2026-10-16T08:00:00.000Z' }).expect(200);
  const current = await request(app).get(`/api/v1/messages/${messageId}`).set(tenant).expect(200);
  expect(current.body.data.message.status).toBe('DELIVERED');
  expect(await sequelize.models.WebhookEvent.count()).toBe(2);
});

it('returns 404 for webhook events referencing unknown messages', async () => {
  await request(app).post('/api/v1/webhooks/provider').send({ eventId: 'evt-missing', messageId: '00000000-0000-4000-8000-000000000001', status: 'SENT', occurredAt: '2026-10-16T08:30:00.000Z' }).expect(404);
});
