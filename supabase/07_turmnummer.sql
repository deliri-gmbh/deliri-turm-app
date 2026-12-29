-- Turmnummer je Einsatz und je Mangel.
-- Die Baustelle bleibt der Ort (z. B. WEA Lauterhofen), der einzelne Turm kommt
-- als eigene Angabe dazu: so sieht die naechste Truppe, was an genau diesem Turm
-- noch offen ist, und der Bautagebuch-Eintrag beim Kunden laesst sich zuordnen.

alter table public.time_entries add column if not exists tower_no text;
alter table public.defects     add column if not exists tower_no text;

-- Bekannte Tuerme je Baustelle, eine Nummer pro Zeile. Waechst mit, sobald
-- jemand einen neuen Turm eintraegt, damit niemand Stammdaten pflegen muss.
alter table public.towers add column if not exists tower_nos text;

create index if not exists time_entries_tower_no_idx on public.time_entries (tower_id, tower_no);
create index if not exists defects_tower_no_idx       on public.defects     (tower_id, tower_no);
