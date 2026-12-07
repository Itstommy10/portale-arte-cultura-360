// Script per il CRM Operatore (admin.html)
let mappaPicker = null;
let markerPicker = null;
let graficoRiempimento = null;
let graficoStati = null;
let graficoMesi = null;
let graficoIncassiTipo = null;
let graficoOnline = null;

let datiPrenotazioni = [];
let paginaPrenotazioni = 1;
const filtriPr = { utente: [], evento: [], stato: [] };

// Stato dei DataTable
const PER_PAGINA = 5;
let datiEventi = [];
let paginaEventi = 1;
let eventoInModifica = null;
const filtriEv = { titolo: [], tipo: [], luogo: [] };

let datiOpere = [];
let paginaOpere = 1;
let operaInModifica = null;
const filtriOp = { titolo: [], autore: [], anno: [], sala: [] };

let datiUtenti = [];
let paginaUtenti = 1;
let ordinaUt = { col: 'creato_il', dir: -1 };
const filtriUt = { nome: [], email: [], ruolo: [], verificato: [] };

// Menu verticale sinistro
function inizializzaMenuCrm() {
    const bottoni = document.querySelectorAll('.crm-menu-btn');
    const sezioni = document.querySelectorAll('.crm-section');
    const btnMobileCrm = document.getElementById('crm-mobile-toggle');
    const bodySidebar = document.getElementById('crm-sidebar-body');

    if (btnMobileCrm && bodySidebar) {
        btnMobileCrm.addEventListener('click', function() {
            bodySidebar.classList.toggle('aperto');
        });
    }

    bottoni.forEach(function(btn) {
        btn.addEventListener('click', function() {
            const targetId = this.dataset.target;
            bottoni.forEach(function(b) { b.classList.remove('is-active'); });
            sezioni.forEach(function(s) { s.classList.remove('is-active'); });

            this.classList.add('is-active');
            const sezione = document.getElementById(targetId);
            if (sezione) sezione.classList.add('is-active');
            if (bodySidebar) bodySidebar.classList.remove('aperto');

            if (targetId === 'sezione-nuovo-evento') {
                if (!mappaPicker) inizializzaMappaPicker();
                setTimeout(function() {
                    if (mappaPicker) mappaPicker.invalidateSize();
                }, 100);
            }
        });
    });
}

// Mappa gps a destra
function inizializzaMappaPicker() {
    const divMappa = document.getElementById('map-picker');
    if (!divMappa || typeof L === 'undefined') return;

    mappaPicker = L.map('map-picker', { center: [41.9028, 12.4964], zoom: 6 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(mappaPicker);

    mappaPicker.on('click', function(e) {
        impostaCoordinate(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
    });
}

function impostaCoordinate(lat, lng) {
    const inputLat = document.getElementById('lat');
    const inputLng = document.getElementById('lng');
    if (inputLat) inputLat.value = lat;
    if (inputLng) inputLng.value = lng;

    if (mappaPicker && typeof L !== 'undefined') {
        if (markerPicker) markerPicker.setLatLng([lat, lng]);
        else markerPicker = L.marker([lat, lng]).addTo(mappaPicker);
        mappaPicker.setView([lat, lng], 14);
    }
}

function usaPosizioneAttuale() {
    if (!navigator.geolocation) {
        mostraToast('Geolocalizzazione non supportata.', 'error');
        return;
    }
    const btn = document.getElementById('btn-mia-posizione');
    impostaBottoneCaricamento(btn, 'GPS...');
    navigator.geolocation.getCurrentPosition(
        function(pos) {
            impostaCoordinate(pos.coords.latitude.toFixed(6), pos.coords.longitude.toFixed(6));
            mostraToast('Coordinate GPS rilevate!', 'success');
            ripristinaBottone(btn);
        },
        function() {
            mostraToast('Impossibile rilevare la posizione.', 'error');
            ripristinaBottone(btn);
        }
    );
}

// Utility paginazione
function renderPaginazione(idContenitore, paginaCorrente, totaleElementi, onCambiaPagina) {
    const box = document.getElementById(idContenitore);
    if (!box) return;
    const totalePagine = Math.max(1, Math.ceil(totaleElementi / PER_PAGINA));
    box.innerHTML =
        '<span class="text-sm text-muted">Pagina ' + paginaCorrente + ' di ' + totalePagine + ' (' + totaleElementi + ' risultati)</span>' +
        '<div style="display: flex; gap: 8px;">' +
        '  <button type="button" class="btn btn-secondary btn-sm btn-prev" ' + (paginaCorrente <= 1 ? 'disabled' : '') + '>Precedente</button>' +
        '  <button type="button" class="btn btn-secondary btn-sm btn-next" ' + (paginaCorrente >= totalePagine ? 'disabled' : '') + '>Successiva</button>' +
        '</div>';

    box.querySelector('.btn-prev').addEventListener('click', function() {
        if (paginaCorrente > 1) onCambiaPagina(paginaCorrente - 1);
    });
    box.querySelector('.btn-next').addEventListener('click', function() {
        if (paginaCorrente < totalePagine) onCambiaPagina(paginaCorrente + 1);
    });
}

// Grafici chart.js
function disegnaGraficoRiempimento(eventi) {
    const canvas = document.getElementById('grafico-riempimento');
    if (!canvas || typeof Chart === 'undefined') return;
    if (graficoRiempimento) graficoRiempimento.destroy();

    graficoRiempimento = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: eventi.map(function(e) { return e.titolo.length > 20 ? e.titolo.slice(0, 20) + '...' : e.titolo; }),
            datasets: [
                { label: 'Posti occupati', data: eventi.map(function(e) { return Number(e.occupati || 0); }), backgroundColor: '#2c5282' },
                { label: 'Posti totali', data: eventi.map(function(e) { return Number(e.posti_totali || 0); }), backgroundColor: '#cbd5e1' }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
}

function disegnaGraficoStati(prenotazioniStato) {
    const canvas = document.getElementById('grafico-stati');
    if (!canvas || typeof Chart === 'undefined') return;
    if (graficoStati) graficoStati.destroy();

    graficoStati = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: prenotazioniStato.length ? prenotazioniStato.map(function(r) { return r.stato; }) : ['Nessun dato'],
            datasets: [{
                data: prenotazioniStato.length ? prenotazioniStato.map(function(r) { return Number(r.n); }) : [1],
                backgroundColor: prenotazioniStato.length ? prenotazioniStato.map(function(r) { return r.stato === 'confermata' ? '#2f7d4a' : '#c53030'; }) : ['#d8d8d8']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function disegnaGraficoMesi(righe) {
    const canvas = document.getElementById('grafico-mesi');
    if (!canvas || typeof Chart === 'undefined') return;
    if (graficoMesi) graficoMesi.destroy();
    graficoMesi = new Chart(canvas, {
        type: 'line',
        data: {
            labels: righe.length ? righe.map(function(r) { return r.mese; }) : ['Nessun dato'],
            datasets: [{ label: 'Prenotazioni', data: righe.length ? righe.map(function(r) { return Number(r.n); }) : [0], borderColor: '#2c5282', backgroundColor: 'rgba(44,82,130,0.1)', fill: true, tension: 0.2 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
}

function disegnaGraficoIncassiTipo(righe) {
    const canvas = document.getElementById('grafico-incassi-tipo');
    if (!canvas || typeof Chart === 'undefined') return;
    if (graficoIncassiTipo) graficoIncassiTipo.destroy();
    graficoIncassiTipo = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: righe.length ? righe.map(function(r) { return r.tipo; }) : ['Nessun dato'],
            datasets: [{ label: 'Incassi (€)', data: righe.length ? righe.map(function(r) { return Number(r.incasso); }) : [0], backgroundColor: '#2f7d4a' }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
}

function disegnaGraficoOnline(righe) {
    const canvas = document.getElementById('grafico-online');
    if (!canvas || typeof Chart === 'undefined') return;
    if (graficoOnline) graficoOnline.destroy();
    graficoOnline = new Chart(canvas, {
        type: 'line',
        data: {
            labels: righe.length ? righe.map(function(r) { return r.ora; }) : ['Adesso'],
            datasets: [{
                label: 'Utenti online',
                data: righe.length ? righe.map(function(r) { return Number(r.utenti); }) : [1],
                borderColor: '#2f7d4a',
                backgroundColor: 'rgba(47, 125, 74, 0.12)',
                fill: true,
                tension: 0.25
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    });
}

// Datatable prenotazioni + export csv
async function caricaPrenotazioniAdmin() {
    try {
        datiPrenotazioni = await getTuttePrenotazioni();
        renderTabellaPrenotazioni();
    } catch (err) {
        const box = document.getElementById('lista-prenotazioni-admin');
        if (box) box.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
    }
}

function renderTabellaPrenotazioni() {
    const box = document.getElementById('lista-prenotazioni-admin');
    if (!box) return;

    if (!box.querySelector('#tbody-prenotazioni-admin')) {
        box.innerHTML =
            '<div class="table-container"><table class="table"><thead><tr>' +
            '<th><span class="th-filter-wrap">Utente <button type="button" class="th-filter-btn btn-pop-pr" data-col="utente"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Email</th>' +
            '<th><span class="th-filter-wrap">Evento <button type="button" class="th-filter-btn btn-pop-pr" data-col="evento"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Persone</th>' +
            '<th><span class="th-filter-wrap">Stato <button type="button" class="th-filter-btn btn-pop-pr" data-col="stato"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Data</th>' +
            '</tr></thead><tbody id="tbody-prenotazioni-admin"></tbody></table></div>';

        box.querySelectorAll('.btn-pop-pr').forEach(function(btn) {
            btn.addEventListener('click', function(ev) {
                ev.stopPropagation();
                const col = this.dataset.col;
                const unici = estraiValoriUnici(datiPrenotazioni, col);
                apriPopupFiltroColonna(this, unici, filtriPr[col], function(scelti) {
                    filtriPr[col] = scelti;
                    paginaPrenotazioni = 1;
                    renderRighePrenotazioni();
                });
            });
        });
    }
    renderRighePrenotazioni();
}

function renderRighePrenotazioni() {
    const tbody = document.getElementById('tbody-prenotazioni-admin');
    if (!tbody) return;

    const lista = datiPrenotazioni.filter(function(p) {
        const okUt = !filtriPr.utente.length || filtriPr.utente.includes(String(p.utente || '-'));
        const okEv = !filtriPr.evento.length || filtriPr.evento.includes(String(p.evento || '-'));
        const okSt = !filtriPr.stato.length || filtriPr.stato.includes(String(p.stato || '-'));
        return okUt && okEv && okSt;
    });

    const totalePagine = Math.max(1, Math.ceil(lista.length / PER_PAGINA));
    if (paginaPrenotazioni > totalePagine) paginaPrenotazioni = totalePagine;
    const inizio = (paginaPrenotazioni - 1) * PER_PAGINA;
    const visibili = lista.slice(inizio, inizio + PER_PAGINA);

    let html = '';
    for (const p of visibili) {
        const data = p.creata_il ? new Date(p.creata_il).toLocaleDateString('it-IT') : '-';
        const badge = p.stato === 'confermata' ? 'badge-success' : 'badge-error';
        html += '<tr><td><strong>' + p.utente + '</strong></td><td>' + p.email_utente + '</td><td>' + p.evento + '</td><td>' + p.numero_persone + '</td><td><span class="badge ' + badge + '">' + p.stato + '</span></td><td>' + data + '</td></tr>';
    }
    tbody.innerHTML = visibili.length ? html : '<tr><td colspan="6" class="text-muted">Nessuna prenotazione trovata.</td></tr>';

    renderPaginazione('pag-prenotazioni-admin', paginaPrenotazioni, lista.length, function(pg) {
        paginaPrenotazioni = pg;
        renderRighePrenotazioni();
    });
}

function esportaPrenotazioniCsv() {
    if (!datiPrenotazioni.length) {
        mostraToast('Nessuna prenotazione da esportare.', 'info');
        return;
    }
    let csv = 'ID,Utente,Email,Evento,Persone,Stato,Data\n';
    for (const p of datiPrenotazioni) {
        csv += [p.id, '"' + p.utente + '"', p.email_utente, '"' + p.evento + '"', p.numero_persone, p.stato, p.creata_il].join(',') + '\n';
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prenotazioni_museo.csv';
    a.click();
    URL.revokeObjectURL(url);
    mostraToast('File CSV esportato!', 'success');
}

// Datatable eventi (con modifica inline)
async function caricaEventiAdmin() {
    try {
        datiEventi = await getEventi();
        const elEventi = document.getElementById('stat-eventi');
        if (elEventi) elEventi.textContent = datiEventi.filter(function(e) { return e.attivo !== 0; }).length;
        disegnaGraficoRiempimento(datiEventi);
        renderTabellaEventi();
    } catch (err) {
        mostraToast('Errore caricamento eventi: ' + err.message, 'error');
    }
}

function renderTabellaEventi() {
    const box = document.getElementById('lista-eventi-admin');
    if (!box) return;

    if (!box.querySelector('#tbody-eventi-admin')) {
        box.innerHTML =
            '<div class="table-container"><table class="table"><thead><tr>' +
            '<th>Copertina</th>' +
            '<th><span class="th-filter-wrap">Titolo <button type="button" class="th-filter-btn btn-pop-ev" data-col="titolo"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap">Tipo <button type="button" class="th-filter-btn btn-pop-ev" data-col="tipo"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap">Sede <button type="button" class="th-filter-btn btn-pop-ev" data-col="luogo"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Posti</th><th>Prezzo (€)</th><th>Azioni</th>' +
            '</tr></thead><tbody id="tbody-eventi-admin"></tbody></table></div>';

        box.querySelectorAll('.btn-pop-ev').forEach(function(btn) {
            btn.addEventListener('click', function(ev) {
                ev.stopPropagation();
                const col = this.dataset.col;
                const unici = estraiValoriUnici(datiEventi, col);
                apriPopupFiltroColonna(this, unici, filtriEv[col], function(scelti) {
                    filtriEv[col] = scelti;
                    paginaEventi = 1;
                    renderRigheEventi();
                });
            });
        });
    }
    renderRigheEventi();
}

function renderRigheEventi() {
    const tbody = document.getElementById('tbody-eventi-admin');
    if (!tbody) return;

    const cerca = (document.getElementById('dt-eventi-cerca')?.value || '').toLowerCase().trim();
    const tipo = document.getElementById('dt-eventi-tipo')?.value || '';
    const ordina = document.getElementById('dt-eventi-ordina')?.value || 'data-asc';

    let lista = datiEventi.filter(function(e) {
        const okCerca = !cerca || e.titolo.toLowerCase().includes(cerca) || (e.luogo || '').toLowerCase().includes(cerca);
        const okTipo = !tipo || e.tipo === tipo;
        const okColTitolo = !filtriEv.titolo.length || filtriEv.titolo.includes(String(e.titolo || '-'));
        const okColTipo = !filtriEv.tipo.length || filtriEv.tipo.includes(String(e.tipo || '-'));
        const okColSede = !filtriEv.luogo.length || filtriEv.luogo.includes(String(e.luogo || '-'));
        return okCerca && okTipo && okColTitolo && okColTipo && okColSede;
    });

    lista.sort(function(a, b) {
        if (ordina === 'data-desc') return new Date(b.data_ora) - new Date(a.data_ora);
        if (ordina === 'titolo-asc') return a.titolo.localeCompare(b.titolo);
        if (ordina === 'prezzo-desc') return Number(b.prezzo) - Number(a.prezzo);
        return new Date(a.data_ora) - new Date(b.data_ora);
    });

    const totalePagine = Math.max(1, Math.ceil(lista.length / PER_PAGINA));
    if (paginaEventi > totalePagine) paginaEventi = totalePagine;
    const inizio = (paginaEventi - 1) * PER_PAGINA;
    const visibili = lista.slice(inizio, inizio + PER_PAGINA);

    let html = '';
    for (const e of visibili) {
        const thumb = e.immagine ? '<img src="' + e.immagine + '" alt="" style="width: 44px; height: 32px; object-fit: cover; border-radius: 3px;">' : '<span class="text-xs text-muted">-</span>';
        if (eventoInModifica === e.id) {
            html += '<tr>';
            html += '<td><input type="file" id="edit-ev-img" accept="image/*" style="width: 110px; font-size: 0.75rem;"></td>';
            html += '<td><input type="text" class="form-input" id="edit-ev-titolo" value="' + e.titolo.replace(/"/g, '&quot;') + '" style="height: 32px;"></td>';
            html += '<td>' + e.tipo + '</td>';
            html += '<td><input type="text" class="form-input" id="edit-ev-luogo" value="' + (e.luogo || '').replace(/"/g, '&quot;') + '" style="height: 32px;"></td>';
            html += '<td><input type="number" class="form-input" id="edit-ev-posti" value="' + e.posti_totali + '" style="width: 75px; height: 32px;"></td>';
            html += '<td><input type="number" step="0.50" class="form-input" id="edit-ev-prezzo" value="' + Number(e.prezzo || 0) + '" style="width: 80px; height: 32px;"></td>';
            html += '<td style="white-space: nowrap;">' +
                '<button type="button" class="btn btn-primary btn-sm btn-salva-ev" data-id="' + e.id + '">Salva</button> ' +
                '<button type="button" class="btn btn-secondary btn-sm btn-annulla-ev">Annulla</button>' +
                '</td>';
            html += '</tr>';
        } else {
            const prezzo = Number(e.prezzo || 0);
            html += '<tr>';
            html += '<td>' + thumb + '</td>';
            html += '<td><strong>' + e.titolo + '</strong></td>';
            html += '<td>' + e.tipo + '</td>';
            html += '<td>' + (e.luogo || '-') + '</td>';
            html += '<td>' + (e.occupati || 0) + ' / ' + e.posti_totali + '</td>';
            html += '<td>' + (prezzo > 0 ? prezzo.toFixed(2).replace('.', ',') + ' €' : 'Gratuito') + '</td>';
            html += '<td style="white-space: nowrap;">' +
                '<a href="evento.html?id=' + e.id + '" target="_blank" class="btn btn-secondary btn-sm">Vedi</a> ' +
                '<button type="button" class="btn btn-secondary btn-sm btn-mod-ev" data-id="' + e.id + '">Modifica</button> ' +
                '<button type="button" class="btn btn-danger btn-sm btn-del-ev" data-id="' + e.id + '">Disattiva</button>' +
                '</td>';
            html += '</tr>';
        }
    }
    tbody.innerHTML = visibili.length ? html : '<tr><td colspan="7" class="text-muted">Nessun evento trovato.</td></tr>';

    tbody.querySelectorAll('.btn-mod-ev').forEach(function(b) {
        b.addEventListener('click', function() { eventoInModifica = parseInt(this.dataset.id, 10); renderRigheEventi(); });
    });
    tbody.querySelectorAll('.btn-annulla-ev').forEach(function(b) {
        b.addEventListener('click', function() { eventoInModifica = null; renderRigheEventi(); });
    });
    tbody.querySelectorAll('.btn-salva-ev').forEach(function(b) {
        b.addEventListener('click', async function() {
            const id = parseInt(this.dataset.id, 10);
            const orig = datiEventi.find(function(x) { return x.id === id; });
            if (!orig) return;
            const dataIso = new Date(orig.data_ora).toISOString().slice(0, 16);
            try {
                let urlImg = orig.immagine || null;
                const fileInput = document.getElementById('edit-ev-img');
                if (fileInput && fileInput.files.length > 0) {
                    urlImg = await uploadImmagine(fileInput.files[0]);
                }
                await putEvento(id, {
                    titolo: document.getElementById('edit-ev-titolo').value.trim(),
                    descrizione: orig.descrizione,
                    tipo: orig.tipo,
                    data_ora: dataIso,
                    posti_totali: parseInt(document.getElementById('edit-ev-posti').value, 10),
                    prezzo: parseFloat(document.getElementById('edit-ev-prezzo').value),
                    luogo: document.getElementById('edit-ev-luogo').value.trim() || null,
                    indirizzo: orig.indirizzo,
                    lat: orig.lat,
                    lng: orig.lng,
                    immagine: urlImg
                });
                eventoInModifica = null;
                mostraToast('Evento aggiornato!', 'success');
                caricaEventiAdmin();
            } catch (err) {
                mostraToast('Errore salvataggio: ' + err.message, 'error');
            }
        });
    });
    tbody.querySelectorAll('.btn-del-ev').forEach(function(b) {
        b.addEventListener('click', async function() {
            const id = parseInt(this.dataset.id, 10);
            if (!confirm('Vuoi disattivare questo evento?')) return;
            try {
                await deleteEvento(id);
                mostraToast('Evento disattivato.', 'info');
                caricaEventiAdmin();
            } catch (err) {
                mostraToast('Errore: ' + err.message, 'error');
            }
        });
    });

    renderPaginazione('pag-eventi-admin', paginaEventi, lista.length, function(p) {
        paginaEventi = p;
        renderRigheEventi();
    });
}

// Datatable opere (con modifica inline)
async function caricaOpereAdmin() {
    try {
        datiOpere = await getOpere('');
        // Popola filtro sale
        const selectSala = document.getElementById('dt-opere-sala');
        if (selectSala) {
            const sale = estraiValoriUnici(datiOpere, 'sala').filter(function(s) { return s !== '-'; });
            selectSala.innerHTML = '<option value="">Tutte le sale</option>' + sale.map(function(s) { return '<option value="' + s + '">' + s + '</option>'; }).join('');
        }
        renderTabellaOpere();
    } catch (err) {
        mostraToast('Errore caricamento opere: ' + err.message, 'error');
    }
}

function renderTabellaOpere() {
    const box = document.getElementById('lista-opere-admin');
    if (!box) return;

    if (!box.querySelector('#tbody-opere-admin')) {
        box.innerHTML =
            '<div class="table-container"><table class="table"><thead><tr>' +
            '<th>Copertina</th>' +
            '<th><span class="th-filter-wrap">Titolo <button type="button" class="th-filter-btn btn-pop-op" data-col="titolo"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap">Autore <button type="button" class="th-filter-btn btn-pop-op" data-col="autore"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap">Anno <button type="button" class="th-filter-btn btn-pop-op" data-col="anno"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap">Sala <button type="button" class="th-filter-btn btn-pop-op" data-col="sala"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Azioni</th>' +
            '</tr></thead><tbody id="tbody-opere-admin"></tbody></table></div>';

        box.querySelectorAll('.btn-pop-op').forEach(function(btn) {
            btn.addEventListener('click', function(ev) {
                ev.stopPropagation();
                const col = this.dataset.col;
                const unici = estraiValoriUnici(datiOpere, col);
                apriPopupFiltroColonna(this, unici, filtriOp[col], function(scelti) {
                    filtriOp[col] = scelti;
                    paginaOpere = 1;
                    renderRigheOpere();
                });
            });
        });
    }
    renderRigheOpere();
}

function renderRigheOpere() {
    const tbody = document.getElementById('tbody-opere-admin');
    if (!tbody) return;

    const cerca = (document.getElementById('dt-opere-cerca')?.value || '').toLowerCase().trim();
    const sala = document.getElementById('dt-opere-sala')?.value || '';
    const ordina = document.getElementById('dt-opere-ordina')?.value || 'titolo-asc';

    let lista = datiOpere.filter(function(o) {
        const okCerca = !cerca || o.titolo.toLowerCase().includes(cerca) || (o.autore || '').toLowerCase().includes(cerca);
        const okSala = !sala || o.sala === sala;
        const okColTitolo = !filtriOp.titolo.length || filtriOp.titolo.includes(String(o.titolo || '-'));
        const okColAutore = !filtriOp.autore.length || filtriOp.autore.includes(String(o.autore || '-'));
        const okColAnno = !filtriOp.anno.length || filtriOp.anno.includes(String(o.anno || '-'));
        const okColSala = !filtriOp.sala.length || filtriOp.sala.includes(String(o.sala || '-'));
        return okCerca && okSala && okColTitolo && okColAutore && okColAnno && okColSala;
    });

    lista.sort(function(a, b) {
        if (ordina === 'autore-asc') return (a.autore || '').localeCompare(b.autore || '');
        if (ordina === 'anno-asc') return (a.anno || 0) - (b.anno || 0);
        if (ordina === 'anno-desc') return (b.anno || 0) - (a.anno || 0);
        return a.titolo.localeCompare(b.titolo);
    });

    const totalePagine = Math.max(1, Math.ceil(lista.length / PER_PAGINA));
    if (paginaOpere > totalePagine) paginaOpere = totalePagine;
    const inizio = (paginaOpere - 1) * PER_PAGINA;
    const visibili = lista.slice(inizio, inizio + PER_PAGINA);

    let html = '';
    for (const o of visibili) {
        const thumb = o.immagine ? '<img src="' + o.immagine + '" alt="" style="width: 44px; height: 32px; object-fit: cover; border-radius: 3px;">' : '<span class="text-xs text-muted">-</span>';
        if (operaInModifica === o.id) {
            html += '<tr>';
            html += '<td><input type="file" id="edit-op-img" accept="image/*" style="width: 110px; font-size: 0.75rem;"></td>';
            html += '<td><input type="text" class="form-input" id="edit-op-titolo" value="' + o.titolo.replace(/"/g, '&quot;') + '" style="height: 32px;"></td>';
            html += '<td><input type="text" class="form-input" id="edit-op-autore" value="' + (o.autore || '').replace(/"/g, '&quot;') + '" style="height: 32px;"></td>';
            html += '<td><input type="number" class="form-input" id="edit-op-anno" value="' + (o.anno || '') + '" style="width: 80px; height: 32px;"></td>';
            html += '<td><input type="text" class="form-input" id="edit-op-sala" value="' + (o.sala || '').replace(/"/g, '&quot;') + '" style="width: 100px; height: 32px;"></td>';
            html += '<td style="white-space: nowrap;">' +
                '<button type="button" class="btn btn-primary btn-sm btn-salva-op" data-id="' + o.id + '">Salva</button> ' +
                '<button type="button" class="btn btn-secondary btn-sm btn-annulla-op">Annulla</button>' +
                '</td>';
            html += '</tr>';
        } else {
            html += '<tr>';
            html += '<td>' + thumb + '</td>';
            html += '<td><strong>' + o.titolo + '</strong></td>';
            html += '<td>' + (o.autore || '-') + '</td>';
            html += '<td>' + (o.anno || '-') + '</td>';
            html += '<td>' + (o.sala || '-') + '</td>';
            html += '<td style="white-space: nowrap;">' +
                '<a href="catalogo.html" target="_blank" class="btn btn-secondary btn-sm">Vedi</a> ' +
                '<button type="button" class="btn btn-secondary btn-sm btn-mod-op" data-id="' + o.id + '">Modifica</button>' +
                '</td>';
            html += '</tr>';
        }
    }
    tbody.innerHTML = visibili.length ? html : '<tr><td colspan="6" class="text-muted">Nessuna opera trovata.</td></tr>';

    tbody.querySelectorAll('.btn-mod-op').forEach(function(b) {
        b.addEventListener('click', function() { operaInModifica = parseInt(this.dataset.id, 10); renderRigheOpere(); });
    });
    tbody.querySelectorAll('.btn-annulla-op').forEach(function(b) {
        b.addEventListener('click', function() { operaInModifica = null; renderRigheOpere(); });
    });
    tbody.querySelectorAll('.btn-salva-op').forEach(function(b) {
        b.addEventListener('click', async function() {
            const id = parseInt(this.dataset.id, 10);
            try {
                let urlImg = null;
                const fileInput = document.getElementById('edit-op-img');
                if (fileInput && fileInput.files.length > 0) {
                    urlImg = await uploadImmagine(fileInput.files[0]);
                }
                await putOpera(id, {
                    titolo: document.getElementById('edit-op-titolo').value.trim(),
                    autore: document.getElementById('edit-op-autore').value.trim(),
                    anno: parseInt(document.getElementById('edit-op-anno').value, 10) || null,
                    sala: document.getElementById('edit-op-sala').value.trim(),
                    immagine: urlImg
                });
                operaInModifica = null;
                mostraToast('Opera aggiornata!', 'success');
                caricaOpereAdmin();
            } catch (err) {
                mostraToast('Errore salvataggio: ' + err.message, 'error');
            }
        });
    });

    renderPaginazione('pag-opere-admin', paginaOpere, lista.length, function(p) {
        paginaOpere = p;
        renderRigheOpere();
    });
}

// Datatable utenti iscritti
async function caricaUtentiAdmin() {
    try {
        datiUtenti = await getUtenti();
        renderTabellaUtenti();
    } catch (err) {
        const box = document.getElementById('lista-utenti-admin');
        if (box) box.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
    }
}

function renderTabellaUtenti() {
    const box = document.getElementById('lista-utenti-admin');
    if (!box) return;

    if (!box.querySelector('#tbody-utenti-admin')) {
        box.innerHTML =
            '<div class="table-container"><table class="table"><thead><tr>' +
            '<th><span class="th-filter-wrap">Nome <button type="button" class="th-filter-btn btn-pop-ut" data-col="nome"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap">Email <button type="button" class="th-filter-btn btn-pop-ut" data-col="email"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Telefono</th>' +
            '<th><span class="th-filter-wrap">Ruolo <button type="button" class="th-filter-btn btn-pop-ut" data-col="ruolo"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th><span class="th-filter-wrap"><span class="th-sort-ut" data-col="verificato" style="cursor: pointer;">Verificato</span><button type="button" class="th-filter-btn btn-pop-ut" data-col="verificato"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
            '<th>Iscritto il</th><th>Azioni</th>' +
            '</tr></thead><tbody id="tbody-utenti-admin"></tbody></table></div>';

        box.querySelectorAll('.btn-pop-ut').forEach(function(btn) {
            btn.addEventListener('click', function(ev) {
                ev.stopPropagation();
                const col = this.dataset.col;
                const unici = col === 'verificato' ? ['Verificato', 'In attesa'] : estraiValoriUnici(datiUtenti, col);
                apriPopupFiltroColonna(this, unici, filtriUt[col], function(scelti) {
                    filtriUt[col] = scelti;
                    paginaUtenti = 1;
                    renderRigheUtenti();
                });
            });
        });
        box.querySelectorAll('.th-sort-ut').forEach(function(th) {
            th.addEventListener('click', function() {
                const c = this.dataset.col;
                if (ordinaUt.col !== c) {
                    ordinaUt.col = c;
                    ordinaUt.dir = 1;
                } else if (ordinaUt.dir === 1) {
                    ordinaUt.dir = -1;
                } else {
                    ordinaUt.col = null;
                    ordinaUt.dir = 1;
                }
                aggiornaIconeOrdinamento(box, '.th-sort-ut', ordinaUt.col, ordinaUt.dir);
                renderRigheUtenti();
            });
        });
        aggiornaIconeOrdinamento(box, '.th-sort-ut', ordinaUt.col, ordinaUt.dir);
    }
    renderRigheUtenti();
}

function renderRigheUtenti() {
    const tbody = document.getElementById('tbody-utenti-admin');
    if (!tbody) return;

    const cerca = (document.getElementById('dt-utenti-cerca')?.value || '').toLowerCase().trim();
    const ruolo = document.getElementById('dt-utenti-ruolo')?.value || '';

    const lista = datiUtenti.filter(function(u) {
        const okCerca = !cerca || u.nome.toLowerCase().includes(cerca) || u.email.toLowerCase().includes(cerca);
        const okRuolo = !ruolo || u.ruolo === ruolo;
        const okColNome = !filtriUt.nome.length || filtriUt.nome.includes(String(u.nome || '-'));
        const okColEmail = !filtriUt.email.length || filtriUt.email.includes(String(u.email || '-'));
        const okColRuolo = !filtriUt.ruolo.length || filtriUt.ruolo.includes(String(u.ruolo || '-'));
        const statoVer = u.verificato ? 'Verificato' : 'In attesa';
        const okColVer = !filtriUt.verificato.length || filtriUt.verificato.includes(statoVer);
        return okCerca && okRuolo && okColNome && okColEmail && okColRuolo && okColVer;
    });

    lista.sort(function(a, b) {
        if (ordinaUt.col === 'verificato') return ((a.verificato ? 1 : 0) - (b.verificato ? 1 : 0)) * ordinaUt.dir;
        return 0;
    });

    const totalePagine = Math.max(1, Math.ceil(lista.length / PER_PAGINA));
    if (paginaUtenti > totalePagine) paginaUtenti = totalePagine;
    const inizio = (paginaUtenti - 1) * PER_PAGINA;
    const visibili = lista.slice(inizio, inizio + PER_PAGINA);

    let html = '';
    for (const u of visibili) {
        const data = u.creato_il ? new Date(u.creato_il).toLocaleDateString('it-IT') : '-';
        const badge = u.ruolo === 'operatore' ? 'badge-primary' : 'badge-outline';
        const badgeVer = u.verificato ? '<span class="badge badge-success">Verificato</span>' : '<span class="badge badge-warning">In attesa</span>';
        const prossimoRuolo = u.ruolo === 'operatore' ? 'visitatore' : 'operatore';
        const testoBtn = u.ruolo === 'operatore' ? 'Rimuovi operatore' : 'Promuovi operatore';
        html += '<tr><td><strong>' + u.nome + '</strong></td><td>' + u.email + '</td><td>' + (u.telefono || '-') + '</td><td><span class="badge ' + badge + '">' + u.ruolo + '</span></td><td>' + badgeVer + '</td><td>' + data + '</td>' +
            '<td><button type="button" class="btn btn-secondary btn-sm btn-ruolo-ut" data-id="' + u.id + '" data-ruolo="' + prossimoRuolo + '">' + testoBtn + '</button></td></tr>';
    }
    tbody.innerHTML = visibili.length ? html : '<tr><td colspan="7" class="text-muted">Nessun utente trovato.</td></tr>';

    tbody.querySelectorAll('.btn-ruolo-ut').forEach(function(btn) {
        btn.addEventListener('click', async function() {
            const id = parseInt(this.dataset.id, 10);
            const nuovoRuolo = this.dataset.ruolo;
            if (!confirm('Vuoi cambiare il ruolo di questo utente in "' + nuovoRuolo + '"?')) return;
            try {
                await putJson('/utenti/' + id + '/ruolo', { ruolo: nuovoRuolo });
                mostraToast('Ruolo aggiornato a ' + nuovoRuolo + '!', 'success');
                caricaUtentiAdmin();
            } catch (err) {
                mostraToast('Errore: ' + err.message, 'error');
            }
        });
    });

    renderPaginazione('pag-utenti-admin', paginaUtenti, lista.length, function(p) {
        paginaUtenti = p;
        renderRigheUtenti();
    });
}

// Statistiche, incassi e recensioni
async function caricaStatisticheAdmin() {
    const contenuto = document.getElementById('contenuto-statistiche');
    const boxRecensioni = document.getElementById('lista-recensioni-admin');
    try {
        const stats = await getStatistiche();
        nascondiCaricamento('stato-statistiche');

        document.getElementById('stat-prenotazioni').textContent = stats.totale_prenotazioni || 0;
        document.getElementById('stat-visitatori').textContent = stats.visitatori_totali || 0;
        document.getElementById('stat-incassi').textContent = Number(stats.incassi_totali || 0).toFixed(2).replace('.', ',') + ' €';
        document.getElementById('stat-recensioni').textContent = (stats.totale_recensioni || 0) + ' (' + Number(stats.media_voti || 0).toFixed(1) + '★)';
        document.getElementById('stat-riempimento').textContent = (stats.tasso_riempimento || 0) + '%';
        document.getElementById('stat-cancellazione').textContent = (stats.tasso_cancellazione || 0) + '%';
        document.getElementById('stat-utenti').textContent = stats.totale_utenti || 0;
        const elOnline = document.getElementById('stat-online');
        if (elOnline) elOnline.textContent = stats.utenti_online || 0;

        if (stats.storico_online) disegnaGraficoOnline(stats.storico_online);

        const avvisoPieni = document.getElementById('avviso-quasi-pieni');
        if (avvisoPieni && stats.eventi_quasi_pieni && stats.eventi_quasi_pieni.length > 0) {
            const nomi = stats.eventi_quasi_pieni.map(function(e) { return e.titolo + ' (' + e.rimasti + ' rimasti)'; }).join(', ');
            avvisoPieni.innerHTML = '<div class="alert alert-warning"><strong>Attenzione posti in esaurimento:</strong> ' + nomi + '</div>';
            avvisoPieni.style.display = 'block';
        }

        if (stats.prenotazioni) disegnaGraficoStati(stats.prenotazioni);
        if (stats.prenotazioni_per_mese) disegnaGraficoMesi(stats.prenotazioni_per_mese);
        if (stats.incassi_per_tipo) disegnaGraficoIncassiTipo(stats.incassi_per_tipo);

        let html = '';
        if (stats.prenotazioni && stats.prenotazioni.length > 0) {
            html += '<h3 style="margin-bottom: 10px;">Prenotazioni per stato</h3>';
            html += '<div class="table-container" style="margin-bottom: 24px;"><table class="table"><thead><tr><th>Stato</th><th>Totale</th></tr></thead><tbody>';
            for (const r of stats.prenotazioni) {
                const badge = r.stato === 'confermata' ? 'badge-success' : 'badge-error';
                html += '<tr><td><span class="badge ' + badge + '">' + r.stato + '</span></td><td><strong>' + r.n + '</strong></td></tr>';
            }
            html += '</tbody></table></div>';
        }
        if (stats.voti && stats.voti.length > 0) {
            html += '<h3 style="margin-bottom: 10px;">Voti medi per tipologia</h3>';
            html += '<div class="table-container"><table class="table"><thead><tr><th>Tipologia</th><th>Media voti</th><th>Feedback</th></tr></thead><tbody>';
            for (const v of stats.voti) {
                html += '<tr><td>' + v.tipo + '</td><td><strong>' + Number(v.media).toFixed(1) + ' / 5</strong></td><td>' + v.n + '</td></tr>';
            }
            html += '</tbody></table></div>';
        }
        if (contenuto) {
            contenuto.innerHTML = html || '<p class="text-muted">Nessun dato disponibile.</p>';
            contenuto.style.display = 'block';
        }

        if (boxRecensioni) {
            const rec = stats.ultime_recensioni || [];
            if (!rec.length) {
                boxRecensioni.innerHTML = '<p class="text-muted">Nessuna recensione presente.</p>';
            } else {
                let rHtml = '<div class="table-container"><table class="table"><thead><tr><th>Utente</th><th>Evento</th><th>Voto</th><th>Commento</th></tr></thead><tbody>';
                for (const f of rec) {
                    rHtml += '<tr><td><strong>' + f.utente + '</strong></td><td>' + f.evento + '</td><td>' + f.voto + ' / 5</td><td>' + (f.commento || '-') + '</td></tr>';
                }
                rHtml += '</tbody></table></div>';
                boxRecensioni.innerHTML = rHtml;
            }
        }
    } catch (err) {
        mostraErrore('stato-statistiche', 'Impossibile caricare le statistiche: ' + err.message);
    }
}

// Gestione richieste modifica prenotazione
async function caricaRichiesteAdmin() {
    const box = document.getElementById('lista-richieste-admin');
    if (!box) return;
    try {
        const richieste = await getJson('/richieste-modifica');
        if (!richieste.length) {
            box.innerHTML = '<p class="text-muted">Nessuna richiesta di modifica presente.</p>';
            return;
        }

        let html = '<div class="table-container"><table class="table"><thead><tr><th>Utente</th><th>Evento</th><th>Persone</th><th>Messaggio</th><th>Stato</th><th>Risposta e Azioni</th></tr></thead><tbody>';
        for (const r of richieste) {
            const badge = r.stato === 'accettata' ? 'badge-success' : (r.stato === 'rifiutata' ? 'badge-error' : 'badge-warning');
            html += '<tr>';
            html += '<td><strong>' + r.utente + '</strong><br><span class="text-xs text-muted">' + r.email_utente + '</span></td>';
            html += '<td>' + r.evento + '</td>';
            html += '<td>' + r.persone_attuali + ' &rarr; <strong>' + r.nuove_persone + '</strong></td>';
            html += '<td>' + (r.messaggio_utente || '-') + '</td>';
            html += '<td><span class="badge ' + badge + '">' + r.stato + '</span></td>';
            if (r.stato === 'in_attesa') {
                html += '<td>' +
                    '<input type="text" class="form-input" id="risp-rich-' + r.id + '" placeholder="Risposta al visitatore..." style="height: 30px; margin-bottom: 6px; font-size: 0.85rem;">' +
                    '<div style="display: flex; gap: 6px;">' +
                    '  <button type="button" class="btn btn-primary btn-sm btn-risp-rich" data-id="' + r.id + '" data-azione="accettata">Accetta</button>' +
                    '  <button type="button" class="btn btn-danger btn-sm btn-risp-rich" data-id="' + r.id + '" data-azione="rifiutata">Rifiuta</button>' +
                    '</div></td>';
            } else {
                html += '<td class="text-sm text-muted">' + (r.risposta_operatore || 'Elaborata') + '</td>';
            }
            html += '</tr>';
        }
        html += '</tbody></table></div>';
        box.innerHTML = html;

        box.querySelectorAll('.btn-risp-rich').forEach(function(btn) {
            btn.addEventListener('click', async function() {
                const id = parseInt(this.dataset.id, 10);
                const azione = this.dataset.azione;
                const risposta = (document.getElementById('risp-rich-' + id)?.value || '').trim();
                try {
                    await postJson('/richieste-modifica/' + id + '/rispondi', { azione: azione, risposta: risposta });
                    mostraToast('Richiesta ' + azione + '!', 'success');
                    caricaRichiesteAdmin();
                    caricaPrenotazioniAdmin();
                    caricaEventiAdmin();
                } catch (err) {
                    mostraToast('Errore: ' + err.message, 'error');
                }
            });
        });
    } catch (err) {
        box.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
    }
}

// Avvio
document.addEventListener('DOMContentLoaded', async function() {
    const ruolo = localStorage.getItem('ruolo');
    const pannello = document.getElementById('pannello-operatore');
    const avviso = document.getElementById('avviso-accesso');
    const btnLogout = document.getElementById('btn-logout');

    // Verifica sia localStorage sia la sessione reale sul server prima di mostrare il CRM
    let autorizzato = false;
    if (ruolo === 'operatore') {
        try {
            await getStatistiche();
            autorizzato = true;
        } catch (err) {
            localStorage.removeItem('ruolo');
        }
    }

    if (!autorizzato) {
        if (pannello) pannello.style.display = 'none';
        if (avviso) avviso.style.display = 'block';
        if (btnLogout) btnLogout.style.display = 'none';
        return;
    }

    if (pannello) pannello.style.display = 'grid';

    inizializzaMenuCrm();
    caricaEventiAdmin();
    caricaStatisticheAdmin();
    caricaOpereAdmin();
    caricaUtentiAdmin();
    caricaPrenotazioniAdmin();
    caricaRichiesteAdmin();

    const btnCsv = document.getElementById('btn-esporta-csv');
    if (btnCsv) btnCsv.addEventListener('click', esportaPrenotazioniCsv);

    // Form nuova opera con upload copertina
    const formOpera = document.getElementById('form-opera');
    if (formOpera) {
        formOpera.addEventListener('submit', async function(e) {
            e.preventDefault();
            const btn = formOpera.querySelector('button[type="submit"]');
            impostaBottoneCaricamento(btn, 'Salvataggio...');
            try {
                let urlImg = null;
                const fileInput = document.getElementById('immagine-opera');
                if (fileInput && fileInput.files.length > 0) {
                    urlImg = await uploadImmagine(fileInput.files[0]);
                }
                await postOpera({
                    titolo: document.getElementById('op-titolo').value.trim(),
                    autore: document.getElementById('op-autore').value.trim(),
                    anno: parseInt(document.getElementById('op-anno').value, 10) || null,
                    sala: document.getElementById('op-sala').value.trim(),
                    descrizione: document.getElementById('op-descrizione').value.trim(),
                    immagine: urlImg
                });
                mostraToast('Opera aggiunta al catalogo!', 'success');
                formOpera.reset();
                caricaOpereAdmin();
            } catch (err) {
                mostraToast('Errore: ' + err.message, 'error');
            } finally {
                ripristinaBottone(btn);
            }
        });
    }

    // Carica e salva configurazione SMTP da browser
    getJson('/email/config').then(function(cfg) {
        if (document.getElementById('smtp-host')) document.getElementById('smtp-host').value = cfg.host || '';
        if (document.getElementById('smtp-port')) document.getElementById('smtp-port').value = cfg.port || 587;
        if (document.getElementById('smtp-user')) document.getElementById('smtp-user').value = cfg.user || '';
        if (document.getElementById('smtp-from')) document.getElementById('smtp-from').value = cfg.from_addr || '';
    }).catch(function() {});

    const formSmtp = document.getElementById('form-smtp-config');
    if (formSmtp) {
        formSmtp.addEventListener('submit', async function(e) {
            e.preventDefault();
            const btn = formSmtp.querySelector('button[type="submit"]');
            impostaBottoneCaricamento(btn, 'Salvataggio...');
            try {
                await postJson('/email/config', {
                    host: document.getElementById('smtp-host').value.trim(),
                    port: parseInt(document.getElementById('smtp-port').value, 10) || 587,
                    user: document.getElementById('smtp-user').value.trim(),
                    password: document.getElementById('smtp-pass').value,
                    from_addr: document.getElementById('smtp-from').value.trim()
                });
                document.getElementById('smtp-pass').value = '';
                mostraToast('Configurazione SMTP salvata!', 'success');
            } catch (err) {
                mostraToast('Errore salvataggio SMTP: ' + err.message, 'error');
            } finally {
                ripristinaBottone(btn);
            }
        });
    }

    // Form test email SMTP
    const formEmailTest = document.getElementById('form-email-test');
    if (formEmailTest) {
        formEmailTest.addEventListener('submit', async function(e) {
            e.preventDefault();
            const dest = document.getElementById('email-test-dest').value.trim();
            const btn = formEmailTest.querySelector('button[type="submit"]');
            impostaBottoneCaricamento(btn, 'Invio...');
            try {
                const res = await inviaEmailTest(dest);
                mostraToast(res.messaggio || 'Operazione completata', res.inviata ? 'success' : 'info');
            } catch (err) {
                mostraToast('Errore SMTP: ' + err.message, 'error');
            } finally {
                ripristinaBottone(btn);
            }
        });
    }

    // Filtri DataTable
    ['dt-eventi-cerca', 'dt-eventi-tipo', 'dt-eventi-ordina'].forEach(function(id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener(id.includes('cerca') ? 'input' : 'change', function() { paginaEventi = 1; renderTabellaEventi(); });
    });
    ['dt-opere-cerca', 'dt-opere-sala', 'dt-opere-ordina'].forEach(function(id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener(id.includes('cerca') ? 'input' : 'change', function() { paginaOpere = 1; renderTabellaOpere(); });
    });
    ['dt-utenti-cerca', 'dt-utenti-ruolo'].forEach(function(id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener(id.includes('cerca') ? 'input' : 'change', function() { paginaUtenti = 1; renderTabellaUtenti(); });
    });

    if (btnLogout) {
        btnLogout.addEventListener('click', async function() {
            await eseguiLogout();
            mostraToast('Disconnessione effettuata.', 'info');
            setTimeout(function() { window.location.href = 'index.html'; }, 600);
        });
    }

    const btnGps = document.getElementById('btn-mia-posizione');
    if (btnGps) btnGps.addEventListener('click', usaPosizioneAttuale);

    const formEvento = document.getElementById('form-evento');
    if (formEvento) {
        formEvento.addEventListener('submit', async function(e) {
            e.preventDefault();
            const msg = document.getElementById('messaggio-evento');
            const btn = formEvento.querySelector('button[type="submit"]');
            if (msg) msg.innerHTML = '';

            const latVal = document.getElementById('lat').value.trim();
            const lngVal = document.getElementById('lng').value.trim();
            const datiEvento = {
                titolo: document.getElementById('titolo').value.trim(),
                descrizione: document.getElementById('descrizione').value.trim(),
                tipo: document.getElementById('tipo').value,
                data_ora: document.getElementById('data_ora').value,
                posti_totali: parseInt(document.getElementById('posti_totali').value, 10),
                prezzo: parseFloat(document.getElementById('prezzo').value),
                luogo: document.getElementById('luogo').value.trim() || null,
                indirizzo: document.getElementById('indirizzo').value.trim() || null,
                lat: latVal !== '' ? parseFloat(latVal) : null,
                lng: lngVal !== '' ? parseFloat(lngVal) : null
            };

            if (!datiEvento.titolo || !datiEvento.data_ora || !datiEvento.descrizione) {
                mostraToast('Compila tutti i campi obbligatori.', 'error');
                return;
            }

            impostaBottoneCaricamento(btn, 'Salvataggio...');
            try {
                const fileEv = document.getElementById('immagine-evento');
                if (fileEv && fileEv.files.length > 0) {
                    datiEvento.immagine = await uploadImmagine(fileEv.files[0]);
                }
                await postEvento(datiEvento);
                mostraToast('Evento creato con successo!', 'success');
                formEvento.reset();
                if (markerPicker && mappaPicker) { mappaPicker.removeLayer(markerPicker); markerPicker = null; }
                caricaEventiAdmin();
                caricaStatisticheAdmin();
            } catch (err) {
                mostraToast('Errore: ' + err.message, 'error');
            } finally {
                ripristinaBottone(btn);
            }
        });
    }
});
