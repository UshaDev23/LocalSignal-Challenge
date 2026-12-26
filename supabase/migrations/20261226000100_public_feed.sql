begin;
set local lock_timeout = '5s';
-- Workshop submissions stay private. New publication requires an explicit server write.
alter table localsignal.incidents add column is_public boolean not null default false;
alter table localsignal.help_posts add column is_public boolean not null default false;
commit;
