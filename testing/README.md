# CodeConnect — Complete QA & Test Automation Suite

Organized into isolated frameworks without mixing test automation code into `frontend/` or `backend/`:

- `testing/selenium-web-testing/` — Selenium WebDriver + Mocha + Chai + Page Object Model + Mochawesome HTML (`170` Web E2E cases across `S01`–`S17`)
- `testing/appium-mobile-testing/` — Appium 2 + UiAutomator2 + WebdriverIO + Mocha + Chai (`105` Android Hybrid APK cases)
- `testing/unit-testing/` — Vitest + React Testing Library + V8 Code Coverage (`14` unit specs)
- `testing/api-testing/` — Supertest + Mocha + Chai + Mochawesome (`12` REST & MongoDB suites)
- `testing/security-testing/` — Supertest automated security controls suite (`10` security specs)
- `testing/performance-testing/` — 100-VU × 1-Min gradual ramp-up load test (`k6`, Apache JMeter `.jmx`, and Node.js runner)
- `testing/test-data/` — Master catalog (`275` unique test cases, `>= 10` per screen)
- `testing/excel-report/` — Python `openpyxl` 12-sheet workbook generator (`CodeConnect_Complete_Test_Report.xlsx`)

## Commands to Execute Every Suite (Windows PowerShell)

```powershell
# 1. Install Web Testing Dependencies
cd "CodeConnect\testing\selenium-web-testing"; npm.cmd install

# 2. Run Selenium Web Automation Tests (Requires backend :5000 & frontend :5173 running)
cd "CodeConnect\testing\selenium-web-testing"; npm.cmd run test:headless

# 3. Install & Run Appium Mobile Tests (Requires Android device/emulator + Appium 2 server)
cd "CodeConnect\testing\appium-mobile-testing"; npm.cmd install; npm.cmd test

# 4. Run Unit Tests with Code Coverage (Vitest + RTL + V8)
cd "CodeConnect\testing\unit-testing"; npm.cmd install; npm.cmd run test:coverage

# 5. Run API & Integration Tests (Supertest)
cd "CodeConnect\testing\api-testing"; npm.cmd install; npm.cmd test

# 6. Run Automated Security Tests (Supertest)
cd "CodeConnect\testing\security-testing"; npm.cmd install; npm.cmd test

# 7. Run 100-VU x 1-Min Baseline Performance / Load Test
cd "CodeConnect\testing\performance-testing"; npm.cmd test

# 8. Generate Complete 12-Sheet Excel Test Report
cd "CodeConnect\testing\excel-report"; python generate_report.py
```
