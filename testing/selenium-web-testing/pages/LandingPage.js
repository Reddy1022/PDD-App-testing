const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class LandingPage extends BasePage {
  async goto() {
    await this.open('/');
    await this.waitForVisible(By.tagName('h1'), 20000);
  }

  async getHeaderText() {
    const header = await this.waitForVisible(By.tagName('header'));
    return header.getText();
  }

  async getHeroTitle() {
    const h1 = await this.waitForVisible(By.tagName('h1'));
    return h1.getText();
  }

  async getBodyRgbAndH1Size() {
    return this.driver.executeScript(() => {
      const bg = getComputedStyle(document.body).backgroundColor;
      const h1 = document.querySelector('h1');
      const fontSize = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
      return { bg, fontSize };
    });
  }

  async clickGetStarted() {
    await this.click('//header//a[contains(.,"Get Started")]');
    await this.waitForUrlContains('/register');
  }

  async clickSignIn() {
    await this.click('//header//a[contains(.,"Sign In")]');
    await this.waitForUrlContains('/login');
  }
}

module.exports = LandingPage;
