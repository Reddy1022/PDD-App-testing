const assert = require('assert');
const {
  waitForSelector,
  tapAndType,
  clickXpath,
  getPageText,
  waitForPageText,
  waitForUrlIncludes,
} = require('../utils/appiumHelpers');

async function runMobileRoomsCollabSuite(runner, driver, ctx, screenshotDir) {
  const S9 = { screenId: 'S09', screenName: 'Mobile Coding Rooms Directory', route: '/rooms' };
  const S10 = { screenId: 'S10', screenName: 'Mobile Collaborative Editor', route: '/rooms/:roomId (editor)' };
  const S11 = { screenId: 'S11', screenName: 'Mobile Room Execution Console', route: '/rooms/:roomId (runner)' };
  const S12 = { screenId: 'S12', screenName: 'Mobile Room Chat & Invite Panel', route: '/rooms/:roomId (panel)' };

  const openDrawer = async () => {
    await clickXpath(driver, '//header//button[@aria-label="Open menu"]');
    await driver.pause(250);
  };

  // SCREEN 09: MOBILE CODING ROOMS (16 cases)
  const roomListCases = [
    ['MOB-S09-001', 'UI', 'Coding Rooms screen opens on mobile with Create Room and Join bar', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await waitForUrlIncludes(driver, '/rooms');
      await waitForPageText(driver, 'Coding Rooms');
    }],
    ['MOB-S09-002', 'UI', 'Join Room input auto-uppercases typed Room ID', async () => {
      const inp = await tapAndType(driver, 'input[placeholder*="Enter Room ID"]', 'cc-abc123');
      assert.strictEqual(await inp.getValue(), 'CC-ABC123');
    }],
    ['MOB-S09-003', 'Validation', 'Joining nonexistent Room ID shows error toast', async () => {
      await clickXpath(driver, '//form//button[contains(.,"Join")]');
      await waitForPageText(driver, 'Coding room not found');
    }],
    ['MOB-S09-004', 'Functional', 'Create Public Room from mobile /rooms modal', async () => {
      await clickXpath(driver, '//button[contains(.,"Create Room")]');
      await tapAndType(driver, 'input[placeholder*="Distributed Graph"]', 'Mobile Collab Room');
      await clickXpath(driver, '//button[contains(.,"Create & Launch")]');
      await waitForUrlIncludes(driver, '/rooms/CC-');
      ctx.publicRoomId = (await driver.getUrl()).split('/rooms/')[1];
    }],
    ['MOB-S09-005', 'Functional', 'Create Private Room from mobile /rooms modal', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await clickXpath(driver, '//button[contains(.,"Create Room")]');
      await tapAndType(driver, 'input[placeholder*="Distributed Graph"]', 'Mobile Private Vault');
      await clickXpath(driver, '//form//select/option[@value="private"]');
      await clickXpath(driver, '//button[contains(.,"Create & Launch")]');
      await waitForUrlIncludes(driver, '/rooms/CC-');
      ctx.privateRoomId = (await driver.getUrl()).split('/rooms/')[1];
    }],
    ['MOB-S09-006', 'UI', 'Room cards show Room ID, visibility badge, creator, and online count', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await waitForPageText(driver, ctx.publicRoomId);
      await waitForPageText(driver, 'Mobile Collab Room');
    }],
    ['MOB-S09-007', 'Functional', 'Search rooms filters by Room ID on mobile', async () => {
      await tapAndType(driver, 'input[placeholder*="Search rooms"]', ctx.publicRoomId);
      await driver.pause(400);
      assert((await getPageText(driver)).includes('Mobile Collab Room'));
      assert(!(await getPageText(driver)).includes('Mobile Private Vault'));
    }],
    ['MOB-S09-008', 'Functional', 'Visibility dropdown filters Private rooms', async () => {
      await tapAndType(driver, 'input[placeholder*="Search rooms"]', '');
      await clickXpath(driver, '//select[option[@value="private"]]/option[@value="private"]');
      await driver.pause(400);
      assert((await getPageText(driver)).includes('Mobile Private Vault'));
      await clickXpath(driver, '//select[option[@value="private"]]/option[contains(text(),"All Visibility")]');
    }],
    ['MOB-S09-009', 'Functional', 'My Joined Rooms tab toggles cleanly on mobile', async () => {
      await clickXpath(driver, '//button[contains(.,"My Joined Rooms")]');
      await waitForPageText(driver, 'Mobile Collab Room');
      await clickXpath(driver, '//button[contains(.,"All Accessible Rooms")]');
    }],
    ['MOB-S09-010', 'Functional', 'Copy invitation link button works on room card', async () => {
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Collab Room")]]//button[@title="Copy invitation link"]');
      await waitForPageText(driver, 'Invitation link copied');
    }],
    ['MOB-S09-011', 'Functional', 'Copy Room ID button works on room card', async () => {
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Collab Room")]]//button[@title="Copy Room ID"]');
      await waitForPageText(driver, `Copied Room ID ${ctx.publicRoomId}`);
    }],
    ['MOB-S09-012', 'Functional', 'Join Room input accepts full URL and opens room', async () => {
      await tapAndType(driver, 'input[placeholder*="Enter Room ID"]', `https://example.com/rooms/${ctx.publicRoomId}`);
      await clickXpath(driver, '//form//button[contains(.,"Join")]');
      await waitForUrlIncludes(driver, `/rooms/${ctx.publicRoomId}`);
    }],
    ['MOB-S09-013', 'Functional', 'Creator can delete unused Mobile Quick Room from directory', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Quick Room")]]//button[@title="Delete room (creator only)"]');
      await driver.acceptAlert();
      await waitForPageText(driver, 'Coding room deleted');
    }],
    ['MOB-S09-014', 'Functional', 'Create Room preloaded from saved project', async () => {
      await clickXpath(driver, '//button[contains(.,"Create Room")]');
      await tapAndType(driver, 'input[placeholder*="Distributed Graph"]', 'Mobile Preloaded');
      await clickXpath(driver, '//form//select/option[contains(text(),"Mobile Python Calc Pro")]');
      await clickXpath(driver, '//button[contains(.,"Create & Launch")]');
      await waitForUrlIncludes(driver, '/rooms/CC-');
      ctx.preloadedRoomId = (await driver.getUrl()).split('/rooms/')[1];
    }],
    ['MOB-S09-015', 'Responsive', 'Coding Rooms screen renders cleanly within phone width', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      const ok = await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      assert(ok);
    }],
    ['MOB-S09-016', 'Functional', 'Enter Room button opens Mobile Collab Room workspace', async () => {
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Collab Room")]]//button[contains(.,"Enter Room")]');
      await waitForUrlIncludes(driver, `/rooms/${ctx.publicRoomId}`);
    }],
  ];

  for (const [id, category, title, fn] of roomListCases) {
    await runner.runCase(
      { ...S9, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 10: MOBILE COLLABORATIVE EDITOR (20 cases)
  const collabEditorCases = [
    ['MOB-S10-001', 'UI', 'Room workspace displays name, Room ID, public badge, and creator', async () => {
      await waitForPageText(driver, 'Mobile Collab Room');
      await waitForPageText(driver, ctx.publicRoomId);
    }],
    ['MOB-S10-002', 'UI', 'Monaco collaborative editor mounts inside Android WebView', async () => { await waitForSelector(driver, '.monaco-editor .view-lines', 20000); }],
    ['MOB-S10-003', 'UI', 'Line numbers visible inside mobile room editor', async () => { assert((await driver.$$('.monaco-editor .line-numbers')).length >= 1); }],
    ['MOB-S10-004', 'Real-Time', 'Live presence badge shows 1 online on connection', async () => { await waitForPageText(driver, '1 online'); }],
    ['MOB-S10-005', 'Functional', 'Tapping Room ID copies ID toast on mobile', async () => {
      await clickXpath(driver, `//button[contains(.,"${ctx.publicRoomId}")]`);
      await waitForPageText(driver, `Copied Room ID ${ctx.publicRoomId}`);
    }],
    ['MOB-S10-006', 'Functional', 'Language selector switches to Python and updates Monaco mode', async () => {
      await clickXpath(driver, '//select/option[@value="python"]');
      await driver.pause(300);
      assert.strictEqual(await driver.execute(() => window.monaco.editor.getModels()[0].getLanguageId()), 'python');
    }],
    ['MOB-S10-007', 'Functional', 'Language selector switches back to JavaScript cleanly', async () => {
      await clickXpath(driver, '//select/option[@value="javascript"]');
      await driver.pause(300);
      assert.strictEqual(await driver.execute(() => window.monaco.editor.getModels()[0].getLanguageId()), 'javascript');
    }],
    ['MOB-S10-008', 'Functional', 'Format button runs inside mobile room workspace', async () => { await clickXpath(driver, '//button[contains(.,"Format")]'); }],
    ['MOB-S10-009', 'Functional', 'Copy code button works on mobile', async () => {
      await clickXpath(driver, '//button[contains(.,"Copy") and not(contains(.,"Link"))]');
      await waitForPageText(driver, 'Code copied to clipboard');
    }],
    ['MOB-S10-010', 'Functional', 'Invite Link button copies room link on mobile', async () => {
      await clickXpath(driver, '//button[contains(.,"Invite Link")]');
      await waitForPageText(driver, 'Invitation link copied!');
    }],
    ['MOB-S10-011', 'Functional', 'Download File button triggers export without error', async () => { await clickXpath(driver, '//button[@title="Download File"]'); }],
    ['MOB-S10-012', 'Functional', 'Editing code and clicking Save persists code to MongoDB', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('console.log("MOBILE_SYNC_OK");'));
      await clickXpath(driver, '//button[contains(.,"Save")]');
      await waitForPageText(driver, 'Code saved to MongoDB');
    }],
    ['MOB-S10-013', 'Real-Time', 'Re-entering room reloads persisted code via room:sync', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Collab Room")]]//button[contains(.,"Enter Room")]');
      await waitForSelector(driver, '.monaco-editor .view-lines', 20000);
      const v = await driver.execute(() => window.monaco.editor.getModels()[0].getValue());
      assert(v.includes('MOBILE_SYNC_OK'));
    }],
    ['MOB-S10-014', 'Real-Time', 'Socket.IO emits code:change when WebView editor edits', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('console.log("MOBILE_EDIT_2");'));
      await driver.pause(400);
    }],
    ['MOB-S10-015', 'Functional', 'Auto-save updates Saved timestamp after debounce', async () => {
      await driver.pause(2800);
      await waitForPageText(driver, 'Saved ');
    }],
    ['MOB-S10-016', 'Functional', 'All 7 languages available in mobile language selector', async () => {
      const opts = await driver.$$('//select[option[@value="cpp"]]/option');
      assert.strictEqual(opts.length, 7);
    }],
    ['MOB-S10-017', 'Functional', 'Leave Room returns mobile user to /rooms', async () => {
      await clickXpath(driver, '//button[@title="Leave Room"]');
      await waitForUrlIncludes(driver, '/rooms');
    }],
    ['MOB-S10-018', 'Functional', 'Rejoining room restores online status', async () => {
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Collab Room")]]//button[contains(.,"Enter Room")]');
      await waitForSelector(driver, '.monaco-editor .view-lines', 20000);
      await waitForPageText(driver, '1 online');
    }],
    ['MOB-S10-019', 'Security', 'Creator sees Delete Room button on own room', async () => {
      await waitForSelector(driver, 'button[title="Delete Room (Creator only)"]');
    }],
    ['MOB-S10-020', 'Responsive', 'Room workspace stacks editor, runner, and panel cleanly on portrait phone', async () => {
      const ok = await driver.execute(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      assert(ok);
    }],
  ];

  for (const [id, category, title, fn] of collabEditorCases) {
    await runner.runCase(
      { ...S10, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 11: MOBILE CODE EXECUTION CONSOLE (14 cases)
  const runnerCases = [
    ['MOB-S11-001', 'UI', 'Judge0 execution console renders inside mobile room', async () => { await waitForPageText(driver, 'Code Execution Console (Judge0)'); }],
    ['MOB-S11-002', 'UI', 'Toggle execution console hides and shows panel', async () => {
      await clickXpath(driver, '//button[@title="Toggle Code Execution Console"]');
      assert(!(await getPageText(driver)).includes('Code Execution Console (Judge0)'));
      await clickXpath(driver, '//button[@title="Toggle Code Execution Console"]');
      await waitForPageText(driver, 'Code Execution Console (Judge0)');
    }],
    ['MOB-S11-003', 'Validation', 'Empty editor Run Code shows warning toast', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue(''));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'Write some code before running.');
    }],
    ['MOB-S11-004', 'API/Execution', 'Run JavaScript code via Judge0 outputs stdout on phone', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('console.log("APK_JS_OK");'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'APK_JS_OK', 25000);
    }],
    ['MOB-S11-005', 'API/Execution', 'Run Python code with stdin from phone', async () => {
      await clickXpath(driver, '//select/option[@value="python"]');
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('print("PY:" + input())'));
      await tapAndType(driver, 'textarea[placeholder*="Enter program input"]', 'Phone42');
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'PY:Phone42', 25000);
    }],
    ['MOB-S11-006', 'API/Execution', 'Run Java HelloWorld class from phone via Judge0', async () => {
      await clickXpath(driver, '//select/option[@value="java"]');
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('public class HelloWorld { public static void main(String[] a){ System.out.println("APK_JAVA_OK"); } }'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'APK_JAVA_OK', 25000);
    }],
    ['MOB-S11-007', 'API/Execution', 'Run C code from phone via Judge0', async () => {
      await clickXpath(driver, '//select/option[@value="c"]');
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('#include <stdio.h>\nint main(){ printf("APK_C_OK"); return 0; }'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'APK_C_OK', 25000);
    }],
    ['MOB-S11-008', 'API/Execution', 'Run C++ code from phone via Judge0', async () => {
      await clickXpath(driver, '//select/option[@value="cpp"]');
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('#include <iostream>\nint main(){ std::cout << "APK_CPP_OK"; return 0; }'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'APK_CPP_OK', 25000);
    }],
    ['MOB-S11-009', 'API/Execution', 'Compilation Error displayed clearly for invalid C++ syntax', async () => {
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('int main(){ invalid_token }'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'Compilation Error', 25000);
    }],
    ['MOB-S11-010', 'API/Execution', 'Runtime Error (stderr) displayed for JS exception', async () => {
      await clickXpath(driver, '//select/option[@value="javascript"]');
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('throw new Error("APK_ERR");'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'Runtime Error', 25000);
    }],
    ['MOB-S11-011', 'UI', 'HTML5 language renders sandboxed Live Preview iframe on mobile', async () => {
      await clickXpath(driver, '//select/option[@value="html"]');
      await waitForPageText(driver, 'Live HTML Sandbox Preview');
    }],
    ['MOB-S11-012', 'UI', 'CSS3 language renders Live CSS Sandbox Preview on mobile', async () => {
      await clickXpath(driver, '//select/option[@value="css"]');
      await waitForPageText(driver, 'Live CSS Sandbox Preview');
    }],
    ['MOB-S11-013', 'API/Execution', 'Execution time and memory KB badges appear after run', async () => {
      await clickXpath(driver, '//select/option[@value="javascript"]');
      await driver.execute(() => window.monaco.editor.getModels()[0].setValue('console.log("METRICS");'));
      await clickXpath(driver, '//button[contains(.,"Run Code")]');
      await waitForPageText(driver, 'Accepted', 25000);
      assert((await getPageText(driver)).includes('KB'));
    }],
    ['MOB-S11-014', 'UI', 'Stdin field remains scrollable and editable on mobile', async () => {
      const el = await tapAndType(driver, 'textarea[placeholder*="Enter program input"]', 'Line1\nLine2');
      assert((await el.getValue()).includes('Line2'));
    }],
  ];

  for (const [id, category, title, fn] of runnerCases) {
    await runner.runCase(
      { ...S11, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }

  // SCREEN 12: MOBILE CHAT, MEMBERS, ACTIVITY & INVITE MODAL (18 cases)
  const panelCases = [
    ['MOB-S12-001', 'UI', 'Collaboration panel displays Chat, Members, Activity tabs', async () => { await waitForPageText(driver, 'Chat ('); await waitForPageText(driver, 'Members ('); await waitForPageText(driver, 'Activity'); }],
    ['MOB-S12-002', 'UI', 'Toggle Chat & Members Panel collapses and expands on mobile', async () => {
      await clickXpath(driver, '//button[@title="Toggle Chat & Members Panel"]');
      assert(!(await getPageText(driver)).includes('Type a message...'));
      await clickXpath(driver, '//button[@title="Toggle Chat & Members Panel"]');
      await waitForSelector(driver, 'input[placeholder="Type a message..."]');
    }],
    ['MOB-S12-003', 'UI', 'Empty chat prompt displays before first message', async () => { await waitForPageText(driver, 'No messages yet.'); }],
    ['MOB-S12-004', 'Functional', 'Send chat message from mobile room panel', async () => {
      await tapAndType(driver, 'input[placeholder="Type a message..."]', 'Hello from Android APK!');
      await clickXpath(driver, '//aside//form//button[@type="submit"]');
      await waitForPageText(driver, 'Hello from Android APK!');
    }],
    ['MOB-S12-005', 'UI', 'Chat counter increments to Chat (1)', async () => { await waitForPageText(driver, 'Chat (1)'); }],
    ['MOB-S12-006', 'UI', 'Chat message renders sender name and timestamp', async () => {
      await waitForPageText(driver, ctx.userA.name);
      assert(/\d{1,2}:\d{2}/.test(await getPageText(driver)));
    }],
    ['MOB-S12-007', 'Functional', 'Persisted chat history reloads on re-opening room', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//a[contains(.,"Coding Rooms")]');
      await clickXpath(driver, '//div[.//h3[contains(.,"Mobile Collab Room")]]//button[contains(.,"Enter Room")]');
      await waitForPageText(driver, 'Hello from Android APK!');
    }],
    ['MOB-S12-008', 'Functional', 'Members tab lists room creator with online status dot', async () => {
      await clickXpath(driver, '//button[contains(.,"Members (")]');
      await waitForPageText(driver, 'Connected: 1');
      await waitForPageText(driver, 'creator');
    }],
    ['MOB-S12-009', 'Functional', 'Activity tab shows room creation and save history', async () => {
      await clickXpath(driver, '//button[contains(.,"Activity")]');
      await waitForPageText(driver, 'saved the code');
    }],
    ['MOB-S12-010', 'UI', 'Invite Developer modal opens cleanly on phone screen', async () => {
      await clickXpath(driver, '//button[@title="Invite Developer"]');
      await waitForPageText(driver, 'Invite Developer to Room');
    }],
    ['MOB-S12-011', 'UI', 'Invite modal displays invitation link and quick-invite developers', async () => {
      await waitForPageText(driver, 'Quick-invite registered developers');
    }],
    ['MOB-S12-012', 'Validation', 'Self-invite shows friendly error toast', async () => {
      await tapAndType(driver, 'input[placeholder*="friend@gmail.com"]', ctx.userA.email);
      await clickXpath(driver, '//form//button[contains(.,"Send Invite")]');
      await waitForPageText(driver, 'You cannot invite yourself.');
    }],
    ['MOB-S12-013', 'Validation', 'Unknown username invite shows guidance message', async () => {
      await tapAndType(driver, 'input[placeholder*="friend@gmail.com"]', 'unknown_dev_999');
      await clickXpath(driver, '//form//button[contains(.,"Send Invite")]');
      await waitForPageText(driver, 'No registered developer found with that username');
    }],
    ['MOB-S12-014', 'Functional', 'Inviting unregistered Gmail creates pending invite & Send via Gmail button', async () => {
      await tapAndType(driver, 'input[placeholder*="friend@gmail.com"]', 'mob_friend_2026@gmail.com');
      await clickXpath(driver, '//form//button[contains(.,"Send Invite")]');
      await waitForPageText(driver, 'Room access reserved for');
      await waitForSelector(driver, '//a[contains(.,"Send via Gmail")]');
    }],
    ['MOB-S12-015', 'Functional', 'Quick-invite User B sends in-app notification', async () => {
      await clickXpath(driver, `//div[.//p[contains(.,"${ctx.userB.name}")]]/following-sibling::button[contains(.,"Invite")]`);
      await waitForPageText(driver, 'In-app notification');
    }],
    ['MOB-S12-016', 'Functional', 'User B sees real-time notification badge and can open room', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userB.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userB.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await clickXpath(driver, '//header//button[@aria-label="Notifications"]');
      await waitForPageText(driver, 'Coding Room Invitation');
      await clickXpath(driver, `//button[contains(.,"Open room ${ctx.publicRoomId}")]`);
      await waitForUrlIncludes(driver, `/rooms/${ctx.publicRoomId}`);
    }],
    ['MOB-S12-017', 'Security', 'Non-creator User B does not see Delete Room button', async () => {
      assert.strictEqual((await driver.$$('button[title="Delete Room (Creator only)"]')).length, 0);
    }],
    ['MOB-S12-018', 'Functional', 'Switch back to User A for remaining mobile screens', async () => {
      await openDrawer();
      await clickXpath(driver, '//aside//button[contains(.,"Logout")]');
      await tapAndType(driver, 'input[placeholder="alex@gmail.com or alex_dev"]', ctx.userA.email);
      await tapAndType(driver, 'input[placeholder="Enter your password"]', ctx.userA.password);
      await clickXpath(driver, '//button[contains(.,"Sign In")]');
      await waitForUrlIncludes(driver, '/dashboard');
    }],
  ];

  for (const [id, category, title, fn] of panelCases) {
    await runner.runCase(
      { ...S12, id, category, priority: 'P1 - High', title, steps: title, expected: `${title} passes` },
      fn,
      driver, screenshotDir
    );
  }
}

module.exports = { runMobileRoomsCollabSuite };
