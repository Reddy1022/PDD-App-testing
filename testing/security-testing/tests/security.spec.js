const path = require('path');
const fs = require('fs');
const { expect } = require('chai');
const request = require('supertest');
const jwt = require('../../../backend/node_modules/jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'codeconnect_sec_test_secret_2026';

const mongoose = require('../../../backend/node_modules/mongoose');
const { MongoMemoryServer } = require('../../../backend/node_modules/mongodb-memory-server');
const { createApp } = require('../../../backend/server');
const User = require('../../../backend/models/User');

const RESULTS_FILE = path.join(__dirname, '..', 'reports', 'security-results.json');

describe('CodeConnect Automated Security Test Suite', function () {
  let mongo;
  let app;
  let tokenA;
  let tokenB;
  let userAId;
  let userBId;
  let projectAId;
  let privateRoomAId;
  const recorded = [];

  before(async function () {
    this.timeout(60000);
    fs.mkdirSync(path.dirname(RESULTS_FILE), { recursive: true });
    mongo = await MongoMemoryServer.create({
      binary: {
        downloadDir: path.join(__dirname, '..', '..', '..', 'backend', 'node_modules', '.cache', 'mongodb-memory-server'),
      },
    });
    await mongoose.connect(mongo.getUri());
    app = createApp();

    const rA = await request(app).post('/api/auth/register').send({
      name: 'Sec Alpha',
      username: 'sec_alpha',
      email: 'sec_a@test.com',
      password: 'Password@123',
    });
    tokenA = rA.body.token;
    userAId = rA.body.user._id;

    const rB = await request(app).post('/api/auth/register').send({
      name: 'Sec Beta',
      username: 'sec_beta',
      email: 'sec_b@test.com',
      password: 'Password@123',
    });
    tokenB = rB.body.token;
    userBId = rB.body.user._id;

    const p = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Confidential Algo', language: 'python', code: 'secret = 42' });
    projectAId = p.body.project._id;

    const rm = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Private Vault', language: 'python', visibility: 'private' });
    privateRoomAId = rm.body.room.roomId;
  });

  afterEach(function () {
    if (!this.currentTest) return;
    recorded.push({
      id: `TC-SEC-${String(recorded.length + 1).padStart(3, '0')}`,
      title: this.currentTest.title,
      status: this.currentTest.state === 'passed' ? 'PASS' : 'FAIL',
      durationMs: this.currentTest.duration || 0,
      actualResult:
        this.currentTest.state === 'passed'
          ? 'Security control enforced properly'
          : this.currentTest.err?.message || 'Security check failed',
    });
  });

  after(async function () {
    fs.writeFileSync(
      RESULTS_FILE,
      JSON.stringify(
        {
          total: recorded.length,
          passed: recorded.filter((r) => r.status === 'PASS').length,
          failed: recorded.filter((r) => r.status === 'FAIL').length,
          cases: recorded,
        },
        null,
        2
      )
    );
    await mongoose.disconnect().catch(() => {});
    if (mongo) await mongo.stop().catch(() => {});
  });

  it('SEC-01: Blocks unauthenticated access across all protected REST API groups with HTTP 401', async function () {
    for (const ep of ['/api/projects', '/api/rooms', '/api/users', '/api/notifications', '/api/dashboard/stats']) {
      const res = await request(app).get(ep);
      expect(res.status).to.equal(401);
    }
  });

  it('SEC-02: Rejects invalid / malformed JWT Bearer tokens with HTTP 401', async function () {
    const res = await request(app).get('/api/projects').set('Authorization', 'Bearer malformed.jwt.sig');
    expect(res.status).to.equal(401);
  });

  it('SEC-03: Rejects expired JWT tokens with HTTP 401', async function () {
    const expired = jwt.sign({ id: userAId }, process.env.JWT_SECRET, { expiresIn: '-10s' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).to.equal(401);
  });

  it('SEC-04: Prevents IDOR cross-user access & deletion of User A projects by User B', async function () {
    const readAttempt = await request(app)
      .get(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect([403, 404]).to.include(readAttempt.status);

    const delAttempt = await request(app)
      .delete(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect([403, 404]).to.include(delAttempt.status);
  });

  it('SEC-05: Hashes passwords with bcrypt in MongoDB and never returns password hash in API payloads', async function () {
    const dbUser = await User.findById(userAId).select('+password');
    expect(dbUser.password).to.match(/^\$2[aby]\$/);
    expect(dbUser.password).to.not.equal('Password@123');

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenA}`);
    expect(meRes.body.user.password).to.equal(undefined);
  });

  it('SEC-06: Hides private email address when querying public developer profile (/api/users/:id)', async function () {
    const res = await request(app)
      .get(`/api/users/${userBId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).to.equal(200);
    expect(res.body.developer.email).to.equal(undefined);
  });

  it('SEC-07: Resists NoSQL $ne / $gt operator injection on login endpoint safely', async function () {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $gt: '' } });
    expect(res.status).to.be.oneOf([400, 401, 500]);
    expect(res.body.token).to.equal(undefined);
  });

  it('SEC-08: Enforces private room access authorization (403 Forbidden for uninvited User B)', async function () {
    const res = await request(app)
      .get(`/api/rooms/${privateRoomAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).to.equal(403);
  });

  it('SEC-09: Emits Helmet security headers & Express rate-limit headers', async function () {
    const res = await request(app).get('/api/health');
    expect(res.headers).to.have.property('x-content-type-options', 'nosniff');
    expect(res.headers).to.have.property('ratelimit-limit');
  });

  it('SEC-10: Rejects disallowed CORS origin when NODE_ENV=production', async function () {
    const origEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_URL = 'https://codeconnect.example.com';
    const prodApp = createApp();
    try {
      const res = await request(prodApp).get('/api/health').set('Origin', 'https://evil-attacker.test');
      expect(res.headers['access-control-allow-origin']).to.not.equal('https://evil-attacker.test');
    } finally {
      process.env.NODE_ENV = origEnv;
    }
  });
});
