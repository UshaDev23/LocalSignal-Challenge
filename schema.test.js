const { PGlite } = require("@electric-sql/pglite");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const assert = require("node:assert/strict");

test("Supabase schema keeps forwards separate from incident freshness", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    readFileSync("supabase/migrations/20261222000100_core.sql", "utf8"),
  );
  const insert =
    "insert into localsignal.incidents(title,place,category,latitude,longitude) values ('Demo','Adyar',0,13,80)";
  const {
    rows: [original],
  } = await db.query(insert + " returning *");
  assert.equal(original.status, "unverified");
  await db.exec(
    "insert into localsignal.incident_reports(incident_id,source) values (1,'Community'),(1,'WhatsApp')",
  );
  const { rows } = await db.query("select * from localsignal.incidents");
  assert.deepEqual(rows, [original]);
  await assert.rejects(
    db.exec(
      "insert into localsignal.incident_reports(incident_id,source) values (99,'Phone')",
    ),
    { code: "23503" },
  );
  await assert.rejects(db.exec(insert.replace("13,80", "91,80")), {
    code: "23514",
  });
  await db.exec(
    "insert into localsignal.help_posts(kind,resource,title,place) values ('Need','Water','Demo','Adyar')",
  );
  await db.exec("create role visitor; set role visitor");
  await assert.rejects(db.query("select * from localsignal.incidents"), {
    code: "42501",
  });
});

test("server storage returns a single incident and a matching help post", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    readFileSync("supabase/migrations/20261222000100_core.sql", "utf8"),
  );
  const store = require("./postgres");
  const item = {
    title: "Demo",
    place: "Adyar",
    description: "Test",
    source: "Community",
    type: 0,
    lat: 13,
    lng: 80,
  };
  await db.transaction((tx) => store.insert(tx, item));
  const first = (await store.read(db)).reports[0];
  await db.transaction((tx) =>
    store.insert(tx, { ...item, source: "WhatsApp" }),
  );
  await store.insert(db, { ...item, kind: "Need", resource: "Water" });
  const { reports, board } = await store.read(db);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].count, 2);
  assert.equal(reports[0].time, first.time);
  assert.equal(reports[0].verified, false);
  assert.equal(board[0].resource, "Water");
});
