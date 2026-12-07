# Running Morning Dose on the Android Emulator

## Prerequisites

- Android SDK with the emulator and platform-tools (Android Studio installs these)
- At least one AVD (virtual device). List yours with `emulator -list-avds`
- Node.js and npm
- Python with `pipenv` (for the backend)
- JDK 17+ (only needed for `npm run android`; check with `java -version`)

## 1. Start the backend (terminal 1)

Skip this step if you use mock data (see [Running without the backend](#running-without-the-backend)).

```bash
cd backend
python -m pipenv sync
python -m pipenv run python backend.py
```

Flask listens on `http://127.0.0.1:5000`. The Android emulator reaches it at
`http://10.0.2.2:5000`, so you don't need to configure anything.

## 2. Boot the emulator (terminal 2)

```bash
emulator -list-avds                  # pick one
emulator -avd Medium_Phone_API_36.1  # replace with your AVD name
```

Wait until the device shows as ready:

```bash
adb devices
# List of devices attached
# emulator-5554   device
```

## 3. Run the app (terminal 3)

```bash
cd morning_dose_native
npm install
npm start          # then press "a" in the Expo terminal
```

This opens the app in Expo Go on the emulator.

### If Expo Go doesn't work

If Expo Go fails (for example, with a native module error), build and install a dev build instead:

```bash
npm run android    # runs expo run:android, which builds the android/ folder with Gradle
```

The first build takes several minutes.

## Running without the backend

Create `morning_dose_native/.env.local` containing:

```text
EXPO_PUBLIC_USE_MOCKS=true
```

Every card then shows placeholder data, so you can skip step 1.

## Troubleshooting

- **`emulator` / `adb` not found**: add the SDK tools to your `PATH`, e.g.
  `export PATH="$HOME/Android/Sdk/emulator:$HOME/Android/Sdk/platform-tools:$PATH"`
- **Cards show network errors**: make sure the backend is running and check
  `curl http://127.0.0.1:5000` on your computer.
- **Pressing "a" says no device found**: the emulator isn't fully booted yet; wait
  for `adb devices` to show `device`, then press `a` again.
- **Stale bundle / weird errors**: restart with a clean cache: `npx expo start -c`.
