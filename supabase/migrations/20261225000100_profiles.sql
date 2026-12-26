begin;
set local lock_timeout = '5s';
create table localsignal.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 60),
  locality text not null default '' check (length(locality) <= 100),
  created_at timestamptz not null default now()
);
alter table localsignal.profiles enable row level security;
revoke all on localsignal.profiles from public;

alter table localsignal.incident_reports add column owner_id uuid
  references localsignal.profiles(id) on delete set null;
alter table localsignal.help_posts add column owner_id uuid
  references localsignal.profiles(id) on delete set null;
create index my_reports on localsignal.incident_reports(owner_id, submitted_at desc);
create index my_help on localsignal.help_posts(owner_id, created_at desc);
commit;
