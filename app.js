import { esc, dataIT, calcolaKm, scriviKm, margine } from './util.js';
import { certificato } from './cert.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- Dati ----------
const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const LOCALITA = ['Minturno', 'Formia', 'Itri', 'Fondi', 'Monte San Biagio', 'Priverno', 'Sezze', 'Latina', 'Cisterna di Latina'];

const AUTO = Object.fromEntries(('sottoscritto periodo mese missione_a tipo_macchina targa km_iniziali km_finali itin1_da itin1_a itin2_da itin2_a ' +
  'partito_da partito_il partito_ore arrivo1_a arrivo1_il arrivo1_ore ripartito_da ripartito_il ripartito_ore arrivo2_a arrivo2_il arrivo2_ore')
  .split(' ').map((k) => [k, '']));
AUTO.km_nel_doc = true;
const SCORTA = { treno: '', data: '', da: '', a: '', inizio: '', fine: '', note: '', treni: [] };
const IMPOSTAZIONI = { tema: '', mappa: '', mezzi: [], localita: [] };

const clona = (o) => JSON.parse(JSON.stringify(o));
function leggi(nome, base) {
  try { return { ...clona(base), ...JSON.parse(localStorage.getItem('polferino.' + nome) || '{}') }; } catch { return clona(base); }
}
function salva(nome, dati) {
  try { localStorage.setItem('polferino.' + nome, JSON.stringify(dati)); } catch { toast('Attenzione: i dati non vengono salvati. Libera spazio sul telefono.'); }
}
let auto = leggi('auto', AUTO), scorta = leggi('scorta', SCORTA), imp = leggi('impostazioni', IMPOSTAZIONI);

// ---------- Messaggi ----------
let timerToast;
function toast(testo, annulla) {
  const t = $('#toast'), b = $('button', t);
  $('span', t).textContent = testo;
  b.hidden = !annulla;
  b.onclick = () => { t.hidden = true; annulla(); };
  t.hidden = false;
  clearTimeout(timerToast);
  timerToast = setTimeout(() => { t.hidden = true; }, annulla ? 8000 : 3500);
}
function chiedi(titolo, testo, campo = false) {
  const d = $('#dlg'), i = $('input', d);
  $('h2', d).textContent = titolo;
  $('p', d).textContent = testo;
  i.hidden = !campo;
  i.value = '';
  d.returnValue = 'no';
  d.showModal();
  if (campo) i.focus();
  // Invio nel campo deve confermare, non premere il primo pulsante (Annulla).
  i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); d.close('si'); } };
  return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'si' && (campo ? i.value.trim() : true)), { once: true }));
}

// ---------- Orari ----------
const TAPPE = [
  ['Partenza', 'partito', 'da'], ['Arrivo', 'arrivo1', 'a'],
  ['Ripartenza', 'ripartito', 'da'], ['Arrivo finale', 'arrivo2', 'a'],
];
const LUOGO_DA = { itin1_da: 'partito_da', itin1_a: 'arrivo1_a', itin2_da: 'ripartito_da', itin2_a: 'arrivo2_a' };
$('#orari').innerHTML = TAPPE.map(([nome, k, p]) => `
  <div class="card"><div class="testa"><h2>${nome}</h2><button type="button" class="btn leggero" data-adesso="${k}" aria-label="Adesso: ${nome}">Adesso</button></div>
  <label>Località<select data-f="${k}_${p}" data-elenco="localita"></select></label>
  <div class="due"><label>Data<input type="date" data-f="${k}_il"></label><label>Ore<input type="time" data-f="${k}_ore"></label></div></div>`).join('');

// ---------- Campi ----------
function opzioni(sel, valore) {
  const voci = sel.dataset.elenco === 'mesi' ? MESI : [...LOCALITA, ...imp.localita];
  const tutte = valore && !voci.includes(valore) ? [...voci, valore] : voci;
  sel.innerHTML = '<option value="">Scegli…</option>' + tutte.map((v) => `<option>${esc(v)}</option>`).join('') +
    (sel.dataset.elenco === 'localita' ? '<option value="+">Altra località…</option>' : '');
  sel.value = valore;
}
function riempi() {
  for (const el of $$('[data-f],[data-s]')) {
    const v = (el.dataset.f ? auto[el.dataset.f] : scorta[el.dataset.s]) || '';
    if (el.dataset.elenco) opzioni(el, v); else el.value = v;
  }
  $('#km-doc').checked = auto.km_nel_doc;
  mostraKm(); mostraMezzi(); mostraTreni(); mostraImpostazioni();
}
function imposta(k, v) {
  const prima = auto[k];
  auto[k] = v;
  // La località degli orari segue l'itinerario finché non viene cambiata a mano.
  const l = LUOGO_DA[k];
  if (l && (!auto[l] || auto[l] === prima)) auto[l] = v;
}
// "Annulla" ripristina una copia intera: dopo una nuova modifica non deve più comparire.
const chiudiToast = () => { $('#toast').hidden = true; };
document.addEventListener('input', chiudiToast);
$$('.tabs,.avanti,#passi').forEach((n) => n.addEventListener('click', chiudiToast));
document.addEventListener('input', async (e) => {
  const el = e.target, k = el.dataset.f, s = el.dataset.s;
  if (!k && !s) return;
  let v = el.value;
  if (v === '+') {
    const attuale = k ? auto[k] : scorta[s];
    el.value = attuale;
    v = await chiedi('Altra località', 'Resterà nell\'elenco per le prossime volte.', true);
    if (!v) return;
    if (![...LOCALITA, ...imp.localita].includes(v)) { imp.localita.push(v); salva('impostazioni', imp); }
    if (k) imposta(k, v); else scorta[s] = v;
    riempi();
  } else if (k) {
    if (k === 'targa') { const p = el.selectionStart; el.value = v = v.toUpperCase(); el.setSelectionRange(p, p); }
    imposta(k, v);
    if (LUOGO_DA[k]) { const l = $(`[data-f="${LUOGO_DA[k]}"]`); opzioni(l, auto[LUOGO_DA[k]]); }
    if (k.startsWith('km_')) mostraKm();
    if (k === 'targa' || k === 'tipo_macchina') mostraMezzi();
  } else scorta[s] = v;
  salva(k ? 'auto' : 'scorta', k ? auto : scorta);
});

const adesso = () => {
  const d = new Date(), z = (n) => String(n).padStart(2, '0');
  return { data: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, ora: `${z(d.getHours())}:${z(d.getMinutes())}`, mese: MESI[d.getMonth()] };
};
$('#orari').addEventListener('click', (e) => {
  const k = e.target.dataset.adesso;
  if (!k) return;
  const prima = clona(auto), a = adesso();
  auto[k + '_il'] = a.data; auto[k + '_ore'] = a.ora;
  if (!auto.mese) auto.mese = a.mese;
  salva('auto', auto); riempi();
  toast(`Inserite le ${a.ora} di oggi`, () => { auto = prima; salva('auto', auto); riempi(); });
});
$('#inverti').onclick = () => {
  if (!auto.itin1_da && !auto.itin1_a) return toast('Prima scegli l\'andata');
  imposta('itin2_da', auto.itin1_a); imposta('itin2_a', auto.itin1_da);
  salva('auto', auto); riempi();
};

// ---------- Mezzo e km ----------
function mostraKm() {
  const { totale, errore } = calcolaKm(auto.km_iniziali, auto.km_finali), el = $('#km-esito');
  el.classList.toggle('err', !!errore);
  el.textContent = errore || (totale === null ? '' : `Totale: ${scriviKm(totale)} km`);
}
const stessoMezzo = (m) => m.tipo === auto.tipo_macchina.trim() && m.targa === auto.targa.trim();
function mostraMezzi() {
  $('#mezzi').innerHTML = imp.mezzi.map((m, i) => `<button type="button" data-mezzo="${i}" aria-pressed="${stessoMezzo(m)}">${esc(m.tipo)} ${esc(m.targa)}</button>`).join('');
  $('#salva-mezzo').hidden = !auto.targa.trim() || imp.mezzi.some(stessoMezzo);
}
$('#mezzi').onclick = (e) => {
  const m = imp.mezzi[e.target.dataset.mezzo];
  if (!m) return;
  auto.tipo_macchina = m.tipo; auto.targa = m.targa;
  salva('auto', auto); riempi();
};
$('#salva-mezzo').onclick = () => {
  imp.mezzi.push({ tipo: auto.tipo_macchina.trim(), targa: auto.targa.trim() });
  salva('impostazioni', imp); riempi();
};

// ---------- Riepilogo ----------
const NOMI = {
  sottoscritto: ['Il sottoscritto', 1], periodo: ['PERID', 1], mese: ['Mese', 1], missione_a: ['Missione a', 1], tipo_macchina: ['Tipo di mezzo', 1], targa: ['Targa', 1],
  km_iniziali: ['Km iniziali', 1], km_finali: ['Km finali', 1], itin1_da: ['Andata, da', 2], itin1_a: ['Andata, a', 2], itin2_da: ['Ritorno, da', 2], itin2_a: ['Ritorno, a', 2],
};
for (const [nome, k, p] of TAPPE) Object.assign(NOMI, { [`${k}_${p}`]: [`${nome}, località`, 3], [`${k}_il`]: [`${nome}, data`, 3], [`${k}_ore`]: [`${nome}, ore`, 3] });

function incongruenze() {
  const out = [], { errore } = calcolaKm(auto.km_iniziali, auto.km_finali);
  if (errore) out.push([errore, 1]);
  let prec = null;
  for (const [nome, k] of TAPPE) {
    if (!auto[k + '_il'] || !auto[k + '_ore']) continue;
    const t = `${auto[k + '_il']}T${auto[k + '_ore']}`;
    if (prec && t < prec.t) out.push([`${nome}: orario precedente a "${prec.nome}"`, 3]);
    prec = { t, nome };
  }
  const m = auto.partito_il && MESI[+auto.partito_il.slice(5, 7) - 1];
  if (m && auto.mese && m !== auto.mese) out.push([`Il mese è ${auto.mese}, ma la partenza è in ${m}`, 1]);
  return out;
}
const rigaKm = () => {
  const { totale } = calcolaKm(auto.km_iniziali, auto.km_finali);
  return totale === null ? '' : `Km iniziali ${auto.km_iniziali.trim()} - Km finali ${auto.km_finali.trim()} - Km totali ${scriviKm(totale)}`;
};
const quando = (k) => [dataIT(auto[k + '_il']), auto[k + '_ore']].filter(Boolean).join(' ore ');

function mostraRiepilogo() {
  const manca = Object.entries(NOMI).filter(([k]) => !String(auto[k]).trim()).map(([, v]) => v);
  const link = (l) => l.map(([t, p]) => `<a href="#auto/${p}">${esc(t)}</a>`).join('');
  const perPasso = [1, 2, 3].map((p) => [manca.filter((m) => m[1] === p).map((m) => m[0]), p]).filter(([l]) => l.length).map(([l, p]) => [l.join(' · '), p]);
  const err = incongruenze();
  $('#controlli').innerHTML = (err.length ? `<div class="avviso err"><h2>Da correggere</h2>${link(err)}</div>` : '') +
    (manca.length ? `<div class="avviso"><h2>${manca.length === 1 ? 'Manca 1 campo' : `Mancano ${manca.length} campi`}</h2>${link(perPasso)}</div>` : '');
  const { totale } = calcolaKm(auto.km_iniziali, auto.km_finali);
  const righe = [
    ['Operatore', auto.sottoscritto], ['Mezzo', `${auto.tipo_macchina} ${auto.targa}`.trim()], ['Km totali', totale === null ? '' : scriviKm(totale)],
    ['Andata', [auto.itin1_da, auto.itin1_a].filter(Boolean).join(' → ')], ['Ritorno', [auto.itin2_da, auto.itin2_a].filter(Boolean).join(' → ')],
    ...TAPPE.map(([n, k]) => [n, quando(k)]),
  ];
  $('#riepilogo').innerHTML = `<h2>Riepilogo</h2><dl>${righe.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b) || '–'}</dd></div>`).join('')}</dl>`;
  $('#cert').innerHTML = certificato(auto, rigaKm());
}
$('#km-doc').onchange = (e) => { auto.km_nel_doc = e.target.checked; salva('auto', auto); mostraRiepilogo(); };

const PUNTI = '........';
function testoAuto() {
  const v = (k) => String(auto[k]).trim() || PUNTI;
  const tappa = (nome, k, p) => `${nome} ${v(`${k}_${p}`)} il ${dataIT(auto[k + '_il']) || PUNTI} alle ore ${v(k + '_ore')}`;
  return ['SERVIZIO DI PATTUGLIA AUTOMONTATA', `PERID: ${v('periodo')}`, `Mese: ${v('mese')}`, '',
    `Itinerario: da ${v('itin1_da')} a ${v('itin1_a')}`, `            da ${v('itin2_da')} a ${v('itin2_a')}`, '',
    `Mezzo: ${v('tipo_macchina')}, targa ${v('targa')}`, rigaKm() || `Km iniziali ${v('km_iniziali')} - Km finali ${v('km_finali')}`, '',
    `Il sottoscritto ${v('sottoscritto')}, in missione a ${v('missione_a')}`,
    tappa('Partito da', 'partito', 'da'), tappa('Arrivo a', 'arrivo1', 'a'), tappa('Ripartito da', 'ripartito', 'da'), tappa('Arrivo a', 'arrivo2', 'a')].join('\n');
}
async function copia(testo) {
  try { await navigator.clipboard.writeText(testo); toast('Testo copiato'); } catch { toast('Copia non riuscita'); }
}
async function condividi(title, text) {
  if (!navigator.share) return copia(text);
  try { await navigator.share({ title, text }); } catch (e) { if (e.name !== 'AbortError') copia(text); }
}
$('#copia').onclick = () => copia(testoAuto());
$('#condividi').onclick = () => condividi('Pattuglia automontata', testoAuto());

$('#pdf').onclick = () => {
  $('#stampa')?.remove();
  const s = document.createElement('div');
  s.id = 'stampa';
  s.innerHTML = `<div class="cert">${certificato(auto, rigaKm())}</div>`;
  document.body.append(s);
  const titolo = document.title;
  document.title = nomeFile(); // diventa il nome proposto per il PDF
  window.addEventListener('afterprint', () => { document.title = titolo; }, { once: true });
  window.print();
};
const nomeFile = () => `Pattuglia_Automontata_${auto.partito_il || auto.mese || 'servizio'}`;

$('#word').onclick = () => {
  const box = document.createElement('div');
  box.innerHTML = certificato(auto, rigaKm());
  const stile = (sel, css) => $$(sel, box).forEach((e) => { e.style.cssText += css; });
  const tabella = (bordo) => {
    const t = document.createElement('table');
    t.setAttribute('border', bordo); t.setAttribute('width', '100%'); t.setAttribute('cellspacing', 0); t.setAttribute('cellpadding', 4);
    t.style.cssText = 'width:100%;border-collapse:collapse';
    return t;
  };
  // Word ignora molte classi CSS: servono attributi e stili scritti su ogni elemento.
  $('div', box).classList.remove('border');
  for (const t of $$('table', box)) { t.setAttribute('border', 1); t.setAttribute('width', '100%'); t.setAttribute('cellspacing', 0); t.style.cssText = 'width:100%;border-collapse:collapse'; }
  stile('td,th', 'border:1px solid #000;vertical-align:top;padding:3pt;');
  stile('.text-center', 'text-align:center;'); stile('.text-right', 'text-align:right;');
  stile('.font-bold', 'font-weight:bold;'); stile('.underline', 'text-decoration:underline;');
  stile('p', 'margin:2pt 0;'); stile('h2', 'font-size:12pt;margin:4pt 0;'); stile('.mt-5,.mt-6', 'margin-top:12pt;');
  stile('span.border-b', 'text-decoration:underline;');
  // Righe affiancate (flex e grid) e riquadri diventano tabelle.
  for (const el of $$('.flex, .grid', box).reverse()) {
    const t = tabella(0), r = t.insertRow();
    for (const f of [...el.children]) { const c = r.insertCell(); c.style.cssText = f.style.cssText; c.append(...f.childNodes); }
    el.replaceWith(t);
  }
  for (const el of $$('div.border', box).reverse()) {
    const t = tabella(1), c = t.insertRow().insertCell();
    c.style.cssText = 'border:1px solid #000;padding:4pt';
    c.append(...el.childNodes);
    const sp = document.createElement('p');
    sp.style.cssText = 'margin:0;font-size:3pt'; sp.innerHTML = '&nbsp;';
    el.replaceWith(t, sp);
  }
  // Senza un paragrafo esplicito Word e LibreOffice aggiungono spazio sotto ogni cella.
  for (const c of $$('td,th', box)) {
    if ($('p,div,table', c)) continue;
    const p = document.createElement('p');
    p.append(...c.childNodes); c.append(p);
    p.style.cssText = `margin:0;text-align:${c.style.textAlign || 'left'}`;
  }
  $$('p,div,h2', box).forEach((e) => { e.style.textAlign ||= e.closest('[style*="text-align"]')?.style.textAlign || 'left'; });
  const css = "@page{size:21cm 29.7cm;margin:1cm}body,td,th,p,div{font-family:'Times New Roman',serif;font-size:9pt}";
  const url = URL.createObjectURL(new Blob(['\ufeff', `<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>${css}</style></head><body>${box.innerHTML}</body></html>`], { type: 'application/msword' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nomeFile() + '.doc' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  toast('File Word scaricato');
};

// ---------- Scorta ----------
function mostraTreni() {
  $('#treni').innerHTML = scorta.treni.map((t, i) => {
    const pross = scorta.treni[i + 1];
    let c = '';
    if (pross) {
      const m = margine(t.arrivo, t.ritardo, pross.partenza, pross.ritardo);
      const [cl, tx] = m === null ? ['', `Per la coincidenza servono l'arrivo del ${t.numero} e la partenza del ${pross.numero}`]
        : m < 0 ? ['persa', `Coincidenza persa per ${-m} min`] : m <= 5 ? ['stretta', `Coincidenza stretta: ${m} min`] : ['', `Coincidenza: ${m} min di margine`];
      c = `<div class="coinc ${cl}">${esc(tx)}</div>`;
    }
    return `<div class="treno"><div class="riga"><strong class="mono">${esc(t.numero)}</strong><span class="rit">${t.ritardo ? `+${+t.ritardo} min` : 'In orario'}</span></div>
      <small>${esc([t.partenza && `Parte ${t.partenza}`, t.arrivo && `Arriva ${t.arrivo}`, t.agg && `ritardo inserito alle ${t.agg}`].filter(Boolean).join(' · '))}</small>
      <div class="riga"><span><button type="button" class="btn" data-t="${i}" data-r="-5" aria-label="Togli 5 minuti di ritardo al ${esc(t.numero)}">−5</button> <button type="button" class="btn" data-t="${i}" data-r="1" aria-label="Aggiungi 1 minuto di ritardo al ${esc(t.numero)}">+1</button> <button type="button" class="btn" data-t="${i}" data-r="5" aria-label="Aggiungi 5 minuti di ritardo al ${esc(t.numero)}">+5</button></span>
      <button type="button" class="btn pericolo" data-t="${i}" data-r="x" aria-label="Togli il treno ${esc(t.numero)}">Togli</button></div></div>${c}`;
  }).join('');
}
$('#treni').onclick = (e) => {
  const { t, r } = e.target.dataset;
  if (r === undefined) return;
  if (r === 'x') {
    const prima = clona(scorta);
    scorta.treni.splice(t, 1);
    toast('Treno tolto', () => { scorta = prima; salva('scorta', scorta); riempi(); });
  } else {
    const tr = scorta.treni[t];
    tr.ritardo = Math.max(0, tr.ritardo + Number(r));
    tr.agg = adesso().ora;
  }
  salva('scorta', scorta); mostraTreni();
};
$('#nuovo-treno').onsubmit = (e) => {
  e.preventDefault();
  const numero = $('#t-num').value.replace(/\D/g, '');
  if (!numero) return toast('Scrivi il numero del treno');
  if (scorta.treni.some((t) => t.numero === numero)) return toast(`Il ${numero} è già in elenco`);
  scorta.treni.push({ numero, partenza: $('#t-par').value, arrivo: $('#t-arr').value, ritardo: 0, agg: '' });
  salva('scorta', scorta); e.target.reset(); mostraTreni();
};
$('#condividi-scorta').onclick = () => condividi('Scorta treni', ['SERVIZIO SCORTA TRENI', `Treno: ${scorta.treno || PUNTI}`, `Data: ${dataIT(scorta.data) || PUNTI}`,
  `Tratta: da ${scorta.da || PUNTI} a ${scorta.a || PUNTI}`, `Orario: ${scorta.inizio || PUNTI} - ${scorta.fine || PUNTI}`, scorta.note && `Note: ${scorta.note}`].filter(Boolean).join('\n'));

// ---------- Impostazioni ----------
const mappaValida = () => /^https:\/\/\S+$/.test(imp.mappa);
function mostraImpostazioni() {
  $('#tema').value = imp.tema;
  $('#mappa').value = imp.mappa;
  $('#btn-mappa').hidden = !mappaValida();
  if (mappaValida()) $('#btn-mappa').href = imp.mappa;
  const elenco = (l, tipo, vuoto) => l.map((v, i) => `<div class="voce"><span>${esc(v)}</span><button type="button" class="btn" data-togli="${tipo}" data-i="${i}" aria-label="Togli ${esc(v)}">Togli</button></div>`).join('') || `<p class="nota">${vuoto}</p>`;
  $('#elenco-mezzi').innerHTML = elenco(imp.mezzi.map((m) => `${m.tipo} ${m.targa}`), 'mezzi', 'Nessuno. Scrivi tipo e targa nel modulo e premi "Ricorda questo mezzo".');
  $('#elenco-localita').innerHTML = elenco(imp.localita, 'localita', 'Nessuna. Scegli "Altra località…" in un elenco.');
}
$('#tema').onchange = (e) => {
  imp.tema = e.target.value;
  if (imp.tema) document.documentElement.dataset.tema = imp.tema; else delete document.documentElement.dataset.tema;
  salva('impostazioni', imp);
};
$('#mappa').onchange = (e) => {
  imp.mappa = e.target.value.trim();
  salva('impostazioni', imp); mostraImpostazioni();
  if (imp.mappa && !mappaValida()) toast('Il link deve iniziare con https://');
};
$('[data-vista=altro]').addEventListener('click', (e) => {
  const { togli, i } = e.target.dataset;
  if (!togli) return;
  imp[togli].splice(i, 1);
  salva('impostazioni', imp); riempi();
});
$('#cancella-tutto').onclick = async () => {
  if (!await chiedi('Cancellare tutto?', 'Elimina moduli, treni, mezzi, località e link da questo telefono. Non si può annullare.')) return;
  for (const n of ['auto', 'scorta', 'impostazioni']) localStorage.removeItem('polferino.' + n);
  auto = clona(AUTO); scorta = clona(SCORTA); imp = clona(IMPOSTAZIONI);
  delete document.documentElement.dataset.tema;
  riempi(); toast('Dati cancellati');
};
$('#btn-nuovo').onclick = async () => {
  if (vista().startsWith('auto')) {
    if (!await chiedi('Nuovo servizio?', 'Svuota il modulo Automontata. Restano operatore, PERID e mezzo.')) return;
    const prima = auto;
    const { sottoscritto, periodo, tipo_macchina, targa, km_nel_doc } = auto;
    auto = { ...clona(AUTO), sottoscritto, periodo, tipo_macchina, targa, km_nel_doc };
    salva('auto', auto); riempi(); location.hash = '#auto/1';
    toast('Modulo svuotato', () => { auto = prima; salva('auto', auto); riempi(); vai(); });
  } else {
    if (!await chiedi('Nuova scorta?', 'Svuota i dati della scorta e l\'elenco dei treni.')) return;
    const prima = scorta;
    scorta = clona(SCORTA); salva('scorta', scorta); riempi();
    toast('Scorta svuotata', () => { scorta = prima; salva('scorta', scorta); riempi(); });
  }
};

// ---------- Navigazione (il tasto Indietro di Android funziona) ----------
const PASSI = ['Mezzo', 'Itinerario', 'Orari', 'Riepilogo'];
$('#passi').innerHTML = PASSI.map((p, i) => `<a href="#auto/${i + 1}">${p}</a>`).join('');
function vista() {
  const h = location.hash.slice(1);
  return $(`[data-vista="${CSS.escape(h)}"]`) ? h : 'auto/1';
}
function vai() {
  const v = vista(), [sez, passo] = v.split('/');
  $$('[data-vista]').forEach((s) => { s.hidden = s.dataset.vista !== v; });
  $$('[data-tab]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.tab === sez));
  $$('#passi a').forEach((a, i) => a.toggleAttribute('aria-current', i + 1 === +passo));
  $('#passi').hidden = $('#avanti-bar').hidden = sez !== 'auto';
  $('#indietro').disabled = passo === '1';
  $('#indietro').style.visibility = passo === '1' ? 'hidden' : '';
  $('#avanti').style.visibility = passo === '4' ? 'hidden' : '';
  $('#avanti').textContent = passo === '3' ? 'Vai al riepilogo' : 'Avanti';
  $('#btn-nuovo').hidden = sez === 'altro';
  $('#titolo').textContent = { auto: 'Automontata', scorta: 'Scorta treni', altro: 'Impostazioni' }[sez];
  if (v === 'auto/4') mostraRiepilogo();
  scrollTo(0, 0);
}
$('#avanti').onclick = () => { location.hash = `#auto/${+vista().split('/')[1] + 1}`; };
$('#indietro').onclick = () => { location.hash = `#auto/${+vista().split('/')[1] - 1}`; };
addEventListener('hashchange', vai);

// ---------- Tastiera, installazione, uso senza rete ----------
if (window.visualViewport) {
  const base = () => visualViewport.height < screen.height * 0.62 && !!document.activeElement?.matches('input,textarea');
  visualViewport.addEventListener('resize', () => document.body.classList.toggle('tastiera', base()));
}
let invito;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invito = e; $('#card-installa').hidden = false; });
addEventListener('appinstalled', () => { $('#card-installa').hidden = true; });
$('#installa').onclick = () => invito?.prompt();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Uso senza rete non attivo:', e));
navigator.storage?.persist?.();

riempi();
vai();
