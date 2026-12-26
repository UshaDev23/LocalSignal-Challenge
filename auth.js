const { createClient } = require("@supabase/supabase-js");
function installAuth(app, hosted) {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const enabled = Boolean(
    url && key && (!process.env.DEMO_TEST || process.env.AUTH_TEST),
  );
  if (hosted && !enabled)
    throw Error("Hosted mode requires Supabase Auth configuration");
  if (
    enabled &&
    (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
      !key.startsWith("sb_publishable_"))
  )
    throw Error("Expected a Supabase URL and publishable key");
  const config = enabled ? { url, key } : null;
  app.get("/auth-config.js", (_, res) =>
    res
      .set("Cache-Control", "no-store")
      .type("js")
      .send(
        "window.localSignalAuth=" +
          JSON.stringify(config) +
          ";window.isolatedTest=" +
          Boolean(process.env.DEMO_TEST) +
          ";",
      ),
  );
  if (!enabled) return;
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const guard = requireAccount(client.auth);
  app.post("/api", guard);
  app.use("/api/me", guard);
}
function requireAccount(auth) {
  return async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get("Authorization") || "")?.[1];
    if (!token) return res.sendStatus(401);
    const { data, error } = await auth.getUser(token);
    if (error || !data.user?.email_confirmed_at)
      return res.sendStatus(error?.status >= 500 ? 503 : 401);
    req.userId = data.user.id;
    next();
  };
}
module.exports = { installAuth, requireAccount };
