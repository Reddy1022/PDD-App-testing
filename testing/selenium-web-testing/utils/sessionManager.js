const { createChromeDriver } = require('./driverFactory');
const config = require('../config/testConfig');

const stamp = Date.now();

const session = {
  driver: null,
  driverB: null,
  ctx: {
    userA: {
      name: 'QA Alpha',
      username: `qa_a_${stamp}`,
      email: `qa_a_${stamp}@codeconnect.test`,
      password: 'Password@123',
      token: '',
    },
    userB: {
      name: 'QA Beta',
      username: `qa_b_${stamp}`,
      email: `qa_b_${stamp}@codeconnect.test`,
      password: 'Password@123',
      token: '',
      profileUrl: '',
    },
    userC: {
      name: 'QA Gamma',
      username: `qa_c_${stamp}`,
      email: `qa_c_${stamp}@codeconnect.test`,
      password: 'Password@123',
    },
    quickRoomId: '',
    publicRoomId: '',
    privateRoomId: '',
    isolatedRoomId: '',
    preloadedRoomId: '',
    starterProjectId: '',
    pythonProjectId: '',
    htmlProjectId: '',
  },
};

async function initPrimarySession() {
  if (session.driver) return session.driver;
  const health = await fetch(`${config.API_URL}/health`);
  if (!health.ok) {
    throw new Error(`CodeConnect backend is not healthy at ${config.API_URL}/health`);
  }
  await fetch(config.BASE_URL).catch(() => {});
  session.driver = await createChromeDriver();
  await session.driver.get(config.BASE_URL).catch(() => {});
  await session.driver.sleep(1000);
  return session.driver;
}

async function getSecondaryDriver() {
  if (!session.driverB) {
    session.driverB = await createChromeDriver();
  }
  return session.driverB;
}

async function apiRequest(method, endpoint, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${config.API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function closeAllSessions() {
  const closers = [];
  if (session.driverB) {
    closers.push(session.driverB.quit().catch(() => {}));
    session.driverB = null;
  }
  if (session.driver) {
    closers.push(session.driver.quit().catch(() => {}));
    session.driver = null;
  }
  await Promise.all(closers);
}

module.exports = {
  session,
  initPrimarySession,
  getSecondaryDriver,
  apiRequest,
  closeAllSessions,
};
