# CodeConnect — Vitest + React Testing Library Unit Tests (`unit-testing`)

Covers frontend React components (`Avatar`, `LoadingSpinner`, `Modal`, `CodeExecutionPanel`, `languages`, `serverConfig`) and backend utility/security logic (`token`, `roomId`, `roomAccess`, `languages`), generating real V8 code coverage reports.

## Commands
```bash
cd CodeConnect/testing/unit-testing
npm install
npm run test:coverage
```

## Outputs
- JSON Results: `reports/unit-results.json`
- V8 Coverage Summary & HTML: `reports/coverage/`
