const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { remote } = require('webdriverio');
const cfg = require('../config/wdioCaps');

const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');
const RESULTS_FILE = path.join(REPORTS_DIR, 'appium-results.json');
const LOG_FILE = path.join(REPORTS_DIR, 'android-execution.log');

const state = {
  driver: null,
  blockedReason: null,
  cases: [],
  defectCounter: 0,
};

function checkDeviceAndAppium() {
  const adbDefault = 'C:\\Users\\reddy\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
  const adbCmd = fs.existsSync(adbDefault) ? adbDefault : 'adb';
  try {
    const out = execFileSync(adbCmd, ['devices'], { encoding: 'utf8', timeout: 8000 });
    const lines = out
      .split(/\r?\n/)
      .slice(1)
      .filter((l) => l.trim() && !l.includes('offline'));
    if (lines.length === 0) {
      return 'BLOCKED: No Android Emulator or physical USB Android device attached (adb devices returned 0 online devices).';
    }
  } catch (err) {
    return `BLOCKED: Unable to query ADB devices (${err.message}).`;
  }
  return null;
}

async function initMobileSession() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  fs.writeFileSync(LOG_FILE, `Appium 300-Case Run Started: ${new Date().toISOString()}\n`);
  state.cases = [];
  state.defectCounter = 0;

  state.blockedReason = checkDeviceAndAppium();
  if (state.blockedReason) {
    return null;
  }

  try {
    const res = await fetch(`http://${cfg.APPIUM_HOST}:${cfg.APPIUM_PORT}/status`);
    if (!res.ok) {
      state.blockedReason = `BLOCKED: Appium 2 server returned HTTP ${res.status} on port ${cfg.APPIUM_PORT}.`;
      return null;
    }
  } catch {
    state.blockedReason = `BLOCKED: Appium 2 server is not running on http://${cfg.APPIUM_HOST}:${cfg.APPIUM_PORT}.`;
    return null;
  }

  state.driver = await remote({
    hostname: cfg.APPIUM_HOST,
    port: cfg.APPIUM_PORT,
    path: '/',
    capabilities: cfg.CAPABILITIES,
    logLevel: 'error',
  });
  return state.driver;
}

function recordBlockedOrResult({ id, status, actual, errMessage, durationMs = 0 }) {
  let defectId = '-';
  if (status === 'FAIL') {
    state.defectCounter += 1;
    defectId = `DEF-MOB-${String(state.defectCounter).padStart(3, '0')}`;
  }
  const idx = state.cases.findIndex((c) => c.testCaseId === id);
  const entry = {
    testCaseId: id,
    status,
    actualResult: actual || errMessage || state.blockedReason,
    defectId,
    durationMs,
    executedAt: new Date().toISOString(),
  };
  if (idx >= 0) state.cases[idx] = entry;
  else state.cases.push(entry);

  fs.appendFileSync(LOG_FILE, `[${entry.executedAt}] ${id} | ${status} | ${durationMs}ms\n`);

  fs.writeFileSync(
    RESULTS_FILE,
    JSON.stringify(
      {
        blockedReason: state.blockedReason,
        total: state.cases.length,
        passed: state.cases.filter((c) => c.status === 'PASS').length,
        failed: state.cases.filter((c) => c.status === 'FAIL').length,
        blocked: state.cases.filter((c) => c.status === 'BLOCKED').length,
        cases: state.cases,
      },
      null,
      2
    )
  );
}

async function closeMobileSession() {
  if (state.driver) {
    await state.driver.deleteSession().catch(() => {});
    state.driver = null;
  }
}

module.exports = {
  state,
  initMobileSession,
  recordBlockedOrResult,
  closeMobileSession,
  SCREENSHOTS_DIR,
  RESULTS_FILE,
};
