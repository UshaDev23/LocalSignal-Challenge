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
    console.log(
      "Loaded map tiles",
      await p.locator(".leaflet-tile-loaded").count(),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#mobile");
    await p.waitForSelector("aside");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.unrouteAll();
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector(".pin");
    assert.equal(errors.length, 0);
    console.log("Passed");
  } finally {
    server.kill();
    await browser.close();
  }
})();
