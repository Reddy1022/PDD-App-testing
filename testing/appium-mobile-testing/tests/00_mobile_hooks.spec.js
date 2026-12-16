const path = require('path');
const fs = require('fs');
const {
  state,
  initMobileSession,
  recordBlockedOrResult,
  closeMobileSession,
  SCREENSHOTS_DIR,
} = require('../utils/mobileDriver');

before(async function () {
  this.timeout(180000);
  await initMobileSession();
});

afterEach(async function () {
  const test = this.currentTest;
  if (!test) return;
  const match = test.title.match(/\[((?:TC-MOB|APP)-\d+)\]/);
  if (!match) return;
  const rawId = match[1];
  const id = rawId.startsWith('TC-MOB-') ? rawId.replace('TC-MOB-', 'APP-') : rawId;

  if (test.state === 'pending') {
    recordBlockedOrResult({
      id,
      status: 'BLOCKED',
      actual: state.blockedReason || 'BLOCKED: Device/Appium unavailable.',
      durationMs: 0,
    });
    return;
  }

  if (test.state === 'failed' && state.driver) {
    try {
      const b64 = await state.driver.takeScreenshot();
      fs.writeFileSync(path.join(SCREENSHOTS_DIR, `${id}.png`), b64, 'base64');
    } catch {
      // ignore screenshot error
    }
  }

  recordBlockedOrResult({
    id,
    status: test.state === 'passed' ? 'PASS' : 'FAIL',
    errMessage: test.err?.message,
    durationMs: test.duration || 0,
  });
});

after(async function () {
  await closeMobileSession();
});
