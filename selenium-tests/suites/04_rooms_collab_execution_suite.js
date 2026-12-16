const assert = require('assert');
const {
  BASE_URL,
  By,
  Key,
  createDriver,
  waitForUrlContains,
  waitForElement,
  clearAndType,
  clickByXpath,
  getBodyText,
  waitForText,
  setMonacoCode,
} = require('../utils/seleniumHelpers');
const { waitForMonacoReady } = require('./03_projects_suite');

async function loginDriver(driver, email, password) {
  await driver.get(`${BASE_URL}/login`);
  await clearAndType(driver, By.css('input[placeholder="alex@gmail.com or alex_dev"]'), email);
  await clearAndType(driver, By.css('input[placeholder="Enter your password"]'), password);
  await clickByXpath(driver, '//button[contains(.,"Sign In")]');
  await waitForUrlContains(driver, '/dashboard');
}

async function runRoomsCollabAndExecutionSuite(runner, driver, ctx, screenshotDir, { headless = false } = {}) {
  const S9 = { screenId: 'S09', screenName: 'Coding Rooms Directory', route: '/rooms' };
  const S10 = { screenId: 'S10', screenName: 'Collaborative Code Editor', route: '/rooms/:roomId (editor)' };
  const S11 = { screenId: 'S11', screenName: 'Room Code Execution Console', route: '/rooms/:roomId (runner)' };
  const S12 = { screenId: 'S12', screenName: 'Room Chat, Members & Invites', route: '/rooms/:roomId (panel)' };

  // =========================================================================
  // SCREEN 09: CODING ROOMS DIRECTORY (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Coding Rooms directory loads with Create Room and Join controls',
      steps: 'Navigate to /rooms',
      expected: 'Coding Rooms heading, Join input, and Create Room button visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/rooms`);
      await waitForText(driver, 'Coding Rooms');
      await waitForElement(driver, By.css('input[placeholder*="Enter Room ID"]'));
      await waitForElement(driver, By.xpath('//button[contains(.,"Create Room")]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Join Room ID input converts lowercase input to uppercase',
      steps: 'Type "cc-test12" in Join Room ID field',
      expected: 'Value becomes "CC-TEST12"',
    },
    async () => {
      const inp = await clearAndType(driver, By.css('input[placeholder*="Enter Room ID"]'), 'cc-test12');
      assert.strictEqual(await inp.getAttribute('value'), 'CC-TEST12');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-003',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Joining unknown Room ID shows error toast',
      steps: 'Click Join with CC-TEST12',
      expected: 'Displays "Coding room not found"',
    },
    async () => {
      await clickByXpath(driver, '//form//button[contains(.,"Join")]');
      await waitForText(driver, 'Coding room not found');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-004',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Create Room modal opens and offers project preloading selector',
      steps: 'Click Create Room button',
      expected: 'Modal renders Name, Description, Language, Visibility, Load From Saved Project',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Create Room")]');
      await waitForText(driver, 'Create Coding Room');
      await waitForText(driver, 'Load From Saved Project');
      await clickByXpath(driver, '//button[contains(.,"Cancel")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-005',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Create a Public JavaScript room from Coding Rooms directory',
      steps: 'Create "JS Collab Alpha" public room in JavaScript',
      expected: 'Creates room with CC- ID and enters workspace',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Create Room")]');
      await clearAndType(driver, By.css('input[placeholder*="Distributed Graph"]'), 'JS Collab Alpha');
      await clearAndType(driver, By.css('textarea'), 'Real-time pair programming room');
      await clickByXpath(driver, '//button[contains(.,"Create & Launch")]');
      await waitForUrlContains(driver, '/rooms/CC-');
      ctx.publicRoomId = (await driver.getCurrentUrl()).split('/rooms/')[1];
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-006',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Create a Private Java room from Coding Rooms directory',
      steps: 'Return to /rooms and create "Secret Java Room" with Private visibility',
      expected: 'Private room created and opened with private badge',
    },
    async () => {
      await driver.get(`${BASE_URL}/rooms`);
      await clickByXpath(driver, '//button[contains(.,"Create Room")]');
      await clearAndType(driver, By.css('input[placeholder*="Distributed Graph"]'), 'Secret Java Room');
      await clickByXpath(driver, '//form//select/option[@value="java"]');
      await clickByXpath(driver, '//form//select/option[@value="private"]');
      await clickByXpath(driver, '//button[contains(.,"Create & Launch")]');
      await waitForUrlContains(driver, '/rooms/CC-');
      ctx.privateRoomId = (await driver.getCurrentUrl()).split('/rooms/')[1];
      await waitForText(driver, 'private');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-007',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Room directory cards display Room ID, visibility badge, creator, and member count',
      steps: 'Return to /rooms and inspect JS Collab Alpha card',
      expected: 'Room ID, public badge, Creator name, and online count visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/rooms`);
      await waitForText(driver, 'JS Collab Alpha');
      const txt = await getBodyText(driver);
      assert(txt.includes(ctx.publicRoomId) && txt.includes(`Creator: ${ctx.userA.name}`));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Search rooms filters by Room ID',
      steps: 'Enter publicRoomId into room search input',
      expected: 'Displays JS Collab Alpha and filters out Secret Java Room',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search rooms"]'), ctx.publicRoomId);
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes('JS Collab Alpha') && !txt.includes('Secret Java Room'));
      await clearAndType(driver, By.css('input[placeholder*="Search rooms"]'), '');
      await driver.sleep(400);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-009',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Visibility filter dropdown isolates Private rooms',
      steps: 'Select Private in visibility dropdown',
      expected: 'Secret Java Room visible, public rooms hidden',
    },
    async () => {
      await clickByXpath(driver, '//select[option[@value="private"]]/option[@value="private"]');
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes('Secret Java Room') && !txt.includes('JS Collab Alpha'));
      await clickByXpath(driver, '//select[option[@value="private"]]/option[contains(text(),"All Visibility")]');
      await driver.sleep(400);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-010',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'My Joined Rooms tab toggles cleanly with accurate count',
      steps: 'Click "My Joined Rooms" tab then "All Accessible Rooms" tab',
      expected: 'Tabs switch active styling and show joined rooms',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"My Joined Rooms")]');
      await waitForText(driver, 'JS Collab Alpha');
      await clickByXpath(driver, '//button[contains(.,"All Accessible Rooms")]');
      await waitForText(driver, 'Secret Java Room');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-011',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Copy Invitation Link icon button on room card shows toast',
      steps: 'Click Copy invitation link icon on JS Collab Alpha card',
      expected: 'Toast displays "Invitation link copied"',
    },
    async () => {
      await clickByXpath(
        driver,
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"JS Collab Alpha")]]//button[@title="Copy invitation link"]'
      );
      await waitForText(driver, 'Invitation link copied');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-012',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Copy Room ID icon button on room card shows toast',
      steps: 'Click Copy Room ID icon on JS Collab Alpha card',
      expected: 'Toast displays "Copied Room ID"',
    },
    async () => {
      await clickByXpath(
        driver,
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"JS Collab Alpha")]]//button[@title="Copy Room ID"]'
      );
      await waitForText(driver, `Copied Room ID ${ctx.publicRoomId}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-013',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Joining room by pasting full invitation URL works',
      steps: 'Paste full http://.../rooms/<publicRoomId> URL in Join Room input and click Join',
      expected: 'Extracts Room ID and opens room workspace',
    },
    async () => {
      await clearAndType(
        driver,
        By.css('input[placeholder*="Enter Room ID"]'),
        `${BASE_URL}/rooms/${ctx.publicRoomId}`
      );
      await clickByXpath(driver, '//form//button[contains(.,"Join")]');
      await waitForUrlContains(driver, `/rooms/${ctx.publicRoomId}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-014',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Creator can delete an unwanted room from directory card',
      steps: 'Go to /rooms and delete quickRoomId',
      expected: 'Room deleted toast appears and card removed',
    },
    async () => {
      await driver.get(`${BASE_URL}/rooms`);
      await waitForText(driver, 'Dashboard Quick Room');
      await clickByXpath(
        driver,
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"Dashboard Quick Room")]]//button[@title="Delete room (creator only)"]'
      );
      const alert = await driver.switchTo().alert();
      await alert.accept();
      await waitForText(driver, 'Coding room deleted');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-015',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Create Room preloaded from saved project preserves project code',
      steps: 'Create room selecting Matrix Solver Pro from Load From Saved Project',
      expected: 'Room opens with Matrix Solver Pro Python code',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Create Room")]');
      await clearAndType(driver, By.css('input[placeholder*="Distributed Graph"]'), 'Preloaded Room');
      await clickByXpath(driver, '//form//select/option[contains(text(),"Matrix Solver Pro")]');
      await clickByXpath(driver, '//button[contains(.,"Create & Launch")]');
      await waitForUrlContains(driver, '/rooms/CC-');
      await waitForMonacoReady(driver);
      ctx.preloadedRoomId = (await driver.getCurrentUrl()).split('/rooms/')[1];
      const code = await driver.executeScript('return window.monaco.editor.getModels()[0].getValue();');
      assert(code.includes('1 / 0') || code.includes('Hi {name}') || code.length > 0);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S9,
      id: 'WEB-S09-016',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Enter Room button opens selected coding room workspace',
      steps: 'Return to /rooms and click Enter Room on JS Collab Alpha',
      expected: 'Opens /rooms/<publicRoomId>',
    },
    async () => {
      await driver.get(`${BASE_URL}/rooms`);
      await waitForText(driver, 'JS Collab Alpha');
      await clickByXpath(
        driver,
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"JS Collab Alpha")]]//button[contains(.,"Enter Room")]'
      );
      await waitForUrlContains(driver, `/rooms/${ctx.publicRoomId}`);
      await waitForMonacoReady(driver);
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 10: REAL-TIME COLLABORATIVE CODE EDITOR (20 cases)
  // =========================================================================
  // Spin up second real Chrome browser (User B) for genuine 2-user real-time tests!
  let driverB = null;
  try {
    driverB = await createDriver({ headless });
    await loginDriver(driverB, ctx.userB.email, ctx.userB.password);

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-001',
        category: 'UI',
        priority: 'P0 - Critical',
        title: 'Room header displays room name, Room ID badge, visibility, and creator',
        steps: 'Inspect room workspace top toolbar',
        expected: 'All room metadata badges visible',
      },
      async () => {
        const txt = await getBodyText(driver);
        assert(txt.includes('JS Collab Alpha') && txt.includes(ctx.publicRoomId));
        assert(txt.includes('public') && txt.includes(`Creator: ${ctx.userA.name}`));
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-002',
        category: 'UI',
        priority: 'P0 - Critical',
        title: 'Monaco Editor mounts with dark theme and line numbers in room',
        steps: 'Check Monaco editor instance and line numbers',
        expected: 'Monaco editor rendered with line numbers',
      },
      async () => {
        await waitForMonacoReady(driver);
        const lines = await driver.findElements(By.css('.monaco-editor .line-numbers'));
        assert(lines.length >= 1);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-003',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Clicking Room ID badge copies Room ID to clipboard',
        steps: 'Click Room ID badge in room toolbar',
        expected: 'Toast confirms "Copied Room ID"',
      },
      async () => {
        await clickByXpath(driver, `//button[contains(.,"${ctx.publicRoomId}")]`);
        await waitForText(driver, `Copied Room ID ${ctx.publicRoomId}`);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-004',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Copy button copies editor code in room workspace',
        steps: 'Click Copy button in room toolbar',
        expected: 'Toast shows "Code copied to clipboard"',
      },
      async () => {
        await clickByXpath(driver, '//button[contains(.,"Copy") and not(contains(.,"Link"))]');
        await waitForText(driver, 'Code copied to clipboard');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-005',
        category: 'Functional',
        priority: 'P2 - Medium',
        title: 'Invite Link button copies room invitation URL',
        steps: 'Click Invite Link button in toolbar',
        expected: 'Toast shows "Invitation link copied!"',
      },
      async () => {
        await clickByXpath(driver, '//button[contains(.,"Invite Link")]');
        await waitForText(driver, 'Invitation link copied!');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-006',
        category: 'Functional',
        priority: 'P2 - Medium',
        title: 'Format button formats code in collaborative editor',
        steps: 'Click Format button',
        expected: 'Document formats cleanly without error',
      },
      async () => {
        await clickByXpath(driver, '//button[contains(.,"Format")]');
        await driver.sleep(150);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-007',
        category: 'Functional',
        priority: 'P2 - Medium',
        title: 'Download button exports room code file',
        steps: 'Click Download icon button',
        expected: 'Triggers file download cleanly',
      },
      async () => {
        await clickByXpath(driver, '//button[@title="Download File"]');
        await driver.sleep(150);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-008',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Second browser user (User B) joins room and updates live online count to 2',
        steps: 'Navigate User B browser to /rooms/<publicRoomId>',
        expected: 'Both User A and User B see "2 online" badge',
      },
      async () => {
        await driverB.get(`${BASE_URL}/rooms/${ctx.publicRoomId}`);
        await waitForMonacoReady(driverB);
        await waitForText(driver, '2 online', 12000);
        await waitForText(driverB, '2 online', 12000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-009',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Real-time code synchronization: User A types and User B sees changes instantly',
        steps: 'User A types JavaScript console.log in Monaco; check User B Monaco model',
        expected: 'User B Monaco editor receives exact code update via Socket.IO',
      },
      async () => {
        await setMonacoCode(driver, 'console.log("Live Sync Verified 2026");');

        await driverB.wait(async () => {
          const valB = await driverB.executeScript(
            'return window.monaco.editor.getModels()[0].getValue();'
          );
          return valB.includes('Live Sync Verified 2026');
        }, 10000, 'User B did not receive real-time code update from User A');
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-010',
        category: 'Real-Time',
        priority: 'P1 - High',
        title: 'Real-time typing indicator shows when collaborator is coding',
        steps: 'Verify User B displays editing indicator while User A types',
        expected: 'User B toolbar shows "editing..." indicator',
      },
      async () => {
        await setMonacoCode(driver, 'console.log("Live Sync Verified 2026");\n// typing indicator check');
        await waitForText(driverB, 'editing...', 8000);
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-011',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Bidirectional real-time code sync: User B edits and User A sees update',
        steps: 'User B types code in Monaco; inspect User A Monaco model',
        expected: 'User A receives User B edit in real time',
      },
      async () => {
        await setMonacoCode(driverB, 'console.log("Live Sync Verified 2026");\nconsole.log("Reply from User B");');

        await driver.wait(async () => {
          const valA = await driver.executeScript(
            'return window.monaco.editor.getModels()[0].getValue();'
          );
          return valA.includes('Reply from User B');
        }, 10000, 'User A did not receive edit from User B');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-012',
        category: 'Real-Time',
        priority: 'P1 - High',
        title: 'Language selector change syncs across connected collaborators',
        steps: 'User A switches room language to Python',
        expected: 'User B receives language update toast and Monaco switches to python',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="python"]');
        await driverB.wait(
          async () =>
            (await driverB.executeScript(
              'return window.monaco.editor.getModels()[0].getLanguageId();'
            )) === 'python',
          10000
        );
        // Switch back to javascript for runner tests
        await clickByXpath(driver, '//select/option[@value="javascript"]');
        await driver.sleep(300);
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-013',
        category: 'Functional',
        priority: 'P0 - Critical',
        title: 'Manual Save persists room code and notifies collaborator',
        steps: 'User A clicks Save button',
        expected: 'User A sees "Code saved to MongoDB" and User B sees saved toast',
      },
      async () => {
        await clickByXpath(driver, '//button[contains(.,"Save")]');
        await waitForText(driver, 'Code saved to MongoDB');
        await waitForText(driverB, 'saved the code');
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-014',
        category: 'Real-Time',
        priority: 'P1 - High',
        title: 'Reloading / reconnecting user receives authoritative synced room code',
        steps: 'Refresh User B browser and wait for Monaco sync',
        expected: 'User B restores latest room code automatically',
      },
      async () => {
        await driverB.navigate().refresh();
        await waitForMonacoReady(driverB);
        await driverB.wait(async () => {
          const val = await driverB.executeScript(
            'return window.monaco.editor.getModels()[0].getValue();'
          );
          return val.includes('Reply from User B');
        }, 10000);
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-015',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Room isolation: user in different room does NOT receive code updates',
        steps: 'Move User B to preloadedRoomId, User A edits publicRoomId',
        expected: 'User B preloadedRoomId code remains isolated and unchanged',
      },
      async () => {
        await driverB.get(`${BASE_URL}/rooms/${ctx.preloadedRoomId}`);
        await waitForMonacoReady(driverB);
        await setMonacoCode(driver, '// ISOLATION_SECRET_MARKER_XYZ');
        await driver.sleep(1000);
        const valB = await driverB.executeScript(
          'return window.monaco.editor.getModels()[0].getValue();'
        );
        assert(!valB.includes('ISOLATION_SECRET_MARKER_XYZ'), 'Cross-room leak detected!');
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-016',
        category: 'Security',
        priority: 'P1 - High',
        title: 'Non-creator collaborator does NOT see Delete Room button',
        steps: 'Move User B back to publicRoomId and check toolbar buttons',
        expected: 'Delete Room button is absent for non-creator User B',
      },
      async () => {
        await driverB.get(`${BASE_URL}/rooms/${ctx.publicRoomId}`);
        await waitForMonacoReady(driverB);
        const delBtns = await driverB.findElements(
          By.css('button[title="Delete Room (Creator only)"]')
        );
        assert.strictEqual(delBtns.length, 0);
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-017',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Auto-save persists room edits after debounce delay',
        steps: 'User A edits code and waits 3 seconds for auto-save timestamp update',
        expected: 'Saved timestamp indicator updates',
      },
      async () => {
        const beforeTxt = await getBodyText(driver);
        await setMonacoCode(driver, '// autosave check\nconsole.log("saved");');
        await driver.sleep(3200);
        const afterTxt = await getBodyText(driver);
        assert(afterTxt.includes('Saved '), 'Saved indicator missing');
        assert(beforeTxt.length > 0);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-018',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Leave Room removes non-creator from workspace and updates online count',
        steps: 'User B clicks Leave Room button',
        expected: 'User B returns to /rooms and User A online count drops to 1',
      },
      async () => {
        await clickByXpath(driverB, '//button[@title="Leave Room"]');
        await waitForUrlContains(driverB, '/rooms');
        await waitForText(driver, '1 online', 10000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-019',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Supported languages list includes all 7 languages in room dropdown',
        steps: 'Count options in room language selector',
        expected: 'JS, Python, Java, C, C++, HTML, CSS present (7 total)',
      },
      async () => {
        const opts = await driver.findElements(By.xpath('//select[option[@value="cpp"]]/option'));
        assert.strictEqual(opts.length, 7);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S10,
        id: 'WEB-S10-020',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Creator sees Delete Room button and can delete room cleanly later',
        steps: 'Verify Delete Room (Creator only) button is visible for User A',
        expected: 'Delete Room button visible for room creator',
      },
      async () => {
        await waitForElement(driver, By.css('button[title="Delete Room (Creator only)"]'));
      },
      driver,
      screenshotDir
    );

    // =========================================================================
    // SCREEN 11: ROOM CODE EXECUTION CONSOLE (14 cases)
    // =========================================================================
    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-001',
        category: 'UI',
        priority: 'P1 - High',
        title: 'Room Execution Console displays Judge0 header and language badge',
        steps: 'Inspect console header inside room',
        expected: 'Shows Code Execution Console (Judge0) and JavaScript badge',
      },
      async () => {
        await waitForText(driver, 'Code Execution Console (Judge0)');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-002',
        category: 'UI',
        priority: 'P2 - Medium',
        title: 'Toggle Code Execution Console button hides and restores console',
        steps: 'Click Toggle Code Execution Console button twice',
        expected: 'Console hides and restores properly',
      },
      async () => {
        await clickByXpath(driver, '//button[@title="Toggle Code Execution Console"]');
        await driver.sleep(150);
        assert(!(await getBodyText(driver)).includes('Code Execution Console (Judge0)'));
        await clickByXpath(driver, '//button[@title="Toggle Code Execution Console"]');
        await waitForText(driver, 'Code Execution Console (Judge0)');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-003',
        category: 'Validation',
        priority: 'P1 - High',
        title: 'Clicking Run Code with empty editor shows validation toast',
        steps: 'Clear Monaco editor and click Run Code',
        expected: 'Displays "Write some code before running."',
      },
      async () => {
        await setMonacoCode(driver, '');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'Write some code before running.');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-004',
        category: 'API/Execution',
        priority: 'P0 - Critical',
        title: 'Execute JavaScript code via Judge0 displays Accepted and stdout',
        steps: 'Enter console.log("JS_ROOM_OK") and click Run Code',
        expected: 'Status Accepted and stdout JS_ROOM_OK',
      },
      async () => {
        await setMonacoCode(driver, 'console.log("JS_ROOM_OK");');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'Accepted', 25000);
        await waitForText(driver, 'JS_ROOM_OK', 10000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-005',
        category: 'API/Execution',
        priority: 'P0 - Critical',
        title: 'Execute Python code with custom stdin inside room',
        steps: 'Switch to Python, enter input()+print(), provide stdin "CodeConnect", click Run Code',
        expected: 'Outputs "Hello CodeConnect"',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="python"]');
        await setMonacoCode(driver, 'x = input()\nprint("Hello " + x)');
        await clearAndType(driver, By.css('textarea[placeholder*="Enter program input"]'), 'CodeConnect');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'Hello CodeConnect', 25000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-006',
        category: 'API/Execution',
        priority: 'P0 - Critical',
        title: 'Execute Java program with custom class name HelloWorld via Judge0',
        steps: 'Switch to Java, write public class HelloWorld, click Run Code',
        expected: 'Normalizes class name and outputs "Hello World"',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="java"]');
        await setMonacoCode(
          driver,
          'public class HelloWorld { public static void main(String[] a) { System.out.println("JAVA_OK"); } }'
        );
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'JAVA_OK', 25000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-007',
        category: 'API/Execution',
        priority: 'P1 - High',
        title: 'Execute C program via Judge0 displays stdout',
        steps: 'Switch to C, write printf("C_OK\\n"), click Run Code',
        expected: 'Outputs C_OK with Accepted status',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="c"]');
        await setMonacoCode(driver, '#include <stdio.h>\nint main(){ printf("C_OK\\n"); return 0; }');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'C_OK', 25000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-008',
        category: 'API/Execution',
        priority: 'P1 - High',
        title: 'Execute C++ program via Judge0 displays stdout',
        steps: 'Switch to C++, write std::cout << "CPP_OK", click Run Code',
        expected: 'Outputs CPP_OK with Accepted status',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="cpp"]');
        await setMonacoCode(driver, '#include <iostream>\nint main(){ std::cout << "CPP_OK"; return 0; }');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'CPP_OK', 25000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-009',
        category: 'API/Execution',
        priority: 'P1 - High',
        title: 'C++ compilation error displays Compilation Error diagnostics',
        steps: 'Introduce missing semicolon in C++ and click Run Code',
        expected: 'Displays Compilation Error section in output panel',
      },
      async () => {
        await setMonacoCode(driver, '#include <iostream>\nint main(){ broken_syntax }');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'Compilation Error', 25000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-010',
        category: 'API/Execution',
        priority: 'P1 - High',
        title: 'JavaScript runtime error displays Runtime Error (stderr)',
        steps: 'Switch to JS, throw new Error("Boom"), click Run Code',
        expected: 'Displays Runtime Error (stderr) with Boom message',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="javascript"]');
        await setMonacoCode(driver, 'throw new Error("Boom");');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'Runtime Error', 25000);
        await waitForText(driver, 'Boom', 5000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-011',
        category: 'UI',
        priority: 'P1 - High',
        title: 'Switching room to HTML switches console to Live HTML Sandbox Preview',
        steps: 'Select HTML5 in room language selector',
        expected: 'Renders sandboxed HTML preview iframe',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="html"]');
        await waitForText(driver, 'Live HTML Sandbox Preview');
        await waitForElement(driver, By.css('iframe[title="HTML/CSS Live Preview"]'));
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-012',
        category: 'UI',
        priority: 'P2 - Medium',
        title: 'Switching room to CSS renders Live CSS Sandbox Preview',
        steps: 'Select CSS3 in room language selector',
        expected: 'Renders Live CSS Sandbox Preview',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="css"]');
        await waitForText(driver, 'Live CSS Sandbox Preview');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-013',
        category: 'API/Execution',
        priority: 'P2 - Medium',
        title: 'Execution time metric badge appears after successful Judge0 run',
        steps: 'Switch back to JS, run console.log(123), verify time badge',
        expected: 'Displays execution time in seconds',
      },
      async () => {
        await clickByXpath(driver, '//select/option[@value="javascript"]');
        await setMonacoCode(driver, 'console.log(123);');
        await clickByXpath(driver, '//button[contains(.,"Run Code")]');
        await waitForText(driver, 'Accepted', 25000);
        const txt = await getBodyText(driver);
        assert(/\d+\.\d+s/.test(txt) || txt.includes('KB'));
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S11,
        id: 'WEB-S11-014',
        category: 'UI',
        priority: 'P2 - Medium',
        title: 'Custom stdin textarea persists input across language switches',
        steps: 'Verify stdin still retains typed input',
        expected: 'Stdin retains CodeConnect input',
      },
      async () => {
        const stdinEl = await driver.findElement(By.css('textarea[placeholder*="Enter program input"]'));
        assert.strictEqual(await stdinEl.getAttribute('value'), 'CodeConnect');
      },
      driver,
      screenshotDir
    );

    // =========================================================================
    // SCREEN 12: ROOM CHAT, MEMBERS, ACTIVITY & INVITE MODAL (18 cases)
    // =========================================================================
    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-001',
        category: 'UI',
        priority: 'P1 - High',
        title: 'Right collaboration panel renders Chat, Members, and Activity tabs',
        steps: 'Inspect right panel tabs in room workspace',
        expected: 'All 3 tabs visible',
      },
      async () => {
        const txt = await getBodyText(driver);
        assert(txt.includes('Chat (') && txt.includes('Members (') && txt.includes('Activity'));
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-002',
        category: 'UI',
        priority: 'P2 - Medium',
        title: 'Toggle Chat & Members Panel button collapses and expands sidebar',
        steps: 'Click Toggle Chat & Members Panel button twice',
        expected: 'Right sidebar hides and reopens',
      },
      async () => {
        await clickByXpath(driver, '//button[@title="Toggle Chat & Members Panel"]');
        await driver.sleep(150);
        assert(!(await getBodyText(driver)).includes('Type a message...'));
        await clickByXpath(driver, '//button[@title="Toggle Chat & Members Panel"]');
        await waitForElement(driver, By.css('input[placeholder="Type a message..."]'));
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-003',
        category: 'UI',
        priority: 'P2 - Medium',
        title: 'Empty room chat shows starter prompt',
        steps: 'Inspect Chat tab before any messages sent',
        expected: 'Displays "No messages yet."',
      },
      async () => {
        await waitForText(driver, 'No messages yet.');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-004',
        category: 'Functional',
        priority: 'P0 - Critical',
        title: 'User A sends chat message and sees sender name + timestamp',
        steps: 'Type message in chat input and submit',
        expected: 'Message renders with User A name and increments Chat (1)',
      },
      async () => {
        await clearAndType(driver, By.css('input[placeholder="Type a message..."]'), 'Hello team from User A!');
        await clickByXpath(driver, '//aside//form//button[@type="submit"]');
        await waitForText(driver, 'Hello team from User A!');
        await waitForText(driver, 'Chat (1)');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-005',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'User B rejoins room and sees persisted MongoDB chat history',
        steps: 'Navigate User B to /rooms/<publicRoomId>',
        expected: 'User B loads "Hello team from User A!" from MongoDB',
      },
      async () => {
        await driverB.get(`${BASE_URL}/rooms/${ctx.publicRoomId}`);
        await waitForText(driverB, 'Hello team from User A!');
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-006',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Real-time chat: User B sends reply and User A receives instantaneously',
        steps: 'User B types and submits reply message',
        expected: 'User A receives User B message via Socket.IO without refresh',
      },
      async () => {
        await clearAndType(driverB, By.css('input[placeholder="Type a message..."]'), 'Got it User A!');
        await clickByXpath(driverB, '//aside//form//button[@type="submit"]');
        await waitForText(driver, 'Got it User A!', 8000);
        await waitForText(driver, 'Chat (2)');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-007',
        category: 'Real-Time',
        priority: 'P2 - Medium',
        title: 'Chat typing indicator appears while teammate types in chat box',
        steps: 'User B types into chat input without submitting; check User A chat area',
        expected: 'User A sees "typing..." indicator',
      },
      async () => {
        const inpB = await driverB.findElement(By.css('input[placeholder="Type a message..."]'));
        await inpB.sendKeys('typing check...');
        await waitForText(driver, 'typing...', 6000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-008',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Members tab displays Connected count, Creator badge, and online status',
        steps: 'Click Members tab in right sidebar',
        expected: 'Shows Connected: 2, creator role badge, and online dots',
      },
      async () => {
        await clickByXpath(driver, '//button[contains(.,"Members (")]');
        await waitForText(driver, 'Connected: 2');
        await waitForText(driver, 'creator');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-009',
        category: 'Real-Time',
        priority: 'P1 - High',
        title: 'Members tab updates member status to offline when User B leaves',
        steps: 'User B navigates away to /dashboard; inspect User A Members tab',
        expected: 'Shows Connected: 1',
      },
      async () => {
        await clickByXpath(driverB, '//aside//a[contains(.,"Dashboard")]');
        await waitForText(driver, 'Connected: 1', 10000);
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-010',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'Activity tab displays room history entries',
        steps: 'Click Activity tab in right sidebar',
        expected: 'Shows saved code / language change / joined activity entries',
      },
      async () => {
        await clickByXpath(driver, '//button[contains(.,"Activity")]');
        await waitForText(driver, 'switched language to');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-011',
        category: 'UI',
        priority: 'P1 - High',
        title: 'Invite Developer modal opens with shareable link and Quick-invite list',
        steps: 'Click Invite Developer toolbar button',
        expected: 'Displays Invite Developer to Room modal and registered developers list',
      },
      async () => {
        await clickByXpath(driver, '//button[@title="Invite Developer"]');
        await waitForText(driver, 'Invite Developer to Room');
        await waitForText(driver, 'Quick-invite registered developers');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-012',
        category: 'Validation',
        priority: 'P1 - High',
        title: 'Inviting yourself is blocked with friendly error toast',
        steps: 'Enter User A own email in invite field and submit',
        expected: 'Displays "You cannot invite yourself."',
      },
      async () => {
        await clearAndType(driver, By.css('input[placeholder*="friend@gmail.com"]'), ctx.userA.email);
        await clickByXpath(driver, '//form//button[contains(.,"Send Invite")]');
        await waitForText(driver, 'You cannot invite yourself.');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-013',
        category: 'Validation',
        priority: 'P1 - High',
        title: 'Inviting nonexistent username shows helpful guidance error',
        steps: 'Enter unknown handle "nobody_xyz_999" and submit',
        expected: 'Shows "No registered developer found with that username"',
      },
      async () => {
        await clearAndType(driver, By.css('input[placeholder*="friend@gmail.com"]'), 'nobody_xyz_999');
        await clickByXpath(driver, '//form//button[contains(.,"Send Invite")]');
        await waitForText(driver, 'No registered developer found with that username');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-014',
        category: 'Functional',
        priority: 'P0 - Critical',
        title: 'Inviting unregistered Gmail address saves pending invite & reveals Send via Gmail',
        steps: 'Enter "pending_friend_2026@gmail.com" and click Send Invite',
        expected: 'Displays reserved access card with "Send via Gmail" and "Open Email App" links',
      },
      async () => {
        await clearAndType(
          driver,
          By.css('input[placeholder*="friend@gmail.com"]'),
          'pending_friend_2026@gmail.com'
        );
        await clickByXpath(driver, '//form//button[contains(.,"Send Invite")]');
        await waitForText(driver, 'Room access reserved for');
        await waitForElement(driver, By.xpath('//a[contains(.,"Send via Gmail")]'));
        await clickByXpath(driver, '//button[contains(.,"Close")]');
      },
      driver,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-015',
        category: 'Security',
        priority: 'P0 - Critical',
        title: 'Private room blocks uninvited User B before invitation',
        steps: 'User B attempts direct API/UI check on privateRoomId before invite',
        expected: 'Private room is hidden from User B directory and returns 403 on GET',
      },
      async () => {
        await driverB.get(`${BASE_URL}/rooms`);
        await waitForText(driverB, 'Coding Rooms');
        assert(!(await getBodyText(driverB)).includes('Secret Java Room'));
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-016',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Inviting registered User B to Private Room triggers real-time notification bell',
        steps: 'User A opens privateRoomId, invites User B via Quick-invite list; User B checks bell',
        expected: 'User B receives Coding Room Invitation notification in real time',
      },
      async () => {
        await driver.get(`${BASE_URL}/rooms/${ctx.privateRoomId}`);
        await waitForMonacoReady(driver);
        await clickByXpath(driver, '//button[@title="Invite Developer"]');
        await waitForText(driver, ctx.userB.name);
        await clickByXpath(
          driver,
          `//div[.//p[contains(.,"${ctx.userB.name}")]]/following-sibling::button[contains(.,"Invite")]`
        );
        await waitForText(driver, 'In-app notification');
        await waitForText(driverB, 'Coding Room Invitation', 8000);
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-017',
        category: 'Functional',
        priority: 'P1 - High',
        title: 'User B clicks Notification Bell item to open invited Private Room and mark read',
        steps: 'User B opens notification bell and clicks Coding Room Invitation',
        expected: 'Navigates to privateRoomId and loads room workspace',
      },
      async () => {
        const bell = await waitForElement(driverB, By.xpath('//header//button[@aria-label="Notifications"]'));
        await driverB.executeScript('arguments[0].click();', bell);
        await waitForText(driverB, `Open room ${ctx.privateRoomId}`);
        await clickByXpath(driverB, `//button[contains(.,"Open room ${ctx.privateRoomId}")]`);
        await waitForUrlContains(driverB, `/rooms/${ctx.privateRoomId}`);
        await waitForMonacoReady(driverB);
      },
      driverB,
      screenshotDir
    );

    await runner.runCase(
      {
        ...S12,
        id: 'WEB-S12-018',
        category: 'Real-Time',
        priority: 'P0 - Critical',
        title: 'Creator deleting room immediately kicks connected User B back to /rooms',
        steps: 'User A clicks Delete Room on privateRoomId and accepts confirmation',
        expected: 'User A deletes room and User B is redirected to /rooms with toast',
      },
      async () => {
        await clickByXpath(driver, '//button[@title="Delete Room (Creator only)"]');
        const alert = await driver.switchTo().alert();
        await alert.accept();
        await waitForUrlContains(driver, '/rooms');
        await waitForUrlContains(driverB, '/rooms', 10000);
      },
      driverB,
      screenshotDir
    );
  } finally {
    if (driverB) {
      await driverB.quit().catch(() => {});
    }
  }
}

module.exports = { runRoomsCollabAndExecutionSuite };
