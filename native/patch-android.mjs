// Runs in CI after `npx cap add android`, before `npx cap sync android`.
// Usage: node native/patch-android.mjs <build-number>
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const build = Number(process.argv[2]);
if (!Number.isInteger(build) || build < 1) throw new Error('build number missing');

// 1. Version: every APK gets a higher versionCode so Android accepts it as an update.
const gradlePath = 'android/app/build.gradle';
let gradle = readFileSync(gradlePath, 'utf8');
const before = gradle;
gradle = gradle
  .replace(/versionCode \d+/, `versionCode ${build}`)
  .replace(/versionName "[^"]*"/, `versionName "1.${build}"`)
  .replace(/minifyEnabled true/g, 'minifyEnabled false');
if (!gradle.includes(`versionCode ${build}`) || !gradle.includes(`versionName "1.${build}"`)) {
  throw new Error('could not set version in build.gradle');
}
if (gradle !== before) writeFileSync(gradlePath, gradle);

// 2. Permissions: the health plugin declares read/write access to ~50 kinds of
// health data. The app only reads steps, so drop the rest from the final
// manifest (Health Connect lists every declared permission to the user).
// Exact alarms are not used either: reminders are scheduled as inexact.
const keep = new Set(['android.permission.health.READ_STEPS']);
const healthManifest = readFileSync('node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml', 'utf8');
const remove = [...healthManifest.matchAll(/uses-permission android:name="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((p) => !keep.has(p));
remove.push('android.permission.SCHEDULE_EXACT_ALARM');

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(manifestPath, 'utf8');
if (!manifest.includes('xmlns:tools=')) {
  manifest = manifest.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android"',
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools"');
}
const lines = remove.map((p) => `    <uses-permission android:name="${p}" tools:node="remove" />`).join('\n');
manifest = manifest.replace('</manifest>', `\n    <!-- Not used by this app -->\n${lines}\n</manifest>`);
if (!manifest.includes('xmlns:tools=') || !manifest.includes('tools:node="remove"')) {
  throw new Error('could not patch AndroidManifest.xml');
}
writeFileSync(manifestPath, manifest);

// 3. Extra Android resources (notification icon).
const copyDir = (from, to) => {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const src = join(from, name), dst = join(to, name);
    if (statSync(src).isDirectory()) copyDir(src, dst);
    else copyFileSync(src, dst);
  }
};
copyDir('native/res', 'android/app/src/main/res');

console.log(`versionCode ${build}, versionName 1.${build}; removed ${remove.length} unused permissions`);
