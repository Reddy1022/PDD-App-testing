const { By, Key, until } = require('selenium-webdriver');
const config = require('../config/testConfig');

class BasePage {
  constructor(driver) {
    this.driver = driver;
    this.baseUrl = config.BASE_URL;
  }

  async open(route = '/') {
    await this.driver.get(`${this.baseUrl}${route}`);
  }

  async waitForUrlContains(fragment, timeout = config.WAIT_TIMEOUT) {
    await this.driver.wait(
      until.urlContains(fragment),
      timeout,
      `Timed out waiting for URL to contain "${fragment}"`
    );
  }

  async waitForVisible(locator, timeout = config.WAIT_TIMEOUT) {
    const el = await this.driver.wait(until.elementLocated(locator), timeout);
    await this.driver.wait(until.elementIsVisible(el), timeout);
    return el;
  }

  async click(locatorOrXpath, timeout = config.WAIT_TIMEOUT) {
    const locator = typeof locatorOrXpath === 'string' ? By.xpath(locatorOrXpath) : locatorOrXpath;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const el = await this.waitForVisible(locator, timeout);
        await this.driver.executeScript('arguments[0].scrollIntoView({block:"center"});', el);
        await this.driver.wait(until.elementIsEnabled(el), 5000);
        await el.click();
        return el;
      } catch (err) {
        if (
          attempt === 0 &&
          (err.name === 'StaleElementReferenceError' || err.name === 'ElementClickInterceptedError')
        ) {
          await this.driver.sleep(450);
          continue;
        }
        throw err;
      }
    }
  }

  async jsClick(locatorOrXpath, timeout = config.WAIT_TIMEOUT) {
    const locator = typeof locatorOrXpath === 'string' ? By.xpath(locatorOrXpath) : locatorOrXpath;
    const el = await this.waitForVisible(locator, timeout);
    await this.driver.executeScript('arguments[0].click();', el);
    return el;
  }

  async clearAndType(locator, text) {
    const el = await this.waitForVisible(locator);
    await this.driver.executeScript('arguments[0].scrollIntoView({block:"center"});', el);
    await el.click();
    await el.sendKeys(Key.CONTROL, 'a');
    await el.sendKeys(Key.BACK_SPACE);
    if (text !== '') {
      await el.sendKeys(text);
    }
    return el;
  }

  async getBodyText() {
    const body = await this.driver.findElement(By.tagName('body'));
    return body.getText();
  }

  async waitForText(fragment, timeout = config.WAIT_TIMEOUT) {
    const needle = String(fragment).toLowerCase();
    await this.driver.wait(
      async () => (await this.getBodyText()).toLowerCase().includes(needle),
      timeout,
      `Expected page text to include "${fragment}"`
    );
  }

  async waitForTextGone(fragment, timeout = config.WAIT_TIMEOUT) {
    const needle = String(fragment).toLowerCase();
    await this.driver.wait(
      async () => !(await this.getBodyText()).toLowerCase().includes(needle),
      timeout,
      `Expected page text "${fragment}" to disappear`
    );
  }

  async waitForMonacoReady(timeout = 20000) {
    await this.driver.wait(
      async () =>
        this.driver.executeScript(
          'return Boolean(window.monaco && window.monaco.editor && window.monaco.editor.getModels().length > 0);'
        ),
      timeout,
      'Monaco editor failed to initialize'
    );
  }

  async setMonacoCode(code) {
    await this.waitForMonacoReady();
    await this.driver.executeScript(
      `const editor = window.monaco.editor.getEditors()[0];
       const model = editor ? editor.getModel() : window.monaco.editor.getModels()[0];
       model.setValue(arguments[0]);`,
      code
    );
  }

  async getMonacoCode() {
    await this.waitForMonacoReady();
    return this.driver.executeScript('return window.monaco.editor.getModels()[0].getValue();');
  }

  async hasHorizontalOverflow() {
    return this.driver.executeScript(
      'return document.documentElement.scrollWidth > document.documentElement.clientWidth;'
    );
  }

  async setViewport(width, height) {
    await this.driver.manage().window().setRect({ width, height });
  }
}

module.exports = BasePage;
