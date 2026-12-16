const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { io: ioClient } = require('../../frontend/node_modules/socket.io-client');

const keepAliveAgent = new http.Agent({ keepAlive: true, maxSockets: 150, maxFreeSockets: 100 });

function httpReq(urlStr, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const bodyBuf = opts.body ? Buffer.from(opts.body, 'utf8') : null;
    const headers = { ...(opts.headers || {}) };
    if (bodyBuf && !headers['Content-Length']) headers['Content-Length'] = bodyBuf.length;
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method: opts.method || 'GET',
        headers,
        agent: keepAliveAgent,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({ status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300, text });
        });
      }
    );
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

const REPORTS_DIR = path.join(__dirname, 'reports');
const RESULTS_FILE = path.join(REPORTS_DIR, 'node-load-summary.json');

function percentile(sorted, q) {
  if (!Array.isArray(sorted) || !sorted.length) return 0;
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

function startBenchServerProcess() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'bench-server.js')], {
      env: { ...process.env, HTTP_PROXY: '', HTTPS_PROXY: '', NO_PROXY: '127.0.0.1,localhost' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Benchmark server startup timed out: ${stderr}`));
    }, 30000);

    child.stdout.on('data', (chunk) => {
      const txt = chunk.toString();
      const match = txt.match(/BENCH_URL=(http:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ child, baseUrl: match[1] });
      }
    });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Benchmark server exited early (${code}): ${stderr}`));
    });
  });
}

async function main() {
  const maxVus = 100;
  const totalDurationSec = 60;
  const rampDurationSec = 10;
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const { child: serverProc, baseUrl } = await startBenchServerProcess();
  console.log(`Started isolated benchmark backend process at ${baseUrl}`);

  try {
    const ts = Date.now().toString(36);
    const password = 'Password@123';
    const accountPool = [];
    const roomPool = [];

    for (let i = 0; i < 20; i++) {
      const email = `perf_pool_${ts}_${i}@codeconnect.test`;
      const regRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Perf Pool User ${i}`,
          username: `pp_${ts}_${i}`,
          email,
          password,
        }),
      });
      const reg = await regRes.json();
      if (!regRes.ok || !reg.token) {
        throw new Error(`Pool account seed failed (${regRes.status}): ${JSON.stringify(reg)}`);
      }
      const hdrs = { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` };
      const proj = await fetch(`${baseUrl}/projects`, {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify({ name: `SeedProj_${i}`, language: 'javascript', code: 'console.log(1);' }),
      }).then((r) => r.json());
      accountPool.push({ email, password, token: reg.token, projectId: proj.project?._id });
    }

    for (let r = 0; r < 20; r++) {
      const owner = accountPool[r % accountPool.length];
      const rm = await fetch(`${baseUrl}/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner.token}` },
        body: JSON.stringify({ name: `Perf Room ${r}`, language: 'javascript', visibility: 'public' }),
      }).then((res) => res.json());
      roomPool.push(rm.room.roomId);
    }

    const opDefs = [
      { key: 'health_duration', name: 'Health Check', method: 'GET', path: '/health', auth: false },
      { key: 'login_duration', name: 'Login', method: 'POST', path: '/auth/login', auth: false },
      { key: 'dashboard_duration', name: 'Dashboard Retrieval', method: 'GET', path: '/dashboard/stats', auth: true },
      { key: 'projects_duration', name: 'Project Listing', method: 'GET', path: '/projects', auth: true },
      { key: 'projects_create_duration', name: 'Project Creation', method: 'POST', path: '/projects', auth: true },
      { key: 'rooms_list_duration', name: 'Room Listing', method: 'GET', path: '/rooms', auth: true },
      { key: 'rooms_join_duration', name: 'Room Joining', method: 'POST', path: '/rooms/join', auth: true },
      { key: 'message_send_duration', name: 'Message Sending', method: 'POST', path: '/messages', auth: true },
      { key: 'message_list_duration', name: 'Message Retrieval', method: 'GET', path: '/messages/:roomId', auth: true },
    ];

    const opStatsMap = new Map(
      opDefs.map((o) => [o.key, { ...o, requests: 0, ok: 0, fail: 0, bytes: 0, latencies: [] }])
    );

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

    const recordOp = async (key, url, init) => {
      const op = opStatsMap.get(key);
      const reqStart = performance.now();
      let ok = false;
      let bytes = 0;
      let json = null;
      try {
        const res = await httpReq(url, init);
        bytes = Buffer.byteLength(res.text || '', 'utf8');
        ok = res.ok;
        if (ok && res.text) {
          try { json = JSON.parse(res.text); } catch {}
        }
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
      return json;
    };

    const runVu = async (vuIndex) => {
      const delayMs = (vuIndex / maxVus) * rampDurationSec * 1000;
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));

      const acct = accountPool[vuIndex % accountPool.length];
      const roomId = roomPool[vuIndex % roomPool.length];
      let vuToken = acct.token;
      let vuProjId = null;
      let iter = 0;
      const pause = (ms = 120) => new Promise((r) => setTimeout(r, ms));

      while (performance.now() < stopAt) {
        await recordOp('health_duration', `${baseUrl}/health`, { method: 'GET' });
        await pause(120);

        // Evenly distribute ~20% login rate across VUs and iterations without t=0 stampede
        if ((iter + vuIndex) % 5 === 0) {
          const loginRes = await recordOp('login_duration', `${baseUrl}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: acct.email, password: acct.password }),
          });
          if (loginRes?.token) vuToken = loginRes.token;
          await pause(120);
        }

        const hdrs = { 'Content-Type': 'application/json', Authorization: `Bearer ${vuToken}` };
        await recordOp('dashboard_duration', `${baseUrl}/dashboard/stats`, { method: 'GET', headers: hdrs });
        await pause(120);
        await recordOp('projects_duration', `${baseUrl}/projects`, { method: 'GET', headers: hdrs });
        await pause(120);

        if (iter % 2 === 0) {
          const cr = await recordOp('projects_create_duration', `${baseUrl}/projects`, {
            method: 'POST',
            headers: hdrs,
            body: JSON.stringify({ name: `LoadProj_${vuIndex}_${iter}`, language: 'javascript', code: 'console.log(1);' }),
          });
          if (cr?.project?._id) {
            if (vuProjId && iter % 4 === 0) {
              await fetch(`${baseUrl}/projects/${vuProjId}`, { method: 'DELETE', headers: hdrs }).catch(() => {});
            }
            vuProjId = cr.project._id;
          }
          await pause(120);
        }

        await recordOp('rooms_list_duration', `${baseUrl}/rooms`, { method: 'GET', headers: hdrs });
        await pause(120);
        await recordOp('rooms_join_duration', `${baseUrl}/rooms/join`, {
          method: 'POST',
          headers: hdrs,
          body: JSON.stringify({ roomId }),
        });
        await pause(120);
        await recordOp('message_send_duration', `${baseUrl}/messages`, {
          method: 'POST',
          headers: hdrs,
          body: JSON.stringify({ roomId, content: `Load msg vu=${vuIndex} iter=${iter}` }),
        });
        await pause(120);
        await recordOp('message_list_duration', `${baseUrl}/messages/${roomId}`, {
          method: 'GET',
          headers: hdrs,
        });

        iter += 1;
        await pause(250);
      }
    };

    await Promise.all(Array.from({ length: maxVus }, (_, i) => runVu(i)));
    const finishedAt = new Date();
    const actualDurationSec = (performance.now() - startPerf) / 1000;
    const summaryStats = summarize(allLatencies);
    const errorPct = Number(((failedRequests / Math.max(1, totalRequests)) * 100).toFixed(2));
    const rps = Number((totalRequests / actualDurationSec).toFixed(2));
    const throughputKbPerSec = Number(((totalBytes / 1024) / actualDurationSec).toFixed(2));

    const endpointResults = [];
    const metricTrends = {};
    for (const o of opStatsMap.values()) {
      const s = summarize(o.latencies);
      const epRps = Number((o.requests / actualDurationSec).toFixed(2));
      endpointResults.push({
        metricKey: o.key,
        operation: o.name,
        endpoint: `${o.method} ${o.path}`,
        requests: o.requests,
        successful: o.ok,
        failed: o.fail,
        rps: epRps,
        throughputKbSec: Number(((o.bytes / 1024) / actualDurationSec).toFixed(2)),
        meetsTarget300Ms: s.avgMs <= 300,
        ...s,
      });
      metricTrends[o.key] = {
        values: {
          avg: s.avgMs,
          min: s.minMs,
          med: s.medianMs,
          max: s.maxMs,
          'p(90)': s.p90Ms,
          'p(95)': s.p95Ms,
          'p(99)': s.p99Ms,
        },
        count: o.requests,
        ok: o.ok,
        fail: o.fail,
        rps: epRps,
      };
    }

    const intervalResults = buckets.map((b) => ({
      window: b.window,
      activeVus: b.activeVus,
      requests: b.requests,
      rps: Number((b.requests / 5).toFixed(2)),
      errors: b.errors,
      ...summarize(b.latencies),
    }));

    let socketRtt = null;
    try {
      const wsUrl = baseUrl.replace(/\/api$/, '');
      const sockToken = accountPool[0].token;
      const sockRoom = roomPool[0];
      const c1 = ioClient(wsUrl, { auth: { token: sockToken }, transports: ['websocket'], reconnection: false });
      const c2 = ioClient(wsUrl, { auth: { token: sockToken }, transports: ['websocket'], reconnection: false });
      await Promise.all([
        new Promise((res) => c1.once('connect', res)),
        new Promise((res) => c2.once('connect', res)),
      ]);
      c1.emit('room:join', { roomId: sockRoom });
      c2.emit('room:join', { roomId: sockRoom });
      await new Promise((r) => setTimeout(r, 60));
      const rttSamples = [];
      let rttFail = 0;
      const tSock0 = performance.now();
      for (let i = 0; i < 30; i++) {
        try {
          const t0 = performance.now();
          const waitUpd = new Promise((res, rej) => {
            const timer = setTimeout(() => rej(new Error('timeout')), 3000);
            c2.once('code:update', (msg) => {
              clearTimeout(timer);
              res(msg);
            });
          });
          c1.emit('code:change', { roomId: sockRoom, code: `// sock ping ${i}`, language: 'javascript' });
          await waitUpd;
          rttSamples.push(performance.now() - t0);
        } catch {
          rttFail += 1;
        }
      }
      const sockSec = Math.max(0.05, (performance.now() - tSock0) / 1000);
      c1.close();
      c2.close();
      const sStats = summarize(rttSamples);
      socketRtt = {
        values: {
          avg: sStats.avgMs,
          min: sStats.minMs,
          med: sStats.medianMs,
          max: sStats.maxMs,
          'p(90)': sStats.p90Ms,
          'p(95)': sStats.p95Ms,
          'p(99)': sStats.p99Ms,
        },
        count: rttSamples.length + rttFail,
        fail: rttFail,
        rps: (rttSamples.length + rttFail) / sockSec,
      };
    } catch {
      socketRtt = null;
    }

    const out = {
      tool: 'Node.js 100-VU Gradual Ramp-Up Load Driver (isolated backend child process; k6 & JMeter also provided)',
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
      metricTrends,
      socketRtt,
      intervals: intervalResults,
    };

    fs.writeFileSync(RESULTS_FILE, JSON.stringify(out, null, 2));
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
    keepAliveAgent.destroy();
    serverProc.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
