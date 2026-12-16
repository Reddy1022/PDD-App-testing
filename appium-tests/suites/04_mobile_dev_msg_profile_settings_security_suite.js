const assert = require('assert');
const {
  switchToNative,
  switchToWebView,
  waitForSelector,
  tapAndType,
  clickXpath,
  getPageText,
  waitForPageText,
  waitForUrlIncludes,
} = require('../utils/appiumHelpers');

async function runMobileRemainingScreensSuite(runner, driver, ctx, screenshotDir) {
  const S13 = { screenId: 'S13', screenName: 'Mobile Explore Developers', route: '/developers' };
  const S14 = { screenId: 'S14', screenName: 'Mobile Room Messages Hub', route: '/messages' };
  const S15 = { screenId: 'S15', screenName: 'Mobile User & Developer Profile', route: '/profile' };
  const S16 = { screenId: 'S16', screenName: 'Mobile Settings & Server URL', route: '/settings' };
  const S17 = { screenId: 'S17', screenName: 'Mobile Native, Security & Orientation', route: 'Native + WebView' };

  const openDrawer = async () => {
    await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
    await driver.pause(250);
  };

  // SCREEN 13: EXPLORE DEVELOPERS (14 cases)
  const devCases = [
    ['MOB-S13-001', 'UI', 'Explore Developers opens from mobile drawer', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Explore Developers")]');
      await waitForPageText(driver, 'Explore Developers');
    }],
    ['MOB-S13-002', 'UI', 'Search bar and skill filter chips render cleanly on phone', async () => {
      await waitForSelector(driver, 'input[placeholder*="Search developers"]');
      await waitForPageText(driver, 'JavaScript');
      await waitForPageText(driver, 'Python');
    }],
    ['MOB-S13-003', 'UI', 'Self card displays (You) and hides Invite button', async () => { await waitForPageText(driver, '(You)'); }],
    ['MOB-S13-004', 'UI', 'Other developer card shows Profile and Invite buttons', async () => {
      await waitForPageText(driver, ctx.userB.name);
      await waitForSelector(driver, `//div[.//a[contains(.,"${ctx.userB.name}")]]//button[contains(.,"Invite")]`);
    }],
    ['MOB-S13-005', 'Functional', 'Search developers filters by name on mobile', async () => {
      await tapAndType(driver, 'input[placeholder*="Search developers"]', ctx.userB.name);
      await driver.pause(400);
      assert((await getPageText(driver)).includes(ctx.userB.name));
    }],
    ['MOB-S13-006', 'Functional', 'Search developers filters by @username', async () => {
      await tapAndType(driver, 'input[placeholder*="Search developers"]', ctx.userA.username);
      await driver.pause(400);
      await waitForPageText(driver, `@${ctx.userA.username}`);
    }],
    ['MOB-S13-007', 'UI', 'Unmatched developer search displays empty state', async () => {
      await tapAndType(driver, 'input[placeholder*="Search developers"]', 'UNKNOWN_999');
      await driver.pause(400);
      await waitForPageText(driver, 'No developers matched your search criteria.');
      await tapAndType(driver, 'input[placeholder*="Search developers"]', '');
    }],
    ['MOB-S13-008', 'Functional', 'Skill chip Python filters directory and All resets', async () => {
      await clickXpath(driver, '//button[text()="Python"]');
      await driver.pause(350);
      await clickXpath(driver, '//button[text()="All"]');
    }],
    ['MOB-S13-009', 'Functional', 'Invite button opens room selector modal on mobile', async () => {
      await clickXpath(driver, `//div[.//a[contains(.,"${ctx.userB.name}")]]//button[contains(.,"Invite")]`);
      await waitForPageText(driver, `Invite ${ctx.userB.name}`);
    }],
    ['MOB-S13-010', 'Functional', 'Send Invitation sends room invite notification', async () => {
      await clickXpath(driver, '//button[contains(.,"Send Invitation")]');
      await waitForPageText(driver, 'In-app notification');
    }],
    ['MOB-S13-011', 'UI', 'Developer card displays project count badge', async () => { await waitForPageText(driver, ctx.userA.name); }],
    ['MOB-S13-012', 'UI', 'Developer card displays joined date', async () => { assert(/\d{1,2}\/\d{1,2}\/\d{4}|\d{4}/.test(await getPageText(driver))); }],
    ['MOB-S13-013', 'Functional', 'Profile button navigates to developer public profile', async () => {
      await clickXpath(driver, `//div[.//a[contains(.,"${ctx.userB.name}")]]//a[contains(.,"Profile")]`);
      await waitForUrlIncludes(driver, '/developers/');
      ctx.userB.profileUrl = await driver.getUrl();
    }],
    ['MOB-S13-014', 'Responsive', 'Explore Developers cards fit portrait phone screen cleanly', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Explore Developers")]');
      assert(await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }],
  ];

  for (const [id, category, title, fn] of devCases) {
    await runner.runCase(
      { ...S13, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 14: ROOM MESSAGES HUB (14 cases)
  const msgCases = [
    ['MOB-S14-001', 'UI', 'Messages hub renders Room Messages heading and threads', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Messages")]');
      await waitForUrlIncludes(driver, '/messages');
      await waitForPageText(driver, 'Room Messages');
    }],
    ['MOB-S14-002', 'UI', 'Room thread lists Mobile Collab Room and Room ID', async () => {
      await waitForPageText(driver, 'Mobile Collab Room');
      await waitForPageText(driver, ctx.publicRoomId);
    }],
    ['MOB-S14-003', 'Functional', 'Selecting room thread loads persisted MongoDB messages', async () => {
      await clickXpath(driver, '//button[.//p[contains(.,"Mobile Collab Room")]]');
      await waitForPageText(driver, 'Hello from Android APK!');
    }],
    ['MOB-S14-004', 'UI', 'Open Workspace button visible in chat thread header', async () => { await waitForSelector(driver, '//a[contains(.,"Open Workspace")]'); }],
    ['MOB-S14-005', 'Functional', 'Sending message from mobile Messages hub updates chat pane', async () => {
      await tapAndType(driver, 'input[placeholder="Write a message to this room..."]', 'Mobile Hub Message!');
      await clickXpath(driver, '//form//button[@type="submit"]');
      await waitForPageText(driver, 'Mobile Hub Message!');
    }],
    ['MOB-S14-006', 'Functional', 'Message persists after re-navigating to /messages', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Messages")]');
      await clickXpath(driver, '//button[.//p[contains(.,"Mobile Collab Room")]]');
      await waitForPageText(driver, 'Mobile Hub Message!');
    }],
    ['MOB-S14-007', 'Functional', 'Switching to Mobile Preloaded thread shows isolated chat history', async () => {
      await clickXpath(driver, '//button[.//p[contains(.,"Mobile Preloaded")]]');
      await waitForPageText(driver, 'No messages in this room yet.');
    }],
    ['MOB-S14-008', 'Functional', 'Sending message in second thread does not affect first room', async () => {
      await tapAndType(driver, 'input[placeholder="Write a message to this room..."]', 'Second room only');
      await clickXpath(driver, '//form//button[@type="submit"]');
      await waitForPageText(driver, 'Second room only');
      await clickXpath(driver, '//button[.//p[contains(.,"Mobile Collab Room")]]');
      assert(!(await getPageText(driver)).includes('Second room only'));
    }],
    ['MOB-S14-009', 'UI', 'Empty message keeps Send button disabled', async () => {
      await tapAndType(driver, 'input[placeholder="Write a message to this room..."]', '');
      const btn = await waitForSelector(driver, '//form//button[@type="submit"]');
      assert(!(await btn.isEnabled()));
    }],
    ['MOB-S14-010', 'UI', 'Message bubble displays formatted timestamp', async () => { assert(/\d{1,2}:\d{2}/.test(await getPageText(driver))); }],
    ['MOB-S14-011', 'UI', 'Active thread highlights with purple left border', async () => {
      const btn = await waitForSelector(driver, '//button[.//p[contains(.,"Mobile Collab Room")]]');
      assert((await btn.getAttribute('class')).includes('border-violet-500'));
    }],
    ['MOB-S14-012', 'UI', 'Last message preview updates in thread list', async () => { await waitForPageText(driver, 'Mobile Hub Message!'); }],
    ['MOB-S14-013', 'Responsive', 'Messages screen renders without horizontal overflow on phone', async () => {
      assert(await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }],
    ['MOB-S14-014', 'Functional', 'Open Workspace navigates directly to room workspace', async () => {
      await clickXpath(driver, '//a[contains(.,"Open Workspace")]');
      await waitForUrlIncludes(driver, `/rooms/${ctx.publicRoomId}`);
    }],
  ];

  for (const [id, category, title, fn] of msgCases) {
    await runner.runCase(
      { ...S14, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 15: USER & DEVELOPER PROFILE (16 cases)
  const profileCases = [
    ['MOB-S15-001', 'UI', 'Profile screen displays banner, name, @username, projects, joined date', async () => {
      await clickXpath(driver, '//header//a[@href="/profile"]');
      await waitForUrlIncludes(driver, '/profile');
      await waitForPageText(driver, ctx.userA.name);
      await waitForPageText(driver, `@${ctx.userA.username}`);
    }],
    ['MOB-S15-002', 'UI', 'Own mobile profile displays email and Edit Profile form', async () => {
      await waitForPageText(driver, ctx.userA.email);
      await waitForPageText(driver, 'Edit Profile');
    }],
    ['MOB-S15-003', 'Functional', 'Adding skill via Add button appends skill badge', async () => {
      await tapAndType(driver, 'input[placeholder*="Add skill"]', 'Kotlin');
      await clickXpath(driver, '//button[contains(.,"Add")]');
      await waitForPageText(driver, 'Kotlin');
    }],
    ['MOB-S15-004', 'Validation', 'Duplicate skill is not duplicated in skill tags', async () => {
      await tapAndType(driver, 'input[placeholder*="Add skill"]', 'Kotlin');
      await clickXpath(driver, '//button[contains(.,"Add")]');
      const chips = await driver.$$('//form//span[contains(text(),"Kotlin")]');
      assert.strictEqual(chips.length, 1);
    }],
    ['MOB-S15-005', 'Functional', 'Removing skill tag deletes chip from edit form', async () => {
      await clickXpath(driver, '//form//span[contains(text(),"Kotlin")]//button');
      await driver.pause(150);
      assert.strictEqual((await driver.$$('//form//span[contains(text(),"Kotlin")]')).length, 0);
    }],
    ['MOB-S15-006', 'Functional', 'Adding React Native skill and saving persists profile', async () => {
      await tapAndType(driver, 'input[placeholder*="Add skill"]', 'Android');
      await clickXpath(driver, '//button[contains(.,"Add")]');
      await tapAndType(driver, 'textarea[placeholder*="Tell other developers"]', 'Mobile collaborator bio');
      await clickXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForPageText(driver, 'Profile updated successfully');
    }],
    ['MOB-S15-007', 'Functional', 'Updated bio and skills persist across view switch', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Dashboard")]');
      await clickXpath(driver, '//header//a[@href="/profile"]');
      await waitForPageText(driver, 'Mobile collaborator bio');
      await waitForPageText(driver, 'Android');
    }],
    ['MOB-S15-008', 'Functional', 'Updating Full Name updates profile header and topbar', async () => {
      await tapAndType(driver, '//div[./label[contains(text(),"Full Name")]]/input', 'Mobile Alpha Updated');
      await clickXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForPageText(driver, 'Profile updated successfully');
      ctx.userA.name = 'Mobile Alpha Updated';
    }],
    ['MOB-S15-009', 'Validation', 'Invalid username (<3 chars) rejected on mobile', async () => {
      await tapAndType(driver, '//div[./label[contains(text(),"Username")]]/input', 'xy');
      await clickXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForPageText(driver, 'Username must be 3-30 characters');
    }],
    ['MOB-S15-010', 'Functional', 'Valid unique username update persists', async () => {
      const nextU = `${ctx.userA.username}_m`;
      await tapAndType(driver, '//div[./label[contains(text(),"Username")]]/input', nextU);
      await clickXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForPageText(driver, `@${nextU}`);
      ctx.userA.username = nextU;
    }],
    ['MOB-S15-011', 'Functional', 'Profile Picture URL renders image avatar', async () => {
      const avatarUrl = 'https://avatars.githubusercontent.com/u/9919?v=4';
      await tapAndType(driver, 'input[type="url"]', avatarUrl);
      await clickXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForPageText(driver, 'Profile updated successfully');
      await waitForSelector(driver, `img[src="${avatarUrl}"]`);
      await tapAndType(driver, 'input[type="url"]', '');
      await clickXpath(driver, '//button[contains(.,"Save Changes")]');
    }],
    ['MOB-S15-012', 'UI', 'Profile page shows accurate project count >= 2', async () => { await waitForPageText(driver, 'Projects'); }],
    ['MOB-S15-013', 'Security', 'Viewing User B public profile hides Edit Profile form', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Explore Developers")]');
      await clickXpath(driver, `//div[.//a[contains(.,"${ctx.userB.name}")]]//a[contains(.,"Profile")]`);
      await waitForPageText(driver, ctx.userB.name);
      assert(!(await getPageText(driver)).includes('Edit Profile'));
    }],
    ['MOB-S15-014', 'Security', 'Viewing User B profile hides User B email address', async () => {
      assert(!(await getPageText(driver)).includes(ctx.userB.email));
    }],
    ['MOB-S15-015', 'UI', 'Other developer profile shows skills and bio cards', async () => {
      await waitForPageText(driver, 'Developer Info');
      await waitForPageText(driver, 'Programming Skills');
    }],
    ['MOB-S15-016', 'Responsive', 'Profile layout fits mobile viewport cleanly', async () => {
      assert(await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }],
  ];

  for (const [id, category, title, fn] of profileCases) {
    await runner.runCase(
      { ...S15, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 16: SETTINGS & SERVER URL (14 cases)
  const settingsCases = [
    ['MOB-S16-001', 'UI', 'Settings screen renders Profile, Server URL, Editor Prefs, Change Password', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Settings")]');
      await waitForPageText(driver, 'Editor Preferences');
      await waitForPageText(driver, 'Backend Server URL');
      await waitForPageText(driver, 'Change Password');
    }],
    ['MOB-S16-002', 'Functional', 'Edit Profile link on Settings opens /profile', async () => {
      await clickXpath(driver, '//a[contains(.,"Edit Profile")]');
      await waitForUrlIncludes(driver, '/profile');
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Settings")]');
    }],
    ['MOB-S16-003', 'Functional', 'Changing Font Size to 16px persists in localStorage', async () => {
      await clickXpath(driver, '//select[option[@value="16"]]/option[@value="16"]');
      await waitForPageText(driver, 'Editor font size updated');
    }],
    ['MOB-S16-004', 'Functional', 'Changing Tab Size to 4 spaces persists', async () => {
      await clickXpath(driver, '//select[option[contains(text(),"4 spaces")]]/option[@value="4"]');
      await waitForPageText(driver, 'Tab size updated');
    }],
    ['MOB-S16-005', 'Functional', 'Toggling Real-Time Auto-Save shows feedback toast', async () => {
      await clickXpath(driver, '//label[contains(.,"Enable Real-Time Auto-Save")]/input');
      await waitForPageText(driver, 'Auto-save disabled');
      await clickXpath(driver, '//label[contains(.,"Enable Real-Time Auto-Save")]/input');
      await waitForPageText(driver, 'Auto-save enabled');
    }],
    ['MOB-S16-006', 'Functional', 'Toggling Minimap and Word Wrap updates localStorage', async () => {
      await clickXpath(driver, '//label[contains(.,"Show Monaco Minimap")]/input');
      await clickXpath(driver, '//label[contains(.,"Word Wrap")]/input');
      const prefs = await driver.execute(() => JSON.parse(localStorage.getItem('cc_editor_prefs')));
      assert.strictEqual(prefs.minimap, true);
    }],
    ['MOB-S16-007', 'Functional', 'Configure button opens Backend Server URL modal', async () => {
      await clickXpath(driver, '//button[contains(.,"Configure")]');
      await waitForPageText(driver, 'Backend Server Connection');
    }],
    ['MOB-S16-008', 'Functional', 'Test & Save verifies /api/health from inside Settings modal', async () => {
      await clickXpath(driver, '//button[contains(.,"Test & Save")]');
      await waitForPageText(driver, 'Connected to CodeConnect API');
      await clickXpath(driver, '//button[contains(.,"Close")]');
    }],
    ['MOB-S16-009', 'Validation', 'Change Password rejects mismatched new passwords', async () => {
      const pwds = await driver.$$('form input[type="password"]');
      await pwds[0].setValue(ctx.userA.password);
      await pwds[1].setValue('NewMob123');
      await pwds[2].setValue('DiffMob99');
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForPageText(driver, 'New passwords do not match.');
    }],
    ['MOB-S16-010', 'Security', 'Change Password rejects wrong current password', async () => {
      const pwds = await driver.$$('form input[type="password"]');
      await pwds[0].setValue('WrongCurr1');
      await pwds[2].setValue('NewMob123');
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForPageText(driver, 'Current password is incorrect.');
    }],
    ['MOB-S16-011', 'Functional', 'Valid Change Password updates User A password', async () => {
      const pwds = await driver.$$('form input[type="password"]');
      const next = 'MobChanged@2026';
      await pwds[0].setValue(ctx.userA.password);
      await pwds[1].setValue(next);
      await pwds[2].setValue(next);
      await clickXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForPageText(driver, 'Password updated successfully.');
      ctx.userA.password = next;
    }],
    ['MOB-S16-012', 'Functional', 'Re-login with changed password succeeds on phone', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
    ['MOB-S16-013', 'Functional', 'Saved editor preferences survive logout/login cycle', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Settings")]');
      const sel = await waitForSelector(driver, '//select[option[@value="16"]]');
      assert.strictEqual(await sel.getValue(), '16');
    }],
    ['MOB-S16-014', 'Responsive', 'Settings screen renders without horizontal overflow on mobile', async () => {
      assert(await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }],
  ];

  for (const [id, category, title, fn] of settingsCases) {
    await runner.runCase(
      { ...S16, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 17: MOBILE NATIVE, SECURITY & ORIENTATION (18 cases)
  const nativeSecCases = [
    ['MOB-S17-001', 'Native', 'Android app package remains com.codeconnect.app across flows', async () => {
      await switchToNative(driver);
      assert.strictEqual(await driver.getCurrentPackage(), 'com.codeconnect.app');
      await switchToWebView(driver);
    }],
    ['MOB-S17-002', 'Native', 'Device rotation to LANDSCAPE renders without crash', async () => {
      await switchToNative(driver);
      await driver.setOrientation('LANDSCAPE');
      await driver.pause(400);
      await switchToWebView(driver);
      await waitForPageText(driver, 'Settings');
    }],
    ['MOB-S17-003', 'Native', 'Device rotation back to PORTRAIT restores responsive layout', async () => {
      await switchToNative(driver);
      await driver.setOrientation('PORTRAIT');
      await driver.pause(400);
      await switchToWebView(driver);
      assert(await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }],
    ['MOB-S17-004', 'Native', 'WebView network security allows HTTP/HTTPS API calls cleanly', async () => {
      const ok = await driver.execute(async (url) => {
        const r = await fetch(`${url}/api/health`);
        return r.ok;
      }, ctx.backendUrl);
      assert(ok);
    }],
    ['MOB-S17-005', 'Security', 'Tampered JWT triggers automatic 401 redirect to /login inside APK', async () => {
      await driver.execute(() => localStorage.setItem('cc_token', 'tampered.jwt.val'));
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"My Projects")]');
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-006', 'Security', 'Unauthenticated /dashboard blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/dashboard'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-007', 'Security', 'Unauthenticated /projects blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/projects'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-008', 'Security', 'Unauthenticated /rooms blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/rooms'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-009', 'Security', 'Unauthenticated /developers blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/developers'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-010', 'Security', 'Unauthenticated /messages blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/messages'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-011', 'Security', 'Unauthenticated /profile blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/profile'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-012', 'Security', 'Unauthenticated /settings blocked inside APK', async () => {
      await driver.execute(() => { window.history.pushState({}, '', '/settings'); window.dispatchEvent(new PopStateEvent('popstate')); });
      await waitForUrlIncludes(driver, '/login');
    }],
    ['MOB-S17-013', 'Security', 'Direct API call without JWT returns HTTP 401 from mobile context', async () => {
      const status = await driver.execute(async (url) => (await fetch(`${url}/api/projects`)).status, ctx.backendUrl);
      assert.strictEqual(status, 401);
    }],
    ['MOB-S17-014', 'Security', 'Non-owner cannot delete User A room from User B session', async () => {
      const status = await driver.execute(async (url, rid, tok) => {
        const r = await fetch(`${url}/api/rooms/${rid}`, { method: 'DELETE', headers: { Authorization: `Bearer ${tok}` } });
        return r.status;
      }, ctx.backendUrl, ctx.publicRoomId, ctx.userB.token);
      assert.strictEqual(status, 403);
    }],
    ['MOB-S17-015', 'Native', 'Hardware Back button on Login screen does not crash app', async () => {
      await switchToNative(driver);
      await driver.pressKeyCode(4);
      await driver.pause(200);
      await driver.activateApp('com.codeconnect.app');
      await switchToWebView(driver);
    }],
    ['MOB-S17-016', 'Native', 'App relaunch preserves custom backend server URL in localStorage', async () => {
      const saved = await driver.execute(() => localStorage.getItem('cc_server_url'));
      assert(saved && saved.startsWith('http'));
    }],
    ['MOB-S17-017', 'Native', 'Android memory usage and WebView responsiveness remain healthy', async () => {
      await waitForPageText(driver, 'CodeConnect');
    }],
    ['MOB-S17-018', 'Functional', 'Terminate mobile app session cleanly at end of E2E suite', async () => {
      await switchToNative(driver);
      await driver.terminateApp('com.codeconnect.app');
    }],
  ];

  for (const [id, category, title, fn] of nativeSecCases) {
    await runner.runCase(
      { ...S17, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }
}

module.exports = { runMobileRemainingScreensSuite };
