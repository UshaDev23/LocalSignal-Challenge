async function isAdmin(db, id) {
  const { rows } = await db.query(
    "select 1 from localsignal.admins where user_id=$1",
    [id],
  );
  return rows.length === 1;
}
async function queue(db) {
  const { rows } = await db.query(`
    select i.id,i.title,i.place,i.status,i.first_reported_at as time,
      (select json_agg(json_build_object('source',source,'description',description,'time',submitted_at) order by id)
       from localsignal.incident_reports where incident_id=i.id) as submissions,
      coalesce((select json_agg(json_build_object('reviewer',reviewer_id,'time',reviewed_at,'from',previous_status,'to',decision) order by id desc)
       from localsignal.moderation_history where incident_id=i.id),'[]') as history
    from localsignal.incidents i where i.is_public order by i.first_reported_at desc`);
  return rows;
}
async function decide(db, user, id, previous, decision) {
  const { rows } = await db.query(
    `
    with changed as (
      update localsignal.incidents set status=$4
      where is_public and id=$2 and status=$3 and exists
        (select 1 from localsignal.admins where user_id=$1 for share)
      returning id
    )
    insert into localsignal.moderation_history(incident_id,reviewer_id,previous_status,decision)
      select id,$1,$3,$4 from changed returning id`,
    [user, id, previous, decision],
  );
  return rows.length === 1;
}
module.exports = { isAdmin, queue, decide };
