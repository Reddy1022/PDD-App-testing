# CodeConnect — Appium 2 Android Mobile Automation Suite (`appium-mobile-testing`)

Mobile automation framework using:
- **Appium 2** + **Appium UiAutomator2 Driver**
- **WebdriverIO** + **Mocha** + **Chai** + **Mochawesome**
- **Target Application**: Hybrid **Capacitor 6** Android APK (`com.codeconnect.app` / `CodeConnect.apk`)

> **Truthfulness Notice**: CodeConnect's mobile app (`frontend/android`) is a **Capacitor hybrid Android APK** wrapping the React WebView inside native `MainActivity`. If no Android Emulator or USB Android device is connected via `adb devices`, tests automatically report as **BLOCKED** rather than fabricating passing results.

## Coverage
- **105 Unique Mobile Test Cases** (`TC-MOB-001` .. `TC-MOB-105`) across 28 mobile modules (App Launch, Splash Screen, Auth, Workspace, Execution, Collab, Chat, Profile, Notifications, Settings, Hardware Back, Soft Keyboard, Orientation, Offline/Network Recovery, Background & Resume).

## Run Commands

```bash
cd CodeConnect/testing/appium-mobile-testing
npm install

# Connect physical Android USB device (USB Debugging ON) or start Emulator, start Appium 2:
npx appium driver install uiautomator2
npx appium

# In another terminal:
npm test
```
