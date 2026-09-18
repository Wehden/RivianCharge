# Rivian.Charge

A road-trip companion for the Rivian R2: find EV chargers the R2 can actually
use, and discover sightseeing stops nearby so a charging break doubles as a
detour.

## Features

- **Map & list of chargers** near you or wherever you pan the map, pulled
  from [Open Charge Map](https://openchargemap.org).
- **R2 compatibility filter** - highlights chargers with a CCS1 port (the
  R2's native DC fast-charge connector) or NACS/Tesla Supercharger stalls
  (usable via Rivian's NACS adapter), and can hide everything else.
- **Sightseeing spots** near any charger, pulled from Wikipedia's GeoSearch
  API, with a thumbnail, short description, and a link to read more.
- **Favorites**, saved on-device, for chargers you want to find again.

## Tech stack

Expo (React Native) + TypeScript, `react-native-maps`, `expo-location`,
React Navigation, and `AsyncStorage` for local favorites. No backend - the
app talks directly to Open Charge Map and Wikipedia.

## Getting started

```bash
npm install
npm run start   # then press i / a / w, or scan the QR code with Expo Go
```

Works out of the box in [Expo Go](https://expo.dev/go) - no native build
required for development.

### Optional: Open Charge Map API key

The app works anonymously, but Open Charge Map rate-limits anonymous
requests much more aggressively than keyed ones. Get a free key at
https://openchargemap.org/site/develop/api, then:

```bash
cp .env.example .env
# edit .env and set EXPO_PUBLIC_OCM_API_KEY
```

### Maps on Android/iOS production builds

`react-native-maps` works in Expo Go with no setup. For a standalone build
you'll need a Google Maps API key for Android (and optionally iOS) - see
[the Expo docs](https://docs.expo.dev/versions/latest/sdk/map-view/) and add
it via the `react-native-maps` config plugin in `app.json`.

## Project structure

```
src/
  api/            Open Charge Map + Wikipedia clients
  components/      Reusable UI (charger cards, connector badges, filters)
  constants/       R2 connector-compatibility data
  context/         Favorites (AsyncStorage-backed)
  hooks/           Location
  navigation/      React Navigation setup
  screens/         Map, Charger list, Charger detail, Favorites
  types/           Shared TypeScript types
  utils/           Formatting, distance, compatibility helpers
```

## A note on R2 charging specs

Rivian has not published final, locked charging specs for the R2 as of this
writing. `src/constants/rivian.ts` documents the connector types the app
treats as R2-compatible (CCS1 native, NACS via Rivian's adapter) and keeps
estimated peak charge rates in one place so they're easy to update once
Rivian confirms production numbers.
