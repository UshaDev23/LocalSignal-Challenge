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
