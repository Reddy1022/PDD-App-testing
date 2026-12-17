const fs = require('fs');
const path = require('path');

/**
 * Generates the authoritative 275-unique-test-case catalog mapped 1-to-1 to:
 * - 170 Selenium WebDriver Mocha tests (10 distinct tests on each of S01..S17)
 * - 105 Appium Mobile WebdriverIO Mocha tests (covering all 28 Android/Hybrid modules)
 * Total: 275 unique test cases (within 250-300 requirement, >= 10 cases/screen on all 17 screens).
 */

const WEB_CASES = [
  // S01: Landing Page (10)
  ['TC-WEB-001','Landing Page','S01','Welcome / Landing Page','Page Load & Title','Verify root route loads HTTP 200 with CodeConnect title','Web server running','Navigate to /','URL=/','Title includes CodeConnect & Hero H1 visible','High','End-to-End'],
  ['TC-WEB-002','Landing Page','S01','Welcome / Landing Page','Brand Logo Visibility','Verify header logo SVG and CodeConnect wordmark render cleanly','On /','Inspect header logo','Brand="CodeConnect"','Logo & wordmark visible in top navbar','High','UI'],
  ['TC-WEB-003','Landing Page','S01','Welcome / Landing Page','Hero CTA Buttons','Verify Get Started and Live Workspace Sign In buttons navigate correctly','On /','Click Start Collaborating Free -> verify /register; return and click Sign In','Links=/register,/login','Navigates to /register and /login cleanly','High','Functional'],
  ['TC-WEB-004','Landing Page','S01','Welcome / Landing Page','Stats Strip Content','Verify 7+ Languages, Socket.IO Sync, and Judge0 stats render','On /','Inspect hero metric cards','Expected stats=7+,Socket.IO,Judge0','All three capability metrics display','Medium','UI'],
  ['TC-WEB-005','Landing Page','S01','Welcome / Landing Page','Interactive Code Preview','Verify mock room CC-9X4K2M Python merge_intervals snippet renders','On /','Inspect hero code preview card','Room=CC-9X4K2M','Code preview displays Python snippet with line styling','Medium','UX'],
  ['TC-WEB-006','Landing Page','S01','Welcome / Landing Page','Six Feature Cards','Verify all 6 feature cards render with icons and descriptions','On /','Scroll to features section and verify 6 headings','Count=6 cards','Real-Time Monaco, Cloud Execution, Live Chat, Presence, Projects, JWT visible','High','Functional'],
  ['TC-WEB-007','Landing Page','S01','Welcome / Landing Page','Dark Navy Typography & Contrast','Verify dark navy background color and readable heading font size','On /','Inspect body bg RGB & H1 computed font-size >= 30px','Expected bg R<30','Dark theme (#070b18 range) & legible H1 size verified','Medium','UI'],
  ['TC-WEB-008','Landing Page','S01','Welcome / Landing Page','Mobile Viewport Responsiveness','Verify zero horizontal overflow on 390x844 mobile viewport','Resize window to 390x844','Reload / and measure scrollWidth <= clientWidth','Viewport=390x844','No horizontal scrollbar on mobile layout','High','Responsive'],
  ['TC-WEB-009','Landing Page','S01','Welcome / Landing Page','Tablet Viewport Responsiveness','Verify multi-column layout adapts cleanly on 768x1024 tablet viewport','Resize window to 768x1024','Verify scrollWidth <= clientWidth and buttons clickable','Viewport=768x1024','Layout stacks without element clipping','Medium','Responsive'],
  ['TC-WEB-010','Landing Page','S01','Welcome / Landing Page','Keyboard Navigation & Landmarks','Verify Tab key moves focus through header links cleanly','On /','Press Tab from header and verify activeElement changes','Key=Tab','Interactive header controls receive visible focus','Medium','Accessibility'],

  // S02: Registration Page (10)
  ['TC-WEB-011','Registration','S02','User Registration Page','Form Fields & Labels','Verify Full Name, Username, Email, Password, Confirm Password fields and labels render','Navigate to /register','Inspect all 5 form inputs & labels','Fields=5','All required labels, icons, and Create Account CTA present','High','UI'],
  ['TC-WEB-012','Registration','S02','User Registration Page','Empty Form Submission','Verify browser validation blocks empty registration submission','On /register','Click Create Account with empty fields','Inputs=empty','Submission blocked; URL remains /register','High','Input Validation'],
  ['TC-WEB-013','Registration','S02','User Registration Page','Invalid Email Rejection','Verify malformed email prevents form submission','On /register','Enter invalid email "bad-email" and submit','Email="bad-email"','HTML5/app validation blocks invalid email','High','Negative'],
  ['TC-WEB-014','Registration','S02','User Registration Page','Short Password Boundary','Verify password < 6 chars triggers minimum length validation','On /register','Enter "12345" (5 chars) and submit','Password="12345"','Boundary below 6 chars blocked','High','Boundary Value'],
  ['TC-WEB-015','Registration','S02','User Registration Page','Password Mismatch Error','Verify mismatched Password and Confirm Password shows error toast','On /register','Enter Password="Password@123" & Confirm="Other@999" and submit','Confirm!=Password','Toast displays "Passwords do not match."','High','Negative'],
  ['TC-WEB-016','Registration','S02','User Registration Page','Password Visibility Toggle','Verify eye icon toggles password input between hidden and plain text','On /register','Click password eye toggle button twice','type=password->text','Toggles type attribute cleanly','Medium','UX'],
  ['TC-WEB-017','Registration','S02','User Registration Page','Backend Server Config Modal','Verify Configure Backend Server URL modal opens and health-checks API','On /register','Click Configure Backend Server URL & Test Connection','URL=http://localhost:5000/api','Shows green Connected badge','Medium','Integration'],
  ['TC-WEB-018','Registration','S02','User Registration Page','Valid Registration End-to-End','Verify creating unique User A redirects to /dashboard with cc_token','On /register','Fill valid name/username/email/password and submit','UserA valid payload','Redirects to /dashboard, sets cc_token in localStorage, welcomes User A','High','Positive'],
  ['TC-WEB-019','Registration','S02','User Registration Page','Duplicate Email Rejection','Verify re-registering existing User A email shows HTTP 400 error','Logout, on /register','Submit same email as User A','Email=UserA.email','Toast shows "An account with this email already exists."','High','Negative'],
  ['TC-WEB-020','Registration','S02','User Registration Page','Duplicate Username Rejection','Verify reusing existing User A username rejects duplicate account','On /register','Submit new email with User A username','Username=UserA.username','Toast shows "This username is already taken."','High','Database'],

  // S03: Login Page (10)
  ['TC-WEB-021','Login','S03','User Login Page','Login Form Rendering','Verify Email/Username, Password, Forgot Password link, and Sign In button render','Navigate to /login','Inspect form controls and Server Reachable dot','Route=/login','All login elements & green backend status indicator display','High','UI'],
  ['TC-WEB-022','Login','S03','User Login Page','Empty Fields Blocking','Verify empty login form prevents API call','On /login','Click Sign In with blank credentials','Email="",Password=""','Remains on /login without crash','High','Input Validation'],
  ['TC-WEB-023','Login','S03','User Login Page','Invalid Password Rejection','Verify wrong password returns 401 and error toast','On /login','Enter User A email + "WrongPass@1" and submit','Password=wrong','Toast displays invalid credentials error; stays on /login','High','Authentication'],
  ['TC-WEB-024','Login','S03','User Login Page','Nonexistent Email Rejection','Verify unregistered email displays error toast','On /login','Enter "missing_qa@test.com" + password and submit','Email=unknown','Shows error toast and stays on /login','High','Negative'],
  ['TC-WEB-025','Login','S03','User Login Page','Valid Email Login','Verify valid email login authenticates User A into /dashboard','On /login','Enter User A email & password and click Sign In','Creds=UserA.email','Navigates to /dashboard and persists cc_token','High','Authentication'],
  ['TC-WEB-026','Login','S03','User Login Page','Session Persistence on Reload','Verify hard browser refresh retains authenticated dashboard session','Authenticated on /dashboard','Refresh page via driver.navigate().refresh()','JWT in localStorage','Remains on /dashboard with user loaded via /api/auth/me','High','Regression'],
  ['TC-WEB-027','Login','S03','User Login Page','Login With Username Handle','Verify signing in using @username instead of email succeeds','Logout, on /login','Enter User A username + password and submit','Handle=UserA.username','Logs in and redirects to /dashboard','High','Positive'],
  ['TC-WEB-028','Login','S03','User Login Page','Protected Route Redirect Return','Verify accessing /projects unauthenticated redirects to /login then returns after login','Logout -> open /projects','Sign in via /login','Target=/projects','Redirects back to /projects after authentication','High','Authorization'],
  ['TC-WEB-029','Login','S03','User Login Page','Logout Clears JWT Session','Verify sidebar Logout clears cc_token and returns to /login','Logged in','Click Logout in sidebar','localStorage.cc_token','cc_token removed and URL becomes /login','High','Security'],
  ['TC-WEB-030','Login','S03','User Login Page','Password Eye Toggle on Login','Verify Login password visibility button reveals/masks characters','On /login','Type secret & toggle eye button','type=password/text','Password visibility toggles accurately','Medium','UX'],

  // S04: Forgot & Reset Password Page (10)
  ['TC-WEB-031','Authentication Recovery','S04','Forgot & Reset Password Page','Forgot Password Navigation','Verify Forgot password? link on /login navigates to /forgot-password','On /login','Click Forgot password? link','Link=/forgot-password','Opens Reset your password screen','High','Functional'],
  ['TC-WEB-032','Authentication Recovery','S04','Forgot & Reset Password Page','Heading & Email Field Render','Verify recovery form heading, email input, and Submit CTA render','On /forgot-password','Inspect recovery UI elements','Route=/forgot-password','Displays Reset your password UI cleanly','Medium','UI'],
  ['TC-WEB-033','Authentication Recovery','S04','Forgot & Reset Password Page','Empty Email Validation','Verify empty email submission is prevented on Forgot Password','On /forgot-password','Click Send Reset Token without email','Email=""','Browser validation keeps user on step 1','High','Input Validation'],
  ['TC-WEB-034','Authentication Recovery','S04','Forgot & Reset Password Page','Unknown Email Anti-Enumeration','Verify unknown email advances step cleanly without leaking account existence','On /forgot-password','Submit unregistered email','Email=unknown_user@qa.test','Advances to reset step without exposing dev token','High','Security'],
  ['TC-WEB-035','Authentication Recovery','S04','Forgot & Reset Password Page','Invalid Reset Token Error','Verify invalid reset token + new password fails with 400 error','On step 2 of /forgot-password','Enter "badtoken123" + new password and submit','Token=badtoken123','Displays Invalid or expired password reset token','High','Negative'],
  ['TC-WEB-036','Authentication Recovery','S04','Forgot & Reset Password Page','Valid Reset Token Generation','Verify registered User A email generates dev reset token banner','Return to /forgot-password','Submit User A email','Email=UserA.email','Displays Development Reset Token Issued & populates token field','High','Positive'],
  ['TC-WEB-037','Authentication Recovery','S04','Forgot & Reset Password Page','Short New Password Rejected','Verify new password < 6 chars on Reset step fails validation','On step 2 with valid token','Enter "123" as new password and submit','NewPass="123"','Validation rejects < 6 char password','Medium','Boundary Value'],
  ['TC-WEB-038','Authentication Recovery','S04','Forgot & Reset Password Page','Successful Password Reset E2E','Verify resetting User A password redirects to /login with success toast','On step 2 with valid token','Enter "ResetPass@2026" and submit','NewPass=ResetPass@2026','Resets password in MongoDB and redirects to /login','High','End-to-End'],
  ['TC-WEB-039','Authentication Recovery','S04','Forgot & Reset Password Page','Old Password Rejected After Reset','Verify old password fails login after successful reset','On /login','Attempt login with User A old password','Password=old','Shows Invalid credentials error','High','Security'],
  ['TC-WEB-040','Authentication Recovery','S04','Forgot & Reset Password Page','New Password Login & Token Reuse Blocked','Verify login with ResetPass@2026 succeeds and used token cannot be reused','On /login','Sign in with ResetPass@2026','Password=ResetPass@2026','Authenticates cleanly into /dashboard','High','Regression'],

  // S05: Navigation Shell & Notification Bell (10)
  ['TC-WEB-041','Navigation Shell','S05','Sidebar Navigation & Header Shell','Seven Sidebar Menu Items','Verify Dashboard, My Projects, Coding Rooms, Explore Developers, Messages, Settings, Logout render','Logged in on /dashboard','Inspect <aside> nav items & Logout button','Items=7','All 6 NavLinks + Logout button visible','High','UI'],
  ['TC-WEB-042','Navigation Shell','S05','Sidebar Navigation & Header Shell','Sidebar Route Transitions','Verify clicking each sidebar link navigates to its exact protected route','Logged in','Click Projects, Rooms, Developers, Messages, Settings, Dashboard','Routes=6','Each route transitions cleanly without error','High','Functional'],
  ['TC-WEB-043','Navigation Shell','S05','Sidebar Navigation & Header Shell','Active Sidebar Highlight State','Verify active route displays violet gradient & border highlight class','On /dashboard','Inspect Dashboard NavLink class attribute','Class=border-violet-500','Active NavLink highlights consistently','Medium','UI'],
  ['TC-WEB-044','Navigation Shell','S05','Sidebar Navigation & Header Shell','Realtime Engine Socket Live Badge','Verify sidebar Socket.IO status pill shows "Live" in emerald green','On /dashboard','Wait for WebSocket handshake in sidebar','Status=Live','Displays emerald Live status indicator','High','Integration'],
  ['TC-WEB-045','Navigation Shell','S05','Sidebar Navigation & Header Shell','Header User Profile Chip','Verify top-right header chip displays full name, @username, and navigates to /profile','On /dashboard','Inspect & click topbar profile link','User=UserA','Displays User A info and routes to /profile','Medium','Functional'],
  ['TC-WEB-046','Navigation Shell','S05','Sidebar Navigation & Header Shell','Notification Bell Empty State','Verify NotificationBell dropdown opens and renders empty state when zero alerts','On /dashboard','Click Notification Bell icon button','aria-label=Notifications','Dropdown renders Notifications header & empty state','Medium','UI'],
  ['TC-WEB-047','Navigation Shell','S05','Sidebar Navigation & Header Shell','Mark All Read Control & Dismiss','Verify NotificationBell closes cleanly on Mark all read / toggle click','Dropdown open','Click bell icon again to toggle closed','State=closed','Dropdown dismisses cleanly without overlay block','Medium','UX'],
  ['TC-WEB-048','Navigation Shell','S05','Sidebar Navigation & Header Shell','Mobile Hamburger Drawer Toggle','Verify mobile menu button opens slide-out sidebar drawer at 390px width','Viewport=390x844','Click Open menu button in mobile topbar','Menu button click','Sidebar drawer slides into view cleanly','High','Responsive'],
  ['TC-WEB-049','Navigation Shell','S05','Sidebar Navigation & Header Shell','Desktop Layout Sidebar Spacing','Verify desktop 1366x860 keeps persistent sidebar aligned beside main panel','Viewport=1366x860','Measure sidebar width and zero horizontal overflow','scrollWidth<=clientWidth','Sidebar aligns cleanly without overlapping content','Medium','UX'],
  ['TC-WEB-050','Navigation Shell','S05','Sidebar Navigation & Header Shell','Header Consistency Across Pages','Verify top header & Realtime Engine badge remain intact on /projects and /rooms','Navigate across routes','Inspect header presence on /projects & /rooms','Consistent shell','Global header & socket indicator persist cleanly','Medium','Compatibility'],

  // S06: Main Dashboard (10)
  ['TC-WEB-051','Dashboard','S06','Main Dashboard Overview','Personalized Welcome Header','Verify Dashboard greets authenticated user by first name','On /dashboard','Inspect main welcome heading','Heading=Welcome back','Displays personalized greeting for User A','High','UI'],
  ['TC-WEB-052','Dashboard','S06','Main Dashboard Overview','Four KPI Statistic Cards','Verify Total Projects, Active Coding Rooms, Online Collaborators, Unread Notifications render','On /dashboard','Inspect all 4 statistic cards','Cards=4','All 4 numeric KPI tiles display accurately','High','Functional'],
  ['TC-WEB-053','Dashboard','S06','Main Dashboard Overview','Three Quick-Action Buttons','Verify Quick Create Room, Join Room, and Create Project buttons render & enable','On /dashboard','Inspect quick-action buttons','Buttons=3','All 3 action triggers enabled and properly styled','High','UI'],
  ['TC-WEB-054','Dashboard','S06','Main Dashboard Overview','Empty Recent Projects CTA State','Verify initial user with 0 projects sees empty state CTA button','Fresh User A','Inspect Recent Projects panel','Projects=0','Displays Create Your First Project empty card','Medium','UX'],
  ['TC-WEB-055','Dashboard','S06','Main Dashboard Overview','Quick Create Room Modal Open & Close','Verify Quick Create Room modal opens and closes cleanly via Cancel','On /dashboard','Click Quick Create Room -> click Cancel','Modal toggle','Modal opens and dismisses cleanly','High','UX'],
  ['TC-WEB-056','Dashboard','S06','Main Dashboard Overview','Create Room From Dashboard Modal','Verify submitting Quick Create Room creates room and routes to /rooms/CC-XXXXXX','On /dashboard','Open modal, enter "Dashboard Quick Room", submit','Name=Dashboard Quick Room','Navigates to workspace /rooms/CC-XXXXXX','High','End-to-End'],
  ['TC-WEB-057','Dashboard','S06','Main Dashboard Overview','Join Room Modal Invalid Room Error','Verify joining nonexistent Room ID CC-NOPE99 displays 404 error toast','Back on /dashboard','Open Join Room modal, enter "CC-NOPE99", submit','RoomID=CC-NOPE99','Error toast "Coding room not found." appears','High','Error Handling'],
  ['TC-WEB-058','Dashboard','S06','Main Dashboard Overview','Join Room Modal Valid Entry','Verify joining valid Quick Room ID opens its workspace','On /dashboard','Open Join Room modal, enter valid Room ID, submit','RoomID=quickRoomId','Routes directly to /rooms/<quickRoomId>','High','Functional'],
  ['TC-WEB-059','Dashboard','S06','Main Dashboard Overview','Create Project Modal Saves to DB','Verify Create Project modal persists new project & increments Total Projects','On /dashboard','Create "Dashboard Starter Project" (JavaScript)','Title=Dashboard Starter Project','Navigates to editor; Dashboard Total Projects >= 1','High','Database'],
  ['TC-WEB-060','Dashboard','S06','Main Dashboard Overview','Recent Activity & Project Card Links','Verify Dashboard activity feed and Recent Project card route to editor','On /dashboard','Inspect Recent Activities and click Recent Project card','Count>=1','Recent Activities lists room/project logs & card opens /projects/:id','High','Integration'],

  // S07: My Projects Directory (10)
  ['TC-WEB-061','Project Management','S07','My Projects Directory','Projects Page Load & Controls','Verify My Projects header, New Project button, search box, and language select render','Navigate to /projects','Inspect page toolbar controls','Route=/projects','All project directory controls display cleanly','High','UI'],
  ['TC-WEB-062','Project Management','S07','My Projects Directory','Project Modal Validation & Cancel','Verify empty New Project title cannot submit and Cancel closes modal cleanly','On /projects','Open New Project modal, submit empty, then Cancel','Title=""','Required validation prevents empty creation & Cancel closes','High','Input Validation'],
  ['TC-WEB-063','Project Management','S07','My Projects Directory','Create Python Project','Verify creating Python project "Matrix Solver" stores starter code & opens editor','On /projects','Create "Matrix Solver" with Python','Lang=python','Redirects to /projects/:id with Python active','High','Functional'],
  ['TC-WEB-064','Project Management','S07','My Projects Directory','Create HTML Project','Verify creating HTML project "Portfolio Hero" appends to project cards','On /projects','Create "Portfolio Hero" with HTML','Lang=html','Project created & listed with HTML badge','High','Positive'],
  ['TC-WEB-065','Project Management','S07','My Projects Directory','Last Modified Date & Metadata','Verify project card shows language badge, description snippet, and modified date','On /projects','Inspect project card metadata','Count>=2 cards','Language pills, description, and timestamp rendered','Medium','UI'],
  ['TC-WEB-066','Project Management','S07','My Projects Directory','Search Projects Filter','Verify typing "Matrix" filters list to matching project only','On /projects','Type "Matrix" into search input then clear','Query=Matrix','Displays only Matrix Solver; clearing restores all','High','Functional'],
  ['TC-WEB-067','Project Management','S07','My Projects Directory','Search Empty State','Verify unmatched search displays "No projects found" empty state','On /projects','Type "zzzz_missing_999" into search box','Query=unmatched','Shows friendly No projects found state','Medium','UX'],
  ['TC-WEB-068','Project Management','S07','My Projects Directory','Language Dropdown Filter','Verify selecting Python isolates Python projects and All Languages resets list','On /projects','Select Python in filter dropdown then All Languages','Filter=python','Filters strictly to Python projects cleanly','High','Functional'],
  ['TC-WEB-069','Project Management','S07','My Projects Directory','Delete Project Dismiss Cancel','Verify dismissing window.confirm preserves target project','On /projects','Click Delete on Portfolio Hero -> Dismiss confirm','Confirm=Dismiss','Project remains intact in directory','Medium','Negative'],
  ['TC-WEB-070','Project Management','S07','My Projects Directory','Delete Project Confirm & DB Persist','Verify accepting delete confirmation permanently removes project across reload','On /projects','Click Delete on Dashboard Starter Project -> Accept -> Refresh','Confirm=Accept','Deleted toast appears and project stays gone after reload','High','Database'],

  // S08: Project Editor & Runner (10)
  ['TC-WEB-071','Project Editor','S08','Project Monaco Editor & Execution','Monaco Editor & Line Numbers','Verify Monaco Editor loads dark theme, line numbers, and Python code for Matrix Solver','Open Matrix Solver /projects/:id','Wait for window.monaco.editor','Theme=vs-dark','Monaco editor + margin line numbers render cleanly','High','UI'],
  ['TC-WEB-072','Project Editor','S08','Project Monaco Editor & Execution','Editor Toolbar Controls','Verify Format, Copy, Download, Console toggle, Open in Room, Save buttons render','In Project Editor','Inspect editor header action bar','Buttons=6','All 6 toolbar controls visible and interactive','High','UI'],
  ['TC-WEB-073','Project Editor','S08','Project Monaco Editor & Execution','Edit Title Description & Code Persist','Verify updating title, description, and Monaco code persists after refresh','In Project Editor','Edit title/desc/code, click Save, refresh browser','Code=print(...)','Reloaded editor restores updated values from MongoDB','High','Database'],
  ['TC-WEB-074','Project Editor','S08','Project Monaco Editor & Execution','Language Mode Switch','Verify switching language select dynamically updates Monaco languageId','In Project Editor','Switch Python -> JavaScript -> Python','languageId=javascript','Monaco model mode switches immediately','High','Functional'],
  ['TC-WEB-075','Project Editor','S08','Project Monaco Editor & Execution','Format & Copy Code Actions','Verify Format button and Copy button trigger feedback toast without error','In Project Editor','Click Format and Copy buttons','Toast=copied','Copy toast confirms clipboard action','Medium','UX'],
  ['TC-WEB-076','Project Editor','S08','Project Monaco Editor & Execution','Toggle Console Visibility','Verify Hide Console / Show Console toggles runner panel cleanly','In Project Editor','Click Hide Console then Show Console','Panel toggle','Execution console hides and re-renders smoothly','Medium','UX'],
  ['TC-WEB-077','Project Editor','S08','Project Monaco Editor & Execution','Execute Python With Stdin (Judge0)','Verify executing Python code with Custom Input (STDIN) returns Accepted stdout','Python project open','Write input() Python script, enter STDIN="CodeConnect", click Run Code','Stdin=CodeConnect','Status=Accepted and stdout prints "Hi CodeConnect" with time/KB','High','End-to-End'],
  ['TC-WEB-078','Project Editor','S08','Project Monaco Editor & Execution','Python Runtime ZeroDivisionError','Verify executing 1/0 Python error surfaces Runtime Error diagnostic stderr','Python project open','Run "print(1/0)" via Judge0','Code=print(1/0)','Displays Runtime Error and ZeroDivisionError traceback','High','Error Handling'],
  ['TC-WEB-079','Project Editor','S08','Project Monaco Editor & Execution','HTML & CSS Sandboxed Live Preview','Verify HTML & CSS projects render sandboxed <iframe sandbox=""> preview pane','Open HTML project & toggle CSS','Inspect preview heading & iframe sandbox attribute','Attribute=""','Displays Live HTML/CSS Sandbox Preview safely','High','Security'],
  ['TC-WEB-080','Project Editor','S08','Project Monaco Editor & Execution','Open Project in Live Coding Room','Verify "Open in Room" launches project snapshot into a live collaborative room','In Project Editor','Click Open in Room button','Navigates=/rooms/CC-*','Creates room preloaded with project code & language','High','Integration'],

  // S09: Coding Rooms Directory (10)
  ['TC-WEB-081','Coding Rooms','S09','Coding Rooms Directory','Directory Render & Join Bar','Verify Coding Rooms heading, Join Room input/CTA, search, visibility filter render','Navigate to /rooms','Inspect all directory controls','Route=/rooms','All room controls and Create Room button displayed','High','UI'],
  ['TC-WEB-082','Coding Rooms','S09','Coding Rooms Directory','Create Public Room CC-XXXXXX','Verify creating Public JavaScript room "JS Collab Alpha" generates CC-XXXXXX ID','On /rooms','Create Public JS room "JS Collab Alpha"','Visibility=public','Generates CC-XXXXXX ID and opens workspace','High','Functional'],
  ['TC-WEB-083','Coding Rooms','S09','Coding Rooms Directory','Create Private Room','Verify creating Private Java room "Secret Java Room" marks badge Private','On /rooms','Create Private Java room "Secret Java Room"','Visibility=private','Badge displays private in rooms directory','High','Authorization'],
  ['TC-WEB-084','Coding Rooms','S09','Coding Rooms Directory','Search Rooms By Name & ID','Verify search bar matches both room title and Room ID prefix','On /rooms','Type "Secret Java" and then clear','Query=Secret Java','Isolates matching room accurately','Medium','Functional'],
  ['TC-WEB-085','Coding Rooms','S09','Coding Rooms Directory','Visibility Dropdown Filter','Verify selecting Private filter hides Public rooms cleanly','On /rooms','Select Private in visibility dropdown then reset','Filter=private','Only Private rooms render while active','Medium','Functional'],
  ['TC-WEB-086','Coding Rooms','S09','Coding Rooms Directory','Joined Rooms Tab Switching','Verify switching All Accessible vs My Joined Rooms updates list cleanly','On /rooms','Click My Joined Rooms tab then All Accessible','Tabs=2','Both tabs show accurate room cards and counts','Medium','UX'],
  ['TC-WEB-087','Coding Rooms','S09','Coding Rooms Directory','Copy Invitation Link & Room ID','Verify card action icons copy invitation URL and Room ID with toast feedback','On /rooms','Click Copy invitation link & Copy Room ID icons','Toasts=2','Clipboard toasts display copied link & CC-XXXXXX ID','Medium','UX'],
  ['TC-WEB-088','Coding Rooms','S09','Coding Rooms Directory','Join Room By Pasting Full URL','Verify pasting full http://.../rooms/CC-XXXXXX URL in Join input opens workspace','On /rooms','Paste full invitation URL and click Join','URL extract','Extracts Room ID and navigates to /rooms/<id>','High','Positive'],
  ['TC-WEB-089','Coding Rooms','S09','Coding Rooms Directory','Join Nonexistent Room Error','Verify entering unknown Room ID "CC-000000" shows error toast','On /rooms','Enter CC-000000 and click Join','RoomID=CC-000000','Toast reports Coding room not found','High','Negative'],
  ['TC-WEB-090','Coding Rooms','S09','Coding Rooms Directory','Creator Deletes Room From Card','Verify creator deleting Quick Room removes card after confirmation','On /rooms','Click delete icon on Dashboard Quick Room -> accept confirm','Action=Delete','Toast confirms deletion and card disappears','High','Authorization'],

  // S10: Collaborative Room Workspace & Sync (10)
  ['TC-WEB-091','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Workspace Header Room ID & Badges','Verify Room Workspace shows room title, Room ID pill, visibility, online count','Open JS Collab Alpha','Inspect workspace header pills','Badge=public,online','Header shows Room ID, visibility, and online status','High','UI'],
  ['TC-WEB-092','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Language Switch Broadcast (2 Browsers)','Verify User A switching language updates User B live editor mode & toast','User A & User B open JS Collab Alpha','User A selects Python in workspace dropdown','Lang=python','User B receives live language update to Python','High','Integration'],
  ['TC-WEB-093','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Real-Time Code Sync User A to B','Verify typing/updating code in User A Monaco editor mirrors live in User B','Both browsers connected to JS Collab Alpha','User A sets function add(a,b) in Monaco','Sync=Socket.IO','User B Monaco model updates in real time without reload','High','End-to-End'],
  ['TC-WEB-094','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Bidirectional Sync User B to A','Verify edits from User B sync cleanly back into User A editor','Both connected','User B adds comment/line in Monaco','User B edit','User A Monaco model immediately receives change','High','Integration'],
  ['TC-WEB-095','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Room Isolation Verification','Verify code changes in Private Room C do not leak into User B in Public Room','User A in Room C, User B in Room Alpha','User A writes "ISOLATED_TOKEN" in Room C','Two distinct rooms','User B room model remains free of ISOLATED_TOKEN','High','Security'],
  ['TC-WEB-096','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Manual Save Code & Refresh Persist','Verify clicking Save commits collaborative buffer to MongoDB across reload','In JS Collab Alpha','Click Save button -> reload browser','DB save','Reloaded workspace retains exact saved code','High','Database'],
  ['TC-WEB-097','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Reconnect Recovery After Refresh','Verify reloading User B rejoins Socket.IO room and receives current code','User B in room','Refresh User B browser','Reconnect=true','User B restores live online presence & editor code','High','Regression'],
  ['TC-WEB-098','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Copy Code & Copy Invite Link','Verify workspace Copy and Invite Link toolbar buttons trigger confirmation toasts','In workspace','Click Copy and Invite Link buttons','Clipboard API','Toasts display Code copied and Invitation link copied','Medium','UX'],
  ['TC-WEB-099','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Toggle Console & Sidebar Drawers','Verify workspace toggle icons show/hide Execution Console and Right Chat Sidebar','In workspace','Toggle console and sidebar collapse buttons','UI state','Workspace panes resize smoothly without glitch','Medium','UX'],
  ['TC-WEB-100','Collaborative Editor','S10','Room Workspace & Real-Time Sync','Leave Room Button & Member Leave','Verify non-creator User B clicking Leave Room exits to /rooms','User B in room','Click Leave Room icon button','Role=editor','User B redirected cleanly to /rooms','High','Functional'],

  // S11: Code Execution Console in Room (10)
  ['TC-WEB-101','Code Execution','S11','Room Code Execution Console (Judge0)','Console Controls Render','Verify Execution Console header, STDIN box, Output panel, and Run Code render','In JS Collab Alpha','Inspect lower Execution Console','Console visible','STDIN textarea, Output pane, and Run Code button visible','High','UI'],
  ['TC-WEB-102','Code Execution','S11','Room Code Execution Console (Judge0)','Empty Code Run Validation','Verify clicking Run Code with blank editor displays warning toast','Clear Monaco code','Click Run Code','Code=""','Toast displays "Write some code before running."','High','Input Validation'],
  ['TC-WEB-103','Code Execution','S11','Room Code Execution Console (Judge0)','Execute JavaScript (Node.js)','Verify running JS console.log prints stdout and Accepted status','Select JS','Run console.log("JS_QA_OK")','Lang=javascript','Status=Accepted; stdout="JS_QA_OK"','High','API'],
  ['TC-WEB-104','Code Execution','S11','Room Code Execution Console (Judge0)','Execute Python With Custom STDIN','Verify running Python input() reads custom STDIN line via Judge0','Select Python','Run name=input();print(name) with STDIN="QA_Team"','Lang=python','Status=Accepted; stdout="QA_Team"','High','End-to-End'],
  ['TC-WEB-105','Code Execution','S11','Room Code Execution Console (Judge0)','Execute Java Class Normalization','Verify running "public class HelloWorld" executes cleanly via Main normalization','Select Java','Run public class HelloWorld printing "JAVA_QA_OK"','Class=HelloWorld','Backend normalizes class -> Main; outputs JAVA_QA_OK','High','Functional'],
  ['TC-WEB-106','Code Execution','S11','Room Code Execution Console (Judge0)','Execute C Program (GCC)','Verify running C printf("C_QA_OK\\n") compiles and prints stdout','Select C','Run C hello world via Judge0','Lang=c','Outputs C_QA_OK with execution time & memory','High','API'],
  ['TC-WEB-107','Code Execution','S11','Room Code Execution Console (Judge0)','Execute C++ Program (G++)','Verify running C++ std::cout prints CPP_QA_OK','Select C++','Run C++ stdout program via Judge0','Lang=cpp','Outputs CPP_QA_OK with Accepted status','High','API'],
  ['TC-WEB-108','Code Execution','S11','Room Code Execution Console (Judge0)','C++ Compilation Error Display','Verify syntax error in C++ displays Compilation Error diagnostics pane','Select C++','Run missing semicolon code','Broken syntax','Displays Compilation Error section & compiler output','High','Error Handling'],
  ['TC-WEB-109','Code Execution','S11','Room Code Execution Console (Judge0)','JS Runtime Error Output','Verify uncaught throw new Error("Boom") displays Runtime Error stderr','Select JS','Run throw new Error("Boom");','throw Error','Displays Runtime Error (stderr) containing Boom','High','Error Handling'],
  ['TC-WEB-110','Code Execution','S11','Room Code Execution Console (Judge0)','Room HTML & CSS Live Sandbox Preview','Verify switching room editor to HTML/CSS hides Judge0 & shows sandboxed iframe','In room','Select HTML then CSS language option','Non-executable','Renders Live HTML/CSS Sandbox Preview iframe cleanly','Medium','Functional'],

  // S12: Room Chat, Presence, Activity & Invite Modal (10)
  ['TC-WEB-111','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Right Panel Tabs Render','Verify Chat (N), Members (N), and Activity tabs render accurately','In JS Collab Alpha','Inspect right panel tab strip','Tabs=3','All 3 collaboration tabs visible','High','UI'],
  ['TC-WEB-112','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Empty Chat Input Guard','Verify blank/whitespace chat message cannot submit or send empty bubble','Chat tab open','Click Send with whitespace "   "','Message="   "','No empty message added to chat history','Medium','Input Validation'],
  ['TC-WEB-113','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Real-Time Chat Bidirectional Sync','Verify User A and User B exchange chat messages instantaneously with timestamps','Both browsers in JS Collab Alpha','User A sends "Hi Beta!" & User B replies "Hi Alpha!"','2 messages','Both see messages with sender name & timestamp without refresh','High','End-to-End'],
  ['TC-WEB-114','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Live Chat Typing Indicator','Verify typing in User B chat input displays "typing..." badge to User A','Both in room','User B types into chat box without sending','Typing event','User A sees typing indicator briefly','Medium','UX'],
  ['TC-WEB-115','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Members Tab Count & Creator Role','Verify Members tab displays connected count, creator role badge, and online status','Click Members tab','Inspect Members list items','Connected=2','Displays Connected count, creator badge, and green status dot','High','Functional'],
  ['TC-WEB-116','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Live Presence Offline Update','Verify navigating User B out of room updates User A count to Connected: 1','Click Dashboard in User B','Check User A Members tab','Connected=1','User A sees Connected: 1 in real time','High','Integration'],
  ['TC-WEB-117','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Activity History Entries','Verify Activity tab lists language changes and saved code events with timestamps','Click Activity tab','Inspect activity history cards','Count>=1','Displays chronological collaboration activity logs','Medium','Functional'],
  ['TC-WEB-118','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Invite Self & Unknown User Validation','Verify inviting self or unknown username shows clear validation toasts','Open Invite modal','Submit own email and unknown handle "nobody_xyz"','Validation','Displays friendly self-invite / not-found errors','High','Input Validation'],
  ['TC-WEB-119','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Pending Gmail Invite & Send via Gmail Link','Verify inviting unregistered Gmail saves pending invite & renders Send via Gmail anchor','Open Invite modal','Submit "friend_qa_2026@gmail.com"','Gmail invite','Displays reserved access card with Gmail mailto/web compose link','High','Positive'],
  ['TC-WEB-120','Real-Time Chat & Presence','S12','Room Chat, Presence & Invitations','Private Room Invite Notification & Creator Kick','Verify inviting User B to Private Room pushes real-time Bell notification and deleting room kicks User B','Private Room open','Invite User B -> User B joins via Bell -> User A deletes room','Notification + Delete','User B joins via notification then gets redirected when User A deletes room','High','End-to-End'],

  // S13: Explore Developers (10)
  ['TC-WEB-121','Explore Developers','S13','Explore Developers Directory','Developers Directory Render','Verify Explore Developers heading, search bar, skill chips, and cards render','Navigate to /developers','Inspect directory layout','Route=/developers','Heading, 8 skill chips, and developer cards render cleanly','High','UI'],
  ['TC-WEB-122','Explore Developers','S13','Explore Developers Directory','Self Card Badge & No Self-Invite','Verify authenticated user card displays (You) badge and omits Invite button','On /developers','Locate card containing (You) badge','(You) card','Profile link present; Invite button omitted','High','Authorization'],
  ['TC-WEB-123','Explore Developers','S13','Explore Developers Directory','Other Developer Cards Controls','Verify User B & User C cards display Profile link, project count, joined date, and Invite button','On /developers','Inspect User B card','Target=UserB','Profile, Invite, project count, and joined date visible','Medium','UI'],
  ['TC-WEB-124','Explore Developers','S13','Explore Developers Directory','Search Developers By Name','Verify typing User B name filters directory to User B only','On /developers','Type User B full name in search input','Query=UserB.name','Shows User B card and hides User C card','High','Functional'],
  ['TC-WEB-125','Explore Developers','S13','Explore Developers Directory','Search Developers By Username','Verify typing User A username locates User A card accurately','On /developers','Type User A username in search input','Query=UserA.username','Matches User A developer card','Medium','Functional'],
  ['TC-WEB-126','Explore Developers','S13','Explore Developers Directory','Search Empty State','Verify unknown developer search displays empty state message','On /developers','Type "no_dev_match_999" and clear','Query=missing','Shows empty search state cleanly','Medium','UX'],
  ['TC-WEB-127','Explore Developers','S13','Explore Developers Directory','Skill Chip Filter Toggle','Verify selecting Python chip filters results and clicking All restores full list','On /developers','Click Python chip then All chip','Filter=Python','Updates active chip styling and filters cards cleanly','High','Functional'],
  ['TC-WEB-128','Explore Developers','S13','Explore Developers Directory','Invite Developer Room Selector Modal','Verify clicking Invite opens room selector modal listing User A rooms','On /developers','Click Invite on User C card','Modal=Invite','Modal lists JS Collab Alpha and Send Invitation button','High','Integration'],
  ['TC-WEB-129','Explore Developers','S13','Explore Developers Directory','Send Room Invite From Directory','Verify sending invitation from modal triggers confirmation toast and notification','In Invite modal','Click Send Invitation','Room=JS Collab Alpha','Displays Invitation sent toast cleanly','High','Positive'],
  ['TC-WEB-130','Explore Developers','S13','Explore Developers Directory','Profile Button Routing','Verify clicking Profile on User B card opens /developers/:userB_id','On /developers','Click Profile button on User B card','URL=/developers/:id','Navigates to User B public profile page','High','Functional'],

  // S14: Messages Hub (10)
  ['TC-WEB-131','Messages','S14','Unified Room Messages Hub','Messages Hub Thread List','Verify /messages displays Room Messages header and joined room threads','Navigate to /messages','Inspect left thread sidebar','Threads>=2','Lists JS Collab Alpha and Preloaded Room with Room IDs','High','UI'],
  ['TC-WEB-132','Messages','S14','Unified Room Messages Hub','Load Persisted Room History','Verify selecting JS Collab Alpha displays persisted MongoDB messages','On /messages','Select JS Collab Alpha thread','Room=JS Collab Alpha','Chronological messages from User A & User B display','High','Database'],
  ['TC-WEB-133','Messages','S14','Unified Room Messages Hub','Open Workspace Shortcut','Verify Open Workspace link button displays in active chat header and routes to room','Thread selected','Inspect and test Open Workspace link','Link=/rooms/:id','Navigates directly to active room workspace','Medium','Functional'],
  ['TC-WEB-134','Messages','S14','Unified Room Messages Hub','Send Message From Hub','Verify submitting message appends styled bubble with sender name and timestamp','JS Collab Alpha open','Type "Hub message check" and click Send','Text="Hub message check"','Bubble appears immediately with current time','High','Positive'],
  ['TC-WEB-135','Messages','S14','Unified Room Messages Hub','Persisted Message After Reload','Verify refreshing /messages retains sent hub message from MongoDB','Message sent','Refresh page and re-open JS Collab Alpha','Reload','Sent hub message remains loaded from DB','High','Database'],
  ['TC-WEB-136','Messages','S14','Unified Room Messages Hub','Switch Thread History Isolation','Verify switching to Preloaded Room loads separate empty/isolated chat history','On /messages','Click Preloaded Room thread & send "Thread2 check" -> switch back','2 threads','Active chat pane remains strictly isolated per room','High','Security'],
  ['TC-WEB-137','Messages','S14','Unified Room Messages Hub','Active Thread Left Border Highlight','Verify selected thread row displays active violet left border highlight','Thread selected','Inspect selected button class','Class=border-violet-500','Active thread visibly highlighted','Medium','UI'],
  ['TC-WEB-138','Messages','S14','Unified Room Messages Hub','Thread Sidebar Last Message Preview','Verify thread list card preview updates with latest message content','Message sent','Inspect thread item preview text','Preview text','Shows senderName: latest message preview','Medium','UX'],
  ['TC-WEB-139','Messages','S14','Unified Room Messages Hub','Empty Message Button Disabled','Verify Send button remains disabled when chat input is empty','On /messages','Inspect submit button disabled attribute on empty input','Input=""','Disabled state prevents empty submission','Medium','Input Validation'],
  ['TC-WEB-140','Messages','S14','Unified Room Messages Hub','Messages Responsive Overflow Check','Verify Messages split layout has zero horizontal overflow on 390px mobile','Viewport=390x844','Inspect /messages layout scrollWidth <= clientWidth','Viewport=390x844','Stacks thread list & chat pane cleanly without overflow','High','Responsive'],

  // S15: Developer Profile (10)
  ['TC-WEB-141','Developer Profile','S15','Developer Profile & Public View','Own Profile Banner & Details','Verify /profile displays banner, name, @username, email, bio, skills, project count, joined date','Navigate to /profile','Inspect profile summary cards','Route=/profile','All profile fields render accurately','High','UI'],
  ['TC-WEB-142','Developer Profile','S15','Developer Profile & Public View','Edit Profile Form Present For Owner','Verify Edit Profile section renders inputs for own profile','On /profile','Verify Edit Profile form visible','Owner=UserA','Displays editable Full Name, Username, Avatar URL, Bio, Skills','High','Authorization'],
  ['TC-WEB-143','Developer Profile','S15','Developer Profile & Public View','Add & Deduplicate Skills Tags','Verify adding new skill "TypeScript" appends tag and duplicate skill is ignored','On /profile','Add TypeScript twice via skill Add button','Skill=TypeScript','Adds TypeScript once without duplicate chips','High','Input Validation'],
  ['TC-WEB-144','Developer Profile','S15','Developer Profile & Public View','Remove Skill Tag Button','Verify clicking remove button on skill tag deletes it before saving','On /profile','Add & remove temporary skill tag "Rust"','Skill=Rust','Temporary skill tag removed cleanly','Medium','UX'],
  ['TC-WEB-145','Developer Profile','S15','Developer Profile & Public View','Update Bio, Avatar & Name Persist','Verify editing bio, name, avatar URL and clicking Save Changes persists across reload','On /profile','Update bio/name/skills, click Save Changes, refresh','Save Changes','Toast confirms save; updated details persist from MongoDB','High','Database'],
  ['TC-WEB-146','Developer Profile','S15','Developer Profile & Public View','Short Username Validation','Verify username < 3 characters displays validation error','On /profile','Set username="ab", click Save Changes','Username="ab"','Rejects short username with error feedback','High','Boundary Value'],
  ['TC-WEB-147','Developer Profile','S15','Developer Profile & Public View','Duplicate Username Rejection on Profile','Verify changing username to User B existing username fails cleanly','On /profile','Enter User B username and Save Changes','Username=UserB','Error toast rejects conflicting username','High','Negative'],
  ['TC-WEB-148','Developer Profile','S15','Developer Profile & Public View','Public Profile Hides Edit Form','Verify viewing /developers/:userB_id hides Edit Profile form','Open User B profile','Check page body omits Edit Profile','Owner=UserB','Edit form hidden for non-owner viewer','High','Authorization'],
  ['TC-WEB-149','Developer Profile','S15','Developer Profile & Public View','Public Profile Masks Private Email','Verify viewing another developer profile does not expose their private email address','On User B public profile','Assert body text excludes User B email','Privacy=strict','Private email omitted while skills, bio & project count display','High','Security'],
  ['TC-WEB-150','Developer Profile','S15','Developer Profile & Public View','Invalid Developer ID Error State','Verify malformed/nonexistent /developers/000000000000000000000000 renders friendly not-found UI','Open invalid developer ID','Check error message renders cleanly','ID=0000...','Displays "Developer profile not found." cleanly','Medium','Error Handling'],

  // S16: Settings & Server Config (10)
  ['TC-WEB-151','Settings','S16','Account Settings & Preferences','Settings Four Sections Render','Verify Settings renders Developer Profile, Backend Server URL, Editor Preferences, Change Password','Navigate to /settings','Inspect all 4 settings sections','Sections=4','All 4 settings cards visible','High','UI'],
  ['TC-WEB-152','Settings','S16','Account Settings & Preferences','Edit Profile Shortcut Link','Verify clicking Edit Profile button on Settings navigates to /profile','On /settings','Click Edit Profile -> link','Link=/profile','Navigates cleanly to /profile','Medium','Functional'],
  ['TC-WEB-153','Settings','S16','Account Settings & Preferences','Editor Font Size Persistence','Verify selecting 16px Font Size persists across navigation to editor','On /settings','Select 16px in Font Size dropdown','FontSize=16','Toast confirms update & localStorage stores 16px','Medium','Functional'],
  ['TC-WEB-154','Settings','S16','Account Settings & Preferences','Tab Size & Checkboxes Persistence','Verify changing Tab Size to 4, Auto-Save, Minimap, and Word Wrap saves cleanly','On /settings','Update tabSize=4 and toggle checkboxes','Prefs updated','localStorage reflects updated editor preferences','Medium','UX'],
  ['TC-WEB-155','Settings','S16','Account Settings & Preferences','Backend Server Modal Inside Settings','Verify Configure opens ServerConfigModal and Test & Save passes health check','On /settings','Click Configure -> Test Connection','Health=/api/health','Displays Connected status in modal','Medium','Integration'],
  ['TC-WEB-156','Settings','S16','Account Settings & Preferences','Change Password Mismatch Validation','Verify mismatched New & Confirm passwords shows error toast','On /settings','Enter differing New & Confirm passwords and submit','Confirm!=New','Toast displays "New passwords do not match."','High','Input Validation'],
  ['TC-WEB-157','Settings','S16','Account Settings & Preferences','Change Password Wrong Current Guard','Verify wrong Current Password returns HTTP 401 error toast','On /settings','Submit wrong current password with matching new passwords','Current=wrong','Toast displays "Current password is incorrect."','High','Security'],
  ['TC-WEB-158','Settings','S16','Account Settings & Preferences','Valid Change Password Update','Verify valid current & new password updates password cleanly','On /settings','Submit valid current + "UpdatedPass@2026"','Password update','Toast displays "Password updated successfully."','High','Positive'],
  ['TC-WEB-159','Settings','S16','Account Settings & Preferences','Logout & Re-Login With New Password','Verify updated password works across Logout and fresh Login','Logout from Settings','Sign in with "UpdatedPass@2026"','New password','Logs in cleanly into /dashboard','High','End-to-End'],
  ['TC-WEB-160','Settings','S16','Account Settings & Preferences','Editor Prefs Survive Logout Cycle','Verify Font Size 16px & Tab Size 4 persist after logging back in','Return to /settings','Inspect Font Size & Tab Size values','Font=16,Tab=4','Preferences remain preserved across session','Medium','Regression'],

  // S17: Security, Access Control, Compatibility & UX (10)
  ['TC-WEB-161','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Tampered JWT Auto-Redirect','Verify injecting tampered JWT token into localStorage logs user out on protected API call','Inject fake JWT, open /projects','Trigger authenticated fetch','Token=invalid.jwt','401 interceptor clears token & redirects to /login','High','Security'],
  ['TC-WEB-162','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Unauthenticated Route Blocking','Verify unauthenticated visits to /dashboard, /projects, /rooms, /developers, /messages, /profile, /settings redirect to /login','Clear localStorage','Visit all 7 protected routes sequentially','Auth=none','All 7 routes redirect cleanly to /login','High','Authorization'],
  ['TC-WEB-163','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Direct REST Call Without Token 401','Verify browser fetch to /api/projects without Bearer header returns HTTP 401','No Auth header','Call GET /api/projects','Header=none','Returns HTTP 401 Unauthorized','High','API'],
  ['TC-WEB-164','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','XSS Payload Safe Text Escaping','Verify storing <script>alert("xss")</script> in project title renders as plain text, not executed','Logged in','Create project with script tag title and view /projects','Title=<script>','No JS alert fires; rendered escaped inside DOM','High','Security'],
  ['TC-WEB-165','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Direct Room ID Access Unauthorized Private','Verify non-invited User B visiting Private Room URL receives access denied error','User B logged in','Open User A private room URL directly','Role=unauthorized','Access blocked cleanly without leaking private code','High','Authorization'],
  ['TC-WEB-166','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Delete Project Non-Owner Blocked','Verify User B cannot delete User A project via API','User B token','Call DELETE /api/projects/:userA_projectId','Cross-user IDOR','Returns HTTP 403/404; User A project intact','High','Security'],
  ['TC-WEB-167','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Unknown Wildcard Route Fallback','Verify navigating to unknown URL /nonexistent-route-999 falls back cleanly without crash','Open /nonexistent-route-999','Check page handles fallback safely','Route=wildcard','Redirects safely to / without runtime error','Medium','Compatibility'],
  ['TC-WEB-168','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Keyboard Escape & Form Accessibility','Verify inputs have placeholders/labels and modal closes smoothly on button interaction','Open Dashboard','Tab/Enter through quick action modal & close','A11y check','Focus flows properly & modal restores focus cleanly','Medium','Accessibility'],
  ['TC-WEB-169','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Consistent Palette & Spacing Desktop','Verify desktop 1366x860 across Dashboard & Rooms maintains consistent theme contrast','Navigate across routes','Verify computed dark surface colors & no overflow','1366x860','Theme & layout spacing stay uniform','Medium','UX'],
  ['TC-WEB-170','Security & Guardrails','S17','Security, Access Control & Hybrid APK Shell','Download APK Endpoint Available','Verify GET /api/download-apk responds with HTTP 200 and CodeConnect.apk attachment','API check','Fetch HEAD/GET /api/download-apk','Endpoint=/api/download-apk','Serves valid APK binary download (~4.7MB)','Medium','Integration'],
];

// 105 Unique Appium Mobile Test Cases across the Native React Native Kotlin Android APK (com.codeconnect.app)
// Covers all 28 modules from Section 4 across S01..S17!
const MOB_SPECS = [
  // App Launch & Splash (S01/S17) - 6 cases
  ['MOB-001','App Launch','S17','Verify cold launch of com.codeconnect.app MainActivity starts within 10s','High','End-to-End'],
  ['MOB-002','Splash Screen','S17','Verify native React Native Kotlin SplashScreen displays & transitions cleanly to Auth/Dashboard','High','UI'],
  ['MOB-003','App Launch','S01','Verify WebView context WEBVIEW_com.codeconnect.app becomes available inside Appium','High','Compatibility'],
  ['MOB-004','Navigation','S01','Verify landing screen fits portrait phone viewport without horizontal overflow','High','Responsive'],
  ['MOB-005','Navigation','S01','Verify tapping Start Collaborating Free navigates mobile WebView to /register','High','Functional'],
  ['MOB-006','Navigation','S01','Verify tapping Sign In navigates mobile WebView to /login','High','Functional'],
  // Registration (S02) - 6 cases
  ['MOB-007','Registration','S02','Verify all 5 registration inputs and Configure Backend Server URL appear on phone','High','UI'],
  ['MOB-008','Registration','S02','Verify tapping Configure Backend Server URL tests LAN backend connectivity on phone','High','Integration'],
  ['MOB-009','Registration','S02','Verify invalid email format triggers mobile input validation on /register','High','Input Validation'],
  ['MOB-010','Registration','S02','Verify mismatched passwords show error toast on mobile registration','High','Negative'],
  ['MOB-011','Registration','S02','Verify valid mobile user registration redirects to /dashboard inside APK','High','Positive'],
  ['MOB-012','Registration','S02','Verify duplicate email shows error toast cleanly on mobile screen','Medium','Negative'],
  // Login & Logout & Session (S03, S04) - 8 cases
  ['MOB-013','Login','S03','Verify Login form inputs respond cleanly to Android soft keyboard','High','UX'],
  ['MOB-014','Login','S03','Verify wrong password shows Invalid credentials toast on mobile','High','Authentication'],
  ['MOB-015','Login','S03','Verify valid email sign-in navigates mobile WebView to /dashboard','High','Authentication'],
  ['MOB-016','Login','S03','Verify password eye toggle reveals password text on mobile login screen','Medium','UX'],
  ['MOB-017','Session Management','S03','Verify closing and relaunching APK preserves JWT session & opens /dashboard directly','High','Regression'],
  ['MOB-018','Logout','S05','Verify tapping Logout inside mobile drawer clears cc_token and returns to /login','High','Security'],
  ['MOB-019','Session Management','S04','Verify Forgot Password two-step flow executes cleanly inside mobile WebView','Medium','Functional'],
  ['MOB-020','Keyboard Handling','S03','Verify Android soft keyboard hides after pressing Done or dismissing keyboard cleanly','Medium','Compatibility'],
  // Dashboard & Mobile Navigation (S05, S06) - 8 cases
  ['MOB-021','Dashboard','S06','Verify mobile Dashboard renders personalized greeting & stacked 4 KPI cards','High','UI'],
  ['MOB-022','Navigation','S05','Verify tapping top-left hamburger icon opens slide-over mobile navigation drawer','High','Functional'],
  ['MOB-023','Navigation','S05','Verify tapping backdrop closes mobile navigation drawer smoothly','Medium','UX'],
  ['MOB-024','Dashboard','S06','Verify Quick Create Room modal renders within mobile viewport without cutoff','High','Responsive'],
  ['MOB-025','Dashboard','S06','Verify Join Room modal joins room from Dashboard on mobile','High','Functional'],
  ['MOB-026','Dashboard','S06','Verify Create Project modal creates project from Dashboard on mobile','High','Functional'],
  ['MOB-027','Navigation','S05','Verify Realtime Engine badge inside mobile drawer displays Live status','Medium','Integration'],
  ['MOB-028','Navigation','S05','Verify vertical touch scroll on Dashboard renders Recent Projects & Activities cleanly','Medium','UX'],
  // Projects Create / Edit / Delete (S07, S08) - 10 cases
  ['MOB-029','Project Creation','S07','Verify /projects renders mobile New Project CTA, search bar, and project cards','High','UI'],
  ['MOB-030','Project Creation','S07','Verify creating Python project via mobile modal navigates to /projects/:id','High','Positive'],
  ['MOB-031','Project Creation','S07','Verify blank project title blocks submission inside mobile modal','High','Input Validation'],
  ['MOB-032','Project Editing','S08','Verify Monaco editor mounts and accepts code edits inside Android WebView','High','Functional'],
  ['MOB-033','Project Editing','S08','Verify Save button persists mobile code & description updates to MongoDB','High','Database'],
  ['MOB-034','Programming Language Selection','S08','Verify changing language dropdown inside mobile editor updates Monaco mode','Medium','Functional'],
  ['MOB-035','Code Execution','S08','Verify tapping Run Code in mobile Project Editor executes code & displays stdout','High','API'],
  ['MOB-036','Project Editing','S07','Verify searching projects by title filters mobile cards accurately','Medium','Functional'],
  ['MOB-037','Project Deletion','S07','Verify deleting project on mobile opens confirmation & removes card','High','Functional'],
  ['MOB-038','Project Editing','S08','Verify HTML project renders mobile sandbox preview iframe inside viewport width','Medium','Responsive'],
  // Rooms Create / Join / Collab / Editor / Save (S09, S10) - 12 cases
  ['MOB-039','Coding Room Creation','S09','Verify Create Coding Room modal generates CC-XXXXXX ID on mobile','High','Functional'],
  ['MOB-040','Coding Room Creation','S09','Verify Private visibility option creates private badge room from mobile','High','Authorization'],
  ['MOB-041','Joining Coding Rooms','S09','Verify Join input joins room using short CC-XXXXXX ID on phone','High','Functional'],
  ['MOB-042','Joining Coding Rooms','S09','Verify Join input extracts Room ID from pasted full invite URL on phone','High','Positive'],
  ['MOB-043','Joining Coding Rooms','S09','Verify invalid Room ID displays not-found toast on mobile','High','Negative'],
  ['MOB-044','Code Editor','S10','Verify Monaco room editor toolbar wraps cleanly on portrait phone screen','High','UI'],
  ['MOB-045','Programming Language Selection','S10','Verify changing room language on mobile broadcasts language switch over Socket.IO','High','Integration'],
  ['MOB-046','Code Saving','S10','Verify tapping Save in mobile room workspace persists snapshot across app reload','High','Database'],
  ['MOB-047','Real-Time Collaboration','S10','Verify mobile device receives live code edits from desktop collaborator in real time','High','End-to-End'],
  ['MOB-048','Real-Time Collaboration','S10','Verify edits made on mobile phone sync live to remote room participants','High','Integration'],
  ['MOB-049','Coding Room Creation','S10','Verify Share Invite modal shows LAN link, Gmail share button & Quick-invite list on mobile','Medium','Functional'],
  ['MOB-050','Coding Room Creation','S10','Verify creator Leave vs Delete Room buttons behave accurately on mobile','High','Authorization'],
  // Code Execution on Mobile (S11) - 6 cases
  ['MOB-051','Code Execution','S11','Verify running JavaScript via Judge0 in mobile room prints stdout cleanly','High','API'],
  ['MOB-052','Code Execution','S11','Verify running Python with STDIN in mobile room displays Accepted output','High','Functional'],
  ['MOB-053','Code Execution','S11','Verify running Java HelloWorld class executes cleanly from mobile','High','Functional'],
  ['MOB-054','Code Execution','S11','Verify C & C++ execution outputs stdout and time/KB pills on mobile console','Medium','API'],
  ['MOB-055','Code Execution','S11','Verify C++ compilation error scrolls & displays diagnostics cleanly on phone','High','Error Handling'],
  ['MOB-056','Code Execution','S11','Verify empty code warns user before sending execution request on mobile','Medium','Input Validation'],
  // Chat, Presence, Developers, Messages (S12, S13, S14) - 14 cases
  ['MOB-057','Chat','S12','Verify tapping Chat tab opens mobile room chat panel & input box','High','UI'],
  ['MOB-058','Chat','S12','Verify sending chat message from mobile displays bubble & syncs live to peers','High','Real-Time'],
  ['MOB-059','Chat','S12','Verify receiving incoming Socket.IO message auto-scrolls mobile chat view','Medium','UX'],
  ['MOB-060','Chat','S12','Verify long 300-char chat message wraps inside bubble without overflowing screen','Medium','Responsive'],
  ['MOB-061','Chat','S12','Verify empty chat submission is blocked on mobile','Medium','Input Validation'],
  ['MOB-062','Chat','S12','Verify Members tab & Activity tab render online dots & logs on mobile','Medium','Functional'],
  ['MOB-063','Chat','S14','Verify /messages threads list switches between rooms cleanly on mobile','High','Functional'],
  ['MOB-064','Chat','S14','Verify sending message from mobile /messages hub persists in MongoDB','High','Database'],
  ['MOB-065','Chat','S14','Verify /messages Open Workspace button launches active coding room on mobile','Medium','Functional'],
  ['MOB-066','Developer Profile','S13','Verify /developers cards stack cleanly on portrait screen with skill filter chips','High','Responsive'],
  ['MOB-067','Developer Profile','S13','Verify searching developer name & filtering skill chip works via touch','High','Functional'],
  ['MOB-068','Developer Profile','S13','Verify tapping Invite on developer card opens mobile room picker modal','High','Integration'],
  ['MOB-069','Developer Profile','S13','Verify own developer card shows (You) and hides Invite button on mobile','High','Authorization'],
  ['MOB-070','Notifications','S12','Verify pending room invite & live Bell notification badge appear on mobile header','High','Integration'],
  // Profile, Notifications, Settings (S15, S16) - 14 cases
  ['MOB-071','Developer Profile','S15','Verify /profile loads avatar banner, stats, skills & Edit Profile form on phone','High','UI'],
  ['MOB-072','Developer Profile','S15','Verify adding/removing skill chips and saving bio persists on mobile','High','Database'],
  ['MOB-073','Developer Profile','S15','Verify updating username < 3 chars shows validation error on mobile','Medium','Boundary Value'],
  ['MOB-074','Developer Profile','S15','Verify viewing other developer public profile hides Edit Profile & email on mobile','High','Security'],
  ['MOB-075','Notifications','S05','Verify tapping Notification Bell opens notifications list & Mark all read updates count','High','Functional'],
  ['MOB-076','Notifications','S05','Verify tapping room invitation notification routes straight to invited room on mobile','High','End-to-End'],
  ['MOB-077','Settings','S16','Verify /settings renders Profile shortcut, Server URL, Editor Prefs & Change Password on mobile','High','UI'],
  ['MOB-078','Settings','S16','Verify configuring Backend Server URL persists across APK restarts','High','Regression'],
  ['MOB-079','Settings','S16','Verify changing Editor Font Size & Tab Size saves in WebView localStorage','Medium','Functional'],
  ['MOB-080','Settings','S16','Verify Change Password validates mismatch & wrong current password on mobile','High','Security'],
  ['MOB-081','Settings','S16','Verify valid password update works and allows mobile re-login','High','Authentication'],
  ['MOB-082','Settings','S16','Verify toggle checkboxes (Auto-Save, Minimap, Word Wrap) respond to touch tap','Medium','UX'],
  ['MOB-083','Keyboard Handling','S16','Verify Settings password fields remain visible above soft keyboard when focused','Medium','Accessibility'],
  ['MOB-084','Navigation','S15','Verify scrolling long profile page smoothly reaches Save Changes CTA','Medium','UX'],
  // Native Android Lifecycle: Back, Keyboard, Orientation, Network, Background/Resume, Security (S17) - 21 cases
  ['MOB-085','Back Button','S17','Verify Android hardware Back button navigates from /projects/:id back to /projects','High','Compatibility'],
  ['MOB-086','Back Button','S17','Verify hardware Back button on root /dashboard or /login handles gracefully without crash','High','Error Handling'],
  ['MOB-087','Keyboard Handling','S17','Verify tapping outside input dismisses Android soft keyboard cleanly','Medium','UX'],
  ['MOB-088','Screen Orientation','S17','Verify rotating device PORTRAIT -> LANDSCAPE re-renders editor without app crash','High','Compatibility'],
  ['MOB-089','Screen Orientation','S17','Verify rotating back LANDSCAPE -> PORTRAIT restores responsive mobile layout','High','Responsive'],
  ['MOB-090','Screen Orientation','S17','Verify active Monaco code buffer and chat input state survive screen rotation','Medium','Regression'],
  ['MOB-091','Internet Disconnection','S17','Verify toggling airplane/offline shows offline Socket status (Syncing) without crash','High','Error Handling'],
  ['MOB-092','Internet Disconnection','S17','Verify API request during offline state displays clean "Cannot reach server" toast','High','Error Handling'],
  ['MOB-093','Network Recovery','S17','Verify restoring Wi-Fi automatically reconnects Socket.IO Realtime Engine to Live','High','Integration'],
  ['MOB-094','Network Recovery','S17','Verify room workspace syncs latest code cleanly after network recovery','High','Regression'],
  ['MOB-095','Application Background and Resume','S17','Verify sending app to background (3s) & resuming retains active route and auth session','High','Compatibility'],
  ['MOB-096','Application Background and Resume','S17','Verify resuming from background re-establishes Socket.IO room presence cleanly','High','Integration'],
  ['MOB-097','Session Management','S17','Verify tampered JWT in mobile WebView triggers 401 redirect to /login','High','Security'],
  ['MOB-098','Session Management','S17','Verify cleartext HTTP to local backend succeeds via network_security_config.xml','High','Integration'],
  ['MOB-099','Navigation','S17','Verify protected routes redirect to /login inside APK when unauthenticated','High','Authorization'],
  ['MOB-100','Navigation','S17','Verify non-owner mobile user gets 403 error trying to access Private Room','High','Security'],
  ['MOB-101','Keyboard Handling','S10','Verify typing multi-line JavaScript brackets on Android keyboard in Monaco editor','Medium','UX'],
  ['MOB-102','Back Button','S12','Verify hardware Back closes open Invite Modal or keeps navigation predictable','Medium','UX'],
  ['MOB-103','Screen Orientation','S12','Verify chat messages & Members tabs remain usable in LANDSCAPE orientation','Medium','Responsive'],
  ['MOB-104','App Launch','S17','Verify Android package & activity signature matches com.codeconnect.app / MainActivity','High','Compatibility'],
  ['MOB-105','Session Management','S17','Verify app termination and cold restart cleanly frees resources without ANR','Medium','Regression'],
];

const SCREEN_NAMES = {
  S01: 'Welcome / Landing Page',
  S02: 'User Registration Page',
  S03: 'User Login Page',
  S04: 'Forgot & Reset Password Page',
  S05: 'Sidebar Navigation & Header Shell',
  S06: 'Main Dashboard Overview',
  S07: 'My Projects Directory',
  S08: 'Project Monaco Editor & Execution',
  S09: 'Coding Rooms Directory',
  S10: 'Room Workspace & Real-Time Sync',
  S11: 'Room Code Execution Console (Judge0)',
  S12: 'Room Chat, Presence & Invitations',
  S13: 'Explore Developers Directory',
  S14: 'Unified Room Messages Hub',
  S15: 'Developer Profile & Public View',
  S16: 'Account Settings & Preferences',
  S17: 'Security, Access Control & Hybrid APK Shell',
};

const master = [];

for (const row of WEB_CASES) {
  const [id, mod, sid, sname, scenario, desc, pre, steps, data, exp, priority, type] = row;
  master.push({
    testCaseId: id,
    platform: 'Web (Selenium)',
    moduleName: mod,
    screenId: sid,
    screenName: sname,
    testScenario: scenario,
    description: desc,
    preconditions: pre,
    testSteps: steps,
    testData: data,
    expectedResult: exp,
    actualResult: 'Not executed yet',
    testStatus: 'NOT EXECUTED',
    priority,
    testType: type,
    defectId: '-',
    executionDate: '-',
  });
}

for (const row of MOB_SPECS) {
  const [shortId, mod, sid, desc, priority, type] = row;
  const id = `TC-${shortId}`;
  master.push({
    testCaseId: id,
    platform: 'Mobile (Appium APK)',
    moduleName: mod,
    screenId: sid,
    screenName: SCREEN_NAMES[sid],
    testScenario: `${mod} (${sid})`,
    description: desc,
    preconditions: 'CodeConnect.apk installed on Android device/emulator + Appium 2 UiAutomator2 server',
    testSteps: `1. Switch/launch com.codeconnect.app\n2. Perform mobile action: ${desc}\n3. Assert expected UI/native state`,
    testData: `package=com.codeconnect.app, screen=${sid}`,
    expectedResult: desc.replace(/^Verify /, ''),
    actualResult: 'Not executed yet',
    testStatus: 'NOT EXECUTED',
    priority,
    testType: type,
    defectId: '-',
    executionDate: '-',
  });
}

const outPath = path.join(__dirname, 'master_test_cases.json');
fs.writeFileSync(outPath, JSON.stringify(master, null, 2));

const byScreen = {};
for (const c of master) {
  byScreen[c.screenId] = (byScreen[c.screenId] || 0) + 1;
}
console.log(`Generated ${master.length} unique test cases (${WEB_CASES.length} Web + ${MOB_SPECS.length} Mobile)`);
console.log('Min per screen:', Math.min(...Object.values(byScreen)), '| Screens:', Object.keys(byScreen).length);
