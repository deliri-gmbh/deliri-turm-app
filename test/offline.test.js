// Prueft die Offline-Huelle ohne Browser.
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  key: i => Object.keys(store)[i],
  get length() { return Object.keys(store).length; }
};
global.navigator = { onLine: true };
global.addEventListener = () => {};
global.document = { addEventListener: () => {}, hidden: false };
global.setInterval = () => {};
global.window = global;
global.console.warn = () => {};

require(require('path').join(__dirname,'../js/offline.js'));

let netz = true, n = 0;
const gesendet = [];
const db = [];
const basis = {
  async init() {},
  async listTime() { if (!netz) throw Object.assign(new Error('Failed to fetch'), { name: 'TypeError' }); return db.slice(); },
  async openTime() { if (!netz) throw Object.assign(new Error('Failed to fetch'), { name: 'TypeError' }); return db.filter(e => !e.end_time || e.travel_started); },
  async saveTime(e) {
    if (!netz) throw Object.assign(new Error('Failed to fetch'), { name: 'TypeError' });
    gesendet.push(JSON.parse(JSON.stringify(e)));
    if (e.id) { const i = db.findIndex(x => x.id === e.id); db[i] = { ...db[i], ...e }; return db[i]; }
    const r = { ...e, id: 'srv-' + (++n) }; db.push(r); return r;
  },
  async deleteTime(id) { if (!netz) throw Object.assign(new Error('Failed to fetch'), { name: 'TypeError' }); gesendet.push({ geloescht: id }); const i = db.findIndex(x => x.id === id); if (i >= 0) db.splice(i, 1); }
};

const warte = () => new Promise(r => setTimeout(r, 10));

(async () => {
  const S = window.offlineHuelle(basis);
  let fehler = 0;
  const pruefe = (name, ist, soll) => {
    const ok = JSON.stringify(ist) === JSON.stringify(soll);
    if (!ok) { fehler++; console.log('FEHLER ' + name + '\n  ist:  ' + JSON.stringify(ist) + '\n  soll: ' + JSON.stringify(soll)); }
    else console.log('ok   ' + name);
  };

  // --- Ein ganzer Arbeitstag ohne Netz ---
  netz = false; navigator.onLine = false;

  const a = await S.saveTime({ profile_id: 'p1', work_date: '2026-12-29', kind: 'arbeit', travel_started: '06:00', from_place: 'Purkersdorf' });
  pruefe('offline angelegt bekommt lokale Nummer', a.id.startsWith('lok-'), true);
  pruefe('ein Eintrag wartet', S.wartend(), 1);

  await S.saveTime({ id: a.id, start_time: '08:00', travel_min: 120, travel_started: null });
  await S.saveTime({ id: a.id, pause_min: 30 });
  await S.saveTime({ id: a.id, end_time: '17:00' });
  pruefe('vier Aktionen bleiben ein Eintrag', S.wartend(), 1);

  const liste = await S.listTime({ profileId: 'p1', from: '2026-12-01', to: '2026-12-31' });
  pruefe('Mitarbeiter sieht seinen Tag sofort', liste.length, 1);
  pruefe('mit allen Zeiten', [liste[0].start_time, liste[0].end_time, liste[0].pause_min], ['08:00', '17:00', 30]);

  const offen = await S.openTime('p1');
  pruefe('kein offener Eintrag mehr', offen.length, 0);

  // zweiter Tag, ebenfalls ohne Netz
  const b = await S.saveTime({ profile_id: 'p1', work_date: '2026-12-30', kind: 'arbeit', start_time: '07:00' });
  pruefe('zwei Eintraege warten', S.wartend(), 2);

  // --- Netz kommt zurueck ---
  netz = true; navigator.onLine = true;
  await S.jetztSenden();
  await warte();

  pruefe('Warteschlange leer', S.wartend(), 0);
  pruefe('genau zwei Anlagen gesendet', gesendet.length, 2);
  pruefe('keine lokale Nummer beim Server gelandet', gesendet.some(g => JSON.stringify(g).includes('lok-')), false);
  pruefe('Tag 1 vollstaendig angekommen', [db[0].start_time, db[0].end_time, db[0].pause_min, db[0].travel_min], ['08:00', '17:00', 30, 120]);
  pruefe('Tag 1 hat Server-Nummer', db[0].id, 'srv-1');
  pruefe('Tag 2 angekommen', db[1].work_date, '2026-12-30');

  // --- Aendern eines schon gesendeten Eintrags, wieder ohne Netz ---
  await S.listTime({ profileId: 'p1', from: '2026-12-01', to: '2026-12-31' }); // App laedt nach dem Senden neu
  netz = false; navigator.onLine = false;
  await S.saveTime({ id: 'srv-1', end_time: '18:30' });
  pruefe('Aenderung wartet', S.wartend(), 1);
  const l2 = await S.listTime({ profileId: 'p1', from: '2026-12-01', to: '2026-12-31' });
  pruefe('Liste zeigt die Korrektur', l2.find(x => x.id === 'srv-1').end_time, '18:30');
  pruefe('und verliert die alten Werte nicht', l2.find(x => x.id === 'srv-1').start_time, '08:00');

  netz = true; navigator.onLine = true;
  await S.jetztSenden(); await warte();
  pruefe('Korrektur ist beim Server', db.find(x => x.id === 'srv-1').end_time, '18:30');

  // --- Loeschen eines offline angelegten Eintrags ---
  netz = false; navigator.onLine = false;
  const c = await S.saveTime({ profile_id: 'p1', work_date: '2026-12-31', kind: 'arbeit', start_time: '09:00' });
  pruefe('wartet', S.wartend(), 1);
  await S.deleteTime(c.id);
  pruefe('wieder weg, nichts zu senden', S.wartend(), 0);

  // --- Server weist Daten zurueck: darf die Schlange nicht blockieren ---
  const d = await S.saveTime({ profile_id: 'p1', work_date: 'kaputt', kind: 'arbeit' });
  const e = await S.saveTime({ profile_id: 'p1', work_date: '2027-01-02', kind: 'arbeit', start_time: '07:30' });
  netz = true; navigator.onLine = true;
  const echtSave = basis.saveTime;
  basis.saveTime = async function (x) { if (x.work_date === 'kaputt') throw Object.assign(new Error('invalid input'), { status: 400 }); return echtSave.call(basis, x); };
  await S.jetztSenden(); await warte();
  pruefe('fehlerhafter Eintrag blockiert nicht', S.wartend(), 0);
  pruefe('der gute Eintrag kam durch', !!db.find(x => x.work_date === '2027-01-02'), true);

  console.log(fehler ? '\n' + fehler + ' FEHLER' : '\nAlles bestanden');
  process.exit(fehler ? 1 : 0);
})();
