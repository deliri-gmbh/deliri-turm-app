-- Deliri Crew: Tagesablauf in Abschnitten statt einer Fahrzeit-Zahl
-- Nach 07_turmnummer.sql im SQL Editor ausführen. Kann gefahrlos mehrmals ausgeführt werden.

-- Anreise und Abreise mit echten Uhrzeiten.
-- Anreise  = travel_start bis start_time
-- Arbeit   = start_time bis end_time (abzüglich Pause)
-- Abreise  = end_time bis home_time
alter table public.time_entries add column if not exists travel_start text;  -- HH:MM Abfahrt zur Baustelle
alter table public.time_entries add column if not exists home_time text;     -- HH:MM Ankunft Unterkunft oder daheim

-- Pause als Zeitraum, nicht nur als Minuten. pause_min bleibt die Summe.
alter table public.time_entries add column if not exists pause_from text;
alter table public.time_entries add column if not exists pause_to text;

-- Grenzübertritt für die Diäten: ab border_in gilt der Auslandssatz, ab border_out wieder Inland.
alter table public.time_entries add column if not exists border_in text;   -- HH:MM Grenze Richtung Ausland
alter table public.time_entries add column if not exists border_out text;  -- HH:MM Grenze zurück nach Österreich
