import { Coordinates, SightseeingSpot } from "../types";
import { haversineDistanceKm } from "../utils/distance";

const BASE_URL = "https://en.wikipedia.org/w/api.php";

interface RawPage {
  pageid: number;
  title: string;
  extract?: string;
  thumbnail?: { source: string };
  coordinates?: { lat: number; lon: number }[];
}

interface FetchSightseeingOptions {
  center: Coordinates;
  radiusMeters?: number;
  limit?: number;
}

// Wikipedia's GeoSearch API (no key required) - used as a free, global
// source of "things worth a detour" near a charger or route stop.
export async function fetchNearbySightseeing({
  center,
  radiusMeters = 10000,
  limit = 15,
}: FetchSightseeingOptions): Promise<SightseeingSpot[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "geosearch",
    ggscoord: `${center.latitude}|${center.longitude}`,
    ggsradius: String(Math.min(radiusMeters, 10000)),
    ggslimit: String(limit),
    prop: "coordinates|pageimages|extracts",
    exintro: "1",
    explaintext: "1",
    exchars: "280",
    piprop: "thumbnail",
    pithumbsize: "300",
    format: "json",
    origin: "*",
  });

  const response = await fetch(`${BASE_URL}?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Wikipedia geosearch failed (${response.status})`);
  }

  const json = await response.json();
  const pages: Record<string, RawPage> = json?.query?.pages ?? {};

  return Object.values(pages)
    .filter((page) => page.coordinates && page.coordinates.length > 0)
    .map((page) => {
      const coord = page.coordinates![0];
      const distanceKm = haversineDistanceKm(center, {
        latitude: coord.lat,
        longitude: coord.lon,
      });
      return {
        pageId: page.pageid,
        title: page.title,
        latitude: coord.lat,
        longitude: coord.lon,
        distanceMeters: Math.round(distanceKm * 1000),
        extract: page.extract,
        thumbnailUrl: page.thumbnail?.source,
        wikipediaUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(
          page.title.replace(/ /g, "_")
        )}`,
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}
