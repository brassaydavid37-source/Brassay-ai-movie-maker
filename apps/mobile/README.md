# BRASSAY AI MOVIE MAKER — native mobile app

This is the Expo / React Native app workspace for Android and iPhone. The existing Next.js application remains the web version.

## Local setup

1. Install Node.js and Expo tooling.
2. From this directory, install dependencies with `npm install`.
3. Create `.env` with:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
4. Run `npx expo start` and open it with Expo Go for development.

## Authentication setup

The app uses the same Supabase project as the web app. In Supabase Auth URL Configuration, add the native callback scheme `brassaymovie://auth/callback` to the allowed redirect URLs. Confirm Google is enabled as a provider in Supabase and its OAuth redirect configuration is valid.

## Build Android and iOS binaries

Use EAS Build after configuring the Android package and iOS bundle identifiers in `app.json`. Android APK/AAB and iOS builds are separate outputs. An iOS App Store release requires Apple's developer account and review; an iPhone installable build cannot be produced from Android alone.

## Scope

The native app currently provides a native sign-in shell (email/password and Google OAuth). The Next.js web app remains unchanged. Movie creation, project sync, media processing, and export need the existing server endpoints to be audited and connected before this native app can be called feature-complete.
