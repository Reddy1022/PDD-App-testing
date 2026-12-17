# CodeConnect — Appium Android Mobile E2E Test Suite (Node.js)

Automated end-to-end mobile testing suite for **CodeConnect.apk** (`com.codeconnect.app`) using **Appium 2 (UiAutomator2)**, **WebdriverIO (Node.js)**, and **ExcelJS** reporting.

## Coverage Summary
- **Total Test Cases**: **272** across **17 mobile screens/modules** (**14–20 test cases per screen**, exceeding the minimum 10/screen and 250–300 overall target).
- **Native React Native Android Testing**: Tests native React Native Kotlin APK launch (`MainActivity.kt`), hardware Back button, background/foreground lifecycle, orientation rotation (`PORTRAIT`/`LANDSCAPE`), soft keyboard handling, and native UI flows across all screens.

## Prerequisites for Live Execution
1. Connect a physical Android phone (with **USB Debugging** enabled) or start an Android Emulator (`adb devices` must list a device).
2. Install the UiAutomator2 driver and start Appium server:
   ```bash
   npx appium driver install uiautomator2
   npx appium
   ```
3. Ensure CodeConnect backend is running and reachable from the phone (`MOBILE_BACKEND_URL`, e.g., `http://172.20.10.3:5000` or tunnel URL).

## Running the Suite

From `CodeConnect/appium-tests`:

```bash
npm install
npm test             # Executes all 272 E2E mobile tests on connected Android device/emulator
npm run export-plan  # Exports the 272-case Excel Test Matrix & Screen Analysis without a device
```

## Excel Analysis Output
Generated at:
- `reports/CodeConnect_Appium_Test_Report.xlsx`
