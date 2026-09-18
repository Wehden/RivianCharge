# Rivian.Charge

A road-trip companion for the Rivian R1T, R1S, and R2: find EV chargers your
Rivian can actually use, and discover sightseeing stops nearby so a charging
break doubles as a detour.

## Features

- **Map & list of chargers** near you or wherever you pan the map, pulled
  from [Open Charge Map](https://openchargemap.org).
- **Rivian compatibility filter** - highlights chargers with a CCS1 port
  (the native DC fast-charge connector on every current/announced Rivian
  model) or NACS/Tesla Supercharger stalls (usable via Rivian's NACS
  adapter), and can hide everything else.
- **Vehicle setting** (R1T / R1S / R2, in Settings) - personalizes labels
  and shows your model's estimated max DC charge rate. Compatibility itself
  doesn't change between models since they all share the same charge port
  and adapter.
- **Sightseeing spots** near any charger, pulled from Wikipedia's GeoSearch
  API, with a thumbnail, short description, and a link to read more.
- **Trip planner**: enter a start and destination, and it routes you
  (via [OSRM](https://project-osrm.org)), then surfaces the strongest
  compatible chargers and sightseeing spots along the way - not just near
  a single point.
- **Units setting** (metric/imperial, in Settings), applied throughout.
- **Favorites**, saved on-device, for chargers you want to find again.

## Tech stack

Expo (React Native) + TypeScript, `react-native-maps`, `expo-location`,
React Navigation, and `AsyncStorage` for local favorites. No backend - the
app talks directly to Open Charge Map, Wikipedia, OSRM, and OpenStreetMap's
Nominatim (for geocoding place names typed into the trip planner).

## Getting started

```bash
npm install
npm run start   # then press i / a / w, or scan the QR code with Expo Go
```

Works out of the box in [Expo Go](https://expo.dev/go) - no native build
required for development.

### Required: Open Charge Map API key

Open Charge Map now rejects anonymous requests (`403`) - a key is required
for the charger map/list to load at all. Get a free one at
https://openchargemap.org/site/develop/api, then:

```bash
cp .env.example .env
# edit .env and set EXPO_PUBLIC_OCM_API_KEY
```

### A note on this app's free OpenStreetMap-based APIs

Geocoding (Nominatim), routing (OSRM), and the map's own tiles
(tile.openstreetmap.org, via `src/components/OsmTileLayer.tsx`) all use
OpenStreetMap's shared public servers, which are fine for light/personal
use but explicitly not meant for production traffic - no uptime guarantee,
and usage limits apply. Swap in a self-hosted or paid instance before
shipping this to real users.

### Why the map doesn't use Google/Apple Maps

The native map view is deliberately set to `mapType="none"` with an
OpenStreetMap tile overlay instead of Google Maps (Android) / Apple Maps
(iOS). Google Maps on Android requires an API key tied to a Google Cloud
**billing account** (even to stay within the free tier) - without one, the
map renders solid black in Expo Go. Using OSM tiles avoids that requirement
entirely, at the cost of Google's map styling/imagery. If you'd rather use
Google Maps, drop the `mapType`/`<OsmTileLayer />` overrides in
`MapScreen.native.tsx` and `TripScreen.native.tsx`, get a key at
[console.cloud.google.com](https://console.cloud.google.com), and add it
via the `react-native-maps` config plugin in `app.json` - see
[the Expo docs](https://docs.expo.dev/versions/latest/sdk/map-view/).

## Project structure

```
src/
  api/            Open Charge Map, Wikipedia, and routing (OSRM/Nominatim) clients
  components/      Reusable UI (charger cards, connector badges, filters, trip form, OSM map tiles)
  constants/       Rivian connector-compatibility data, per-model specs
  context/         Favorites, units, and vehicle selection (AsyncStorage-backed)
  hooks/           Location, trip planning
  navigation/      React Navigation setup
  screens/         Map, Trip, Charger list, Charger detail, Favorites
  types/           Shared TypeScript types
  utils/           Formatting, distance, compatibility, route-sampling helpers
```

## A note on Rivian charging specs

`src/constants/rivian.ts` documents the connector types the app treats as
compatible (CCS1 native, NACS via Rivian's adapter - identical across R1T,
R1S, and R2) and keeps each model's estimated peak DC charge rate in one
place. R1T/R1S figures are approximate based on Rivian's published specs,
which have shifted across model years; R2's are manufacturer-estimated
since it hasn't launched yet. Update these once current spec sheets are
confirmed.
