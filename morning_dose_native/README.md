# Morning Dose — mobile app (React Native / Expo)

A baseline React Native version of the web app in `../morning_dose`. It runs on Android and iOS.
The web app is unchanged and still works on its own.

## Run it

Start the backend first (see `backend/backend_info.md`), then:

```bash
cd morning_dose_native
npm install
npm start        # then press a for Android emulator, i for iOS simulator,
                 # or scan the QR code with the Expo Go app on your phone
```

For step-by-step Android emulator instructions, see [ANDROID_EMULATOR.md](ANDROID_EMULATOR.md).

The app talks to Flask at `http://10.0.2.2:5000` on the Android emulator and at
`http://localhost:5000` on the iOS simulator. **On a real phone** create `morning_dose_native/.env.local`:

```text
EXPO_PUBLIC_API_BASE=http://<your computer's LAN IP>:5000
```

(`backend.py` listens on 127.0.0.1 only, so a phone can't reach it unless Flask is started with `host="0.0.0.0"`.)

No backend? Put `EXPO_PUBLIC_USE_MOCKS=true` in `.env.local` and every card shows placeholder data.

## Where things live

```text
App.tsx                   Header + one card per enabled topic (swipe left/right)
src/
  platform.ts             Backend URL + storage (AsyncStorage) setup
  theme.ts                Colors (same as morning_dose/src/index.css)
  types.ts                Data shapes (copy of the web app's types.ts)
  api/                    Topic adapters, copied from morning_dose/src/api
    config.ts             LIVE_DATA switches  <- flip a topic live here too
  topics.ts               Topic id -> loader
  preferences.ts          Loads saved preferences (defaults for now)
  notes.ts                Notes/reminders data
  components/
    TopicCard.tsx         One card: loading / error / data
    TopicViews.tsx        What each card shows
```

The data layer in `src/` is copied from the web app. If a poller's output or
`LIVE_DATA` changes in `morning_dose/src/api`, make the same change here.

## Not ported yet

Swipe-away story deck animation, ⋯ menu, Preferences screen, editing notes.

## Checks

```bash
npm run typecheck
npx expo-doctor
```
