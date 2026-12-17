const path = require('path');
const fs = require('fs');
const { remote } = require('webdriverio');

const APPIUM_HOST = process.env.APPIUM_HOST || '127.0.0.1';
const APPIUM_PORT = Number(process.env.APPIUM_PORT || 4723);
const APK_PATH = fs.existsSync(
  path.resolve(__dirname, '..', '..', 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
)
  ? path.resolve(__dirname, '..', '..', 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
  : path.resolve(__dirname, '..', '..', 'CodeConnect.apk');
const BACKEND_URL = (process.env.MOBILE_BACKEND_URL || 'https://pdd-app-testing.onrender.com').replace(/\/+$/, '');

function buildCapabilities() {
  return {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Device',
    'appium:app': APK_PATH,
    'appium:appPackage': 'com.codeconnect.app',
    'appium:appActivity': 'com.codeconnect.app.MainActivity',
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 240,
    'appium:chromedriverAutodownload': true,
    'appium:noReset': false,
  };
}

async function createMobileDriver() {
  const driver = await remote({
    hostname: APPIUM_HOST,
    port: APPIUM_PORT,
    path: '/',
    logLevel: 'warn',
    capabilities: buildCapabilities(),
  });
  return driver;
}

async function switchToWebView(driver, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const contexts = await driver.getContexts();
    const webviewCtx = contexts.find((c) => c.startsWith('WEBVIEW_com.codeconnect.app')) ||
      contexts.find((c) => c.startsWith('WEBVIEW'));
    if (webviewCtx) {
      await driver.switchContext(webviewCtx);
      return webviewCtx;
    }
    await driver.pause(500);
  }
  throw new Error('Native React Native context not active (expected NATIVE_APP)');
}

async function switchToNative(driver) {
  await driver.switchContext('NATIVE_APP');
}

async function waitForSelector(driver, selector, timeout = 12000) {
  const el = await driver.$(selector);
  await el.waitForDisplayed({ timeout });
  return el;
}

async function tapAndType(driver, selector, value) {
  const el = await waitForSelector(driver, selector);
  await el.click();
  await el.clearValue();
  if (value !== '') {
    await el.setValue(value);
  }
  return el;
}

async function clickXpath(driver, xpath, timeout = 10000) {
  const el = await waitForSelector(driver, xpath, timeout);
  await el.scrollIntoView();
  await el.click();
  return el;
}

async function getPageText(driver) {
  const body = await driver.$('body');
  return body.getText();
}

async function waitForPageText(driver, fragment, timeout = 12000) {
  const needle = String(fragment).toLowerCase();
  await driver.waitUntil(
    async () => (await getPageText(driver)).toLowerCase().includes(needle),
    { timeout, timeoutMsg: `Expected mobile screen text to include "${fragment}"` }
  );
}

async function waitForUrlIncludes(driver, fragment, timeout = 12000) {
  await driver.waitUntil(
    async () => (await driver.getUrl()).includes(fragment),
    { timeout, timeoutMsg: `Expected mobile WebView URL to include "${fragment}"` }
  );
}

async function captureFailureScreenshot(driver, screenshotDir, tcId) {
  try {
    fs.mkdirSync(screenshotDir, { recursive: true });
    const filePath = path.join(screenshotDir, `${tcId}.png`);
    await driver.saveScreenshot(filePath);
    return filePath;
  } catch {
    return '';
  }
}

class AppiumSuiteRunner {
  constructor({ planOnly = false } = {}) {
    this.planOnly = planOnly;
    this.results = [];
  }

  async runCase(meta, fn, driver = null, screenshotDir = null) {
    if (this.planOnly) {
      this.results.push({
        ...meta,
        status: 'NOT_RUN',
        durationMs: 0,
        actual: 'Not executed (export-plan mode; attach Android phone/emulator and run npm test).',
        executedAt: new Date().toISOString(),
        screenshot: '',
      });
      return;
    }

    const start = Date.now();
    const executedAt = new Date().toISOString();
    try {
      const note = await fn();
      this.results.push({
        ...meta,
        status: 'PASS',
        durationMs: Date.now() - start,
        actual: note || meta.expected,
        executedAt,
        screenshot: '',
      });
    } catch (err) {
      const screenshot =
        driver && screenshotDir
          ? await captureFailureScreenshot(driver, screenshotDir, meta.id)
          : '';
      this.results.push({
        ...meta,
        status: 'FAIL',
        durationMs: Date.now() - start,
        actual: err?.message || String(err),
        executedAt,
        screenshot,
      });
    }
  }
}

module.exports = {
  APPIUM_HOST,
  APPIUM_PORT,
  APK_PATH,
  BACKEND_URL,
  buildCapabilities,
  createMobileDriver,
  switchToWebView,
  switchToNative,
  waitForSelector,
  tapAndType,
  clickXpath,
  getPageText,
  waitForPageText,
  waitForUrlIncludes,
  AppiumSuiteRunner,
};
