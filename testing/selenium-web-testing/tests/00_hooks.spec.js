const {
  initPrimarySession,
  closeAllSessions,
  session,
} = require('../utils/sessionManager');
const { resetArtifacts, recordMochaHookResult } = require('../utils/resultsTracker');

before(async function () {
  this.timeout(60000);
  resetArtifacts();
  await initPrimarySession();
});

afterEach(async function () {
  this.timeout(15000);
  const activeDriver = this.currentTest?.title.includes('driverB') && session.driverB
    ? session.driverB
    : session.driver;
  await recordMochaHookResult(this.currentTest, activeDriver);
});

after(async function () {
  this.timeout(45000);
  await closeAllSessions();
});
