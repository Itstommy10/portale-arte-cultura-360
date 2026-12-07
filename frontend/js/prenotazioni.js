// Script per la pagina "Le mie prenotazioni" (mie-prenotazioni.html)
let miePrenotazioni = [];
const PER_PAGINA_MIE = 6;
let paginaMie = 1;
let ordinaMie = { col: 'data_ora', dir: -1 };
const filtriMie = { titolo: [], stato: [] };

// Stampa una ricevuta pulita in stile fattura in una finestra dedicata
function stampaRicevutaFattura(p) {
    const prezzoUnit = Number(p.prezzo || 0);
    const totale = prezzoUnit * Number(p.numero_persone || 1);
    const dataEvento = new Date(p.data_ora).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const dataEmissione = new Date().toLocaleDateString('it-IT');
    const codice = 'RIC-' + new Date().getFullYear() + '-' + String(p.id).padStart(4, '0');
    const statoTesto = p.stato === 'confermata' ? 'CONFERMATA / PAGATA' : 'ANNULLATA / RIMBORSATA';

    const html = `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><title>Ricevuta ${codice}</title>
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #222; margin: 36px; font-size: 14px; }
        .top { display: flex; justify-content: space-between; border-bottom: 2px solid #2c5282; padding-bottom: 14px; margin-bottom: 24px; }
        .brand h1 { margin: 0; font-size: 20px; color: #2c5282; }
        .brand p, .meta p { margin: 3px 0; color: #555; font-size: 12px; }
        .meta { text-align: right; }
        .box { background: #f8f9fa; border: 1px solid #ddd; padding: 12px 16px; margin-bottom: 20px; border-radius: 4px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 10px 12px; text-align: left; }
        th { background: #f0f4f8; font-size: 12px; text-transform: uppercase; color: #333; }
        .num { text-align: right; }
        .totale { font-size: 16px; font-weight: bold; background: #f0f4f8; }
        .foot { margin-top: 32px; padding-top: 12px; border-top: 1px solid #ddd; font-size: 12px; color: #666; text-align: center; }
    </style></head><body>
        <div class="top">
            <div class="brand">
                <h1>Portale Arte &amp; Cultura 360</h1>
                <p>Museo Civico - Via Roma 12, Italia</p>
                <p>P.IVA 01234567890 &middot; info@museocivico.it</p>
            </div>
            <div class="meta">
                <p><strong>RICEVUTA DI PRENOTAZIONE</strong></p>
                <p>Numero: <strong>${codice}</strong></p>
                <p>Data emissione: ${dataEmissione}</p>
                <p>Stato: <strong>${statoTesto}</strong></p>
            </div>
        </div>
        <div class="box">
            <strong>Dettaglio evento:</strong> ${p.titolo}<br>
            <strong>Data e ora:</strong> ${dataEvento} &middot; <strong>Sede:</strong> ${p.luogo || 'Museo Civico'}<br>
            <strong>Codice prenotazione:</strong> PR-${String(p.id).padStart(3, '0')}
        </div>
        <table>
            <thead><tr><th>Descrizione</th><th class="num">Q.t&agrave;</th><th class="num">Prezzo unit.</th><th class="num">Importo</th></tr></thead>
            <tbody>
                <tr>
                    <td>Ingresso ${p.tipo || 'evento'} - ${p.titolo}</td>
                    <td class="num">${p.numero_persone}</td>
                    <td class="num">${prezzoUnit > 0 ? prezzoUnit.toFixed(2).replace('.', ',') + ' &euro;' : 'Gratuito'}</td>
                    <td class="num">${totale > 0 ? totale.toFixed(2).replace('.', ',') + ' &euro;' : '0,00 &euro;'}</td>
                </tr>
                <tr class="totale">
                    <td colspan="3" class="num">${p.stato === 'confermata' ? 'TOTALE PAGATO (IVA inclusa)' : 'IMPORTO RIMBORSATO'}</td>
                    <td class="num">${totale.toFixed(2).replace('.', ',')} &euro;</td>
                </tr>
            </tbody>
        </table>
        <div class="foot">Documento valido come ricevuta di prenotazione. Presentare il codice PR-${String(p.id).padStart(3, '0')} all'ingresso del museo.</div>
    </body></html>`;

    const win = window.open('', '_blank', 'width=800,height=650');
    if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(function() { win.print(); }, 250);
    }
}

// Genera e scarica un file .ics per Google Calendar / Outlook / Apple Calendar
function scaricaCalendarioIcs(p) {
    const inizio = new Date(p.data_ora);
    const fine = new Date(inizio.getTime() + 90 * 60000); // durata stimata 90 min
    const fmt = function(d) {
        return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };
    const contenuto = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Portale Arte Cultura 360//IT',
        'BEGIN:VEVENT',
        'UID:prenotazione-' + p.id + '@cultura360',
        'DTSTART:' + fmt(inizio),
        'DTEND:' + fmt(fine),
        'SUMMARY:' + p.titolo,
        'DESCRIPTION:Prenotazione #' + p.id + ' per ' + p.numero_persone + ' persone.',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');

    // Crea un file virtuale in memoria (Blob) e avvia il download senza passare dal server
    const blob = new Blob([contenuto], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prenotazione_' + p.id + '.ics';
    a.click();
    URL.revokeObjectURL(url);
    mostraToast('Evento scaricato per il calendario (.ics)!', 'success');
}

// Programma un promemoria con notifica del browser
function programmaNotificaPrenotazione(p, anticipoSec, etichetta) {
    const salvaEProgramma = function(usaNotificaBrowser) {
        const dataEventoMs = new Date(p.data_ora).getTime();
        // Se è il test (10 secondi), scatta tra 10s; altrimenti calcola l'anticipo rispetto all'evento
        const attesaMs = anticipoSec === 10 ? 10000 : Math.max(5000, dataEventoMs - Date.now() - anticipoSec * 1000);
        const orarioPrevisto = new Date(Date.now() + attesaMs).toLocaleString('it-IT');

        localStorage.setItem('promemoria_pren_' + p.id, etichetta + ' (' + orarioPrevisto + ')');

        const statoEl = document.getElementById('stato-promemoria');
        if (statoEl) {
            statoEl.textContent = 'Promemoria programmato: ' + etichetta;
            statoEl.style.display = 'inline-block';
        }

        mostraToast('Promemoria programmato: ' + etichetta, 'success');

        // Programma il timer se entro 24 ore (limite pratico del browser)
        if (attesaMs <= 86400000) {
            setTimeout(function() {
                const msg = 'Promemoria: ' + p.titolo + ' (' + new Date(p.data_ora).toLocaleString('it-IT') + ')';
                if (usaNotificaBrowser && 'Notification' in window && Notification.permission === 'granted') {
                    new Notification('Promemoria evento - Cultura 360', { body: msg });
                } else {
                    mostraToast(msg, 'info');
                }
            }, attesaMs);
        }
    };

    if ('Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission().then(function(permesso) {
            salvaEProgramma(permesso === 'granted');
        });
    } else {
        salvaEProgramma('Notification' in window && Notification.permission === 'granted');
    }
}

// Mostra la scheda dettagliata della prenotazione cliccata
function mostraDettaglioPrenotazione(idPren) {
    const p = miePrenotazioni.find(function(x) { return x.id === idPren; });
    if (!p) return;

    let box = document.getElementById('scheda-prenotazione');
    if (!box) {
        box = document.createElement('section');
        box.id = 'scheda-prenotazione';
        box.className = 'card mb-4';
        box.style.overflow = 'hidden';
        const lista = document.getElementById('lista-prenotazioni');
        if (lista && lista.parentNode) {
            lista.parentNode.insertBefore(box, lista);
        }
    }

    const dataStr = new Date(p.data_ora).toLocaleString('it-IT', {
        weekday: 'short', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const badgeClass = p.stato === 'confermata' ? 'badge-success' : 'badge-error';
    const notaSalvata = localStorage.getItem('nota_prenotazione_' + p.id) || '';

    let html = '<div style="display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px 24px; background: var(--bg); border-bottom: 1px solid var(--border);">';
    html += '  <div>';
    html += '    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">';
    html += '      <span class="badge ' + badgeClass + '">' + p.stato + '</span>';
    html += '      <span class="text-xs text-muted" style="font-weight: 600;">CODICE PR-' + String(p.id).padStart(3, '0') + '</span>';
    html += '    </div>';
    html += '    <h2 style="font-size: 1.35rem; margin: 0;">' + p.titolo + '</h2>';
    html += '  </div>';
    html += '  <button type="button" id="btn-chiudi-pren" class="btn btn-secondary btn-sm">Chiudi</button>';
    html += '</div>';

    html += '<div style="padding: 20px 24px;">';

    // Riepilogo in 3 riquadri ordinati
    html += '  <div class="grid grid-3 mb-4">';
    html += '    <div style="background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 14px;">';
    html += '      <div class="text-xs text-muted" style="text-transform: uppercase; font-weight: 600;">Data e ora</div>';
    html += '      <div style="font-weight: 600; margin-top: 2px;">' + dataStr + '</div>';
    html += '    </div>';
    html += '    <div style="background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 14px;">';
    html += '      <div class="text-xs text-muted" style="text-transform: uppercase; font-weight: 600;">Partecipanti</div>';
    html += '      <div style="font-weight: 600; margin-top: 2px;">' + p.numero_persone + (p.numero_persone === 1 ? ' persona' : ' persone') + '</div>';
    html += '    </div>';
    html += '    <div style="background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 14px;">';
    html += '      <div class="text-xs text-muted" style="text-transform: uppercase; font-weight: 600;">Tipologia</div>';
    html += '      <div style="font-weight: 600; margin-top: 2px; text-transform: capitalize;">' + (p.tipo || 'Evento') + '</div>';
    html += '    </div>';
    html += '  </div>';

    // Barra azioni rapide + Programma notifica
    const promemoriaSalvato = localStorage.getItem('promemoria_pren_' + p.id) || '';
    html += '  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--border);">';
    html += '    <button type="button" id="btn-ics" class="btn btn-primary btn-sm">Aggiungi al calendario (.ics)</button>';
    html += '    <select id="select-notifica" class="toolbar-select" style="height: 32px; min-width: 150px;">';
    html += '      <option value="900">15 minuti prima</option>';
    html += '      <option value="3600" selected>1 ora prima</option>';
    html += '      <option value="86400">1 giorno prima</option>';
    html += '      <option value="10">Tra 10 secondi (test)</option>';
    html += '    </select>';
    html += '    <button type="button" id="btn-notifica" class="btn btn-secondary btn-sm">Programma notifica</button>';
    html += '    <button type="button" id="btn-stampa" class="btn btn-secondary btn-sm">Stampa ricevuta (Fattura)</button>';
    html += '    <a href="evento.html?id=' + p.evento_id + '" class="btn btn-secondary btn-sm">Vai alla scheda evento</a>';
    if (p.stato === 'confermata') {
        html += '    <button type="button" id="btn-rimborso-det" class="btn btn-danger btn-sm">Annulla e rimborsa</button>';
    }
    html += '    <span id="stato-promemoria" class="badge badge-info" style="display: ' + (promemoriaSalvato ? 'inline-block' : 'none') + ';">' + (promemoriaSalvato ? 'Attivo: ' + promemoriaSalvato : '') + '</span>';
    html += '  </div>';

    // Note personali + recensione in 2 box puliti
    html += '  <div class="grid grid-2" style="gap: 16px;">';
    html += '    <div style="background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px;">';
    html += '      <label class="form-label" for="nota-personale" style="margin-bottom: 8px; display: block;">Note personali</label>';
    html += '      <textarea id="nota-personale" class="form-input" rows="3" style="background: var(--surface);" placeholder="Es. Portare documento, arrivare 15 min prima...">' + notaSalvata.replace(/</g, '&lt;') + '</textarea>';
    html += '      <div style="margin-top: 10px;"><button type="button" id="btn-salva-nota" class="btn btn-secondary btn-sm">Salva nota</button></div>';
    html += '    </div>';

    if (p.stato === 'confermata') {
        html += '    <div style="background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px;">';
        html += '      <label class="form-label" style="margin-bottom: 8px; display: block;">Richiedi modifica prenotazione</label>';
        html += '      <form id="form-modifica-pren">';
        html += '        <div class="form-group" style="margin-bottom: 8px;">';
        html += '          <input type="number" id="mod-persone" class="form-input" style="background: var(--surface); padding: 6px 10px; height: auto;" min="1" max="10" value="' + p.numero_persone + '" placeholder="Nuovo numero persone">';
        html += '        </div>';
        html += '        <div class="form-group" style="margin-bottom: 10px;">';
        html += '          <input type="text" id="mod-messaggio" class="form-input" style="background: var(--surface); padding: 6px 10px; height: auto;" placeholder="Motivo o nota per l\'operatore...">';
        html += '        </div>';
        html += '        <button type="submit" class="btn btn-primary btn-sm">Invia richiesta modifica</button>';
        html += '      </form>';
        html += '    </div>';
        html += '    <div style="background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px;">';
        html += '      <label class="form-label" style="margin-bottom: 8px; display: block;">Lascia una recensione</label>';
        html += '      <form id="form-feedback-pren">';
        html += '        <div class="form-group" style="margin-bottom: 8px;">';
        html += '          <select id="fb-voto" class="form-input" style="background: var(--surface); padding: 6px 10px; height: auto;"><option value="5">5 stelle - Eccellente</option><option value="4">4 stelle - Molto buono</option><option value="3">3 stelle - Buono</option><option value="2">2 stelle - Discreto</option><option value="1">1 stella - Scarso</option></select>';
        html += '        </div>';
        html += '        <div class="form-group" style="margin-bottom: 10px;">';
        html += '          <input type="text" id="fb-commento" class="form-input" style="background: var(--surface); padding: 6px 10px; height: auto;" placeholder="Scrivi un breve commento...">';
        html += '        </div>';
        html += '        <button type="submit" class="btn btn-primary btn-sm">Invia recensione</button>';
        html += '      </form>';
        html += '    </div>';
    }
    html += '  </div>';
    html += '</div>';

    box.innerHTML = html;
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    document.getElementById('btn-chiudi-pren').onclick = function() { box.style.display = 'none'; };
    document.getElementById('btn-ics').onclick = function() { scaricaCalendarioIcs(p); };
    document.getElementById('btn-notifica').onclick = function() {
        const sel = document.getElementById('select-notifica');
        const sec = parseInt(sel.value, 10);
        const label = sel.options[sel.selectedIndex].text;
        programmaNotificaPrenotazione(p, sec, label);
    };
    document.getElementById('btn-stampa').onclick = function() { stampaRicevutaFattura(p); };
    const btnRimb = document.getElementById('btn-rimborso-det');
    if (btnRimb) {
        btnRimb.onclick = async function() {
            if (!confirm('Confermi l\'annullamento e la richiesta di rimborso per questa prenotazione?')) return;
            try {
                const res = await annullaPrenotazione(p.id);
                const msgRimb = res.rimborso > 0 ? ' Rimborso di ' + Number(res.rimborso).toFixed(2).replace('.', ',') + ' € elaborato.' : '';
                mostraToast('Prenotazione annullata.' + msgRimb, 'success');
                box.style.display = 'none';
                caricaMie();
            } catch (err) {
                mostraToast('Errore: ' + err.message, 'error');
            }
        };
    }
    document.getElementById('btn-salva-nota').onclick = function() {
        const testo = document.getElementById('nota-personale').value.trim();
        localStorage.setItem('nota_prenotazione_' + p.id, testo);
        mostraToast('Nota salvata!', 'success');
    };

    const formMod = document.getElementById('form-modifica-pren');
    if (formMod) {
        formMod.addEventListener('submit', async function(e) {
            e.preventDefault();
            const nuovePersone = parseInt(document.getElementById('mod-persone').value, 10);
            const messaggio = document.getElementById('mod-messaggio').value.trim();
            try {
                await postJson('/prenotazioni/' + p.id + '/richiesta-modifica', {
                    nuove_persone: nuovePersone,
                    messaggio: messaggio
                });
                mostraToast('Richiesta di modifica inviata all\'operatore!', 'success');
                document.getElementById('mod-messaggio').value = '';
            } catch (err) {
                mostraToast('Errore: ' + err.message, 'error');
            }
        });
    }

    const formFb = document.getElementById('form-feedback-pren');
    if (formFb) {
        formFb.addEventListener('submit', async function(e) {
            e.preventDefault();
            const voto = parseInt(document.getElementById('fb-voto').value, 10);
            const commento = document.getElementById('fb-commento').value.trim();
            try {
                await lasciaFeedback(p.id, voto, commento);
                mostraToast('Grazie! Recensione salvata.', 'success');
                formFb.reset();
            } catch (err) {
                mostraToast(err.message, 'error');
            }
        });
    }
}

async function caricaMie() {
    const contenitore = document.getElementById('lista-prenotazioni');
    const loading = document.getElementById('stato-caricamento');
    const vuoto = document.getElementById('stato-vuoto');
    if (!contenitore) return;

    mostraCaricamento('stato-caricamento', 'Caricamento prenotazioni...');
    contenitore.style.display = 'none';
    if (vuoto) vuoto.style.display = 'none';

    try {
        const prenotazioni = await getMiePrenotazioni();
        miePrenotazioni = prenotazioni;
        if (loading) loading.style.display = 'none';

        if (prenotazioni.length === 0) {
            if (vuoto) vuoto.style.display = 'block';
            return;
        }

        if (!contenitore.querySelector('#tbody-mie-pren')) {
            contenitore.innerHTML =
                '<div class="card"><div class="table-container"><table class="table"><thead><tr>' +
                '<th><span class="th-filter-wrap"><span class="th-sort-mie" data-col="titolo" style="cursor: pointer;">Evento</span><button type="button" class="th-filter-btn btn-pop-mie" data-col="titolo" title="Filtra"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
                '<th class="th-sort-mie" data-col="data_ora" style="cursor: pointer;">Data e ora</th>' +
                '<th class="th-sort-mie" data-col="numero_persone" style="cursor: pointer;">Persone</th>' +
                '<th><span class="th-filter-wrap"><span class="th-sort-mie" data-col="stato" style="cursor: pointer;">Stato</span><button type="button" class="th-filter-btn btn-pop-mie" data-col="stato" title="Filtra"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
                '<th>Azioni</th>' +
                '</tr></thead><tbody id="tbody-mie-pren"></tbody></table></div></div>' +
                '<div id="pag-mie-pren" style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px;"></div>';

            contenitore.querySelectorAll('.btn-pop-mie').forEach(function(btn) {
                btn.addEventListener('click', function(ev) {
                    ev.stopPropagation();
                    const col = this.dataset.col;
                    const unici = estraiValoriUnici(miePrenotazioni, col);
                    apriPopupFiltroColonna(this, unici, filtriMie[col], function(scelti) {
                        filtriMie[col] = scelti;
                        paginaMie = 1;
                        renderRigheMie();
                    });
                });
            });
            contenitore.querySelectorAll('.th-sort-mie').forEach(function(th) {
                th.addEventListener('click', function() {
                    const c = this.dataset.col;
                    if (ordinaMie.col !== c) {
                        ordinaMie.col = c;
                        ordinaMie.dir = 1;
                    } else if (ordinaMie.dir === 1) {
                        ordinaMie.dir = -1;
                    } else {
                        ordinaMie.col = null;
                        ordinaMie.dir = 1;
                    }
                    aggiornaIconeOrdinamento(contenitore, '.th-sort-mie', ordinaMie.col, ordinaMie.dir);
                    renderRigheMie();
                });
            });
            aggiornaIconeOrdinamento(contenitore, '.th-sort-mie', ordinaMie.col, ordinaMie.dir);
        }

        contenitore.style.display = 'block';
        renderRigheMie();
    } catch (err) {
        if (loading) loading.style.display = 'none';
        mostraErrore('stato-caricamento', 'Errore nel caricamento: ' + err.message);
        mostraToast('Impossibile caricare le prenotazioni.', 'error');
    }
}

function renderRigheMie() {
    const tbody = document.getElementById('tbody-mie-pren');
    const pagBox = document.getElementById('pag-mie-pren');
    if (!tbody) return;

    let lista = miePrenotazioni.filter(function(p) {
        return (!filtriMie.titolo.length || filtriMie.titolo.includes(String(p.titolo || '-'))) &&
               (!filtriMie.stato.length || filtriMie.stato.includes(String(p.stato || '-')));
    });

    lista.sort(function(a, b) {
        if (ordinaMie.col === 'data_ora') return (new Date(a.data_ora) - new Date(b.data_ora)) * ordinaMie.dir;
        if (ordinaMie.col === 'numero_persone') return (a.numero_persone - b.numero_persone) * ordinaMie.dir;
        return String(a[ordinaMie.col] || '').localeCompare(String(b[ordinaMie.col] || '')) * ordinaMie.dir;
    });

    const totPagine = Math.max(1, Math.ceil(lista.length / PER_PAGINA_MIE));
    if (paginaMie > totPagine) paginaMie = totPagine;
    const inizio = (paginaMie - 1) * PER_PAGINA_MIE;
    const visibili = lista.slice(inizio, inizio + PER_PAGINA_MIE);

    let html = '';
    for (const p of visibili) {
        const data = new Date(p.data_ora).toLocaleString('it-IT', {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        const badgeClass = p.stato === 'confermata' ? 'badge-success' : 'badge-error';
        html += '<tr>';
        html += '  <td><a href="#" class="link-pren" data-id="' + p.id + '" style="font-weight: 600; color: var(--text);">' + p.titolo + '</a></td>';
        html += '  <td>' + data + '</td>';
        html += '  <td>' + p.numero_persone + '</td>';
        html += '  <td><span class="badge ' + badgeClass + '">' + p.stato + '</span></td>';
        html += '  <td style="white-space: nowrap;">';
        html += '    <button class="btn btn-secondary btn-sm btn-dettaglio-pren" data-id="' + p.id + '">Dettagli</button> ';
        html += '    <button class="btn btn-secondary btn-sm btn-stampa-riga" data-id="' + p.id + '" title="Stampa ricevuta">Fattura</button> ';
        html += '    <button class="btn btn-secondary btn-sm btn-ics-riga" data-id="' + p.id + '" title="Aggiungi al calendario">.ics</button> ';
        if (p.stato === 'confermata') {
            html += '    <button class="btn btn-danger btn-sm btn-annulla" data-id="' + p.id + '">Annulla</button>';
        }
        html += '  </td>';
        html += '</tr>';
    }
    tbody.innerHTML = visibili.length ? html : '<tr><td colspan="5" class="text-muted">Nessuna prenotazione trovata.</td></tr>';

    tbody.querySelectorAll('.btn-dettaglio-pren, .link-pren').forEach(function(el) {
        el.addEventListener('click', function(e) {
            e.preventDefault();
            mostraDettaglioPrenotazione(parseInt(this.dataset.id, 10));
        });
    });
    tbody.querySelectorAll('.btn-stampa-riga').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const p = miePrenotazioni.find(function(x) { return x.id === parseInt(btn.dataset.id, 10); });
            if (p) stampaRicevutaFattura(p);
        });
    });
    tbody.querySelectorAll('.btn-ics-riga').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const p = miePrenotazioni.find(function(x) { return x.id === parseInt(btn.dataset.id, 10); });
            if (p) scaricaCalendarioIcs(p);
        });
    });
    tbody.querySelectorAll('.btn-annulla').forEach(function(btn) {
        btn.addEventListener('click', annulla);
    });

    if (pagBox) {
        pagBox.innerHTML =
            '<span class="text-sm text-muted">Pagina ' + paginaMie + ' di ' + totPagine + ' (' + lista.length + ' prenotazioni)</span>' +
            '<div style="display: flex; gap: 8px;">' +
            '  <button type="button" class="btn btn-secondary btn-sm" id="mie-prev" ' + (paginaMie <= 1 ? 'disabled' : '') + '>Precedente</button>' +
            '  <button type="button" class="btn btn-secondary btn-sm" id="mie-next" ' + (paginaMie >= totPagine ? 'disabled' : '') + '>Successiva</button>' +
            '</div>';
        document.getElementById('mie-prev').onclick = function() { if (paginaMie > 1) { paginaMie--; renderRigheMie(); } };
        document.getElementById('mie-next').onclick = function() { if (paginaMie < totPagine) { paginaMie++; renderRigheMie(); } };
    }
}

async function annulla(e) {
    const btn = e.currentTarget;
    const id = btn.dataset.id;

    if (!confirm('Sei sicuro di voler annullare questa prenotazione?')) return;

    impostaBottoneCaricamento(btn, 'Annullamento...');

    try {
        const res = await annullaPrenotazione(id);
        const msgRimb = res.rimborso > 0 ? ' Rimborso di ' + Number(res.rimborso).toFixed(2).replace('.', ',') + ' € elaborato.' : '';
        mostraToast('Prenotazione annullata.' + msgRimb, 'success');
        const box = document.getElementById('scheda-prenotazione');
        if (box) box.style.display = 'none';
        caricaMie();
    } catch (err) {
        mostraToast('Errore: ' + err.message, 'error');
        const msg = document.getElementById('messaggio');
        if (msg) {
            msg.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
        }
        ripristinaBottone(btn);
    }
}

document.addEventListener('DOMContentLoaded', caricaMie);
