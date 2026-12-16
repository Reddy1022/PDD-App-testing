# CodeConnect — Selenium Web E2E Test Suite (Node.js)

Automated end-to-end browser testing suite for the **CodeConnect** web application using **Selenium WebDriver (Node.js)** and **ExcelJS** reporting.

## Coverage Summary
- **Total Test Cases**: **272** across **17 screens/modules** (**14–20 test cases per screen**, exceeding the minimum 10/screen and 250–300 overall target).
- **Multi-Browser Real-Time Testing**: Launches two concurrent Chrome browser sessions (`User A` and `User B`) to verify live Socket.IO code synchronization, typing indicators, room isolation, real-time chat, and instant notifications.
- **Remote Code Execution (Judge0)**: Verifies Python, JavaScript, Java (`public class HelloWorld`), C, C++, compilation errors, runtime errors, and sandboxed HTML/CSS live preview.

## Running the Suite

Ensure the CodeConnect backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) are running, then from `CodeConnect/selenium-tests`:

```bash
npm install
npm test              # Runs visible Chrome E2E suite (272 tests)
npm run test:headless # Runs headless Chrome E2E suite (272 tests)
```

## Excel Analysis Output
Generated automatically at:
- `reports/CodeConnect_Selenium_Test_Report.xlsx`

Sheets included:
1. `Executive Summary` (Formula-driven KPIs, Pass Rate %, Min/Screen compliance check)
2. `Screen Analysis` (Per-screen counts, Pass Rate, Avg Duration, `>= 10 Cases Check`)
3. `Test Cases Detailed` (All 272 test cases with steps, expected/actual results, durations, status)
4. `Failures & Defects` (Detailed failure log + screenshot paths)
5. `Category Breakdown` (Formula breakdown by UI, Functional, Validation, Real-Time, Security, Responsive, API/Execution)
