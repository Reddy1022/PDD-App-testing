const MobileBasePage = require('./MobileBasePage');

class MobileAuthPage extends MobileBasePage {
  async configureServer(apiUrl) {
    const cleanUrl = String(apiUrl || '').replace(/\/api\/?$/, '');
    await this.switchToWebView();
    await this.tapSelector(
      '//button[contains(.,"Configure Backend Server URL") or contains(.,"Tap to configure URL")]'
    );
    await this.typeSelector('input[type="url"]', cleanUrl);
    // Ensure React controlled <input type="url"> reflects cleanUrl verbatim even if Chrome 109 partial-cleared default
    const curVal = await (await this.driver.$('input[type="url"]')).getValue().catch(() => '');
    if (curVal !== cleanUrl) {
      await this.driver.execute((val) => {
        const el = document.querySelector('input[type="url"]');
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (setter) setter.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, cleanUrl);
    }
    try {
      await this.tapSelector('//button[contains(.,"Test & Save")]');
      await this.waitForBodyText('Connected to', 20000);
    } finally {
      const closeBtns = await this.driver.$$('//button[normalize-space()="Close"]');
      if (closeBtns.length > 0) {
        await this.tapSelector('//button[normalize-space()="Close"]').catch(() => {});
      }
      await this.driver.hideKeyboard().catch(() => {});
    }
  }

  async register({ name, email, password, confirmPassword }) {
    await this.typeSelector('input[placeholder="Alex Johnson"]', name);
    await this.typeSelector('input[placeholder="alex@university.edu"]', email);
    await this.typeSelector('input[placeholder="At least 6 characters"]', password);
    await this.typeSelector('input[placeholder="Re-enter password"]', confirmPassword ?? password);
    await this.tapSelector('//button[contains(.,"Create Account")]');
  }

  async login(identifier, password) {
    await this.typeSelector('input[placeholder="alex@gmail.com or alex_dev"]', identifier);
    await this.typeSelector('input[placeholder="Enter your password"]', password);
    await this.tapSelector('//button[contains(.,"Sign In")]');
  }
}

module.exports = MobileAuthPage;
