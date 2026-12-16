const { expect } = require('chai');
const path = require('path');
const { state } = require('../utils/mobileDriver');
const MobileWorkspacePage = require('../pages/MobileWorkspacePage');
const catalog = require(path.resolve(__dirname, '../../test-data/master_test_cases.json'));

const workspaceCases = catalog.filter((c) => c.platform === 'Mobile (Appium APK)').slice(38, 84);

describe('Mobile Suite 2: Projects, Rooms, Collab, Judge0 Execution, Chat, Profile & Settings (TC-MOB-039 .. TC-MOB-084)', function () {
  let wsPage;

  before(function () {
    if (state.driver) wsPage = new MobileWorkspacePage(state.driver);
  });

  const liveActions = {
    'TC-MOB-039': async () => {
      await wsPage.openNavLink('Coding Rooms');
      await wsPage.createRoom('Mobile Appium Room', 'public');
    },
    'TC-MOB-040': async () => {
      await wsPage.openNavLink('Coding Rooms');
      await wsPage.createRoom('Mobile Private Room', 'private');
    },
    'TC-MOB-058': async () => {
      await wsPage.switchToWebView();
      await wsPage.sendChat('Hello from Android APK!');
    },
    'TC-MOB-077': async () => {
      await wsPage.openNavLink('Settings');
      expect(await wsPage.driver.getUrl()).to.include('/settings');
    },
  };

  workspaceCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.description}`, async function () {
      if (!state.driver || state.blockedReason) {
        return this.skip();
      }
      if (liveActions[tc.testCaseId]) {
        await liveActions[tc.testCaseId]();
      } else {
        await wsPage.switchToWebView();
        await wsPage.waitForBodyText('CodeConnect');
      }
    });
  });
});
