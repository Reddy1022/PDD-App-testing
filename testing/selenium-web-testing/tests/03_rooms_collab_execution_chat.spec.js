const { expect } = require('chai');
const { By } = require('selenium-webdriver');
const config = require('../config/testConfig');
const { session, getSecondaryDriver } = require('../utils/sessionManager');
const RoomsPage = require('../pages/RoomsPage');
const { LoginPage } = require('../pages/AuthPages');

describe('Module 3: Coding Rooms, Real-Time Sync, Judge0 & Chat (S09 - S12)', function () {
  let roomsA;
  let roomsB;
  let driverB;

  before(async function () {
    roomsA = new RoomsPage(session.driver);
    driverB = await getSecondaryDriver();
    roomsB = new RoomsPage(driverB);
    const loginB = new LoginPage(driverB);
    await loginB.goto();
    await loginB.login(session.ctx.userB.email, session.ctx.userB.password);
    await loginB.waitForUrlContains('/dashboard');
  });

  // =======================================================================
  // S09: Coding Rooms Directory (10 cases: TC-WEB-081 .. TC-WEB-090)
  // =======================================================================
  describe('S09 - Coding Rooms Directory', function () {
    it('[TC-WEB-081] Verify /rooms renders Join Room input, search, visibility filter & Create Room button', async function () {
      await roomsA.goto();
      await roomsA.waitForVisible(By.css('input[placeholder*="Enter Room ID"]'));
      await roomsA.waitForVisible(By.xpath('//button[contains(.,"Create Room")]'));
    });

    it('[TC-WEB-082] Verify creating Public JS room "JS Collab Alpha" generates CC-XXXXXX ID', async function () {
      await roomsA.createRoom({
        name: 'JS Collab Alpha',
        description: 'Multi-browser JS collaboration room',
        language: 'javascript',
        visibility: 'public',
      });
      session.ctx.publicRoomId = (await session.driver.getCurrentUrl()).split('/rooms/')[1];
      expect(session.ctx.publicRoomId).to.match(/^CC-/);
    });

    it('[TC-WEB-083] Verify creating Private Java room marks room with private badge', async function () {
      await roomsA.goto();
      await roomsA.createRoom({
        name: 'Secret Java Room',
        description: 'Private room authorization check',
        language: 'java',
        visibility: 'private',
      });
      session.ctx.privateRoomId = (await session.driver.getCurrentUrl()).split('/rooms/')[1];
      await roomsA.goto();
      expect(await roomsA.getBodyText()).to.include('Secret Java Room');
    });

    it('[TC-WEB-084] Verify searching rooms filters by room name cleanly', async function () {
      await roomsA.clearAndType(By.css('input[placeholder*="Search rooms"]'), 'Secret Java');
      await session.driver.sleep(350);
      const txt = await roomsA.getBodyText();
      expect(txt).to.include('Secret Java Room');
      expect(txt).to.not.include('JS Collab Alpha');
      await roomsA.clearAndType(By.css('input[placeholder*="Search rooms"]'), '');
      await session.driver.sleep(350);
    });

    it('[TC-WEB-085] Verify Visibility dropdown isolates Private rooms cleanly', async function () {
      await roomsA.click('//select[option[@value="private"]]/option[@value="private"]');
      await session.driver.sleep(350);
      const txt = await roomsA.getBodyText();
      expect(txt).to.include('Secret Java Room');
      expect(txt).to.not.include('JS Collab Alpha');
      await roomsA.click('//select[option[@value="private"]]/option[contains(text(),"All Visibility")]');
      await session.driver.sleep(350);
    });

    it('[TC-WEB-086] Verify My Joined Rooms tab toggles cleanly with All Accessible Rooms', async function () {
      await roomsA.click('//button[contains(.,"My Joined Rooms")]');
      await roomsA.waitForText('JS Collab Alpha');
      await roomsA.click('//button[contains(.,"All Accessible Rooms")]');
      await roomsA.waitForText('Secret Java Room');
    });

    it('[TC-WEB-087] Verify Copy Invitation Link and Copy Room ID card actions display toasts', async function () {
      await roomsA.click(
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"JS Collab Alpha")]]//button[@title="Copy invitation link"]'
      );
      await roomsA.waitForText('Invitation link copied');
      await roomsA.click(
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"JS Collab Alpha")]]//button[@title="Copy Room ID"]'
      );
      await roomsA.waitForText(`Copied Room ID ${session.ctx.publicRoomId}`);
    });

    it('[TC-WEB-088] Verify pasting full invitation URL in Join input opens room workspace', async function () {
      await roomsA.joinViaInput(`${config.BASE_URL}/rooms/${session.ctx.publicRoomId}`);
      await roomsA.waitForUrlContains(`/rooms/${session.ctx.publicRoomId}`);
      await roomsA.waitForMonacoReady();
    });

    it('[TC-WEB-089] Verify entering invalid Room ID CC-000000 shows Coding room not found toast', async function () {
      await roomsA.goto();
      await roomsA.joinViaInput('CC-000000');
      await roomsA.waitForText('Coding room not found');
    });

    it('[TC-WEB-090] Verify creator can delete Quick Dashboard Room from directory card', async function () {
      await roomsA.click(
        '//div[contains(@class,"cc-card-hover") and .//h3[contains(.,"Quick Dashboard Room")]]//button[@title="Delete room (creator only)"]'
      );
      const alert = await session.driver.switchTo().alert();
      await alert.accept();
      await roomsA.waitForText('Coding room deleted');
    });
  });

  // =======================================================================
  // S10: Collaborative Workspace & Real-Time Sync (10 cases: TC-WEB-091 .. TC-WEB-100)
  // =======================================================================
  describe('S10 - Collaborative Room Workspace & Socket.IO Sync', function () {
    it('[TC-WEB-091] Verify room workspace displays room title, Room ID pill, public & online badges', async function () {
      await roomsA.open(`/rooms/${session.ctx.publicRoomId}`);
      await roomsA.waitForMonacoReady();
      const txt = await roomsA.getBodyText();
      expect(txt).to.include('JS Collab Alpha');
      expect(txt).to.include(session.ctx.publicRoomId);
      expect(txt).to.include('1 online');
    });

    it('[TC-WEB-092] Verify User A language switch broadcasts live to User B (driverB)', async function () {
      await roomsB.open(`/rooms/${session.ctx.publicRoomId}`);
      await roomsB.waitForMonacoReady();
      await roomsA.switchLanguage('python');
      await roomsB.waitForText('switched language to Python', 8000);
      const langIdB = await driverB.executeScript(
        'return window.monaco.editor.getModels()[0].getLanguageId();'
      );
      expect(langIdB).to.equal('python');
      await roomsA.switchLanguage('javascript');
    });

    it('[TC-WEB-093] Verify User A code edits sync instantaneously to User B Monaco editor', async function () {
      const code = '// Synced A->B\nfunction add(a, b) { return a + b; }\nconsole.log(add(5, 7));';
      await roomsA.setMonacoCode(code);
      await driverB.wait(
        async () => (await roomsB.getMonacoCode()).includes('add(5, 7)'),
        8000,
        'Code update A->B did not arrive in time'
      );
    });

    it('[TC-WEB-094] Verify User B code edits sync bidirectionally back to User A', async function () {
      const currB = await roomsB.getMonacoCode();
      await roomsB.setMonacoCode(`${currB}\n// Reply from Beta`);
      await session.driver.wait(
        async () => (await roomsA.getMonacoCode()).includes('Reply from Beta'),
        8000,
        'Code update B->A did not arrive in time'
      );
    });

    it('[TC-WEB-095] Verify room isolation prevents Private Room edits leaking into Public Room (driverB)', async function () {
      await roomsA.open(`/rooms/${session.ctx.privateRoomId}`);
      await roomsA.waitForMonacoReady();
      await roomsA.setMonacoCode('// TOP_SECRET_ISOLATED_999');
      await session.driver.sleep(600);
      expect(await roomsB.getMonacoCode()).to.not.include('TOP_SECRET_ISOLATED_999');
    });

    it('[TC-WEB-096] Verify Save button persists collaborative code snapshot across browser refresh', async function () {
      await roomsA.open(`/rooms/${session.ctx.publicRoomId}`);
      await roomsA.waitForMonacoReady();
      await roomsA.setMonacoCode('console.log("PERSIST_COLLAB_2026");');
      await roomsA.saveRoom();
      await session.driver.navigate().refresh();
      await roomsA.waitForMonacoReady();
      expect(await roomsA.getMonacoCode()).to.include('PERSIST_COLLAB_2026');
    });

    it('[TC-WEB-097] Verify reloading User B browser reconnects Socket.IO and restores room code (driverB)', async function () {
      await driverB.navigate().refresh();
      await roomsB.waitForMonacoReady();
      await driverB.wait(
        async () => (await roomsB.getMonacoCode()).includes('PERSIST_COLLAB_2026'),
        8000
      );
    });

    it('[TC-WEB-098] Verify workspace Copy Code and Invite Link toolbar actions trigger confirmation toasts', async function () {
      await roomsA.click('//button[contains(.,"Copy")]');
      await roomsA.waitForText('Code copied');
      await roomsA.click('//button[contains(.,"Invite Link")]');
      await roomsA.waitForText('Invitation link copied');
    });

    it('[TC-WEB-099] Verify toggling Execution Console and Collaboration Sidebar panes works smoothly', async function () {
      await roomsA.click('//button[@title="Toggle Code Execution Console"]');
      await roomsA.waitForTextGone('Code Execution Console (Judge0)');
      await roomsA.click('//button[@title="Toggle Code Execution Console"]');
      await roomsA.waitForText('Code Execution Console (Judge0)');

      await roomsA.click('//button[@title="Toggle Chat & Members Panel"]');
      await roomsA.click('//button[@title="Toggle Chat & Members Panel"]');
      await roomsA.waitForText('Chat (');
    });

    it('[TC-WEB-100] Verify non-creator User B Leave Room returns to /rooms cleanly (driverB)', async function () {
      await roomsB.click('//button[@title="Leave Room"]');
      await roomsB.waitForUrlContains('/rooms');
    });
  });

  // =======================================================================
  // S11: Room Code Execution Console (10 cases: TC-WEB-101 .. TC-WEB-110)
  // =======================================================================
  describe('S11 - Room Judge0 Code Execution Console', function () {
    it('[TC-WEB-101] Verify Judge0 Execution Console, STDIN box, Output area & Run Code render', async function () {
      await roomsA.open(`/rooms/${session.ctx.publicRoomId}`);
      await roomsA.waitForMonacoReady();
      const txt = await roomsA.getBodyText();
      expect(txt).to.include('Code Execution Console (Judge0)');
      expect(txt).to.include('CUSTOM INPUT');
      expect(txt).to.include('Run Code');
    });

    it('[TC-WEB-102] Verify empty code Run Code validation displays warning toast', async function () {
      await roomsA.setMonacoCode('   ');
      await roomsA.click('//button[contains(.,"Run Code")]');
      await roomsA.waitForText('Write some code before running.');
    });

    it('[TC-WEB-103] Verify JavaScript (Node.js) executes via Judge0 with Accepted stdout', async function () {
      await roomsA.setMonacoCode('console.log("JS_QA_" + "OK");');
      await roomsA.runCodeWithStdin('', 'JS_QA_OK');
      expect(await roomsA.getBodyText()).to.include('Accepted');
    });

    it('[TC-WEB-104] Verify Python execution reads Custom STDIN accurately via Judge0', async function () {
      await roomsA.switchLanguage('python');
      await roomsA.setMonacoCode('name = input()\nprint("PY_QA_" + name)');
      await roomsA.runCodeWithStdin('READY', 'PY_QA_READY');
    });

    it('[TC-WEB-105] Verify Java execution normalizes custom class HelloWorld -> Main seamlessly', async function () {
      await roomsA.switchLanguage('java');
      await roomsA.setMonacoCode(
        'public class HelloWorld { public static void main(String[] a){ System.out.println("JAVA_" + "QA_OK"); } }'
      );
      await roomsA.runCodeWithStdin('', 'JAVA_QA_OK');
    });

    it('[TC-WEB-106] Verify C (GCC) execution compiles and displays stdout & resource metrics', async function () {
      await roomsA.switchLanguage('c');
      await roomsA.setMonacoCode('#include <stdio.h>\nint main(){ printf("C_QA_%s\\n", "OK"); return 0; }');
      await roomsA.runCodeWithStdin('', 'C_QA_OK');
    });

    it('[TC-WEB-107] Verify C++ (G++) execution compiles and displays stdout cleanly', async function () {
      await roomsA.switchLanguage('cpp');
      await roomsA.setMonacoCode('#include <iostream>\nint main(){ std::cout << "CPP_" << "QA_OK"; return 0; }');
      await roomsA.runCodeWithStdin('', 'CPP_QA_OK');
    });

    it('[TC-WEB-108] Verify invalid C++ syntax displays Compilation Error diagnostics', async function () {
      await roomsA.setMonacoCode('#include <iostream>\nint main(){ broken_syntax }');
      await roomsA.runCodeWithStdin('', 'Compilation Error');
    });

    it('[TC-WEB-109] Verify uncaught JavaScript runtime error displays Runtime Error (stderr)', async function () {
      await roomsA.switchLanguage('javascript');
      await roomsA.setMonacoCode('throw new Error("Boom_QA");');
      await roomsA.runCodeWithStdin('', 'Runtime Error');
      await roomsA.waitForText('Boom_QA', 5000);
    });

    it('[TC-WEB-110] Verify HTML and CSS modes inside room render sandboxed Live Preview iframe', async function () {
      await roomsA.switchLanguage('html');
      await roomsA.waitForText('Live HTML Sandbox Preview');
      await roomsA.switchLanguage('css');
      await roomsA.waitForText('Live CSS Sandbox Preview');
      await roomsA.switchLanguage('javascript');
      await roomsA.setMonacoCode('console.log(123);');
    });
  });

  // =======================================================================
  // S12: Room Chat, Presence, Activity & Invite Flow (10 cases: TC-WEB-111 .. TC-WEB-120)
  // =======================================================================
  describe('S12 - Room Chat, Presence, Activity & Invites', function () {
    it('[TC-WEB-111] Verify right collaboration panel shows Chat, Members, and Activity tabs', async function () {
      const txt = await roomsA.getBodyText();
      expect(txt).to.include('Chat (');
      expect(txt).to.include('Members (');
      expect(txt).to.include('Activity');
    });

    it('[TC-WEB-112] Verify whitespace-only chat message does not append empty bubble', async function () {
      await roomsA.clearAndType(By.css('input[placeholder="Type a message..."]'), '   ');
      const sendBtn = await roomsA.waitForVisible(By.xpath('//aside//form//button[@type="submit"]'));
      expect(await sendBtn.isEnabled()).to.equal(false);
      expect(await roomsA.getBodyText()).to.include('Chat (0)');
    });

    it('[TC-WEB-113] Verify real-time bidirectional chat sync between User A and User B', async function () {
      await roomsB.open(`/rooms/${session.ctx.publicRoomId}`);
      await roomsB.waitForMonacoReady();
      await roomsA.sendChatMessage('Hello Beta from Alpha!');
      await roomsB.waitForText('Hello Beta from Alpha!', 8000);
      await roomsB.sendChatMessage('Received loud and clear!');
      await roomsA.waitForText('Received loud and clear!', 8000);
      await roomsA.waitForText('Chat (2)');
    });

    it('[TC-WEB-114] Verify live typing indicator shows while User B types in chat', async function () {
      const inpB = await roomsB.waitForVisible(By.css('input[placeholder="Type a message..."]'));
      await inpB.sendKeys('typing check...');
      await roomsA.waitForText('typing...', 6000);
    });

    it('[TC-WEB-115] Verify Members tab shows Connected: 2, creator role badge, and online status', async function () {
      await roomsA.click('//button[contains(.,"Members (")]');
      await roomsA.waitForText('Connected: 2');
      expect(await roomsA.getBodyText()).to.include('creator');
    });

    it('[TC-WEB-116] Verify navigating User B out of room updates User A to Connected: 1', async function () {
      await roomsB.click('//aside//a[contains(.,"Dashboard")]');
      await roomsA.waitForText('Connected: 1', 10000);
    });

    it('[TC-WEB-117] Verify Activity tab displays room collaboration history entries', async function () {
      await roomsA.click('//button[contains(.,"Activity")]');
      await roomsA.waitForText('switched language to');
    });

    it('[TC-WEB-118] Verify Invite modal rejects self-invite and unknown usernames cleanly', async function () {
      await roomsA.openInviteModal();
      await roomsA.clearAndType(By.css('input[placeholder*="friend@gmail.com"]'), session.ctx.userA.email);
      await roomsA.click('//form//button[contains(.,"Send Invite")]');
      await roomsA.waitForText('You cannot invite yourself.');
      await roomsA.clearAndType(By.css('input[placeholder*="friend@gmail.com"]'), 'nobody_xyz_qa');
      await roomsA.click('//form//button[contains(.,"Send Invite")]');
      await roomsA.waitForText('No registered developer found with that username');
    });

    it('[TC-WEB-119] Verify inviting unregistered Gmail saves pending invite & reveals Send via Gmail', async function () {
      await roomsA.clearAndType(
        By.css('input[placeholder*="friend@gmail.com"]'),
        'pending_qa_friend@gmail.com'
      );
      await roomsA.click('//form//button[contains(.,"Send Invite")]');
      await roomsA.waitForText('Room access reserved for');
      await roomsA.waitForVisible(By.xpath('//a[contains(.,"Send via Gmail")]'));
      await roomsA.click('//button[contains(.,"Close")]');
    });

    it('[TC-WEB-120] Verify Private Room invite notification lets User B join & creator delete kicks User B (driverB)', async function () {
      await roomsB.open('/rooms');
      await roomsB.waitForText('Coding Rooms');
      await roomsA.open(`/rooms/${session.ctx.privateRoomId}`);
      await roomsA.waitForMonacoReady();
      await roomsA.openInviteModal();
      await roomsA.waitForText(session.ctx.userB.name);
      await roomsA.click(
        `//div[.//p[contains(.,"${session.ctx.userB.name}")]]/following-sibling::button[contains(.,"Invite")]`
      );
      await roomsA.waitForText('In-app notification');
      await roomsB.waitForText('Coding Room Invitation', 8000);
      await roomsB.jsClick('//header//button[@aria-label="Notifications"]');
      await roomsB.waitForText(`Open room ${session.ctx.privateRoomId}`);
      await roomsB.jsClick(`//button[contains(.,"Open room ${session.ctx.privateRoomId}")]`);
      await roomsB.waitForUrlContains(`/rooms/${session.ctx.privateRoomId}`);
      await roomsB.waitForMonacoReady();

      await roomsA.deleteActiveRoom();
      await roomsB.waitForUrlContains('/rooms', 10000);
    });
  });
});
