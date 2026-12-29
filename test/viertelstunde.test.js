// Prüft die Viertelstundenrundung gegen die echte Funktion aus js/store.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../js/store.js', 'utf8');
const von = src.indexOf('  const ZEITFELDER =');
const bis = src.indexOf('\n  }', src.indexOf('function zeitenRunden'));
if (von < 0 || bis < 0) { console.log('Rundung nicht gefunden'); process.exit(1); }
const { zeitenRunden, viertel } = new Function('window', src.slice(von, bis + 4) + '\nreturn { zeitenRunden, viertel };')({});

let ok = 0, bad = 0;
const ist = (a, b, name) => {
  if (a === b) { ok++; console.log('  ok   ' + name + ' -> ' + a); }
  else { bad++; console.log('  FEHL ' + name + ': ' + a + ' statt ' + b); }
};

console.log('\nEinzelne Zeiten, kaufmännisch auf die nächste Viertelstunde');
ist(viertel('10:04'), '10:00', '10:04');
ist(viertel('07:07'), '07:00', '07:07 (knapp darunter)');
ist(viertel('07:08'), '07:15', '07:08 (knapp darüber)');
ist(viertel('12:38'), '12:45', '12:38');
ist(viertel('16:52'), '16:45', '16:52');
ist(viertel('16:53'), '17:00', '16:53');
ist(viertel('08:00'), '08:00', '08:00 bleibt');
ist(viertel('23:58'), '00:00', '23:58 kippt auf Mitternacht');
ist(viertel('00:03'), '00:00', '00:03');
ist(viertel('09:30:00'), '09:30', 'mit Sekunden');
ist(viertel(''), '', 'leer bleibt leer');
ist(viertel(null), null, 'nicht gesetzt bleibt nicht gesetzt');

console.log('\nGanzer Eintrag: alle Zeitfelder und die Pause');
const r = zeitenRunden({
  start_time: '08:03', end_time: '17:07', travel_start: '05:52', home_time: '19:11',
  pause_from: '12:04', pause_to: '12:52', pause_min: 48,
  border_in: '07:09', border_out: '18:04', note: 'bleibt wie es ist', tower_no: 'WEA 02 / 0015'
});
ist(r.travel_start, '05:45', 'Abfahrt');
ist(r.start_time, '08:00', 'Arbeitsbeginn');
ist(r.pause_from, '12:00', 'Pause von');
ist(r.pause_to, '12:45', 'Pause bis');
ist(r.end_time, '17:00', 'Arbeitsende');
ist(r.home_time, '19:15', 'Daheim');
ist(r.border_in, '07:15', 'Grenze hin');
ist(r.border_out, '18:00', 'Grenze zurück');
ist(r.pause_min, 45, 'Pause in Minuten');
ist(r.note, 'bleibt wie es ist', 'Notiz unverändert');
ist(r.tower_no, 'WEA 02 / 0015', 'Turmnummer unverändert');

console.log('\n' + ok + ' von ' + (ok + bad) + ' Prüfungen bestanden');
process.exit(bad ? 1 : 0);
