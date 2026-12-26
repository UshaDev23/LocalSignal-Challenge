const server = require("node:child_process").fork("./server.js", [], {
  env: { ...process.env, PORT: 3101, DEMO_TEST: "1" },
});
const ready = require("node:events").once(server, "message");
const { chromium } = require("playwright-core"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await ready;
    const demo = await browser.newPage();
    demo.setDefaultTimeout(7000);
    const apiCalls = [];
    demo.on("request", (req) => {
      if (new URL(req.url()).pathname.startsWith("/api"))
        apiCalls.push(req.url());
    });
    await demo.goto("http://127.0.0.1:3101/demo", {
      waitUntil: "domcontentloaded",
    });
    await demo.waitForSelector(".pin");
    assert.equal(await demo.locator(".pin").count(), 12);
    await demo.click("#example");
    assert.match(await demo.innerText("#panel"), /36 min ago/);
    assert.match(await demo.innerText("#panel"), /09:51 IST/);
    await demo.click("#close");
    await demo.setViewportSize({ width: 390, height: 844 });
    await demo.click("text=Help board");
    assert.equal(await demo.locator("dialog section").count(), 3);
    await demo.click("#close");
    await demo.click("#mobile");
    await demo.fill("#query", "underpass");
    assert.equal(await demo.locator(".card").count(), 1);
    assert.deepEqual(apiCalls, []);
    await demo.close();
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    await p.goto("http://127.0.0.1:3101", { waitUntil: "domcontentloaded" });
    await p.waitForSelector(".card");
    await p.click("#layers button:nth-child(2)");
    assert.equal(await p.locator(".card").count(), 2);
    await p.click(".card");
    await p.click("#close");
    await p.click("text=Help board");
    await p.click("dialog .card");
    await p.waitForSelector("text=Matching offers");
    await p.click("#close");
    await p.click("text=Report incident");
    await p.fill("[name=title]", "Test flood");
    await p.fill("[name=place]", "Demo");
    await p.click("text=Submit unverified report");
    await p.waitForSelector("text=Demo trust score");
    await p.click("#close");
    assert.match(
      await p.locator(".leaflet-tile").first().getAttribute("src"),
      /^https:\/\/tile\.openstreetmap\.org\//,
    );
    await p.waitForSelector(
      ".leaflet-control-attribution a[href*='openstreetmap.org/copyright']",
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.context().grantPermissions(["geolocation", "notifications"]);
    await p
      .context()
      .setGeolocation({ latitude: 13.006712, longitude: 80.256512 });
    await p.click("#bell");
    await p.click("text=Change area");
    await p.click("#gps");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.equal(await p.evaluate(() => localStorage.getItem("center")), null);
    await p.click("#bell");
    await p.click("text=Preferences");
    await p.selectOption("[name=km]", "1");
    for (const i of [1, 3, 6]) await p.uncheck("[name=cat" + i + "]");
    await p.check("[name=desktop]");
    await p.click("form .primary");
    await p.click("#readAll");
    assert.equal(await p.innerText("#alertCount"), "0 unread");
    const notices = await p.evaluate(async () => {
      const log = [];
      const reg = await navigator.serviceWorker.ready;
      reg.showNotification = async (title) => log.push(title);
      const r = {
        id: 888,
        time: Date.now(),
        type: 0,
        lat: 13.007,
        lng: 80.257,
        title: "Sample",
        place: "Adyar",
      };
      const next = {
        reports: [r, { ...r, id: 889, type: 1 }, { ...r, id: 890, lat: 14 }],
      };
      const original = data;
      data = next;
      notifyChanges(original);
      data = { reports: [{ ...r, count: 2, lastRepeat: Date.now() }] };
      notifyChanges(next);
      for (const status of ["verified", "resolved"]) {
        const before = data;
        data = {
          reports: status === "resolved" ? [] : [r],
          updates: [{ ...r, status }],
        };
        notifyChanges(before);
      }
      updateBell();
      await new Promise((done) => setTimeout(done, 75));
      data = original;
      return log;
    });
    assert.deepEqual(notices, [
      "Demo · Reported",
      "Demo · Verified",
      "Demo · Resolved",
    ]);
    assert.match(await p.innerText("#alertList"), /Resolved/);
    await p.click("#close");
    await p.click("#mobile");
    await p.waitForSelector("aside");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.unrouteAll();
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector(".pin");
    assert.match(await p.innerText("#note"), /Demo data · Not for emergencies/);
    assert.equal(errors.length, 0);
    console.log("Passed");
  } finally {
    server.kill();
    await browser.close();
  }
})();
