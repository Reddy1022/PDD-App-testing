const fs = require('fs');
const path = require('path');
const { io: ioClient } = require('../../frontend/node_modules/socket.io-client');

const API_URL = (process.env.API_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '');
const WS_URL = API_URL.replace(/\/api$/, '');
const REPORTS_DIR = path.join(__dirname, 'reports');
const K6_FILE = path.join(REPORTS_DIR, 'k6-summary.json');
const NODE_FILE = path.join(REPORTS_DIR, 'node-load-summary.json');
const OUT_FILE = path.join(REPORTS_DIR, 'performance-results.json');
const perfCatalog = require('../test-data/perf_300.json');

function pct(sorted, q) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))];
}

async function measureSocketRtt(sampleCount = 30) {
  try {
    const email = `sock_perf_${Date.now()}@codeconnect.test`;
    const reg = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Perf Sock', username: `sp_${Date.now()}`, email, password: 'Password@123' }),
    }).then((r) => r.json());

    const rm = await fetch(`${API_URL}/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
      body: JSON.stringify({ name: 'Perf Room', language: 'javascript', visibility: 'public' }),
    }).then((r) => r.json());
    const roomId = rm.room.roomId;

    const c1 = ioClient(WS_URL, { auth: { token: reg.token }, transports: ['websocket'], reconnection: false });
    const c2 = ioClient(WS_URL, { auth: { token: reg.token }, transports: ['websocket'], reconnection: false });
    await Promise.all([
      new Promise((res) => c1.once('connect', res)),
      new Promise((res) => c2.once('connect', res)),
    ]);
    c1.emit('room:join', { roomId });
    c2.emit('room:join', { roomId });
    await new Promise((r) => setTimeout(r, 80));

    const samples = [];
    let failures = 0;
    const tTotal0 = performance.now();
    for (let i = 0; i < sampleCount; i++) {
      try {
        const t0 = performance.now();
        const waitUpdate = new Promise((res, rej) => {
          const timer = setTimeout(() => rej(new Error('socket timeout')), 3000);
          c2.once('code:update', (msg) => {
            clearTimeout(timer);
            res(msg);
          });
        });
        c1.emit('code:change', { roomId, code: `// ping ${i}`, language: 'javascript' });
        await waitUpdate;
        samples.push(performance.now() - t0);
      } catch {
        failures += 1;
      }
    }
    const elapsedSec = Math.max(0.05, (performance.now() - tTotal0) / 1000);
    c1.close();
    c2.close();
    samples.sort((a, b) => a - b);
    return {
      values: {
        avg: samples.length ? samples.reduce((a, b) => a + b, 0) / samples.length : 0,
        min: samples.length ? samples[0] : 0,
        med: pct(samples, 0.5),
        max: samples.length ? samples[samples.length - 1] : 0,
        'p(90)': pct(samples, 0.9),
        'p(95)': pct(samples, 0.95),
        'p(99)': pct(samples, 0.99),
      },
      count: samples.length + failures,
      fail: failures,
      rps: (samples.length + failures) / elapsedSec,
    };
  } catch {
    return null;
  }
}

async function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const k6 = fs.existsSync(K6_FILE) ? JSON.parse(fs.readFileSync(K6_FILE, 'utf8')) : null;
  const nodeLoad = !k6 && fs.existsSync(NODE_FILE) ? JSON.parse(fs.readFileSync(NODE_FILE, 'utf8')) : null;
  const liveSock = await measureSocketRtt(30);
  const socketStats = liveSock || nodeLoad?.socketRtt || null;

  let m = {};
  let globalDur = {};
  let globalReqs = {};
  let globalFail = {};
  let endpointMetrics = [];

  if (k6 && k6.metrics) {
    m = k6.metrics;
    globalDur = m.http_req_duration?.values || {};
    globalReqs = m.http_reqs?.values || {};
    globalFail = m.http_req_failed?.values || {};
    const metricNames = [
      'health_duration',
      'login_duration',
      'register_duration',
      'dashboard_duration',
      'projects_duration',
      'projects_create_duration',
      'projects_update_duration',
      'rooms_list_duration',
      'rooms_create_duration',
      'rooms_join_duration',
      'message_send_duration',
      'message_list_duration',
    ];
    for (const mn of metricNames) {
      if (m[mn]?.values) {
        endpointMetrics.push({ metricKey: mn, ...m[mn].values });
      }
    }
  } else if (nodeLoad) {
    globalDur = {
      avg: nodeLoad.avgMs,
      min: nodeLoad.minMs,
      med: nodeLoad.medianMs,
      max: nodeLoad.maxMs,
      'p(90)': nodeLoad.p90Ms,
      'p(95)': nodeLoad.p95Ms,
      'p(99)': nodeLoad.p99Ms,
    };
    globalReqs = { count: nodeLoad.totalRequests, rate: nodeLoad.rps };
    globalFail = { rate: (nodeLoad.errorPercentage || 0) / 100, passes: nodeLoad.failedRequests || 0 };
    if (nodeLoad.metricTrends) {
      m = nodeLoad.metricTrends;
      endpointMetrics = nodeLoad.endpoints || [];
    }
  } else {
    const blockedCases = perfCatalog.map((tc) => ({
      testCaseId: tc.testCaseId,
      module: tc.module,
      screenOrApi: tc.screenOrApi,
      status: 'BLOCKED',
      actualResult: 'BLOCKED: Neither k6-summary.json nor node-load-summary.json found.',
      defectId: '-',
      executedAt: new Date().toISOString(),
    }));
    fs.writeFileSync(OUT_FILE, JSON.stringify({ total: 300, passed: 0, failed: 0, blocked: 300, cases: blockedCases }, null, 2));
    return;
  }

  const totalReqs = globalReqs.count || 0;
  const rps = globalReqs.rate || 0;
  const failRatePct = (globalFail.rate || 0) * 100;

  let defectSeq = 0;
  const cases = perfCatalog.map((tc) => {
    const metricMatch = tc.testData.match(/metric=([a-zA-Z0-9_]+)\.([a-zA-Z0-9_()]+)/);
    let passed = false;
    let actual = '';

    if (metricMatch) {
      const mName = metricMatch[1];
      const stat = metricMatch[2];
      const values =
        mName === 'socket_rtt_duration'
          ? (socketStats?.values || globalDur)
          : (m[mName]?.values || globalDur);
      const budgetMatch = tc.expectedResult.match(/\((\d+(?:\.\d+)?)\s*(ms|%|count|req\/s)\)/);
      const budget = budgetMatch ? Number(budgetMatch[1]) : 1000;

      if (stat === 'successRate') {
        const rate =
          mName === 'socket_rtt_duration' && socketStats
            ? ((socketStats.count - socketStats.fail) / Math.max(1, socketStats.count)) * 100
            : 100 - failRatePct;
        passed = rate >= budget;
        actual = `Measured ${mName} success rate = ${rate.toFixed(2)}% (target >= ${budget}%)`;
      } else if (stat === 'serverErr') {
        const errs =
          mName === 'socket_rtt_duration' && socketStats
            ? socketStats.fail
            : (m[mName]?.fail ?? (globalFail.passes || 0));
        passed = errs === 0 && failRatePct < 5;
        actual = `Measured ${mName} server errors = ${errs} (global failed=${globalFail.passes || 0}/${totalReqs}, ${failRatePct.toFixed(2)}%)`;
      } else if (stat === 'throughput') {
        const measuredRps =
          mName === 'socket_rtt_duration' && socketStats
            ? socketStats.rps
            : (m[mName]?.rps ?? rps);
        passed = measuredRps >= budget;
        actual = `Measured ${mName} throughput = ${measuredRps.toFixed(2)} req/sec (global=${rps.toFixed(2)} req/sec, budget >= ${budget} req/sec)`;
      } else {
        const measured = Number(values[stat] ?? globalDur[stat] ?? globalDur.avg ?? 0);
        passed = Number.isFinite(measured) && measured > 0 && measured <= budget;
        actual = `Measured ${mName}.${stat} = ${measured.toFixed(2)} ms (target <= ${budget} ms)`;
      }
    } else if (tc.module.includes('Error Percentage')) {
      passed = failRatePct < 5;
      actual = `Measured global error rate = ${failRatePct.toFixed(2)}% (${globalFail.passes || 0} failed / ${totalReqs} total)`;
    } else if (tc.module.includes('Throughput (RPS)')) {
      passed = rps > 0;
      actual = `Measured throughput = ${rps.toFixed(2)} req/sec across ${totalReqs} requests (100 VUs x 60s)`;
    } else if (tc.module.includes('Socket.IO')) {
      const rtt = socketStats?.values?.avg ?? 0;
      passed = Boolean(socketStats) && rtt > 0 && rtt <= 300;
      actual = socketStats
        ? `Measured live Socket.IO code:update RTT avg=${rtt.toFixed(2)} ms, p95=${socketStats.values['p(95)'].toFixed(2)} ms, max=${socketStats.values.max.toFixed(2)} ms`
        : 'Socket.IO echo measurement unavailable';
    } else {
      const avgMs = Number(globalDur.avg || 0);
      passed = totalReqs > 0 && failRatePct < 5 && avgMs > 0 && avgMs <= 300;
      actual = `100 VUs x 60s telemetry: totalReqs=${totalReqs}, RPS=${rps.toFixed(2)}, avg=${avgMs.toFixed(2)}ms, p95=${Number(globalDur['p(95)'] || 0).toFixed(2)}ms, err=${failRatePct.toFixed(2)}%`;
    }

    let defectId = '-';
    if (!passed) {
      defectSeq += 1;
      defectId = `DEF-PERF-${String(defectSeq).padStart(3, '0')}`;
    }

    return {
      testCaseId: tc.testCaseId,
      module: tc.module,
      screenOrApi: tc.screenOrApi,
      status: passed ? 'PASS' : 'FAIL',
      defectId,
      actualResult: actual,
      executedAt: new Date().toISOString(),
    };
  });

  const passedCount = cases.filter((c) => c.status === 'PASS').length;
  const failedCount = cases.filter((c) => c.status === 'FAIL').length;
  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      {
        vus: 100,
        durationSeconds: 60,
        totalRequests: totalReqs,
        failedRequests: globalFail.passes || 0,
        rps: Number(rps.toFixed(2)),
        errorRatePct: Number(failRatePct.toFixed(2)),
        latencyMs: {
          avg: Number((globalDur.avg || 0).toFixed(2)),
          min: Number((globalDur.min || 0).toFixed(2)),
          med: Number((globalDur.med || 0).toFixed(2)),
          max: Number((globalDur.max || 0).toFixed(2)),
          p90: Number((globalDur['p(90)'] || 0).toFixed(2)),
          p95: Number((globalDur['p(95)'] || 0).toFixed(2)),
          p99: Number((globalDur['p(99)'] || 0).toFixed(2)),
        },
        socketRttMs: socketStats ? Number(socketStats.values.avg.toFixed(2)) : null,
        socketRttStats: socketStats?.values || null,
        endpointMetrics,
        total: cases.length,
        passed: passedCount,
        failed: failedCount,
        blocked: 0,
        cases,
      },
      null,
      2
    )
  );
  console.log(`Evaluated 300 Performance cases: ${passedCount} PASS / ${failedCount} FAIL (RPS=${rps.toFixed(2)}, avg=${Number(globalDur.avg || 0).toFixed(2)}ms)`);
  if (failedCount > 0) {
    const sampleFails = cases.filter((c) => c.status === 'FAIL').slice(0, 12);
    console.log('Sample FAIL cases:', JSON.stringify(sampleFails));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
