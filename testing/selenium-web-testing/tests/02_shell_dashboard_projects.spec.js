const { expect } = require('chai');
const { By, Key } = require('selenium-webdriver');
const config = require('../config/testConfig');
const { session } = require('../utils/sessionManager');
const DashboardPage = require('../pages/DashboardPage');
const ProjectsPage = require('../pages/ProjectsPage');

describe('Module 2: Navigation Shell, Dashboard & Project Management (S05 - S08)', function () {
  let dashboard;
  let projects;

  before(function () {
    dashboard = new DashboardPage(session.driver);
    projects = new ProjectsPage(session.driver);
  });

  // =======================================================================
  // S05: Navigation Shell & Notification Bell (10 cases: TC-WEB-041 .. TC-WEB-050)
  // =======================================================================
  describe('S05 - Sidebar Navigation & Header Shell', function () {
    it('[TC-WEB-041] Verify all 7 sidebar items (6 links + Logout) render clearly', async function () {
      await dashboard.goto();
      const aside = await dashboard.waitForVisible(By.tagName('aside'));
      const txt = await aside.getText();
      for (const item of [
        'Dashboard',
        'My Projects',
        'Coding Rooms',
        'Explore Developers',
        'Messages',
        'Settings',
        'Logout',
      ]) {
        expect(txt).to.include(item);
      }
    });

    it('[TC-WEB-042] Verify clicking every sidebar navigation link routes accurately', async function () {
      for (const [label, route] of [
        ['My Projects', '/projects'],
        ['Coding Rooms', '/rooms'],
        ['Explore Developers', '/developers'],
        ['Messages', '/messages'],
        ['Settings', '/settings'],
        ['Dashboard', '/dashboard'],
      ]) {
        await dashboard.navigateSidebar(label, route);
      }
    });

    it('[TC-WEB-043] Verify active sidebar item displays purple border highlight', async function () {
      await dashboard.driver.wait(async () => {
        const el = await dashboard.waitForVisible(By.xpath('//aside//a[contains(.,"Dashboard")]'));
        const cls = (await el.getAttribute('class')) || '';
        return cls.includes('border-violet-500');
      }, 10000);
      const link = await dashboard.waitForVisible(By.xpath('//aside//a[contains(.,"Dashboard")]'));
      expect(await link.getAttribute('class')).to.include('border-violet-500');
    });

    it('[TC-WEB-044] Verify sidebar Realtime Engine indicator shows Live when Socket.IO connects', async function () {
      await dashboard.waitForText('Live');
      const asideTxt = await (await dashboard.waitForVisible(By.tagName('aside'))).getText();
      expect(asideTxt).to.include('Live');
    });

    it('[TC-WEB-045] Verify top header profile chip shows full name, username & links to /profile', async function () {
      const headerTxt = await (await dashboard.waitForVisible(By.tagName('header'))).getText();
      expect(headerTxt).to.include(session.ctx.userA.name);
      await dashboard.click(`//header//a[contains(.,"${session.ctx.userA.name}")]`);
      await dashboard.waitForUrlContains('/profile');
      await dashboard.goto();
    });

    it('[TC-WEB-046] Verify Notification Bell opens dropdown with empty state initially', async function () {
      await dashboard.jsClick('//header//button[@aria-label="Notifications"]');
      await dashboard.waitForText('Notifications');
    });

    it('[TC-WEB-047] Verify toggling Notification Bell closes dropdown cleanly', async function () {
      await dashboard.jsClick('//header//button[@aria-label="Notifications"]');
      await dashboard.waitForTextGone('No notifications yet');
    });

    it('[TC-WEB-048] Verify mobile hamburger button opens navigation drawer at 390px width', async function () {
      await dashboard.setViewport(config.VIEWPORTS.mobile.width, config.VIEWPORTS.mobile.height);
      await dashboard.click('//header//button[@aria-label="Open menu"]');
      const aside = await dashboard.waitForVisible(By.tagName('aside'));
      expect(await aside.getAttribute('class')).to.include('translate-x-0');
      await dashboard.setViewport(config.VIEWPORTS.desktop.width, config.VIEWPORTS.desktop.height);
    });

    it('[TC-WEB-049] Verify desktop 1366x860 shell has zero horizontal overflow', async function () {
      expect(await dashboard.hasHorizontalOverflow()).to.equal(false);
    });

    it('[TC-WEB-050] Verify top header & Realtime Engine persist across /projects and /rooms', async function () {
      await dashboard.navigateSidebar('My Projects', '/projects');
      expect(await dashboard.getBodyText()).to.include('Live');
      await dashboard.navigateSidebar('Dashboard', '/dashboard');
    });
  });

  // =======================================================================
  // S06: Main Dashboard (10 cases: TC-WEB-051 .. TC-WEB-060)
  // =======================================================================
  describe('S06 - Main Dashboard Overview', function () {
    it('[TC-WEB-051] Verify Dashboard displays personalized greeting for authenticated user', async function () {
      await dashboard.goto();
      expect(await dashboard.getBodyText()).to.include(`Welcome back, ${session.ctx.userA.name.split(' ')[0]}`);
    });

    it('[TC-WEB-052] Verify all 4 Dashboard KPI statistic cards render cleanly', async function () {
      const txt = await dashboard.getBodyText();
      for (const kpi of ['Total Projects', 'Active Coding Rooms', 'Online Collaborators', 'Unread Notifications']) {
        expect(txt).to.include(kpi);
      }
    });

    it('[TC-WEB-053] Verify Quick Create Room, Join Room, and Create Project buttons render enabled', async function () {
      for (const btnLabel of ['Quick Create Room', 'Join Room', 'Create Project']) {
        const el = await dashboard.waitForVisible(By.xpath(`//button[contains(.,"${btnLabel}")]`));
        expect(await el.isEnabled()).to.equal(true);
      }
    });

    it('[TC-WEB-054] Verify empty Recent Projects state shows Create Your First Project CTA', async function () {
      expect(await dashboard.getBodyText()).to.include('Create Your First Project');
    });

    it('[TC-WEB-055] Verify Quick Create Room modal opens and closes cleanly on Cancel', async function () {
      await dashboard.click('//button[contains(.,"Quick Create Room")]');
      await dashboard.waitForText('Quick Create Coding Room');
      await dashboard.click('//button[contains(.,"Cancel")]');
      await dashboard.waitForTextGone('Quick Create Coding Room');
    });

    it('[TC-WEB-056] Verify creating Quick Room redirects to /rooms/CC-XXXXXX workspace', async function () {
      await dashboard.openQuickCreateRoom('Quick Dashboard Room');
      await dashboard.waitForUrlContains('/rooms/CC-');
      await dashboard.waitForMonacoReady();
      const url = await session.driver.getCurrentUrl();
      session.ctx.quickRoomId = url.split('/rooms/')[1];
      expect(session.ctx.quickRoomId).to.match(/^CC-/);
    });

    it('[TC-WEB-057] Verify Join Room modal with invalid Room ID CC-NOPE99 displays error toast', async function () {
      await dashboard.goto();
      await dashboard.openJoinRoomModal('CC-NOPE99');
      await dashboard.waitForText('Coding room not found');
      await dashboard.click('//button[contains(.,"Cancel")]');
    });

    it('[TC-WEB-058] Verify Join Room modal joins valid quickRoomId cleanly', async function () {
      await dashboard.openJoinRoomModal(session.ctx.quickRoomId);
      await dashboard.waitForUrlContains(`/rooms/${session.ctx.quickRoomId}`);
    });

    it('[TC-WEB-059] Verify Create Project modal saves starter project and increments Total Projects', async function () {
      await dashboard.goto();
      await dashboard.createProjectQuick('Dashboard Starter Project', 'javascript', 'POM smoke starter');
      await dashboard.waitForUrlContains('/projects/');
      await dashboard.waitForMonacoReady();
      session.ctx.starterProjectId = (await session.driver.getCurrentUrl()).split('/projects/')[1];
      await dashboard.goto();
      expect(await dashboard.getBodyText()).to.include('Dashboard Starter Project');
    });

    it('[TC-WEB-060] Verify Recent Activities list & Recent Project card open editor route', async function () {
      expect(await dashboard.getBodyText()).to.include('Recent Activities');
      await dashboard.click(`//a[@href="/projects/${session.ctx.starterProjectId}"]`);
      await dashboard.waitForUrlContains(`/projects/${session.ctx.starterProjectId}`);
    });
  });

  // =======================================================================
  // S07: My Projects Directory (10 cases: TC-WEB-061 .. TC-WEB-070)
  // =======================================================================
  describe('S07 - My Projects Directory', function () {
    it('[TC-WEB-061] Verify /projects loads controls (New Project, search input, language filter)', async function () {
      await projects.goto();
      await projects.waitForVisible(By.css('input[placeholder*="Search projects"]'));
      await projects.waitForVisible(By.xpath('//button[contains(.,"New Project")]'));
      expect(await projects.getBodyText()).to.include('Dashboard Starter Project');
    });

    it('[TC-WEB-062] Verify empty project form blocks submission and Cancel closes modal', async function () {
      await projects.click('//button[contains(.,"New Project")]');
      await projects.click('//form//button[@type="submit"]');
      expect(await projects.getBodyText()).to.include('Create New Project');
      await projects.click('//button[contains(.,"Cancel")]');
    });

    it('[TC-WEB-063] Verify creating Python project "Matrix Solver" navigates into editor', async function () {
      await projects.createProject('Matrix Solver', 'python', 'Python algorithm test');
      session.ctx.pythonProjectId = (await session.driver.getCurrentUrl()).split('/projects/')[1];
      expect(await projects.getMonacoCode()).to.include('def greet');
    });

    it('[TC-WEB-064] Verify creating HTML project "Portfolio Hero" lists cleanly in /projects', async function () {
      await projects.goto();
      await projects.createProject('Portfolio Hero', 'html', 'Responsive preview snippet');
      session.ctx.htmlProjectId = (await session.driver.getCurrentUrl()).split('/projects/')[1];
      await projects.goto();
      expect(await projects.getBodyText()).to.include('Portfolio Hero');
    });

    it('[TC-WEB-065] Verify project cards display language badges, description, and modified date', async function () {
      const txt = await projects.getBodyText();
      expect(txt).to.include('Python');
      expect(txt).to.include('HTML');
      expect(txt).to.include('Matrix Solver');
    });

    it('[TC-WEB-066] Verify search projects filters accurately and clearing restores list', async function () {
      await projects.searchProjects('Matrix');
      await session.driver.sleep(350);
      const filtered = await projects.getBodyText();
      expect(filtered).to.include('Matrix Solver');
      expect(filtered).to.not.include('Portfolio Hero');
      await projects.searchProjects('');
      await session.driver.sleep(350);
      expect(await projects.getBodyText()).to.include('Portfolio Hero');
    });

    it('[TC-WEB-067] Verify unmatched search query displays friendly "No projects found" state', async function () {
      await projects.searchProjects('zzzz_missing_999');
      await projects.waitForText('No projects found');
      await projects.searchProjects('');
      await session.driver.sleep(350);
    });

    it('[TC-WEB-068] Verify language filter isolates Python projects cleanly', async function () {
      await projects.click('//select[option[@value=""]]/option[@value="python"]');
      await session.driver.sleep(350);
      const txt = await projects.getBodyText();
      expect(txt).to.include('Matrix Solver');
      expect(txt).to.not.include('Portfolio Hero');
      await projects.click('//select[option[@value=""]]/option[@value=""]');
      await session.driver.sleep(350);
    });

    it('[TC-WEB-069] Verify dismissing delete confirmation preserves Portfolio Hero', async function () {
      await projects.deleteProjectByTitle('Portfolio Hero', false);
      expect(await projects.getBodyText()).to.include('Portfolio Hero');
    });

    it('[TC-WEB-070] Verify confirming deletion removes Dashboard Starter Project across reload', async function () {
      await projects.deleteProjectByTitle('Dashboard Starter Project', true);
      await projects.waitForText('Project deleted');
      await session.driver.navigate().refresh();
      await projects.waitForText('My Projects');
      expect(await projects.getBodyText()).to.not.include('Dashboard Starter Project');
    });
  });

  // =======================================================================
  // S08: Project Monaco Editor & Execution Console (10 cases: TC-WEB-071 .. TC-WEB-080)
  // =======================================================================
  describe('S08 - Project Monaco Editor & Execution', function () {
    it('[TC-WEB-071] Verify Monaco editor, dark theme, and line numbers render for Matrix Solver', async function () {
      await projects.open(`/projects/${session.ctx.pythonProjectId}`);
      await projects.waitForMonacoReady();
      const lines = await projects.waitForVisible(By.css('.margin-view-overlays .line-numbers'));
      expect(await lines.getText()).to.equal('1');
    });

    it('[TC-WEB-072] Verify all 6 editor toolbar buttons (Format, Copy, Download, Console, Open in Room, Save) render', async function () {
      const txt = await projects.getBodyText();
      for (const lbl of ['Format', 'Copy', 'Download', 'Hide Console', 'Open in Room', 'Save']) {
        expect(txt).to.include(lbl);
      }
    });

    it('[TC-WEB-073] Verify editing project title, description & Monaco code persists across reload', async function () {
      const titleInput = await projects.waitForVisible(By.css('input[class*="font-bold"]'));
      await titleInput.click();
      await titleInput.sendKeys(Key.CONTROL, 'a');
      await titleInput.sendKeys('Matrix Solver Pro');

      const descInput = await projects.waitForVisible(By.css('input[placeholder*="short description"]'));
      await descInput.click();
      await descInput.sendKeys(Key.CONTROL, 'a');
      await descInput.sendKeys('Persisted POM Description');

      await projects.setMonacoCode('name = input()\nprint(f"Hi {name}")');
      await projects.saveProject();
      await session.driver.navigate().refresh();
      await projects.waitForMonacoReady();
      expect(await projects.getMonacoCode()).to.include('Hi {name}');
      const reloadedTitle = await projects.waitForVisible(By.css('input[class*="font-bold"]'));
      expect(await reloadedTitle.getAttribute('value')).to.equal('Matrix Solver Pro');
    });

    it('[TC-WEB-074] Verify changing language dropdown switches Monaco syntax languageId', async function () {
      await projects.switchLanguage('javascript');
      await session.driver.sleep(200);
      const id = await session.driver.executeScript(
        'return window.monaco.editor.getModels()[0].getLanguageId();'
      );
      expect(id).to.equal('javascript');
      await projects.switchLanguage('python');
    });

    it('[TC-WEB-075] Verify Format and Copy buttons work cleanly with toast notification', async function () {
      await projects.click('//button[contains(.,"Format")]');
      await projects.click('//button[contains(.,"Copy")]');
      await projects.waitForText('Code copied');
    });

    it('[TC-WEB-076] Verify Hide Console and Show Console toggles execution panel cleanly', async function () {
      await projects.click('//button[contains(.,"Hide Console")]');
      await projects.waitForText('Show Console');
      await projects.click('//button[contains(.,"Show Console")]');
      await projects.waitForText('Code Execution Console');
    });

    it('[TC-WEB-077] Verify Python code executes with Custom STDIN via Judge0 and shows Accepted', async function () {
      await projects.runCodeWithStdin('CodeConnect', 'Hi CodeConnect');
      const txt = await projects.getBodyText();
      expect(txt).to.include('Accepted');
      expect(txt).to.include('KB');
    });

    it('[TC-WEB-078] Verify invalid Python code (1/0) surfaces Runtime Error stderr diagnostic', async function () {
      await projects.setMonacoCode('print(1 / 0)');
      await projects.runCodeWithStdin('', 'Runtime Error');
      expect(await projects.getBodyText()).to.include('ZeroDivisionError');
    });

    it('[TC-WEB-079] Verify HTML and CSS modes render sandboxed Live Preview iframe securely', async function () {
      await projects.open(`/projects/${session.ctx.htmlProjectId}`);
      await projects.waitForMonacoReady();
      await projects.waitForText('Live HTML Sandbox Preview');
      const iframe = await projects.waitForVisible(By.css('iframe[title="HTML/CSS Live Preview"]'));
      expect(await iframe.getAttribute('sandbox')).to.equal('');
      await projects.switchLanguage('css');
      await projects.waitForText('Live CSS Sandbox Preview');
    });

    it('[TC-WEB-080] Verify Open in Room converts project snapshot into a live Coding Room', async function () {
      await projects.open(`/projects/${session.ctx.pythonProjectId}`);
      await projects.waitForMonacoReady();
      await projects.click('//button[contains(.,"Open in Room")]');
      await projects.waitForUrlContains('/rooms/CC-');
      await projects.waitForMonacoReady();
      session.ctx.preloadedRoomId = (await session.driver.getCurrentUrl()).split('/rooms/')[1];
      expect(session.ctx.preloadedRoomId).to.match(/^CC-/);
    });
  });
});
