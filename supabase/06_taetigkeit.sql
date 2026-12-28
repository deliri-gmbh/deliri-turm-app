-- Deliri Turm-App: Welche Arbeit vor Ort gemacht wurde
-- Nach 05_baustellen_anreise.sql im SQL Editor ausführen. Kann gefahrlos mehrmals ausgeführt werden.

alter table public.time_entries add column if not exists activity text;
alter table public.time_entries drop constraint if exists time_entries_activity_check;
alter table public.time_entries add constraint time_entries_activity_check
  check (activity is null or activity in ('seileinzug','wls','finishing','regie'));
