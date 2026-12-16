const path = require('path');
const fs = require('fs');
const {
  APPIUM_HOST,
  APPIUM_PORT,
  APK_PATH,
  BACKEND_URL,
  createMobileDriver,
  AppiumSuiteRunner,
} = require('./utils/appiumHelpers');
const { generateExcelReport } = require('./utils/excelReporter');
const { runNativeLandingAndAuthSuite } = require('./suites/01_native_landing_auth_suite');
const { runMobileNavDashboardProjectsSuite } = require('./suites/02_mobile_nav_dashboard_projects_suite');
const { runMobileRoomsCollabSuite } = require('./suites/03_mobile_rooms_collab_execution_suite');
const { runMobileRemainingScreensSuite } = require('./suites/04_mobile_dev_msg_profile_settings_security_suite');

async function main() {
  const planOnly = process.argv.includes('--plan-only');
  const startedAt = new Date();
  const stamp = Date.now();

  const ctx = {
    backendUrl: BACKEND_URL,
    userA: {
      name: 'Appium Alpha',
      username: `mob_a_${stamp}`,
      email: `mob_a_${stamp}@codeconnect.test`,
      password: 'Password@123',
    },
    userB: {
      name: 'Appium Beta',
      username: `mob_b_${stamp}`,
      email: `mob_b_${stamp}@codeconnect.test`,
      password: 'Password@123',
    },
  };

  if (!planOnly && !fs.existsSync(APK_PATH)) {
    throw new Error(`APK not found at ${APK_PATH}. Build CodeConnect.apk before running Appium tests.`);
  }

  const runner = new AppiumSuiteRunner({ planOnly });
  const screenshotDir = path.join(__dirname, 'reports', 'screenshots');
  let driver = null;

  if (!planOnly) {
    console.log(`Connecting to Appium server at http://${APPIUM_HOST}:${APPIUM_PORT}...`);
    console.log(`APK Path: ${APK_PATH}`);
    driver = await createMobileDriver();
  } else {
    console.log('Running in --plan-only mode: generating full 272-case Appium Excel matrix without device...');
  }

  try {
    await runNativeLandingAndAuthSuite(runner, driver, ctx, screenshotDir);
    await runMobileNavDashboardProjectsSuite(runner, driver, ctx, screenshotDir);
    await runMobileRoomsCollabSuite(runner, driver, ctx, screenshotDir);
    await runMobileRemainingScreensSuite(runner, driver, ctx, screenshotDir);
  } finally {
    if (driver) {
      await driver.deleteSession().catch(() => {});
    }
  }

  const finishedAt = new Date();
  const reportPath = path.join(__dirname, 'reports', 'CodeConnect_Appium_Test_Report.xlsx');

  await generateExcelReport({
    outputPath: reportPath,
    platformTitle: 'Appium Android E2E (Node.js + WebdriverIO + UiAutomator2)',
    targetInfo: `CodeConnect.apk (com.codeconnect.app)`,
    environmentInfo: planOnly
      ? 'Test Plan Export Mode (Connect Android Device / Emulator + Appium for live run)'
      : `Appium ${APPIUM_HOST}:${APPIUM_PORT} | Android UiAutomator2 | Node ${process.version}`,
    results: runner.results,
    startedAt,
    finishedAt,
  });

  const total = runner.results.length;
  const passed = runner.results.filter((r) => r.status === 'PASS').length;
  const failed = runner.results.filter((r) => r.status === 'FAIL').length;
  const notRun = runner.results.filter((r) => r.status === 'NOT_RUN').length;

  console.log('\n================ APPIUM E2E SUMMARY ================');
  console.log(`Total Test Cases          : ${total}`);
  console.log(`Passed                    : ${passed}`);
  console.log(`Failed                    : ${failed}`);
  console.log(`Not Run (Plan Mode)       : ${notRun}`);
  console.log(`Excel Report Generated    : ${reportPath}`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Appium Runner Error:', err.message || err);
  console.error('Make sure Appium server is running (`npx appium`) and an Android phone/emulator is connected (`adb devices`).');
  process.exit(1);
});
