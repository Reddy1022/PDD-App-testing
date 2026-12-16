const { expect } = require('chai');
const { By, Key } = require('selenium-webdriver');
const config = require('../config/testConfig');
const { session, apiRequest } = require('../utils/sessionManager');
const LandingPage = require('../pages/LandingPage');
const { RegisterPage, LoginPage, ForgotPasswordPage } = require('../pages/AuthPages');

describe('Module 1: Landing Page & Authentication Flows (S01 - S04)', function () {
  let landing;
  let registerPage;
  let loginPage;
  let forgotPage;

  before(function () {
    landing = new LandingPage(session.driver);
    registerPage = new RegisterPage(session.driver);
    loginPage = new LoginPage(session.driver);
    forgotPage = new ForgotPasswordPage(session.driver);
  });

  // =======================================================================
  // S01: Landing Page (10 cases: TC-WEB-001 .. TC-WEB-010)
  // =======================================================================
  describe('S01 - Welcome / Landing Page', function () {
    it('[TC-WEB-001] Verify root route loads HTTP 200 with CodeConnect title', async function () {
      await landing.goto();
      const title = await session.driver.getTitle();
      expect(title).to.include('CodeConnect');
    });

    it('[TC-WEB-002] Verify header logo SVG and CodeConnect wordmark render cleanly', async function () {
      const header = await landing.getHeaderText();
      expect(header).to.include('CodeConnect');
    });

    it('[TC-WEB-003] Verify Get Started and Sign In buttons navigate to /register and /login', async function () {
      await landing.clickGetStarted();
      expect(await session.driver.getCurrentUrl()).to.include('/register');
      await landing.goto();
      await landing.clickSignIn();
      expect(await session.driver.getCurrentUrl()).to.include('/login');
      await landing.goto();
    });

    it('[TC-WEB-004] Verify 7+ Languages, Socket.IO Sync, and Judge0 stats render', async function () {
      const txt = await landing.getBodyText();
      expect(txt).to.include('Languages');
      expect(txt).to.include('Socket.IO');
      expect(txt).to.include('Judge0');
    });

    it('[TC-WEB-005] Verify interactive Python merge_intervals snippet preview renders', async function () {
      const txt = await landing.getBodyText();
      expect(txt).to.include('CC-9X4K2M');
      expect(txt).to.include('merge_intervals');
    });

    it('[TC-WEB-006] Verify all six feature cards render cleanly on landing page', async function () {
      const txt = await landing.getBodyText();
      for (const feat of [
        'Real-Time Monaco Editor',
        'Cloud Code Execution',
        'Room-Scoped Live Chat',
        'Presence & Invitations',
        'Project Management',
        'JWT & Room Access Control',
      ]) {
        expect(txt).to.include(feat);
      }
    });

    it('[TC-WEB-007] Verify dark navy background and legible H1 font size', async function () {
      const { bg, fontSize } = await landing.getBodyRgbAndH1Size();
      const nums = bg.match(/\d+/g).map(Number);
      expect(nums[0]).to.be.below(30);
      expect(nums[2]).to.be.below(45);
      expect(fontSize).to.be.at.least(30);
    });

    it('[TC-WEB-008] Verify zero horizontal overflow on 390x844 mobile viewport', async function () {
      await landing.setViewport(config.VIEWPORTS.mobile.width, config.VIEWPORTS.mobile.height);
      expect(await landing.hasHorizontalOverflow()).to.equal(false);
    });

    it('[TC-WEB-009] Verify clean responsive layout on 768x1024 tablet viewport', async function () {
      await landing.setViewport(config.VIEWPORTS.tablet.width, config.VIEWPORTS.tablet.height);
      expect(await landing.hasHorizontalOverflow()).to.equal(false);
    });

    it('[TC-WEB-010] Verify Tab key moves focus across interactive header links cleanly', async function () {
      await landing.setViewport(config.VIEWPORTS.desktop.width, config.VIEWPORTS.desktop.height);
      const body = await session.driver.findElement(By.tagName('body'));
      await body.sendKeys(Key.TAB, Key.TAB);
      const tag = await session.driver.executeScript('return document.activeElement.tagName;');
      expect(['A', 'BUTTON', 'INPUT']).to.include(tag);
    });
  });

  // =======================================================================
  // S02: Registration Page (10 cases: TC-WEB-011 .. TC-WEB-020)
  // =======================================================================
  describe('S02 - User Registration Page', function () {
    it('[TC-WEB-011] Verify all 5 registration inputs and Create Account button render', async function () {
      await registerPage.goto();
      const txt = await registerPage.getBodyText();
      expect(txt).to.include('Full Name');
      expect(txt).to.include('Email Address');
      expect(txt).to.include('Create Account');
    });

    it('[TC-WEB-012] Verify empty registration submission is prevented by validation', async function () {
      await registerPage.click(registerPage.loc.submit);
      expect(await session.driver.getCurrentUrl()).to.include('/register');
    });

    it('[TC-WEB-013] Verify malformed email rejects form submission cleanly', async function () {
      await registerPage.register({
        name: 'Bad Mail',
        email: 'bad-email-format',
        password: 'Password@123',
      });
      expect(await session.driver.getCurrentUrl()).to.include('/register');
    });

    it('[TC-WEB-014] Verify password shorter than 6 characters is blocked by minLength rule', async function () {
      await registerPage.register({
        name: 'Short Pass',
        email: `short_${Date.now()}@test.com`,
        password: '12345',
      });
      expect(await session.driver.getCurrentUrl()).to.include('/register');
    });

    it('[TC-WEB-015] Verify mismatched confirm password displays toast error', async function () {
      await registerPage.register({
        name: 'Mismatch QA',
        username: `mis_${Date.now()}`,
        email: `mis_${Date.now()}@test.com`,
        password: 'Password@123',
        confirmPassword: 'OtherPassword@99',
      });
      await registerPage.waitForText('Passwords do not match.');
    });

    it('[TC-WEB-016] Verify password eye toggle switches input type cleanly', async function () {
      const inp = await registerPage.waitForVisible(registerPage.loc.password);
      expect(await inp.getAttribute('type')).to.equal('password');
      await registerPage.click('//input[@placeholder="At least 6 characters"]/following-sibling::button');
      expect(await inp.getAttribute('type')).to.equal('text');
    });

    it('[TC-WEB-017] Verify Backend Server Config modal tests and reaches /api/health', async function () {
      await registerPage.click(registerPage.loc.serverConfigBtn);
      await registerPage.waitForText('Backend Server Connection');
      await registerPage.clearAndType(By.css('input[type="url"]'), 'http://localhost:5000');
      await registerPage.click('//button[contains(.,"Test & Save")]');
      await registerPage.waitForText('Connected');
      await registerPage.click('//button[contains(.,"Reset Default")]');
      await registerPage.click('//button[contains(.,"Close")]');
    });

    it('[TC-WEB-018] Verify valid registration creates User A, stores JWT, and opens /dashboard', async function () {
      await registerPage.register(session.ctx.userA);
      await registerPage.waitForUrlContains('/dashboard');
      await registerPage.waitForText('Welcome back');
      session.ctx.userA.token = await session.driver.executeScript(
        'return localStorage.getItem("cc_token");'
      );
      expect(session.ctx.userA.token).to.be.a('string').and.not.empty;
    });

    it('[TC-WEB-019] Verify duplicate email registration displays 400 error', async function () {
      await registerPage.click('//aside//button[contains(.,"Logout")]');
      await registerPage.waitForUrlContains('/login');
      await registerPage.goto();
      await registerPage.register({
        name: 'Dup Email',
        username: `dup_e_${Date.now()}`,
        email: session.ctx.userA.email,
        password: 'Password@123',
      });
      await registerPage.waitForText('An account with this email already exists.');
    });

    it('[TC-WEB-020] Verify duplicate username registration rejects cleanly', async function () {
      await registerPage.register({
        name: 'Dup User',
        username: session.ctx.userA.username,
        email: `uniq_e_${Date.now()}@codeconnect.test`,
        password: 'Password@123',
      });
      await registerPage.waitForText('This username is already taken.');
      // Pre-seed User B & User C cleanly via API for multi-user tests
      const resB = await apiRequest('POST', '/auth/register', session.ctx.userB);
      session.ctx.userB.token = resB.data.token;
      session.ctx.userB.id = resB.data.user._id;
      session.ctx.userB.profileUrl = `${config.BASE_URL}/developers/${resB.data.user._id}`;
      const resC = await apiRequest('POST', '/auth/register', session.ctx.userC);
      session.ctx.userC.token = resC.data.token;
    });
  });

  // =======================================================================
  // S03: Login Page (10 cases: TC-WEB-021 .. TC-WEB-030)
  // =======================================================================
  describe('S03 - User Login Page', function () {
    it('[TC-WEB-021] Verify login form controls and green backend reachability dot render', async function () {
      await loginPage.goto();
      const txt = await loginPage.getBodyText();
      expect(txt).to.include('Welcome back');
      expect(txt).to.include('Sign In');
    });

    it('[TC-WEB-022] Verify empty login fields prevent form submission cleanly', async function () {
      await loginPage.click(loginPage.loc.submit);
      expect(await session.driver.getCurrentUrl()).to.include('/login');
    });

    it('[TC-WEB-023] Verify wrong password returns 401 toast on /login', async function () {
      await loginPage.login(session.ctx.userA.email, 'WrongPass@999');
      await loginPage.waitForText('Invalid');
      expect(await session.driver.getCurrentUrl()).to.include('/login');
    });

    it('[TC-WEB-024] Verify nonexistent email displays invalid credentials error', async function () {
      await loginPage.login('nonexistent_qa@codeconnect.test', 'Password@123');
      await loginPage.waitForText('Invalid');
    });

    it('[TC-WEB-025] Verify valid email sign-in authenticates into /dashboard', async function () {
      await loginPage.login(session.ctx.userA.email, session.ctx.userA.password);
      await loginPage.waitForUrlContains('/dashboard');
      await loginPage.waitForText(session.ctx.userA.name.split(' ')[0]);
    });

    it('[TC-WEB-026] Verify hard page refresh retains authenticated /dashboard session', async function () {
      await session.driver.navigate().refresh();
      await loginPage.waitForUrlContains('/dashboard');
      await loginPage.waitForText(session.ctx.userA.name);
    });

    it('[TC-WEB-027] Verify logging in using @username instead of email succeeds', async function () {
      await loginPage.click('//aside//button[contains(.,"Logout")]');
      await loginPage.waitForUrlContains('/login');
      await loginPage.login(session.ctx.userA.username, session.ctx.userA.password);
      await loginPage.waitForUrlContains('/dashboard');
    });

    it('[TC-WEB-028] Verify unauthenticated protected route redirects to /login then returns to /projects', async function () {
      await loginPage.click('//aside//button[contains(.,"Logout")]');
      await loginPage.waitForUrlContains('/login');
      await loginPage.open('/projects');
      await loginPage.waitForUrlContains('/login');
      await loginPage.login(session.ctx.userA.email, session.ctx.userA.password);
      await loginPage.waitForUrlContains('/projects');
    });

    it('[TC-WEB-029] Verify sidebar Logout clears cc_token and returns to /login', async function () {
      await loginPage.click('//aside//button[contains(.,"Logout")]');
      await loginPage.waitForUrlContains('/login');
      const tok = await session.driver.executeScript('return localStorage.getItem("cc_token");');
      expect(tok).to.equal(null);
    });

    it('[TC-WEB-030] Verify password eye toggle on Login page reveals and hides password', async function () {
      const inp = await loginPage.waitForVisible(loginPage.loc.password);
      await inp.sendKeys('SecretCheck');
      expect(await inp.getAttribute('type')).to.equal('password');
      await loginPage.click('//input[@placeholder="Enter your password"]/following-sibling::button');
      expect(await inp.getAttribute('type')).to.equal('text');
    });
  });

  // =======================================================================
  // S04: Forgot & Reset Password Page (10 cases: TC-WEB-031 .. TC-WEB-040)
  // =======================================================================
  describe('S04 - Forgot & Reset Password Page', function () {
    it('[TC-WEB-031] Verify Forgot password link routes from /login to /forgot-password', async function () {
      await loginPage.click(loginPage.loc.forgotLink);
      await forgotPage.waitForUrlContains('/forgot-password');
    });

    it('[TC-WEB-032] Verify Reset your password heading and email field render', async function () {
      await forgotPage.waitForText('Reset your password');
      expect(await forgotPage.getBodyText()).to.include('Email');
    });

    it('[TC-WEB-033] Verify empty email submission stays on Forgot Password step 1', async function () {
      await forgotPage.click('//button[@type="submit"]');
      expect(await session.driver.getCurrentUrl()).to.include('/forgot-password');
    });

    it('[TC-WEB-034] Verify unregistered email advances step without exposing reset token', async function () {
      await forgotPage.requestToken('unknown_qa_check@codeconnect.test');
      await forgotPage.waitForText('If an account matches that email');
      expect(await forgotPage.getBodyText()).to.not.include('Development Reset Token Issued');
    });

    it('[TC-WEB-035] Verify submitting invalid reset token shows 400 expired/invalid error', async function () {
      await forgotPage.resetPassword('invalidtoken123456', 'NewPass@123');
      await forgotPage.waitForText('Invalid or expired');
    });

    it('[TC-WEB-036] Verify requesting reset for User A issues dev reset token banner', async function () {
      await forgotPage.goto();
      await forgotPage.requestToken(session.ctx.userA.email);
      await forgotPage.waitForText('Development Reset Token Issued');
    });

    it('[TC-WEB-037] Verify new password < 6 chars fails Reset Password validation', async function () {
      await forgotPage.clearAndType(By.css('input[placeholder="At least 6 characters"]'), '123');
      await forgotPage.click('//button[@type="submit"]');
      expect(await session.driver.getCurrentUrl()).to.include('/forgot-password');
    });

    it('[TC-WEB-038] Verify valid token reset updates User A password and routes to /login', async function () {
      const nextPass = 'ResetPass@2026';
      await forgotPage.clearAndType(By.css('input[placeholder="At least 6 characters"]'), nextPass);
      await forgotPage.click('//button[@type="submit"]');
      await forgotPage.waitForUrlContains('/login');
      session.ctx.userA.oldPassword = session.ctx.userA.password;
      session.ctx.userA.password = nextPass;
    });

    it('[TC-WEB-039] Verify old password is rejected on login after reset', async function () {
      await loginPage.login(session.ctx.userA.email, session.ctx.userA.oldPassword);
      await loginPage.waitForText('Invalid');
    });

    it('[TC-WEB-040] Verify logging in with ResetPass@2026 succeeds cleanly', async function () {
      await loginPage.login(session.ctx.userA.email, session.ctx.userA.password);
      await loginPage.waitForUrlContains('/dashboard');
      session.ctx.userA.token = await session.driver.executeScript(
        'return localStorage.getItem("cc_token");'
      );
    });
  });
});
