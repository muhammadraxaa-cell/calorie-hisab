# کیلوری حساب

اردو میں کیلوریز کا حساب رکھنے والی ایپ۔ 362 پاکستانی کھانے پہلے سے موجود، بغیر انٹرنیٹ کے بھی چلتی ہے۔ سارا ڈیٹا صرف آپ کے فون میں رہتا ہے۔

An Urdu calorie tracker (installable web app / PWA). Data stays on the device in localStorage.

## Android app

`.github/workflows/android.yml` builds the APK with Capacitor on every push to `main` and publishes it as the release tagged `latest`:
https://github.com/muhammadraxaa-cell/calorie-hisab/releases/download/latest/calorie-hisab.apk

- Signing: the first run that has the `KEYSTORE_PASS` repository secret makes the release key and commits it as `android-signing/calorie-hisab.jks.enc`, encrypted with that password (`openssl enc -aes-256-cbc -pbkdf2 -iter 200000`, key alias `kcal`). Later runs reuse it. Every APK must be signed with this same key, or Android will not install it as an update over the old app, so never delete that file or change the secret. Without the secret the workflow only checks that the app builds.
- `native/patch-android.mjs` sets the version from the run number, removes permissions the app does not use, and copies `native/res` into the Android project.
- The page talks to the native plugins through `Capacitor.nativePromise` (no bundler), so `index.html` stays the single source for the web app, the PWA and the APK.
