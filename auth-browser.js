const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  // Simulate Supabase's user lookup only in the isolated server process.
  const lookup = `
    const original = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      if (String(url) !== "https://fixture.supabase.co/auth/v1/user")
        return original(url, options);
      if (new Headers(options.headers).get("authorization") !== "Bearer fixture")
        return Response.json({ message: "Invalid token" }, { status: 401 });
      return Response.json({ id: "test-fixture", email_confirmed_at: new Date().toISOString() });
    };
  `;
  const server = require("node:child_process").fork("./server.js", [], {
    execArgv: [
      "--import",
      "data:text/javascript," + encodeURIComponent(lookup),
    ],
    env: {
      ...process.env,
      PORT: 3102,
      DEMO_TEST: "1",
      AUTH_TEST: "1",
      SUPABASE_URL: "https://fixture.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    },
  });
  try {
    await require("node:events").once(server, "message");
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(6500);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    const user = {
      id: "test-fixture",
      email: "tester@example.org",
      email_confirmed_at: new Date().toISOString(),
      app_metadata: {},
      user_metadata: {},
    };
    let signup = false;
    await p.route("https://fixture.supabase.co/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/signup")) {
        signup = true;
        return route.fulfill({ json: { ...user, email_confirmed_at: null } });
      }
      if (path.endsWith("/token"))
        return route.fulfill({
          json: {
            access_token: "fixture",
            token_type: "bearer",
            expires_in: 3600,
            refresh_token: "fixture",
            user,
          },
        });
      if (path.endsWith("/logout")) return route.fulfill({ status: 204 });
      return route.fulfill({ json: user });
    });
    await p.goto("http://127.0.0.1:3102/", { waitUntil: "domcontentloaded" });
    assert.equal(
      (
        await p.request.post("http://127.0.0.1:3102/api", { data: {} })
      ).status(),
      401,
    );
    await p.click("header .primary");
    await p.click("#switchMode");
    const fill = async () => {
      await p.fill("[name=email]", user.email);
      await p.fill("[name=password]", "Fictional-demo-42");
    };
    await fill();
    await p.fill("[name=repeat]", "Mismatch");
    await p.click("form .primary");
    await p.waitForSelector("text=Passwords do not match.");
    assert.equal(signup, false);
    await p.fill("[name=repeat]", "Fictional-demo-42");
    await p.click("form .primary");
    await p.waitForSelector("#backLogin");
    assert.equal(signup, true);
    await p.click("#backLogin");
    await fill();
    await p.click("form .primary");
    await p.waitForSelector('#account:text("Account")');
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector('#account:text("Account")');
    await p.click("header .primary");
    const title = "[Demo] Signed-in report";
    await p.fill("[name=title]", title);
    await p.fill("[name=place]", "Adyar");
    const posted = p.waitForResponse(
      (r) => r.url().endsWith("/api") && r.request().method() === "POST",
    );
    await p.click("text=Submit unverified report");
    assert.equal((await posted).status(), 200);
    await p.waitForSelector("text=Demo trust score");
    const snapshot = await (
      await p.request.get("http://127.0.0.1:3102/api")
    ).json();
    assert.equal(
      snapshot.reports.find((r) => r.title === title)?.verified,
      false,
    );
    await p.click("#close");
    await p.click("#account");
    let profile = { displayName: "", locality: "" };
    await p.route("**/api/me", async (route) => {
      const request = route.request();
      if (request.headers().authorization !== "Bearer fixture")
        return route.fulfill({ status: 401 });
      if (request.method() === "PUT") {
        profile = request.postDataJSON();
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({
        json: {
          ...profile,
          posts: [
            {
              kind: "Incident",
              status: "unverified",
              title,
              place: "<b>Adyar</b>",
              time: new Date(),
            },
          ],
        },
      });
    });
    await p.click("#profile");
    await p.fill("[name=displayName]", "Workshop");
    await p.fill("[name=locality]", "Adyar");
    await p.click("form .primary");
    await p.waitForSelector("text=Profile saved.");
    await p.click("#privateAccount");
    await p.click("#profile");
    assert.equal(await p.inputValue("[name=displayName]"), "Workshop");
    await p.click("#privateAccount");
    await p.click("#historyButton");
    await p.waitForSelector("dialog article");
    assert.match(await p.innerText("dialog article"), /<b>Adyar<\/b>/);
    await p.route("**/api/me/role", (route) =>
      route.fulfill({ json: { admin: true } }),
    );
    const incident = {
      id: 1,
      title: "<b>Demo</b>",
      place: "Adyar",
      time: new Date(),
      status: "unverified",
      submissions: [
        { source: "Community", description: "Sample", time: new Date() },
      ],
      history: [],
    };
    await p.route("**/api/me/admin", (route) => {
      const request = route.request();
      if (request.headers().authorization !== "Bearer fixture")
        return route.fulfill({ status: 401 });
      if (request.method() === "POST") {
        const { decision, previous } = request.postDataJSON();
        incident.status = decision;
        incident.history.push({
          from: previous,
          to: decision,
          time: new Date(),
          reviewer: "fixture",
        });
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({ json: [incident] });
    });
    await p.click("#privateAccount");
    await p.click("text=Admin dashboard");
    await p.waitForSelector(".reviewItem");
    assert.equal(await p.innerText(".reviewItem h3"), "<b>Demo</b>");
    p.once("dialog", (dialog) => dialog.accept());
    await p.click(".reviewItem .primary");
    await p.waitForSelector('button:text("Resolve")');
    assert.equal(incident.status, "verified");
    await p.click("#returnAccount");
    await p.click("#logout");
    await p.waitForSelector('#account:text("Log in")');
    assert.equal(errors.length, 0);
    console.log("Mobile Auth flow passed with simulated Supabase responses");
  } finally {
    server.kill();
    await browser.close();
  }
})();
