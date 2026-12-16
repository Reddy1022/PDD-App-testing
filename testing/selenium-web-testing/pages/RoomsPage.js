const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');
const config = require('../config/testConfig');

class RoomsPage extends BasePage {
  async goto() {
    await this.open('/rooms');
    await this.waitForText('All Accessible Rooms');
    await this.waitForTextGone('Loading coding rooms...');
  }

  async createRoom({ name, description = '', language = 'javascript', visibility = 'public' }) {
    await this.click('//button[contains(.,"Create Room")]');
    await this.waitForText('Create Coding Room');
    await this.clearAndType(By.css('input[placeholder="e.g. Distributed Graph Algorithms"]'), name);
    if (description) {
      await this.clearAndType(By.css('form textarea'), description);
    }
    if (language !== 'javascript') {
      await this.click(`//form//select/option[@value="${language}"]`);
    }
    if (visibility === 'private') {
      await this.click('//form//select/option[@value="private"]');
    }
    await this.click('//form//button[contains(.,"Create & Launch")]');
    await this.waitForUrlContains('/rooms/CC-');
    await this.waitForMonacoReady();
  }

  async joinViaInput(roomIdOrUrl) {
    await this.clearAndType(By.css('input[placeholder*="Enter Room ID"]'), roomIdOrUrl);
    await this.click('//form//button[contains(.,"Join")]');
  }

  async switchLanguage(langValue) {
    await this.click(`//select/option[@value="${langValue}"]`);
  }

  async saveRoom() {
    await this.click('//button[contains(.,"Save")]');
    await this.waitForText('Code saved');
  }

  async runCodeWithStdin(stdinText = '', expectedOut = '') {
    if (stdinText !== undefined && stdinText !== '') {
      await this.clearAndType(By.css('textarea[placeholder*="input lines"]'), stdinText);
    }
    await this.click('//button[contains(.,"Run Code")]');
    if (expectedOut) {
      await this.waitForText(expectedOut, config.JUDGE0_TIMEOUT);
    }
  }

  async sendChatMessage(message) {
    await this.clearAndType(By.css('input[placeholder="Type a message..."]'), message);
    await this.click('//aside//form//button[@type="submit"]');
  }

  async openInviteModal() {
    await this.click('//button[@title="Invite Developer"]');
    await this.waitForText('Invite Developer to Room');
  }

  async deleteActiveRoom() {
    await this.click('//button[@title="Delete Room (Creator only)"]');
    const alert = await this.driver.switchTo().alert();
    await alert.accept();
    await this.waitForUrlContains('/rooms');
  }
}

module.exports = RoomsPage;
