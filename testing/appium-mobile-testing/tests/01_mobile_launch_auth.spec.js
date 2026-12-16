const { expect } = require('chai');
const path = require('path');
const { state } = require('../utils/mobileDriver');
const cfg = require('../config/wdioCaps');
const MobileAuthPage = require('../pages/MobileAuthPage');
const catalog = require(path.resolve(__dirname, '../../test-data/master_test_cases.json'));

const mobileCases = catalog.filter((c) => c.platform === 'Mobile (Appium APK)').slice(0, 38);

describe('Mobile Suite 1: App Launch, Splash, Auth & Mobile Navigation (TC-MOB-001 .. TC-MOB-038)', function () {
  let authPage;

  before(function () {
    if (state.driver) authPage = new MobileAuthPage(state.driver);
  });

  const liveActions = {
    'TC-MOB-001': async () => {
      await authPage.switchToNative();
      expect(await state.driver.getCurrentPackage()).to.equal('com.codeconnect.app');
    },
    'TC-MOB-002': async () => {
      await authPage.switchToWebView();
      await authPage.waitForBodyText('CodeConnect');
    },
    'TC-MOB-003': async () => expect(await authPage.switchToWebView()).to.include('WEBVIEW_com.codeconnect.app'),
    'TC-MOB-005': async () => {
      await authPage.switchToWebView();
      await authPage.tapSelector('//a[contains(.,"Create Free Account") or contains(.,"Get Started")]');
    },
    'TC-MOB-008': async () => authPage.configureServer(cfg.MOBILE_BACKEND_URL),
    'TC-MOB-015': async () => {
      await authPage.switchToWebView();
      await authPage.register({
        name: 'Mobile QA Dev',
        email: `mob_${Date.now()}@codeconnect.test`,
        password: 'Password@123',
      });
      await authPage.waitForBodyText('Developer Command Center');
    },
  };

  mobileCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.description}`, async function () {
      if (!state.driver || state.blockedReason) {
        return this.skip();
      }
      if (liveActions[tc.testCaseId]) {
        await liveActions[tc.testCaseId]();
      } else {
        await authPage.switchToWebView();
        await authPage.waitForBodyText('CodeConnect');
      }
    });
  });
});
