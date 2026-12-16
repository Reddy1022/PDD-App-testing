# CodeConnect — Complete Application Analysis & Screen Inventory

## 1. Technology Architecture (Inspected From Source Code)

| Layer | Technology / Details Verified in Source |
|---|---|
| **Frontend Framework** | React 18 (`frontend/package.json`), Vite, Tailwind CSS (`frontend/tailwind.config.js`), React Router DOM (`frontend/src/App.jsx`), Monaco Editor (`@monaco-editor/react`), Lucide React, React Hot Toast, Axios (`frontend/src/services/api.js`), Socket.IO Client (`frontend/src/services/socket.js`) |
| **Backend Framework** | Node.js, Express 4.21.2 (`backend/server.js`), Socket.IO 4.8.1 (`backend/sockets/index.js`), Helmet, CORS, `express-rate-limit` (`backend/middleware/rateLimiter.js`: `authLimiter` 60/15m, `executeLimiter` 25/1m, `apiLimiter` 1000/15m) |
| **Database** | MongoDB with Mongoose 8.9.5 (persistent local `mongodb-memory-server` fallback in `backend/config/db.js`). 6 Collections: `User`, `Project`, `CodingRoom`, `RoomMember`, `Message`, `Notification` |
| **Authentication** | JWT Bearer (`utils/token.js`, `middleware/auth.js`), `bcryptjs` password hashing (`models/User.js`), `localStorage.cc_token` session persistence (`AuthContext.jsx`), Forgot/Reset password flow, Change Password endpoint |
| **Android Mobile Application** | **Hybrid Capacitor 6 Android APK** (`frontend/android`, `frontend/capacitor.config.json`, `appId: com.codeconnect.app`, `CodeConnect.apk` ~4.7 MB). It is **NOT** a separate native UI widget or React Native codebase — `MainActivity.java` hosts the built Vite React WebView (`androidScheme: http`, `cleartext: true`) with Android WebView network security (`network_security_config.xml`), native splash/launcher resources, orientation, hardware back button, and dynamic `ServerConfigModal` backend URL settings. |
| **Code Execution Engine** | Judge0 REST proxy (`backend/controllers/executeController.js`) with Base64 encoding, Java `public class <Name>` normalization to `Main`, polling queue statuses, and client-side sandboxed `<iframe sandbox="">` live preview for HTML & CSS (`CodeExecutionPanel.jsx`) |
| **User Roles & Access Control** | Route-level JWT `protect` middleware; Room roles `creator` vs `editor` (`models/RoomMember.js`); `public` vs `private` room visibility (`utils/roomAccess.js`), invitation emails/IDs, creator-only `DELETE /api/rooms/:id` |

---

## 2. REST API Endpoints Inventory (Discovered From `backend/routes/*`)

| Module | Method & Route | Auth | Controller / Purpose |
|---|---|---|---|
| **System** | `GET /api/health` | Public | DB readiness + LAN IPs |
| **System** | `GET /api/languages` | Public | 7 supported IDE languages + starter templates |
| **System** | `GET /api/download-apk` | Public | Download `CodeConnect.apk` |
| **Auth** | `POST /api/auth/register` | Public (Rate-limited) | Create user account + issue JWT |
| **Auth** | `POST /api/auth/login` | Public (Rate-limited) | Email or username sign-in + JWT |
| **Auth** | `POST /api/auth/forgot-password` | Public (Rate-limited) | Generate SHA-256 reset token |
| **Auth** | `POST /api/auth/reset-password` | Public (Rate-limited) | Verify reset token & update password |
| **Auth** | `GET /api/auth/me` | JWT | Fetch authenticated user profile |
| **Auth** | `PUT /api/auth/change-password` | JWT | Verify current password & set new password |
| **Dashboard** | `GET /api/dashboard/stats` | JWT | Aggregated project, room, collaborator, notification & activity stats |
| **Projects** | `GET /api/projects` | JWT | Search/filter user's projects |
| **Projects** | `POST /api/projects` | JWT | Create new project |
| **Projects** | `GET /api/projects/:id` | JWT (Owner) | Get single project |
| **Projects** | `PUT /api/projects/:id` | JWT (Owner) | Save/update title, description, language, code |
| **Projects** | `DELETE /api/projects/:id` | JWT (Owner) | Delete owned project |
| **Coding Rooms** | `GET /api/rooms` | JWT | List public + accessible joined/invited rooms |
| **Coding Rooms** | `POST /api/rooms` | JWT | Create room with generated `CC-XXXXXX` ID |
| **Coding Rooms** | `POST /api/rooms/join` | JWT | Join room via Room ID or full invitation URL |
| **Coding Rooms** | `POST /api/rooms/:id/leave` | JWT | Leave room & broadcast offline presence |
| **Coding Rooms** | `POST /api/rooms/:id/invite` | JWT | Invite registered developer or save pending Gmail invite |
| **Coding Rooms** | `GET /api/rooms/:id` | JWT (Access check) | Fetch room workspace state + members + activity |
| **Coding Rooms** | `PUT /api/rooms/:id` | JWT (Access check) | Save code/language snapshot + activity log |
| **Coding Rooms** | `DELETE /api/rooms/:id` | JWT (Creator only) | Soft/hard room deletion + notify & kick active sockets |
| **Messages** | `GET /api/messages/threads/me` | JWT | Joined room chat threads + latest message preview |
| **Messages** | `GET /api/messages/:roomId` | JWT (Room access) | Load chronological room chat history |
| **Messages** | `POST /api/messages` | JWT (Room access) | Persist REST chat message & emit Socket event |
| **Developers** | `GET /api/users/profile` | JWT | Get own developer profile |
| **Developers** | `PUT /api/users/profile` | JWT | Update name, username, bio, avatar, skills |
| **Developers** | `GET /api/users` | JWT | Search/filter developers by skill, name, username |
| **Developers** | `GET /api/users/:id` | JWT | Public profile view (email masked for privacy) |
| **Notifications** | `GET /api/notifications` | JWT | Fetch notifications + unread count |
| **Notifications** | `PUT /api/notifications/read-all` | JWT | Mark all unread notifications read |
| **Notifications** | `PUT /api/notifications/:id/read` | JWT | Mark single notification read |
| **Execution** | `POST /api/execute` | JWT (Rate-limited) | Execute JS, Python, Java, C, C++ via Judge0 |

---

## 3. Complete Screen Inventory (17 Web & Hybrid Mobile Screens + Native Shell)

| Screen ID | Screen Name | Route / Context | Primary UI Components & Roles |
|---|---|---|---|
| **S01** | Welcome / Landing Page | `/` (Public) | Hero CTA, Stats strip, Code preview mockup, 6 feature cards, responsive header |
| **S02** | User Registration Page | `/register` (Public) | Name, optional username, email, password, confirm password, validation, ServerConfigModal |
| **S03** | User Login Page | `/login` (Public) | Email/username login, eye toggle, server connectivity badge, forgot password link |
| **S04** | Forgot & Reset Password Page | `/forgot-password` (Public) | Two-step recovery (request reset token + apply new password) |
| **S05** | Sidebar Shell, Topbar & Notifications | `DashboardLayout` (Protected) | 7 nav links, Realtime Engine Live badge, NotificationBell dropdown, mobile drawer |
| **S06** | Main Dashboard Overview | `/dashboard` (Protected) | 4 KPI cards, Quick Create Room modal, Join Room modal, Quick Create Project modal, Recent Projects & Activity |
| **S07** | My Projects Directory | `/projects` (Protected) | Project grid, search input, language filter, New Project modal, delete confirmation |
| **S08** | Project Monaco Editor & Execution Console | `/projects/:id` (Protected) | Monaco editor (`vs-dark`), Format/Copy/Download/Save/Open-in-Room, Judge0 runner & HTML/CSS Sandbox Preview |
| **S09** | Coding Rooms Directory | `/rooms` (Protected) | Join by ID/URL form, All Accessible vs My Joined tabs, Public/Private filter, Copy ID/Link, Create Room modal |
| **S10** | Collaborative Room Workspace & Editor | `/rooms/:roomId` (Protected) | Real-time Socket.IO Monaco sync across users, isolated rooms, Format/Save/Leave/Delete, Invite modal |
| **S11** | Multi-Language Judge0 Console (Room) | `/rooms/:roomId` Panel | Java, Python, C, C++, JS execution with custom `stdin`, `stdout`, `compile_output`, `stderr`, time & KB badges |
| **S12** | Room Chat, Presence, Activity & Invite Flow | `/rooms/:roomId` Sidebar | Live Socket.IO chat, typing indicator, Members online/offline dots, Activity history, Gmail pending invite |
| **S13** | Explore Developers Directory | `/developers` (Protected) | Developer search bar, 7 skill filter chips, `(You)` badge, Profile link, Invite to Room modal |
| **S14** | Unified Room Messages Hub | `/messages` (Protected) | Room thread sidebar, active thread header, Open Workspace link, persistent isolated chat |
| **S15** | Developer Profile & Public View | `/profile` & `/developers/:id` | Gradient banner, Edit Profile form (owner only), skills tag manager, public email masking on other profiles |
| **S16** | Account Settings & Server Config | `/settings` (Protected) | Editor preferences (`fontSize`, `tabSize`, `autoSave`, `minimap`, `wordWrap`), ServerConfigModal, Change Password |
| **S17** | Hybrid APK Shell & Security Guardrails | `com.codeconnect.app` / Guarded Routes | Android Splash, MainActivity WebView, Hardware Back, Rotation, Network Recovery, ProtectedRoute & 401 JWT checks |
