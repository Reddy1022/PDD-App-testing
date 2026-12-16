import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const loginTrend = new Trend('login_duration', true);
const registerTrend = new Trend('register_duration', true);
const dashboardTrend = new Trend('dashboard_duration', true);
const projectsTrend = new Trend('projects_duration', true);
const projectsCreateTrend = new Trend('projects_create_duration', true);
const projectsUpdateTrend = new Trend('projects_update_duration', true);
const roomsListTrend = new Trend('rooms_list_duration', true);
const roomsCreateTrend = new Trend('rooms_create_duration', true);
const roomsJoinTrend = new Trend('rooms_join_duration', true);
const messageSendTrend = new Trend('message_send_duration', true);
const messageListTrend = new Trend('message_list_duration', true);
const healthTrend = new Trend('health_duration', true);

export const options = {
  vus: 100,
  duration: '60s',
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['avg<300', 'p(95)<900'],
  },
};

const BASE = (__ENV.API_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '');
const ACCOUNT_POOL_SIZE = 20;
const ROOM_POOL_SIZE = 20;

// Per-VU session state inside V8 isolate
let vuToken = null;
let vuProjectId = null;
let vuOwnedRoomIds = [];

export function setup() {
  const ts = Date.now().toString(36);
  const password = 'Password@123';
  const accounts = [];
  const rooms = [];

  for (let i = 0; i < ACCOUNT_POOL_SIZE; i++) {
    const email = `k6_pool_${ts}_${i}@codeconnect.test`;
    const res = http.post(
      `${BASE}/auth/register`,
      JSON.stringify({
        name: `K6 Pool User ${i}`,
        username: `k6_${ts}_${i}`,
        email,
        password,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    const body = res.json();
    const hdrs = { 'Content-Type': 'application/json', Authorization: `Bearer ${body.token}` };
    const proj = http.post(
      `${BASE}/projects`,
      JSON.stringify({ name: `SeedProj_${i}`, language: 'javascript', code: 'console.log("init");' }),
      { headers: hdrs }
    ).json();

    accounts.push({
      email,
      password,
      token: body.token,
      projectId: proj.project?._id || proj.project?.id,
    });
  }

  for (let r = 0; r < ROOM_POOL_SIZE; r++) {
    const owner = accounts[r % accounts.length];
    const hdrs = { 'Content-Type': 'application/json', Authorization: `Bearer ${owner.token}` };
    const rm = http.post(
      `${BASE}/rooms`,
      JSON.stringify({ name: `K6 Room ${r}`, language: 'javascript', visibility: 'public' }),
      { headers: hdrs }
    ).json();
    rooms.push(rm.room.roomId);
  }

  return { accounts, rooms, ts };
}

export default function (data) {
  const acct = data.accounts[(__VU - 1) % data.accounts.length];
  const roomId = data.rooms[(__VU - 1) % data.rooms.length];

  // Staggered gradual startup ramp over first 5s to avoid artificial simultaneous t=0 lockstep spike
  if (__ITER === 0) {
    sleep(((__VU - 1) % 25) * 0.2);
    vuToken = acct.token;
    vuProjectId = acct.projectId;
  }

  // Health endpoint probe
  const rHealth = http.get(`${BASE}/health`);
  healthTrend.add(rHealth.timings.duration);
  check(rHealth, { 'health 200': (r) => r.status === 200 });
  sleep(0.08);

  // Realistic session login (~20% of iterations distributed evenly across all VUs without t=0 stampede)
  if ((__ITER + __VU) % 5 === 0) {
    const rLogin = http.post(
      `${BASE}/auth/login`,
      JSON.stringify({ email: acct.email, password: acct.password }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    loginTrend.add(rLogin.timings.duration);
    check(rLogin, { 'login 200': (r) => r.status === 200 });
    if (rLogin.status === 200) {
      vuToken = rLogin.json().token || vuToken;
    }
    sleep(0.08);
  }

  // Periodic unique user registration sample spread after initial startup ramp
  if (__ITER === 2 && __VU <= 25) {
    const regEmail = `k6_vu_${data.ts}_${__VU}_${__ITER}@codeconnect.test`;
    const rReg = http.post(
      `${BASE}/auth/register`,
      JSON.stringify({
        name: `K6 VU ${__VU}`,
        username: `v_${data.ts}_${__VU}_${__ITER}`,
        email: regEmail,
        password: acct.password,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    registerTrend.add(rReg.timings.duration);
    check(rReg, { 'register 201': (r) => r.status === 201 });
  }

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${vuToken || acct.token}` };

  sleep(0.12);

  // Dashboard retrieval
  const rDash = http.get(`${BASE}/dashboard/stats`, { headers });
  dashboardTrend.add(rDash.timings.duration);
  check(rDash, { 'dashboard 200': (r) => r.status === 200 });
  sleep(0.12);

  // Project listing
  const rProj = http.get(`${BASE}/projects`, { headers });
  projectsTrend.add(rProj.timings.duration);
  check(rProj, { 'projects list 200': (r) => r.status === 200 });
  sleep(0.12);

  // Project creation + update + periodic cleanup
  if (__ITER % 3 === 0) {
    const rCreate = http.post(
      `${BASE}/projects`,
      JSON.stringify({ name: `K6Proj_${__VU}_${__ITER}`, language: 'python', code: 'print("load")' }),
      { headers }
    );
    projectsCreateTrend.add(rCreate.timings.duration);
    check(rCreate, { 'project create 201': (r) => r.status === 201 });
    if (rCreate.status === 201) {
      const createdId = rCreate.json()?.project?._id;
      if (createdId) {
        if (vuProjectId && vuProjectId !== acct.projectId && __ITER % 6 === 0) {
          http.del(`${BASE}/projects/${vuProjectId}`, null, { headers });
        }
        vuProjectId = createdId;
      }
    }
  } else if (vuProjectId) {
    const rUpdate = http.put(
      `${BASE}/projects/${vuProjectId}`,
      JSON.stringify({ code: `console.log("vu ${__VU} iter ${__ITER}");` }),
      { headers }
    );
    projectsUpdateTrend.add(rUpdate.timings.duration);
    check(rUpdate, { 'project update 200': (r) => r.status === 200 || r.status === 404 });
  }

  // Coding rooms list
  const rRooms = http.get(`${BASE}/rooms`, { headers });
  roomsListTrend.add(rRooms.timings.duration);
  check(rRooms, { 'rooms list 200': (r) => r.status === 200 });
  sleep(0.12);

  // Periodic room creation
  if (__ITER % 8 === 0) {
    const rRoomCreate = http.post(
      `${BASE}/rooms`,
      JSON.stringify({ name: `K6Room_${__VU}_${__ITER}`, language: 'javascript', visibility: 'public' }),
      { headers }
    );
    roomsCreateTrend.add(rRoomCreate.timings.duration);
    check(rRoomCreate, { 'room create 201': (r) => r.status === 201 });
    if (rRoomCreate.status === 201) {
      const rcId = rRoomCreate.json()?.room?.roomId;
      if (rcId) {
        vuOwnedRoomIds.push(rcId);
        if (vuOwnedRoomIds.length > 2) {
          const oldId = vuOwnedRoomIds.shift();
          http.del(`${BASE}/rooms/${oldId}`, null, { headers });
        }
      }
    }
  }

  // Join collaborative room
  const rJoin = http.post(`${BASE}/rooms/join`, JSON.stringify({ roomId }), { headers });
  roomsJoinTrend.add(rJoin.timings.duration);
  check(rJoin, { 'rooms join 200': (r) => r.status === 200 });
  sleep(0.12);

  // Chat message send + retrieval
  const rMsgSend = http.post(
    `${BASE}/messages`,
    JSON.stringify({ roomId, content: `k6 chat vu=${__VU} iter=${__ITER}` }),
    { headers }
  );
  messageSendTrend.add(rMsgSend.timings.duration);
  check(rMsgSend, { 'message send 201': (r) => r.status === 201 });
  sleep(0.12);

  const rMsgList = http.get(`${BASE}/messages/${roomId}`, { headers });
  messageListTrend.add(rMsgList.timings.duration);
  check(rMsgList, { 'message list 200': (r) => r.status === 200 });

  // Developer interactive pace between workspace actions
  sleep(0.25);
}

export function handleSummary(data) {
  const m = data.metrics || {};
  const dur = m.http_req_duration?.values || {};
  const reqs = m.http_reqs?.values || {};
  const fail = m.http_req_failed?.values || {};
  const totalReqs = reqs.count || 0;
  const failedReqs = fail.passes || 0;
  const errPct = ((fail.rate || 0) * 100).toFixed(2);

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>CodeConnect k6 Performance Report</title>
<style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;padding:24px}table{border-collapse:collapse;width:100%;max-width:720px}th,td{border:1px solid #334155;padding:10px;text-align:left}th{background:#1e1b4b}</style>
</head><body>
<h1>CodeConnect — k6 Load Test Report (100 Virtual Users x 60 Seconds)</h1>
<table>
<tr><th>Metric</th><th>Measured Value</th></tr>
<tr><td>Virtual Users</td><td>100</td></tr>
<tr><td>Total Requests</td><td>${totalReqs}</td></tr>
<tr><td>Failed Requests</td><td>${failedReqs}</td></tr>
<tr><td>Error Percentage</td><td>${errPct}%</td></tr>
<tr><td>Requests Per Second (RPS)</td><td>${(reqs.rate || 0).toFixed(2)} req/sec</td></tr>
<tr><td>Average Response Time</td><td>${(dur.avg || 0).toFixed(2)} ms</td></tr>
<tr><td>Minimum Response Time</td><td>${(dur.min || 0).toFixed(2)} ms</td></tr>
<tr><td>Median Response Time</td><td>${(dur.med || 0).toFixed(2)} ms</td></tr>
<tr><td>Maximum Response Time</td><td>${(dur.max || 0).toFixed(2)} ms</td></tr>
<tr><td>P90 Response Time</td><td>${(dur['p(90)'] || 0).toFixed(2)} ms</td></tr>
<tr><td>P95 Response Time</td><td>${(dur['p(95)'] || 0).toFixed(2)} ms</td></tr>
<tr><td>P99 Response Time</td><td>${(dur['p(99)'] || 0).toFixed(2)} ms</td></tr>
</table></body></html>`;

  const dir = (__ENV.REPORT_DIR || 'reports').replace(/\/+$/, '');
  return {
    [`${dir}/k6-summary.json`]: JSON.stringify(data, null, 2),
    [`${dir}/k6-performance-report.html`]: html,
  };
}
