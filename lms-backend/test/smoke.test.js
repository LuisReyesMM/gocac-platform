const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const StripeEvent = require('../models/StripeEvent');
process.env.JWT_SECRET = 'test-only-not-a-production-secret-1234567890';
process.env.DEMO_MODE = 'true';
delete process.env.STRIPE_SECRET_KEY;
delete process.env.STRIPE_WEBHOOK_SECRET;
const app = require('../index');
let server, base;
before(async () => {
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => { if (server) await new Promise(resolve => server.close(resolve)); });
test('demo configuration', async () => {
  const r = await fetch(base + '/api/config');
  assert.equal(r.status, 200); assert.equal((await r.json()).demoMode, true);
});
test('health unavailable without database', async () => {
  assert.equal((await fetch(base + '/api/health')).status, 503);
});
for (const [method, path] of [['GET','/api/usuarios'],['GET','/api/instructor/cursos'],['POST','/api/cursos'],['POST','/api/comprar'],['GET','/api/aula/123'],['POST','/api/progreso/123'],['POST','/api/quizzes/123/calificar'],['GET','/api/certificados/comprobar/123']]) {
  test(method + ' ' + path + ' rejects unauthenticated requests', async () => {
    assert.equal((await fetch(base + path, {method})).status, 401);
  });
}
test('invalid token rejected', async () => {
  assert.equal((await fetch(base + '/api/usuarios', {headers:{Authorization:'Bearer invalid'}})).status,401);
});
test('invalid registration rejected without database', async () => {
  assert.equal((await fetch(base + '/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:{bad:true},password:'x'})})).status,400);
});
test('unconfigured Stripe webhook fails closed', async () => {
  assert.equal((await fetch(base + '/api/stripe/webhook',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,503);
});

test('login endpoint rate limits repeated invalid requests', async () => {
  const statuses = [];
  for (let i = 0; i < 11; i++) {
    const response = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    statuses.push(response.status);
  }
  assert.equal(statuses.at(-1), 429);
  assert.ok(statuses.slice(0, 10).every(status => status === 400));
});

test('production refuses to start with demo mode enabled', () => {
  const child = spawnSync(process.execPath, ['-e', "process.env.NODE_ENV='production'; process.env.DEMO_MODE='true'; process.env.JWT_SECRET='test-only-not-a-production-secret-1234567890'; require('./index')"], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: 'production', DEMO_MODE: 'true' },
    encoding: 'utf8'
  });
  assert.notEqual(child.status, 0);
  assert.match(child.stderr, /DEMO_MODE no puede habilitarse en producción/);
});

test('CORS preflight allows Stripe checkout idempotency header', async () => {
  const response = await fetch(base + '/api/create-checkout-session', {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,idempotency-key'
    }
  });
  assert.equal(response.status, 204);
  assert.match(response.headers.get('access-control-allow-headers') || '', /Idempotency-Key/i);
});

test('production refuses Stripe test keys', () => {
  const child = spawnSync(process.execPath, ['-e', "process.env.NODE_ENV='production'; process.env.DEMO_MODE='false'; process.env.STRIPE_SECRET_KEY='sk_test_placeholder'; process.env.JWT_SECRET='test-only-not-a-production-secret-1234567890'; require('./index')"], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: 'production', DEMO_MODE: 'false', STRIPE_SECRET_KEY: 'sk_test_placeholder' },
    encoding: 'utf8'
  });
  assert.notEqual(child.status, 0);
  assert.match(child.stderr, /Producción requiere una clave secreta Stripe de modo live/);
});

test('admin payment ledger requires authentication', async () => {
  assert.equal((await fetch(base + '/api/admin/pagos')).status, 401);
});

test('admin refund endpoint requires authentication', async () => {
  assert.equal((await fetch(base + '/api/admin/pagos/507f1f77bcf86cd799439011/reembolso', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  })).status, 401);
});

test('payment ledger validates integer amounts and known statuses', async () => {
  const valid = new Payment({
    userId: new mongoose.Types.ObjectId(),
    courseId: new mongoose.Types.ObjectId(),
    amount: 129900,
    currency: 'mxn',
    idempotencyKey: 'test-order-idempotency-key'
  });
  await assert.doesNotReject(valid.validate());
  const invalid = new Payment({
    userId: new mongoose.Types.ObjectId(),
    courseId: new mongoose.Types.ObjectId(),
    amount: 12.5,
    currency: 'usd',
    idempotencyKey: 'invalid-order-key',
    status: 'unknown'
  });
  await assert.rejects(invalid.validate());
});

test('Stripe event ledger requires a unique provider event identifier', async () => {
  const invalid = new StripeEvent({ eventType: 'charge.refunded' });
  await assert.rejects(invalid.validate());
  const valid = new StripeEvent({ stripeEventId: 'evt_test_123', eventType: 'charge.refunded' });
  await assert.doesNotReject(valid.validate());
  assert.ok(StripeEvent.schema.indexes().some(([keys, options]) => keys.stripeEventId === 1 && options.unique));
});

test('admin payment reconciliation endpoint requires authentication', async () => {
  assert.equal((await fetch(base + '/api/admin/pagos/conciliar', { method: 'POST' })).status, 401);
});
