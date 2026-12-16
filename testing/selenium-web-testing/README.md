# CodeConnect — Selenium WebDriver POM E2E Suite (`selenium-web-testing`)

Automated browser E2E testing framework for the CodeConnect web application using:
- **Selenium WebDriver** (Chrome)
- **Mocha** test runner + **Chai** assertions
- **Page Object Model (POM)** architecture (`pages/`)
- **Mochawesome** interactive HTML & JSON reports (`reports/`)
- Automatic failure screenshots (`screenshots/`)

## Coverage
- **170 Unique Web Test Cases** (`TC-WEB-001` .. `TC-WEB-170`)
- Minimum **10 unique test cases per screen** across all **17 screens (`S01`–`S17`)**

## Run Commands

```bash
cd CodeConnect/testing/selenium-web-testing
npm install

# Run headless Chrome (generates Mochawesome HTML & JSON + selenium-results.json)
npm run test:headless

# Run visible Chrome browser
npm test
```
