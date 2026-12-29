// Prüft die Diätenrechnung mit Grenzübertritt gegen die echten Funktionen aus js/app.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../js/app.js', 'utf8');

// Die benötigten Stücke aus der App ausschneiden, damit der Test den echten Code prüft
function schnipsel(start, ende) {
  const a = src.indexOf(start);
  if (a < 0) throw new Error('nicht gefunden: ' + start);
  const b = src.indexOf(ende, a);
  if (b < 0) throw new Error('Ende nicht gefunden für: ' + start);
  return src.slice(a, b + ende.length);
}
const teile = [
  schnipsel('const toMin = ', '\n'),
  schnipsel('  const DEFAULT_SETTINGS = {', '\n  };'),
  schnipsel('  const spanMin = e =>', '\n'),
  schnipsel('  const dietFor = ', '\n'),
  schnipsel('  function reiseSpanne(e) {', '\n  }'),
  schnipsel('  const reiseDauer = e => {', '\n  };'),
  schnipsel('  function travelCosts(cfg, entries) {', '\n    return r;\n  }')
];
const mod = new Function(teile.join('\n') + '\nreturn { travelCosts, DEFAULT_SETTINGS, reiseSpanne };')();
const { travelCosts, DEFAULT_SETTINGS: cfg } = mod;

let ok = 0, bad = 0;
const nah = (a, b, name) => {
  if (Math.abs(a - b) < 0.005) { ok++; console.log('  ok   ' + name + ' = ' + a.toFixed(2)); }
  else { bad++; console.log('  FEHL ' + name + ': ' + a.toFixed(2) + ' statt ' + b.toFixed(2)); }
};

console.log('\nWien nach München: Anreise 06:00-08:00 (Grenze 07:10), Arbeit 08:00-17:00,');
console.log('Pause 12:00-13:00, Abreise 17:00-19:00 (Grenze zurück 18:05)');
const tag = {
  kind: 'arbeit', work_date: '2027-01-19', trip: true, to_country: 'DE',
  travel_start: '06:00', start_time: '08:00', pause_from: '12:00', pause_to: '13:00',
  pause_min: 60, end_time: '17:00', home_time: '19:00',
  border_in: '07:10', border_out: '18:05', km: 0, vehicle: 'firma'
};
let r = travelCosts(cfg, [tag]);
// Ausland 07:10-18:05 = 10 h 55 -> 11 angefangene Stunden a 2,95
// Inland  06:00-07:10 und 18:05-19:00 = 125 min -> 3 Stunden, gedeckelt auf 12-11 = 1 a 2,50
nah(r.dAusland, 11 * 2.95, 'Diäten Ausland');
nah(r.dInland, 1 * 2.50, 'Diäten Inland');

console.log('\nDerselbe Tag ohne Grenzzeiten: zählt ganz als Auslandstag');
r = travelCosts(cfg, [{ ...tag, border_in: null, border_out: null }]);
nah(r.dAusland, 12 * 2.95, 'Diäten Ausland (gedeckelt bei 12 h)');
nah(r.dInland, 0, 'Diäten Inland');

console.log('\nReiner Inlandstag: Wien nach Retz, 06:00 bis 18:00');
r = travelCosts(cfg, [{ ...tag, to_country: 'AT', border_in: null, border_out: null, travel_start: '06:00', home_time: '18:00' }]);
nah(r.dInland, 12 * 2.50, 'Diäten Inland');
nah(r.dAusland, 0, 'Diäten Ausland');

console.log('\nAlter Eintrag ohne Uhrzeiten: fällt auf Spanne plus Fahrzeit zurück');
r = travelCosts(cfg, [{ kind: 'arbeit', work_date: '2026-11-02', trip: true, to_country: 'AT',
  start_time: '07:00', end_time: '17:00', travel_min: 120, pause_min: 30 }]);
nah(r.dInland, 12 * 2.50, 'Diäten Inland (10 h + 2 h Fahrt)');

console.log('\nKurzer Auslandseinsatz: Grenze 10:00, zurück 14:00, Reise 08:00-16:00');
r = travelCosts(cfg, [{ ...tag, travel_start: '08:00', start_time: '10:30', end_time: '13:30',
  home_time: '16:00', pause_from: null, pause_to: null, pause_min: 0, border_in: '10:00', border_out: '14:00' }]);
nah(r.dAusland, 4 * 2.95, 'Diäten Ausland (4 h)');
nah(r.dInland, 4 * 2.50, 'Diäten Inland (2 h + 2 h = 4 h)');

console.log('\n' + ok + ' von ' + (ok + bad) + ' Prüfungen bestanden');
process.exit(bad ? 1 : 0);
