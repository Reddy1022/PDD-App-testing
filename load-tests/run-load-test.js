const path = require('path');

// Load backend env & raise API rate limit ONLY for dedicated benchmark server instance
require('../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '..', 'backend', '.env'),
});
process.env.API_RATE_LIMIT_MAX = process.env.API_RATE_LIMIT_MAX || '1000000';
process.env.DEV_RESET_PREVIEW = 'true';

const mongoose = require('../backend/node_modules/mongoose');
const { MongoMemoryServer } = require('../backend/node_modules/mongodb-memory-server');
const { createServer } = require('../backend/server');
const { generateLoadExcelReport } = require('./utils/loadExcelReporter');

function parseArgs() {
  const args = process.argv.slice(2);
  let vus = Number(process.env.VUS || 100);
  let durationSec = Number(process.env.DURATION_SEC || 60);
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--vus' && args[i + 1]) vus = Number(args[i + 1]);
    if (args[i] === '--duration' && args[i + 1]) durationSec = Number(args[i + 1]);
  }
  return { vus, durationSec };
}

function summarize(latencies) {
  if (latencies.length === 0) {
    return { avgMs: 0, minMs: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0 };
  }
  const sorted = [...latencies].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))];
  return {
    avgMs: sum / sorted.length,
    minMs: sorted[0],
    p50Ms: pick(0.5),
    p95Ms: pick(0.95),
    p99Ms: pick(0.99),
    maxMs: sorted[sorted.length - 1],
  };
}

async function seedLoadTestUser(baseUrl) {
  const stamp = Date.now();
  const payload = {
    name: 'Load Benchmark User',
    username: `load_vu_${stamp}`,
    email: `load_vu_${stamp}@codeconnect.test`,
    password: 'Password@123',
  };
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const regData = await regRes.json();
  if (!regRes.ok || !regData.token) {
    throw new Error(`Failed to seed benchmark user: HTTP ${regRes.status}`);
  }

  const token = regData.token;
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  await fetch(`${baseUrl}/projects`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Load Benchmark Project',
      description: 'Seeded project for baseline load test',
      language: 'javascript',
      code: 'console.log("load test");',
    }),
  });

  const roomRes = await fetch(`${baseUrl}/rooms`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Load Benchmark Room',
      description: 'Seeded room for 100 VU baseline load test',
      language: 'javascript',
      visibility: 'public',
    }),
  });
  const roomData = await roomRes.json();
  const roomId = roomData?.room?.roomId || '';

  return { token, roomId };
}

async function main() {
  const { vus, durationSec } = parseArgs();
  let ownedServer = null;
  let ownedMongo = null;
  let targetUrl = process.env.LOAD_TARGET_URL || '';

  if (!targetUrl) {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codeconnect_load';
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    } catch {
      ownedMongo = await MongoMemoryServer.create({
        binary: {
          downloadDir: path.join(__dirname, '..', 'backend', 'node_modules', '.cache', 'mongodb-memory-server'),
        },
      });
      await mongoose.connect(ownedMongo.getUri());
    }
    const { server } = createServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    ownedServer = server;
    targetUrl = `http://127.0.0.1:${port}/api`;
    console.log(`Started CodeConnect benchmark server at ${targetUrl}`);
  } else {
    console.log(`Targeting external server at ${targetUrl}`);
  }

  try {
    const { token, roomId } = await seedLoadTestUser(targetUrl);
    const headers = { Authorization: `Bearer ${token}` };

    const targets = [
      { name: 'Health Check', method: 'GET', path: '/health', auth: false },
      { name: 'Dashboard Stats', method: 'GET', path: '/dashboard/stats', auth: true },
      { name: 'Projects List', method: 'GET', path: '/projects', auth: true },
      { name: 'Coding Rooms List', method: 'GET', path: '/rooms', auth: true },
      { name: 'Explore Developers', method: 'GET', path: '/users', auth: true },
      { name: 'Notifications Feed', method: 'GET', path: '/notifications', auth: true },
    ];
    if (roomId) {
      targets.push({ name: 'Room Messages', method: 'GET', path: `/messages/${roomId}`, auth: true });
    }

    const endpointStats = targets.map((t) => ({
      ...t,
      requests: 0,
      ok: 0,
      errors: 0,
      latencies: [],
    }));

    const bucketMs = 5000;
    const numBuckets = Math.max(1, Math.ceil((durationSec * 1000) / bucketMs));
    const buckets = Array.from({ length: numBuckets }, (_, i) => ({
      window: `${i * 5}s - ${(i + 1) * 5}s`,
      requests: 0,
      errors: 0,
      latencies: [],
    }));

    const allLatencies = [];
    let totalRequests = 0;
    let successRequests = 0;
    let failedRequests = 0;

    console.log(`\nRunning Baseline Load Test: ${vus} concurrent virtual users for ${durationSec}s...\n`);
    const startedAt = new Date();
    const startPerf = performance.now();
    const stopAt = startPerf + durationSec * 1000;

    const runVirtualUser = async (vuIndex) => {
      let step = vuIndex;
      while (performance.now() < stopAt) {
        const ep = endpointStats[step % endpointStats.length];
        step += 1;

        const reqStart = performance.now();
        let isOk = false;
        try {
          const res = await fetch(`${targetUrl}${ep.path}`, {
            method: ep.method,
            headers: ep.auth ? headers : undefined,
          });
          await res.arrayBuffer();
          isOk = res.status >= 200 && res.status < 300;
        } catch {
          isOk = false;
        }
        const elapsedMs = performance.now() - reqStart;
        const sinceStartMs = reqStart - startPerf;
        const bIdx = Math.min(numBuckets - 1, Math.max(0, Math.floor(sinceStartMs / bucketMs)));

        totalRequests += 1;
        ep.requests += 1;
        ep.latencies.push(elapsedMs);
        allLatencies.push(elapsedMs);

        buckets[bIdx].requests += 1;
        buckets[bIdx].latencies.push(elapsedMs);

        if (isOk) {
          successRequests += 1;
          ep.ok += 1;
        } else {
          failedRequests += 1;
          ep.errors += 1;
          buckets[bIdx].errors += 1;
        }
      }
    };

    await Promise.all(Array.from({ length: vus }, (_, i) => runVirtualUser(i)));
    const finishedAt = new Date();
    const actualDurationSec = (performance.now() - startPerf) / 1000;

    const latSummary = summarize(allLatencies);
    const overall = {
      totalRequests,
      successRequests,
      failedRequests,
      errorRatePct: (failedRequests / Math.max(1, totalRequests)) * 100,
      rps: totalRequests / actualDurationSec,
      ...latSummary,
    };

    const endpointsOut = endpointStats.map((ep) => ({
      name: ep.name,
      method: ep.method,
      path: ep.path,
      requests: ep.requests,
      ok: ep.ok,
      errors: ep.errors,
      rps: ep.requests / actualDurationSec,
      ...summarize(ep.latencies),
    }));

    const intervalsOut = buckets.map((b) => ({
      window: b.window,
      requests: b.requests,
      rps: b.requests / 5,
      errors: b.errors,
      ...summarize(b.latencies),
    }));

    const reportPath = path.join(__dirname, 'reports', 'CodeConnect_Load_Test_Report.xlsx');
    await generateLoadExcelReport({
      outputPath: reportPath,
      targetUrl,
      vus,
      durationSec,
      actualDurationSec,
      startedAt,
      finishedAt,
      overall,
      endpoints: endpointsOut,
      intervals: intervalsOut,
    });

    console.log('================ BASELINE LOAD TEST SUMMARY ================');
    console.log(`Virtual Users (Concurrent): ${vus}`);
    console.log(`Duration                  : ${actualDurationSec.toFixed(2)}s`);
    console.log(`Total Requests            : ${overall.totalRequests}`);
    console.log(`Successful (2xx)          : ${overall.successRequests}`);
    console.log(`Failed                    : ${overall.failedRequests} (${overall.errorRatePct.toFixed(2)}%)`);
    console.log(`Requests Per Second (RPS) : ${overall.rps.toFixed(2)} req/sec`);
    console.log(`Response Time — Avg       : ${overall.avgMs.toFixed(2)} ms`);
    console.log(`Response Time — Min       : ${overall.minMs.toFixed(2)} ms`);
    console.log(`Response Time — p95       : ${overall.p95Ms.toFixed(2)} ms`);
    console.log(`Response Time — Max       : ${overall.maxMs.toFixed(2)} ms`);
    console.log(`Excel Report Generated    : ${reportPath}`);
    console.log('============================================================\n');

    if (overall.errorRatePct >= 1) {
      process.exitCode = 1;
    }
  } finally {
    if (ownedServer) {
      await new Promise((resolve) => ownedServer.close(resolve));
      await mongoose.disconnect().catch(() => {});
    }
    if (ownedMongo) {
      await ownedMongo.stop().catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error('Fatal Load Test Error:', err);
  process.exit(1);
});
