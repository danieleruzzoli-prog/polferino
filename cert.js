// Modello del "Certificato dei viaggi e servizi isolati" (ripreso dall'app originale).
import { esc, dataIT as formatDateIT } from './util.js';

const docVal = (val, w = 'min-w-[90px]') => {
  const v = String(val ?? '').trim();
  return v
    ? `<span class="inline-block ${w} border-b border-black font-sans font-bold text-black px-1 text-center">${esc(v)}</span>`
    : `<span class="inline-block ${w} border-b border-dotted border-black">&nbsp;</span>`;
};

export function certificato(d, km) {
  const mezzoCompleto = [d.tipo_macchina, d.targa ? `Tg. ${d.targa}` : ''].filter(Boolean).join(' - ');
  return `
                <div class="border border-black p-4 bg-white">
                    <!-- Intestazione superiore -->
                    <div class="flex justify-between items-start mb-2">
                        <div class="font-bold text-xs">PERID ${docVal(d.periodo, 'min-w-[140px]')}</div>
                    </div>

                    <div class="text-center my-2">
                        <h2 class="text-sm font-bold tracking-[0.22em] uppercase">CERTIFICATO DEI VIAGGI E SERVIZI ISOLATI</h2>
                        <p class="mt-1.5 text-xs">
                            compiuti nel mese di ${docVal(d.mese, 'min-w-[130px]')} &nbsp;&nbsp;&nbsp; dal ${docVal(d.sottoscritto, 'min-w-[200px]')}
                        </p>
                    </div>

                    <div class="border border-black p-2 my-2">
                        <div class="text-[10px] font-bold uppercase">MOTIVO DEL SERVIZIO ED ESTREMI DELLA RELATIVA ORDINANZA</div>
                        <div class="text-xs font-bold mt-0.5">Pattuglia automontata</div>
                    </div>

                    <!-- Tabella Itinerario, Mezzo e Spese (fedele al modello .docx) -->
                    <table class="w-full border-collapse border border-black text-[11px] my-2">
                        <thead>
                            <tr class="font-bold text-center bg-slate-50">
                                <th colspan="2" class="border border-black p-1">ITINERARIO PERCORSO</th>
                                <th class="border border-black p-1 w-[24%]">Mezzo di trasporto</th>
                                <th colspan="2" class="border border-black p-1">SPESE TRASPORTO</th>
                                <th colspan="2" class="border border-black p-1">SPESE TRASP. BAGAGLIO</th>
                                <th class="border border-black p-1 w-[10%]">TOTALE</th>
                            </tr>
                            <tr class="text-[10px] text-center">
                                <th class="border border-black p-1 w-[17%]">da</th>
                                <th class="border border-black p-1 w-[17%]">A</th>
                                <th class="border border-black p-1">Tipo e Targa</th>
                                <th class="border border-black p-1 w-[6%]">Cl.</th>
                                <th class="border border-black p-1 w-[8%]">Importo</th>
                                <th class="border border-black p-1 w-[6%]">Kg.</th>
                                <th class="border border-black p-1 w-[8%]">Importo</th>
                                <th class="border border-black p-1"></th>
                            </tr>
                        </thead>
                        <tbody>
                            <!-- Riga 1 Itinerario -->
                            <tr>
                                <td class="border border-black p-1.5 font-sans font-bold">${esc(d.itin1_da || '')}</td>
                                <td class="border border-black p-1.5 font-sans font-bold">${esc(d.itin1_a || '')}</td>
                                <td class="border border-black p-1.5 font-sans font-bold text-center">${esc(mezzoCompleto)}</td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                            </tr>
                            <!-- Riga 2 Itinerario -->
                            <tr>
                                <td class="border border-black p-1.5 font-sans font-bold">${esc(d.itin2_da || '')}</td>
                                <td class="border border-black p-1.5 font-sans font-bold">${esc(d.itin2_a || '')}</td>
                                <td class="border border-black p-1.5 font-sans font-bold text-center">${esc(mezzoCompleto)}</td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                            </tr>
                            <!-- Righe vuote come da modello originale -->
                            <tr>
                                <td class="border border-black p-1 text-center">“</td>
                                <td class="border border-black p-1 text-center">“</td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                            </tr>
                            <tr>
                                <td class="border border-black p-1 text-center">“</td>
                                <td class="border border-black p-1 text-center">“</td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                            </tr>
                            <tr class="font-bold">
                                <td colspan="2" class="border border-black p-1">Totali €</td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                                <td class="border border-black p-1"></td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- Sezione Liquidazione Indennità -->
                    <div class="border border-black p-2 my-2 text-[10.5px] space-y-1">
                        <div class="font-bold underline">LIQUIDAZIONE INDENNITA’ — INDENNITA’ TRASFERTA</div>
                        <div class="grid grid-cols-2 gap-1">
                            <div>a) N. _______ giorni a € ________ &nbsp; € _________</div>
                            <div>b) N. _______ giorni a € ________ &nbsp; € _________</div>
                        </div>
                        <div>Indennità supplementare sul costo del biglietto …………………………………………… € _____________</div>
                        <div>
                            Indennità chilometrica di € ………. A Km. per i viaggi compiuti per via ordinaria e con mezzo fornito dall’Amministrazione 
                            Km. ………….………….. € _____________
                        </div>
                        <div class="flex justify-between pt-1 font-bold">
                            <span>Somma non soggetta a ritenute € __________</span>
                            <span>Somma netta da pagare € _____________</span>
                        </div>
                    </div>

                    <!-- Eventuali annotazioni -->
                    <div class="border border-black p-2 my-2 text-[10px]">
                        <span class="font-bold">EVENTUALI ANNOTAZIONI:</span> Note: Attestazione Cancelleria Tribunale / Attestazione fruizione pasti e pernottamento a carico Amministrazione / Attestazione del periodo del congedo ordinario e/o straordinario fruito durante la missione.${d.km_nel_doc && km ? `<div class="mt-1 font-sans font-bold">${esc(km)}</div>` : ''}
                    </div>

                    <!-- Dichiarazione D.P.R. 445/2000 -->
                    <div class="border border-black p-2.5 my-2 text-[11px] leading-relaxed">
                        <div class="font-bold underline mb-1">DICHIARAZIONE</div>
                        <p>
                            Il sottoscritto ${docVal(d.sottoscritto, 'min-w-[210px]')} della Polizia di Stato, comandato in missione a 
                            ${docVal(d.missione_a, 'min-w-[150px]')} per <strong>pattuglia automontata</strong>
                        </p>
                        <p class="text-center font-bold my-1">DICHIARA</p>
                        <p class="text-[10.5px]">
                            Sotto la propria responsabilità e consapevole delle sanzioni penali richiamate dall’art.76 del D.P.R. del 28/12/2000 n.445, in caso di dichiarazioni mendaci di essere:
                        </p>

                        <!-- Tabella Orari Partenza / Arrivo / Ripartenza / Arrivo -->
                        <table class="w-full border-collapse border border-black text-[11px] mt-2">
                            <tbody>
                                <tr>
                                    <td class="border border-black p-2 w-1/2">
                                        <strong>PARTITO DA</strong> ${docVal(d.partito_da, 'min-w-[140px]')}<br>
                                        <span class="inline-block mt-1">
                                            Il ${docVal(d.partito_il ? formatDateIT(d.partito_il) : '', 'min-w-[90px]')} 
                                            alle ore ${docVal(d.partito_ore, 'min-w-[55px]')}
                                        </span>
                                    </td>
                                    <td class="border border-black p-2 w-1/2">
                                        <strong>ARRIVO A</strong> ${docVal(d.arrivo1_a, 'min-w-[145px]')}<br>
                                        <span class="inline-block mt-1">
                                            Il ${docVal(d.arrivo1_il ? formatDateIT(d.arrivo1_il) : '', 'min-w-[90px]')} 
                                            alle ore ${docVal(d.arrivo1_ore, 'min-w-[55px]')}
                                        </span>
                                    </td>
                                </tr>
                                <tr>
                                    <td class="border border-black p-2 w-1/2">
                                        <strong>RIPARTITO DA</strong> ${docVal(d.ripartito_da, 'min-w-[130px]')}<br>
                                        <span class="inline-block mt-1">
                                            Il ${docVal(d.ripartito_il ? formatDateIT(d.ripartito_il) : '', 'min-w-[90px]')} 
                                            alle ore ${docVal(d.ripartito_ore, 'min-w-[55px]')}
                                        </span>
                                    </td>
                                    <td class="border border-black p-2 w-1/2">
                                        <strong>ARRIVO A</strong> ${docVal(d.arrivo2_a, 'min-w-[145px]')}<br>
                                        <span class="inline-block mt-1">
                                            Il ${docVal(d.arrivo2_il ? formatDateIT(d.arrivo2_il) : '', 'min-w-[90px]')} 
                                            alle ore ${docVal(d.arrivo2_ore, 'min-w-[55px]')}
                                        </span>
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                        <div class="mt-6 text-right pr-4">
                            <p class="font-bold text-[10.5px]">FIRMA DELL’INTERESSATO</p>
                            <p class="mt-5">………………………………………………………</p>
                        </div>
                    </div>

                    <!-- Attestazione finale del Dirigente -->
                    <div class="border border-black p-2.5 mt-2 text-[10.5px]">
                        <p>
                            Si attesta che i servizi di cui al presente certificato di missione sono stati regolarmente autorizzati ed eseguiti e che la dichiarazione resa dal dipendente trova riscontro negli atti di Ufficio.
                        </p>
                        <div class="flex justify-between items-end mt-5">
                            <div>________________________, lì _________________.</div>
                            <div class="text-center">
                                <div class="font-bold">IL DIRIGENTE</div>
                                <div class="mt-4">_____________________________</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
}
