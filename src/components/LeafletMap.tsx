import { PROVIDERS } from "../config/providers";
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { StyleProp, ViewStyle } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";

// react-native-webview 14 declares `WebView<P = undefined>`, which makes the default props
// type `WebViewProps & undefined` (never). Naming the generic explicitly avoids that.
type MapWebView = WebView<object>;
import { Coordinates } from "../types";

// react-native-maps always wraps the native Google Maps SDK on Android,
// which requires an API key tied to a Google Cloud billing account just to
// render anything - without one, the map is solid black (confirmed testing
// on a real device). This renders a Leaflet map (free OpenStreetMap tiles,
// no key/billing needed) inside a WebView instead. See README.

export interface LeafletMarkerData {
  id: string;
  latitude: number;
  longitude: number;
  color: string;
  title?: string;
  subtitle?: string;
  /** Only markers with this set show a tappable "View details" link. */
  navigable?: boolean;
  /** Draws a larger pin with a charging bolt (e.g. a planned charging stop). */
  emphasis?: boolean;
  /** Short label always shown above the pin (e.g. "→ 80%"). */
  badge?: string;
  /** Tapping the pin reports it via onMarkerPress instead of opening a popup. */
  selectOnTap?: boolean;
}

export interface LeafletMapHandle {
  fitToCoordinates: (points: Coordinates[]) => void;
  recenter: (center: Coordinates, zoom?: number) => void;
  /** Shows a heading arrow at the position and, if `follow`, keeps the
   * map centered on it (used by turn-by-turn navigation). */
  setNavigationPosition: (position: Coordinates, heading: number | null, follow: boolean) => void;
}

interface LeafletMapProps {
  initialCenter: Coordinates;
  initialZoom?: number;
  markers: LeafletMarkerData[];
  polyline?: Coordinates[];
  userLocation?: Coordinates | null;
  onMarkerPress?: (id: string) => void;
  onRegionChange?: (center: Coordinates) => void;
  style?: StyleProp<ViewStyle>;
  /** Baked into the page's HTML once at mount (like initialCenter/Zoom) -
   * changing it later won't recolor an already-mounted map, since that
   * would require reloading the WebView and losing the user's pan/zoom. */
  initialPolylineColor?: string;
  /** Selects the light/dark tile set and popup colors - also baked in
   * once at mount, for the same reason as initialPolylineColor. */
  initialScheme?: "light" | "dark";
  initialSurfaceColor?: string;
  initialTextColor?: string;
}

export const LeafletMap = forwardRef<LeafletMapHandle, LeafletMapProps>(function LeafletMap(
  {
    initialCenter,
    initialZoom = 12,
    markers,
    polyline,
    userLocation,
    onMarkerPress,
    onRegionChange,
    style,
    initialPolylineColor = "#0B3B36",
    initialScheme = "light",
    initialSurfaceColor = "#FFFFFF",
    initialTextColor = "#111111",
  },
  ref
) {
  const webviewRef = useRef<MapWebView>(null);
  const isReady = useRef(false);
  // The page is built once at mount (see the "initial*" props above): giving
  // the WebView a different `html` later would reload it, wiping the map's
  // markers, route and pan/zoom until it re-initializes.
  const [html] = useState(() =>
    buildHtml(
      initialCenter,
      initialZoom,
      initialPolylineColor,
      initialScheme,
      initialSurfaceColor,
      initialTextColor
    )
  );
  const inject = (js: string) => webviewRef.current?.injectJavaScript(`${js}; true;`);

  // Handle calls (fit / recenter / navigation position) can arrive before the
  // map page has finished loading, when its functions don't exist yet. Hold
  // the latest call of each kind and replay it once the page says it's ready.
  const pending = useRef(new Map<string, string>());
  const callWhenReady = (kind: string, js: string) => {
    if (isReady.current) inject(js);
    else pending.current.set(kind, js);
  };

  useImperativeHandle(ref, () => ({
    fitToCoordinates: (points) =>
      callWhenReady("fit", `window.fitToBounds(${JSON.stringify(JSON.stringify(points))})`),
    recenter: (center, zoom) =>
      callWhenReady("move", `window.recenter(${center.latitude}, ${center.longitude}, ${zoom ?? initialZoom})`),
    setNavigationPosition: (position, heading, follow) =>
      callWhenReady(
        "nav",
        `window.setNavPosition(${position.latitude}, ${position.longitude}, ${heading ?? "null"}, ${follow})`
      ),
  }));

  useEffect(() => {
    if (!isReady.current) return;
    inject(`window.setMarkers(${JSON.stringify(JSON.stringify(markers))})`);
  }, [markers]);

  useEffect(() => {
    if (!isReady.current) return;
    inject(`window.setPolyline(${JSON.stringify(JSON.stringify(polyline ?? []))})`);
  }, [polyline]);

  useEffect(() => {
    if (!isReady.current || !userLocation) return;
    inject(`window.setUserLocation(${userLocation.latitude}, ${userLocation.longitude})`);
  }, [userLocation]);

  const handleMessage = (event: WebViewMessageEvent) => {
    let msg: any;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (msg.type === "ready") {
      isReady.current = true;
      inject(`window.setMarkers(${JSON.stringify(JSON.stringify(markers))})`);
      if (polyline) inject(`window.setPolyline(${JSON.stringify(JSON.stringify(polyline))})`);
      if (userLocation) {
        inject(`window.setUserLocation(${userLocation.latitude}, ${userLocation.longitude})`);
      }
      pending.current.forEach((js) => inject(js));
      pending.current.clear();
    } else if (msg.type === "markerPress") {
      onMarkerPress?.(msg.id);
    } else if (msg.type === "regionChange") {
      onRegionChange?.({ latitude: msg.latitude, longitude: msg.longitude });
    }
  };

  return (
    <WebView<object>
      ref={webviewRef}
      originWhitelist={["*"]}
      source={{ html }}
      style={style}
      onMessage={handleMessage}
    />
  );
});

function buildHtml(
  center: Coordinates,
  zoom: number,
  polylineColor: string,
  scheme: "light" | "dark",
  surfaceColor: string,
  textColor: string
): string {
  // CARTO used to offer free light/dark raster tiles with no API key, but
  // they've since locked raster tiles behind a required key (unkeyed
  // requests are served with an "API key required" watermark instead of
  // an error, which is why it wasn't caught until it showed up on a real
  // device). Rather than take on another provider that could pull the same
  // move, dark mode is done with a CSS filter over the same always-free
  // standard OpenStreetMap tiles used everywhere else in the app - the
  // well-known invert+hue-rotate trick approximates a dark map without
  // needing a second tile source at all.
  const tileClassName = scheme === "dark" ? "rc-dark-tiles" : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; }
    .rc-dark-tiles { filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%); }
    .rc-pin { border-radius: 50%; border: 2px solid #fff; box-shadow: 0 2px 5px rgba(0,0,0,0.35); }
    .rc-pin-plan { display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px; line-height: 1; border-width: 3px; }
    .leaflet-tooltip.rc-badge { background: ${surfaceColor}; color: ${textColor}; border: none; border-radius: 10px; font-weight: 700; font-size: 11px; padding: 2px 7px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); }
    .leaflet-tooltip-top.rc-badge:before { display: none; }
    .leaflet-popup-content-wrapper { border-radius: 14px; box-shadow: 0 4px 18px rgba(0,0,0,0.18); background: ${surfaceColor}; color: ${textColor}; }
    .leaflet-popup-tip { background: ${surfaceColor}; }
    .leaflet-popup-content a.rc-details { color: ${polylineColor}; font-weight: 600; text-decoration: none; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: false }).setView([${center.latitude}, ${center.longitude}], ${zoom});
    L.tileLayer(${JSON.stringify(PROVIDERS.tileUrl)}, {
      maxZoom: 19,
      attribution: ${JSON.stringify(PROVIDERS.tileAttribution)},
      className: '${tileClassName}'
    }).addTo(map);

    var markerLayer = L.layerGroup().addTo(map);
    var polylineLayer = null;
    var userMarker = null;

    function post(msg) {
      window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    map.on('moveend', function () {
      var c = map.getCenter();
      post({ type: 'regionChange', latitude: c.lat, longitude: c.lng });
    });

    window.__rcMarkerTap = function (id) {
      post({ type: 'markerPress', id: id });
    };

    window.setMarkers = function (json) {
      var markers = JSON.parse(json);
      markerLayer.clearLayers();
      markers.forEach(function (m) {
        var size = m.emphasis ? 26 : 16;
        var icon = L.divIcon({
          className: '',
          html: '<div class="rc-pin' + (m.emphasis ? ' rc-pin-plan' : '') + '" style="width:' + size + 'px;height:' + size + 'px;background:' + m.color + ';">' + (m.emphasis ? '&#9889;' : '') + '</div>',
          iconSize: [size, size],
        });
        var marker = L.marker([m.latitude, m.longitude], { icon: icon, zIndexOffset: m.emphasis ? 500 : 0 }).addTo(markerLayer);
        if (m.badge) {
          marker.bindTooltip(escapeHtml(m.badge), { permanent: true, direction: 'top', offset: [0, -size / 2], className: 'rc-badge' });
        }
        var html = '';
        if (m.title) html += '<b>' + escapeHtml(m.title) + '</b>';
        if (m.subtitle) html += '<br/>' + escapeHtml(m.subtitle);
        if (m.navigable) {
          html += '<br/><a class="rc-details" href="#" onclick="window.__rcMarkerTap(\\'' + m.id + '\\');return false;">View details &rarr;</a>';
        }
        if (m.selectOnTap) {
          marker.on('click', function () { window.__rcMarkerTap(m.id); });
        } else if (html) {
          marker.bindPopup(html);
        }
      });
    };

    window.setPolyline = function (json) {
      var coords = JSON.parse(json);
      if (polylineLayer) { map.removeLayer(polylineLayer); polylineLayer = null; }
      if (coords.length > 0) {
        polylineLayer = L.polyline(
          coords.map(function (c) { return [c.latitude, c.longitude]; }),
          { color: '${polylineColor}', weight: 4 }
        ).addTo(map);
      }
    };

    window.setUserLocation = function (lat, lng) {
      if (userMarker) map.removeLayer(userMarker);
      userMarker = L.circleMarker([lat, lng], {
        radius: 7, color: '#fff', weight: 2, fillColor: '#2A7FE8', fillOpacity: 1
      }).addTo(map);
    };

    var navMarker = null;
    window.setNavPosition = function (lat, lng, heading, follow) {
      var rot = heading == null ? 0 : heading;
      var html = '<div style="width:34px;height:34px;transform:rotate(' + rot + 'deg);">' +
        '<svg viewBox="0 0 34 34" width="34" height="34"><path d="M17 3 L28 29 L17 23 L6 29 Z" fill="#2A7FE8" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg></div>';
      var icon = L.divIcon({ className: '', html: html, iconSize: [34, 34], iconAnchor: [17, 17] });
      if (!navMarker) { navMarker = L.marker([lat, lng], { icon: icon, zIndexOffset: 1000 }).addTo(map); }
      else { navMarker.setLatLng([lat, lng]); navMarker.setIcon(icon); }
      if (follow) map.setView([lat, lng], Math.max(map.getZoom(), 16), { animate: true });
    };

    window.fitToBounds = function (json) {
      var points = JSON.parse(json);
      if (points.length === 0) return;
      var bounds = L.latLngBounds(points.map(function (c) { return [c.latitude, c.longitude]; }));
      map.fitBounds(bounds, { padding: [40, 40] });
    };

    window.recenter = function (lat, lng, zoom) {
      map.setView([lat, lng], zoom);
    };

    post({ type: 'ready' });
  </script>
</body>
</html>`;
}
