const fs = require('fs');
const path = require('path');
const os = require('os');
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const config = require('../config/testConfig');

function findCachedChromedriver() {
  if (process.env.CHROMEDRIVER_PATH && fs.existsSync(process.env.CHROMEDRIVER_PATH)) {
    return process.env.CHROMEDRIVER_PATH;
  }
  const base = path.join(os.homedir(), '.cache', 'selenium', 'chromedriver');
  if (!fs.existsSync(base)) return null;
  const binName = process.platform === 'win32' ? 'chromedriver.exe' : 'chromedriver';
  const stack = [base];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile() && ent.name === binName) return full;
    }
  }
  return null;
}

async function createChromeDriver({
  headless = config.HEADLESS,
  width = config.VIEWPORTS.desktop.width,
  height = config.VIEWPORTS.desktop.height,
} = {}) {
  const options = new chrome.Options();
  if (headless) {
    options.addArguments('--headless=new');
  }
  options.addArguments(
    `--window-size=${width},${height}`,
    '--no-proxy-server',
    '--disable-gpu',
    '--disable-software-rasterizer',
    '--disable-extensions',
    '--no-sandbox',
    '--disable-dev-shm-usage'
  );

  let builder = new Builder().forBrowser('chrome').setChromeOptions(options);
  const cachedDriver = !process.env.CI ? findCachedChromedriver() : null;
  if (cachedDriver) {
    builder = builder.setChromeService(new chrome.ServiceBuilder(cachedDriver));
  }

  const driver = await builder.build();

  await driver.manage().setTimeouts({
    implicit: 2500,
    pageLoad: 45000,
    script: 15000,
  });
  return driver;
}

module.exports = { createChromeDriver };
