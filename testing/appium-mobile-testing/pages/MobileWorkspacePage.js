const MobileBasePage = require('./MobileBasePage');

class MobileWorkspacePage extends MobileBasePage {
  async openDrawer() {
    await this.tapSelector('//button[@aria-label="Open menu"]');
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
      await this.tapSelector('//form//select/option[@value="private"]');
    }
    await this.tapSelector('//form//button[@type="submit"]');
  }

  async sendChat(msg) {
    await this.typeSelector('input[placeholder="Type a message..."]', msg);
    await this.tapSelector('//aside//form//button[@type="submit"]');
  }
}

module.exports = MobileWorkspacePage;
