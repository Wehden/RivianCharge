import React from "react";
import { UrlTile } from "react-native-maps";

// Renders free OpenStreetMap raster tiles as the map's base layer, in place
// of the native Google Maps (Android) / Apple Maps (iOS) layer. Paired with
// <MapView mapType="none">, this avoids needing a Google Cloud Maps API key
// (which requires a billing account) just to see a map in Expo Go - Android
// otherwise renders solid black without one. Same "light/personal use only"
// caveat as this app's other OpenStreetMap-based calls (see README): the
// public tile.openstreetmap.org server isn't meant for production traffic.
export function OsmTileLayer() {
  return (
    <UrlTile
      urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      maximumZ={19}
      flipY={false}
      shouldReplaceMapContent
    />
  );
}
