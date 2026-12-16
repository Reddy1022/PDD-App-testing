module.exports = {
  BASE_URL: (process.env.BASE_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  API_URL: (process.env.API_URL || 'http://localhost:5000/api').replace(/\/+$/, ''),
  HEADLESS: process.env.HEADLESS === 'true' || process.argv.includes('--headless'),
  WAIT_TIMEOUT: 12000,
  JUDGE0_TIMEOUT: 28000,
  VIEWPORTS: {
    desktop: { width: 1366, height: 860 },
    tablet: { width: 768, height: 1024 },
    mobile: { width: 390, height: 844 },
  },
};
