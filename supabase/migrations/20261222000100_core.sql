-- Initial server-only schema. Keep demo fixtures out of the hosted database.
begin;
create schema if not exists localsignal;
revoke all on schema localsignal from public;

create table localsignal.incidents (
  id integer generated always as identity primary key,
  title text not null check (length(trim(title)) between 1 and 250),
  place text not null check (length(trim(place)) between 1 and 250),
  category smallint not null check (category between 0 and 6),
  latitude double precision not null check (latitude between -85 and 85),
  longitude double precision not null check (longitude between -180 and 180),
  first_reported_at timestamptz not null default now(),
  status text not null default 'unverified'
    check (status in ('unverified','verified','disputed','resolved'))
);

create table localsignal.incident_reports (
  id integer generated always as identity primary key,
  incident_id integer not null references localsignal.incidents(id),
  source text not null check (source in ('Community','WhatsApp','Local news','Phone','Social media')),
  description text not null default '' check (length(description) <= 250),
  submitted_at timestamptz not null default now()
);

create table localsignal.help_posts (
  id integer generated always as identity primary key,
  kind text not null check (kind in ('Need','Offer')),
  resource text not null check (length(trim(resource)) between 1 and 250),
  title text not null check (length(trim(title)) between 1 and 250),
  place text not null check (length(trim(place)) between 1 and 250),
  description text not null default '' check (length(description) <= 250),
  created_at timestamptz not null default now()
);

create index incident_age on localsignal.incidents(first_reported_at desc);
create index report_history on localsignal.incident_reports(incident_id, submitted_at desc);
create index help_matches on localsignal.help_posts(resource, kind);
alter table localsignal.incidents enable row level security;
alter table localsignal.incident_reports enable row level security;
alter table localsignal.help_posts enable row level security;
commit;
