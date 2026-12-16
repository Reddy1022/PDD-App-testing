# CodeConnect — Performance & Load Testing (`performance-testing`)

Implements the **100 Virtual Users × 1 Minute (gradual 15s ramp-up)** baseline & load benchmark across 8 CodeConnect operations (Login, Dashboard, Project List/Create, Room Create/Join, Message Send/Retrieve).

Includes:
- `run-performance-test.js` (zero-dependency Node load engine producing `reports/performance-results.json`)
- `k6-load-test.js` (Grafana k6 stages script)
- `codeconnect-load-test.jmx` (Apache JMeter ThreadGroup plan)

## Run Commands
```bash
cd CodeConnect/testing/performance-testing
npm test

# With k6 installed:
npm run test:k6
```
