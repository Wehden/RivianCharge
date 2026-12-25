# Rivian.Charge

A road-trip companion for the Rivian R1T, R1S, and R2: find EV chargers your
Rivian can actually use, and discover sightseeing stops nearby so a charging
break doubles as a detour.

## Features

- **Map & list of chargers** near you or wherever you pan the map, pulled
  from [Open Charge Map](https://openchargemap.org).
- **Adapter-type filter** (Map & Chargers list) - toggle CCS1, NACS
  (Tesla Supercharger), and/or J1772 (L2) on or off to only see chargers
  with the plug you want. Defaults to CCS1 + NACS (DC fast, both usable on
  every current/announced Rivian model, one natively and one via adapter).
- **Vehicle setting** (R1T / R1S / R2, in Settings) - personalizes labels
  and shows your model's native connector and estimated max DC charge
  rate. R1T/R1S also get a **model year** picker (2022-2026), since Rivian
  switched R1 to a native NACS port starting MY2026 - R2 always has one. A
  charger's detail screen then shows whether it's compatible with your
  specific vehicle, and whether that's via the native port or an adapter.
- **Sightseeing spots** near any charger, pulled from Wikipedia's GeoSearch
  API, with a thumbnail, short description, and a link to read more.
- **Trip planner**: enter a start and destination, and it routes you
  (via [OSRM](https://project-osrm.org)), then surfaces the strongest
  compatible chargers and sightseeing spots along the way - not just near
  a single point. When OSRM offers more than one comparable route
  ("Fastest" / "Alternate" chips), switching between them re-searches
  chargers and sightseeing along whichever one is selected. Ferry
  crossings that a route includes (common ones like Fauntleroy-Vashon,
  Mukilteo-Clinton, or Washington State Ferries' San Juan Islands routes)
  are called out by name with their crossing time - see the note on ferry
  routing below for a known gap on some specific crossings.
- **Home charger** (Settings) - set its connector type (CCS1/NACS/L2) and
  an address or your current location; it shows up on the map as a red
  pin, easy to tell apart from public chargers, with the connector type
  in its label.
- **Units setting** (metric/imperial, in Settings), applied throughout.
- **Favorites**, saved on-device, for chargers you want to find again.
- **Favorite status alerts** (Settings, off by default) - opening the
  Favorites tab re-checks each favorited charger's connector status
  against Open Charge Map, and sends a local notification naming what
  changed if it's different from last time. Requires notification
  permission, and needs a real native build - not supported in the web
  preview, and not supported in Expo Go on Android either, since Expo Go
  dropped `expo-notifications`' native module there starting SDK 53. Turning
  the setting on in an unsupported environment shows an explanation instead
  of silently doing nothing; try it in a custom development build (`eas
  build --profile development`) instead.
- **Appearance setting** (System/Light/Dark, in Settings) - the whole app,
  including the map markers, route line, and the map's own tiles, follows
  your choice. System mode follows the device's OS-level light/dark setting
  automatically. Dark mode's map uses a CSS filter over the same standard
  OpenStreetMap tiles used everywhere (rather than a second tile source
  with its own light/dark variants - CARTO used to offer free ones, but
  they now require an API key, serving an "API key required" watermark
  instead of an error for unkeyed requests). The map's light/dark tiles
  are set when it first mounts, so switching the setting while already on
  the Map or Trip tab won't recolor the tiles on an already-open map until
  you revisit that tab.
- **Color theme setting** (Classic/Horizon, in Settings) - pick between the
  original Rivian forest-green accent ("Classic") and a brighter modern
  cyan-blue accent ("Horizon"), independent of the light/dark choice above.
  Cards throughout the app use a soft elevated style (rounded corners, subtle
  shadows) rather than hard borders.

## Tech stack

Expo (React Native) + TypeScript, a Leaflet map rendered via
`react-native-webview` (see "Why not Google/Apple Maps" below),
`expo-location`, React Navigation with `@expo/vector-icons` (Ionicons) for
the tab bar, and `AsyncStorage` for local favorites.
No backend - the app talks directly to Open Charge Map, Wikipedia, OSRM,
and OpenStreetMap's Nominatim (for geocoding place names typed into the
trip planner).

## Getting started

```bash
npm install
npm run start   # then press i / a / w, or scan the QR code with Expo Go
```

Works out of the box in [Expo Go](https://expo.dev/go) - no native build
required for development.

The launch splash screen (`expo-splash-screen`, configured in `app.json`)
is the one piece of native config that doesn't preview in Expo Go - it
always shows the app icon while loading there instead, regardless of this
config. You'll only see the actual splash (brand-green background, bolt
mark) in a real standalone/preview build via `eas build`.

### Required: Open Charge Map API key

Open Charge Map now rejects anonymous requests (`403`) - a key is required
for the charger map/list to load at all. Get a free one at
https://openchargemap.org/site/develop/api, then:

```bash
cp .env.example .env
# edit .env and set EXPO_PUBLIC_OCM_API_KEY
```

### Publishing to the app stores

See [docs/STORE_RELEASE.md](docs/STORE_RELEASE.md) for the release checklist (rename, production
map providers, accounts, EAS build/submit, review risks) and
[docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md) for a privacy policy draft.

### Optional: posted speed limits (self-hosted OSRM)

The navigation screen can show the posted speed limit, but the public OSRM
demo server rejects the `maxspeed` annotation it needs. To enable it, run your
own OSRM (5.21+) and set `EXPO_PUBLIC_OSRM_URL` in `.env`, e.g.
`EXPO_PUBLIC_OSRM_URL=http://your-host:5000/route/v1/driving`. Without it the
speed-limit sign simply doesn't appear.

### A note on this app's free OpenStreetMap-based APIs

Geocoding (Nominatim), routing (OSRM), and the map's own tiles
(tile.openstreetmap.org, loaded inside `src/components/LeafletMap.tsx`) all
use OpenStreetMap's shared public servers, which are fine for
light/personal use but explicitly not meant for production traffic - no
uptime guarantee, and usage limits apply. Swap in a self-hosted or paid
instance before shipping this to real users.

### A note on ferry routing

OSRM's driving directions do include ferries when the underlying
OpenStreetMap way is tagged as vehicle-routable (`src/api/routing.ts`
detects these via `step.mode === "ferry"` and the trip planner shows them
by name with their crossing time). This works well for many Puget Sound
crossings (Fauntleroy-Vashon, Mukilteo-Clinton, the San Juan Islands
routes) - but not all: Seattle-Bainbridge, for example, is missing from
OSRM's routable graph as of this writing, so a Bainbridge Island trip
silently gets a much longer all-driving route instead (confirmed by
testing directly against the OSRM API, including from coordinates right
at both ferry terminals - not a bug in this app, but a gap in the
upstream map data it has no way to override). If a route seems
unexpectedly long for an island destination, that's the likely cause.

### Why the map isn't Google/Apple Maps

The map (`src/components/LeafletMap.tsx`) is [Leaflet](https://leafletjs.com)
rendered inside a `react-native-webview`, not `react-native-maps`. On
Android, `react-native-maps` always wraps the native Google Maps SDK - it
requires a Google Cloud **billing account** just to render anything at all
(even to stay within the free tier, and even for custom tiles with
`mapType="none"`), confirmed by testing on a real device: without a key,
the map renders solid black in Expo Go, no matter the tile source. A
WebView-based Leaflet map sidesteps that entirely - free, no account, same
approach used by the rest of the app - at the cost of Google's/Apple's
native map styling and a slightly less "native" feel (JS-driven pan/zoom
inside a WebView rather than a native map view).

If you'd rather have native Google/Apple Maps, `react-native-maps` is a
reasonable swap back in for `MapScreen.native.tsx`/`TripScreen.native.tsx`;
you'll need a Google Maps API key (with billing enabled) from
[console.cloud.google.com](https://console.cloud.google.com) for Android,
added via the `react-native-maps` config plugin in `app.json` - see
[the Expo docs](https://docs.expo.dev/versions/latest/sdk/map-view/). iOS
needs no key (Apple Maps).

## Project structure

```
src/
  api/            Open Charge Map, Wikipedia, and routing (OSRM/Nominatim) clients
  components/      Reusable UI (charger cards, connector badges, filters, trip form, Leaflet map)
  constants/       Rivian connector-compatibility data, per-model specs
  context/         Favorites, units, vehicle, and home charger (AsyncStorage-backed)
  hooks/           Location, trip planning
  navigation/      React Navigation setup
  screens/         Map, Trip, Charger list, Charger detail, Favorites
  types/           Shared TypeScript types
  utils/           Formatting, distance, compatibility, route-sampling helpers
```

## A note on Rivian charging specs

`src/constants/rivian.ts` documents which connectors the app treats as
compatible (CCS1 and NACS - both work on every model, just one is native
and the other needs Rivian's adapter) and which one is native for a given
model + model year (`getNativeConnectorId`). Rivian's charge-port strategy
flipped for the 2026 model year: R2 (a single generation) and MY2026+
R1T/R1S have a native NACS port (CCS1 via adapter); earlier R1T/R1S have a
native CCS1 port instead (NACS via adapter) - which is why R1T/R1S get a
model year picker in Settings (`NACS_NATIVE_MODEL_YEAR`, `R1_MODEL_YEARS`)
but R2 doesn't. It also keeps each model's estimated peak DC charge rate
in one place; R1T/R1S figures are approximate based on Rivian's published
specs, which have shifted across model years, and R2's are
manufacturer-estimated since it hasn't launched yet. Update these once
current spec sheets are confirmed.
