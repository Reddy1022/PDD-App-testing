#!/usr/bin/env bash
set -uo pipefail

echo "Target mobile app type: Hybrid Capacitor 6 Android APK (CodeConnect.apk / com.codeconnect.app)"
adb wait-for-device || true
adb devices || true

REPO_ROOT="$(pwd)"
APPIUM_PID=""
cleanup() {
  if [ -n "$APPIUM_PID" ]; then
    kill "$APPIUM_PID" >/dev/null 2>&1 || true
  fi
  pkill -f "appium" >/dev/null 2>&1 || true
}
trap cleanup EXIT

"$REPO_ROOT/testing/appium-mobile-testing/node_modules/.bin/appium" \
  --allow-insecure chromedriver_autodownload \
  > "$REPO_ROOT/appium.log" 2>&1 &
APPIUM_PID=$!

APPIUM_UP=0
for _ in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:4723/status >/dev/null; then
    echo "Appium 2 server online (PID $APPIUM_PID)"
    APPIUM_UP=1
    break
  fi
  sleep 2
done

if [ "$APPIUM_UP" -ne 1 ]; then
  ERR_MSG="$(tail -n 20 "$REPO_ROOT/appium.log" 2>/dev/null | tr '\n' ' ')"
  echo "::error::Appium failed to start: $ERR_MSG"
  cat "$REPO_ROOT/appium.log" || true
  exit 1
fi

cd "$REPO_ROOT/testing/appium-mobile-testing" || exit 1
set +e
timeout 480s npm test > mocha-appium.log 2>&1
TEST_EXIT=$?
set -e

cat mocha-appium.log || true
if [ "$TEST_EXIT" -ne 0 ]; then
  echo "=== Appium Server Log (tail 80) ==="
  tail -n 80 "$REPO_ROOT/appium.log" || true
  echo "=== Backend Mobile Log (tail 80) ==="
  tail -n 80 "$REPO_ROOT/backend-appium.log" || true
  SUMMARY="$(grep -E 'failing|Error:|AssertionError|Timeout|SessionNotCreated|chromedriver' mocha-appium.log "$REPO_ROOT/appium.log" 2>/dev/null | tail -n 15 | tr '\n' ' ')"
  echo "::error::Appium Mocha suite exited with code $TEST_EXIT: $SUMMARY"
  exit "$TEST_EXIT"
fi
