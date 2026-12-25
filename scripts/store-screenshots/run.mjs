// Generates app-store screenshots by driving the real app (web export) in
// headless Chromium with mocked network data. See store-assets/README.md.
//
//   npm run store:screenshots            iPhone + Android phone + Play feature graphic
//   npm run store:screenshots -- --ipad  also 13" iPad (only if supportsTablet is true)
//
// Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`,
// or set PLAYWRIGHT_DIR to a node_modules folder that has it).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "store-assets");
const METRO = path.join(ROOT, "metro.config.js");
const FAKE_OSRM_HOST = "osrm.screenshots.test";
const require = createRequire(import.meta.url);

function loadPlaywright() {
  for (const dir of [process.env.PLAYWRIGHT_DIR, path.join(ROOT, "node_modules"), "/opt/node-tools/node_modules"]) {
    if (!dir) continue;
    try {
      return require(require.resolve("playwright", { paths: [dir] }));
    } catch {}
  }
  console.error("Playwright not found. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}
const { chromium } = loadPlaywright();

// ---- Device sizes (pixels in the final PNG = viewport x scale) ----------------------------
const DEVICES = [
  { dir: "ios-iphone-6.9in", w: 430, h: 932, scale: 3 }, // 1290x2796
  { dir: "android-phone", w: 405, h: 720, scale: 2.6666667 }, // 1080x1920
  // iPad shots are only needed if app.json sets ios.supportsTablet to true: `--ipad`.
  { dir: "ios-ipad-13in", w: 1032, h: 1376, scale: 2, optional: true }, // 2064x2752
].filter((d) => !d.optional || process.argv.includes("--ipad"));

// ---- Sample data (fictional names; coordinates are generic city-centre values) ------------
const START = { latitude: 37.7749, longitude: -122.4194 };
const toRad = (d) => (d * Math.PI) / 180;
const meters = (a, b) => {
  const dx = toRad(b[0] - a[0]) * Math.cos(toRad((a[1] + b[1]) / 2));
  const dy = toRad(b[1] - a[1]);
  return Math.hypot(dx, dy) * 6371000;
};

// Real street geometry from OSRM (fetched once, saved in ./routes) so the route line in the
// screenshots follows roads. Each file: { dest: [lat, lon], distance, duration, coordinates: [[lon, lat], ...] }.
const ROUTES = ["sacramento", "charger0", "charger1", "charger2", "charger3"].map((n) =>
  JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "routes", `${n}.json`), "utf8")));

function mockRoute(o, d) {
  // d = [lon, lat]. Use the saved route that ends nearest the requested destination.
  const best = ROUTES.map((r) => ({ r, off: meters([r.dest[1], r.dest[0]], d) })).sort((x, y) => x.off - y.off)[0];
  const saved = best && best.off < 500 ? best.r : null;
  const coords = saved ? saved.coordinates : Array.from({ length: 81 }, (_, i) => [o[0] + ((d[0] - o[0]) * i) / 80, o[1] + ((d[1] - o[1]) * i) / 80]);
  const cum = [0];
  for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + meters(coords[i - 1], coords[i]));
  const total = cum[cum.length - 1];
  const turnAt = Math.min(600, total * 0.4);
  const ti = Math.max(1, cum.findIndex((c) => c >= turnAt));
  const n = coords.length - 1;
  const step = (name, type, modifier, loc, distance, extra = {}) => ({
    name, mode: "driving", distance, duration: distance / 13, maneuver: { type, modifier, location: loc }, intersections: [{ location: loc, ...extra }], });
  return {
    code: "Ok",
    routes: [{
      distance: saved ? saved.distance : total, duration: saved ? saved.duration : total / 14, geometry: { coordinates: coords },
      legs: [{
        steps: [
          step("Market Street", "depart", undefined, coords[0], cum[ti]),
          step("Harbor Boulevard", "turn", "left", coords[ti], total - cum[ti], {
            lanes: [
              { indications: ["left"], valid: true },
              { indications: ["straight"], valid: false },
              { indications: ["straight", "right"], valid: false },
            ],
          }),
          step("", "arrive", undefined, coords[n], 0),
        ],
        annotation: { maxspeed: Array.from({ length: n }, () => ({ speed: 35, unit: "mph" })) },
      }],
    }],
  };
}

const NAMES = ["Lakeside Charging Hub", "Harbor Plaza Fast Charging", "Civic Center Chargers", "Union Square Garage"];
function mockChargers(lat, lon) {
  const offs = [[0.012, 0.014, 250], [-0.016, -0.009, 150], [0.02, -0.02, 350], [-0.006, 0.026, 62]];
  return offs.map(([dy, dx, kw], i) => ({
    ID: 9000 + i, OperatorInfo: { Title: "Open Charge Network" }, UsageCost: null, NumberOfPoints: 6,
    AddressInfo: { Title: NAMES[i], AddressLine1: `${100 + i * 40} Main St`, Town: "San Francisco", StateOrProvince: "CA", Postcode: "94103", Latitude: lat + dy, Longitude: lon + dx, Distance: 1.2 + i * 1.7 },
    Connections: [{ ID: 9100 + i, ConnectionTypeID: 27, ConnectionType: { Title: "NACS" }, PowerKW: kw, Quantity: 4, StatusTypeID: 50, StatusType: { Title: "Operational" } }],
  }));
}

const now = Date.now();
const trip = (ago, label, arrived, km, min, s, e) => ({
  destinationLabel: label, arrived, endedAt: now - ago, durationS: min * 60, distanceM: km * 1000,
  maxSpeedKmh: 113, startPercent: s, endPercent: e, energyKWh: Math.round(km * 0.3 * 10) / 10, plannedStopsPassed: 0,
});
const TRIPS = [
  trip(26 * 3600e3, "Lakeside Charging Hub", true, 38, 41, 82, 66),
  trip(3 * 86400e3, "Sacramento, CA", true, 142, 128, 90, 41),
  trip(8 * 86400e3, "Napa Valley", true, 84, 76, 78, 49),
];

// Plain stand-in tile used when real map tiles can't be reached (e.g. a sandbox): a faint side-street
// grid, plus the saved routes drawn as main roads so the route line visibly follows streets.
const worldPx = (lon, lat, z) => {
  const sc = 256 * 2 ** z, sin = Math.sin(toRad(lat));
  return [((lon + 180) / 360) * sc, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * sc];
};
function roadsForTile(x, y, z) {
  const ox = x * 256, oy = y * 256, paths = [];
  for (const r of ROUTES.slice(0, 2)) { // only the routes the screenshots show (trip + first charger)
    let cur = [];
    const flush = () => { if (cur.length > 1) paths.push(cur); cur = []; };
    let prevIn = false;
    for (const [lon, lat] of r.coordinates) {
      const [wx, wy] = worldPx(lon, lat, z), px = wx - ox, py = wy - oy;
      const inside = px > -300 && px < 556 && py > -300 && py < 556;
      if (inside || prevIn) cur.push(`${px.toFixed(1)},${py.toFixed(1)}`); else flush();
      prevIn = inside;
    }
    flush();
  }
  const w = Math.max(4, Math.min(10, (z - 8) * 1.1));
  const d = paths.map((p) => `M${p.join("L")}`).join("");
  return d ? `<path d="${d}" fill="none" stroke="#d9d2c0" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#fffdf6" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : "";
}
function standInTile(x, y, z) {
  const water = (x * 7 + y * 3) % 11 === 0;
  const park = (x + y * 2) % 7 === 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#ebe8e1"/>` +
    (water ? `<rect width="256" height="256" fill="#b9d3e6"/>` : park ? `<rect x="20" y="20" width="216" height="216" rx="12" fill="#cfe3c5"/>` : "") +
    `<g stroke="#f7f5ef" stroke-width="5"><path d="M64 0V256M192 0V256M0 80H256M0 200H256"/></g>` +
    roadsForTile(x, y, z) + `</svg>`;
}

async function realTilesReachable() {
  if (process.env.STANDIN_TILES === "1") return false;
  try {
    const r = await fetch("https://tile.openstreetmap.org/0/0/0.png", { signal: AbortSignal.timeout(6000) });
    return r.ok;
  } catch {
    return false;
  }
}

// ---- Build + serve the web app ------------------------------------------------------------
function buildApp(dist) {
  if (existsSync(METRO)) {
    console.error("metro.config.js already exists; refusing to overwrite it.");
    process.exit(1);
  }
  writeFileSync(METRO, `// TEMPORARY (store-screenshots) - removed automatically
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
const original = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web") {
    if (moduleName === "react-native-webview")
      return { type: "sourceFile", filePath: path.resolve(__dirname, "scripts/store-screenshots/WebViewShim.tsx") };
    const m = moduleName.match(/screens\\/(MapScreen|TripScreen|NavigationScreen)$/);
    if (m) return { type: "sourceFile", filePath: path.resolve(__dirname, "src/screens/" + m[1] + ".native.tsx") };
  }
  return (original ?? context.resolveRequest)(context, moduleName, platform);
};
module.exports = config;
`);
  try {
    const r = spawnSync("npx", ["expo", "export", "--platform", "web", "--output-dir", dist], {
      cwd: ROOT, stdio: "inherit",
      env: { ...process.env, CI: "1", EXPO_OFFLINE: "1", EXPO_PUBLIC_OSRM_URL: `https://${FAKE_OSRM_HOST}/route/v1/driving`, EXPO_PUBLIC_OCM_API_KEY: "screenshots", EXPO_PUBLIC_NATIVE_LAYOUT: "1" },
    });
    if (r.status !== 0) throw new Error("expo export failed");
  } finally {
    rmSync(METRO, { force: true });
  }
}

function serve(dist) {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json", ".ttf": "font/ttf" };
  const server = createServer((req, res) => {
    let p = path.join(dist, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!existsSync(p) || p.endsWith(path.sep)) p = path.join(dist, "index.html");
    res.setHeader("content-type", types[path.extname(p)] ?? "application/octet-stream");
    res.end(readFileSync(p));
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// ---- Capture ------------------------------------------------------------------------------

async function capture(browser, base, device, useRealTiles) {
  const ctx = await browser.newContext({
    viewport: { width: device.w, height: device.h }, deviceScaleFactor: device.scale,
    geolocation: START, permissions: ["geolocation"],
  });
  await ctx.addInitScript((trips) => {
    if (localStorage.getItem("shots-seeded")) return;
    localStorage.setItem("shots-seeded", "1");
    localStorage.setItem("rivian-charge:units", "imperial");
    localStorage.setItem("rivian-charge:trip-history", JSON.stringify(trips));
  }, TRIPS);

  const leafletDir = path.join(ROOT, "node_modules/leaflet/dist/");
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    const json = (b) => route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
    if (u.origin === base || u.protocol === "data:" || u.protocol === "about:" || u.protocol === "blob:") return route.continue();
    if (u.hostname === "unpkg.com" && u.pathname.includes("/leaflet@1.9.4/dist/")) {
      const f = path.join(leafletDir, u.pathname.split("/dist/")[1]);
      if (existsSync(f)) return route.fulfill({ path: f, headers: { "access-control-allow-origin": "*" } });
    }
    if (u.hostname.endsWith("tile.openstreetmap.org")) {
      if (useRealTiles) return route.continue();
      const [, z, x, y] = u.pathname.match(/\/(\d+)\/(\d+)\/(\d+)\.png/) ?? [];
      return route.fulfill({ contentType: "image/svg+xml", body: standInTile(+x, +y, +z) });
    }
    if (u.hostname.includes("nominatim")) {
      const q = u.searchParams.get("q") ?? "";
      return json(/sacramento/i.test(q)
        ? [{ lat: "38.5816", lon: "-121.4944", display_name: "Sacramento, California, USA" }]
        : [{ lat: "37.7749", lon: "-122.4194", display_name: "San Francisco, California, USA" }]);
    }
    if (u.hostname === FAKE_OSRM_HOST) {
      const m = u.pathname.match(/driving\/([-\d.]+),([-\d.]+);([-\d.]+),([-\d.]+)/);
      return json(mockRoute([+m[1], +m[2]], [+m[3], +m[4]]));
    }
    if (u.hostname.includes("openchargemap")) {
      return json(mockChargers(+u.searchParams.get("latitude"), +u.searchParams.get("longitude")));
    }
    if (u.hostname.includes("wikipedia.org")) {
      const [lat, lon] = (u.searchParams.get("ggscoord") ?? "37|-122").split("|").map(Number);
      return json({ query: { pages: { 1: { pageid: 1, title: "Waterfront Park", extract: "A scenic park by the water.", coordinates: [{ lat: lat + 0.004, lon: lon + 0.004 }] } } } });
    }
    return route.abort();
  });

  const page = await ctx.newPage();
  const errors = [];
  // expo-keep-awake's web wake lock always rejects in headless Chromium; harmless here.
  page.on("pageerror", (e) => !/wake lock/i.test(String(e)) && errors.push(String(e)));
  const dir = path.join(OUT, "screenshots", device.dir);
  mkdirSync(dir, { recursive: true });
  const shot = async (name) => {
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(dir, `${name}.png`) });
    console.log(`  ${device.dir}/${name}.png`);
  };

  try {
  // 1. Map with a charger selected, then 3. navigation to it
  await page.goto(base + "/");
  await page.waitForSelector("text=/\\d+ chargers nearby/", { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.frameLocator("iframe").locator(".rc-pin").first().click({ force: true });
  await page.getByText("Start", { exact: true }).waitFor({ timeout: 10000 });
  await shot("01-find-chargers");
  await page.getByText("Start", { exact: true }).click();
  await page.waitForSelector('[aria-label^="Lane guidance"]', { timeout: 30000 });
  await page.waitForTimeout(1500);

  // 2. Trip plan (fresh page so navigation state is gone)
  await page.goto(base + "/");
  await page.waitForSelector("text=/\\d+ chargers nearby/", { timeout: 30000 });
  await page.getByRole("tab", { name: /Trip/ }).click();
  await page.getByPlaceholder("To", { exact: true }).fill("Sacramento, CA");
  await page.getByText("Plan Route", { exact: true }).click();
  await page.waitForSelector("text=/Arrive .* with/", { timeout: 30000 });
  await page.waitForTimeout(1500);
  await shot("02-trip-planner"); // planner form open, with the route and charging plan below it
  await page.getByText("Plan a trip", { exact: true }).click(); // collapse the form so the route shows
  await page.waitForTimeout(1500);
  await shot("03-trip-route");

  // 3. Navigation (reopen it; it was captured after the trip so the order below is the final one)
  await page.goto(base + "/");
  await page.waitForSelector("text=/\\d+ chargers nearby/", { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.frameLocator("iframe").locator(".rc-pin").first().click({ force: true });
  await page.getByText("Start", { exact: true }).click();
  await page.waitForSelector('[aria-label^="Lane guidance"]', { timeout: 30000 });
  await page.waitForTimeout(2000);
  await shot("04-navigate");

  // 4/5. History and a trip summary
  await page.goto(base + "/");
  await page.getByRole("tab", { name: /Settings/ }).click();
  await page.getByText("Trip history", { exact: true }).click();
  await page.waitForSelector("text=/3 trips/");
  await shot("05-trip-history");
  await page.getByText("Sacramento, CA").first().click();
  await page.waitForSelector("text=You've arrived");
  await shot("06-trip-summary");

  } catch (e) {
    mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: path.join(OUT, "_failure.png") });
    console.error(`Failed on ${device.dir}; see store-assets/_failure.png`);
    if (errors.length) console.error("Page errors:", errors.slice(0, 5));
    throw e;
  }
  await ctx.close();
  return errors;
}

async function featureGraphic(browser) {
  const icon = readFileSync(path.join(ROOT, "assets/icon.png")).toString("base64");
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.setContent(`<body style="margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:48px;padding:0 90px;box-sizing:border-box;background:radial-gradient(circle at 30% 40%,#14574f,#0b3b36 70%);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff">
    <img src="data:image/png;base64,${icon}" style="width:200px;height:200px;border-radius:44px;box-shadow:0 12px 40px rgba(0,0,0,.35)">
    <div><div style="font-size:76px;font-weight:800;letter-spacing:-1px">ChargeTrail</div>
    <div style="font-size:34px;opacity:.9;margin-top:10px">Find chargers. Plan trips. Navigate.</div></div></body>`);
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, "play-feature-graphic-1024x500.png") });
  await page.close();
  console.log("  play-feature-graphic-1024x500.png");
}

const dist = path.join(tmpdir(), `chargetrail-shots-${process.pid}`);
const useRealTiles = await realTilesReachable();
console.log(useRealTiles ? "Using real OpenStreetMap tiles." : "Map tiles unreachable: using a plain stand-in street grid. Re-run with network access for real maps before uploading.");
buildApp(dist);
const server = await serve(dist);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let failed = false;
try {
  for (const d of DEVICES) {
    const errs = await capture(browser, base, d, useRealTiles);
    if (errs.length) { failed = true; console.error(`Page errors on ${d.dir}:`, errs.slice(0, 3)); }
  }
  await featureGraphic(browser);
  writeFileSync(path.join(OUT, "tiles-used.txt"), useRealTiles ? "real OpenStreetMap tiles\n" : "STAND-IN tiles: regenerate with network access before uploading\n");
} finally {
  await browser.close();
  server.close();
  rmSync(dist, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
