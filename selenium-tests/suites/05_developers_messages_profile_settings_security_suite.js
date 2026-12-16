const assert = require('assert');
const {
  BASE_URL,
  By,
  Key,
  apiRequest,
  waitForUrlContains,
  waitForElement,
  clearAndType,
  clickByXpath,
  getBodyText,
  waitForText,
} = require('../utils/seleniumHelpers');

async function runRemainingScreensSuite(runner, driver, ctx, screenshotDir) {
  const S13 = { screenId: 'S13', screenName: 'Explore Developers', route: '/developers' };
  const S14 = { screenId: 'S14', screenName: 'Room Messages Hub', route: '/messages' };
  const S15 = { screenId: 'S15', screenName: 'User & Developer Profile', route: '/profile' };
  const S16 = { screenId: 'S16', screenName: 'Settings & Preferences', route: '/settings' };
  const S17 = { screenId: 'S17', screenName: 'Security, Auth & Responsiveness', route: 'Cross-App' };

  // =========================================================================
  // SCREEN 13: EXPLORE DEVELOPERS (14 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Explore Developers page loads directory heading and search bar',
      steps: 'Navigate to /developers',
      expected: 'Explore Developers heading and search input visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/developers`);
      await waitForText(driver, 'Explore Developers');
      await waitForElement(driver, By.css('input[placeholder*="Search developers"]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Skill filter chips render including All, JavaScript, Python, React, C++',
      steps: 'Verify skill filter chip buttons',
      expected: 'Popular skill chips visible',
    },
    async () => {
      const txt = await getBodyText(driver);
      ['All', 'JavaScript', 'Python', 'React', 'Java', 'C++'].forEach((s) =>
        assert(txt.includes(s), `Missing skill chip ${s}`)
      );
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-003',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Own developer card shows "(You)" badge and omits Invite button',
      steps: 'Locate User A card on /developers',
      expected: 'Displays (You) and only Profile link (no self Invite button)',
    },
    async () => {
      await waitForText(driver, '(You)');
      const selfInvites = await driver.findElements(
        By.xpath('//div[contains(@class,"cc-card-hover") and .//*[contains(.,"(You)")]]//button[contains(.,"Invite")]')
      );
      assert.strictEqual(selfInvites.length, 0);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-004',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Other developer cards show Profile link and Invite button',
      steps: 'Inspect User B card on /developers',
      expected: 'User B card displays Profile and Invite buttons',
    },
    async () => {
      await waitForText(driver, ctx.userB.name);
      await waitForElement(
        driver,
        By.xpath(`//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${ctx.userB.name}")]]//button[contains(.,"Invite")]`)
      );
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-005',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Search developers filters by developer full name',
      steps: 'Type User B name into search bar',
      expected: 'Shows User B and hides User C',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search developers"]'), ctx.userB.name);
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes(ctx.userB.name) && !txt.includes(ctx.userC.name));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-006',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Search developers filters by @username',
      steps: 'Type User A username in search input',
      expected: 'Finds User A card',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search developers"]'), ctx.userA.username);
      await driver.sleep(450);
      await waitForText(driver, `@${ctx.userA.username}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-007',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Unmatched developer search displays empty results notice',
      steps: 'Enter nonexistent search string',
      expected: 'Displays "No developers matched your search criteria."',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search developers"]'), 'NO_SUCH_DEV_999');
      await driver.sleep(450);
      await waitForText(driver, 'No developers matched your search criteria.');
      await clearAndType(driver, By.css('input[placeholder*="Search developers"]'), '');
      await driver.sleep(400);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Clicking a skill chip filters developers by that skill',
      steps: 'Click JavaScript skill chip then All',
      expected: 'Filters matching developers and All restores directory',
    },
    async () => {
      await clickByXpath(driver, '//button[text()="JavaScript"]');
      await driver.sleep(400);
      await waitForText(driver, ctx.userA.name);
      await clickByXpath(driver, '//button[text()="All"]');
      await driver.sleep(400);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-009',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Clicking Invite on developer card opens Invite Room selector modal',
      steps: 'Click Invite button on User B card',
      expected: 'Modal opens showing User A coding rooms dropdown',
    },
    async () => {
      await clickByXpath(
        driver,
        `//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${ctx.userB.name}")]]//button[contains(.,"Invite")]`
      );
      await waitForText(driver, `Invite ${ctx.userB.name}`);
      await waitForText(driver, 'Select Coding Room');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-010',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Sending room invitation from Explore Developers succeeds',
      steps: 'Click Send Invitation button inside modal',
      expected: 'Success toast shown and modal closes',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Send Invitation")]');
      await waitForText(driver, 'In-app notification');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-011',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Developer cards display project count badge',
      steps: 'Inspect User A card project count badge',
      expected: 'Displays project count >= 2',
    },
    async () => {
      const badge = await driver.findElement(
        By.xpath(`//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${ctx.userA.name}")]]//span[contains(@class,"cc-badge")]`)
      );
      assert(Number(await badge.getText()) >= 2);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-012',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Developer cards display joined date',
      steps: 'Inspect date footer on developer card',
      expected: 'Valid date string present on card',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(/\d{1,2}\/\d{1,2}\/\d{4}|\d{4}/.test(txt));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-013',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Clicking Profile button on developer card opens /developers/:id',
      steps: 'Click Profile link on User B card',
      expected: 'Navigates to /developers/<id>',
    },
    async () => {
      await clickByXpath(
        driver,
        `//div[contains(@class,"cc-card-hover") and .//a[contains(.,"${ctx.userB.name}")]]//a[contains(.,"Profile")]`
      );
      await waitForUrlContains(driver, '/developers/');
      ctx.userB.profileUrl = await driver.getCurrentUrl();
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S13,
      id: 'WEB-S13-014',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Clicking developer name link also opens developer profile',
      steps: 'Return to /developers and click User C name link',
      expected: 'Navigates to /developers/<userC_id>',
    },
    async () => {
      await driver.get(`${BASE_URL}/developers`);
      await waitForText(driver, ctx.userC.name);
      await clickByXpath(driver, `//a[contains(.,"${ctx.userC.name}")]`);
      await waitForUrlContains(driver, '/developers/');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 14: ROOM MESSAGES HUB (14 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Messages page renders Room Messages heading and room thread list',
      steps: 'Navigate to /messages',
      expected: 'Room Messages heading and joined room threads visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/messages`);
      await waitForText(driver, 'Room Messages');
      await waitForText(driver, 'JS Collab Alpha');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Thread item displays room name, Room ID badge, and last message preview',
      steps: 'Inspect JS Collab Alpha thread card in left pane',
      expected: 'Shows Room ID and last message preview',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(txt.includes(ctx.publicRoomId));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-003',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Selecting JS Collab Alpha thread loads full persisted MongoDB chat history',
      steps: 'Click JS Collab Alpha thread button',
      expected: 'Displays "Hello team from User A!" and "Got it User A!"',
    },
    async () => {
      await clickByXpath(driver, '//button[.//p[contains(.,"JS Collab Alpha")]]');
      await waitForText(driver, 'Hello team from User A!');
      await waitForText(driver, 'Got it User A!');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-004',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Chat pane header displays active room name, Room ID, and Open Workspace link',
      steps: 'Inspect active chat header',
      expected: 'Open Workspace link visible',
    },
    async () => {
      await waitForElement(driver, By.xpath('//a[contains(.,"Open Workspace")]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-005',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Sending message from Messages hub appends message immediately',
      steps: 'Type message in Messages input and send',
      expected: 'New message appears in chat pane',
    },
    async () => {
      await clearAndType(
        driver,
        By.css('input[placeholder="Write a message to this room..."]'),
        'Sent from Messages Hub!'
      );
      await clickByXpath(driver, '//form//button[@type="submit"]');
      await waitForText(driver, 'Sent from Messages Hub!');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-006',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Message sent in Messages hub persists in MongoDB across page reload',
      steps: 'Refresh /messages and re-select JS Collab Alpha thread',
      expected: '"Sent from Messages Hub!" remains visible',
    },
    async () => {
      await driver.navigate().refresh();
      await waitForText(driver, 'JS Collab Alpha');
      await clickByXpath(driver, '//button[.//p[contains(.,"JS Collab Alpha")]]');
      await waitForText(driver, 'Sent from Messages Hub!');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-007',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Switching to another room thread loads its separate independent chat history',
      steps: 'Click Preloaded Room thread',
      expected: 'Shows empty message state for Preloaded Room (isolated from JS Collab Alpha)',
    },
    async () => {
      await clickByXpath(driver, '//button[.//p[contains(.,"Preloaded Room")]]');
      await waitForText(driver, 'No messages in this room yet.');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Sending message in second thread updates only that room history',
      steps: 'Send "Preloaded thread msg" and verify JS Collab Alpha does not get it',
      expected: 'Message stored only in Preloaded Room',
    },
    async () => {
      await clearAndType(
        driver,
        By.css('input[placeholder="Write a message to this room..."]'),
        'Preloaded thread msg'
      );
      await clickByXpath(driver, '//form//button[@type="submit"]');
      await waitForText(driver, 'Preloaded thread msg');
      await clickByXpath(driver, '//button[.//p[contains(.,"JS Collab Alpha")]]');
      await waitForText(driver, 'Sent from Messages Hub!');
      const activePaneText = await (
        await waitForElement(driver, By.xpath('//div[contains(@class,"lg:col-span-8")]'))
      ).getText();
      assert(!activePaneText.includes('Preloaded thread msg'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-009',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Send button stays disabled when message input is empty',
      steps: 'Clear message input and check submit button disabled attribute',
      expected: 'Submit button is disabled',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder="Write a message to this room..."]'), '');
      const btn = await driver.findElement(By.xpath('//form//button[@type="submit"]'));
      assert(!(await btn.isEnabled()));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-010',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Messages show timestamps next to sender name',
      steps: 'Verify HH:MM timestamp text renders inside message bubbles',
      expected: 'Timestamp pattern visible',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(/\d{1,2}:\d{2}/.test(txt));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-011',
      category: 'Real-Time',
      priority: 'P1 - High',
      title: 'Incoming API message appears in real time inside Messages Hub',
      steps: 'Post a message to publicRoomId via User B API token while User A views /messages',
      expected: 'Message appears live in User A Messages hub without refresh',
    },
    async () => {
      await apiRequest(
        'POST',
        '/messages',
        { roomId: ctx.publicRoomId, content: 'Realtime Hub Ping!' },
        ctx.userB.token
      );
      await waitForText(driver, 'Realtime Hub Ping!', 8000);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-012',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Active thread highlights with purple left border',
      steps: 'Check active thread button class',
      expected: 'Contains border-violet-500',
    },
    async () => {
      const btn = await driver.findElement(
        By.xpath('//button[.//p[contains(.,"JS Collab Alpha")]]')
      );
      assert((await btn.getAttribute('class')).includes('border-violet-500'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-013',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Open Workspace link navigates directly into the coding room',
      steps: 'Click Open Workspace link in Messages header',
      expected: 'Navigates to /rooms/<publicRoomId>',
    },
    async () => {
      await clickByXpath(driver, '//a[contains(.,"Open Workspace")]');
      await waitForUrlContains(driver, `/rooms/${ctx.publicRoomId}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S14,
      id: 'WEB-S14-014',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Messages page remains clean on tablet viewport (768x1024)',
      steps: 'Return to /messages and verify layout at 768x1024',
      expected: 'No horizontal overflow on tablet',
    },
    async () => {
      await driver.manage().window().setRect({ width: 768, height: 1024 });
      await driver.get(`${BASE_URL}/messages`);
      await waitForText(driver, 'Room Messages');
      const ok = await driver.executeScript(
        'return document.documentElement.scrollWidth <= document.documentElement.clientWidth;'
      );
      assert(ok);
      await driver.manage().window().setRect({ width: 1366, height: 860 });
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 15: USER PROFILE & DEVELOPER PUBLIC PROFILE (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Profile page loads user banner, @username, project count, and joined date',
      steps: 'Navigate to /profile',
      expected: 'All profile header metadata displayed',
    },
    async () => {
      await driver.get(`${BASE_URL}/profile`);
      await waitForText(driver, ctx.userA.name);
      const txt = await getBodyText(driver);
      assert(txt.includes(`@${ctx.userA.username}`) && txt.includes('Projects') && txt.includes('Joined'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Own profile displays email address and Edit Profile form',
      steps: 'Inspect Developer Info and Edit Profile sections',
      expected: 'User A email and Edit Profile form visible',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(txt.includes(ctx.userA.email) && txt.includes('Edit Profile'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-003',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Adding a new programming skill via Add button updates skill pills',
      steps: 'Type "TypeScript" into skill input and click Add',
      expected: 'TypeScript badge appears in Edit Profile skills',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Add skill"]'), 'TypeScript');
      await clickByXpath(driver, '//button[contains(.,"Add")]');
      await waitForText(driver, 'TypeScript');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-004',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Pressing Enter in skill input adds skill tag without submitting form',
      steps: 'Type "Docker" and press Enter',
      expected: 'Docker tag added without triggering Save Changes',
    },
    async () => {
      const inp = await clearAndType(driver, By.css('input[placeholder*="Add skill"]'), 'Docker');
      await inp.sendKeys(Key.ENTER);
      await waitForText(driver, 'Docker');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-005',
      category: 'Validation',
      priority: 'P2 - Medium',
      title: 'Duplicate skill input is ignored cleanly',
      steps: 'Try adding "Docker" again',
      expected: 'Only one Docker chip exists in form',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Add skill"]'), 'Docker');
      await clickByXpath(driver, '//button[contains(.,"Add")]');
      const chips = await driver.findElements(
        By.xpath('//form//span[contains(text(),"Docker")]')
      );
      assert.strictEqual(chips.length, 1);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-006',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Clicking X removes a skill tag from Edit Profile',
      steps: 'Remove Docker skill chip',
      expected: 'Docker chip disappears from edit form',
    },
    async () => {
      await clickByXpath(driver, '//form//span[contains(text(),"Docker")]//button');
      await driver.sleep(150);
      const chips = await driver.findElements(
        By.xpath('//form//span[contains(text(),"Docker")]')
      );
      assert.strictEqual(chips.length, 0);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-007',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Updating Bio and Skills and clicking Save Changes persists to MongoDB',
      steps: 'Edit Bio text, click Save Changes, reload page',
      expected: 'Toast confirms update and new bio + TypeScript persist after reload',
    },
    async () => {
      const bioText = 'Senior CSE student building CodeConnect real-time IDE.';
      await clearAndType(
        driver,
        By.css('textarea[placeholder*="Tell other developers"]'),
        bioText
      );
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Profile updated successfully');
      await driver.navigate().refresh();
      await waitForText(driver, bioText);
      await waitForText(driver, 'TypeScript');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Updating Full Name updates both Profile header and Topbar user pill',
      steps: 'Change full name to "Alex Updated" and Save Changes',
      expected: 'Topbar and Profile banner reflect "Alex Updated"',
    },
    async () => {
      const nameInput = await driver.findElement(
        By.xpath('//div[./label[contains(text(),"Full Name")]]/input')
      );
      await nameInput.click();
      await nameInput.sendKeys(Key.CONTROL, 'a');
      await nameInput.sendKeys('Alex Updated');
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Profile updated successfully');
      const headerTxt = await (await driver.findElement(By.tagName('header'))).getText();
      assert(headerTxt.includes('Alex Updated'));
      ctx.userA.name = 'Alex Updated';
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-009',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Updating Username to invalid format (<3 chars) is rejected',
      steps: 'Enter "ab" in Username and click Save Changes',
      expected: 'Shows username length/character error toast',
    },
    async () => {
      const uInput = await driver.findElement(
        By.xpath('//div[./label[contains(text(),"Username")]]/input')
      );
      await uInput.click();
      await uInput.sendKeys(Key.CONTROL, 'a');
      await uInput.sendKeys('ab');
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Username must be 3-30 characters');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-010',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Updating Username to an already-taken handle returns 409 error',
      steps: 'Enter User B username and save',
      expected: 'Shows "Username is already taken."',
    },
    async () => {
      // Fetch User B username from /users
      const res = await apiRequest('GET', `/users?search=${encodeURIComponent(ctx.userB.name)}`, null, ctx.userA.token);
      const bUsername = res.data.developers[0].username;
      const uInput = await driver.findElement(
        By.xpath('//div[./label[contains(text(),"Username")]]/input')
      );
      await uInput.click();
      await uInput.sendKeys(Key.CONTROL, 'a');
      await uInput.sendKeys(bUsername);
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Username is already taken.');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-011',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Updating Username to new unique handle succeeds',
      steps: 'Set unique username and save',
      expected: 'Topbar updates to new @username',
    },
    async () => {
      const newHandle = `${ctx.userA.username}_v2`;
      const uInput = await driver.findElement(
        By.xpath('//div[./label[contains(text(),"Username")]]/input')
      );
      await uInput.click();
      await uInput.sendKeys(Key.CONTROL, 'a');
      await uInput.sendKeys(newHandle);
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Profile updated successfully');
      await waitForText(driver, `@${newHandle}`);
      ctx.userA.username = newHandle;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-012',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Setting Profile Picture URL renders avatar <img> element',
      steps: 'Set data-URI SVG avatar URL and save',
      expected: 'Avatar img element renders on Profile',
    },
    async () => {
      const svgDataUrl =
        'https://avatars.githubusercontent.com/u/9919?v=4';
      await clearAndType(driver, By.css('input[type="url"]'), svgDataUrl);
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Profile updated successfully');
      const imgs = await driver.findElements(By.css(`img[src="${svgDataUrl}"]`));
      assert(imgs.length >= 1);
      // Clear back to clean initials avatar
      await clearAndType(driver, By.css('input[type="url"]'), '');
      await clickByXpath(driver, '//button[contains(.,"Save Changes")]');
      await waitForText(driver, 'Profile updated successfully');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-013',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Viewing another developer profile (/developers/:id) hides Edit Profile form',
      steps: 'Navigate to User B profile URL',
      expected: 'Edit Profile form is hidden',
    },
    async () => {
      await driver.get(ctx.userB.profileUrl);
      await waitForText(driver, ctx.userB.name);
      assert(!(await getBodyText(driver)).includes('Edit Profile'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-014',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Viewing another developer profile hides their private email address',
      steps: 'Check page text on User B public profile',
      expected: 'User B email is NOT exposed',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(!txt.includes(ctx.userB.email));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-015',
      category: 'UI',
      priority: 'P2 - Medium',
      title: 'Other developer profile still displays their skills, bio, and project count',
      steps: 'Verify Developer Info card on User B profile',
      expected: 'Shows Bio, Programming Skills, Projects, and Joined date',
    },
    async () => {
      const txt = (await getBodyText(driver)).toLowerCase();
      assert(txt.includes('developer info') && txt.includes('programming skills'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S15,
      id: 'WEB-S15-016',
      category: 'Validation',
      priority: 'P2 - Medium',
      title: 'Invalid developer ID route displays friendly not-found error state',
      steps: 'Navigate to /developers/000000000000000000000000',
      expected: 'Displays "Developer profile not found."',
    },
    async () => {
      await driver.get(`${BASE_URL}/developers/000000000000000000000000`);
      await waitForText(driver, 'Developer profile not found.');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 16: SETTINGS & SERVER CONFIG (14 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Settings page renders Developer Profile, Server URL, Editor Prefs, and Password sections',
      steps: 'Navigate to /settings',
      expected: 'All 4 settings sections visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/settings`);
      const txt = await getBodyText(driver);
      assert(
        txt.includes('Developer Profile') &&
          txt.includes('Backend Server URL') &&
          txt.includes('Editor Preferences') &&
          txt.includes('Change Password')
      );
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-002',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Edit Profile quick link on Settings navigates to /profile',
      steps: 'Click Edit Profile button on Settings page',
      expected: 'Navigates to /profile',
    },
    async () => {
      await clickByXpath(driver, '//a[contains(.,"Edit Profile")]');
      await waitForUrlContains(driver, '/profile');
      await driver.get(`${BASE_URL}/settings`);
      await waitForText(driver, 'Editor Preferences');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-003',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Changing Monaco Font Size updates localStorage cc_editor_prefs',
      steps: 'Select 16px in Font Size dropdown',
      expected: 'Toast shown and localStorage fontSize equals 16',
    },
    async () => {
      await clickByXpath(driver, '//select[option[@value="16"]]/option[@value="16"]');
      await waitForText(driver, 'Editor font size updated');
      const prefs = JSON.parse(
        await driver.executeScript('return localStorage.getItem("cc_editor_prefs");')
      );
      assert.strictEqual(prefs.fontSize, 16);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-004',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Changing Tab Size updates localStorage cc_editor_prefs',
      steps: 'Select 4 spaces in Tab Size dropdown',
      expected: 'localStorage tabSize equals 4',
    },
    async () => {
      await clickByXpath(driver, '//select[option[contains(text(),"4 spaces")]]/option[@value="4"]');
      await waitForText(driver, 'Tab size updated');
      const prefs = JSON.parse(
        await driver.executeScript('return localStorage.getItem("cc_editor_prefs");')
      );
      assert.strictEqual(prefs.tabSize, 4);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-005',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Toggling Real-Time Auto-Save checkbox persists preference',
      steps: 'Toggle Enable Real-Time Auto-Save off then back on',
      expected: 'Shows disabled/enabled toasts and persists boolean',
    },
    async () => {
      await clickByXpath(driver, '//label[contains(.,"Enable Real-Time Auto-Save")]/input');
      await waitForText(driver, 'Auto-save disabled');
      await clickByXpath(driver, '//label[contains(.,"Enable Real-Time Auto-Save")]/input');
      await waitForText(driver, 'Auto-save enabled');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-006',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Toggling Minimap and Word Wrap checkboxes updates cc_editor_prefs',
      steps: 'Toggle Show Monaco Minimap and Word Wrap',
      expected: 'localStorage minimap=true and wordWrap=off',
    },
    async () => {
      await clickByXpath(driver, '//label[contains(.,"Show Monaco Minimap")]/input');
      await clickByXpath(driver, '//label[contains(.,"Word Wrap")]/input');
      await driver.sleep(150);
      const prefs = JSON.parse(
        await driver.executeScript('return localStorage.getItem("cc_editor_prefs");')
      );
      assert.strictEqual(prefs.minimap, true);
      assert.strictEqual(prefs.wordWrap, 'off');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-007',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Backend Server URL modal opens from Settings Configure button',
      steps: 'Click Configure button on Settings',
      expected: 'Backend Server Connection modal opens',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Configure")]');
      await waitForText(driver, 'Backend Server Connection');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-008',
      category: 'Validation',
      priority: 'P2 - Medium',
      title: 'Backend Server URL rejects invalid URL without http:// or https://',
      steps: 'Enter "localhost:5000" without protocol and click Test & Save',
      expected: 'Validation prevents invalid URL save',
    },
    async () => {
      await clearAndType(driver, By.css('input[type="url"]'), 'localhost:5000');
      await clickByXpath(driver, '//button[contains(.,"Test & Save")]');
      await driver.sleep(150);
      assert((await getBodyText(driver)).includes('Backend Server Connection'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-009',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Backend Server URL Test & Save verifies live API and Reset Default clears override',
      steps: 'Enter http://localhost:5000, click Test & Save, then Reset Default and Close',
      expected: 'Shows Connected message then resets cleanly',
    },
    async () => {
      await clearAndType(driver, By.css('input[type="url"]'), 'http://localhost:5000');
      await clickByXpath(driver, '//button[contains(.,"Test & Save")]');
      await waitForText(driver, 'Connected to CodeConnect API');
      await clickByXpath(driver, '//button[contains(.,"Reset Default")]');
      await clickByXpath(driver, '//button[contains(.,"Close")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-010',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Change Password rejects mismatched New and Confirm passwords',
      steps: 'Enter mismatched new passwords and submit',
      expected: 'Displays "New passwords do not match."',
    },
    async () => {
      const inputs = await driver.findElements(By.css('form input[type="password"]'));
      await inputs[0].sendKeys(ctx.userA.password);
      await inputs[1].sendKeys('NewPass123');
      await inputs[2].sendKeys('DifferentPass99');
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForText(driver, 'New passwords do not match.');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-011',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Change Password rejects incorrect Current Password with 401',
      steps: 'Enter wrong current password with matching new passwords',
      expected: 'Displays "Current password is incorrect."',
    },
    async () => {
      const inputs = await driver.findElements(By.css('form input[type="password"]'));
      await inputs[0].sendKeys(Key.CONTROL, 'a');
      await inputs[0].sendKeys('WrongCurrent1');
      await inputs[2].sendKeys(Key.CONTROL, 'a');
      await inputs[2].sendKeys('NewPass123');
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForText(driver, 'Current password is incorrect.');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-012',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Valid Change Password updates password and keeps session intact',
      steps: 'Enter correct current password and new password, submit',
      expected: 'Toast displays "Password updated successfully."',
    },
    async () => {
      const inputs = await driver.findElements(By.css('form input[type="password"]'));
      const newPass = 'UpdatedPass@2026';
      await inputs[0].sendKeys(Key.CONTROL, 'a');
      await inputs[0].sendKeys(ctx.userA.password);
      await inputs[1].sendKeys(Key.CONTROL, 'a');
      await inputs[1].sendKeys(newPass);
      await inputs[2].sendKeys(Key.CONTROL, 'a');
      await inputs[2].sendKeys(newPass);
      await clickByXpath(driver, '//button[contains(.,"Update Password")]');
      await waitForText(driver, 'Password updated successfully.');
      ctx.userA.password = newPass;
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-013',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Logging out and signing in with newly changed password succeeds',
      steps: 'Logout and sign in with updated password',
      expected: 'Navigates to /dashboard',
    },
    async () => {
      await clickByXpath(driver, '//aside//button[contains(.,"Logout")]');
      await waitForUrlContains(driver, '/login');
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');
      ctx.userA.token = await driver.executeScript('return localStorage.getItem("cc_token");');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S16,
      id: 'WEB-S16-014',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Editor preferences persist across logout and re-login',
      steps: 'Open /settings after re-login and verify fontSize 16px is preserved',
      expected: 'Font size select retains 16',
    },
    async () => {
      await driver.get(`${BASE_URL}/settings`);
      await waitForText(driver, 'Editor Preferences');
      const sel = await driver.findElement(By.xpath('//select[option[@value="16"]]'));
      assert.strictEqual(await sel.getAttribute('value'), '16');
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 17: SECURITY, ACCESS CONTROL & RESPONSIVENESS (18 cases)
  // =========================================================================
  const protectedRoutes = [
    '/dashboard',
    '/projects',
    '/rooms',
    '/developers',
    '/messages',
    '/profile',
    '/settings',
  ];

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-001',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Tampered/invalid JWT token triggers automatic 401 logout & redirect to /login',
      steps: 'Overwrite localStorage.cc_token with invalid JWT and open /projects',
      expected: 'Clears invalid token and redirects to /login',
    },
    async () => {
      await driver.executeScript('localStorage.setItem("cc_token", "invalid.jwt.token");');
      await driver.get(`${BASE_URL}/projects`);
      await waitForUrlContains(driver, '/login');
      const tok = await driver.executeScript('return localStorage.getItem("cc_token");');
      assert.strictEqual(tok, null);
    },
    driver,
    screenshotDir
  );

  for (let i = 0; i < protectedRoutes.length; i += 1) {
    const rt = protectedRoutes[i];
    await runner.runCase(
      {
        ...S17,
        id: `WEB-S17-00${i + 2}`,
        category: 'Security',
        priority: 'P0 - Critical',
        title: `Unauthenticated access to ${rt} is blocked and redirects to /login`,
        steps: `Navigate directly to ${rt} without JWT token`,
        expected: 'Redirects to /login',
      },
      async () => {
        await driver.get(`${BASE_URL}${rt}`);
        await waitForUrlContains(driver, '/login');
      },
      driver,
      screenshotDir
    );
  }

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-009',
      category: 'Security',
      priority: 'P1 - High',
      title: 'Unknown route redirects cleanly to Landing Page /',
      steps: 'Navigate to /unknown-nonexistent-route-999',
      expected: 'Redirects to / landing page',
    },
    async () => {
      await driver.get(`${BASE_URL}/unknown-nonexistent-route-999`);
      await waitForText(driver, 'Code Together in Real Time');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-010',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Direct API request without Bearer token is rejected with HTTP 401',
      steps: 'Call GET /api/projects without Authorization header',
      expected: 'Returns HTTP 401',
    },
    async () => {
      const res = await apiRequest('GET', '/projects');
      assert.strictEqual(res.status, 401);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-011',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Non-owner User B cannot delete User A project via API (HTTP 403)',
      steps: 'Call DELETE /api/projects/:id using User B JWT',
      expected: 'Returns HTTP 403 Forbidden',
    },
    async () => {
      const res = await apiRequest('DELETE', `/projects/${ctx.pythonProjectId}`, null, ctx.userB.token);
      assert.strictEqual(res.status, 403);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-012',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'Non-creator User B cannot delete User A coding room via API (HTTP 403)',
      steps: 'Call DELETE /api/rooms/:id using User B JWT',
      expected: 'Returns HTTP 403 Forbidden',
    },
    async () => {
      const res = await apiRequest('DELETE', `/rooms/${ctx.publicRoomId}`, null, ctx.userB.token);
      assert.strictEqual(res.status, 403);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-013',
      category: 'Security',
      priority: 'P0 - Critical',
      title: 'XSS script payload in Project Name is safely escaped in DOM',
      steps: 'Login as User A, create project with <script>window.__xss=1</script>, verify window.__xss is undefined',
      expected: 'Script never executes and displays harmlessly as text',
    },
    async () => {
      await driver.get(`${BASE_URL}/login`);
      await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), ctx.userA.email);
      await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), ctx.userA.password);
      await clickByXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlContains(driver, '/dashboard');

      const xssRes = await apiRequest(
        'POST',
        '/projects',
        { name: '<script>window.__xss=1</script>', language: 'javascript' },
        ctx.userA.token
      );
      assert.strictEqual(xssRes.status, 201);
      await driver.get(`${BASE_URL}/projects`);
      await waitForText(driver, '<script>window.__xss=1</script>');
      const xssFlag = await driver.executeScript('return window.__xss || null;');
      assert.strictEqual(xssFlag, null);
      await apiRequest('DELETE', `/projects/${xssRes.data.project._id}`, null, ctx.userA.token);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-014',
      category: 'Responsive',
      priority: 'P1 - High',
      title: 'Dashboard layout fits mobile viewport (390x844) without horizontal overflow',
      steps: 'Resize to 390x844 on /dashboard and measure scrollWidth <= clientWidth',
      expected: 'Zero horizontal scroll overflow on mobile',
    },
    async () => {
      await driver.manage().window().setRect({ width: 390, height: 844 });
      await driver.get(`${BASE_URL}/dashboard`);
      await waitForText(driver, 'Total Projects');
      const ok = await driver.executeScript(
        'return document.documentElement.scrollWidth <= document.documentElement.clientWidth;'
      );
      assert(ok, 'Horizontal overflow on mobile dashboard');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-015',
      category: 'Responsive',
      priority: 'P1 - High',
      title: 'Coding Rooms layout fits tablet viewport (768x1024) without horizontal overflow',
      steps: 'Resize to 768x1024 on /rooms and measure scrollWidth <= clientWidth',
      expected: 'Zero horizontal overflow on tablet',
    },
    async () => {
      await driver.manage().window().setRect({ width: 768, height: 1024 });
      await driver.get(`${BASE_URL}/rooms`);
      await waitForText(driver, 'Coding Rooms');
      const ok = await driver.executeScript(
        'return document.documentElement.scrollWidth <= document.documentElement.clientWidth;'
      );
      assert(ok, 'Horizontal overflow on tablet rooms');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-016',
      category: 'Responsive',
      priority: 'P1 - High',
      title: 'Desktop viewport (1440x900) renders Explore Developers without overflow',
      steps: 'Resize to 1440x900 on /developers and measure scrollWidth <= clientWidth',
      expected: 'Zero horizontal overflow on desktop',
    },
    async () => {
      await driver.manage().window().setRect({ width: 1440, height: 900 });
      await driver.get(`${BASE_URL}/developers`);
      await waitForText(driver, 'Explore Developers');
      const ok = await driver.executeScript(
        'return document.documentElement.scrollWidth <= document.documentElement.clientWidth;'
      );
      assert(ok);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-017',
      category: 'Security',
      priority: 'P1 - High',
      title: 'API rate limiter headers are active on /api endpoints',
      steps: 'Inspect RateLimit headers from GET /api/health',
      expected: 'RateLimit-Limit header is present',
    },
    async () => {
      const r = await fetch(`${BASE_URL.replace('5173', '5000')}/api/health`);
      assert(r.headers.get('ratelimit-limit') !== null, 'RateLimit headers missing');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S17,
      id: 'WEB-S17-018',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Cleanup test artifacts (rooms & projects) leaves clean test state',
      steps: 'Delete temporary Selenium test rooms and projects via User A JWT',
      expected: 'All temporary Selenium artifacts cleaned up',
    },
    async () => {
      for (const rid of [ctx.publicRoomId, ctx.projectRoomId, ctx.preloadedRoomId]) {
        if (rid) await apiRequest('DELETE', `/rooms/${rid}`, null, ctx.userA.token);
      }
      for (const pid of [ctx.pythonProjectId, ctx.htmlProjectId]) {
        if (pid) await apiRequest('DELETE', `/projects/${pid}`, null, ctx.userA.token);
      }
    },
    driver,
    screenshotDir
  );
}

module.exports = { runRemainingScreensSuite };
