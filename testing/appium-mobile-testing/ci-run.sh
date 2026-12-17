#!/usr/bin/env bash
set -uo pipefail

echo "Target mobile app type: Native React Native Kotlin Android APK (android/app/build/outputs/apk/debug/app-debug.apk / com.codeconnect.app)"
adb wait-for-device || true
adb devices || true

REPO_ROOT="$(pwd)"
APPIUM_PID=""
cleanup() {
  if [ -n "${APPIUM_PID:-}" ]; then
    kill "$APPIUM_PID" >/dev/null 2>&1 || true
  fi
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
timeout 600s npm test > mocha-appium.log 2>&1
TEST_EXIT=$?
set -e

cat mocha-appium.log || true
RES_SUMMARY="$(node -e "const fs=require('fs'); const p='reports/appium-results.json'; if(!fs.existsSync(p)){console.log('NO_RESULTS_FILE');} else {const r=JSON.parse(fs.readFileSync(p,'utf8')); const fails=r.cases.filter(c=>c.status==='FAIL').map(c=>c.testCaseId+':'+c.actualResult); const last=r.cases[r.cases.length-1]; console.log('total='+r.total+' passed='+r.passed+' failed='+r.failed+' blocked='+r.blocked+' last='+(last?last.testCaseId:'none')+' fails='+JSON.stringify(fails.slice(0,5)));}" 2>/dev/null || echo 'SUMMARY_PARSE_ERR')"
echo "Appium Results Summary: $RES_SUMMARY"

if [ "$TEST_EXIT" -ne 0 ]; then
  echo "=== Appium Server Log (tail 60) ==="
  tail -n 60 "$REPO_ROOT/appium.log" || true
  echo "=== Backend Mobile Log (tail 60) ==="
  tail -n 60 "$REPO_ROOT/backend-appium.log" || true
  echo "::error::Appium exit=$TEST_EXIT | $RES_SUMMARY"
  exit "$TEST_EXIT"
fi
