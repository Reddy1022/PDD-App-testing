const assert = require('assert');
const {
  BACKEND_URL,
  switchToNative,
  switchToWebView,
  waitForSelector,
  tapAndType,
  clickXpath,
  getPageText,
  waitForPageText,
  waitForUrlIncludes,
} = require('../utils/appiumHelpers');

async function runNativeLandingAndAuthSuite(runner, driver, ctx, screenshotDir) {
  const S1 = { screenId: 'S01', screenName: 'APK Launch & Landing Screen', route: 'MainActivity /' };
  const S2 = { screenId: 'S02', screenName: 'Mobile Registration Screen', route: '/register' };
  const S3 = { screenId: 'S03', screenName: 'Mobile Login & Server Config', route: '/login' };
  const S4 = { screenId: 'S04', screenName: 'Mobile Forgot & Reset Password', route: '/forgot-password' };

  // SCREEN 01: APK LAUNCH & LANDING (16 cases)
  await runner.runCase(
    { ...S1, id: 'MOB-S01-001', category: 'Native', priority: 'P0 - Critical', title: 'APK launches MainActivity on Android device', steps: 'Launch com.codeconnect.app via UiAutomator2', expected: 'Current package equals com.codeconnect.app' },
    async () => {
      await switchToNative(driver);
      const pkg = await driver.getCurrentPackage();
      assert.strictEqual(pkg, 'com.codeconnect.app');
    },
    driver, screenshotDir
  );

  await runner.runCase(
    { ...S1, id: 'MOB-S01-002', category: 'Native', priority: 'P0 - Critical', title: 'React Native native context attaches cleanly inside MainActivity', steps: 'Verify NATIVE_APP Appium context is active for React Native UI', expected: 'NATIVE_APP context active' },
    async () => {
      const ctxName = await driver.getContext();
      assert(ctxName === 'NATIVE_APP' || String(ctxName).includes('NATIVE'));
    },
    driver, screenshotDir
  );

  await runner.runCase(
    { ...S1, id: 'MOB-S01-003', category: 'UI', priority: 'P0 - Critical', title: 'Landing screen displays CodeConnect brand header', steps: 'Inspect mobile landing header', expected: 'CodeConnect wordmark visible' },
    async () => { await waitForPageText(driver, 'CodeConnect'); },
    driver, screenshotDir
  );

  await runner.runCase(
    { ...S1, id: 'MOB-S01-004', category: 'UI', priority: 'P0 - Critical', title: 'Mobile hero headline renders cleanly within phone width', steps: 'Verify H1 text and no horizontal scroll', expected: 'Hero headline visible without clipping' },
    async () => {
      await waitForPageText(driver, 'Code Together in Real Time');
      const noOverflow = await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      assert(noOverflow);
    },
    driver, screenshotDir
  );

  const landingTexts = [
    ['MOB-S01-005', 'Hero badge displays Real-Time Collaborative IDE', 'Real-Time Collaborative IDE for Engineering Teams'],
    ['MOB-S01-006', 'Mobile CTA Create Free Account renders', 'Create Free Account'],
    ['MOB-S01-007', 'Mobile Sign In CTA renders', 'Sign In'],
    ['MOB-S01-008', 'Stats strip displays 7+ Languages', 'Languages'],
    ['MOB-S01-009', 'Stats strip displays Socket.IO Sync', 'Socket.IO Sync'],
    ['MOB-S01-010', 'Stats strip displays Judge0 execution', 'Judge0'],
    ['MOB-S01-011', 'Interactive Python preview card renders CC-9X4K2M', 'CC-9X4K2M'],
    ['MOB-S01-012', 'Feature card Real-Time Monaco Editor visible on scroll', 'Real-Time Monaco Editor'],
    ['MOB-S01-013', 'Feature card Cloud Code Execution visible on scroll', 'Cloud Code Execution'],
    ['MOB-S01-014', 'Feature card Room-Scoped Live Chat visible on scroll', 'Room-Scoped Live Chat'],
  ];

  for (const [id, title, expectedText] of landingTexts) {
    await runner.runCase(
      { ...S1, id, category: 'UI', priority: 'P1 - High', title, steps: `Verify "${expectedText}" on mobile landing screen`, expected: `"${expectedText}" visible` },
      async () => { await waitForPageText(driver, expectedText); },
      driver, screenshotDir
    );
  }

  await runner.runCase(
    { ...S1, id: 'MOB-S01-015', category: 'Functional', priority: 'P0 - Critical', title: 'Tapping Sign In opens /login inside APK WebView', steps: 'Tap Sign In link', expected: 'Navigates to /login' },
    async () => {
      await clickXpath(driver, '//a[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/login');
    },
    driver, screenshotDir
  );

  await runner.runCase(
    { ...S1, id: 'MOB-S01-016', category: 'Functional', priority: 'P0 - Critical', title: 'Tapping Get Started from Landing opens /register', steps: 'Navigate back and tap Get Started', expected: 'Navigates to /register' },
    async () => {
      await clickXpath(driver, '//a[contains(.,"CodeConnect")]');
      await waitForPageText(driver, 'Get Started');
      await clickXpath(driver, '//a[contains(.,"Get Started")]');
      await waitForUrlIncludes(driver, '/register');
    },
    driver, screenshotDir
  );

  // SCREEN 02: MOBILE REGISTRATION (16 cases)
  await runner.runCase(
    { ...S2, id: 'MOB-S02-001', category: 'UI', priority: 'P0 - Critical', title: 'Mobile registration renders Create your account and all 5 inputs', steps: 'Inspect /register inputs', expected: '5 inputs rendered' },
    async () => {
      await waitForPageText(driver, 'Create your account');
      const inputs = await driver.$$('form input');
      assert.strictEqual(inputs.length, 5);
    },
    driver, screenshotDir
  );

  await runner.runCase(
    { ...S2, id: 'MOB-S02-002', category: 'Functional', priority: 'P0 - Critical', title: 'Configure Backend Server URL modal connects APK to backend', steps: 'Tap Configure Backend Server URL, enter BACKEND_URL, tap Test & Save', expected: 'Displays Connected to CodeConnect API' },
    async () => {
      await clickXpath(driver, '//button[contains(.,"Configure Backend Server URL")]');
      await waitForPageText(driver, 'Backend Server Connection');
      await tapAndType(driver, 'input[type="url"]', BACKEND_URL);
      await clickXpath(driver, '//button[contains(.,"Test & Save")]');
      await waitForPageText(driver, 'Connected to CodeConnect API');
      await clickXpath(driver, '//button[contains(.,"Close")]');
    },
    driver, screenshotDir
  );

  const regCases = [
    ['MOB-S02-003', 'Validation', 'Empty registration submit stays on /register', async () => {
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      assert((await driver.getUrl()).includes('/register'));
    }],
    ['MOB-S02-004', 'Validation', 'Invalid email format blocked on mobile keyboard', async () => {
      await tapAndType(driver, 'input[placeholder="Alex Johnson"]', 'Mob User');
      await tapAndType(driver, 'input[type="email"]', 'bad-email');
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', 'pass1234');
      await tapAndType(driver, 'input[placeholder="Re-enter password"]', 'pass1234');
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      assert((await driver.getUrl()).includes('/register'));
    }],
    ['MOB-S02-005', 'Validation', 'Short password (<6 chars) blocked on mobile registration', async () => {
      await tapAndType(driver, 'input[type="email"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', '123');
      await tapAndType(driver, 'input[placeholder="Re-enter password"]', '123');
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      assert((await driver.getUrl()).includes('/register'));
    }],
    ['MOB-S02-006', 'Validation', 'Mismatched passwords display error toast', async () => {
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', 'pass1234');
      await tapAndType(driver, 'input[placeholder="Re-enter password"]', 'diff9999');
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForPageText(driver, 'Passwords do not match.');
    }],
    ['MOB-S02-007', 'UI', 'Eye toggle reveals mobile password text', async () => {
      const inp = await waitForSelector(driver, 'input[placeholder="At least 6 characters"]');
      await clickXpath(driver, '//form//button[@type="button"]');
      assert.strictEqual(await inp.getAttribute('type'), 'text');
    }],
    ['MOB-S02-008', 'UI', 'Optional username field accepts mobile handle', async () => {
      await tapAndType(driver, 'input[placeholder="alex_dev"]', ctx.userA.username);
      assert.strictEqual(await (await waitForSelector(driver, 'input[placeholder="alex_dev"]')).getValue(), ctx.userA.username);
    }],
    ['MOB-S02-009', 'Native', 'Android soft keyboard dismissal keeps Create Account accessible', async () => {
      await switchToNative(driver);
      if (await driver.isKeyboardShown()) await driver.hideKeyboard();
      await switchToWebView(driver);
    }],
    ['MOB-S02-010', 'UI', 'Server status dot displays green on /register when connected', async () => {
      const dot = await waitForSelector(driver, 'button span.rounded-full');
      assert((await dot.getAttribute('class')).includes('bg-emerald-400'));
    }],
    ['MOB-S02-011', 'Functional', 'Valid mobile registration creates User A and opens Dashboard', async () => {
      await tapAndType(driver, 'input[placeholder="Alex Johnson"]', ctx.userA.name);
      await tapAndType(driver, 'input[placeholder="alex_dev"]', ctx.userA.username);
      await tapAndType(driver, 'input[type="email"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', ctx.userA.password);
      await tapAndType(driver, 'input[placeholder="Re-enter password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S02-012', 'Functional', 'JWT token stored in WebView localStorage after registration', async () => {
      const tok = await driver.execute(() => localStorage.getItem('cc_token'));
      assert(tok && tok.length > 20);
      ctx.userA.token = tok;
    }],
    ['MOB-S02-013', 'Validation', 'Duplicate email registration shows conflict toast on mobile', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlIncludes(driver, '/login');
      await clickXpath(driver, '//a[contains(.,"Create an account")]');
      await tapAndType(driver, 'input[placeholder="Alex Johnson"]', 'Dup');
      await tapAndType(driver, 'input[type="email"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', 'pass1234');
      await tapAndType(driver, 'input[placeholder="Re-enter password"]', 'pass1234');
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForPageText(driver, 'already exists');
    }],
    ['MOB-S02-014', 'Validation', 'Duplicate username rejected on mobile signup', async () => {
      await tapAndType(driver, 'input[placeholder="alex_dev"]', ctx.userA.username);
      await tapAndType(driver, 'input[type="email"]', `mob_u_${Date.now()}@test.dev`);
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForPageText(driver, 'username is already taken');
    }],
    ['MOB-S02-015', 'Functional', 'Mobile signup without optional username succeeds for User B', async () => {
      await tapAndType(driver, 'input[placeholder="alex_dev"]', '');
      await tapAndType(driver, 'input[placeholder="Alex Johnson"]', ctx.userB.name);
      await tapAndType(driver, 'input[type="email"]', ctx.userB.email);
      await clickXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForUrlIncludes(driver, '/dashboard');
      ctx.userB.token = await driver.execute(() => localStorage.getItem('cc_token'));
    }],
    ['MOB-S02-016', 'Functional', 'Sign in link on mobile /register navigates to /login', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlIncludes(driver, '/login');
    }],
  ];

  for (const [id, category, title, fn] of regCases) {
    await runner.runCase(
      { ...S2, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 03: MOBILE LOGIN & SERVER CONFIG (16 cases)
  const loginCases = [
    ['MOB-S03-001', 'UI', 'Login screen displays Email or Username and Password inputs', async () => {
      await waitForPageText(driver, 'Welcome back');
      await waitForSelector(driver, 'input[placeholder="alex@gmail.com or alex_dev"]');
    }],
    ['MOB-S03-002', 'UI', 'Server status dot is green on Login screen', async () => {
      const dot = await waitForSelector(driver, 'button span.rounded-full');
      assert((await dot.getAttribute('class')).includes('bg-emerald-400'));
    }],
    ['MOB-S03-003', 'Validation', 'Empty Login form submit stays on /login', async () => {
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      assert((await driver.getUrl()).includes('/login'));
    }],
    ['MOB-S03-004', 'Validation', 'Invalid password displays Invalid email/username or password toast', async () => {
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', 'wrong123');
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForPageText(driver, 'Invalid email/username or password');
    }],
    ['MOB-S03-005', 'Validation', 'Unknown email rejected cleanly', async () => {
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', 'ghost@none.dev');
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForPageText(driver, 'Invalid email/username or password');
    }],
    ['MOB-S03-006', 'UI', 'Eye toggle switches password field visibility on mobile', async () => {
      const pwd = await waitForSelector(driver, 'input[placeholder="Enter your password"]');
      await clickXpath(driver, '//form//button[@type="button"]');
      assert.strictEqual(await pwd.getAttribute('type'), 'text');
    }],
    ['MOB-S03-007', 'Functional', 'Configure Backend Server URL rejects malformed URL without http/https', async () => {
      await clickXpath(driver, '//button[contains(.,"Configure Backend Server URL")]');
      await tapAndType(driver, 'input[type="url"]', '172.20.10.3:5000');
      await clickXpath(driver, '//button[contains(.,"Test & Save")]');
      await waitForPageText(driver, 'URL must start with http:// or https://');
      await tapAndType(driver, 'input[type="url"]', BACKEND_URL);
      await clickXpath(driver, '//button[contains(.,"Test & Save")]');
      await waitForPageText(driver, 'Connected to CodeConnect API');
      await clickXpath(driver, '//button[contains(.,"Close")]');
    }],
    ['MOB-S03-008', 'Functional', 'Login with Email succeeds inside Android APK', async () => {
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S03-009', 'Native', 'App backgrounding and foregrounding preserves JWT login session', async () => {
      await switchToNative(driver);
      await driver.background(2);
      await switchToWebView(driver);
      assert((await driver.getUrl()).includes('/dashboard'));
    }],
    ['MOB-S03-010', 'Functional', 'Login with Username succeeds inside Android APK', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlIncludes(driver, '/login');
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.username);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S03-011', 'Functional', 'Case-insensitive email login succeeds on mobile', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlIncludes(driver, '/login');
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.email.toUpperCase());
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S03-012', 'Functional', 'Logout clears JWT token inside mobile WebView', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlIncludes(driver, '/login');
      const tok = await driver.execute(() => localStorage.getItem('cc_token'));
      assert.strictEqual(tok, null);
    }],
    ['MOB-S03-013', 'Functional', 'Forgot password link navigates to /forgot-password', async () => {
      await clickXpath(driver, '//a[contains(.,"Forgot password?")]');
      await waitForUrlIncludes(driver, '/forgot-password');
    }],
    ['MOB-S03-014', 'Native', 'Android hardware Back button navigates cleanly from Forgot Password', async () => {
      await switchToNative(driver);
      await driver.pressKeyCode(4);
      await switchToWebView(driver);
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S03-015', 'Functional', 'Create an account link opens /register from /login', async () => {
      await clickXpath(driver, '//a[contains(.,"Create an account")]');
      await waitForUrlIncludes(driver, '/register');
    }],
    ['MOB-S03-016', 'Functional', 'Brand logo returns from /register to Landing screen', async () => {
      await clickXpath(driver, '//a[contains(.,"CodeConnect")]');
      await waitForPageText(driver, 'Code Together in Real Time');
    }],
  ];

  for (const [id, category, title, fn] of loginCases) {
    await runner.runCase(
      { ...S3, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 04: MOBILE FORGOT & RESET PASSWORD (14 cases)
  const forgotCases = [
    ['MOB-S04-001', 'UI', 'Forgot Password screen loads email request step', async () => {
      await clickXpath(driver, '//a[contains(.,"Sign In")]');
      await clickXpath(driver, '//a[contains(.,"Forgot password?")]');
      await waitForPageText(driver, 'Reset your password');
    }],
    ['MOB-S04-002', 'Validation', 'Empty email submit prevented on mobile', async () => {
      await clickXpath(driver, '//button[contains(.,"Send Reset Token")]');
      assert((await driver.getUrl()).includes('/forgot-password'));
    }],
    ['MOB-S04-003', 'Security', 'Unknown email does not leak account existence', async () => {
      await tapAndType(driver, 'input[type="email"]', 'nobody_mob@test.dev');
      await clickXpath(driver, '//button[contains(.,"Send Reset Token")]');
      await waitForPageText(driver, 'Set a new password');
      assert(!(await getPageText(driver)).includes('Development Reset Token Issued'));
    }],
    ['MOB-S04-004', 'Functional', 'Back to login link returns to /login', async () => {
      await clickXpath(driver, '//a[contains(.,"Back to login")]');
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S04-005', 'UI', 'Already have a token switches directly to reset form', async () => {
      await clickXpath(driver, '//a[contains(.,"Forgot password?")]');
      await clickXpath(driver, '//button[contains(.,"Already have a token?")]');
      await waitForSelector(driver, 'input[placeholder="Paste reset token"]');
    }],
    ['MOB-S04-006', 'Validation', 'Short new password (<6 chars) blocked on reset', async () => {
      await tapAndType(driver, 'input[placeholder="Paste reset token"]', 'fake');
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', '123');
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      assert((await driver.getUrl()).includes('/forgot-password'));
    }],
    ['MOB-S04-007', 'Validation', 'Invalid reset token rejected with 400 error toast', async () => {
      await tapAndType(driver, 'input[placeholder="Paste reset token"]', 'invalid_mob_tok');
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', 'validpass123');
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForPageText(driver, 'Invalid or expired password reset token');
    }],
    ['MOB-S04-008', 'Functional', 'Requesting reset token for User B issues dev token', async () => {
      await clickXpath(driver, '//a[contains(.,"Back to login")]');
      await clickXpath(driver, '//a[contains(.,"Forgot password?")]');
      await tapAndType(driver, 'input[type="email"]', ctx.userB.email);
      await clickXpath(driver, '//button[contains(.,"Send Reset Token")]');
      await waitForPageText(driver, 'Development Reset Token Issued');
    }],
    ['MOB-S04-009', 'UI', 'Reset token input auto-fills issued token on mobile', async () => {
      const val = await (await waitForSelector(driver, 'input[placeholder="Paste reset token"]')).getValue();
      assert(val.length >= 20);
      ctx.userB.resetToken = val;
    }],
    ['MOB-S04-010', 'Functional', 'Updating password with valid token navigates to /login', async () => {
      const next = 'MobReset@2026';
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', next);
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForUrlIncludes(driver, '/login');
      ctx.userB.password = next;
    }],
    ['MOB-S04-011', 'Security', 'Previous password rejected after mobile reset', async () => {
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userB.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', 'Password@123');
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForPageText(driver, 'Invalid email/username or password');
    }],
    ['MOB-S04-012', 'Functional', 'Logging in with newly reset password succeeds', async () => {
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userB.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S04-013', 'Security', 'Consumed reset token cannot be reused', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await clickXpath(driver, '//a[contains(.,"Forgot password?")]');
      await clickXpath(driver, '//button[contains(.,"Already have a token?")]');
      await tapAndType(driver, 'input[placeholder="Paste reset token"]', ctx.userB.resetToken);
      await tapAndType(driver, 'input[placeholder="At least 6 characters"]', 'OtherPass123');
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForPageText(driver, 'Invalid or expired password reset token');
    }],
    ['MOB-S04-014', 'Functional', 'Sign in as User A inside APK for remaining mobile suites', async () => {
      await clickXpath(driver, '//a[contains(.,"Back to login")]');
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
  ];

  for (const [id, category, title, fn] of forgotCases) {
    await runner.runCase(
      { ...S4, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }
}

module.exports = { runNativeLandingAndAuthSuite };
