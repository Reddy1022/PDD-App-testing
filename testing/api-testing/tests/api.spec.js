const path = require('path');
const fs = require('fs');
const { expect } = require('chai');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'codeconnect_supertest_api_secret_2026';
process.env.DEV_RESET_PREVIEW = 'true';
process.env.JUDGE0_API_URL = 'https://judge0-ce.p.rapidapi.com';
process.env.JUDGE0_API_KEY = '';

const mongoose = require('../../../backend/node_modules/mongoose');
const { MongoMemoryServer } = require('../../../backend/node_modules/mongodb-memory-server');
const { createApp } = require('../../../backend/server');

const RESULTS_FILE = path.join(__dirname, '..', 'reports', 'api-results.json');

describe('CodeConnect Complete API & Database Integration Suite (Supertest)', function () {
  let mongo;
  let app;
  let tokenA;
  let tokenB;
  let userBId;
  let projectId;
  let publicRoomCode;
  let privateRoomCode;
  let notificationId;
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
  });

  afterEach(function () {
    if (!this.currentTest) return;
    recorded.push({
      id: `TC-API-${String(recorded.length + 1).padStart(3, '0')}`,
      title: this.currentTest.title,
      status: this.currentTest.state === 'passed' ? 'PASS' : 'FAIL',
      durationMs: this.currentTest.duration || 0,
      actualResult:
        this.currentTest.state === 'passed'
          ? 'Supertest endpoint assertion passed against Mongoose MongoDB'
          : this.currentTest.err?.message || 'API assertion failed',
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

  it('GET /api/health returns 200 OK and service status', async function () {
    const res = await request(app).get('/api/health');
    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal('ok');
  });

  it('GET /api/languages returns all 7 supported IDE languages', async function () {
    const res = await request(app).get('/api/languages');
    expect(res.status).to.equal(200);
    expect(Object.keys(res.body.languages)).to.have.lengthOf(7);
  });

  it('POST /api/auth/register creates User A & User B and returns JWT tokens', async function () {
    const rA = await request(app).post('/api/auth/register').send({
      name: 'API Alpha',
      username: 'api_alpha',
      email: 'api_alpha@test.com',
      password: 'Password@123',
    });
    expect(rA.status).to.equal(201);
    expect(rA.body.token).to.be.a('string');
    tokenA = rA.body.token;

    const rB = await request(app).post('/api/auth/register').send({
      name: 'API Beta',
      username: 'api_beta',
      email: 'api_beta@test.com',
      password: 'Password@123',
    });
    expect(rB.status).to.equal(201);
    tokenB = rB.body.token;
    userBId = rB.body.user._id;
  });

  it('POST /api/auth/register rejects duplicate email (409) & missing password (400)', async function () {
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Dup',
      email: 'api_alpha@test.com',
      password: 'Password@123',
    });
    expect(dup.status).to.equal(409);

    const missing = await request(app).post('/api/auth/register').send({ email: 'x@test.com' });
    expect(missing.status).to.equal(400);
  });

  it('POST /api/auth/login authenticates valid creds and rejects wrong password with 401', async function () {
    const ok = await request(app).post('/api/auth/login').send({
      email: 'api_alpha@test.com',
      password: 'Password@123',
    });
    expect(ok.status).to.equal(200);
    expect(ok.body.token).to.be.a('string');

    const bad = await request(app).post('/api/auth/login').send({
      email: 'api_alpha@test.com',
      password: 'WrongPassword',
    });
    expect(bad.status).to.equal(401);
  });

  it('GET /api/auth/me returns authenticated user profile and blocks unauthenticated calls', async function () {
    const ok = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenA}`);
    expect(ok.status).to.equal(200);
    expect(ok.body.user.email).to.equal('api_alpha@test.com');

    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).to.equal(401);
  });

  it('POST/GET/PUT/DELETE /api/projects performs full CRUD lifecycle with DB persistence', async function () {
    const created = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'API Algo', description: 'Supertest CRUD', language: 'python', code: 'print(1)' });
    expect(created.status).to.equal(201);
    projectId = created.body.project._id;

    const listed = await request(app).get('/api/projects').set('Authorization', `Bearer ${tokenA}`);
    expect(listed.status).to.equal(200);
    expect(listed.body.projects.some((p) => p._id === projectId)).to.equal(true);

    const updated = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'API Algo V2', code: 'print(42)' });
    expect(updated.status).to.equal(200);
    expect(updated.body.project.code).to.equal('print(42)');

    const invalidCreate = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ description: 'Missing name' });
    expect(invalidCreate.status).to.equal(400);
  });

  it('POST/GET /api/rooms creates Public & Private rooms and enforces join/invite/access rules', async function () {
    const pubRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'API Public Room', language: 'javascript', visibility: 'public' });
    expect(pubRes.status).to.equal(201);
    publicRoomCode = pubRes.body.room.roomId;

    const privRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'API Private Room', language: 'java', visibility: 'private' });
    expect(privRes.status).to.equal(201);
    privateRoomCode = privRes.body.room.roomId;

    const denied = await request(app)
      .get(`/api/rooms/${privateRoomCode}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(denied.status).to.equal(403);

    const joinPub = await request(app)
      .post('/api/rooms/join')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ roomId: publicRoomCode });
    expect(joinPub.status).to.equal(200);

    const badJoin = await request(app)
      .post('/api/rooms/join')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ roomId: 'CC-DOESNTEXIST' });
    expect(badJoin.status).to.equal(404);
  });

  it('POST/GET /api/messages persists room chat messages and validates empty input', async function () {
    const sent = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ roomId: publicRoomCode, content: 'API Chat Check' });
    expect(sent.status).to.equal(201);

    const empty = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ roomId: publicRoomCode, content: '   ' });
    expect(empty.status).to.equal(400);

    const hist = await request(app)
      .get(`/api/messages/${publicRoomCode}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(hist.status).to.equal(200);
    expect(hist.body.messages.some((m) => m.content === 'API Chat Check')).to.equal(true);
  });

  it('GET/PUT /api/users & /api/notifications manage profiles, invites & read state', async function () {
    const prof = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ bio: 'Supertest bio', skills: ['Node.js', 'React'] });
    expect(prof.status).to.equal(200);

    const inv = await request(app)
      .post(`/api/rooms/${privateRoomCode}/invite`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ identifier: 'api_beta' });
    expect(inv.status).to.equal(200);

    const notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(notifs.status).to.equal(200);
    expect(notifs.body.notifications.length).to.be.greaterThan(0);
    notificationId = notifs.body.notifications[0]._id;

    const readOne = await request(app)
      .put(`/api/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(readOne.status).to.equal(200);

    const pubUser = await request(app)
      .get(`/api/users/${userBId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(pubUser.status).to.equal(200);
    expect(pubUser.body.developer.email).to.equal(undefined);
  });

  it('GET /api/dashboard/stats returns aggregated metrics and POST /api/execute validates payload', async function () {
    const dash = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(dash.status).to.equal(200);
    expect(dash.body.stats.totalProjects).to.be.at.least(1);

    const execHtml = await request(app)
      .post('/api/execute')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ language: 'html', sourceCode: '<h1>Hi</h1>' });
    expect(execHtml.status).to.equal(400);

    const execUnconfigured = await request(app)
      .post('/api/execute')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ language: 'python', sourceCode: 'print(1)' });
    expect(execUnconfigured.status).to.equal(503);
  });

  it('DELETE /api/projects/:id & DELETE /api/rooms/:id clean up resources & block non-creator', async function () {
    const nonOwnerRoomDel = await request(app)
      .delete(`/api/rooms/${publicRoomCode}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(nonOwnerRoomDel.status).to.equal(403);

    const delProj = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delProj.status).to.equal(200);
  });
});
