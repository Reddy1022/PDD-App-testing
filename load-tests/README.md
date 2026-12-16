# CodeConnect Baseline & Load Testing (`load-tests`)

Simulates **100 concurrent virtual users** running continuously for **1 minute (60 seconds)** across authenticated CodeConnect API endpoints and exports a multi-sheet Excel analysis report.

## Metrics Measured
- **Requests per second (RPS)** overall, per 5s window, and per endpoint
- **Response Time (ms)**: Min, Average (Mean), Median (p50), p95, p99, and Max
- **Error Rate (%)** and **Deployable Performance Verdict**

## Commands

```bash
cd CodeConnect/load-tests
npm install

# Run full 100 Virtual Users x 60 Seconds baseline load test
npm test

# Run quick 100 VUs x 15 Seconds check
npm run test:quick
```

## Excel Output
- `reports/CodeConnect_Load_Test_Report.xlsx`
