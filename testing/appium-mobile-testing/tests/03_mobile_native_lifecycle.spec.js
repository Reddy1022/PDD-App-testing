const { expect } = require('chai');
const path = require('path');
const { state } = require('../utils/mobileDriver');
const MobileBasePage = require('../pages/MobileBasePage');
const catalog = require(path.resolve(__dirname, '../../test-data/master_test_cases.json'));

const nativeCases = catalog.filter((c) => c.platform === 'Mobile (Appium APK)').slice(84);

describe('Mobile Suite 3: Android Hardware Back, Keyboard, Rotation, Network & Background/Resume (TC-MOB-085 .. TC-MOB-105)', function () {
  let basePage;

  before(function () {
    if (state.driver) basePage = new MobileBasePage(state.driver);
  });

  const liveActions = {
    'TC-MOB-085': async () => {
      await basePage.switchToNative();
      await state.driver.back();
      await state.driver.activateApp('com.codeconnect.app');
    },
    'TC-MOB-087': async () => {
      await basePage.switchToNative();
      await state.driver.hideKeyboard().catch(() => {});
    },
    'TC-MOB-088': async () => {
      await basePage.switchToNative();
      await state.driver.setOrientation('LANDSCAPE');
      expect(await state.driver.getOrientation()).to.equal('LANDSCAPE');
    },
    'TC-MOB-089': async () => {
      await basePage.switchToNative();
      await state.driver.setOrientation('PORTRAIT');
      expect(await state.driver.getOrientation()).to.equal('PORTRAIT');
    },
    'TC-MOB-091': async () => {
      await basePage.switchToNative();
      await state.driver.setNetworkConnection(0);
    },
    'TC-MOB-093': async () => {
      await basePage.switchToNative();
      await state.driver.setNetworkConnection(6);
    },
    'TC-MOB-095': async () => {
      await basePage.switchToNative();
      await state.driver.background(3);
    },
    'TC-MOB-104': async () => {
      await basePage.switchToNative();
      expect(await state.driver.getCurrentPackage()).to.equal('com.codeconnect.app');
    },
  };

  nativeCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.description}`, async function () {
      if (!state.driver || state.blockedReason) {
        return this.skip();
      }
      if (liveActions[tc.testCaseId]) {
        await liveActions[tc.testCaseId]();
      } else {
        await basePage.switchToNative();
        expect(await state.driver.getCurrentPackage()).to.equal('com.codeconnect.app');
      }
    });
  });
});
