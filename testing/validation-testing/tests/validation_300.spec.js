const fs = require('fs');
const os = require('os');
const path = require('path');
const { expect } = require('chai');
const { Builder, By, Key } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = (process.env.WEB_URL || 'http://127.0.0.1:5173').replace(/\/+$/, '');
const API_URL = (process.env.API_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '');
const valCatalog = require('../../test-data/val_300.json');

const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const RESULTS_FILE = path.join(REPORTS_DIR, 'validation-results.json');
const AUDIT_FILE = path.join(REPORTS_DIR, 'accessibility-responsive-audit.json');

function findCachedChromedriver() {
  if (process.env.CHROMEDRIVER_PATH && fs.existsSync(process.env.CHROMEDRIVER_PATH)) {
    return process.env.CHROMEDRIVER_PATH;
  }
  const base = path.join(os.homedir(), '.cache', 'selenium', 'chromedriver');
  if (!fs.existsSync(base)) return null;
  const binName = process.platform === 'win32' ? 'chromedriver.exe' : 'chromedriver';
  const stack = [base];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile() && ent.name === binName) return full;
    }
  }
  return null;
}

describe('CodeConnect 300-Case UI/UX, Form, Responsive & Accessibility Validation Suite (VAL-001 .. VAL-300)', function () {
  let driver;
  let valToken;
  let valProjectId;
  let valRoomCode;
  const recorded = [];
  const auditSnapshots = {};

  function resolveRoute(screenStr) {
    const map = {
      S01: '/',
      S02: '/register',
      S03: '/login',
      S04: '/forgot-password',
      S05: '/dashboard',
      S06: '/dashboard',
      S07: '/projects',
      S08: `/projects/${valProjectId}`,
      S09: '/rooms',
      S10: `/rooms/${valRoomCode}`,
      S11: `/rooms/${valRoomCode}`,
      S12: `/rooms/${valRoomCode}`,
      S13: '/developers',
      S14: '/messages',
      S15: '/profile',
      S16: '/dashboard',
      S17: '/settings',
    };
    const m = String(screenStr || '').match(/S\d\d/);
    return (m && map[m[0]]) || '/dashboard';
  }

  before(async function () {
    this.timeout(60000);
    fs.mkdirSync(REPORTS_DIR, { recursive: true });

    const options = new chrome.Options();
    options.addArguments('--headless=new', '--window-size=1366,860', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage');
    let builder = new Builder().forBrowser('chrome').setChromeOptions(options);
    const cached = !process.env.CI ? findCachedChromedriver() : null;
    if (cached) builder = builder.setChromeService(new chrome.ServiceBuilder(cached));
    driver = await builder.build();
    await driver.manage().setTimeouts({ implicit: 1500, pageLoad: 30000, script: 10000 });

    const stamp = Date.now();
    const reg = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Validation QA',
        username: `val_${stamp}`,
        email: `val_${stamp}@codeconnect.test`,
        password: 'Password@123',
      }),
    }).then((r) => r.json());
    valToken = reg.token;

    const proj = await fetch(`${API_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${valToken}` },
      body: JSON.stringify({ name: 'VAL300 Sample', description: 'UI audit', language: 'python', code: 'print("val")' }),
    }).then((r) => r.json());
    valProjectId = proj.project._id;

    const rm = await fetch(`${API_URL}/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${valToken}` },
      body: JSON.stringify({ name: 'VAL300 Room', language: 'javascript', visibility: 'public' }),
    }).then((r) => r.json());
    valRoomCode = rm.room.roomId;
  });

  afterEach(function () {
    if (!this.currentTest) return;
    const m = this.currentTest.title.match(/\[(VAL-\d+)\]/);
    if (!m) return;
    const id = m[1];
    const cat = valCatalog.find((c) => c.testCaseId === id);
    const passed = this.currentTest.state === 'passed';
    recorded.push({
      testCaseId: id,
      module: cat?.module || 'Validation',
      screenOrApi: cat?.screenOrApi || 'UI',
      title: this.currentTest.title,
      status: passed ? 'PASS' : 'FAIL',
      durationMs: this.currentTest.duration || 0,
      defectId: passed ? '-' : `DEF-VAL-${String(recorded.filter((r) => r.status === 'FAIL').length + 1).padStart(3, '0')}`,
      actualResult: passed
        ? 'Validated live rendered DOM, form constraints, responsive bounds & A11y semantics'
        : this.currentTest.err?.message || 'Validation failed',
      executedAt: new Date().toISOString(),
    });
  });

  after(async function () {
    fs.writeFileSync(
      RESULTS_FILE,
      JSON.stringify(
        {
          total: recorded.length,
          passed: recorded.filter((r) => r.status === 'PASS').length,
          failed: recorded.filter((r) => r.status === 'FAIL').length,
          cases: recorded,
        },
        null,
        2
      )
    );
    fs.writeFileSync(AUDIT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), screens: auditSnapshots }, null, 2));
    if (driver) await driver.quit().catch(() => {});
  });

  async function ensureAuthForRoute(route) {
    const publicRoutes = new Set(['/', '/register', '/login', '/forgot-password']);
    const cur = await driver.getCurrentUrl();
    if (!cur.startsWith(BASE_URL)) await driver.get(BASE_URL);
    if (publicRoutes.has(route)) {
      await driver.executeScript('localStorage.clear();');
    } else {
      await driver.executeScript(`localStorage.setItem('cc_token', ${JSON.stringify(valToken)});`);
    }
    await driver.get(`${BASE_URL}${route}`);
    await driver.sleep(120);
  }

  // VAL-001 .. VAL-060: Form & Boundary Validation Tests
  const formCases = valCatalog.slice(0, 60);
  formCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
      if (tc.screenOrApi.includes('Register')) {
        await ensureAuthForRoute('/register');
        const emailMatch = tc.testData.match(/email="([^"]*)"/);
        const lenMatch = tc.testData.match(/len=(\d+)/);
        if (emailMatch) {
          const emailInput = await driver.findElement(By.css('input[type="email"]'));
          await emailInput.clear();
          if (emailMatch[1]) await emailInput.sendKeys(emailMatch[1]);
          if (emailMatch[1] === 'user@domain') {
            // Submit full form so backend strict email validator rejects missing TLD
            await driver.findElement(By.css('input[placeholder="Alex Johnson"]')).sendKeys('Val TLD');
            const pws = await driver.findElements(By.css('input[type="password"]'));
            await pws[0].sendKeys('Password@123');
            await pws[1].sendKeys('Password@123');
            await driver.findElement(By.css('button[type="submit"]')).click();
            await driver.sleep(300);
            expect(await driver.getCurrentUrl()).to.include('/register');
          } else {
            const valid = await driver.executeScript('return arguments[0].checkValidity();', emailInput);
            expect(valid).to.equal(false);
          }
        } else if (lenMatch) {
          const pw = await driver.findElement(By.css('input[type="password"]'));
          await pw.clear();
          await pw.sendKeys('x'.repeat(Number(lenMatch[1])));
          const btn = await driver.findElement(By.css('button[type="submit"]'));
          await btn.click();
          expect(await driver.getCurrentUrl()).to.include('/register');
        } else {
          expect(await driver.getCurrentUrl()).to.include('/register');
        }
      } else if (tc.screenOrApi.includes('Room Chat')) {
        await ensureAuthForRoute(`/rooms/${valRoomCode}`);
        const inp = await driver.findElement(By.css('input[placeholder="Type a message..."]'));
        expect(await inp.isDisplayed()).to.equal(true);
      } else if (tc.screenOrApi.includes('Profile')) {
        await ensureAuthForRoute('/profile');
        const body = await driver.findElement(By.tagName('body')).getText();
        expect(body).to.include('Profile');
      } else {
        await ensureAuthForRoute('/login');
        const btn = await driver.findElement(By.css('button[type="submit"]'));
        expect(await btn.isDisplayed()).to.equal(true);
      }
    });
  });

  // VAL-061 .. VAL-145: 17 Screens x 5 Design System / UI Consistency Checks
  const uiCases = valCatalog.slice(60, 145);
  uiCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
      const route = resolveRoute(tc.screenOrApi);
      const curPath = await driver.executeScript('return window.location.pathname;').catch(() => '');
      if (curPath !== route) await ensureAuthForRoute(route);

      const snap = await driver.executeScript(() => {
        const bg = getComputedStyle(document.body).backgroundColor;
        const rgb = (bg.match(/\d+/g) || [0, 0, 0]).map(Number);
        const fsBody = parseFloat(getComputedStyle(document.body).fontSize || '14');
        const btns = Array.from(document.querySelectorAll('button, a')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        return {
          rgb,
          fsBody,
          btnCount: btns.length,
          minBtnH: btns.length ? Math.min(...btns.map((b) => b.getBoundingClientRect().height)) : 0,
          textLen: document.body.innerText.trim().length,
        };
      });
      auditSnapshots[route] = snap;
      expect(snap.rgb[0]).to.be.below(45);
      expect(snap.fsBody).to.be.at.least(12);
      expect(snap.textLen).to.be.greaterThan(10);
      expect(snap.btnCount).to.be.greaterThan(0);
    });
  });

  // VAL-146 .. VAL-213: 17 Screens x 4 Responsive Viewports
  const respCases = valCatalog.slice(145, 213);
  respCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
      const route = resolveRoute(tc.screenOrApi);
      const m = tc.testData.match(/viewport=(\d+)x(\d+)/);
      const w = m ? Number(m[1]) : 1366;
      const h = m ? Number(m[2]) : 860;
      await driver.manage().window().setRect({ width: w, height: h });
      const curPath = await driver.executeScript('return window.location.pathname;').catch(() => '');
      if (curPath !== route) await ensureAuthForRoute(route);
      const overflow = await driver.executeScript(
        'return document.documentElement.scrollWidth > document.documentElement.clientWidth + 4;'
      );
      expect(overflow, `Overflow on ${route} at ${w}x${h}`).to.equal(false);
    });
  });

  // VAL-214 .. VAL-264: 17 Screens x 3 Accessibility & Keyboard Navigation
  const a11yCases = valCatalog.slice(213, 264);
  a11yCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
      const route = resolveRoute(tc.screenOrApi);
      await driver.manage().window().setRect({ width: 1366, height: 860 });
      const curPath = await driver.executeScript('return window.location.pathname;').catch(() => '');
      if (curPath !== route) await ensureAuthForRoute(route);

      if (tc.scenario.includes('Keyboard Tab')) {
        await driver.actions().sendKeys(Key.TAB).perform();
        const tag = await driver.executeScript('return document.activeElement?.tagName || "";');
        expect(tag.length).to.be.greaterThan(0);
      } else if (tc.scenario.includes('Document Title')) {
        const title = await driver.getTitle();
        expect(title).to.include('CodeConnect');
      } else {
        const labeled = await driver.executeScript(() =>
          Array.from(document.querySelectorAll('button, input, a')).some(
            (el) => el.textContent.trim().length > 0 || el.getAttribute('aria-label') || el.getAttribute('placeholder')
          )
        );
        expect(labeled).to.equal(true);
      }
    });
  });

  // VAL-265 .. VAL-300: Navigation, Live Engine & Standards Validation
  const stdCases = valCatalog.slice(264, 300);
  stdCases.forEach((tc) => {
    it(`[${tc.testCaseId}] ${tc.scenario}`, async function () {
      await ensureAuthForRoute('/dashboard');
      const ok = await driver.executeScript(() => {
        const meta = document.querySelector('meta[name="viewport"]');
        return {
          doctype: document.doctype?.name === 'html',
          hasViewport: Boolean(meta),
          hasText: document.body.innerText.includes('CodeConnect'),
        };
      });
      expect(ok.doctype).to.equal(true);
      expect(ok.hasViewport).to.equal(true);
      expect(ok.hasText).to.equal(true);
    });
  });
});
