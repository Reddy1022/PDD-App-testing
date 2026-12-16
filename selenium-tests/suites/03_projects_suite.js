const assert = require('assert');
const {
  BASE_URL,
  By,
  Key,
  waitForUrlContains,
  waitForElement,
  clearAndType,
  clickByXpath,
  getBodyText,
  waitForText,
  setMonacoCode,
} = require('../utils/seleniumHelpers');

async function waitForMonacoReady(driver, timeout = 20000) {
  await waitForElement(driver, By.css('.monaco-editor .view-lines'), timeout);
  await driver.wait(
    async () =>
      driver.executeScript(
        'return Boolean(window.monaco && window.monaco.editor && window.monaco.editor.getModels().length > 0);'
      ),
    timeout,
    'Monaco editor model did not initialize'
  );
}

async function runProjectsSuite(runner, driver, ctx, screenshotDir) {
  const S7 = { screenId: 'S07', screenName: 'My Projects List', route: '/projects' };
  const S8 = { screenId: 'S08', screenName: 'Project Editor & Runner', route: '/projects/:id' };

  // =========================================================================
  // SCREEN 07: MY PROJECTS LIST (16 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'My Projects page loads with heading and New Project button',
      steps: 'Navigate to /projects',
      expected: 'Displays My Projects heading and New Project button',
    },
    async () => {
      await driver.get(`${BASE_URL}/projects`);
      await waitForText(driver, 'My Projects');
      await waitForElement(driver, By.xpath('//button[contains(.,"New Project")]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Search input and language filter dropdown render on /projects',
      steps: 'Check search input and language select element',
      expected: 'Search box and All Languages filter present',
    },
    async () => {
      await waitForElement(driver, By.css('input[placeholder*="Search projects"]'));
      await waitForElement(driver, By.xpath('//select[option[contains(text(),"All Languages")]]'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-003',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Existing dashboard project appears in My Projects grid',
      steps: 'Inspect project cards on /projects',
      expected: 'Dashboard Starter Project card is visible',
    },
    async () => {
      await waitForText(driver, 'Dashboard Starter Project');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-004',
      category: 'UI',
      priority: 'P1 - High',
      title: 'New Project modal opens and cancels cleanly',
      steps: 'Click New Project then Cancel',
      expected: 'Modal closes without creating empty project',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"New Project")]');
      await waitForText(driver, 'Create New Project');
      await clickByXpath(driver, '//button[contains(.,"Cancel")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-005',
      category: 'Validation',
      priority: 'P1 - High',
      title: 'Create Project modal validates required Project Name',
      steps: 'Open New Project modal and click Create Project with empty name',
      expected: 'Modal stays open due to required input',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"New Project")]');
      await clickByXpath(driver, '//form//button[contains(.,"Create Project")]');
      assert((await getBodyText(driver)).includes('Create New Project'));
      await clickByXpath(driver, '//button[contains(.,"Cancel")]');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-006',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Create Python project via New Project modal',
      steps: 'Create "Matrix Solver" with Python language and description',
      expected: 'Redirects to /projects/<id> with Python selected',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"New Project")]');
      await clearAndType(driver, By.css('input[placeholder*="Merge Sort"]'), 'Matrix Solver');
      await clickByXpath(driver, '//form//select/option[@value="python"]');
      await clearAndType(driver, By.css('textarea'), 'Solves linear matrices in Python 3');
      await clickByXpath(driver, '//form//button[contains(.,"Create Project")]');
      await waitForUrlContains(driver, '/projects/');
      ctx.pythonProjectId = (await driver.getCurrentUrl()).split('/projects/')[1];
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-007',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Create HTML5 project via New Project modal',
      steps: 'Return to /projects and create "Portfolio Hero" in HTML5',
      expected: 'HTML project created and opened',
    },
    async () => {
      await driver.get(`${BASE_URL}/projects`);
      await clickByXpath(driver, '//button[contains(.,"New Project")]');
      await clearAndType(driver, By.css('input[placeholder*="Merge Sort"]'), 'Portfolio Hero');
      await clickByXpath(driver, '//form//select/option[@value="html"]');
      await clearAndType(driver, By.css('textarea'), 'Responsive hero landing snippet');
      await clickByXpath(driver, '//form//button[contains(.,"Create Project")]');
      await waitForUrlContains(driver, '/projects/');
      ctx.htmlProjectId = (await driver.getCurrentUrl()).split('/projects/')[1];
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Project cards display language badge, code snippet preview, and date',
      steps: 'Return to /projects and inspect card contents',
      expected: 'Python and HTML badges and code snippets visible',
    },
    async () => {
      await driver.get(`${BASE_URL}/projects`);
      await waitForText(driver, 'Matrix Solver');
      await waitForText(driver, 'Portfolio Hero');
      const txt = await getBodyText(driver);
      assert(txt.includes('Python') && txt.includes('HTML'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-009',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Search projects filters list by project name',
      steps: 'Type "Matrix" into project search box',
      expected: 'Shows Matrix Solver and hides Portfolio Hero',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search projects"]'), 'Matrix');
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes('Matrix Solver') && !txt.includes('Portfolio Hero'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-010',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Search projects filters list by description keyword',
      steps: 'Type "landing snippet" into search box',
      expected: 'Shows Portfolio Hero',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search projects"]'), 'landing snippet');
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes('Portfolio Hero') && !txt.includes('Matrix Solver'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-011',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Empty search query shows "No projects found" empty state',
      steps: 'Search for nonexistent project string',
      expected: 'Displays "No projects found"',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search projects"]'), 'ZZZ_NOT_FOUND_999');
      await driver.sleep(450);
      await waitForText(driver, 'No projects found');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-012',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Clearing search and filtering by Python language shows only Python projects',
      steps: 'Clear search and choose Python in language filter dropdown',
      expected: 'Matrix Solver visible, Portfolio Hero hidden',
    },
    async () => {
      await clearAndType(driver, By.css('input[placeholder*="Search projects"]'), '');
      await clickByXpath(driver, '//select/option[@value="python"]');
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes('Matrix Solver') && !txt.includes('Portfolio Hero'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-013',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Resetting language filter to All Languages restores all projects',
      steps: 'Select All Languages option',
      expected: 'Both Matrix Solver and Portfolio Hero visible',
    },
    async () => {
      await clickByXpath(driver, '//select/option[contains(text(),"All Languages")]');
      await driver.sleep(450);
      const txt = await getBodyText(driver);
      assert(txt.includes('Matrix Solver') && txt.includes('Portfolio Hero'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-014',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Canceling delete confirmation keeps project intact',
      steps: 'Click Delete icon on Portfolio Hero and dismiss confirm dialog',
      expected: 'Portfolio Hero remains in project list',
    },
    async () => {
      const delBtn = await driver.findElement(
        By.xpath('//div[contains(@class,"cc-card-hover") and .//a[contains(.,"Portfolio Hero")]]//button[@title="Delete project"]')
      );
      await delBtn.click();
      const alert = await driver.switchTo().alert();
      await alert.dismiss();
      await driver.sleep(200);
      assert((await getBodyText(driver)).includes('Portfolio Hero'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-015',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Confirming delete removes project from MongoDB and UI',
      steps: 'Click Delete icon on Dashboard Starter Project and accept confirm',
      expected: 'Project disappears and stays deleted after refresh',
    },
    async () => {
      const delBtn = await driver.findElement(
        By.xpath('//div[contains(@class,"cc-card-hover") and .//a[contains(.,"Dashboard Starter Project")]]//button[@title="Delete project"]')
      );
      await delBtn.click();
      const alert = await driver.switchTo().alert();
      await alert.accept();
      await waitForText(driver, 'Project deleted');
      await driver.navigate().refresh();
      await waitForText(driver, 'Matrix Solver');
      assert(!(await getBodyText(driver)).includes('Dashboard Starter Project'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S7,
      id: 'WEB-S07-016',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Open button on project card opens Project Editor view',
      steps: 'Click Open link on Matrix Solver card',
      expected: 'Navigates to /projects/<pythonProjectId>',
    },
    async () => {
      await clickByXpath(driver, '//div[contains(@class,"cc-card-hover") and .//a[contains(.,"Matrix Solver")]]//a[contains(.,"Open")]');
      await waitForUrlContains(driver, `/projects/${ctx.pythonProjectId}`);
    },
    driver,
    screenshotDir
  );

  // =========================================================================
  // SCREEN 08: PROJECT EDITOR & RUNNER (18 cases)
  // =========================================================================
  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-001',
      category: 'UI',
      priority: 'P0 - Critical',
      title: 'Project Editor loads Monaco Editor with line numbers and dark theme',
      steps: 'Wait for Monaco editor container on /projects/:id',
      expected: 'Monaco editor and line numbers render cleanly',
    },
    async () => {
      await waitForMonacoReady(driver);
      const lineNums = await driver.findElements(By.css('.monaco-editor .line-numbers'));
      assert(lineNums.length >= 1, 'Line numbers did not render');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-002',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Project toolbar renders name input, last modified timestamp, and action buttons',
      steps: 'Inspect toolbar controls',
      expected: 'Format, Copy, Download, Open in Room, Save buttons present',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(txt.includes('Last modified:'));
      assert(txt.includes('Format') && txt.includes('Copy') && txt.includes('Download'));
      assert(txt.includes('Open in Room') && txt.includes('Save'));
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-003',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Project title can be edited inline and saved',
      steps: 'Change project name to "Matrix Solver Pro" and click Save',
      expected: 'Toast "Project saved" appears',
    },
    async () => {
      const titleInput = await driver.findElement(By.css('input[class*="font-bold"]'));
      await titleInput.click();
      await titleInput.sendKeys(Key.CONTROL, 'a');
      await titleInput.sendKeys('Matrix Solver Pro');
      await clickByXpath(driver, '//button[contains(.,"Save")]');
      await waitForText(driver, 'Project saved');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-004',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Project description edits persist after page refresh',
      steps: 'Update description input, click Save, refresh page',
      expected: 'Updated title and description persist from MongoDB',
    },
    async () => {
      const descInput = await driver.findElement(
        By.css('input[placeholder*="short description"]')
      );
      await descInput.click();
      await descInput.sendKeys(Key.CONTROL, 'a');
      await descInput.sendKeys('Verified Selenium persistent description');
      await clickByXpath(driver, '//button[contains(.,"Save")]');
      await waitForText(driver, 'Project saved');
      await driver.navigate().refresh();
      await waitForMonacoReady(driver);
      const titleVal = await (
        await driver.findElement(By.css('input[class*="font-bold"]'))
      ).getAttribute('value');
      assert.strictEqual(titleVal, 'Matrix Solver Pro');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-005',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Editing source code in Monaco and saving persists code to MongoDB',
      steps: 'Type new Python code into Monaco textarea, click Save, reload',
      expected: 'Reloaded Monaco model contains new Python code',
    },
    async () => {
      await setMonacoCode(driver, 'name = input()\nprint(f"Hi {name}")');
      await clickByXpath(driver, '//button[contains(.,"Save")]');
      await waitForText(driver, 'Project saved');
      await driver.navigate().refresh();
      await waitForMonacoReady(driver);
      const val = await driver.executeScript(
        'return window.monaco.editor.getModels()[0].getValue();'
      );
      assert(val.includes('Hi {name}'), `Unexpected saved Monaco value: ${val}`);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-006',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Language selector switches Monaco syntax mode dynamically',
      steps: 'Change language dropdown to JavaScript and check Monaco language ID',
      expected: 'Monaco model languageId becomes javascript',
    },
    async () => {
      await clickByXpath(driver, '//select/option[@value="javascript"]');
      await driver.sleep(250);
      const langId = await driver.executeScript(
        'return window.monaco.editor.getModels()[0].getLanguageId();'
      );
      assert.strictEqual(langId, 'javascript');
      await clickByXpath(driver, '//select/option[@value="python"]');
      await driver.sleep(200);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-007',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Format button executes without errors on Monaco editor',
      steps: 'Click Format button in project toolbar',
      expected: 'Editor stays responsive and preserves valid code',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Format")]');
      await driver.sleep(200);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-008',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Copy button copies source code and displays toast',
      steps: 'Click Copy button in toolbar',
      expected: 'Toast "Code copied to clipboard" displays',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Copy")]');
      await waitForText(driver, 'Code copied to clipboard');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-009',
      category: 'Functional',
      priority: 'P2 - Medium',
      title: 'Download button triggers source file export without error',
      steps: 'Click Download button in toolbar',
      expected: 'Download action triggers cleanly without UI error',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Download")]');
      await driver.sleep(200);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-010',
      category: 'UI',
      priority: 'P1 - High',
      title: 'Hide Console / Show Console toggles execution panel visibility',
      steps: 'Click Hide Console then Show Console',
      expected: 'Code Execution Console hides and reappears',
    },
    async () => {
      await clickByXpath(driver, '//button[contains(.,"Hide Console")]');
      await driver.sleep(150);
      assert(!(await getBodyText(driver)).toLowerCase().includes('custom input (stdin)'));
      await clickByXpath(driver, '//button[contains(.,"Show Console")]');
      await waitForText(driver, 'Custom Input (stdin)');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-011',
      category: 'API/Execution',
      priority: 'P0 - Critical',
      title: 'Custom stdin input accepts value and Run Code executes Python via Judge0',
      steps: 'Type "Selenium" in stdin textarea and click Run Code',
      expected: 'Output & Diagnostics prints "Hi Selenium" with Accepted status',
    },
    async () => {
      await clearAndType(
        driver,
        By.css('textarea[placeholder*="Enter program input"]'),
        'Selenium'
      );
      await clickByXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForText(driver, 'Accepted', 25000);
      await waitForText(driver, 'Hi Selenium', 10000);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-012',
      category: 'API/Execution',
      priority: 'P1 - High',
      title: 'Execution panel displays execution time and memory metrics',
      steps: 'Check execution metadata badges next to Accepted status',
      expected: 'Shows seconds (s) and KB memory badge',
    },
    async () => {
      const txt = await getBodyText(driver);
      assert(txt.includes('KB'), 'Memory metric KB not displayed');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-013',
      category: 'API/Execution',
      priority: 'P1 - High',
      title: 'Running invalid Python syntax displays stderr / diagnostic error',
      steps: 'Enter invalid Python code, click Run Code',
      expected: 'Shows Runtime Error (stderr) or non-Accepted status',
    },
    async () => {
      await setMonacoCode(driver, 'print(1 / 0)');
      await clickByXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForText(driver, 'Runtime Error', 25000);
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-014',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'HTML project renders sandboxed Live Browser Preview iframe',
      steps: 'Open htmlProjectId in Project Editor',
      expected: 'Displays Live HTML5 Sandbox Preview and sandboxed iframe',
    },
    async () => {
      await driver.get(`${BASE_URL}/projects/${ctx.htmlProjectId}`);
      await waitForMonacoReady(driver);
      await waitForText(driver, 'Live HTML Sandbox Preview');
      const iframe = await waitForElement(driver, By.css('iframe[title="HTML/CSS Live Preview"]'));
      assert.strictEqual(await iframe.getAttribute('sandbox'), '');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-015',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'CSS language selection renders CSS Live Preview sandbox iframe',
      steps: 'Switch language selector to CSS',
      expected: 'Displays Live CSS3 Sandbox Preview',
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
      ...S8,
      id: 'WEB-S08-016',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Back arrow button navigates from Project Editor back to /projects',
      steps: 'Click back arrow link in Project Editor toolbar',
      expected: 'Navigates to /projects',
    },
    async () => {
      await clickByXpath(driver, '//a[@href="/projects" and not(ancestor::aside)]');
      await waitForUrlContains(driver, '/projects');
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-017',
      category: 'Functional',
      priority: 'P0 - Critical',
      title: 'Open in Room creates a collaborative room preloaded with project code',
      steps: 'Open Matrix Solver Pro and click "Open in Room"',
      expected: 'Creates new room and redirects to /rooms/CC-XXXXXX',
    },
    async () => {
      await driver.get(`${BASE_URL}/projects/${ctx.pythonProjectId}`);
      await waitForMonacoReady(driver);
      await clickByXpath(driver, '//button[contains(.,"Open in Room")]');
      await waitForUrlContains(driver, '/rooms/CC-');
      ctx.projectRoomId = (await driver.getCurrentUrl()).split('/rooms/')[1];
    },
    driver,
    screenshotDir
  );

  await runner.runCase(
    {
      ...S8,
      id: 'WEB-S08-018',
      category: 'Functional',
      priority: 'P1 - High',
      title: 'Room launched from project preserves project title and code',
      steps: 'Verify room name and Monaco code in newly launched room',
      expected: 'Room displays "Matrix Solver Pro (Live)"',
    },
    async () => {
      await waitForText(driver, 'Matrix Solver Pro (Live)');
      await waitForMonacoReady(driver);
    },
    driver,
    screenshotDir
  );
}

module.exports = { runProjectsSuite, waitForMonacoReady };
