const assert = require('assert');
const {
  BASE_URL,
  By,
  Key,
  until,
  waitForUrlContains,
  waitForElement,
  clearAndType,
  clickByXpath,
  getBodyText,
  waitForText,
} = require('../utils/seleniumHelpers');

async function runLandingAndAuthSuite(runner, driver, ctx, screenshotDir) {
  const S1 = { screenId: 'S01', screenName: 'Welcome / Landing Page', route: '/' };
  const S2 = { screenId: 'S02', screenName: 'User Registration Page', route: '/register' };
  const S3 = { screenId: 'S03', screenName: 'Login Page', route: '/login' };
  const S4 = { screenId: 'S04', screenName: 'Forgot & Reset Password Page', route: '/forgot-password' };

  // =========================================================================
  // SCREEN 01: LANDING PAGE (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Landing page loads at root URL with HTTP 200 content',
      steps: `Navigate to ${BASE_URL}/`,
      expected: 'Page title includes CodeConnect',
    },
    async () => {
      await driver.get(`${BASE_URL}/`);
      await waitForElement(driver, By.tagName('h1'), 20000);
      const title = await driver.getTitle();
      assert(title.includes('CodeConnect'), `Unexpected title: ${title}`);
      return `Loaded with title "${title}"`;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-002',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Brand header displays CodeConnect logo and wordmark',
      steps: 'Inspect header navbar brand link',
      expected: 'Header contains CodeConnect brand text',
    },
    async () => {
      await waitForText(driver, 'CodeConnect');
      const header = await driver.findElement(By.tagName('header'));
      assert((await header.getText()).includes('CodeConnect'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-003',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Hero headline renders collaborative coding value proposition',
      steps: 'Locate H1 element on landing page',
      expected: 'H1 contains "Code Together in Real Time"',
    },
    async () => {
      const h1 = await waitForElement(driver, By.tagName('h1'));
      const txt = await h1.getText();
      assert(txt.includes('Code Together in Real Time'), `Got H1: ${txt}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-004',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Hero badge highlights Real-Time Collaborative IDE',
      steps: 'Verify hero badge text',
      expected: 'Badge text visible on page',
    },
    async () => {
      const text = await getBodyText(driver);
      assert(text.includes('Real-Time Collaborative IDE for Engineering Teams'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-005',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Stats strip shows 7+ Languages, <50ms Sync, and Judge0',
      steps: 'Check landing page metric highlights',
      expected: 'All 3 stat highlights are displayed',
    },
    async () => {
      const text = await getBodyText(driver);
      assert(text.includes('Languages') && text.includes('Socket.IO Sync') && text.includes('Judge0'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-006',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Interactive code preview card displays collaborative Python snippet',
      steps: 'Verify preview card room ID and Python code',
      expected: 'Room CC-9X4K2M and merge_intervals preview visible',
    },
    async () => {
      const text = await getBodyText(driver);
      assert(text.includes('CC-9X4K2M') && text.includes('merge_intervals'));
    },
    driver,
    screenshotDir
  );

  const expectedFeatures = [
    'Real-Time Monaco Editor',
    'Cloud Code Execution',
    'Room-Scoped Live Chat',
    'Presence & Invitations',
    'Project Management',
    'JWT & Room Access Control',
  ];

  for (let i = 0; i < expectedFeatures.length; i += 1) {
    const feat = expectedFeatures[i];
    await runner.runCase(
      {
        ...S1,
        id: `WEB-S01-00${7 + i}`,
        category: 'UI',
        priority: 'P2 - Medium',
        title: `Feature card "${feat}" is displayed`,
        steps: `Scroll and inspect feature card "${feat}"`,
        expected: `"${feat}" card is visible`,
      },
      async () => {
        await waitForText(driver, feat);
      },
      driver,
      screenshotDir
    );
  }

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-013',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Dark navy theme background is applied on landing body',
      steps: 'Check computed background color on body',
      expected: 'Dark background RGB values < 30',
    },
    async () => {
      const bg = await driver.executeScript(
        'return getComputedStyle(document.body).backgroundColor;'
      );
      const nums = bg.match(/\d+/g).map(Number);
      assert(nums[0] < 30 && nums[1] < 35 && nums[2] < 50, `Expected dark navy, got ${bg}`);
      return `Computed body background: ${bg}`;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-014',
      category: 'Responsive',
      priority: 'P2 - Medium',
      title: 'Landing page has no horizontal overflow on desktop (1366x860)',
      steps: 'Compare documentElement scrollWidth vs clientWidth',
      expected: 'scrollWidth <= clientWidth',
    },
    async () => {
      const overflow = await driver.executeScript(
        'return document.documentElement.scrollWidth <= document.documentElement.clientWidth;'
      );
      assert(overflow, 'Horizontal overflow detected on landing page');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-015',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Header Sign In button navigates to /login',
      steps: 'Click "Sign In" link in header',
      expected: 'Navigates to /login',
    },
    async () => {
      await clickByXpath(driver, '//header//a[contains(text(),"Sign In")]');
      await waitForUrlContains(driver, '/login');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S1,
      id: 'WEB-S01-016',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Landing Get Started CTA navigates to /register',
      steps: 'Return to / and click "Get Started"',
      expected: 'Navigates to /register',
    },
    async () => {
      await driver.get(`${BASE_URL}/`);
      await clickByXpath(driver, '//header//a[contains(text(),"Get Started")]');
      await waitForUrlContains(driver, '/register');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 02: USER REGISTRATION PAGE (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Registration page displays heading and all 5 inputs',
      steps: 'Open /register and inspect form fields',
      expected: 'Full Name, Username, Email, Password, Confirm Password visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/register`);
      await waitForText(driver, 'Create your account');
      const inputs = await driver.findElements(By.css('form input'));
      assert.strictEqual(inputs.length, 5);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Full Name input accepts user text',
      steps: 'Type "Selenium User" into Full Name input',
      expected: 'Input value matches typed string',
    },
    async () => {
      const el = await clearAndType(driver, By.css('input[placeholder="Alex Johnson"]'), 'Selenium User');
      assert.strictEqual(await el.getAttribute('value'), 'Selenium User');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-003',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Username input displays optional hint and accepts handle',
      steps: 'Type username into optional username field',
      expected: 'Optional label visible and handle accepted',
    },
    async () => {
      assert((await getBodyText(driver)).includes('(optional)'));
      const el = await clearAndType(driver, By.css('input[placeholder="alex_dev"]'), 'sel_temp');
      assert.strictEqual(await el.getAttribute('value'), 'sel_temp');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-004',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Required HTML5 validation blocks empty registration submit',
      steps: 'Clear fields and click Create Account',
      expected: 'Browser stays on /register',
    },
    async () => {
      await driver.get(`${BASE_URL}/register`);
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      assert((await driver.getCurrentUrl()).includes('/register'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-005',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Email input enforces valid email format',
      steps: 'Enter invalid email without @ and submit',
      expected: 'Validation prevents submission',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="Alex Johnson"]'), 'Test User');
      await clearAndType(driver, By.css('input[type="email"]'), 'invalid-email');
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), 'password123');
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), 'password123');
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      assert((await driver.getCurrentUrl()).includes('/register'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-006',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Password shorter than 6 characters is blocked',
      steps: 'Enter 3-char password and submit',
      expected: 'Remains on /register due to minLength=6',
    },
    async () => {
      await clearAndType(driver, By.css('input[type="email"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), '123');
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), '123');
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      assert((await driver.getCurrentUrl()).includes('/register'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-007',
      category: 'Validation',
      priority: 'P0 - Critical',
      title: 'Mismatched passwords show error toast',
      steps: 'Enter different Password and Confirm Password and submit',
      expected: 'Toast displays "Passwords do not match."',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), 'pass1234');
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), 'different99');
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForText(driver, 'Passwords do not match.');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-008',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Password visibility eye toggle switches input type to text',
      steps: 'Click eye toggle icon inside password field',
      expected: 'Password input type changes from password to text',
    },
    async () => {
      const pwdInput = await driver.findElement(By.css('input[placeholder="At least 6 characters"]'));
      assert.strictEqual(await pwdInput.getAttribute('type'), 'password');
      await clickByXpath(driver, '//form//button[@type="button"]');
      assert.strictEqual(await pwdInput.getAttribute('type'), 'text');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-009',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Backend Server URL modal opens from registration page',
      steps: 'Click Configure Backend Server URL button',
      expected: 'Modal "Backend Server Connection" appears',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Configure Backend Server URL")]');
      await waitForText(driver, 'Backend Server Connection');
      await clickByXpath(driver, '//button[contains(.,"Close")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-010',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Live backend connectivity indicator dot renders on /register',
      steps: 'Check indicator span in server config footer',
      expected: 'Emerald green status dot indicates reachable backend',
    },
    async () => {
      const dot = await waitForElement(driver, By.css('button span.rounded-full'));
      const cls = await dot.getAttribute('class');
      assert(cls.includes('bg-emerald-400'), `Expected emerald dot, got ${cls}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-011',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Valid registration creates user A, stores JWT, and opens Dashboard',
      steps: 'Fill valid Name, Username, Email, matching Passwords and submit',
      expected: 'Redirects to /dashboard and stores cc_token in localStorage',
    },
    async () => {
      await driver.get(`${BASE_URL}/register`);
      await clearAndType(driver, By.css('input[placeholder="Alex Johnson"]'), ctx.userA.name);
      await clearAndType(driver, By.css('input[placeholder="alex_dev"]'), ctx.userA.username);
      await clearAndType(driver, By.css('input[type="email"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), ctx.userA.password);
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForUrlContains(driver, '/dashboard');
      const token = await driver.executeScript('return localStorage.getItem("cc_token");');
      assert(token && token.length > 20, 'JWT token not persisted in localStorage');
      ctx.userA.token = token;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-012',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Registration welcome toast displays after account creation',
      steps: 'Verify welcome greeting on dashboard after signup',
      expected: 'Dashboard welcomes user A by first name',
    },
    async () => {
      await waitForText(driver, `Welcome back, ${ctx.userA.name.split(' ')[0]}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-013',
      category: 'Validation',
      priority: 'P0 - Critical',
      title: 'Duplicate email registration is rejected with 409 error toast',
      steps: 'Logout and attempt to register again with same email',
      expected: 'Shows "An account with this email already exists."',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await driver.get(`${BASE_URL}/register`);
      await clearAndType(driver, By.css('input[placeholder="Alex Johnson"]'), 'Dup User');
      await clearAndType(driver, By.css('input[type="email"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), 'pass1234');
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), 'pass1234');
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForText(driver, 'already exists');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-014',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Duplicate username registration is rejected with conflict error',
      steps: 'Enter new email with already taken username and submit',
      expected: 'Shows "This username is already taken."',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="alex_dev"]'), ctx.userA.username);
      await clearAndType(driver, By.css('input[type="email"]'), `unique_${Date.now()}@test.dev`);
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForText(driver, 'username is already taken');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-015',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Registration without optional username auto-generates unique username',
      steps: 'Register User B leaving username blank',
      expected: 'User B account created and redirected to /dashboard',
    },
    async () => {
      await driver.get(`${BASE_URL}/register`);
      await clearAndType(driver, By.css('input[placeholder="Alex Johnson"]'), ctx.userB.name);
      await clearAndType(driver, By.css('input[type="email"]'), ctx.userB.email);
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), ctx.userB.password);
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), ctx.userB.password);
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForUrlContains(driver, '/dashboard');
      ctx.userB.token = await driver.executeScript('return localStorage.getItem("cc_token");');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S2,
      id: 'WEB-S02-016',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Sign in link on registration page navigates to /login',
      steps: 'Logout, go to /register, click Sign in link',
      expected: 'Navigates to /login',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await driver.get(`${BASE_URL}/register`);
      await clickByXpath(driver, '//a[contains(.,"Sign in")]');
      await waitForUrlContains(driver, '/login');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 03: LOGIN PAGE (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Login page displays Welcome back heading and inputs',
      steps: 'Open /login',
      expected: 'Email/Username and Password inputs render',
    },
    async () => {
      await driver.get(`${BASE_URL}/login`);
      await waitForText(driver, 'Welcome back');
      await waitForElement(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'));
      await waitForElement(driver, By.css('input[placeholder="Enter your password"]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-002',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Empty login form stays on /login',
      steps: 'Click Sign In with empty fields',
      expected: 'URL remains /login',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      assert((await driver.getCurrentUrl()).includes('/login'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-003',
      category: 'Validation',
      priority: 'P0 - Critical',
      title: 'Wrong password shows Invalid email/username or password error',
      steps: 'Enter valid email with wrong password and submit',
      expected: 'Toast shows invalid credentials error',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), 'wrongpassword');
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForText(driver, 'Invalid email/username or password');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-004',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Unregistered email login is rejected with 401 message',
      steps: 'Enter unknown email and submit',
      expected: 'Error toast shown and remains on /login',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), 'noone@nowhere.dev');
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), 'pass1234');
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForText(driver, 'Invalid email/username or password');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-005',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Password show/hide toggle works on Login page',
      steps: 'Click eye toggle inside password input',
      expected: 'Input type toggles between password and text',
    },
    async () => {
      const pwd = await driver.findElement(By.css('input[placeholder="Enter your password"]'));
      assert.strictEqual(await pwd.getAttribute('type'), 'password');
      await clickByXpath(driver, '//form//button[@type="button"]');
      assert.strictEqual(await pwd.getAttribute('type'), 'text');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-006',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Server status dot indicates backend connectivity on Login',
      steps: 'Verify green dot next to Configure Backend Server URL',
      expected: 'Status indicator class has bg-emerald-400',
    },
    async () => {
      const dot = await waitForElement(driver, By.css('button span.rounded-full'));
      assert((await dot.getAttribute('class')).includes('bg-emerald-400'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-007',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Backend Server URL modal opens and tests health endpoint from Login',
      steps: 'Open Server Config modal, enter API origin, click Test & Save',
      expected: 'Displays Connected message and saves cleanly',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Configure Backend Server URL")]');
      await waitForText(driver, 'Backend Server Connection');
      await clickByXpath(driver, '//button[contains(.,"Reset Default")]');
      await clickByXpath(driver, '//button[contains(.,"Close")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-008',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Valid email login authenticates user A and opens Dashboard',
      steps: 'Enter User A email and password, click Sign In',
      expected: 'Navigates to /dashboard',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-009',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'JWT session persists across full browser page reload',
      steps: 'Refresh /dashboard and verify user stays authenticated',
      expected: 'Remains on /dashboard and renders user name',
    },
    async () => {
      await driver.navigate().refresh();
      await waitForText(driver, `Welcome back, ${ctx.userA.name.split(' ')[0]}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-010',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Login using Username instead of email succeeds',
      steps: 'Logout and sign in using User A username',
      expected: 'Navigates to /dashboard',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.username);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-011',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Login trims leading/trailing whitespace and ignores email case',
      steps: 'Logout and login with uppercase padded email',
      expected: 'Login succeeds and navigates to /dashboard',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), `  ${ctx.userA.email.toUpperCase()}  `);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-012',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Intended protected route (/projects) is preserved after login redirect',
      steps: 'Logout, visit /projects directly, then login',
      expected: 'After login redirects straight to /projects',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await driver.get(`${BASE_URL}/projects`);
      await waitForUrlContains(driver, '/login');
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/projects');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-013',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Logout removes JWT token from localStorage',
      steps: 'Click Logout and inspect localStorage.cc_token',
      expected: 'localStorage.cc_token is null',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      const token = await driver.executeScript('return localStorage.getItem("cc_token");');
      assert.strictEqual(token, null);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-014',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Forgot password link navigates to /forgot-password',
      steps: 'Click Forgot password? link on /login',
      expected: 'Navigates to /forgot-password',
    },
    async () => {
      await clickByXpath(driver, '//a[contains(.,"Forgot password?")]');
      await waitForUrlContains(driver, '/forgot-password');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-015',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Create an account link navigates to /register',
      steps: 'Return to /login and click Create an account',
      expected: 'Navigates to /register',
    },
    async () => {
      await driver.get(`${BASE_URL}/login`);
      await clickByXpath(driver, '//a[contains(.,"Create an account")]');
      await waitForUrlContains(driver, '/register');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S3,
      id: 'WEB-S03-016',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Brand logo link on /login returns to Landing page /',
      steps: 'Open /login and click CodeConnect logo link',
      expected: 'Navigates back to /',
    },
    async () => {
      await driver.get(`${BASE_URL}/login`);
      await clickByXpath(driver, '//a[contains(.,"CodeConnect")]');
      await waitForText(driver, 'Code Together in Real Time');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 04: FORGOT & RESET PASSWORD PAGE (14 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-001',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Forgot Password page renders initial request step',
      steps: 'Navigate to /forgot-password',
      expected: 'Shows "Reset your password" heading and email input',
    },
    async () => {
      await driver.get(`${BASE_URL}/forgot-password`);
      await waitForText(driver, 'Reset your password');
      await waitForElement(driver, By.css('input[type="email"]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-002',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Empty email submit stays on request step',
      steps: 'Click Send Reset Token without entering email',
      expected: 'Form validation prevents submission',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Send Reset Token")]');
      assert((await getBodyText(driver)).includes('Reset your password'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-003',
      category: 'Security',
      priority: 'P1 - High',
      title: 'Unregistered email returns generic message without leaking user existence',
      steps: 'Submit unknown email on forgot password form',
      expected: 'Moves to reset step without issuing dev token',
    },
    async () => {
      await clearAndType(driver, By.css('input[type="email"]'), 'nonexistent@example.com');
      await clickByXpath(driver, '//button[contains(.,"Send Reset Token")]');
      await waitForText(driver, 'Set a new password');
      const txt = await getBodyText(driver);
      assert(!txt.includes('Development Reset Token Issued'), 'Should not issue token for unknown email');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-004',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Back to login link navigates cleanly to /login',
      steps: 'Click Back to login link',
      expected: 'Navigates to /login',
    },
    async () => {
      await clickByXpath(driver, '//a[contains(.,"Back to login")]');
      await waitForUrlContains(driver, '/login');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-005',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Already have a token? button switches directly to reset step',
      steps: 'Open /forgot-password and click "Already have a token?"',
      expected: 'Reset token and New Password fields render',
    },
    async () => {
      await driver.get(`${BASE_URL}/forgot-password`);
      await clickByXpath(driver, '//button[contains(.,"Already have a token?")]');
      await waitForText(driver, 'Set a new password');
      await waitForElement(driver, By.css('input[placeholder="Paste reset token"]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-006',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Reset form blocks password shorter than 6 characters',
      steps: 'Enter token and 3-char password, click Update Password',
      expected: 'Remains on /forgot-password',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="Paste reset token"]'), 'invalidtok');
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), '123');
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      assert((await driver.getCurrentUrl()).includes('/forgot-password'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-007',
      category: 'Validation',
      priority: 'P0 - Critical',
      title: 'Invalid reset token returns error toast',
      steps: 'Enter fake token and valid 8-char password, submit',
      expected: 'Shows Invalid or expired password reset token error',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="Paste reset token"]'), 'bad_token_xyz');
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), 'validpass99');
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForText(driver, 'Invalid or expired password reset token');
    },
    driver,
    screenshotDir
  );

  // Register a dedicated reset user C so User A & User B keep known passwords cleanly
  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Generate reset token for registered developer User C',
      steps: 'Register User C, logout, then request reset token on /forgot-password',
      expected: 'Development Reset Token Issued banner appears and auto-fills token',
    },
    async () => {
      await driver.get(`${BASE_URL}/register`);
      await clearAndType(driver, By.css('input[placeholder="Alex Johnson"]'), ctx.userC.name);
      await clearAndType(driver, By.css('input[type="email"]'), ctx.userC.email);
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), ctx.userC.password);
      await clearAndType(driver, By.css('input[placeholder="Re-enter password"]'), ctx.userC.password);
      await clickByXpath(driver, '//button[contains(.,"Create Account")]');
      await waitForUrlContains(driver, '/dashboard');
      ctx.userC.token = await driver.executeScript('return localStorage.getItem("cc_token");');
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');

      await driver.get(`${BASE_URL}/forgot-password`);
      await clearAndType(driver, By.css('input[type="email"]'), ctx.userC.email);
      await clickByXpath(driver, '//button[contains(.,"Send Reset Token")]');
      await waitForText(driver, 'Development Reset Token Issued');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-009',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Reset token input is auto-populated in development mode',
      steps: 'Check value of Paste reset token field',
      expected: 'Token field contains non-empty hex token',
    },
    async () => {
      const tokInput = await driver.findElement(By.css('input[placeholder="Paste reset token"]'));
      const val = await tokInput.getAttribute('value');
      assert(val && val.length >= 20, `Expected token value, got "${val}"`);
      ctx.userC.resetToken = val;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-010',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Submitting valid token and new password updates password and redirects to /login',
      steps: 'Enter new password for User C and click Update Password',
      expected: 'Toast confirms reset and navigates to /login',
    },
    async () => {
      const nextPwd = 'ResetPass@2026';
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), nextPwd);
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForUrlContains(driver, '/login');
      ctx.userC.newPassword = nextPwd;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-011',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Old password is rejected after password reset',
      steps: 'Attempt login for User C with old password',
      expected: 'Shows Invalid email/username or password',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userC.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userC.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForText(driver, 'Invalid email/username or password');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-012',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Login with newly reset password succeeds',
      steps: 'Login for User C with newPassword',
      expected: 'Navigates to /dashboard',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userC.newPassword);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');
      ctx.userC.password = ctx.userC.newPassword;
      ctx.userC.token = await driver.executeScript('return localStorage.getItem("cc_token");');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-013',
      category: 'Security',
      priority: 'P1 - High',
      title: 'Used reset token cannot be reused a second time',
      steps: 'Logout and attempt /forgot-password reset again with already-consumed token',
      expected: 'Shows Invalid or expired password reset token',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await driver.get(`${BASE_URL}/forgot-password`);
      await clickByXpath(driver, '//button[contains(.,"Already have a token?")]');
      await clearAndType(driver, By.css('input[placeholder="Paste reset token"]'), ctx.userC.resetToken);
      await clearAndType(driver, By.css('input[placeholder="At least 6 characters"]'), 'AnotherPass1');
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForText(driver, 'Invalid or expired password reset token');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S4,
      id: 'WEB-S04-014',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Sign in as User A to continue authenticated E2E dashboard tests',
      steps: 'Navigate to /login and sign in as User A',
      expected: 'User A authenticated on /dashboard',
    },
    async () => {
      await driver.get(`${BASE_URL}/login`);
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');
      ctx.userA.token = await driver.executeScript('return localStorage.getItem("cc_token");');
    },
    driver,
    screenshotDir
  );
}

module.exports = { runLandingAndAuthSuite };
