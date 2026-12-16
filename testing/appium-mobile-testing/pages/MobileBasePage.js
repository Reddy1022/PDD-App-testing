class MobileBasePage {
  constructor(driver) {
    this.driver = driver;
  }

  async switchToWebView() {
    const contexts = await this.driver.getContexts();
    const webview = contexts.find((c) => c.startsWith('WEBVIEW_'));
    if (!webview) {
      throw new Error(`No Capacitor WebView context found in [${contexts.join(', ')}]`);
    }
    await this.driver.switchContext(webview);
    return webview;
  }

  async switchToNative() {
    await this.driver.switchContext('NATIVE_APP');
  }

  async tapSelector(selector) {
    const el = await this.driver.$(selector);
    await el.waitForDisplayed({ timeout: 10000 });
    await el.click();
  }

  async typeSelector(selector, text) {
    const el = await this.driver.$(selector);
    await el.waitForDisplayed({ timeout: 10000 });
    await el.clearValue();
    await el.setValue(text);
  }

  async waitForBodyText(fragment, timeout = 12000) {
    const needle = String(fragment).toLowerCase();
    await this.driver.waitUntil(
      async () => ((await (await this.driver.$('body')).getText()) || '').toLowerCase().includes(needle),
      { timeout, timeoutMsg: `Expected mobile text to include "${fragment}"` }
    );
  }
}

module.exports = MobileBasePage;
