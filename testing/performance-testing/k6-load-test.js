import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 100 }, // Gradual ramp-up to 100 virtual users
    { duration: '45s', target: 100 }, // Sustained 100 virtual users (1 minute total)
  ],
  thresholds: {
    http_req_duration: ['avg<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE = __ENV.API_URL || 'http://127.0.0.1:5000/api';

export function setup() {
  const res = http.post(
    `${BASE}/auth/register`,
    JSON.stringify({
      name: 'K6 Load User',
      username: `k6_${Date.now()}`,
      email: `k6_${Date.now()}@codeconnect.test`,
      password: 'Password@123',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  const body = res.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${body.token}` };
  const room = http.post(
    `${BASE}/rooms`,
    JSON.stringify({ name: 'K6 Room', language: 'javascript', visibility: 'public' }),
    { headers }
  ).json();
  return { token: body.token, roomId: room.room.roomId, email: body.user.email };
}

export default function (data) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token}` };
  check(http.get(`${BASE}/dashboard/stats`, { headers }), { 'dashboard 200': (r) => r.status === 200 });
  check(http.get(`${BASE}/projects`, { headers }), { 'projects 200': (r) => r.status === 200 });
  check(http.post(`${BASE}/messages`, JSON.stringify({ roomId: data.roomId, content: 'k6 ping' }), { headers }), { 'msg 201': (r) => r.status === 201 });
  check(http.get(`${BASE}/messages/${data.roomId}`, { headers }), { 'msg list 200': (r) => r.status === 200 });
  sleep(0.2);
}
