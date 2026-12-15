# MAATRA patient app for Android

In GitHub, open **Actions → Patient Android APK**, select a successful run, and download the **MAATRA-patient-demo** artifact. Unzip it and install the APK on Android. Choose a language, open the sample routine, and use **+1 hour** to reach the first sample dose. The app bundles the interface, pictograms, and audio. Keep Android System WebView current so the app can verify the signed routine.

## Build locally

Install Node.js 24, JDK 21, and the Android SDK with platform 36. Run these commands from `frontend`.

```sh
npm ci
npm run build:android
npm run sync:android
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`. The APK is at `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.

## Build for a live server

Set these GitHub Actions repository variables, then run **Patient Android APK** manually with **live** enabled.

| Variable | Value |
| --- | --- |
| `MAATRA_API_BASE_URL` | Phone-reachable HTTPS base URL for MAATRA FastAPI |
| `MAATRA_PHARMACIST_ORIGIN` | HTTPS origin serving the pharmacist web portal |
| `MAATRA_ED25519_PUBLIC_KEY_HEX` | Public verification key for the API signing key |

For a local live build, use the same values with the `VITE_` prefixes `VITE_API_BASE_URL`, `VITE_PHARMACIST_ORIGIN`, and `VITE_ED25519_PUBLIC_KEY_HEX`. Set `VITE_USE_MOCKS=false` before building. Add `https://localhost` to the API's `CORS_ORIGINS` for the Android WebView. Keep the signing private key and Gemini key on the backend.

In live mode, the app uploads the prescription to the configured backend and displays a claim QR for the pharmacist web portal. The patient keeps the app open or returns to it to receive the signed plan through the upload session. The APK is signed for testing and can be installed directly.
