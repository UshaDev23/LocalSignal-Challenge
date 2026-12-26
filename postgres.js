const { Pool } = require("pg");
function connect(url) {
  const parsed = new URL(url);
  if (parsed.search || !parsed.hostname.endsWith(".pooler.supabase.com"))
    throw Error(
      "Use the Supabase session pooler URI without query parameters.",
    );
  return new Pool({
    connectionString: url,
    ssl: {
      rejectUnauthorized: true,
      ca: require("node:fs").readFileSync(
        require("node:path").join(__dirname, "prod-ca-2021.crt"),
      ),
    },
    max: 3,
    connectionTimeoutMillis: 10000,
  });
}
async function read(db) {
  const { rows: reports } =
    await db.query(`select i.id,i.title,i.place,i.category as type,i.latitude as lat,i.longitude as lng,
 i.status,i.status='verified' as verified,i.first_reported_at as time,
 (array_agg(r.source order by r.id))[1] as source,
 (array_agg(r.description order by r.id))[1] as description,
 count(*)::int as count,case when count(*)>1 then max(r.submitted_at) end as "lastRepeat"
 from localsignal.incidents i join localsignal.incident_reports r on i.id=r.incident_id
 where i.is_public and i.status <> 'resolved' group by i.id order by i.id desc`);
  const { rows: board } = await db.query(
    "select kind,resource,title,place,description,created_at as time from localsignal.help_posts where is_public order by id desc",
  );
  for (const r of [...reports, ...board]) {
    r.time = +r.time;
    if (r.lastRepeat) r.lastRepeat = +r.lastRepeat;
  }
  // Keep reviewer identities and the private audit log out of public alerts.
  const { rows: updates } = await db.query(`
    select i.id,i.title,i.place,i.category as type,i.latitude as lat,i.longitude as lng,
      h.decision as status,h.reviewed_at as time
    from localsignal.moderation_history h join localsignal.incidents i on i.id=h.incident_id
    where i.is_public and h.decision=i.status and h.reviewed_at > now()-interval '6 hours'`);
  for (const update of updates) update.time = +update.time;
  return { reports, board, updates };
}
async function profile(db, id, fields) {
  if (fields) {
    await db.query(
      "insert into localsignal.profiles(id,display_name,locality) values ($1,$2,$3) on conflict(id) do update set display_name=excluded.display_name,locality=excluded.locality",
      [id, fields.displayName, fields.locality],
    );
    return;
  }
  const { rows } = await db.query(
    'select display_name as "displayName",locality from localsignal.profiles where id=$1',
    [id],
  );
  const history = await db.query(
    "select i.title,i.place,r.submitted_at as time,'Incident' as kind,i.status from localsignal.incident_reports r join localsignal.incidents i on i.id=r.incident_id where r.owner_id=$1 union all select title,place,created_at,kind,resource from localsignal.help_posts where owner_id=$1 order by time desc",
    [id],
  );
  return {
    ...(rows[0] || { displayName: "", locality: "" }),
    posts: history.rows,
  };
}
async function insert(db, b, owner = null) {
  if (owner)
    await db.query(
      "insert into localsignal.profiles(id) values ($1) on conflict(id) do nothing",
      [owner],
    );
  const { title, place, description, kind, resource, type, lat, lng, source } =
    b;
  if (kind) {
    await db.query(
      "insert into localsignal.help_posts(kind,resource,title,place,description,owner_id,is_public) values ($1,$2,$3,$4,$5,$6,true)",
      [kind, resource, title, place, description, owner],
    );
    return;
  }
  await db.query(
    "lock table localsignal.incidents in share row exclusive mode",
  );
  const { rows } = await db.query(
    `select id from localsignal.incidents where is_public and status <> 'resolved' and category=$1 and lower(title)=lower($2)
 and (latitude-$3)^2+(longitude-$4)^2 < 0.000001 and first_reported_at > now()-interval '30 minutes' order by id desc limit 1`,
    [type, title, lat, lng],
  );
  const id =
    rows[0]?.id ??
    (
      await db.query(
        "insert into localsignal.incidents(title,place,category,latitude,longitude,is_public) values ($1,$2,$3,$4,$5,true) returning id",
        [title, place, type, lat, lng],
      )
    ).rows[0].id;
  await db.query(
    "insert into localsignal.incident_reports(incident_id,source,description,owner_id) values ($1,$2,$3,$4)",
    [id, source, description, owner],
  );
  return id;
}
async function save(pool, item, owner) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const reportId = await insert(client, item, owner);
    const snapshot = await read(client);
    await client.query("commit");
    return { ...snapshot, reportId };
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
module.exports = { connect, read, save, insert, profile };
