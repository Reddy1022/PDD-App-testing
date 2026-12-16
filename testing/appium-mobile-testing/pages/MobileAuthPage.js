const MobileBasePage = require('./MobileBasePage');

class MobileAuthPage extends MobileBasePage {
  async configureServer(apiUrl) {
    await this.tapSelector('//button[contains(.,"Configure Backend Server URL")]');
    await this.typeSelector('input[placeholder*="http://"]', apiUrl);
    await this.tapSelector('//button[contains(.,"Test & Save")]');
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
