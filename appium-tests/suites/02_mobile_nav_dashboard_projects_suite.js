const assert = require('assert');
const {
  waitForSelector,
  tapAndType,
  clickXpath,
  getPageText,
  waitForPageText,
  waitForUrlIncludes,
} = require('../utils/appiumHelpers');

async function runMobileNavDashboardProjectsSuite(runner, driver, ctx, screenshotDir) {
  const S5 = { screenId: 'S05', screenName: 'Mobile Drawer & Notifications', route: 'DashboardLayout' };
  const S6 = { screenId: 'S06', screenName: 'Mobile Dashboard Screen', route: '/dashboard' };
  const S7 = { screenId: 'S07', screenName: 'Mobile My Projects List', route: '/projects' };
  const S8 = { screenId: 'S08', screenName: 'Mobile Project Editor & Runner', route: '/projects/:id' };

  const openDrawer = async () => {
    await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
    await driver.pause(250);
  };

  // SCREEN 05: MOBILE DRAWER & NOTIFICATIONS (16 cases)
  const navCases = [
    ['MOB-S05-001', 'UI', 'Mobile topbar shows hamburger button, Notification Bell, and Avatar', async () => {
      await waitForSelector(driver, '//header//button[@aria-label="Open menu"]');
      await waitForSelector(driver, '//header//button[@aria-label="Notifications"]');
    }],
    ['MOB-S05-002', 'Functional', 'Hamburger button slides open navigation drawer with all 7 items', async () => {
      await openDrawer();
      const txt = await (await waitForSelector(driver, 'aside')).getText();
      ['Dashboard', 'My Projects', 'Coding Rooms', 'Explore Developers', 'Messages', 'Settings', 'Logout'].forEach((item) =>
        assert(txt.includes(item), `Missing ${item}`)
      );
    }],
    ['MOB-S05-003', 'Real-Time', 'Drawer displays Realtime Engine Live status inside Android APK', async () => {
      await waitForPageText(driver, 'Live');
    }],
    ['MOB-S05-004', 'Functional', 'Tapping My Projects in drawer navigates to /projects and closes drawer', async () => {
      await clickXpath(driver, '//aside//a[contains(.,"My Projects")]');
      await waitForUrlIncludes(driver, '/projects');
    }],
    ['MOB-S05-005', 'Functional', 'Tapping Coding Rooms in drawer navigates to /rooms', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await waitForUrlIncludes(driver, '/rooms');
    }],
    ['MOB-S05-006', 'Functional', 'Tapping Explore Developers in drawer navigates to /developers', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Explore Developers")]');
      await waitForUrlIncludes(driver, '/developers');
    }],
    ['MOB-S05-007', 'Functional', 'Tapping Messages in drawer navigates to /messages', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Messages")]');
      await waitForUrlIncludes(driver, '/messages');
    }],
    ['MOB-S05-008', 'Functional', 'Tapping Settings in drawer navigates to /settings', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Settings")]');
      await waitForUrlIncludes(driver, '/settings');
    }],
    ['MOB-S05-009', 'Functional', 'Tapping Dashboard in drawer navigates back to /dashboard', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S05-010', 'UI', 'Active drawer item highlights with purple border', async () => {
      await openDrawer();
      const link = await waitForSelector(driver, '//aside//a[contains(.,"Dashboard")]');
      assert((await link.getAttribute('class')).includes('border-violet-500'));
      await clickXpath(driver, '//aside//button[1]');
    }],
    ['MOB-S05-011', 'Functional', 'Tapping topbar avatar opens /profile', async () => {
      await clickXpath(driver, '//header//a[@href="/profile"]');
      await waitForUrlIncludes(driver, '/profile');
    }],
    ['MOB-S05-012', 'Functional', 'Tapping Notification Bell opens notifications dropdown on mobile', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Notifications"]');
      await waitForPageText(driver, 'Notifications');
    }],
    ['MOB-S05-013', 'UI', 'Notifications dropdown displays empty state cleanly on fresh mobile user', async () => {
      await waitForPageText(driver, 'No notifications yet');
    }],
    ['MOB-S05-014', 'UI', 'Notifications dropdown fits within mobile viewport width', async () => {
      const ok = await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      assert(ok);
    }],
    ['MOB-S05-015', 'Functional', 'Tapping Notification Bell again toggles dropdown closed', async () => {
      await clickXpath(driver, '//header//button[@aria-label="Notifications"]');
      await driver.pause(200);
      assert(!(await getPageText(driver)).includes('No notifications yet'));
    }],
    ['MOB-S05-016', 'Functional', 'Tapping drawer CodeConnect brand returns to /dashboard', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"CodeConnect")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
  ];

  for (const [id, category, title, fn] of navCases) {
    await runner.runCase(
      { ...S5, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 06: MOBILE DASHBOARD (16 cases)
  const dashCases = [
    ['MOB-S06-001', 'UI', 'Mobile Dashboard shows personalized welcome greeting', async () => { await waitForPageText(driver, `Welcome back, ${ctx.userA.name.split(' ')[0]}`); }],
    ['MOB-S06-002', 'UI', 'Total Projects stat card visible on phone screen', async () => { await waitForPageText(driver, 'Total Projects'); }],
    ['MOB-S06-003', 'UI', 'Active Coding Rooms stat card visible on phone screen', async () => { await waitForPageText(driver, 'Active Coding Rooms'); }],
    ['MOB-S06-004', 'UI', 'Online Collaborators stat card visible on phone screen', async () => { await waitForPageText(driver, 'Online Collaborators'); }],
    ['MOB-S06-005', 'UI', 'Unread Notifications stat card visible on phone screen', async () => { await waitForPageText(driver, 'Unread Notifications'); }],
    ['MOB-S06-006', 'UI', 'Quick Create Room, Join Room, Create Project buttons wrap cleanly', async () => {
      await waitForSelector(driver, '//button[contains(.,"Quick Create Room")]');
      await waitForSelector(driver, '//button[contains(.,"Join Room")]');
      await waitForSelector(driver, '//button[contains(.,"Create Project")]');
    }],
    ['MOB-S06-007', 'UI', 'Recent Projects section shows empty state CTA initially', async () => { await waitForPageText(driver, 'Create Your First Project'); }],
    ['MOB-S06-008', 'UI', 'Recent Activities section renders cleanly', async () => { await waitForPageText(driver, 'Recent Activities'); }],
    ['MOB-S06-009', 'Functional', 'Quick Create Room modal opens and cancels on mobile', async () => {
      await clickXpath(driver, '//button[contains(.,"Quick Create Room")]');
      await waitForPageText(driver, 'Quick Create Coding Room');
      await clickXpath(driver, '//button[contains(.,"Cancel")]');
    }],
    ['MOB-S06-010', 'Functional', 'Quick Create Room creates mobile room and navigates to workspace', async () => {
      await clickXpath(driver, '//button[contains(.,"Quick Create Room")]');
      await tapAndType(driver, 'input[placeholder="Algorithm Practice Session"]', 'Mobile Quick Room');
      await clickXpath(driver, '//button[contains(.,"Create & Enter")]');
      await waitForUrlIncludes(driver, '/rooms/CC-');
      ctx.quickRoomId = (await driver.getUrl()).split('/rooms/')[1];
    }],
    ['MOB-S06-011', 'Validation', 'Join Room modal rejects nonexistent Room ID on mobile', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await clickXpath(driver, '//button[contains(.,"Join Room")]');
      await tapAndType(driver, 'input[placeholder="CC-XXXXXX"]', 'CC-NOPE00');
      await clickXpath(driver, '//form//button[contains(.,"Join Room")]');
      await waitForPageText(driver, 'Coding room not found');
      await clickXpath(driver, '//button[contains(.,"Cancel")]');
    }],
    ['MOB-S06-012', 'Functional', 'Join Room modal enters valid Room ID from Dashboard', async () => {
      await clickXpath(driver, '//button[contains(.,"Join Room")]');
      await tapAndType(driver, 'input[placeholder="CC-XXXXXX"]', ctx.quickRoomId);
      await clickXpath(driver, '//form//button[contains(.,"Join Room")]');
      await waitForUrlIncludes(driver, `/rooms/${ctx.quickRoomId}`);
    }],
    ['MOB-S06-013', 'Functional', 'Create Project modal creates project from mobile Dashboard', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await clickXpath(driver, '//button[contains(.,"Create Project")]');
      await tapAndType(driver, 'input[placeholder="Binary Search Tree Visualizer"]', 'Mobile Starter App');
      await clickXpath(driver, '//form//button[contains(.,"Create Project")]');
      await waitForUrlIncludes(driver, '/projects/');
      ctx.dashProjectId = (await driver.getUrl()).split('/projects/')[1];
    }],
    ['MOB-S06-014', 'Functional', 'Recent Projects displays Mobile Starter App after creation', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await waitForPageText(driver, 'Mobile Starter App');
    }],
    ['MOB-S06-015', 'Functional', 'Recent Activities logs Mobile Quick Room activity', async () => { await waitForPageText(driver, 'Created public room'); }],
    ['MOB-S06-016', 'Responsive', 'Dashboard fits phone screen width with zero horizontal overflow', async () => {
      const ok = await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      assert(ok);
    }],
  ];

  for (const [id, category, title, fn] of dashCases) {
    await runner.runCase(
      { ...S6, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 07: MOBILE MY PROJECTS (16 cases)
  const projListCases = [
    ['MOB-S07-001', 'UI', 'My Projects loads on mobile with New Project button', async () => {
      await clickXpath(driver, '//a[contains(.,"View all")]');
      await waitForUrlIncludes(driver, '/projects');
      await waitForPageText(driver, 'My Projects');
    }],
    ['MOB-S07-002', 'UI', 'Search input and language filter stack cleanly on mobile', async () => {
      await waitForSelector(driver, 'input[placeholder*="Search projects"]');
      await waitForSelector(driver, '//select[option[contains(text(),"All Languages")]]');
    }],
    ['MOB-S07-003', 'Validation', 'Create Project modal validates required name', async () => {
      await clickXpath(driver, '//button[contains(.,"New Project")]');
      await clickXpath(driver, '//form//button[contains(.,"Create Project")]');
      assert((await getPageText(driver)).includes('Create New Project'));
      await clickXpath(driver, '//button[contains(.,"Cancel")]');
    }],
    ['MOB-S07-004', 'Functional', 'Create Python project from mobile /projects screen', async () => {
      await clickXpath(driver, '//button[contains(.,"New Project")]');
      await tapAndType(driver, 'input[placeholder*="Merge Sort"]', 'Mobile Python Calc');
      await clickXpath(driver, '//form//select/option[@value="python"]');
      await tapAndType(driver, 'textarea', 'Python mobile calculator');
      await clickXpath(driver, '//form//button[contains(.,"Create Project")]');
      await waitForUrlIncludes(driver, '/projects/');
      ctx.pythonProjectId = (await driver.getUrl()).split('/projects/')[1];
    }],
    ['MOB-S07-005', 'Functional', 'Create HTML project from mobile /projects screen', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"My Projects")]');
      await clickXpath(driver, '//button[contains(.,"New Project")]');
      await tapAndType(driver, 'input[placeholder*="Merge Sort"]', 'Mobile HTML Card');
      await clickXpath(driver, '//form//select/option[@value="html"]');
      await clickXpath(driver, '//form//button[contains(.,"Create Project")]');
      await waitForUrlIncludes(driver, '/projects/');
      ctx.htmlProjectId = (await driver.getUrl()).split('/projects/')[1];
    }],
    ['MOB-S07-006', 'UI', 'All created project cards display language badges and previews', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"My Projects")]');
      await waitForPageText(driver, 'Mobile Python Calc');
      await waitForPageText(driver, 'Mobile HTML Card');
    }],
    ['MOB-S07-007', 'Functional', 'Search projects filters by project name on mobile', async () => {
      await tapAndType(driver, 'input[placeholder*="Search projects"]', 'Python Calc');
      await driver.pause(450);
      assert((await getPageText(driver)).includes('Mobile Python Calc'));
      assert(!(await getPageText(driver)).includes('Mobile HTML Card'));
    }],
    ['MOB-S07-008', 'Functional', 'Search projects filters by description keyword on mobile', async () => {
      await tapAndType(driver, 'input[placeholder*="Search projects"]', 'calculator');
      await driver.pause(450);
      assert((await getPageText(driver)).includes('Mobile Python Calc'));
    }],
    ['MOB-S07-009', 'UI', 'Non-matching search renders empty projects state', async () => {
      await tapAndType(driver, 'input[placeholder*="Search projects"]', 'NONE_MOBILE_99');
      await driver.pause(450);
      await waitForPageText(driver, 'No projects found');
    }],
    ['MOB-S07-010', 'Functional', 'Filter by Python language shows only Python projects', async () => {
      await tapAndType(driver, 'input[placeholder*="Search projects"]', '');
      await clickXpath(driver, '//select/option[@value="python"]');
      await driver.pause(400);
      assert((await getPageText(driver)).includes('Mobile Python Calc'));
      assert(!(await getPageText(driver)).includes('Mobile HTML Card'));
    }],
    ['MOB-S07-011', 'Functional', 'Resetting language filter displays all projects', async () => {
      await clickXpath(driver, '//select/option[contains(text(),"All Languages")]');
      await driver.pause(400);
      assert((await getPageText(driver)).includes('Mobile HTML Card'));
    }],
    ['MOB-S07-012', 'Functional', 'Project card displays last modified date', async () => {
      assert(/\d{1,2}\/\d{1,2}\/\d{4}|\d{4}/.test(await getPageText(driver)));
    }],
    ['MOB-S07-013', 'Functional', 'Canceling delete confirmation retains project', async () => {
      await clickXpath(driver, '//div[.//a[contains(.,"Mobile Starter App")]]//button[@title="Delete project"]');
      await driver.dismissAlert();
      assert((await getPageText(driver)).includes('Mobile Starter App'));
    }],
    ['MOB-S07-014', 'Functional', 'Confirming delete removes project from mobile list', async () => {
      await clickXpath(driver, '//div[.//a[contains(.,"Mobile Starter App")]]//button[@title="Delete project"]');
      await driver.acceptAlert();
      await waitForPageText(driver, 'Project deleted');
    }],
    ['MOB-S07-015', 'Responsive', 'My Projects cards fit mobile viewport without horizontal scroll', async () => {
      const ok = await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      assert(ok);
    }],
    ['MOB-S07-016', 'Functional', 'Tapping Open opens Mobile Python Calc in Project Editor', async () => {
      await clickXpath(driver, '//div[.//a[contains(.,"Mobile Python Calc")]]//a[contains(.,"Open")]');
      await waitForUrlIncludes(driver, `/projects/${ctx.pythonProjectId}`);
    }],
  ];

  for (const [id, category, title, fn] of projListCases) {
    await runner.runCase(
      { ...S7, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 08: MOBILE PROJECT EDITOR & RUNNER (18 cases)
  const projEditorCases = [
    ['MOB-S08-001', 'UI', 'Monaco editor mounts inside Android APK WebView', async () => { await waitForSelector(driver, '.monaco-editor .view-lines', 20000); }],
    ['MOB-S08-002', 'UI', 'Line numbers render inside mobile Monaco editor', async () => { assert((await driver.$$('.monaco-editor .line-numbers')).length >= 1); }],
    ['MOB-S08-003', 'UI', 'Project toolbar buttons wrap cleanly on phone screen', async () => { await waitForPageText(driver, 'Save'); await waitForPageText(driver, 'Open in Room'); }],
    ['MOB-S08-004', 'Functional', 'Editing project title inline and tapping Save persists', async () => {
      await tapAndType(driver, 'input[class*="font-bold"]', 'Mobile Python Calc Pro');
      await clickXpath(driver, '//button[contains(.,"Save")]');
      await waitForPageText(driver, 'Project saved');
    }],
    ['MOB-S08-005', 'Functional', 'Editing project description and saving persists', async () => {
      await tapAndType(driver, 'input[placeholder*="short description"]', 'Verified on Android');
      await clickXpath(driver, '//button[contains(.,"Save")]');
      await waitForPageText(driver, 'Project saved');
    }],
    ['MOB-S08-006', 'Functional', 'Updating code in Monaco model and saving persists', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('print("APK_PY_OK")'));
      await clickXpath(driver, '//button[contains(.,"Save")]');
      await waitForPageText(driver, 'Project saved');
    }],
    ['MOB-S08-007', 'Functional', 'Language selector switches Monaco language mode', async () => {
      await clickXpath(driver, '//select/option[@value="javascript"]');
      await driver.pause(200);
      assert.strictEqual(await driver.execute(() => window.monaco.editor.getModels()[0].getLanguageId()), 'javascript');
      await clickXpath(driver, '//select/option[@value="python"]');
    }],
    ['MOB-S08-008', 'Functional', 'Format button runs cleanly on mobile', async () => { await clickXpath(driver, '//button[contains(.,"Format")]'); }],
    ['MOB-S08-009', 'Functional', 'Copy button triggers clipboard copy toast', async () => {
      await clickXpath(driver, '//button[contains(.,"Copy")]');
      await waitForPageText(driver, 'Code copied to clipboard');
    }],
    ['MOB-S08-010', 'Functional', 'Download button triggers export cleanly', async () => { await clickXpath(driver, '//button[contains(.,"Download")]'); }],
    ['MOB-S08-011', 'UI', 'Hide Console / Show Console toggles runner visibility on mobile', async () => {
      await clickXpath(driver, '//button[contains(.,"Hide Console")]');
      assert(!(await getPageText(driver)).includes('Custom Input (stdin)'));
      await clickXpath(driver, '//button[contains(.,"Show Console")]');
      await waitForPageText(driver, 'Custom Input (stdin)');
    }],
    ['MOB-S08-012', 'API/Execution', 'Run Code executes Python via Judge0 from Android APK', async () => {
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'APK_PY_OK', 25000);
    }],
    ['MOB-S08-013', 'API/Execution', 'Custom stdin input works from mobile execution console', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('print("IN:" + input())'));
      await tapAndType(driver, 'textarea[placeholder*="Enter program input"]', 'AndroidUser');
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'IN:AndroidUser', 25000);
    }],
    ['MOB-S08-014', 'API/Execution', 'Execution status and metrics display on phone screen', async () => {
      await waitForPageText(driver, 'Accepted');
      assert((await getPageText(driver)).includes('KB'));
    }],
    ['MOB-S08-015', 'API/Execution', 'Runtime error shows stderr diagnostics on mobile', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('print(1/0)'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'Runtime Error', 25000);
    }],
    ['MOB-S08-016', 'Functional', 'HTML project renders sandboxed Live Browser Preview on mobile', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"My Projects")]');
      await clickXpath(driver, '//div[.//a[contains(.,"Mobile HTML Card")]]//a[contains(.,"Open")]');
      await waitForPageText(driver, 'Live HTML5 Sandbox Preview');
    }],
    ['MOB-S08-017', 'Functional', 'Back link navigates to /projects', async () => {
      await clickXpath(driver, '//a[@href="/projects" and not(ancestor::aside)]');
      await waitForUrlIncludes(driver, '/projects');
    }],
    ['MOB-S08-018', 'Functional', 'Open in Room launches collaborative room from saved project', async () => {
      await clickXpath(driver, '//div[.//a[contains(.,"Mobile Python Calc Pro")]]//a[contains(.,"Open")]');
      await waitForSelector(driver, '.monaco-editor .view-lines', 20000);
      await clickXpath(driver, '//button[contains(.,"Open in Room")]');
      await waitForUrlIncludes(driver, '/rooms/CC-');
      ctx.projectRoomId = (await driver.getUrl()).split('/rooms/')[1];
    }],
  ];

  for (const [id, category, title, fn] of projEditorCases) {
    await runner.runCase(
      { ...S8, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }
}

module.exports = { runMobileNavDashboardProjectsSuite };
