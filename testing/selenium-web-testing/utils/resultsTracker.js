const fs = require('fs');
const path = require('path');

const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');
const RESULTS_FILE = path.join(REPORTS_DIR, 'selenium-results.json');

const state = {
  startedAt: new Date().toISOString(),
  results: [],
  defectCounter: 0,
};

function recordLogLine(msg) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.appendFileSync(
    path.join(REPORTS_DIR, 'browser-execution.log'),
    `[${new Date().toISOString()}] ${msg}\n`
  );
}

function resetArtifacts() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  state.startedAt = new Date().toISOString();
  state.results = [];
  state.defectCounter = 0;
  fs.writeFileSync(path.join(REPORTS_DIR, 'browser-execution.log'), `Selenium Run Started: ${state.startedAt}\n`);
  fs.writeFileSync(RESULTS_FILE, JSON.stringify({ startedAt: state.startedAt, cases: [] }, null, 2));
}

async function recordMochaHookResult(currentTest, driver) {
  if (!currentTest) return;
  const match = currentTest.title.match(/\[((?:TC-WEB|SEL)-\d+)\]/);
  if (!match) return;

  const rawId = match[1];
  const testCaseId = rawId.startsWith('TC-WEB-') ? rawId.replace('TC-WEB-', 'SEL-') : rawId;
  const passed = currentTest.state === 'passed';
  let screenshotPath = '';

  if (!passed && driver) {
    try {
      const file = path.join(SCREENSHOTS_DIR, `${testCaseId}.png`);
      const b64 = await Promise.race([
        driver.takeScreenshot(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('screenshot timeout')), 4000)),
      ]);
      fs.writeFileSync(file, b64, 'base64');
      screenshotPath = file;
    } catch {
      screenshotPath = '';
    }
  }

  let defectId = '-';
  if (!passed) {
    state.defectCounter += 1;
    defectId = `DEF-WEB-${String(state.defectCounter).padStart(3, '0')}`;
  }

  const entry = {
    testCaseId,
    title: currentTest.title,
    status: passed ? 'PASS' : 'FAIL',
    durationMs: currentTest.duration || 0,
    actualResult: passed
      ? 'Executed live in Chrome via Selenium WebDriver & passed all assertions.'
      : currentTest.err?.message || 'Test failed',
    defectId,
    screenshot: screenshotPath,
    executedAt: new Date().toISOString(),
  };

  const existingIdx = state.results.findIndex((r) => r.testCaseId === testCaseId);
  if (existingIdx >= 0) {
    state.results[existingIdx] = entry;
  } else {
    state.results.push(entry);
  }

  recordLogLine(`${testCaseId} | ${entry.status} | ${entry.durationMs}ms | ${currentTest.title}`);

  fs.writeFileSync(
    RESULTS_FILE,
    JSON.stringify(
      {
        startedAt: state.startedAt,
        finishedAt: new Date().toISOString(),
        total: state.results.length,
        passed: state.results.filter((r) => r.status === 'PASS').length,
        failed: state.results.filter((r) => r.status === 'FAIL').length,
        cases: state.results,
      },
      null,
      2
    )
  );
}

const sharedCtx = {
  stamp: Date.now(),
  userA: null,
  userB: null,
  userC: null,
  quickRoomId: '',
  publicRoomId: '',
  privateRoomId: '',
  isolatedRoomId: '',
  preloadedRoomId: '',
  starterProjectId: '',
  pythonProjectId: '',
  htmlProjectId: '',
};

module.exports = {
  resetArtifacts,
  recordMochaHookResult,
  sharedCtx,
  SCREENSHOTS_DIR,
  RESULTS_FILE,
};
