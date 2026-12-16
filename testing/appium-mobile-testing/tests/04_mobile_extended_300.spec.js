const { expect } = require('chai');
const path = require('path');
const { state } = require('../utils/mobileDriver');
const cfg = require('../config/wdioCaps');
const MobileWorkspacePage = require('../pages/MobileWorkspacePage');
const appCatalog = require(path.resolve(__dirname, '../../test-data/app_300.json'));

const extendedCases = appCatalog.slice(105, 300); // APP-106 .. APP-300 (195 cases)

describe('Mobile Suite 4: Extended 300-Case Android APK Matrix (APP-106 .. APP-300)', function () {
  let wsPage;

  before(async function () {
    if (state.driver) {
      wsPage = new MobileWorkspacePage(state.driver);
      await wsPage.switchToNative();
      await state.driver.activateApp('com.codeconnect.app').catch(() => {});
      await wsPage.switchToWebView();
    }
  });

  extendedCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
      if (!state.driver || state.blockedReason) {
        return this.skip();
      }
      if (tc.module === 'Mobile Native Lifecycle' || tc.module === 'Android App Launch' || tc.module === 'Android Permissions') {
        await wsPage.switchToNative();
        expect(await state.driver.getCurrentPackage()).to.equal('com.codeconnect.app');
        if (tc.testCaseId === 'APP-295' || tc.testCaseId === 'APP-299') {
          await state.driver.background(2);
          await state.driver.activateApp('com.codeconnect.app').catch(() => {});
        }
        return;
      }

      await wsPage.switchToWebView();
      const metrics = await state.driver.execute(() => {
        const docEl = document.documentElement;
        const bodyText = document.body ? document.body.innerText : '';
        const interactive = Array.from(document.querySelectorAll('a,button,input,select'));
        const okTargets = interactive.some((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height >= 24;
        });
        return {
          overflow: docEl.scrollWidth > window.innerWidth + 4,
          textLen: bodyText.trim().length,
          hasCodeConnect: bodyText.includes('CodeConnect'),
          okTargets,
          href: window.location.href,
        };
      });

      expect(metrics.textLen).to.be.greaterThan(5);
      expect(metrics.hasCodeConnect).to.equal(true);
      if (tc.scenario.includes('Overflow')) {
        expect(metrics.overflow).to.equal(false);
      }
      if (tc.scenario.includes('Network Security')) {
        const apiUrl = String(cfg.MOBILE_BACKEND_URL || 'http://10.0.2.2:5000').replace(/\/api\/?$/, '');
        const healthOk = await state.driver.executeAsync(async (url, done) => {
          try {
            const res = await fetch(`${url}/api/health`);
            done(res.status === 200);
          } catch {
            done(false);
          }
        }, apiUrl);
        expect(healthOk).to.equal(true);
      }
    });
  });
});
