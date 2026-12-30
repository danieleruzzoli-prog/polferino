export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const dataIT = (iso) => (/^\d{4}-\d\d-\d\d$/.test(iso || '') ? iso.split('-').reverse().join('/') : iso || '');

// Accetta 45230, 45.230 (punto = migliaia) e 45.230,5 (virgola = decimali).
// Restituisce null se il testo non è un chilometraggio valido.
export function leggiKm(testo) {
  const t = String(testo ?? '').trim();
  if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d+)?$/.test(t)) return null;
  return Number(t.replace(/\./g, '').replace(',', '.'));
}

export const scriviKm = (n) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, useGrouping: 'always' }).format(n);

// { totale, errore }: totale è null finché i due valori non sono validi.
export function calcolaKm(iniziali, finali) {
  if (!String(iniziali ?? '').trim() || !String(finali ?? '').trim()) return { totale: null, errore: '' };
  const a = leggiKm(iniziali), b = leggiKm(finali);
  if (a === null || b === null) return { totale: null, errore: 'Scrivi solo numeri, per esempio 45230 oppure 45.230' };
  if (b < a) return { totale: null, errore: 'I km finali sono minori di quelli iniziali' };
  return { totale: Math.round((b - a) * 10) / 10, errore: '' };
}

const minuti = (hhmm) => {
  const m = /^(\d\d):(\d\d)$/.exec(hhmm || '');
  return m ? +m[1] * 60 + +m[2] : null;
};

// Minuti fra l'arrivo di un treno e la partenza del successivo, ritardi inclusi.
// La mezzanotte è gestita sugli orari previsti: 23:50 -> 00:15 vale 25 minuti.
export function margine(arrivo, ritArrivo, partenza, ritPartenza) {
  const a = minuti(arrivo), p = minuti(partenza);
  if (a === null || p === null) return null;
  let d = p - a;
  if (d < -720) d += 1440;
  if (d > 720) d -= 1440;
  return d + (ritPartenza || 0) - (ritArrivo || 0);
}
