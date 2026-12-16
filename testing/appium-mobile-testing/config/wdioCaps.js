const path = require('path');

module.exports = {
  APPIUM_HOST: process.env.APPIUM_HOST || '127.0.0.1',
  APPIUM_PORT: Number(process.env.APPIUM_PORT || 4723),
  MOBILE_BACKEND_URL: process.env.MOBILE_BACKEND_URL || 'http://10.0.2.2:5000/api',
  APK_PATH: path.resolve(__dirname, '..', '..', '..', 'CodeConnect.apk'),
  CAPABILITIES: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
    'appium:app': path.resolve(__dirname, '..', '..', '..', 'CodeConnect.apk'),
    'appium:appPackage': 'com.codeconnect.app',
    'appium:appActivity': '.MainActivity',
    'appium:autoWebview': true,
    'appium:ensureWebviewsHavePages': true,
    'appium:newCommandTimeout': 120,
    'appium:noReset': false,
  },
};
