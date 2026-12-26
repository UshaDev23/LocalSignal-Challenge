begin;
set local lock_timeout = '5s';
create table localsignal.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table localsignal.moderation_history (
  id integer generated always as identity primary key,
  incident_id integer not null references localsignal.incidents(id),
  reviewer_id uuid references auth.users(id) on delete set null,
  previous_status text not null,
  decision text not null check (decision in ('verified','disputed','resolved')),
  reviewed_at timestamptz not null default now()
);
create index incident_decisions on localsignal.moderation_history(incident_id,id desc);
alter table localsignal.admins enable row level security;
alter table localsignal.moderation_history enable row level security;
revoke all on localsignal.admins, localsignal.moderation_history from public;
commit;
