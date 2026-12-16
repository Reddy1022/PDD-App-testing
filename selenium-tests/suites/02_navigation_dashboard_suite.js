const assert = require('assert');
const {
  BASE_URL,
  By,
  until,
  waitForUrlContains,
  waitForElement,
  clearAndType,
  clickByXpath,
  getBodyText,
  waitForText,
} = require('../utils/seleniumHelpers');

async function runNavigationAndDashboardSuite(runner, driver, ctx, screenshotDir) {
  const S5 = { screenId: 'S05', screenName: 'Sidebar Navigation & Notifications', route: '/dashboard (shell)' };
  const S6 = { screenId: 'S06', screenName: 'Main Dashboard', route: '/dashboard' };

  // =========================================================================
  // SCREEN 05: SIDEBAR NAVIGATION, TOPBAR & NOTIFICATIONS (16 cases)
  // =========================================================================
  const sidebarItems = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'My Projects', route: '/projects' },
    { label: 'Coding Rooms', route: '/rooms' },
    { label: 'Explore Developers', route: '/developers' },
    { label: 'Messages', route: '/messages' },
    { label: 'Settings', route: '/settings' },
  ];

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Sidebar renders all 7 required navigation items including Logout',
      steps: 'Inspect sidebar navigation on /dashboard',
      expected: 'All 7 items (Dashboard..Logout) visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      const asideText = await (await waitForElement(driver, By.tagName('aside'))).getText();
      for (const item of sidebarItems) {
        assert(asideText.includes(item.label), `Missing sidebar item: ${item.label}`);
      }
      assert(asideText.includes('Logout'), 'Missing Logout button');
    },
    driver,
    screenshotDir
  );

  for (let i = 0; i < sidebarItems.length; i += 1) {
    const item = sidebarItems[i];
    await runner.runCase(
      {
        ...S5,
        id: `WEB-S05-00${i + 2}`,
        category: 'Functional',
        priority: 'P1 - High',
        title: `Sidebar link "${item.label}" routes to ${item.route}`,
        steps: `Click "${item.label}" in sidebar`,
        expected: `URL navigates to ${item.route}`,
      },
      async () => {
        await clickByXpath(driver, `//aside//a[contains(.,"${item.label}")]`);
        await waitForUrlContains(driver, item.route);
      },
      driver,
      screenshotDir
    );
  }

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-008',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Active sidebar item shows purple highlight border',
      steps: 'Navigate to /dashboard and inspect active NavLink class',
      expected: 'Active link has border-violet-500/35 highlight',
    },
    async () => {
      await clickByXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await waitForUrlContains(driver, '/dashboard');
      const link = await driver.findElement(By.xpath('//aside//a[contains(.,"Dashboard")]'));
      assert((await link.getAttribute('class')).includes('border-violet-500'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-009',
      category: 'Real-Time',
      priority: 'P0 - Critical',
      title: 'Sidebar Realtime Engine indicator shows Live when Socket.IO connects',
      steps: 'Inspect Realtime Engine status widget in sidebar',
      expected: 'Displays "Live" in emerald green',
    },
    async () => {
      await waitForText(driver, 'Live');
      const aside = await (await driver.findElement(By.tagName('aside'))).getText();
      assert(aside.includes('Realtime Engine') && aside.includes('Live'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-010',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Topbar displays User Profile pill with name and @username',
      steps: 'Inspect header profile link',
      expected: 'Displays user full name and @username',
    },
    async () => {
      const headerTxt = await (await driver.findElement(By.tagName('header'))).getText();
      assert(headerTxt.includes(ctx.userA.name) && headerTxt.includes(`@${ctx.userA.username}`));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-011',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Clicking topbar User Profile pill navigates to /profile',
      steps: 'Click user profile pill in topbar',
      expected: 'Navigates to /profile',
    },
    async () => {
      await clickByXpath(driver, `//header//a[contains(.,"@${ctx.userA.username}")]`);
      await waitForUrlContains(driver, '/profile');
      await clickByXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await waitForUrlContains(driver, '/dashboard');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-012',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Notification Bell button opens dropdown panel',
      steps: 'Click Notification Bell icon in header',
      expected: 'Notifications dropdown opens',
    },
    async () => {
      await clickByXpath(driver, '//header//button[@aria-label="Notifications"]');
      await waitForText(driver, 'Notifications');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-013',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Empty notification state shows helpful message for new user',
      steps: 'Inspect empty notification dropdown content',
      expected: 'Shows "No notifications yet"',
    },
    async () => {
      await waitForText(driver, 'No notifications yet');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-014',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Clicking outside Notification dropdown closes it',
      steps: 'Click main dashboard heading outside dropdown',
      expected: 'Notification dropdown closes',
    },
    async () => {
      await clickByXpath(driver, '//h1[contains(.,"Welcome back")]');
      await driver.sleep(200);
      const bodyTxt = await getBodyText(driver);
      assert(!bodyTxt.includes('No notifications yet'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-015',
      category: 'Responsive',
      priority: 'P1 - High',
      title: 'Mobile viewport (<1024px) displays hamburger drawer toggle',
      steps: 'Resize window to 390x844, click Open menu, verify sidebar slides in',
      expected: 'Drawer opens and displays navigation items on mobile',
    },
    async () => {
      await driver.manage().window().setRect({ width: 390, height: 844 });
      await driver.sleep(200);
      await clickByXpath(driver, '//header//button[@aria-label="Open menu"]');
      await driver.sleep(200);
      const aside = await driver.findElement(By.tagName('aside'));
      assert(await aside.isDisplayed());
      await driver.manage().window().setRect({ width: 1366, height: 860 });
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S5,
      id: 'WEB-S05-016',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'CodeConnect sidebar logo returns to /dashboard',
      steps: 'Go to /projects and click CodeConnect logo in sidebar',
      expected: 'Navigates to /dashboard',
    },
    async () => {
      await driver.get(`${BASE_URL}/projects`);
      await clickByXpath(driver, '//aside//a[contains(.,"CodeConnect")]');
      await waitForUrlContains(driver, '/dashboard');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 06: MAIN DASHBOARD (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Dashboard shows personalized welcome greeting',
      steps: 'Inspect H1 on /dashboard',
      expected: `Displays "Welcome back, ${ctx.userA.name.split(' ')[0]}"`,
    },
    async () => {
      await waitForText(driver, `Welcome back, ${ctx.userA.name.split(' ')[0]}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-002',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Dashboard renders all 4 KPI stat cards',
      steps: 'Check stat card labels on /dashboard',
      expected: 'Total Projects, Active Coding Rooms, Online Collaborators, Unread Notifications visible',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(txt.includes('Total Projects'));
      assert(txt.includes('Active Coding Rooms'));
      assert(txt.includes('Online Collaborators'));
      assert(txt.includes('Unread Notifications'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-003',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Dashboard displays all 3 Quick Action buttons',
      steps: 'Verify Quick Create Room, Join Room, and Create Project buttons',
      expected: 'All 3 action buttons are visible and enabled',
    },
    async () => {
      await waitForElement(driver, By.xpath('//button[contains(.,"Quick Create Room")]'));
      await waitForElement(driver, By.xpath('//button[contains(.,"Join Room")]'));
      await waitForElement(driver, By.xpath('//button[contains(.,"Create Project")]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-004',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Fresh user sees empty Recent Projects prompt with CTA',
      steps: 'Inspect Recent Projects section before creating projects',
      expected: 'Displays "Create Your First Project" button',
    },
    async () => {
      await waitForText(driver, 'Recent Projects');
      await waitForText(driver, 'Create Your First Project');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-005',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Recent Activities section renders cleanly on dashboard',
      steps: 'Inspect Recent Activities card',
      expected: 'Recent Activities heading visible',
    },
    async () => {
      await waitForText(driver, 'Recent Activities');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-006',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Quick Create Room modal opens and closes with Cancel',
      steps: 'Click Quick Create Room then Cancel',
      expected: 'Modal opens and closes cleanly',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Quick Create Room")]');
      await waitForText(driver, 'Quick Create Coding Room');
      await clickByXpath(driver, '//button[contains(.,"Cancel")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-007',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Quick Create Room creates room and opens real-time workspace',
      steps: 'Open Quick Create Room, enter name, select Python, submit',
      expected: 'Redirects to /rooms/CC-XXXXXX',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Quick Create Room")]');
      await clearAndType(driver, By.css('input[placeholder="Algorithm Practice Session"]'), 'Dashboard Quick Room');
      await clickByXpath(driver, '//button[contains(.,"Create & Enter")]');
      await waitForUrlContains(driver, '/rooms/CC-');
      const url = await driver.getCurrentUrl();
      ctx.quickRoomId = url.split('/rooms/')[1].split('?')[0];
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Dashboard Active Coding Rooms count increments after room creation',
      steps: 'Return to /dashboard and check Active Coding Rooms stat',
      expected: 'Active Coding Rooms >= 1',
    },
    async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      await waitForText(driver, 'Active Coding Rooms');
      const card = await driver.findElement(
        By.xpath('//a[.//p[text()="Active Coding Rooms"]]//p[2]')
      );
      const count = Number(await card.getText());
      assert(count >= 1, `Expected >=1 room, got ${count}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-009',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Recent Activities feed shows newly created room activity',
      steps: 'Inspect Recent Activities card on /dashboard',
      expected: 'Activity contains created room entry',
    },
    async () => {
      await waitForText(driver, 'Created public room');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-010',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Dashboard Join Room modal rejects invalid Room ID',
      steps: 'Click Join Room, enter CC-INVALID, submit',
      expected: 'Shows error toast "Coding room not found"',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Join Room")]');
      await waitForText(driver, 'Join Coding Room');
      await clearAndType(driver, By.css('input[placeholder="CC-XXXXXX"]'), 'CC-NOPE99');
      await clickByXpath(driver, '//form//button[contains(.,"Join Room")]');
      await waitForText(driver, 'Coding room not found');
      await clickByXpath(driver, '//button[contains(.,"Cancel")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-011',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Dashboard Join Room modal joins valid Room ID',
      steps: 'Click Join Room, enter quickRoomId, submit',
      expected: 'Navigates to /rooms/<quickRoomId>',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Join Room")]');
      await clearAndType(driver, By.css('input[placeholder="CC-XXXXXX"]'), ctx.quickRoomId);
      await clickByXpath(driver, '//form//button[contains(.,"Join Room")]');
      await waitForUrlContains(driver, `/rooms/${ctx.quickRoomId}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-012',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Dashboard Create Project modal creates project and opens editor',
      steps: 'Return to /dashboard, click Create Project, fill details, submit',
      expected: 'Navigates to /projects/<id>',
    },
    async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      await clickByXpath(driver, '//button[contains(.,"Create Project")]');
      await waitForText(driver, 'Create New Project');
      await clearAndType(
        driver,
        By.css('input[placeholder="Binary Search Tree Visualizer"]'),
        'Dashboard Starter Project'
      );
      await clickByXpath(driver, '//form//button[contains(.,"Create Project")]');
      await waitForUrlContains(driver, '/projects/');
      ctx.dashProjectId = (await driver.getCurrentUrl()).split('/projects/')[1];
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-013',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Dashboard Total Projects stat card reflects created project',
      steps: 'Return to /dashboard and verify Total Projects count >= 1',
      expected: 'Total Projects >= 1 and Recent Projects shows project name',
    },
    async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      await waitForText(driver, 'Dashboard Starter Project');
      const card = await driver.findElement(
        By.xpath('//a[.//p[text()="Total Projects"]]//p[2]')
      );
      assert(Number(await card.getText()) >= 1);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-014',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Clicking a Recent Project item opens its Project Editor page',
      steps: 'Click "Dashboard Starter Project" in Recent Projects',
      expected: 'Navigates to /projects/<dashProjectId>',
    },
    async () => {
      await clickByXpath(driver, '//a[contains(.,"Dashboard Starter Project")]');
      await waitForUrlContains(driver, `/projects/${ctx.dashProjectId}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-015',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Recent Projects "View all" link navigates to /projects',
      steps: 'Return to /dashboard and click View all',
      expected: 'Navigates to /projects',
    },
    async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      await clickByXpath(driver, '//a[contains(.,"View all")]');
      await waitForUrlContains(driver, '/projects');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S6,
      id: 'WEB-S06-016',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Total Projects stat card clicks through to /projects',
      steps: 'Return to /dashboard and click Total Projects stat card',
      expected: 'Navigates to /projects',
    },
    async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      await clickByXpath(driver, '//a[.//p[text()="Total Projects"]]');
      await waitForUrlContains(driver, '/projects');
    },
    driver,
    screenshotDir
  );
}

module.exports = { runNavigationAndDashboardSuite };
