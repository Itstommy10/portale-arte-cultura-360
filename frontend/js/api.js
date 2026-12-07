// Funzioni di base per comunicare con il backend REST
const API_URL = '/api';

async function getJson(url) {
    const ris = await fetch(API_URL + url);
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || 'Errore nella richiesta');
    }
    return data;
}

async function postJson(url, body) {
    const ris = await fetch(API_URL + url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || 'Errore nella richiesta');
    }
    return data;
}

async function putJson(url, body) {
    const ris = await fetch(API_URL + url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || 'Errore nella richiesta');
    }
    return data;
}

async function deleteJson(url) {
    const ris = await fetch(API_URL + url, { method: 'DELETE' });
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || 'Errore nella richiesta');
    }
    return data;
}

// Chiamate API specifiche del portale
async function getEventi() { return getJson('/eventi'); }
async function getEvento(id) { return getJson('/eventi/' + id); }
async function postEvento(evento) { return postJson('/eventi', evento); }
async function putEvento(id, evento) { return putJson('/eventi/' + id, evento); }
async function deleteEvento(id) { return deleteJson('/eventi/' + id); }
async function putOpera(id, opera) { return putJson('/opere/' + id, opera); }
async function postOpera(opera) { return postJson('/opere', opera); }
async function getUtenti() { return getJson('/utenti'); }
async function getTuttePrenotazioni() { return getJson('/prenotazioni'); }
async function inviaEmailTest(email) { return postJson('/email/test', { email: email }); }

// Usa FormData (multipart/form-data) perche JSON non supporta file binari come le immagini
async function uploadImmagine(file) {
    const formData = new FormData();
    formData.append('file', file);
    const ris = await fetch(API_URL + '/upload', { method: 'POST', body: formData });
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || 'Errore upload immagine');
    }
    return data.url;
}

async function prenota(eventoId, persone) {
    return postJson('/prenotazioni', { evento_id: eventoId, numero_persone: persone });
}

async function getMiePrenotazioni() { return getJson('/prenotazioni/mie'); }
async function annullaPrenotazione(id) { return deleteJson('/prenotazioni/' + id); }

async function lasciaFeedback(id, voto, commento) {
    return postJson('/feedback', { prenotazione_id: id, voto: voto, commento: commento });
}

async function getOpere(cerca) {
    let url = '/opere';
    if (cerca) {
        url += '?cerca=' + encodeURIComponent(cerca);
    }
    return getJson(url);
}

async function getStatistiche() { return getJson('/statistiche'); }

async function eseguiLogout() {
    try {
        await getJson('/logout');
    } catch (err) {
        // Ignora errori di rete in logout
    }
    localStorage.removeItem('ruolo');
}

// Notifiche toast
function creaToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = 'position: fixed; bottom: 24px; right: 24px; z-index: 1000; display: flex; flex-direction: column; gap: 10px; max-width: 380px;';
    document.body.appendChild(container);
    return container;
}

function mostraToast(messaggio, tipo = 'success') {
    const container = document.getElementById('toast-container') || creaToastContainer();
    // Assicura lo stile del contenitore anche se presente nell'HTML
    if (!container.style.position) {
        container.style.cssText = 'position: fixed; bottom: 24px; right: 24px; z-index: 1000; display: flex; flex-direction: column; gap: 10px; max-width: 380px;';
    }

    const classeTipo = tipo === 'error' ? 'alert-error' : (tipo === 'info' ? 'alert-info' : 'alert-success');
    const toast = document.createElement('div');
    toast.className = 'alert ' + classeTipo;
    toast.style.cssText = 'min-width: 260px; box-shadow: 0 10px 25px -5px rgb(0 0 0 / 0.15); animation: slideUp 250ms ease-out; margin: 0;';
    toast.setAttribute('role', 'status');
    toast.textContent = messaggio;

    container.appendChild(toast);

    setTimeout(function() {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 200ms ease';
        setTimeout(function() { toast.remove(); }, 200);
    }, 3500);
}

// Utility caricamento ed errori
function mostraCaricamento(idElemento, messaggio = 'Caricamento...') {
    const el = document.getElementById(idElemento);
    if (el) {
        el.style.display = 'flex';
        el.innerHTML = '<div class="spinner"></div><p>' + messaggio + '</p>';
    }
}

function nascondiCaricamento(idElemento) {
    const el = document.getElementById(idElemento);
    if (el) {
        el.style.display = 'none';
    }
}

function mostraErrore(idElemento, messaggio) {
    const el = document.getElementById(idElemento);
    if (el) {
        el.style.display = 'block';
        el.innerHTML = '<div class="alert alert-error" style="margin-top: 16px;">' + messaggio + '</div>';
    }
}

// Salva il testo originale di un bottone e mostra lo spinner
function impostaBottoneCaricamento(btn, testoCaricamento) {
    if (!btn) return;
    if (!btn.dataset.testoOriginale) {
        btn.dataset.testoOriginale = btn.innerHTML;
    }
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width: 16px; height: 16px; border-width: 2px; display: inline-block; vertical-align: middle; margin-right: 6px;"></div>' + testoCaricamento;
}

function ripristinaBottone(btn) {
    if (!btn) return;
    btn.disabled = false;
    if (btn.dataset.testoOriginale) {
        btn.innerHTML = btn.dataset.testoOriginale;
    }
}

// Gestione menu mobile nell'header
function inizializzaMenuMobile() {
    const menuToggle = document.querySelector('.menu-toggle');
    const mainNav = document.getElementById('main-nav');
    if (menuToggle && mainNav && !menuToggle.dataset.init) {
        menuToggle.dataset.init = '1';
        menuToggle.addEventListener('click', function() {
            const aperto = mainNav.classList.toggle('open');
            this.setAttribute('aria-expanded', aperto);
        });
    }
}

document.addEventListener('DOMContentLoaded', inizializzaMenuMobile);

// Popup filtro colonna con checkbox e ricerca
function estraiValoriUnici(lista, colonna) {
    const unici = [];
    for (let i = 0; i < lista.length; i++) {
        const valore = String(lista[i][colonna] || '-');
        if (!unici.includes(valore)) {
            unici.push(valore);
        }
    }
    unici.sort();
    return unici;
}

function chiudiPopupFiltro() {
    const esistente = document.getElementById('col-filter-popup-attivo');
    if (esistente) esistente.remove();
}

function apriPopupFiltroColonna(btn, valoriUnici, selezionati, onApplica) {
    chiudiPopupFiltro();

    const rect = btn.getBoundingClientRect();
    const popup = document.createElement('div');
    popup.id = 'col-filter-popup-attivo';
    popup.className = 'col-filter-popup';
    popup.style.top = (rect.bottom + 4) + 'px';
    popup.style.left = Math.min(rect.left, window.innerWidth - 245) + 'px';

    let html = '<input type="search" id="cf-cerca" class="form-input" style="height: 30px; padding: 4px 8px; font-size: 0.8rem;" placeholder="Cerca valore...">';
    html += '<button type="button" id="cf-solo-risultati" class="btn btn-ghost btn-sm" style="width: 100%; margin-top: 4px; font-size: 0.75rem;">Seleziona solo risultati</button>';
    html += '<div class="col-filter-list" id="cf-lista">';
    for (const v of valoriUnici) {
        const checked = (!selezionati || selezionati.length === 0 || selezionati.includes(v)) ? 'checked' : '';
        html += '<label data-val="' + String(v).toLowerCase().replace(/"/g, '&quot;') + '"><input type="checkbox" class="cf-cb" value="' + String(v).replace(/"/g, '&quot;') + '" ' + checked + '> ' + v + '</label>';
    }
    html += '</div>';
    html += '<div style="display: flex; justify-content: space-between; gap: 6px; padding-top: 8px; border-top: 1px solid var(--border);">';
    html += '  <button type="button" id="cf-reset" class="btn btn-secondary btn-sm">Reset</button>';
    html += '  <button type="button" id="cf-applica" class="btn btn-primary btn-sm">Applica</button>';
    html += '</div>';

    popup.innerHTML = html;
    document.body.appendChild(popup);

    const inputCerca = popup.querySelector('#cf-cerca');
    inputCerca.focus();
    inputCerca.addEventListener('input', function() {
        const q = this.value.toLowerCase().trim();
        popup.querySelectorAll('#cf-lista label').forEach(function(lbl) {
            lbl.style.display = lbl.dataset.val.includes(q) ? 'flex' : 'none';
        });
    });

    popup.querySelector('#cf-solo-risultati').addEventListener('click', function() {
        popup.querySelectorAll('#cf-lista label').forEach(function(lbl) {
            const cb = lbl.querySelector('.cf-cb');
            if (cb) cb.checked = (lbl.style.display !== 'none');
        });
    });

    popup.querySelector('#cf-reset').addEventListener('click', function() {
        btn.classList.remove('attivo');
        chiudiPopupFiltro();
        onApplica([]);
    });

    popup.querySelector('#cf-applica').addEventListener('click', function() {
        const scelti = [];
        popup.querySelectorAll('#cf-lista label').forEach(function(lbl) {
            if (lbl.style.display === 'none') return;
            const cb = lbl.querySelector('.cf-cb');
            if (cb && cb.checked) scelti.push(cb.value);
        });
        const tuttiSelezionati = scelti.length === valoriUnici.length;
        if (tuttiSelezionati) {
            btn.classList.remove('attivo');
            onApplica([]);
        } else {
            btn.classList.add('attivo');
            onApplica(scelti);
        }
        chiudiPopupFiltro();
    });

    // Chiudi cliccando fuori
    setTimeout(function() {
        document.addEventListener('click', function chiudiFuori(ev) {
            if (!popup.contains(ev.target) && ev.target !== btn) {
                chiudiPopupFiltro();
                document.removeEventListener('click', chiudiFuori);
            }
        });
    }, 10);
}

// Aggiorna le icone SVG di ordinamento (neutro, crescente, decrescente) sulle intestazioni di tabella
function aggiornaIconeOrdinamento(contenitore, selettore, colAttiva, dir) {
    const svgNeutro = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-left: 4px; opacity: 0.45;" aria-hidden="true"><path d="M7 15l5 5 5-5"/><path d="M7 9l5-5 5 5"/></svg>';
    const svgAsc = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-left: 4px;" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
    const svgDesc = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-left: 4px;" aria-hidden="true"><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg>';
    contenitore.querySelectorAll(selettore).forEach(function(el) {
        let wrap = el.querySelector('.sort-ico-wrap');
        if (!wrap) {
            wrap = document.createElement('span');
            wrap.className = 'sort-ico-wrap';
            el.appendChild(wrap);
        }
        wrap.innerHTML = (el.dataset.col === colAttiva) ? (dir === 1 ? svgAsc : svgDesc) : svgNeutro;
    });
}
