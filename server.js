const express = require("express"),
  fs = require("node:fs"),
  app = express();
if (
  process.env.NODE_ENV === "production" &&
  (!process.env.LOCALSIGNAL_DATABASE_URL ||
    process.env.DEMO_TEST ||
    process.env.AUTH_TEST)
)
  throw Error("Production requires hosted storage and disabled test flags");
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(self), camera=(), microphone=()",
    "Content-Security-Policy":
      "base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
  });
  next();
});
// Only these fixed files and the fictional snapshot bypass the preview gate.
const demoFiles = {
  "/demo": "demo/index.html",
  "/demo/demo.js": "demo/demo.js",
  "/demo/style.css": "public/style.css",
  "/demo/icon.svg": "public/icon.svg",
  "/demo/leaflet.css": "node_modules/leaflet/dist/leaflet.css",
  "/demo/leaflet.js": "node_modules/leaflet/dist/leaflet.js",
  "/demo/lucide.js": "node_modules/lucide/dist/umd/lucide.min.js",
};
for (const [route, file] of Object.entries(demoFiles))
  app.get(route, (_, res) => res.sendFile(file, { root: __dirname }));
app.get("/demo/sample.json", (_, res) => res.type("json").send(sampleSnapshot));
const staging = process.env.LOCALSIGNAL_STAGING === "1";
if (process.env.RENDER === "true" && !staging)
  throw Error("Render requires restricted staging mode");
if (staging) {
  if (process.env.NODE_ENV !== "production")
    throw Error("Staging requires production configuration");
  app.get("/healthz", async (_, res) => {
    await pool.query("select 1 from localsignal.incidents limit 0");
    res.sendStatus(200);
  });
  require("./staging")(app, process.env.STAGING_PASSWORD);
}
app.use(express.json({ limit: "10kb" }), express.static("public"));
app.use("/leaflet", express.static("node_modules/leaflet/dist"));
app.use("/icons", express.static("node_modules/lucide/dist/umd"));
const postgres = require("./postgres");
const pool =
  !process.env.DEMO_TEST && process.env.LOCALSIGNAL_DATABASE_URL
    ? postgres.connect(process.env.LOCALSIGNAL_DATABASE_URL)
    : null;
app.use("/sdk", express.static("node_modules/@supabase/supabase-js/dist/umd"));
require("./auth").installAuth(app, Boolean(pool));
if (pool) {
  app.use("/api/me", (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  const moderation = require("./moderation");
  app.get("/api/me/role", async (req, res) =>
    res.json({ admin: await moderation.isAdmin(pool, req.userId) }),
  );
  app.use("/api/me/admin", async (req, res, next) => {
    if (!(await moderation.isAdmin(pool, req.userId)))
      return res.sendStatus(403);
    next();
  });
  app.get("/api/me/admin", async (req, res) =>
    res.json(await moderation.queue(pool)),
  );
  app.post("/api/me/admin", async (req, res) => {
    const { id, previous, decision } = req.body || {};
    const legal =
      previous === "unverified"
        ? ["verified", "disputed"]
        : previous === "verified"
          ? ["resolved"]
          : [];
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      id > 2147483647 ||
      !legal.includes(decision)
    )
      return res.sendStatus(400);
    const changed = await moderation.decide(
      pool,
      req.userId,
      id,
      previous,
      decision,
    );
    res.sendStatus(changed ? 204 : 409);
  });
  app.get("/api/me", async (req, res) =>
    res.json(await postgres.profile(pool, req.userId)),
  );
  app.put("/api/me", async (req, res) => {
    const { displayName, locality } = req.body || {};
    if (
      typeof displayName !== "string" ||
      typeof locality !== "string" ||
      displayName.length > 60 ||
      locality.length > 100
    )
      return res.sendStatus(400);
    await postgres.profile(pool, req.userId, {
      displayName: displayName.trim(),
      locality: locality.trim(),
    });
    res.sendStatus(204);
  });
}
const now = Date.now();
const reports = [
  [
    0,
    "Heavy waterlogging",
    "Gandhi Nagar, Adyar",
    13.0116,
    80.251,
    2,
    true,
    "Water covers the road near the junction.",
  ],
  [
    1,
    "Road blocked by fallen tree",
    "Besant Avenue Road",
    13.001,
    80.263,
    6,
    false,
    "A fallen tree is blocking both lanes.",
  ],
  [
    2,
    "Relief shelter open",
    "Kotturpuram Community Hall",
    13.02,
    80.242,
    12,
    true,
    "Space available for 40 people.",
  ],
  [
    3,
    "Power outage",
    "Indira Nagar, Adyar",
    12.994,
    80.252,
    18,
    false,
    "Several streets have lost power.",
  ],
  [
    4,
    "Drinking water distribution",
    "Besant Nagar",
    13.004,
    80.274,
    24,
    true,
    "Bottled water available at the community centre.",
  ],
  [
    5,
    "Emergency care available",
    "Malar Hospital, Adyar",
    13.013,
    80.269,
    31,
    true,
    "Emergency desk open.",
  ],
  [
    0,
    "Flooded underpass",
    "Kasturba Nagar",
    13.006,
    80.239,
    36,
    false,
    "Standing water reported.",
  ],
  [
    2,
    "Temporary shelter",
    "Thiruvanmiyur",
    12.987,
    80.264,
    39,
    true,
    "Beds and blankets available.",
  ],
  [
    1,
    "Bridge access blocked",
    "Greenways Road",
    13.025,
    80.261,
    44,
    true,
    "Barricades reported.",
  ],
  [
    5,
    "Medical assistance",
    "Taramani",
    12.994,
    80.232,
    51,
    true,
    "First aid desk available.",
  ],
  [
    3,
    "Local power failure",
    "Mandaveli",
    13.024,
    80.275,
    57,
    false,
    "Electricity supply interrupted.",
  ],
  [
    4,
    "Meal distribution",
    "Guindy",
    13.014,
    80.226,
    65,
    true,
    "Meals available.",
  ],
].map(([type, title, place, lat, lng, min, verified, description], id) => ({
  type,
  title,
  place,
  lat,
  lng,
  time: now - min * 60000,
  verified,
  description,
  id,
  source: verified ? "Demo response team" : "Community",
  count: 1,
}));
const board = [
  ["Need", "Water", "Drinking water for 8 families", "Gandhi Nagar"],
  ["Offer", "Transport", "Two seats available", "Adyar"],
  ["Offer", "Water", "20 bottles available", "Besant Nagar"],
].map(([kind, resource, title, place]) => ({
  kind,
  resource,
  title,
  place,
  time: now,
}));
// Freeze before local submissions can mutate the demo arrays. Scenario time is 10:00 IST.
const scenarioTime = Date.parse("2026-01-10T10:00:00+05:30");
const sampleSnapshot = JSON.stringify({
  time: scenarioTime,
  reports: reports.map((r) => ({
    ...r,
    time: scenarioTime - (now - r.time),
    ...(r.id === 6 ? { count: 2, lastRepeat: scenarioTime - 9 * 60000 } : {}),
  })),
  board: board.map(({ kind, resource, title, place }) => ({
    kind,
    resource,
    title,
    place,
  })),
});
const data =
  !pool && !process.env.DEMO_TEST && fs.existsSync("data.json")
    ? JSON.parse(fs.readFileSync("data.json"))
    : { reports, board };
app.get("/api/ready", async (_, res) => {
  res.set("Cache-Control", "no-store");
  if (pool)
    await pool.query(`select i.status,r.owner_id,h.owner_id,p.display_name,a.user_id,m.decision
    from localsignal.incidents i, localsignal.incident_reports r, localsignal.help_posts h,
    localsignal.profiles p, localsignal.admins a, localsignal.moderation_history m limit 0`);
  res.json({ ready: true, storage: pool ? "postgres" : "demo" });
});
app.get("/api", async (_, res) =>
  res
    .set("Cache-Control", "no-store")
    .json(pool ? await postgres.read(pool) : data),
);
app.post("/api", async (req, res) => {
  let reportId;
  const b = req.body,
    clean = (k) =>
      typeof b?.[k] === "string"
        ? b[k].trim().replace(/\s+/g, " ").slice(0, 250)
        : "";
  const item = {
    title: clean("title"),
    place: clean("place"),
    time: Date.now(),
    description: clean("description"),
  };
  if (!item.title || !item.place) return res.sendStatus(400);
  if (["Need", "Offer"].includes(b.kind) && clean("resource")) {
    if (pool)
      return res.json(
        await postgres.save(
          pool,
          {
            ...item,
            kind: b.kind,
            resource: clean("resource"),
          },
          req.userId,
        ),
      );
    data.board.unshift({ ...item, kind: b.kind, resource: clean("resource") });
  } else {
    const { lat, lng, type } = b;
    if (
      !Number.isInteger(type) ||
      type < 0 ||
      type > 6 ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 85 ||
      Math.abs(lng) > 180
    )
      return res.sendStatus(400);
    const source = ["Local news", "WhatsApp", "Phone", "Social media"].includes(
      b.source,
    )
      ? b.source
      : "Community";
    if (pool)
      return res.json(
        await postgres.save(
          pool,
          { ...item, type, lat, lng, source },
          req.userId,
        ),
      );
    const same = data.reports.find(
      (r) =>
        r.type === type &&
        r.title.toLowerCase() === item.title.toLowerCase() &&
        Math.hypot(r.lat - lat, r.lng - lng) < 0.001 &&
        item.time - r.time < 1800000,
    );
    reportId = same ? same.id : data.reports.length;
    if (same) {
      same.lastRepeat = item.time;
      same.count++;
    } else
      data.reports.unshift({
        ...item,
        lat,
        lng,
        type,
        id: data.reports.length,
        verified: false,
        count: 1,
        source,
      });
  }
  if (!process.env.DEMO_TEST)
    fs.writeFileSync("data.json", JSON.stringify(data));
  res.json({ ...data, reportId });
});
app.use((err, req, res, next) =>
  res.sendStatus([400, 413, 415].includes(err.status) ? err.status : 503),
);
module.exports = app.listen(
  process.env.PORT || 3000,
  staging ? "0.0.0.0" : "127.0.0.1",
);
if (require.main === module && !process.env.DEMO_TEST)
  module.exports.once("listening", () =>
    console.log(
      staging
        ? "LocalSignal restricted staging ready"
        : `LocalSignal workshop http://127.0.0.1:${module.exports.address().port}/ (${pool ? "Supabase" : "local demo"})`,
    ),
  );
if (process.send && process.env.DEMO_TEST)
  module.exports.once("listening", () => process.send("ready"));
