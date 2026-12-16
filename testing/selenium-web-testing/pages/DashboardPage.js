const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class DashboardPage extends BasePage {
  async goto() {
    await this.open('/dashboard');
    await this.waitForText('Welcome back');
  }

  async navigateSidebar(label, expectedRoute) {
    await this.click(`//aside//a[contains(.,"${label}")]`);
    await this.waitForUrlContains(expectedRoute);
  }

  async logout() {
    await this.click('//aside//button[contains(.,"Logout")]');
    await this.waitForUrlContains('/login');
  }

  async openQuickCreateRoom(name, language = 'javascript') {
    await this.click('//button[contains(.,"Quick Create Room")]');
    await this.waitForText('Quick Create Coding Room');
    await this.clearAndType(By.css('input[placeholder="Algorithm Practice Session"]'), name);
    if (language !== 'javascript') {
      await this.click(`//form//select/option[@value="${language}"]`);
    }
    await this.click('//form//button[@type="submit"]');
  }

  async openJoinRoomModal(roomId) {
    await this.click('//button[contains(.,"Join Room")]');
    await this.clearAndType(By.css('input[placeholder="CC-XXXXXX"]'), roomId);
    await this.click('//form//button[@type="submit"]');
  }

  async createProjectQuick(title, language = 'javascript', description = '') {
    await this.click('//button[contains(.,"Create Project")]');
    await this.clearAndType(By.css('input[placeholder="Binary Search Tree Visualizer"]'), title);
    if (description) {
      await this.clearAndType(By.css('form textarea'), description);
    }
    if (language !== 'javascript') {
      await this.click(`//form//select/option[@value="${language}"]`);
    }
    await this.click('//form//button[@type="submit"]');
  }
}

module.exports = DashboardPage;
