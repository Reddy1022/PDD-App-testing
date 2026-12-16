# CodeConnect — Smart Collaborative Platform for Developers

CodeConnect is a full-stack, real-time collaborative coding platform designed for software engineering teams, pair programming, technical interviews, and academic collaboration. Multiple developers can create or join coding rooms, edit code simultaneously in Monaco Editor, chat in real time, execute programs securely via Judge0, manage projects, and explore fellow developers.

- **GitHub Repository**: https://github.com/Reddy1022/PDD-App-testing
- **Automated Testing Suites**: `selenium-tests/` (Web E2E, 272 cases) & `appium-tests/` (Android APK E2E, 272 cases) with Excel analysis reports.

---

## Features

- **Authentication & Security**: User registration, login, forgot/reset password flow, JWT authentication, bcrypt password hashing, protected routes, Helmet security headers, CORS configuration, and rate limiting.
- **Main Dashboard**: Real-time statistics (total projects, active coding rooms, online collaborators, unread notifications), recent projects, recent activity feed, and quick-action modals.
- **Real-Time Collaborative Code Editor**:
  - Powered by **Monaco Editor** (`vs-dark` theme) with line numbers, code formatting, syntax highlighting, copy, download, and auto-save.
  - Supports **JavaScript, Python, Java, C, C++, HTML, and CSS**.
  - **Socket.IO synchronization** with room isolation, typing indicators, live presence (online/offline), and automatic reconnection recovery.
- **Coding Room Management**: Create public or private rooms with unique Room IDs (`CC-XXXXXX`), join by ID, share invitation links, invite developers, view room members and creator, leave room, or delete room (creator only).
- **Real-Time Chat System**: Room-scoped instant messaging with timestamps, sender names, auto-scroll, typing indicators, and MongoDB persistence, plus a unified **Messages** view.
- **Remote Code Execution (Judge0)**: Secure execution of Python, Java, C, C++, and JavaScript with custom `stdin`, `stdout`, compilation error output, runtime errors (`stderr`), execution time, and memory usage (plus sandboxed live browser preview for HTML & CSS). Submitted code is never executed on the Node.js server.
- **Project Management**: Create, search, filter, edit, run, download, and delete programming projects stored in MongoDB, or launch any project directly into a live collaborative room.
- **Developer Profiles & Exploration**: Search developers by name, username, bio, or programming skills; update profile picture, bio, and skills; send direct room invitations.
- **Real-Time Notifications**: Instant Socket.IO and persisted MongoDB notifications for room invites, member joins, messages, and collaboration updates.

---

## Folder Structure

```text
CodeConnect/
  frontend/
    src/
      components/        # Avatar, Modal, NotificationBell, CodeExecutionPanel, ProtectedRoute
      context/           # AuthContext, SocketContext, NotificationContext
      hooks/             # useEditorPreferences
      layouts/           # DashboardLayout (Sidebar + Topbar)
      pages/             # Landing, Auth, Dashboard, Projects, Rooms, Workspace, Developers, Messages, Profile, Settings
      services/          # Axios API client, Socket.IO client, language configs
      styles/            # Tailwind CSS design system
  backend/
    config/              # MongoDB connection & supported languages
    controllers/         # Auth, Projects, Rooms, Messages, Users, Notifications, Execute, Dashboard
    middleware/          # JWT protect middleware, rate limiters, error handler
    models/              # User, Project, CodingRoom, RoomMember, Message, Notification
    routes/              # Express REST API routers
    sockets/             # Socket.IO real-time collaboration & chat engine
    tests/               # Unit & API/Socket.IO integration tests
    utils/               # Token helpers, unique Room ID generator, room access & notifications
    server.js            # Express + HTTP + Socket.IO server entry point
  selenium-tests/        # 272-case Web E2E test suite & Excel analysis report
  appium-tests/          # 272-case Android APK E2E test suite & Excel analysis report
  load-tests/            # 100-VU x 60s Baseline Load Test & Excel analysis report
  .github/workflows/     # GitHub Actions CI, Unit, E2E & Load testing workflow
  .env.example
  README.md
```

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Monaco Editor (`@monaco-editor/react`), Lucide React, Socket.IO Client, Axios, React Hot Toast
- **Backend**: Node.js, Express.js, Socket.IO, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Express Rate Limit
- **Database**: MongoDB
- **Code Execution**: Judge0 API (RapidAPI or self-hosted Judge0 CE)

---

## Installation & Setup

### 1. Prerequisites

- **Node.js** v18+ (tested with Node.js v24)
- **MongoDB** (Local `mongod` instance or MongoDB Atlas connection string)
- **Judge0 API Key** (from [RapidAPI Judge0 CE](https://rapidapi.com/judge0-official/api/judge0-ce) or a self-hosted Judge0 instance)

### 2. Install Dependencies

```bash
# Backend dependencies
cd CodeConnect/backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `CodeConnect/backend/.env` and update the values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# MongoDB Connection
MONGODB_URI=mongodb://127.0.0.1:27017/codeconnect
# Set to true only if running locally without an installed MongoDB daemon
USE_IN_MEMORY_DB=false

# JWT
JWT_SECRET=replace_with_a_strong_64_char_random_secret
JWT_EXPIRES_IN=7d

# Judge0 API
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_judge0_rapidapi_key_here
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
```

Create `CodeConnect/frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> **Note on Judge0 Setup**:
> 1. Sign up on RapidAPI and subscribe to **Judge0 CE** (free tier available).
> 2. Copy your `X-RapidAPI-Key` into `JUDGE0_API_KEY` in `backend/.env`.
> 3. Alternatively, if running a self-hosted Judge0 CE instance locally, set `JUDGE0_API_URL=http://localhost:2358` and leave `JUDGE0_API_KEY` empty.

---

## Running the Application Locally

Start the backend server (from `CodeConnect/backend`):

```bash
npm run dev
```

Start the frontend development server (from `CodeConnect/frontend`):

```bash
npm run dev
```

Open your browser at **http://localhost:5173**.

---

## Running Automated Tests

The backend includes an end-to-end integration test suite covering REST APIs, JWT auth, MongoDB persistence, private room access control, Socket.IO real-time synchronization, room isolation, and chat persistence:

```bash
cd CodeConnect/backend
npm test
```

---

## REST API Endpoints

### Authentication
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get currently authenticated user
- `POST /api/auth/forgot-password` — Request password reset token
- `POST /api/auth/reset-password` — Reset password using token
- `PUT /api/auth/change-password` — Change password while signed in

### Projects
- `GET /api/projects` — List user projects (supports `?search=` and `?language=`)
- `GET /api/projects/:id` — Get single project details
- `POST /api/projects` — Create a project
- `PUT /api/projects/:id` — Update a project
- `DELETE /api/projects/:id` — Delete a project (owner only)

### Coding Rooms
- `POST /api/rooms` — Create a coding room with a unique Room ID
- `GET /api/rooms` — List accessible coding rooms
- `POST /api/rooms/join` — Join an existing room by Room ID
- `GET /api/rooms/:id` — Get room details and members
- `PUT /api/rooms/:id` — Update/save room code or language
- `POST /api/rooms/:id/leave` — Leave a coding room
- `POST /api/rooms/:id/invite` — Invite a developer to a room
- `DELETE /api/rooms/:id` — Delete a room (creator only)

### Messages, Users, Notifications & Execution
- `GET /api/messages/:roomId` — Get room chat history
- `POST /api/messages` — Send & persist a chat message
- `GET /api/messages/threads/me` — List room chat threads for current user
- `GET /api/users/profile` / `PUT /api/users/profile` — View or update profile
- `GET /api/users` — Explore & search developers
- `GET /api/notifications` / `PUT /api/notifications/:id/read` — Manage notifications
- `POST /api/execute` — Execute code via Judge0 API
- `GET /api/dashboard/stats` — Fetch dashboard statistics and recent activity
