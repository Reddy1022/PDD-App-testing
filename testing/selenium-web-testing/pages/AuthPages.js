const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class RegisterPage extends BasePage {
  constructor(driver) {
    super(driver);
    this.loc = {
      name: By.css('input[placeholder="Alex Johnson"]'),
      username: By.css('input[placeholder="alex_dev"]'),
      email: By.css('input[placeholder="alex@university.edu"]'),
      password: By.css('input[placeholder="At least 6 characters"]'),
      confirmPassword: By.css('input[placeholder="Re-enter password"]'),
      submit: '//button[contains(.,"Create Account")]',
      serverConfigBtn: '//button[contains(.,"Configure Backend Server URL")]',
    };
  }

  async goto() {
    await this.open('/register');
    await this.waitForVisible(this.loc.name);
  }

  async register({ name, username, email, password, confirmPassword }) {
    await this.clearAndType(this.loc.name, name);
    if (username !== undefined) await this.clearAndType(this.loc.username, username);
    await this.clearAndType(this.loc.email, email);
    await this.clearAndType(this.loc.password, password);
    await this.clearAndType(this.loc.confirmPassword, confirmPassword ?? password);
    await this.click(this.loc.submit);
  }
}

class LoginPage extends BasePage {
  constructor(driver) {
    super(driver);
    this.loc = {
      identifier: By.css('input[placeholder="alex@gmail.com or alex_dev"]'),
      password: By.css('input[placeholder="Enter your password"]'),
      submit: '//button[contains(.,"Sign In")]',
      forgotLink: '//a[contains(.,"Forgot password?")]',
    };
  }

  async goto() {
    await this.open('/login');
    await this.waitForVisible(this.loc.identifier);
  }

  async login(identifier, password) {
    await this.clearAndType(this.loc.identifier, identifier);
    await this.clearAndType(this.loc.password, password);
    await this.click(this.loc.submit);
  }
}

class ForgotPasswordPage extends BasePage {
  async goto() {
    await this.open('/forgot-password');
    await this.waitForText('Reset your password');
  }

  async requestToken(email) {
    await this.clearAndType(By.css('input[placeholder="alex@university.edu"]'), email);
    await this.click('//button[@type="submit"]');
  }

  async resetPassword(token, newPassword) {
    await this.clearAndType(By.css('input[placeholder*="Paste reset token"]'), token);
    await this.clearAndType(By.css('input[placeholder="At least 6 characters"]'), newPassword);
    await this.click('//button[@type="submit"]');
  }
}

module.exports = { RegisterPage, LoginPage, ForgotPasswordPage };
