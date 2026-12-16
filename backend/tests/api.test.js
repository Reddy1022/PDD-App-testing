const path = require('path');
const assert = require('assert');
const http = require('http');
const { io: ioClient } = require('socket.io-client');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_codeconnect_2026';
process.env.JUDGE0_API_URL = 'https://judge0-ce.p.rapidapi.com';
process.env.JUDGE0_API_KEY = '';

const { createServer } = require('../server');

let memServer;
let server;
let baseUrl;
let socketUrl;

const request = async (method, path, body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const runTests = async () => {
  console.log('Starting CodeConnect integration test suite...');

  memServer = await MongoMemoryServer.create({
    binary: {
      downloadDir: path.join(__dirname, '..', 'node_modules', '.cache', 'mongodb-memory-server'),
    },
  });
  await mongoose.connect(memServer.getUri());

  const srv = createServer();
  server = srv.server;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
  socketUrl = `http://127.0.0.1:${port}`;

  // 1. Health check
  const health = await request('GET', '/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.data.status, 'ok');
  console.log('✓ Health endpoint passed');

  // 2. Protected endpoint rejection
  const unauth = await request('GET', '/projects');
  assert.strictEqual(unauth.status, 401);
  console.log('✓ Auth protection passed');

  // 3. Register User A, User B, User C
  const regA = await request('POST', '/auth/register', {
    name: 'Alice Dev',
    username: 'alicedev',
    email: 'alice@codeconnect.dev',
    password: 'password123',
  });
  assert.strictEqual(regA.status, 201);
  assert(regA.data.token);
  const tokenA = regA.data.token;
  const userA = regA.data.user;

  const regB = await request('POST', '/auth/register', {
    name: 'Bob Engineer',
    username: 'bobeng',
    email: 'bob@codeconnect.dev',
    password: 'password123',
  });
  assert.strictEqual(regB.status, 201);
  const tokenB = regB.data.token;
  const userB = regB.data.user;

  const regC = await request('POST', '/auth/register', {
    name: 'Charlie Coder',
    username: 'charliec',
    email: 'charlie@codeconnect.dev',
    password: 'password123',
  });
  assert.strictEqual(regC.status, 201);
  const tokenC = regC.data.token;
  console.log('✓ User registration passed');

  // 4. Login & /me
  const loginA = await request('POST', '/auth/login', {
    email: 'alice@codeconnect.dev',
    password: 'password123',
  });
  assert.strictEqual(loginA.status, 200);
  const meA = await request('GET', '/auth/me', null, tokenA);
  assert.strictEqual(meA.status, 200);
  assert.strictEqual(meA.data.user.email, 'alice@codeconnect.dev');
  console.log('✓ Login & /auth/me passed');

  // 5. Forgot & Reset password for Charlie
  const forgot = await request('POST', '/auth/forgot-password', {
    email: 'charlie@codeconnect.dev',
  });
  assert.strictEqual(forgot.status, 200);
  assert(forgot.data.resetToken);
  const reset = await request('POST', '/auth/reset-password', {
    token: forgot.data.resetToken,
    password: 'newpassword456',
  });
  assert.strictEqual(reset.status, 200);
  const loginCNew = await request('POST', '/auth/login', {
    email: 'charlie@codeconnect.dev',
    password: 'newpassword456',
  });
  assert.strictEqual(loginCNew.status, 200);
  console.log('✓ Forgot & Reset password passed');

  // 6. Projects CRUD + Search
  const createProj = await request(
    'POST',
    '/projects',
    {
      name: 'Binary Search',
      description: 'Fast array lookup in Python',
      language: 'python',
      code: 'print("hello")',
    },
    tokenA
  );
  assert.strictEqual(createProj.status, 201);
  const projId = createProj.data.project._id;

  const searchProj = await request('GET', '/projects?search=Binary&language=python', null, tokenA);
  assert.strictEqual(searchProj.status, 200);
  assert.strictEqual(searchProj.data.projects.length, 1);

  const updateProj = await request(
    'PUT',
    `/projects/${projId}`,
    { code: 'print("updated")' },
    tokenA
  );
  assert.strictEqual(updateProj.status, 200);
  assert.strictEqual(updateProj.data.project.code, 'print("updated")');
  console.log('✓ Projects CRUD & search passed');

  // 7. Profile & Explore Developers
  const profUpdate = await request(
    'PUT',
    '/users/profile',
    { bio: 'Systems programmer', skills: ['Python', 'C++', 'React'] },
    tokenA
  );
  assert.strictEqual(profUpdate.status, 200);
  assert(profUpdate.data.user.skills.includes('C++'));

  const devSearch = await request('GET', '/users?skill=C%2B%2B', null, tokenB);
  assert.strictEqual(devSearch.status, 200);
  assert.strictEqual(devSearch.data.developers.length, 1);
  assert.strictEqual(devSearch.data.developers[0].username, 'alicedev');
  console.log('✓ Developer profile & search passed');

  // 8. Rooms: Create Room 1 (private) & Room 2 (public)
  const createRoom1 = await request(
    'POST',
    '/rooms',
    {
      name: 'Private Collab Room',
      description: 'Room 1',
      visibility: 'private',
      language: 'javascript',
    },
    tokenA
  );
  assert.strictEqual(createRoom1.status, 201);
  const room1Code = createRoom1.data.room.roomId;

  // Bob shouldn't access private room before invite/join
  const deniedPrivate = await request('GET', `/rooms/${room1Code}`, null, tokenB);
  assert.strictEqual(deniedPrivate.status, 403);

  // Alice invites Bob
  const inviteBob = await request(
    'POST',
    `/rooms/${room1Code}/invite`,
    { userId: userB._id },
    tokenA
  );
  assert.strictEqual(inviteBob.status, 200);

  // Bob sees notification
  const bobNotifs = await request('GET', '/notifications', null, tokenB);
  assert.strictEqual(bobNotifs.status, 200);
  assert(bobNotifs.data.unreadCount >= 1);
  const notifId = bobNotifs.data.notifications[0]._id;
  await request('PUT', `/notifications/${notifId}/read`, null, tokenB);

  // Bob joins Room 1
  const joinBob = await request('POST', '/rooms/join', { roomId: room1Code }, tokenB);
  assert.strictEqual(joinBob.status, 200);

  // Pending Gmail invite before user registers
  const pendingInvite = await request(
    'POST',
    `/rooms/${room1Code}/invite`,
    { identifier: 'friend@gmail.com' },
    tokenA
  );
  assert.strictEqual(pendingInvite.status, 200);
  assert.strictEqual(pendingInvite.data.pendingEmailInvite, true);

  const regFriend = await request('POST', '/auth/register', {
    name: 'Friend User',
    email: 'friend@gmail.com',
    password: 'password123',
  });
  assert.strictEqual(regFriend.status, 201);
  const friendNotifs = await request('GET', '/notifications', null, regFriend.data.token);
  assert.strictEqual(friendNotifs.status, 200);
  assert(friendNotifs.data.unreadCount >= 1);
  const friendPrivateAccess = await request('GET', `/rooms/${room1Code}`, null, regFriend.data.token);
  assert.strictEqual(friendPrivateAccess.status, 200);

  // Charlie creates Room 2
  const createRoom2 = await request(
    'POST',
    '/rooms',
    { name: 'Charlie Room', visibility: 'public', language: 'python' },
    tokenC
  );
  assert.strictEqual(createRoom2.status, 201);
  const room2Code = createRoom2.data.room.roomId;
  console.log('✓ Coding rooms, private access control, invite & notifications passed');

  // 9. Socket.IO Real-time Code Sync & Room Isolation + Chat Persistence
  const sockA = ioClient(socketUrl, { auth: { token: tokenA }, transports: ['websocket'] });
  const sockB = ioClient(socketUrl, { auth: { token: tokenB }, transports: ['websocket'] });
  const sockC = ioClient(socketUrl, { auth: { token: tokenC }, transports: ['websocket'] });

  await Promise.all([
    new Promise((res) => sockA.on('connect', res)),
    new Promise((res) => sockB.on('connect', res)),
    new Promise((res) => sockC.on('connect', res)),
  ]);

  await Promise.all([
    new Promise((res) => sockA.emit('room:join', { roomId: room1Code }, res)),
    new Promise((res) => sockB.emit('room:join', { roomId: room1Code }, res)),
    new Promise((res) => sockC.emit('room:join', { roomId: room2Code }, res)),
  ]);

  let charlieReceivedRoom1Code = false;
  sockC.on('code:update', () => {
    charlieReceivedRoom1Code = true;
  });

  const bobCodePromise = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Bob did not receive code:update')), 3000);
    sockB.once('code:update', (payload) => {
      clearTimeout(t);
      resolve(payload);
    });
  });

  sockA.emit('code:change', {
    roomId: room1Code,
    code: 'console.log("real-time sync works!");',
    language: 'javascript',
  });

  const bobGotCode = await bobCodePromise;
  assert.strictEqual(bobGotCode.code, 'console.log("real-time sync works!");');
  await new Promise((r) => setTimeout(r, 200));
  assert.strictEqual(charlieReceivedRoom1Code, false, 'Charlie in Room 2 must NOT receive Room 1 updates');

  // Chat test via socket
  const bobChatPromise = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Bob did not receive chat:message')), 3000);
    sockB.once('chat:message', (msg) => {
      clearTimeout(t);
      resolve(msg);
    });
  });

  sockA.emit('chat:send', { roomId: room1Code, content: 'Hey Bob, check line 1!' });
  const chatMsg = await bobChatPromise;
  assert.strictEqual(chatMsg.content, 'Hey Bob, check line 1!');

  // Verify message persisted in MongoDB
  const roomMessages = await request('GET', `/messages/${room1Code}`, null, tokenB);
  assert.strictEqual(roomMessages.status, 200);
  assert.strictEqual(roomMessages.data.messages.length, 1);

  sockA.disconnect();
  sockB.disconnect();
  sockC.disconnect();
  console.log('✓ Socket.IO real-time sync, room isolation, and chat persistence passed');

  // 10. Non-creator cannot delete Room 1; Creator can delete Room 1
  const bobDeleteFail = await request('DELETE', `/rooms/${room1Code}`, null, tokenB);
  assert.strictEqual(bobDeleteFail.status, 403);
  const aliceDeleteOk = await request('DELETE', `/rooms/${room1Code}`, null, tokenA);
  assert.strictEqual(aliceDeleteOk.status, 200);

  // Dashboard stats
  const dash = await request('GET', '/dashboard/stats', null, tokenA);
  assert.strictEqual(dash.status, 200);
  assert.strictEqual(dash.data.stats.totalProjects, 1);

  // Execute endpoint validation (without RapidAPI key configured)
  const execCheck = await request(
    'POST',
    '/execute',
    { language: 'python', sourceCode: 'print(1)' },
    tokenA
  );
  assert(execCheck.status === 503 || execCheck.status === 200);
  console.log('✓ Authorization, dashboard stats, and execute validation passed');

  // Cleanup
  await request('DELETE', `/projects/${projId}`, null, tokenA);
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await memServer.stop();
  console.log('\nALL CODECONNECT INTEGRATION TESTS PASSED!');
};

runTests().catch(async (err) => {
  console.error('Test failed:', err);
  if (server) server.close();
  await mongoose.disconnect().catch(() => {});
  if (memServer) await memServer.stop().catch(() => {});
  process.exit(1);
});
