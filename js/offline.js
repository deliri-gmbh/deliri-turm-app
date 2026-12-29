// Offline-Schicht fuer die Zeiterfassung.
//
// Am Turm gibt es oft kein Netz. Gestempelt wird trotzdem. Diese Huelle legt sich
// um den Supabase-Zugriff und sorgt fuer drei Dinge:
//   1. Gelesenes wird gespiegelt, damit die App ohne Verbindung etwas anzeigen kann.
//   2. Geschriebenes landet in einer Warteschlange und geht raus, sobald Netz da ist.
//   3. Was noch wartet, wird ueber die gelesenen Daten gelegt, damit der Mitarbeiter
//      seinen Eintrag sofort sieht, egal ob er schon beim Server ist.

(function () {
  const SP = 'deliri-spiegel:';
  const WQ = 'deliri-warteschlange';

  const hole = k => { try { return JSON.parse(localStorage.getItem(SP + k)); } catch (e) { return null; } };
  const lege = (k, v) => { try { localStorage.setItem(SP + k, JSON.stringify(v)); } catch (e) {} };
  const schlange = () => { try { return JSON.parse(localStorage.getItem(WQ)) || []; } catch (e) { return []; } };
  const setzeSchlange = q => { try { localStorage.setItem(WQ, JSON.stringify(q)); } catch (e) {} };

  const lokal = id => typeof id === 'string' && id.startsWith('lok-');
  const neueId = () => 'lok-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

  // Ein Fehler, der am Netz liegt, nicht an den Daten
  const netzFehler = e => {
    if (!e) return false;
    if (e.status >= 400 && e.status < 500) return false;
    const t = ((e.message || '') + ' ' + (e.name || '')).toLowerCase();
    return !navigator.onLine || /fetch|network|timeout|abort|offline|connection/.test(t);
  };

  window.offlineHuelle = function (basis) {
    const horcher = new Set();
    const melde = () => horcher.forEach(f => { try { f(); } catch (e) {} });
    let laeuft = false;

    // --- Warteschlange ueber eine gelesene Liste legen -------------------
    function ueberlagern(liste, passt) {
      let r = Array.isArray(liste) ? liste.slice() : [];
      for (const job of schlange()) {
        if (job.art !== 'zeit') continue;
        if (job.op === 'del') { r = r.filter(x => String(x.id) !== String(job.id)); continue; }
        const i = r.findIndex(x => String(x.id) === String(job.row.id));
        if (i >= 0) r[i] = { ...r[i], ...job.row };
        else if (!passt || passt(job.row)) r.push(job.row);
      }
      return r;
    }

    // --- Schreiben einreihen ---------------------------------------------
    function einreihen(e) {
      const q = schlange();
      let row;
      if (e.id) {
        row = { ...e };
        const vorhanden = q.find(j => j.art === 'zeit' && j.op !== 'del' && String(j.row.id) === String(e.id));
        if (vorhanden) { Object.assign(vorhanden.row, e); setzeSchlange(q); melde(); return { ...vorhanden.row }; }
        // Stand aus dem Spiegel dazunehmen, damit die Zeile vollstaendig ist
        const alt = ausSpiegel(e.id);
        row = { ...(alt || {}), ...e };
        q.push({ art: 'zeit', op: 'upd', row, ts: Date.now() });
      } else {
        row = { ...e, id: neueId() };
        q.push({ art: 'zeit', op: 'ins', row, ts: Date.now() });
      }
      setzeSchlange(q); melde();
      return { ...row };
    }

    function ausSpiegel(id) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith(SP + 'zeit')) continue;
        try {
          const d = JSON.parse(localStorage.getItem(k));
          if (Array.isArray(d)) { const t = d.find(x => String(x.id) === String(id)); if (t) return t; }
        } catch (e) {}
      }
      return null;
    }

    // --- Nachsenden --------------------------------------------------------
    async function nachsenden() {
      if (laeuft || !navigator.onLine) return;
      const q = schlange();
      if (!q.length) return;
      laeuft = true; melde();
      const map = {};
      try {
        while (schlange().length) {
          const akt = schlange();
          const job = akt[0];
          try {
            if (job.art !== 'zeit') { akt.shift(); setzeSchlange(akt); continue; }
            if (job.op === 'del') {
              if (!lokal(job.id)) await basis.deleteTime(map[job.id] || job.id);
            } else {
              const row = { ...job.row };
              if (lokal(row.id)) {
                if (map[row.id]) { row.id = map[row.id]; await basis.saveTime(row); }
                else { const alt = row.id; delete row.id; const neu = await basis.saveTime(row); if (neu && neu.id) map[alt] = neu.id; }
              } else {
                await basis.saveTime(row);
              }
            }
            const rest = schlange(); rest.shift(); setzeSchlange(rest); melde();
          } catch (err) {
            if (netzFehler(err)) break;                     // spaeter nochmal
            const rest = schlange();                        // Daten passen nicht: wegnehmen, sonst haengt alles
            const kaputt = rest.shift(); setzeSchlange(rest);
            console.warn('Eintrag konnte nicht gesendet werden', kaputt, err);
            melde();
          }
        }
      } finally { laeuft = false; melde(); }
    }

    addEventListener('online', () => nachsenden());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) nachsenden(); });
    setInterval(() => nachsenden(), 60000);

    // --- Huelle -------------------------------------------------------------
    const h = Object.create(basis);

    h.wartend = () => schlange().length;
    h.sendetGerade = () => laeuft;
    h.onWarteschlange = f => { horcher.add(f); return () => horcher.delete(f); };
    h.jetztSenden = () => nachsenden();

    h.init = async function (onChange) {
      const r = await basis.init(onChange);
      nachsenden();
      return r;
    };

    h.listTime = async function (f) {
      const k = 'zeit:' + (f.profileId || 'alle') + ':' + f.from + ':' + f.to;
      let d;
      try { d = await basis.listTime(f); lege(k, d); }
      catch (e) { if (!netzFehler(e)) throw e; d = hole(k) || []; }
      return ueberlagern(d, r => (!f.profileId || String(r.profile_id) === String(f.profileId)) && r.work_date >= f.from && r.work_date <= f.to)
        .sort((a, b) => (a.work_date || '').localeCompare(b.work_date || '') || (a.start_time || '').localeCompare(b.start_time || ''));
    };

    h.openTime = async function (profileId) {
      const k = 'zeit-offen:' + profileId;
      let d;
      try { d = await basis.openTime(profileId); lege(k, d); }
      catch (e) { if (!netzFehler(e)) throw e; d = hole(k) || []; }
      return ueberlagern(d, r => String(r.profile_id) === String(profileId))
        .filter(r => r.kind === 'arbeit' && (!r.end_time || r.travel_started));
    };

    h.saveTime = async function (e) {
      if (schlange().length || !navigator.onLine) { const r = einreihen(e); nachsenden(); return r; }
      try { const r = await basis.saveTime(e); return r; }
      catch (err) { if (!netzFehler(err)) throw err; const r = einreihen(e); return r; }
    };

    h.deleteTime = async function (id) {
      if (lokal(id)) {
        setzeSchlange(schlange().filter(j => !(j.art === 'zeit' && String(j.row && j.row.id) === String(id))));
        melde(); return;
      }
      if (schlange().length || !navigator.onLine) {
        const q = schlange().filter(j => !(j.art === 'zeit' && j.row && String(j.row.id) === String(id)));
        q.push({ art: 'zeit', op: 'del', id, ts: Date.now() });
        setzeSchlange(q); melde(); nachsenden(); return;
      }
      try { await basis.deleteTime(id); }
      catch (err) {
        if (!netzFehler(err)) throw err;
        const q = schlange(); q.push({ art: 'zeit', op: 'del', id, ts: Date.now() }); setzeSchlange(q); melde();
      }
    };

    // Stammdaten: gespiegelt, damit die Auswahl auch ohne Netz steht
    const spiegeln = (name, schluessel) => {
      const orig = basis[name];
      if (typeof orig !== 'function') return;
      h[name] = async function (...a) {
        const k = schluessel(...a);
        try { const d = await orig.apply(basis, a); lege(k, d); return d; }
        catch (e) { if (!netzFehler(e)) throw e; const c = hole(k); if (c !== null && c !== undefined) return c; throw e; }
      };
    };
    spiegeln('listTowers', () => 'baustellen');
    spiegeln('listProfiles', () => 'personen');
    spiegeln('getSettings', () => 'einstellungen');
    spiegeln('listMonthSignoffs', f => 'monat:' + (f.profileId || 'alle') + ':' + f.month);
    // Offene Maengel muessen am Turm auch ohne Netz sichtbar sein
    spiegeln('listDefects', f => 'maengel:' + ((f && f.towerId) || 'alle') + ':' + ((f && f.status) || 'alle'));

    return h;
  };
})();
