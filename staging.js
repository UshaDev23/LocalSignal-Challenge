const express = require("express");
const { randomBytes, timingSafeEqual, createHash } = require("node:crypto");

const page = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LocalSignal | Private preview</title>
<style>body{font:16px/1.5 system-ui;background:#f0f5fc;color:#14264a;margin:0}
main{max-width:380px;margin:12vh auto;background:white;padding:2rem;border-radius:18px}
input,button{display:block;width:100%;box-sizing:border-box;padding:13px;border-radius:9px;border:1px solid #c5cede;margin:10px 0;font:inherit}
button{background:#225be7;color:white;cursor:pointer}small{color:#93412d}</style>
<main><strong>LocalSignal</strong><h1>Workshop preview</h1>
<p><a href="/demo">Explore the read-only demo</a> · No password needed</p>
<small>Sample data only. No emergency dispatch or safety guarantee.</small>
<p>Enter the workshop password for the private app.</p>
<form method="post" action="/preview"><label>Workshop password<input type="password" name="password" required maxlength="256" autocomplete="off"></label>
<button>Open preview</button></form></main></html>`;

module.exports = function installStaging(app, password) {
  if (!password || password.trim().length < 24 || password.length > 256)
    throw Error("Set a random staging password of 24 to 256 characters");
  const digest = (value) => createHash("sha256").update(value).digest();
  const secret = digest(password);
  const sessions = new Map();
  const ttl = 8 * 60 * 60 * 1000;
  app.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  app.post(
    "/preview",
    express.urlencoded({ extended: false, limit: "1kb" }),
    (req, res) => {
      const value = req.body?.password;
      if (typeof value !== "string" || !timingSafeEqual(digest(value), secret))
        return res
          .status(401)
          .send(
            page.replace(
              "Enter the workshop password.",
              "Incorrect workshop password. Try again.",
            ),
          );
      const token = randomBytes(32).toString("hex");
      for (const [key, expires] of sessions)
        if (expires <= Date.now()) sessions.delete(key);
      if (sessions.size >= 256) sessions.delete(sessions.keys().next().value);
      sessions.set(token, Date.now() + ttl);
      res.cookie("__Host-preview", token, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: ttl,
      });
      res.redirect(303, "/");
    },
  );
  app.use((req, res, next) => {
    const token = req.headers.cookie?.match(
      /(?:^|;\s*)__Host-preview=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (sessions.get(token) > Date.now()) return next();
    if (req.method === "GET" && req.path === "/") return res.send(page);
    res.sendStatus(401);
  });
};
