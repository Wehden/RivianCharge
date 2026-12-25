// Map/routing/geocoding providers. By default the app uses OpenStreetMap's
// shared public servers, which are fine for development but NOT allowed for
// production traffic. Set the EXPO_PUBLIC_* variables (see .env.example) to
// point at a paid or self-hosted provider before shipping to a store.

const env = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined);

const CUSTOM_OSRM = env(process.env.EXPO_PUBLIC_OSRM_URL);
const CUSTOM_GEOCODER = env(process.env.EXPO_PUBLIC_GEOCODER_URL);
const CUSTOM_TILES = env(process.env.EXPO_PUBLIC_TILE_URL);

export const PROVIDERS = {
  /** OSRM-compatible `/route/v1/driving` base URL. */
  routingUrl: CUSTOM_OSRM ?? "https://router.project-osrm.org/route/v1/driving",
  /** Only self-hosted OSRM supports the `maxspeed` annotation (speed limits). */
  routingSupportsMaxspeed: !!CUSTOM_OSRM,
  /** Nominatim-compatible `/search` URL. */
  geocoderUrl: CUSTOM_GEOCODER ?? "https://nominatim.openstreetmap.org/search",
  /** Leaflet tile URL template, e.g. https://tiles.example.com/{z}/{x}/{y}.png?key=... */
  tileUrl: CUSTOM_TILES ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  /** HTML shown in the map's attribution control (your provider may require specific text). */
  tileAttribution:
    env(process.env.EXPO_PUBLIC_TILE_ATTRIBUTION) ?? "&copy; OpenStreetMap contributors",
  /** True if any of routing, geocoding or tiles still uses an OpenStreetMap public server. */
  usesPublicDemoServers: !CUSTOM_OSRM || !CUSTOM_GEOCODER || !CUSTOM_TILES,
};

/** Public URL of the hosted privacy policy (see docs/STORE_RELEASE.md). Unset hides the in-app link. */
export const PRIVACY_POLICY_URL = env(process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL);
