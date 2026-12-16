const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');
const config = require('../config/testConfig');

class ProjectsPage extends BasePage {
  async goto() {
    await this.open('/projects');
    await this.waitForVisible(By.css('input[placeholder*="Search projects"]'));
    await this.waitForTextGone('Loading projects...');
  }

  async createProject(title, language = 'javascript', description = '') {
    await this.click('//button[contains(.,"New Project")]');
    await this.clearAndType(By.css('input[placeholder="e.g. Merge Sort Implementation"]'), title);
    if (language !== 'javascript') {
      await this.click(`//form//select/option[@value="${language}"]`);
    }
    if (description) {
      const areas = await this.driver.findElements(By.css('form textarea'));
      if (areas.length > 0) {
        await this.clearAndType(By.css('form textarea'), description);
      }
    }
    await this.click('//form//button[@type="submit"]');
    await this.waitForUrlContains('/projects/');
    await this.waitForMonacoReady();
  }

  async searchProjects(query) {
    await this.clearAndType(By.css('input[placeholder*="Search projects"]'), query);
  }

  async deleteProjectByTitle(title, accept = true) {
    await this.click(
      `//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${title}")]]//button[@title="Delete project"]`
    );
    const alert = await this.driver.switchTo().alert();
    if (accept) {
      await alert.accept();
    } else {
      await alert.dismiss();
    }
  }

  async saveProject() {
    await this.click('//button[contains(.,"Save")]');
    await this.waitForText('Project saved');
  }

  async switchLanguage(langValue) {
    await this.click(`//select/option[@value="${langValue}"]`);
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
}

module.exports = ProjectsPage;
