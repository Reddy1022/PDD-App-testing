import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const loginTrend = new Trend('login_duration', true);
const dashboardTrend = new Trend('dashboard_duration', true);
const projectsTrend = new Trend('projects_duration', true);
const projectsCreateTrend = new Trend('projects_create_duration', true);
const roomsListTrend = new Trend('rooms_list_duration', true);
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
  },
};

const BASE = (__ENV.API_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '');

export function setup() {
  const email = `k6_${Date.now()}@codeconnect.test`;
  const password = 'Password@123';
  const res = http.post(
    `${BASE}/auth/register`,
    JSON.stringify({
      name: 'K6 Load User',
      username: `k6_${Date.now()}`,
      email,
      password,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  const body = res.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${body.token}` };
  const room = http.post(
    `${BASE}/rooms`,
    JSON.stringify({ name: 'K6 Baseline Room', language: 'javascript', visibility: 'public' }),
    { headers }
  ).json();
  return { token: body.token, roomId: room.room.roomId, email, password };
}

export default function (data) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token}` };

  const rHealth = http.get(`${BASE}/health`);
  healthTrend.add(rHealth.timings.duration);
  check(rHealth, { 'health 200': (r) => r.status === 200 });

  const rLogin = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ email: data.email, password: data.password }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  loginTrend.add(rLogin.timings.duration);
  check(rLogin, { 'login 200': (r) => r.status === 200 });

  const rDash = http.get(`${BASE}/dashboard/stats`, { headers });
  dashboardTrend.add(rDash.timings.duration);
  check(rDash, { 'dashboard 200': (r) => r.status === 200 });

  const rProj = http.get(`${BASE}/projects`, { headers });
  projectsTrend.add(rProj.timings.duration);
  check(rProj, { 'projects list 200': (r) => r.status === 200 });

  if (__ITER % 4 === 0) {
    const rCreate = http.post(
      `${BASE}/projects`,
      JSON.stringify({ name: `K6Proj_${__VU}_${__ITER}`, language: 'python', code: 'print(1)' }),
      { headers }
    );
    projectsCreateTrend.add(rCreate.timings.duration);
    check(rCreate, { 'project create 201': (r) => r.status === 201 });
  }

  const rRooms = http.get(`${BASE}/rooms`, { headers });
  roomsListTrend.add(rRooms.timings.duration);
  check(rRooms, { 'rooms list 200': (r) => r.status === 200 });

  const rJoin = http.post(`${BASE}/rooms/join`, JSON.stringify({ roomId: data.roomId }), { headers });
  roomsJoinTrend.add(rJoin.timings.duration);
  check(rJoin, { 'rooms join 200': (r) => r.status === 200 });

  const rMsgSend = http.post(
    `${BASE}/messages`,
    JSON.stringify({ roomId: data.roomId, content: 'k6 ping' }),
    { headers }
  );
  messageSendTrend.add(rMsgSend.timings.duration);
  check(rMsgSend, { 'message send 201': (r) => r.status === 201 });

  const rMsgList = http.get(`${BASE}/messages/${data.roomId}`, { headers });
  messageListTrend.add(rMsgList.timings.duration);
  check(rMsgList, { 'message list 200': (r) => r.status === 200 });

  sleep(0.1);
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
