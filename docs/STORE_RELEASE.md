# Getting this onto the App Store and Google Play

## Blockers to fix first

1. **Brand.** The app is now called **ChargeTrail** (`app.json` name, scheme and bundle IDs
   `com.wehden.chargetrail`; the icon is a generic bolt). Before relying on it, search both
   stores and the trademark registers for conflicts. Bundle IDs are permanent once uploaded.
   The Expo `slug` is still `rivian-charge` because the EAS project is registered under it
   (EAS refuses to build if they differ); it isn't shown in the stores. For a clean slug,
   create a new EAS project (`eas init`) and update `extra.eas.projectId`. Mention Rivian
   compatibility only in the description ("for Rivian drivers"), plus the "not affiliated"
   line the About screen already has. Local storage keys still start with `rivian-charge:`
   on purpose, so existing installs keep their data.
2. **Map providers.** The OpenStreetMap demo servers (tiles, Nominatim, OSRM) prohibit
   production traffic. Set `EXPO_PUBLIC_OSRM_URL`, `EXPO_PUBLIC_GEOCODER_URL`,
   `EXPO_PUBLIC_TILE_URL` and `EXPO_PUBLIC_TILE_ATTRIBUTION` (see `.env.example`) to a paid or
   self-hosted provider. Self-hosted OSRM also enables the speed-limit sign.
3. **Open Charge Map key.** Set `EXPO_PUBLIC_OCM_API_KEY`. Anything prefixed
   `EXPO_PUBLIC_` ends up in the app binary, so use a key intended for client apps.
4. **Leaflet from a CDN.** The map page loads Leaflet from unpkg.com at runtime. Bundle it
   (or self-host it) so the map doesn't depend on a third-party CDN being up.

## Accounts

- Apple Developer Program ($99/yr).
- Google Play Console ($25 once). New personal accounts must run a closed test with at least
  12 testers for 14 days before applying for production.

## Build and submit (run locally; EAS isn't reachable from the coding sandbox)

```bash
npx eas-cli login
npx eas-cli build --platform all --profile production
npx eas-cli submit --platform ios
npx eas-cli submit --platform android   # first upload must be done by hand in Play Console
```

Test on real devices through TestFlight and a Play internal/closed track first. None of the
navigation features have been verified on a device yet.

## Review risks specific to this app

- **Background location.** Play needs a permission declaration and a short demo video for
  `ACCESS_BACKGROUND_LOCATION`; Apple needs a clear "Always" purpose string. If you don't need
  guidance with the screen off, drop background location to simplify review.
- **iOS `audio` background mode** (voice prompts). Remove it if testing shows it isn't needed.
- **Estimates.** Battery/range numbers are rough; the About screen says so. Keep that wording in the
  store description too.

## Store listing checklist

- [ ] Public privacy policy URL (start from `docs/PRIVACY_POLICY.md`)
- [ ] Apple "App Privacy" answers and Google "Data safety" form (location: used for app
      functionality, not stored on a server by you; third-party services receive requests)
- [ ] Screenshots for required device sizes
- [ ] Description, keywords, support URL or email, age/content rating questionnaires
- [ ] Review notes with a sample route and how to grant location
- [ ] OpenStreetMap, Open Charge Map and provider attribution visible in the app (About screen)
