const fs = require('fs');
const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '..', '..', 'backend', '.env'),
});
process.env.API_RATE_LIMIT_MAX = process.env.API_RATE_LIMIT_MAX || '1000000';
process.env.AUTH_RATE_LIMIT_MAX = process.env.AUTH_RATE_LIMIT_MAX || '1000000';

const mongoose = require('../../backend/node_modules/mongoose');
const { MongoMemoryServer } = require('../../backend/node_modules/mongodb-memory-server');
const { createServer } = require('../../backend/server');

const REPORTS_DIR = path.join(__dirname, 'reports');
const RESULTS_FILE = path.join(REPORTS_DIR, 'performance-results.json');

function percentile(sorted, q) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))];
}

function summarize(latencies) {
  if (!latencies.length) {
    return { avgMs: 0, minMs: 0, maxMs: 0, medianMs: 0, p90Ms: 0, p95Ms: 0, p99Ms: 0 };
  }
  const s = [...latencies].sort((a, b) => a - b);
  const sum = s.reduce((a, b) => a + b, 0);
  return {
    avgMs: Number((sum / s.length).toFixed(2)),
    minMs: Number(s[0].toFixed(2)),
    maxMs: Number(s[s.length - 1].toFixed(2)),
    medianMs: Number(percentile(s, 0.5).toFixed(2)),
    p90Ms: Number(percentile(s, 0.9).toFixed(2)),
    p95Ms: Number(percentile(s, 0.95).toFixed(2)),
    p99Ms: Number(percentile(s, 0.99).toFixed(2)),
  };
}

async function main() {
  const maxVus = 100;
  const totalDurationSec = 60;
  const rampDurationSec = 15;
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const mongo = await MongoMemoryServer.create({
    binary: {
      downloadDir: path.join(__dirname, '..', '..', 'backend', 'node_modules', '.cache', 'mongodb-memory-server'),
    },
  });
  await mongoose.connect(mongo.getUri());
  const { server } = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  console.log(`Started isolated benchmark backend at ${baseUrl}`);

  try {
    const email = `perf_${Date.now()}@codeconnect.test`;
    const password = 'Password@123';
    const reg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Perf Benchmark',
        username: `perf_${Date.now()}`,
        email,
        password,
      }),
    });
    const regData = await reg.json();
    const token = regData.token;
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    const seedRoom = await (
      await fetch(`${baseUrl}/rooms`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ name: 'Perf Chat Room', language: 'javascript', visibility: 'public' }),
      })
    ).json();
    const roomId = seedRoom.room.roomId;

    const ops = [
      {
        name: 'Login',
        method: 'POST',
        path: '/auth/login',
        body: () => ({ email, password }),
        auth: false,
      },
      { name: 'Dashboard Retrieval', method: 'GET', path: '/dashboard/stats', auth: true },
      { name: 'Project Listing', method: 'GET', path: '/projects', auth: true },
      {
        name: 'Project Creation',
        method: 'POST',
        path: '/projects',
        body: (i) => ({ name: `LoadProj_${i}`, language: 'javascript', code: 'console.log(1);' }),
        auth: true,
      },
      {
        name: 'Room Creation',
        method: 'POST',
        path: '/rooms',
        body: (i) => ({ name: `LoadRoom_${i}`, language: 'python', visibility: 'public' }),
        auth: true,
      },
      {
        name: 'Room Joining',
        method: 'POST',
        path: '/rooms/join',
        body: () => ({ roomId }),
        auth: true,
      },
      {
        name: 'Message Sending',
        method: 'POST',
        path: '/messages',
        body: (i) => ({ roomId, content: `Load test message #${i}` }),
        auth: true,
      },
      { name: 'Message Retrieval', method: 'GET', path: `/messages/${roomId}`, auth: true },
    ];

    const opStats = ops.map((o) => ({ ...o, requests: 0, ok: 0, fail: 0, bytes: 0, latencies: [] }));
    const buckets = Array.from({ length: 12 }, (_, i) => ({
      window: `${i * 5}s-${(i + 1) * 5}s`,
      requests: 0,
      errors: 0,
      latencies: [],
      activeVus: 0,
    }));

    const allLatencies = [];
    let totalRequests = 0;
    let successfulRequests = 0;
    let failedRequests = 0;
    let totalBytes = 0;

    console.log(`Executing Performance Load Test: gradual ramp-up to ${maxVus} VUs over ${rampDurationSec}s, total ${totalDurationSec}s...`);
    const startedAt = new Date();
    const startPerf = performance.now();
    const stopAt = startPerf + totalDurationSec * 1000;

    const runVu = async (vuIndex) => {
      // Gradual ramp-up delay proportional to VU index over rampDurationSec
      const delayMs = (vuIndex / maxVus) * rampDurationSec * 1000;
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));

      let iter = 0;
      while (performance.now() < stopAt) {
        const op = opStats[(vuIndex + iter) % opStats.length];
        iter += 1;

        const reqStart = performance.now();
        let ok = false;
        let bytes = 0;
        try {
          const res = await fetch(`${baseUrl}${op.path}`, {
            method: op.method,
            headers: op.auth ? authHeaders : { 'Content-Type': 'application/json' },
            body: op.body ? JSON.stringify(op.body(`${vuIndex}_${iter}`)) : undefined,
          });
          const buf = await res.arrayBuffer();
          bytes = buf.byteLength;
          ok = res.status >= 200 && res.status < 300;
        } catch {
          ok = false;
        }
        const elapsed = performance.now() - reqStart;
        const bIdx = Math.min(11, Math.max(0, Math.floor((reqStart - startPerf) / 5000)));

        totalRequests += 1;
        totalBytes += bytes;
        allLatencies.push(elapsed);
        op.requests += 1;
        op.bytes += bytes;
        op.latencies.push(elapsed);

        buckets[bIdx].requests += 1;
        buckets[bIdx].latencies.push(elapsed);
        buckets[bIdx].activeVus = Math.min(maxVus, Math.ceil((((bIdx + 1) * 5) / rampDurationSec) * maxVus));

        if (ok) {
          successfulRequests += 1;
          op.ok += 1;
        } else {
          failedRequests += 1;
          op.fail += 1;
          buckets[bIdx].errors += 1;
        }
      }
    };

    await Promise.all(Array.from({ length: maxVus }, (_, i) => runVu(i)));
    const finishedAt = new Date();
    const actualDurationSec = (performance.now() - startPerf) / 1000;
    const summaryStats = summarize(allLatencies);
    const errorPct = Number(((failedRequests / Math.max(1, totalRequests)) * 100).toFixed(2));
    const rps = Number((totalRequests / actualDurationSec).toFixed(2));
    const throughputKbPerSec = Number(((totalBytes / 1024) / actualDurationSec).toFixed(2));

    const endpointResults = opStats.map((o) => {
      const s = summarize(o.latencies);
      return {
        operation: o.name,
        endpoint: `${o.method} ${o.path}`,
        requests: o.requests,
        successful: o.ok,
        failed: o.fail,
        rps: Number((o.requests / actualDurationSec).toFixed(2)),
        throughputKbSec: Number(((o.bytes / 1024) / actualDurationSec).toFixed(2)),
        meetsTarget300Ms: s.avgMs <= 300,
        ...s,
      };
    });

    const intervalResults = buckets.map((b) => ({
      window: b.window,
      activeVus: b.activeVus,
      requests: b.requests,
      rps: Number((b.requests / 5).toFixed(2)),
      errors: b.errors,
      ...summarize(b.latencies),
    }));

    const out = {
      tool: 'Node.js 100-VU Gradual Ramp-Up Load Driver (k6 & JMeter scripts also provided)',
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      virtualUsers: maxVus,
      rampUpSeconds: rampDurationSec,
      durationSeconds: Number(actualDurationSec.toFixed(2)),
      totalRequests,
      successfulRequests,
      failedRequests,
      rps,
      ...summaryStats,
      errorPercentage: errorPct,
      throughputKbPerSec,
      targetMaxAvgMs: 300,
      meetsOverallTarget: summaryStats.avgMs <= 300 && errorPct < 1,
      endpoints: endpointResults,
      intervals: intervalResults,
    };

    fs.writeFileSync(RESULTS_FILE, JSON.stringify(out, null, 2));
    fs.writeFileSync(path.join(REPORTS_DIR, 'node-load-summary.json'), JSON.stringify(out, null, 2));
    console.log('\n================ PERFORMANCE TEST RESULTS ================');
    console.log(`Virtual Users        : ${out.virtualUsers} (Ramp-up: ${out.rampUpSeconds}s, Total: ${out.durationSeconds}s)`);
    console.log(`Total Requests       : ${out.totalRequests} (OK: ${out.successfulRequests}, Fail: ${out.failedRequests})`);
    console.log(`Requests/Sec (RPS)   : ${out.rps} | Throughput: ${out.throughputKbPerSec} KB/s`);
    console.log(`Latency (ms)         : Avg=${out.avgMs} | Min=${out.minMs} | Med=${out.medianMs} | p90=${out.p90Ms} | p95=${out.p95Ms} | p99=${out.p99Ms} | Max=${out.maxMs}`);
    console.log(`Error Percentage     : ${out.errorPercentage}%`);
    console.log(`Meets <=300ms Target : ${out.meetsOverallTarget ? 'YES' : 'NO'}`);
    console.log(`Saved                : ${RESULTS_FILE}`);
    console.log('==========================================================\n');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect().catch(() => {});
    await mongo.stop().catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
