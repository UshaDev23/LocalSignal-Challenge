const test = require("node:test");
const assert = require("node:assert/strict");
process.env.DEMO_TEST = "1";
process.env.PORT = "0";
const server = require("./server");
test.after(() => server.close());
async function post(body) {
  const url = "http://127.0.0.1:" + server.address().port + "/api";
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
const sample = {
  title: "Flooded crossing",
  place: "Demo",
  lat: 13,
  lng: 80,
  type: 0,
  verified: true,
};
test("a repeated forward cannot renew freshness or confer verification", async () => {
  const first = (await (await post(sample)).json()).reports[0];
  assert.equal(first.verified, false);
  await post({ ...sample, title: "Different incident" });
  const result = await (
    await post({ ...sample, title: " FLOODED   crossing ", source: "WhatsApp" })
  ).json();
  const matches = result.reports.filter((r) => r.title === sample.title);
  assert.equal(matches.length, 1);
  const [merged] = matches;
  assert.equal(merged.count, 2);
  assert.equal(merged.time, first.time);
  assert.equal(merged.verified, false);
  assert.equal(result.reportId, first.id);
  assert.ok(merged.lastRepeat >= first.time);
});
test("same title far away remains separate", async () => {
  const result = await (await post({ ...sample, lat: 14 })).json();
  assert.equal(
    result.reports.filter((r) => r.title === sample.title).length,
    2,
  );
});
test("reject invalid coordinates and categories", async () => {
  for (const invalid of [
    { lat: 91 },
    { lng: "80" },
    { type: 99 },
    { title: " " },
  ])
    assert.equal((await post({ ...sample, ...invalid })).status, 400);
});

test("release checks use isolated storage and reject oversized bodies", async () => {
  const base = "http://127.0.0.1:" + server.address().port;
  const res = await fetch(base + "/api/ready");
  assert.deepEqual(await res.json(), { ready: true, storage: "demo" });
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("x-powered-by"), null);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.match(
    res.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  assert.equal(
    (await post({ ...sample, description: "x".repeat(11000) })).status,
    413,
  );
});
test("production cannot fall back to anonymous demo mode", () => {
  const result = require("node:child_process").spawnSync(
    process.execPath,
    ["server.js"],
    {
      env: {
        ...process.env,
        NODE_ENV: "production",
        DEMO_TEST: "",
        LOCALSIGNAL_DATABASE_URL: "",
      },
      encoding: "utf8",
      timeout: 10000,
    },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Production requires hosted storage/);
});
test("saved report age survives restart in an isolated fixture directory", () => {
  const fs = require("node:fs"),
    path = require("node:path");
  const cwd = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "localsignal-"),
  );
  const file = path.join(cwd, "data.json");
  try {
    fs.writeFileSync(
      file,
      JSON.stringify({ reports: [{ time: 1234, count: 1 }], board: [] }),
    );
    const script = `
      const server=require(process.argv[1]);
      server.once("listening",async()=>{
        const res=await fetch("http://127.0.0.1:"+server.address().port+"/api");
        console.log((await res.json()).reports[0].time);
        server.close();
      });`;
    const result = require("node:child_process").execFileSync(
      process.execPath,
      ["-e", script, require.resolve("./server")],
      {
        cwd,
        encoding: "utf8",
        timeout: 10000,
        env: {
          ...process.env,
          NODE_ENV: "test",
          PORT: "0",
          DEMO_TEST: "",
          SUPABASE_URL: "",
          SUPABASE_PUBLISHABLE_KEY: "",
          LOCALSIGNAL_DATABASE_URL: "",
        },
      },
    );
    assert.equal(result.trim(), "1234");
  } finally {
    fs.unlinkSync(file);
    fs.rmdirSync(cwd);
  }
});
test("map is public and the judging snapshot and password gate are gone", async () => {
  const base = "http://127.0.0.1:" + server.address().port;
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /id="map"/);
  for (const path of ["/demo", "/demo/sample.json", "/preview"])
    assert.equal((await fetch(base + path)).status, 404);
});
