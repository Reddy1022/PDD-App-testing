const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class SocialAndSettingsPage extends BasePage {
  async openDevelopers() {
    await this.open('/developers');
    await this.waitForVisible(By.css('input[placeholder*="Search developers"]'));
    await this.waitForTextGone('Discovering developers...');
  }

  async searchDevelopers(query) {
    await this.clearAndType(By.css('input[placeholder*="Search developers"]'), query);
  }

  async openMessages() {
    await this.open('/messages');
    await this.waitForText('Room Messages');
    await this.waitForTextGone('Loading messages...');
  }

  async selectMessageThread(roomTitle) {
    await this.click(`//button[.//p[contains(.,"${roomTitle}")]]`);
  }

  async sendHubMessage(text) {
    await this.clearAndType(By.css('input[placeholder="Write a message to this room..."]'), text);
    await this.click('//form//button[@type="submit"]');
  }

  async openOwnProfile() {
    await this.open('/profile');
    await this.waitForText('Edit Profile');
  }

  async openSettings() {
    await this.open('/settings');
    await this.waitForText('Editor Preferences');
  }
}

module.exports = SocialAndSettingsPage;
