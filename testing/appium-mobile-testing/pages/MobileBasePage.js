class MobileBasePage {
  constructor(driver) {
    this.driver = driver;
  }

  async switchToWebView(timeout = 25000) {
    const current = await this.driver.getContext().catch(() => '');
    if (typeof current === 'string' && current.startsWith('WEBVIEW_')) {
      return current;
    }
    let foundWebview = null;
    await this.driver.waitUntil(
      async () => {
        const contexts = await this.driver.getContexts();
        const wv = contexts.find((c) => c.startsWith('WEBVIEW_'));
        if (wv) {
          foundWebview = wv;
          return true;
        }
        return false;
      },
      { timeout, interval: 500, timeoutMsg: 'Timed out waiting for native Android activity context' }
    );
    await this.driver.switchContext(foundWebview);
    return foundWebview;
  }

  async switchToNative() {
    const current = await this.driver.getContext().catch(() => '');
    if (current !== 'NATIVE_APP') {
      await this.driver.switchContext('NATIVE_APP');
    }
  }

  async tapSelector(selector) {
    const el = await this.driver.$(selector);
    await el.scrollIntoView({ block: 'center' }).catch(() => {});
    await el.waitForDisplayed({ timeout: 10000 });
    try {
      await el.click();
    } catch {
      await this.driver.hideKeyboard().catch(() => {});
      await el.scrollIntoView({ block: 'center' }).catch(() => {});
      await this.driver.execute((node) => node.click(), el);
    }
  }

  async typeSelector(selector, text) {
    const el = await this.driver.$(selector);
    await el.scrollIntoView({ block: 'center' }).catch(() => {});
    await el.waitForDisplayed({ timeout: 10000 });
    await el.clearValue();
    await el.setValue(text);
    await this.driver.hideKeyboard().catch(() => {});
  }

  async waitForBodyText(fragment, timeout = 12000) {
    const needle = String(fragment).toLowerCase();
    await this.driver.waitUntil(
      async () => {
        const txt = await this.driver
          .execute(() => (document && document.body ? document.body.innerText : ''))
          .catch(async () => (await (await this.driver.$('body')).getText()).catch(() => ''));
        return String(txt || '').toLowerCase().includes(needle);
      },
      { timeout, interval: 400, timeoutMsg: `Expected mobile text to include "${fragment}"` }
    );
  }
}

module.exports = MobileBasePage;
