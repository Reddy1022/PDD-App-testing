const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const config = require('../config/testConfig');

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
    '--disable-gpu',
    '--disable-software-rasterizer',
    '--disable-extensions',
    '--no-sandbox',
    '--disable-dev-shm-usage'
  );

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  await driver.manage().setTimeouts({
    implicit: 2500,
    pageLoad: 45000,
    script: 15000,
  });
  return driver;
}

module.exports = { createChromeDriver };
