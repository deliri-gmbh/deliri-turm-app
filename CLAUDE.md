# Deliri Crew

Web App für Industriekletterer von Ali Deliri (Deliri GmbH). Ersetzt ARTimer als
Zeiterfassung und führt Baustellen, Checklisten, Mängel mit Foto und Tagesberichte.

Bedient wird sie am Windrad, Sende- oder Strommast: mit Arbeitshandschuhen, bei
Sonneneinstrahlung, oft einhändig, teils mit schlechtem Netz, von Leuten die keine
Lust auf Software haben. Wer die App zum ersten Mal öffnet, muss ohne Erklärung und
ohne Tutorial durchkommen.

## UX Regelwerk (gilt für jeden Screen)

**Grundsatz:** Standardkomponenten vor Eigenbau. Native Elemente und Standardmuster
(Position, Beschriftung, Verhalten) wie iOS und Android sie vorgeben. Jedes
selbstgebaute Bedienelement kostet Lernzeit und wird nur gebaut, wenn es wirklich
kein Standardelement dafür gibt. Im Zweifel begründen, warum Standard nicht reicht.

### Harte Vorgaben
1. Touchflächen mindestens 60 × 60 px, nie unter 44 × 44. Zwischen zwei
   Bedienelementen mindestens 24 px Abstand.
2. Schrift mindestens 17 px für Inhalte, 15 px für Nebeninfos. Dynamische
   Schriftgröße bis mindestens 200 % ohne abgeschnittenen Text oder gebrochenes
   Layout.
3. Kontrast mindestens 4.5:1, Buttons und Status eher 7:1. Information nie allein
   über Farbe, immer zusätzlich Text oder Symbol.
4. Primäraktion im unteren Bildschirmdrittel, in Daumenreichweite. Oben nur Titel
   und Zurück.
5. Keine Textfelder, wo eine Auswahl reicht. Zahlen mit numerischer Tastatur,
   Uhrzeiten mit Zeitauswahl, Datum mit Datumsauswahl.

### Aufbau
6. Ein Ziel pro Screen. Zeiterfassung, Checkliste und Mangel erfassen sind nie auf
   derselben Ansicht.
7. Maximal eine Hauptaktion pro Screen, optisch eindeutig. Alles andere ist
   sekundär und sieht auch so aus.
8. Lange Eingaben in Abschnitte teilen, immer nur einen Abschnitt zeigen.
9. Was wichtig ist, ist sichtbar. Keine zentralen Funktionen hinter
   Dreipunktmenüs, Wischgesten oder langem Drücken. Gesten nur zusätzlich zu einem
   sichtbaren Weg.
10. Gleiche Dinge sehen überall gleich aus und stehen an derselben Stelle.

### Sprache
11. Baustellensprache, keine Softwaresprache. „Arbeit starten", „Mangel melden",
    „Tag abschließen". Keine Begriffe wie Datensatz, Eintrag anlegen,
    synchronisieren, Validierung.
12. Beschriftungen sagen, was passiert, nicht was es ist. „Zeit speichern", nicht
    „OK".
13. Fehlermeldungen in einem Satz, mit der Lösung dabei. Kein Fehlercode ohne
    Klartext.

### Fehler und Sicherheit
14. Fehler verhindern statt melden. Sinnvolle Voreinstellungen überall: heutiges
    Datum, letzte Baustelle, zuletzt gewähltes Team. Unmögliche Eingaben gar nicht
    erst anbieten.
15. Alles rückgängig machbar. Statt „wirklich löschen" lieber löschen plus Undo für
    einige Sekunden. Rückfragen nur, wenn nichts mehr zu retten ist, etwa nach dem
    Unterschreiben.
16. Nichts geht verloren. Eingaben laufend zwischenspeichern, auch bei
    Verbindungsabbruch oder wenn die App in den Hintergrund geht. Offline erfassen
    muss möglich sein, Nachsenden passiert automatisch.
17. Jede Aktion gibt sofort Rückmeldung. Gestempelt, gespeichert, hochgeladen, Foto
    angehängt: sichtbarer Status, nicht nur ein Spinner.

### Prüfung vor jedem Merge
Jeden neuen oder geänderten Screen gegen diese Liste durchgehen und offen
berichten, wo von einer Regel abgewichen wird und warum. Zusätzlich je Screen in
einem Satz: Was ist hier die eine Aufgabe, und wie viele Taps braucht ein
Mitarbeiter dafür. Bei mehr als drei Taps eine Verkürzung vorschlagen.
