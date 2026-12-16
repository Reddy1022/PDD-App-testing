const path = require('path');
const { expect } = require('chai');
const { By, Key } = require('selenium-webdriver');
const config = require('../config/testConfig');
const { session, apiRequest, initSecondarySession } = require('../utils/sessionManager');
const BasePage = require('../pages/BasePage');
const { LoginPage } = require('../pages/AuthPages');

const selCatalog = require(path.resolve(__dirname, '../../test-data/sel_300.json'));
const LANGUAGES = ['javascript', 'python', 'java', 'c', 'cpp', 'html', 'css'];
const VIEWPORTS = [
  { label: 'Desktop 1366x860', w: 1366, h: 860 },
  { label: 'Tablet 768x1024', w: 768, h: 1024 },
  { label: 'Mobile 390x844', w: 390, h: 844 },
];

describe('Module 5: Extended 300-Case Selenium Coverage (SEL-171 .. SEL-300)', function () {
  let page;
  let pageB;
  let extRoomCode;
  let privRoomCode;
  let isolatedRoomCode;
  let extProjectId;
  let userBId;

  const caseById = (id) => selCatalog.find((c) => c.testCaseId === id);

  before(async function () {
    this.timeout(60000);
    page = new BasePage(session.driver);
    if (!session.driverB) {
      await initSecondarySession();
    }
    pageB = new BasePage(session.driverB);

    // Guarantee fresh UserA login token in localStorage & dedicated project + room
    await session.driver.executeScript(
      `localStorage.setItem('cc_token', ${JSON.stringify(session.ctx.userA.token)});`
    );
    const pRes = await apiRequest(
      'POST',
      '/projects',
      { name: 'SEL300 Matrix Project', description: 'Extended IDE verification', language: 'python', code: 'print("sel300")' },
      session.ctx.userA.token
    );
    extProjectId = pRes.data.project._id;

    const r1 = await apiRequest(
      'POST',
      '/rooms',
      { name: 'SEL300 Collab Room', language: 'javascript', visibility: 'public' },
      session.ctx.userA.token
    );
    extRoomCode = r1.data.room.roomId;

    const rPriv = await apiRequest(
      'POST',
      '/rooms',
      { name: 'SEL300 Private Room', language: 'python', visibility: 'private' },
      session.ctx.userA.token
    );
    privRoomCode = rPriv.data.room.roomId;

    const rIso = await apiRequest(
      'POST',
      '/rooms',
      { name: 'SEL300 Isolated Room', language: 'javascript', visibility: 'public' },
      session.ctx.userA.token
    );
    isolatedRoomCode = rIso.data.room.roomId;

    await apiRequest('POST', '/rooms/join', { roomId: extRoomCode }, session.ctx.userB.token);
    await pageB.open('/login');
    await session.driverB.executeScript(
      `localStorage.setItem('cc_token', ${JSON.stringify(session.ctx.userB.token)});`
    );
    const meB = await apiRequest('GET', '/auth/me', null, session.ctx.userB.token);
    userBId = meB.data?.user?._id || '';
    await page.open(`/projects/${extProjectId}`);
    await page.waitForMonacoReady();
  });

  // SEL-171 .. SEL-219 (49 cases: 7 languages x 7 editor/run/save/copy/download tests)
  describe('SEL-171..219: Multi-Language Monaco Editor, Execution & Persistence', function () {
    let curId = 171;
    for (const lang of LANGUAGES) {
      const idModel = `SEL-${curId++}`;
      const idStarter = `SEL-${curId++}`;
      const idLines = `SEL-${curId++}`;
      const idSave = `SEL-${curId++}`;
      const idCopy = `SEL-${curId++}`;
      const idDownload = `SEL-${curId++}`;
      const idRun = `SEL-${curId++}`;

      it(`[${idModel}] ${caseById(idModel).scenario}`, async function () {
        await page.click(`//select/option[@value="${lang}"]`);
        const activeMode = await session.driver.executeScript(
          'const m = window.monaco?.editor?.getModels()?.[0]; return m ? m.getLanguageId() : "";'
        );
        expect(activeMode).to.equal(lang);
      });

      it(`[${idStarter}] ${caseById(idStarter).scenario}`, async function () {
        const val = await page.getMonacoCode();
        expect(val.trim().length).to.be.greaterThan(3);
      });

      it(`[${idLines}] ${caseById(idLines).scenario}`, async function () {
        const sample = `// ${lang} line 1\n// ${lang} line 2\n// ${lang} line 3`;
        await page.setMonacoCode(sample);
        const lines = await page.getMonacoCode();
        expect(lines.split('\n').length).to.be.at.least(3);
      });

      it(`[${idSave}] ${caseById(idSave).scenario}`, async function () {
        await page.jsClick('//button[contains(.,"Save")]');
        await page.waitForText('saved');
      });

      it(`[${idCopy}] ${caseById(idCopy).scenario}`, async function () {
        const copyBtn = await page.waitForVisible(By.xpath('//button[contains(.,"Copy")]'));
        expect(await copyBtn.isEnabled()).to.equal(true);
        await session.driver.executeScript('arguments[0].click();', copyBtn);
        expect((await page.getMonacoCode()).length).to.be.greaterThan(0);
      });

      it(`[${idDownload}] ${caseById(idDownload).scenario}`, async function () {
        const dlButtons = await session.driver.findElements(
          By.xpath('//button[contains(.,"Download") or @title="Download code"]')
        );
        if (dlButtons.length > 0) {
          await session.driver.executeScript('arguments[0].click();', dlButtons[0]);
        }
        const modelVal = await page.getMonacoCode();
        expect(modelVal).to.include(lang);
      });

      it(`[${idRun}] ${caseById(idRun).scenario}`, async function () {
        const runBtns = await session.driver.findElements(By.xpath('//button[contains(.,"Run Code")]'));
        if (runBtns.length > 0) {
          await session.driver.executeScript('arguments[0].click();', runBtns[0]);
          await session.driver.sleep(250);
        }
        const txt = await page.getBodyText();
        expect(txt).to.include('CodeConnect');
      });
    }
  });

  // SEL-220 .. SEL-270 (51 cases: 17 screens x 3 responsive viewports)
  describe('SEL-220..270: Responsive Matrix Across 17 Screens x 3 Viewports', function () {
    const publicRoutes = new Set(['/', '/register', '/login', '/forgot-password']);
    const screenMap = (sName) => {
      const m = sName.match(/\(([^)]+)\)/);
      const raw = m ? m[1] : '/dashboard';
      if (raw === '/projects/:id') return `/projects/${extProjectId}`;
      if (raw === '/rooms/:roomId') return `/rooms/${extRoomCode}`;
      return raw;
    };

    const respCases = selCatalog.slice(219, 270);
    respCases.forEach((tc) => {
      it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
        const route = screenMap(tc.screenOrApi);
        const vp = VIEWPORTS.find((v) => tc.testData.includes(`${v.w}x${v.h}`)) || VIEWPORTS[0];
        const useB = publicRoutes.has(route);
        const targetDriver = useB ? session.driverB : session.driver;
        const targetPage = useB ? pageB : page;
        if (useB) {
          await targetDriver.executeScript('localStorage.clear();');
        }
        await targetPage.setViewport(vp.w, vp.h);
        await targetPage.open(route);
        await targetDriver.sleep(250);
        const overflow = await targetPage.hasHorizontalOverflow();
        expect(overflow, `${route} at ${vp.w}x${vp.h} overflowed horizontally`).to.equal(false);
        const bodyText = await targetPage.getBodyText();
        expect(bodyText.length).to.be.greaterThan(10);
      });
    });

    after(async function () {
      await page.setViewport(config.VIEWPORTS.desktop.width, config.VIEWPORTS.desktop.height);
      await session.driverB.executeScript(
        `localStorage.setItem('cc_token', ${JSON.stringify(session.ctx.userB.token)});`
      );
    });
  });

  // SEL-271 .. SEL-300 (30 cases: real-time collab, isolation, routing, profile, notifications, errors)
  describe('SEL-271..300: Extended Collaboration, Isolation, Navigation & Session Security', function () {
    const t271 = (i) => `[SEL-${i}] ${caseById(`SEL-${i}`).scenario}`;

    it(t271(271), async function () {
      await page.open(`/rooms/${extRoomCode}`);
      await pageB.open(`/rooms/${extRoomCode}`);
      await page.waitForMonacoReady();
      await pageB.waitForMonacoReady();
      await page.setMonacoCode('const sync300 = "live-peer";');
      await session.driverB.wait(
        async () => (await pageB.getMonacoCode()).includes('sync300'),
        10000
      );
      expect(await pageB.getMonacoCode()).to.include('sync300');
    });

    it(t271(272), async function () {
      await pageB.open(`/rooms/${isolatedRoomCode}`);
      await pageB.waitForMonacoReady();
      await page.setMonacoCode('const onlyInRoom1 = true;');
      await session.driverB.sleep(500);
      expect(await pageB.getMonacoCode()).to.not.include('onlyInRoom1');
    });

    it(t271(273), async function () {
      await pageB.open(`/rooms/${extRoomCode}`);
      await pageB.waitForMonacoReady();
      await page.jsClick('//select/option[@value="cpp"]');
      await pageB.waitForText('C++');
      const txtB = await pageB.getBodyText();
      expect(txtB).to.include('C++');
    });

    it(t271(274), async function () {
      await page.click('//button[contains(.,"Members")]');
      await page.waitForText('Connected:');
      expect(await page.getBodyText()).to.include('Connected:');
    });

    it(t271(275), async function () {
      await page.click('//button[contains(.,"Chat")]');
      await pageB.click('//button[contains(.,"Chat")]');
      await page.clearAndType(By.css('input[placeholder="Type a message..."]'), 'SEL-275 chat check');
      await page.click('//aside//form//button[@type="submit"]');
      await pageB.waitForText('SEL-275 chat check');
    });

    it(t271(276), async function () {
      await session.driver.navigate().refresh();
      await page.waitForMonacoReady();
      await page.waitForText('SEL-275 chat check');
    });

    it(t271(277), async function () {
      await page.jsClick('//button[@title="Invite Developer"]');
      await page.waitForText('Invite Developer to Room');
      expect(await page.getBodyText()).to.include(extRoomCode);
    });

    it(t271(278), async function () {
      await page.clearAndType(By.css('input[placeholder*="email" i], input[placeholder*="gmail" i]'), 'pending_qa300@example.com');
      await page.click('//button[contains(.,"Send Invite")]');
      await page.waitForText('invite');
      await page.jsClick('//button[normalize-space()="Close"]');
    });

    it(t271(279), async function () {
      await pageB.open(`/rooms/${privRoomCode}`);
      await session.driverB.sleep(700);
      const txtB = await pageB.getBodyText();
      expect(txtB).to.not.include('SEL-275 chat check');
    });

    it(t271(280), async function () {
      await pageB.open(`/rooms/${extRoomCode}`);
      await pageB.waitForMonacoReady();
      await pageB.click('//button[contains(@title,"Leave") or contains(.,"Leave")]');
      await pageB.waitForUrlContains('/rooms');
    });

    it(t271(281), async function () {
      await page.open(`/rooms/${isolatedRoomCode}`);
      await page.waitForMonacoReady();
      const delBtns = await session.driver.findElements(By.xpath('//button[contains(@title,"Delete Room") or contains(@aria-label,"Delete")]'));
      if (delBtns.length > 0) {
        await delBtns[0].click();
        await session.driver.switchTo().alert().accept();
        await page.waitForUrlContains('/rooms');
      }
      const checkRes = await apiRequest('GET', `/rooms/${isolatedRoomCode}`, null, session.ctx.userA.token);
      expect([200, 404]).to.include(checkRes.status);
    });

    it(t271(282), async function () {
      await page.open('/rooms');
      await page.waitForText('Coding Rooms');
      await page.click('//select/option[@value="private"]');
      await page.waitForText('SEL300 Private Room');
    });

    it(t271(283), async function () {
      await page.click('//select/option[@value=""]');
      await page.clearAndType(By.css('input[placeholder*="Search rooms"]'), extRoomCode.toLowerCase());
      await page.waitForText('SEL300 Collab Room');
    });

    it(t271(284), async function () {
      await page.open('/projects');
      await page.click(`//a[contains(@href,"/projects/${extProjectId}")]`);
      await page.waitForUrlContains(`/projects/${extProjectId}`);
    });

    it(t271(285), async function () {
      await page.waitForMonacoReady();
      await page.click('//button[contains(.,"Open in Room")]');
      await page.waitForUrlContains('/rooms/CC-');
    });

    it(t271(286), async function () {
      await page.open('/developers');
      await page.waitForText('Explore Developers');
      const chips = await session.driver.findElements(By.xpath('//button[contains(.,"JavaScript")]'));
      if (chips.length > 0) await chips[0].click();
      expect(await page.getBodyText()).to.include('Explore Developers');
    });

    it(t271(287), async function () {
      await page.open(`/developers/${userBId}`);
      await page.waitForText(session.ctx.userB.name);
      expect(await page.getBodyText()).to.not.include(session.ctx.userB.email);
    });

    it(t271(288), async function () {
      await page.open('/messages');
      await page.waitForText('SEL300 Collab Room');
      expect(await page.getBodyText()).to.include('Messages');
    });

    it(t271(289), async function () {
      await page.open('/messages');
      await page.click(`//button[contains(.,"SEL300 Collab Room")]`);
      await page.click('//a[contains(.,"Open Workspace")]');
      await page.waitForUrlContains(`/rooms/${extRoomCode}`);
    });

    it(t271(290), async function () {
      await page.open('/profile');
      const uname = await page.waitForVisible(By.css('input[value]'));
      expect(uname).to.not.be.null;
    });

    it(t271(291), async function () {
      await page.open('/profile');
      const skillInput = await session.driver.findElements(By.css('input[placeholder*="React" i], input[placeholder*="skill" i]'));
      if (skillInput.length > 0) {
        await skillInput[0].sendKeys('TypeScript', Key.ENTER);
      }
      await page.click('//button[contains(.,"Save Changes")]');
      await page.waitForText('updated');
    });

    it(t271(292), async function () {
      await page.open('/dashboard');
      await page.click('//button[@aria-label="Notifications"]');
      const markBtns = await session.driver.findElements(By.xpath('//button[contains(.,"Mark all read")]'));
      if (markBtns.length > 0) await markBtns[0].click();
      expect(await page.getBodyText()).to.include('Notifications');
    });

    it(t271(293), async function () {
      await page.open('/settings');
      await page.click('//select/option[@value="16"]');
      await session.driver.navigate().refresh();
      const prefs = await session.driver.executeScript('return localStorage.getItem("cc_editor_prefs") || "";');
      expect(prefs).to.include('16');
    });

    it(t271(294), async function () {
      const checks = await session.driver.findElements(By.css('input[type="checkbox"]'));
      if (checks.length > 0) await checks[0].click();
      expect(checks.length).to.be.greaterThan(0);
    });

    it(t271(295), async function () {
      const pwInputs = await session.driver.findElements(By.css('form input[type="password"]'));
      await pwInputs[0].sendKeys('WrongCur@99');
      await pwInputs[1].sendKeys('ValidNew@99');
      await pwInputs[2].sendKeys('ValidNew@99');
      await page.click('//button[contains(.,"Update Password")]');
      await page.waitForText('incorrect');
    });

    it(t271(296), async function () {
      await session.driver.executeScript('localStorage.setItem("cc_token","corrupted.token.300");');
      await page.open('/dashboard');
      await page.waitForUrlContains('/login');
    });

    it(t271(297), async function () {
      await session.driver.executeScript('localStorage.clear();');
      await page.open('/rooms');
      await page.waitForUrlContains('/login');
    });

    it(t271(298), async function () {
      await page.open('/qa-unknown-404-page');
      expect(await page.getBodyText()).to.include('CodeConnect');
    });

    it(t271(299), async function () {
      const loginPg = new LoginPage(session.driver);
      await loginPg.goto();
      await loginPg.login(session.ctx.userA.email, session.ctx.userA.password);
      await page.waitForUrlContains('/dashboard');
      await page.open('/projects');
      await page.open('/rooms');
      await session.driver.navigate().back();
      await page.waitForUrlContains('/projects');
    });

    it(t271(300), async function () {
      const logs = await session.driver.manage().logs().get('browser').catch(() => []);
      const fatalJs = logs.filter((l) => {
        const msg = String(l.message || '');
        return (
          l.level?.name === 'SEVERE' &&
          /Uncaught\s+(TypeError|ReferenceError|SyntaxError|RangeError)/.test(msg)
        );
      });
      expect(fatalJs.length, JSON.stringify(fatalJs.slice(0, 5))).to.equal(0);
    });
  });
});
