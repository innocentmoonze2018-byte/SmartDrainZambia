# SmartDrain mobile

Expo Router application for Android and iOS.

## Run

```bash
npm install
cp ../../.env.example .env.local
# Set EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY and EXPO_PUBLIC_API_URL.
npm start
```

`EXPO_PUBLIC_API_URL` must be the public HTTPS origin of the web application. Device builds must not point to localhost.

## Checks and builds

```bash
npm run typecheck
npx expo export --platform android
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile production
```

Link an EAS project with `npx eas-cli@latest init` before building. The app uses SecureStore for native auth sessions, AsyncStorage for drafts/queues, Expo Location, ImagePicker, Notifications and React Native Maps.

Offline reports and inspections remain drafts or queued items until the backend confirms synchronisation. No offline item is labelled submitted prematurely.
