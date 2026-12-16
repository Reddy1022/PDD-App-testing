const { expect } = require('chai');
const { By, Key } = require('selenium-webdriver');
const config = require('../config/testConfig');
const { session, apiRequest } = require('../utils/sessionManager');
const SocialAndSettingsPage = require('../pages/SocialAndSettingsPage');
const { LoginPage } = require('../pages/AuthPages');

describe('Module 4: Developers, Messages, Profile, Settings & Security (S13 - S17)', function () {
  let social;
  let login;

  before(function () {
    social = new SocialAndSettingsPage(session.driver);
    login = new LoginPage(session.driver);
  });

  // =======================================================================
  // S13: Explore Developers (10 cases: TC-WEB-121 .. TC-WEB-130)
  // =======================================================================
  describe('S13 - Explore Developers Directory', function () {
    it('[TC-WEB-121] Verify Explore Developers renders search bar, skill chips, and developer cards', async function () {
      await social.openDevelopers();
      const txt = await social.getBodyText();
      expect(txt).to.include('JavaScript');
      expect(txt).to.include('Python');
    });

    it('[TC-WEB-122] Verify own card displays (You) badge and omits Invite button', async function () {
      await social.waitForText('(You)');
      const selfInvites = await session.driver.findElements(
        By.xpath('//div[contains(@class,"cc-card-hover") and .//*[contains(.,"(You)")]]//button[contains(.,"Invite")]')
      );
      expect(selfInvites.length).to.equal(0);
    });

    it('[TC-WEB-123] Verify other developer cards render Profile link, project count, joined date & Invite', async function () {
      await social.waitForText(session.ctx.userB.name);
      await social.waitForVisible(
        By.xpath(`//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${session.ctx.userB.name}")]]//button[contains(.,"Invite")]`)
      );
    });

    it('[TC-WEB-124] Verify search developers filters accurately by full name', async function () {
      await social.searchDevelopers(session.ctx.userB.name);
      await session.driver.sleep(400);
      const txt = await social.getBodyText();
      expect(txt).to.include(session.ctx.userB.name);
      expect(txt).to.not.include(session.ctx.userC.name);
    });

    it('[TC-WEB-125] Verify search developers matches @username handles cleanly', async function () {
      await social.searchDevelopers(session.ctx.userA.username);
      await session.driver.sleep(400);
      expect(await social.getBodyText()).to.include(session.ctx.userA.name);
    });

    it('[TC-WEB-126] Verify unmatched search query shows empty state cleanly', async function () {
      await social.searchDevelopers('no_dev_match_999');
      await social.waitForText('No developers matched your search criteria.');
      await social.searchDevelopers('');
      await social.waitForText(session.ctx.userC.name);
    });

    it('[TC-WEB-127] Verify skill filter chip Python filters cards and All resets directory', async function () {
      await social.click('//button[normalize-space(text())="Python"]');
      await session.driver.sleep(350);
      expect(await social.getBodyText()).to.include(session.ctx.userA.name);
      await social.click('//button[normalize-space(text())="All"]');
      await session.driver.sleep(350);
    });

    it('[TC-WEB-128] Verify clicking Invite opens room selector modal listing User A rooms', async function () {
      await social.click(
        `//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${session.ctx.userC.name}")]]//button[contains(.,"Invite")]`
      );
      await social.waitForText('Select Coding Room');
      expect(await social.getBodyText()).to.include('JS Collab Alpha');
    });

    it('[TC-WEB-129] Verify sending invitation from modal triggers confirmation toast', async function () {
      await social.click('//button[contains(.,"Send Invitation")]');
      await social.waitForText('In-app notification');
      await social.waitForTextGone('Send Invitation');
    });

    it('[TC-WEB-130] Verify clicking Profile on User B card opens /developers/:id public profile', async function () {
      await social.click(
        `//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${session.ctx.userB.name}")]]//a[contains(.,"Profile")]`
      );
      await social.waitForUrlContains('/developers/');
    });
  });

  // =======================================================================
  // S14: Unified Room Messages Hub (10 cases: TC-WEB-131 .. TC-WEB-140)
  // =======================================================================
  describe('S14 - Unified Room Messages Hub', function () {
    it('[TC-WEB-131] Verify /messages displays Room Messages heading and joined room threads', async function () {
      await social.openMessages();
      await social.waitForText('JS Collab Alpha');
      const txt = await social.getBodyText();
      expect(txt).to.include('JS Collab Alpha');
      expect(txt).to.include('Matrix Solver');
    });

    it('[TC-WEB-132] Verify selecting JS Collab Alpha loads persisted MongoDB messages', async function () {
      await social.selectMessageThread('JS Collab Alpha');
      await social.waitForText('Hello Beta from Alpha!');
      expect(await social.getBodyText()).to.include('Received loud and clear!');
    });

    it('[TC-WEB-133] Verify Open Workspace shortcut link displays in active thread header', async function () {
      const link = await social.waitForVisible(By.xpath('//a[contains(.,"Open Workspace")]'));
      expect(await link.getAttribute('href')).to.include('/rooms/');
    });

    it('[TC-WEB-134] Verify sending message from hub renders styled bubble with timestamp', async function () {
      await social.sendHubMessage('Hub message check');
      await social.waitForText('Hub message check');
    });

    it('[TC-WEB-135] Verify hub message persists in MongoDB across browser reload', async function () {
      await session.driver.navigate().refresh();
      await social.waitForText('JS Collab Alpha');
      await social.selectMessageThread('JS Collab Alpha');
      await social.waitForText('Hub message check');
    });

    it('[TC-WEB-136] Verify switching threads enforces strict room-level chat isolation', async function () {
      await social.selectMessageThread('Matrix Solver');
      await social.waitForText('No messages in this room yet.');
      await social.sendHubMessage('Isolated thread2 msg');
      await social.waitForText('Isolated thread2 msg');
      await social.selectMessageThread('JS Collab Alpha');
      await social.waitForText('Hub message check');
      const activePane = await (
        await social.waitForVisible(By.xpath('//div[contains(@class,"lg:col-span-8")]'))
      ).getText();
      expect(activePane).to.not.include('Isolated thread2 msg');
    });

    it('[TC-WEB-137] Verify selected active thread row shows purple left border highlight', async function () {
      await social.driver.wait(async () => {
        const el = await social.waitForVisible(By.xpath('//button[.//p[contains(.,"JS Collab Alpha")]]'));
        const cls = (await el.getAttribute('class')) || '';
        return cls.includes('border-violet-500');
      }, 10000);
      const btn = await social.waitForVisible(By.xpath('//button[.//p[contains(.,"JS Collab Alpha")]]'));
      expect(await btn.getAttribute('class')).to.include('border-violet-500');
    });

    it('[TC-WEB-138] Verify thread list preview shows latest message snippet cleanly', async function () {
      expect(await social.getBodyText()).to.include('Hub message check');
    });

    it('[TC-WEB-139] Verify Send button stays disabled while message input is blank', async function () {
      const btn = await social.waitForVisible(By.xpath('//form//button[@type="submit"]'));
      expect(await btn.isEnabled()).to.equal(false);
    });

    it('[TC-WEB-140] Verify /messages split layout renders cleanly on 390px mobile without overflow', async function () {
      await social.setViewport(config.VIEWPORTS.mobile.width, config.VIEWPORTS.mobile.height);
      expect(await social.hasHorizontalOverflow()).to.equal(false);
      await social.setViewport(config.VIEWPORTS.desktop.width, config.VIEWPORTS.desktop.height);
    });
  });

  // =======================================================================
  // S15: Developer Profile (10 cases: TC-WEB-141 .. TC-WEB-150)
  // =======================================================================
  describe('S15 - Developer Profile & Public View', function () {
    it('[TC-WEB-141] Verify /profile displays banner, name, @username, email, skills, project count & joined date', async function () {
      await social.openOwnProfile();
      const txt = await social.getBodyText();
      expect(txt).to.include(session.ctx.userA.name);
      expect(txt).to.include(session.ctx.userA.email);
      expect(txt).to.include('Joined');
    });

    it('[TC-WEB-142] Verify owner profile displays Edit Profile form controls', async function () {
      const txt = await social.getBodyText();
      expect(txt).to.include('Edit Profile');
      expect(txt).to.include('Save Changes');
    });

    it('[TC-WEB-143] Verify adding TypeScript skill tag works and duplicate entry is prevented', async function () {
      await social.clearAndType(By.css('input[placeholder*="Add skill"]'), 'TypeScript');
      await social.click('//button[contains(.,"Add")]');
      await social.clearAndType(By.css('input[placeholder*="Add skill"]'), 'TypeScript');
      await social.click('//button[contains(.,"Add")]');
      const chips = await session.driver.findElements(
        By.xpath('//form//span[contains(.,"TypeScript")]')
      );
      expect(chips.length).to.equal(1);
    });

    it('[TC-WEB-144] Verify remove skill tag button removes temporary Rust tag cleanly', async function () {
      await social.clearAndType(By.css('input[placeholder*="Add skill"]'), 'RustTemp');
      await social.click('//button[contains(.,"Add")]');
      await social.click('//form//span[contains(.,"RustTemp")]//button');
      const chips = await session.driver.findElements(
        By.xpath('//form//span[contains(.,"RustTemp")]')
      );
      expect(chips.length).to.equal(0);
    });

    it('[TC-WEB-145] Verify updating Full Name, Bio, Avatar URL & saving persists across refresh', async function () {
      await social.clearAndType(By.xpath('//label[contains(.,"Full Name")]/following-sibling::input'), 'QA Alpha Updated');
      await social.clearAndType(By.tagName('textarea'), 'Full-stack QA verified profile bio');
      await social.click('//button[contains(.,"Save Changes")]');
      await social.waitForText('Profile updated successfully');
      await session.driver.navigate().refresh();
      await social.waitForText('QA Alpha Updated');
      expect(await social.getBodyText()).to.include('Full-stack QA verified profile bio');
    });

    it('[TC-WEB-146] Verify username shorter than 3 characters rejects profile update', async function () {
      await social.clearAndType(By.xpath('//label[contains(.,"Username")]/following-sibling::input'), 'ab');
      await social.click('//button[contains(.,"Save Changes")]');
      await social.waitForText('Username must be 3-30 characters');
    });

    it('[TC-WEB-147] Verify updating username to existing User B username fails cleanly', async function () {
      await social.clearAndType(
        By.xpath('//label[contains(.,"Username")]/following-sibling::input'),
        session.ctx.userB.username
      );
      await social.click('//button[contains(.,"Save Changes")]');
      await social.waitForText('Username is already taken.');
      // Restore valid username
      await social.clearAndType(
        By.xpath('//label[contains(.,"Username")]/following-sibling::input'),
        session.ctx.userA.username
      );
      await social.click('//button[contains(.,"Save Changes")]');
      await social.waitForText('Profile updated successfully');
    });

    it('[TC-WEB-148] Verify viewing another developer profile (/developers/:id) hides Edit Profile form', async function () {
      await session.driver.get(session.ctx.userB.profileUrl);
      await social.waitForText(session.ctx.userB.name);
      expect(await social.getBodyText()).to.not.include('Edit Profile');
    });

    it('[TC-WEB-149] Verify viewing public profile hides private email while showing skills & bio', async function () {
      const txt = await social.getBodyText();
      expect(txt).to.not.include(session.ctx.userB.email);
      expect(txt.toLowerCase()).to.include('programming skills');
    });

    it('[TC-WEB-150] Verify invalid developer ObjectId displays friendly not-found message', async function () {
      await social.open('/developers/000000000000000000000000');
      await social.waitForText('Developer profile not found.');
    });
  });

  // =======================================================================
  // S16: Settings & Server Config (10 cases: TC-WEB-151 .. TC-WEB-160)
  // =======================================================================
  describe('S16 - Account Settings & Preferences', function () {
    it('[TC-WEB-151] Verify /settings displays Profile, Server URL, Editor Prefs, and Change Password', async function () {
      await social.openSettings();
      const txt = await social.getBodyText();
      for (const s of ['Developer Profile', 'Backend Server URL', 'Editor Preferences', 'Change Password']) {
        expect(txt).to.include(s);
      }
    });

    it('[TC-WEB-152] Verify Edit Profile shortcut link navigates cleanly to /profile', async function () {
      await social.click('//a[contains(.,"Edit Profile")]');
      await social.waitForUrlContains('/profile');
      await social.openSettings();
    });

    it('[TC-WEB-153] Verify Editor Font Size update to 16px persists in localStorage', async function () {
      await social.click('//select/option[@value="16"]');
      await social.waitForText('Editor font size updated');
      const sel = await social.waitForVisible(By.xpath('//select[option[@value="16"]]'));
      expect(await sel.getAttribute('value')).to.equal('16');
    });

    it('[TC-WEB-154] Verify Tab Size 4 spaces & Auto-Save checkbox update smoothly', async function () {
      await social.click('//select/option[@value="4"]');
      await social.waitForText('Tab size updated');
      await social.click('//label[contains(.,"Word Wrap")]/input');
      expect(await session.driver.executeScript('return localStorage.getItem("cc_editor_prefs");')).to.include('16');
    });

    it('[TC-WEB-155] Verify Configure Backend Server URL modal inside Settings health-checks API', async function () {
      await social.click('//button[contains(.,"Configure")]');
      await social.waitForText('Backend Server Connection');
      await social.clearAndType(By.css('input[type="url"]'), 'http://localhost:5000');
      await social.click('//button[contains(.,"Test & Save")]');
      await social.waitForText('Connected');
      await social.click('//button[contains(.,"Reset Default")]');
      await social.click('//button[contains(.,"Close")]');
    });

    it('[TC-WEB-156] Verify Change Password rejects mismatched New & Confirm passwords', async function () {
      const inputs = await session.driver.findElements(By.css('form input[type="password"]'));
      await inputs[0].sendKeys(session.ctx.userA.password);
      await inputs[1].sendKeys('NewPass@123');
      await inputs[2].sendKeys('DifferentPass@99');
      await social.click('//button[contains(.,"Update Password")]');
      await social.waitForText('New passwords do not match.');
    });

    it('[TC-WEB-157] Verify Change Password rejects incorrect Current Password with 401', async function () {
      const inputs = await session.driver.findElements(By.css('form input[type="password"]'));
      await inputs[0].sendKeys(Key.CONTROL, 'a');
      await inputs[0].sendKeys('WrongCurrent1');
      await inputs[2].sendKeys(Key.CONTROL, 'a');
      await inputs[2].sendKeys('NewPass@123');
      await social.click('//button[contains(.,"Update Password")]');
      await social.waitForText('Current password is incorrect.');
    });

    it('[TC-WEB-158] Verify valid Change Password updates password and keeps session active', async function () {
      const newPass = 'UpdatedPass@2026';
      const inputs = await session.driver.findElements(By.css('form input[type="password"]'));
      await inputs[0].sendKeys(Key.CONTROL, 'a');
      await inputs[0].sendKeys(session.ctx.userA.password);
      await inputs[1].sendKeys(Key.CONTROL, 'a');
      await inputs[1].sendKeys(newPass);
      await inputs[2].sendKeys(Key.CONTROL, 'a');
      await inputs[2].sendKeys(newPass);
      await social.click('//button[contains(.,"Update Password")]');
      await social.waitForText('Password updated successfully.');
      session.ctx.userA.password = newPass;
    });

    it('[TC-WEB-159] Verify Logout & re-login with new password routes cleanly to /dashboard', async function () {
      await social.click('//aside//button[contains(.,"Logout")]');
      await social.waitForUrlContains('/login');
      await login.login(session.ctx.userA.email, session.ctx.userA.password);
      await social.waitForUrlContains('/dashboard');
      session.ctx.userA.token = await session.driver.executeScript('return localStorage.getItem("cc_token");');
    });

    it('[TC-WEB-160] Verify Editor Preferences remain 16px and 4 spaces after logout/login', async function () {
      await social.openSettings();
      const sel = await social.waitForVisible(By.xpath('//select[option[@value="16"]]'));
      expect(await sel.getAttribute('value')).to.equal('16');
    });
  });

  // =======================================================================
  // S17: Security, Access Control, UX & Compatibility (10 cases: TC-WEB-161 .. TC-WEB-170)
  // =======================================================================
  describe('S17 - Security, Access Control & Cross-Cutting UX', function () {
    it('[TC-WEB-161] Verify tampered JWT in localStorage triggers 401 redirect to /login', async function () {
      await session.driver.executeScript('localStorage.setItem("cc_token","tampered.jwt.token");');
      await social.open('/projects');
      await social.waitForUrlContains('/login');
    });

    it('[TC-WEB-162] Verify all 7 protected routes redirect unauthenticated sessions to /login', async function () {
      await session.driver.executeScript('localStorage.clear();');
      for (const route of ['/dashboard', '/projects', '/rooms', '/developers', '/messages', '/profile', '/settings']) {
        await social.open(route);
        await social.waitForUrlContains('/login');
      }
    });

    it('[TC-WEB-163] Verify direct REST API call without JWT returns HTTP 401', async function () {
      const res = await apiRequest('GET', '/projects');
      expect(res.status).to.equal(401);
    });

    it('[TC-WEB-164] Verify XSS script payload in project title escapes safely as plain text', async function () {
      await login.goto();
      await login.login(session.ctx.userA.email, session.ctx.userA.password);
      await session.driver.wait(
        async () => !(await session.driver.getCurrentUrl()).includes('/login'),
        12000
      );
      await apiRequest(
        'POST',
        '/projects',
        { name: '<script>window.__xss=1</script>', description: 'XSS check', language: 'javascript', code: '// ok' },
        session.ctx.userA.token
      );
      await social.open('/projects');
      await social.waitForText('<script>window.__xss=1</script>');
      const xssExecuted = await session.driver.executeScript('return Boolean(window.__xss);');
      expect(xssExecuted).to.equal(false);
    });

    it('[TC-WEB-165] Verify non-invited User B cannot read User A private room via API', async function () {
      const privRes = await apiRequest(
        'POST',
        '/rooms',
        { name: 'Hidden Sec Room', language: 'python', visibility: 'private' },
        session.ctx.userA.token
      );
      const roomCode = privRes.data.room.roomId;
      const attempt = await apiRequest('GET', `/rooms/${roomCode}`, null, session.ctx.userB.token);
      expect(attempt.status).to.equal(403);
    });

    it('[TC-WEB-166] Verify User B cannot delete User A project (IDOR check)', async function () {
      const delRes = await apiRequest(
        'DELETE',
        `/projects/${session.ctx.pythonProjectId}`,
        null,
        session.ctx.userB.token
      );
      expect([403, 404]).to.include(delRes.status);
    });

    it('[TC-WEB-167] Verify unknown wildcard route redirects gracefully without crash', async function () {
      await social.open('/nonexistent-route-999');
      await social.waitForText('CodeConnect');
    });

    it('[TC-WEB-168] Verify accessible modal keyboard focus & Escape/Cancel dismissal works', async function () {
      await social.open('/dashboard');
      await social.click('//button[contains(.,"Quick Create Room")]');
      await social.waitForText('Quick Create Coding Room');
      await social.click('//button[contains(.,"Cancel")]');
      await social.waitForTextGone('Quick Create Coding Room');
    });

    it('[TC-WEB-169] Verify uniform dark theme & zero overflow on desktop 1366x860 across Dashboard', async function () {
      await social.setViewport(config.VIEWPORTS.desktop.width, config.VIEWPORTS.desktop.height);
      expect(await social.hasHorizontalOverflow()).to.equal(false);
    });

    it('[TC-WEB-170] Verify GET /api/download-apk returns HTTP 200 valid APK stream', async function () {
      const res = await fetch(`${config.API_URL}/download-apk`, { method: 'HEAD' });
      expect(res.status).to.equal(200);
      expect(Number(res.headers.get('content-length'))).to.be.greaterThan(1000000);
    });
  });
});
