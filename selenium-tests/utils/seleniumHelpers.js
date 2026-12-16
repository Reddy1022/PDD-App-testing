const path = require('path');
const fs = require('fs');
const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:5173').replace(/\/+$/, '');
const API_URL = (process.env.API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

async function createDriver({ headless = false, width = 1366, height = 860 } = {}) {
  const options = new chrome.Options();
  if (headless) {
    options.addArguments('--headless=new');
  }
  options.addArguments(
    `--window-size=${width},${height}`,
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage'
  );

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  await driver.manage().setTimeouts({ implicit: 3000, pageLoad: 45000, script: 15000 });
  return driver;
}

async function waitForUrlContains(driver, fragment, timeout = 12000) {
  await driver.wait(until.urlContains(fragment), timeout, `Timed out waiting for URL to contain "${fragment}"`);
}

async function waitForElement(driver, locator, timeout = 12000) {
  const el = await driver.wait(until.elementLocated(locator), timeout);
  await driver.wait(until.elementIsVisible(el), timeout);
  return el;
}

async function clearAndType(driver, locator, text) {
  const el = await waitForElement(driver, locator);
  await driver.executeScript('arguments[0].scrollIntoView({block:"center"});', el);
  await driver.sleep(80);
  await el.click();
  await el.sendKeys(Key.CONTROL, 'a');
  await el.sendKeys(Key.BACK_SPACE);
  if (text !== '') {
    await el.sendKeys(text);
  }
  return el;
}

async function clickByXpath(driver, xpath, timeout = 10000) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const el = await waitForElement(driver, By.xpath(xpath), timeout);
      await driver.executeScript('arguments[0].scrollIntoView({block:"center"});', el);
      await driver.sleep(100);
      await el.click();
      return el;
    } catch (err) {
      if (attempt === 0 && (err.name === 'StaleElementReferenceError' || err.name === 'ElementClickInterceptedError')) {
        await driver.sleep(600);
        continue;
      }
      throw err;
    }
  }
}

async function getBodyText(driver) {
  const body = await driver.findElement(By.tagName('body'));
  return body.getText();
}

async function waitForText(driver, textFragment, timeout = 10000) {
  const needle = String(textFragment).toLowerCase();
  await driver.wait(async () => {
    const txt = (await getBodyText(driver)).toLowerCase();
    return txt.includes(needle);
  }, timeout, `Expected page text to include "${textFragment}"`);
}

async function captureFailureScreenshot(driver, screenshotDir, tcId) {
  try {
    fs.mkdirSync(screenshotDir, { recursive: true });
    const filePath = path.join(screenshotDir, `${tcId}.png`);
    const b64 = await driver.takeScreenshot();
    fs.writeFileSync(filePath, b64, 'base64');
    return filePath;
  } catch {
    return '';
  }
}

async function apiRequest(method, endpoint, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

class TestSuiteRunner {
  constructor() {
    this.results = [];
  }

  async runCase(meta, fn, driver = null, screenshotDir = null) {
    const start = Date.now();
    const executedAt = new Date().toISOString();
    try {
      const actualNote = await fn();
      this.results.push({
        ...meta,
        status: 'PASS',
        durationMs: Date.now() - start,
        actual: actualNote || meta.expected,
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

async function setMonacoCode(driver, code) {
  await driver.executeScript(
    `const editor = window.monaco.editor.getEditors()[0];
     const model = editor ? editor.getModel() : window.monaco.editor.getModels()[0];
     model.setValue(arguments[0]);`,
    code
  );
  await driver.sleep(150);
}

module.exports = {
  BASE_URL,
  API_URL,
  By,
  Key,
  until,
  createDriver,
  waitForUrlContains,
  waitForElement,
  clearAndType,
  clickByXpath,
  getBodyText,
  waitForText,
  apiRequest,
  setMonacoCode,
  TestSuiteRunner,
};
