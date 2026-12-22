const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const server = require("node:child_process").fork("./server.js", [], {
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
    await require("node:events").once(server,"message");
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
    await p.waitForSelector("[name=title]");
    await p.click("#close");
    await p.click("#account");
    await p.click("#logout");
    await p.waitForSelector('#account:text("Log in")');
    assert.equal(errors.length, 0);
    console.log("Mobile Auth flow passed with simulated Supabase responses");
  } finally {
    server.kill();
    await browser.close();
  }
})();

