// Script per il catalogo opere (catalogo.html)
let timerRicerca = null;
let opereCaricate = [];
let eventiDisponibili = [];
const PER_PAGINA_CAT = 6;
let paginaCat = 1;
let ordinaCat = { col: 'titolo', dir: 1 };
const filtriCat = { titolo: [], autore: [], anno: [], sala: [] };

// Trova l'evento più coerente con l'opera selezionata
function trovaEventoPerOpera(opera) {
    if (!eventiDisponibili.length) return null;
    const testoOpera = ((opera.titolo || '') + ' ' + (opera.autore || '') + ' ' + (opera.descrizione || '')).toLowerCase();

    // Se è un'opera rinascimentale, collega alla conferenza/visita sul Rinascimento se presente
    if (testoOpera.includes('rinasciment') || testoOpera.includes('leonardo') || testoOpera.includes('botticelli')) {
        const evRin = eventiDisponibili.find(function(e) {
            return (e.titolo || '').toLowerCase().includes('rinasciment');
        });
        if (evRin) return evRin;
    }

    // Altrimenti collega alla prima visita guidata disponibile (es. Visita guidata Pinacoteca)
    return eventiDisponibili.find(function(e) { return e.tipo === 'visita'; }) || eventiDisponibili[0];
}

// Mostra la scheda di dettaglio dell'opera selezionata
function mostraDettaglioOpera(idOpera) {
    const opera = opereCaricate.find(function(o) { return o.id === idOpera; });
    if (!opera) return;

    let box = document.getElementById('scheda-opera');
    if (!box) {
        box = document.createElement('section');
        box.id = 'scheda-opera';
        box.className = 'card mb-4';
        box.style.padding = '24px';
        const lista = document.getElementById('lista-opere');
        if (lista && lista.parentNode) {
            lista.parentNode.insertBefore(box, lista);
        }
    }

    let html = '<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 12px;">';
    html += '  <div>';
    html += '    <span class="badge badge-primary" style="margin-bottom: 8px;">' + (opera.sala || 'Sala non indicata') + '</span>';
    html += '    <h2 style="font-size: 1.5rem; margin: 4px 0;">' + opera.titolo + '</h2>';
    html += '    <p style="color: var(--text-secondary); margin: 0;">' + (opera.autore || 'Autore sconosciuto') + (opera.anno ? ' &middot; ' + opera.anno : '') + '</p>';
    html += '  </div>';
    html += '  <button type="button" id="btn-chiudi-scheda" class="btn btn-secondary btn-sm">Chiudi</button>';
    html += '</div>';

    if (opera.immagine) {
        html += '<img src="' + opera.immagine + '" alt="' + opera.titolo + '" style="max-height: 260px; border-radius: var(--radius); margin-bottom: 16px;">';
    }

    html += '<p style="color: var(--text); line-height: 1.6; margin-bottom: 16px;">' + (opera.descrizione || 'Nessuna descrizione disponibile per questa opera.') + '</p>';

    const eventoCollegato = trovaEventoPerOpera(opera);
    const linkEvento = eventoCollegato ? ('evento.html?id=' + eventoCollegato.id) : 'index.html';
    const testoLink = eventoCollegato ? ('Prenota: ' + eventoCollegato.titolo + ' &rarr;') : 'Vedi eventi &rarr;';

    html += '<div style="display: flex; flex-wrap: wrap; gap: 16px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 0.9rem; color: var(--muted);">';
    html += '  <span><strong>Codice archivio:</strong> OP-' + String(opera.id).padStart(3, '0') + '</span>';
    html += '  <span><strong>Collocazione:</strong> ' + (opera.sala || 'Non indicata') + '</span>';
    html += '  <span><strong>Anno:</strong> ' + (opera.anno || 'N.D.') + '</span>';
    html += '  <a href="' + linkEvento + '" style="margin-left: auto; font-weight: 600;">' + testoLink + '</a>';
    html += '</div>';

    box.innerHTML = html;
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const btnChiudi = document.getElementById('btn-chiudi-scheda');
    if (btnChiudi) {
        btnChiudi.addEventListener('click', function() {
            box.style.display = 'none';
        });
    }
}

async function caricaOpere(testo) {
    const contenitore = document.getElementById('lista-opere');
    const loading = document.getElementById('stato-caricamento');
    const vuoto = document.getElementById('stato-vuoto');
    if (!contenitore) return;

    mostraCaricamento('stato-caricamento', 'Caricamento catalogo opere...');
    contenitore.style.display = 'none';
    if (vuoto) vuoto.style.display = 'none';

    try {
        const opere = await getOpere(testo);
        opereCaricate = opere;
        if (loading) loading.style.display = 'none';

        if (opere.length === 0) {
            if (vuoto) vuoto.style.display = 'block';
            if (testo) mostraToast('Nessuna opera trovata per "' + testo + '".', 'info');
            return;
        }

        if (!contenitore.querySelector('#tbody-catalogo')) {
            contenitore.innerHTML =
                '<div class="card"><div class="table-container"><table class="table"><thead><tr>' +
                '<th><span class="th-filter-wrap"><span class="th-sort-cat" data-col="titolo" style="cursor: pointer;">Titolo</span><button type="button" class="th-filter-btn btn-pop-cat" data-col="titolo" title="Filtra"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
                '<th><span class="th-filter-wrap"><span class="th-sort-cat" data-col="autore" style="cursor: pointer;">Autore</span><button type="button" class="th-filter-btn btn-pop-cat" data-col="autore" title="Filtra"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
                '<th><span class="th-filter-wrap"><span class="th-sort-cat" data-col="anno" style="cursor: pointer;">Anno</span><button type="button" class="th-filter-btn btn-pop-cat" data-col="anno" title="Filtra"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
                '<th><span class="th-filter-wrap"><span class="th-sort-cat" data-col="sala" style="cursor: pointer;">Sala</span><button type="button" class="th-filter-btn btn-pop-cat" data-col="sala" title="Filtra"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button></span></th>' +
                '<th style="width: 110px;">Scheda</th>' +
                '</tr></thead><tbody id="tbody-catalogo"></tbody></table></div></div>' +
                '<div id="pag-catalogo" style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px;"></div>';

            contenitore.querySelectorAll('.btn-pop-cat').forEach(function(btn) {
                btn.addEventListener('click', function(ev) {
                    ev.stopPropagation();
                    const col = this.dataset.col;
                    const unici = estraiValoriUnici(opereCaricate, col);
                    apriPopupFiltroColonna(this, unici, filtriCat[col], function(scelti) {
                        filtriCat[col] = scelti;
                        paginaCat = 1;
                        renderRigheCatalogo();
                    });
                });
            });
            contenitore.querySelectorAll('.th-sort-cat').forEach(function(th) {
                th.addEventListener('click', function() {
                    const c = this.dataset.col;
                    if (ordinaCat.col !== c) {
                        ordinaCat.col = c;
                        ordinaCat.dir = 1;
                    } else if (ordinaCat.dir === 1) {
                        ordinaCat.dir = -1;
                    } else {
                        ordinaCat.col = null;
                        ordinaCat.dir = 1;
                    }
                    aggiornaIconeOrdinamento(contenitore, '.th-sort-cat', ordinaCat.col, ordinaCat.dir);
                    renderRigheCatalogo();
                });
            });
            aggiornaIconeOrdinamento(contenitore, '.th-sort-cat', ordinaCat.col, ordinaCat.dir);
        }

        contenitore.style.display = 'block';
        if (vuoto) vuoto.style.display = 'none';
        paginaCat = 1;
        renderRigheCatalogo();
    } catch (err) {
        if (loading) loading.style.display = 'none';
        mostraErrore('stato-caricamento', 'Errore nel caricamento: ' + err.message);
        mostraToast('Errore nel caricamento del catalogo.', 'error');
    }
}

function renderRigheCatalogo() {
    const tbody = document.getElementById('tbody-catalogo');
    const pagBox = document.getElementById('pag-catalogo');
    if (!tbody) return;

    let lista = opereCaricate.filter(function(o) {
        return (!filtriCat.titolo.length || filtriCat.titolo.includes(String(o.titolo || '-'))) &&
               (!filtriCat.autore.length || filtriCat.autore.includes(String(o.autore || '-'))) &&
               (!filtriCat.anno.length || filtriCat.anno.includes(String(o.anno || '-'))) &&
               (!filtriCat.sala.length || filtriCat.sala.includes(String(o.sala || '-')));
    });

    lista.sort(function(a, b) {
        const va = a[ordinaCat.col] || '';
        const vb = b[ordinaCat.col] || '';
        if (ordinaCat.col === 'anno') return (Number(va) - Number(vb)) * ordinaCat.dir;
        return String(va).localeCompare(String(vb)) * ordinaCat.dir;
    });

    const totPagine = Math.max(1, Math.ceil(lista.length / PER_PAGINA_CAT));
    if (paginaCat > totPagine) paginaCat = totPagine;
    const inizio = (paginaCat - 1) * PER_PAGINA_CAT;
    const visibili = lista.slice(inizio, inizio + PER_PAGINA_CAT);

    let html = '';
    for (const o of visibili) {
        html += '<tr>';
        html += '  <td><a href="#" class="link-opera" data-id="' + o.id + '" style="font-weight: 600; color: var(--text);">' + o.titolo + '</a></td>';
        html += '  <td>' + (o.autore || '-') + '</td>';
        html += '  <td>' + (o.anno || '-') + '</td>';
        html += '  <td><span class="badge badge-outline">' + (o.sala || 'Non indicata') + '</span></td>';
        html += '  <td><button type="button" class="btn btn-secondary btn-sm btn-dettaglio-opera" data-id="' + o.id + '">Dettagli</button></td>';
        html += '</tr>';
    }
    tbody.innerHTML = visibili.length ? html : '<tr><td colspan="5" class="text-muted">Nessuna opera corrisponde ai filtri.</td></tr>';

    tbody.querySelectorAll('.btn-dettaglio-opera, .link-opera').forEach(function(el) {
        el.addEventListener('click', function(e) {
            e.preventDefault();
            mostraDettaglioOpera(parseInt(this.dataset.id, 10));
        });
    });

    if (pagBox) {
        pagBox.innerHTML =
            '<span class="text-sm text-muted">Pagina ' + paginaCat + ' di ' + totPagine + ' (' + lista.length + ' opere)</span>' +
            '<div style="display: flex; gap: 8px;">' +
            '  <button type="button" class="btn btn-secondary btn-sm" id="cat-prev" ' + (paginaCat <= 1 ? 'disabled' : '') + '>Precedente</button>' +
            '  <button type="button" class="btn btn-secondary btn-sm" id="cat-next" ' + (paginaCat >= totPagine ? 'disabled' : '') + '>Successiva</button>' +
            '</div>';
        document.getElementById('cat-prev').onclick = function() { if (paginaCat > 1) { paginaCat--; renderRigheCatalogo(); } };
        document.getElementById('cat-next').onclick = function() { if (paginaCat < totPagine) { paginaCat++; renderRigheCatalogo(); } };
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const btn = document.getElementById('btn-cerca');
    const input = document.getElementById('cerca');

    if (btn && input) {
        btn.addEventListener('click', function() {
            caricaOpere(input.value.trim());
        });

        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                clearTimeout(timerRicerca);
                caricaOpere(input.value.trim());
            }
        });

        // Ricerca automatica mentre l'utente digita (con breve attesa)
        input.addEventListener('input', function() {
            clearTimeout(timerRicerca);
            timerRicerca = setTimeout(function() {
                caricaOpere(input.value.trim());
            }, 350);
        });
    }

    // Carica gli eventi per collegare ogni opera all'evento corrispondente
    getEventi().then(function(ev) {
        eventiDisponibili = ev;
    }).catch(function() {
        eventiDisponibili = [];
    });

    caricaOpere('');
});
