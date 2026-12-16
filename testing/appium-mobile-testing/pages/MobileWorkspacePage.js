const MobileBasePage = require('./MobileBasePage');

class MobileWorkspacePage extends MobileBasePage {
  async openDrawer() {
    await this.switchToWebView();
    await this.tapSelector('//button[@aria-label="Open menu"]');
  }

  async openNavLink(label) {
    await this.openDrawer();
    await this.tapSelector(`//nav//a[contains(., "${label}")]`);
  }

  async createProject(title, language = 'python') {
    await this.tapSelector('//button[contains(.,"New Project")]');
    await this.typeSelector('input[placeholder="e.g. Merge Sort Implementation"]', title);
    await this.tapSelector(`//select/option[@value="${language}"]`);
    await this.tapSelector('//form//button[@type="submit"]');
  }

  async createRoom(name, visibility = 'public') {
    await this.tapSelector('//button[contains(.,"Create Room")]');
    await this.typeSelector('input[placeholder="e.g. Distributed Graph Algorithms"]', name);
    if (visibility === 'private') {
      const visSelect = await this.driver.$('//option[@value="private"]/..');
      await visSelect.scrollIntoView().catch(() => {});
      await visSelect.selectByAttribute('value', 'private');
    }
    await this.tapSelector('//button[@type="submit" and contains(.,"Create & Launch")]');
    await this.driver.waitUntil(
      async () => (await this.driver.getUrl()).includes('/rooms/CC-'),
      { timeout: 15000, interval: 400, timeoutMsg: 'Timed out waiting for /rooms/CC- after creating room' }
    );
  }

  async sendChat(msg) {
    const input = await this.driver.$('input[placeholder="Type a message..."]');
    await input.scrollIntoView();
    await input.waitForDisplayed({ timeout: 10000 });
    await input.setValue(msg);
    const submitBtn = await this.driver.$('//aside//form//button[@type="submit"]');
    await submitBtn.scrollIntoView();
    await submitBtn.click();
  }
}

module.exports = MobileWorkspacePage;
