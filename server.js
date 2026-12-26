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
const hosted = process.env.RENDER === "true";
if (hosted && process.env.NODE_ENV !== "production")
  throw Error("Render requires production configuration");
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
const data =
  !pool && !process.env.DEMO_TEST && fs.existsSync("data.json")
    ? JSON.parse(fs.readFileSync("data.json"))
    : process.env.DEMO_TEST
      ? require("./test-fixtures")
      : { reports: [], board: [] };
app.get(["/healthz", "/api/ready"], async (_, res) => {
  res.set("Cache-Control", "no-store");
  if (pool)
    await pool.query(`select i.is_public,h.is_public,i.status,r.owner_id,h.owner_id,p.display_name,a.user_id,m.decision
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
  if (!process.env.DEMO_TEST && !req.userId) return res.sendStatus(401);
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
  hosted ? "0.0.0.0" : "127.0.0.1",
);
if (require.main === module && !process.env.DEMO_TEST)
  module.exports.once("listening", () =>
    console.log(
      hosted
        ? "LocalSignal public map ready"
        : `LocalSignal workshop http://127.0.0.1:${module.exports.address().port}/ (${pool ? "Supabase" : "local demo"})`,
    ),
  );
if (process.send && process.env.DEMO_TEST)
  module.exports.once("listening", () => process.send("ready"));
