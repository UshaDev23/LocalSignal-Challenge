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
  await db.exec(
    "create schema auth; create table auth.users(id uuid primary key)",
  );
  await db.exec(
    readFileSync("supabase/migrations/20261225000100_profiles.sql", "utf8"),
  );
  await db.exec(
    readFileSync("supabase/migrations/20261225000200_moderation.sql", "utf8"),
  );
  await db.exec(
    "insert into localsignal.incidents(title,place,category,latitude,longitude) values ('Demo','Adyar',0,13,80);insert into localsignal.incident_reports(incident_id,source) values (1,'Community');insert into localsignal.help_posts(kind,resource,title,place) values ('Need','Water','Workshop','Adyar')",
  );
  await db.exec(
    readFileSync("supabase/migrations/20261226000100_public_feed.sql", "utf8"),
  );
  const store = require("./postgres");
  assert.deepEqual(await store.read(db), {
    reports: [],
    board: [],
    updates: [],
  });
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
test("private profiles and ownership survive a shared incident", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const store = require("./postgres");
  const a = "00000000-0000-0000-0000-000000000001";
  const b = "00000000-0000-0000-0000-000000000002";
  await db.exec(
    "create schema auth; create table auth.users(id uuid primary key)",
  );
  await db.query("insert into auth.users values ($1), ($2)", [a, b]);
  for (const name of [
    "20261222000100_core",
    "20261225000100_profiles",
    "20261225000200_moderation",
    "20261226000100_public_feed",
  ])
    await db.exec(readFileSync("supabase/migrations/" + name + ".sql", "utf8"));
  const item = {
    title: "Demo",
    place: "Adyar",
    description: "Sample",
    source: "Community",
    type: 0,
    lat: 13,
    lng: 80,
  };
  const add = (post, id) => db.transaction((tx) => store.insert(tx, post, id));
  await add(item, a);
  await add(item, b);
  await add({ ...item, kind: "Offer", resource: "Water" }, a);
  await store.profile(db, a, { displayName: "Private", locality: "North" });
  await store.profile(db, b, { displayName: "Second", locality: "South" });
  const first = await store.profile(db, a),
    second = await store.profile(db, b);
  assert.equal(first.displayName, "Private");
  assert.equal(first.posts.length, 2);
  assert.equal(second.posts.length, 1);
  assert.equal(second.posts[0].kind, "Incident");
  const snapshot = await store.read(db);
  assert.equal(snapshot.reports[0].count, 2);
  assert.doesNotMatch(JSON.stringify(snapshot), /Private|owner_id|00000000-/);
  await db.query("delete from auth.users where id=$1", [a]);
  assert.deepEqual(await store.read(db), snapshot);
  assert.equal((await store.profile(db, a)).posts.length, 0);
});
test("moderation is restricted, atomic and preserves freshness", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const store = require("./postgres"),
    mod = require("./moderation");
  const a = "00000000-0000-0000-0000-000000000001",
    b = "00000000-0000-0000-0000-000000000002";
  await db.exec(
    "create schema auth; create table auth.users(id uuid primary key)",
  );
  await db.query("insert into auth.users values ($1),($2)", [a, b]);
  for (const name of [
    "20261222000100_core",
    "20261225000100_profiles",
    "20261225000200_moderation",
    "20261226000100_public_feed",
  ])
    await db.exec(readFileSync("supabase/migrations/" + name + ".sql", "utf8"));
  await db.query("insert into localsignal.admins values ($1)", [a]);
  assert.equal(await mod.isAdmin(db, b), false);
  assert.equal(await mod.isAdmin(db, a), true);
  for (const status of ["verified", "disputed"]) {
    const item = {
      title: "Demo " + status,
      place: "Adyar",
      type: 0,
      lat: 13,
      lng: 80,
      source: "Community",
      description: "Demo",
    };
    const add = () => db.transaction((tx) => store.insert(tx, item, b));
    const id = await add();
    const original = (await store.read(db)).reports[0];
    assert.equal(await mod.decide(db, b, id, "unverified", status), false);
    assert.equal(await mod.decide(db, a, id, "unverified", status), true);
    assert.equal(await mod.decide(db, a, id, "unverified", status), false);
    assert.equal(await add(), id);
    const updated = (await store.read(db)).reports[0];
    assert.equal(updated.time, original.time);
    assert.equal(updated.status, status);
    const updates = (await store.read(db)).updates;
    assert.equal(updates.find((u) => u.id === id).status, status);
    assert.doesNotMatch(JSON.stringify(updates), /reviewer|00000000-/);
    assert.equal(updated.count, 2);
    assert.doesNotMatch(JSON.stringify(updated), /reviewer|history/);
    const row = (await mod.queue(db)).find((r) => r.id === id);
    assert.equal(row.history.length, 1);
    assert.equal(row.history[0].reviewer, a);
    if (status === "verified") {
      assert.equal(await mod.decide(db, a, id, status, "resolved"), true);
      assert.equal((await store.read(db)).reports.length, 0);
      assert.deepEqual(
        (await store.read(db)).updates.map((u) => u.status),
        ["resolved"],
      );
      assert.equal((await mod.queue(db))[0].history.length, 2);
    }
  }
});
