// Gestione elenco eventi, filtri e mappa (index.html ed evento.html)

// Stato globale
let tuttiEventi = [];
const PER_PAGINA_EVENTI = 5;
let paginaEventi = 1;
let mapEventi = null;
let mapEvento = null;
let markerCluster = null;

// Costanti per mappa
const DEFAULT_CENTER = [41.9028, 12.4964]; // Roma
const DEFAULT_ZOOM = 6;
const ICON_EVENTO = typeof L !== 'undefined' ? L.divIcon({
    className: "custom-marker",
    html: "<svg viewBox='0 0 24 24' fill='#1f4e5f' stroke='white' stroke-width='2'><path d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/><circle cx='12' cy='10' r='3' fill='white'/></svg>",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -30]
}) : null;

const TIPO_LABELS = {
    'visita': 'Visita guidata',
    'laboratorio': 'Laboratorio',
    'conferenza': 'Conferenza'
};

const TIPO_BADGE = {
    'visita': 'badge-primary',
    'laboratorio': 'badge-success',
    'conferenza': 'badge-secondary'
};

const TIPO_ICONS = {
    'visita': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    'laboratorio': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 3.5"/></svg>',
    'conferenza': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
};

// Utility per formattare date
function formatDate(dateStr, options = {}) {
    const defaultOpts = { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    const opts = { ...defaultOpts, ...options };
    try {
        return new Date(dateStr).toLocaleString('it-IT', opts);
    } catch {
        return dateStr;
    }
}

function formatDateShort(dateStr) {
    try {
        return new Date(dateStr).toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit' });
    } catch {
        return dateStr;
    }
}

function formatPrice(price) {
    if (price === 0 || price === '0' || price === '0.00') return '<span class="badge badge-success">Gratuito</span>';
    return Number(price).toFixed(2).replace('.', ',') + ' €';
}

function getTipoLabel(tipo) {
    return TIPO_LABELS[tipo] || tipo;
}

function getTipoBadge(tipo) {
    return TIPO_BADGE[tipo] || 'badge-outline';
}

function getTipoIcon(tipo) {
    return TIPO_ICONS[tipo] || '';
}

// Rendering eventi
function renderEventCard(e) {
    const data = formatDate(e.data_ora);
    const tipoLabel = getTipoLabel(e.tipo);
    const badgeClass = getTipoBadge(e.tipo);
    const tipoIcon = getTipoIcon(e.tipo);
    const postiLiberi = e.posti_totali - e.occupati;
    const postiClass = postiLiberi > 5 ? '' : (postiLiberi > 0 ? 'style="color: var(--warning);"' : 'style="color: var(--error);"');
    const prezzoNum = Number(e.prezzo || 0);
    const prezzoHtml = prezzoNum > 0 ? formatPrice(prezzoNum) : '<span class="badge badge-success">Gratuito</span>';

    // Immagine copertina reale se presente, altrimenti placeholder
    const placeholderSvg = encodeURIComponent('<svg viewBox="0 0 400 250" xmlns="http://www.w3.org/2000/svg"><rect fill="' + (e.tipo === 'visita' ? '#e8f0f8' : e.tipo === 'laboratorio' ? '#e6f4ea' : '#edf2f7') + '" width="400" height="250"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Segoe UI, Arial" font-size="18" fill="#2c5282" opacity="0.7">' + tipoLabel + '</text></svg>');
    const imgSrc = e.immagine ? e.immagine : ('data:image/svg+xml,' + placeholderSvg);

    let html = '<article class="card" role="listitem" data-id="' + e.id + '">';
    html += '  <div class="card-header">';
    html += '    <img class="card-image" src="' + imgSrc + '" alt="' + e.titolo.replace(/"/g, '&quot;') + '" loading="lazy">';
    html += '    <span class="card-badge badge ' + badgeClass + '">' + tipoIcon + tipoLabel + '</span>';
    html += '  </div>';
    html += '  <div class="card-body">';
    html += '    <h2 class="card-title"><a href="evento.html?id=' + e.id + '">' + e.titolo + '</a></h2>';
    html += '    <div class="card-meta">';
    html += '      <span class="card-meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' + data + '</span>';
    html += '      <span class="card-meta-item" ' + postiClass + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>' + postiLiberi + ' / ' + e.posti_totali + '</span>';
    html += '    </div>';
    html += '    <p class="card-description">' + (e.descrizione || 'Nessuna descrizione disponibile') + '</p>';
    html += '  </div>';
    html += '  <div class="card-footer">';
    html += '    <span class="card-price' + (prezzoNum === 0 ? ' free' : '') + '">' + prezzoHtml + '</span>';
    html += '    <div class="card-actions">';
    html += '      <a href="evento.html?id=' + e.id + '" class="btn btn-primary btn-sm">Dettagli</a>';
    if (postiLiberi > 0) {
        html += '      <button class="btn btn-secondary btn-sm btn-prenota-rapida" data-id="' + e.id + '" data-title="' + e.titolo.replace(/"/g, '&quot;') + '">Prenota</button>';
    } else {
        html += '      <button class="btn btn-secondary btn-sm" disabled>Esaurito</button>';
    }
    html += '    </div>';
    html += '  </div>';
    html += '</article>';
    return html;
}

function renderEventiSkeleton(count) {
    let html = '';
    for (let i = 0; i < count; i++) {
        html += '<article class="card skeleton-card">';
        html += '  <div class="card-header skeleton skeleton-image"></div>';
        html += '  <div class="card-body">';
        html += '    <div class="skeleton skeleton-title"></div>';
        html += '    <div class="skeleton skeleton-text"></div>';
        html += '    <div class="skeleton skeleton-text"></div>';
        html += '    <div class="skeleton skeleton-text" style="width: 80%;"></div>';
        html += '  </div>';
        html += '  <div class="card-footer">';
        html += '    <div class="skeleton" style="width: 80px; height: 24px; border-radius: 8px;"></div>';
        html += '  </div>';
        html += '</article>';
    }
    return html;
}

function aggiornaListaEventi() {
    const lista = document.getElementById('lista-eventi');
    const loading = document.getElementById('stato-caricamento');
    const vuoto = document.getElementById('stato-vuoto');
    const mapSection = document.getElementById('map-section');
    if (!lista) return;

    // Applica filtri
    let filtrati = [...tuttiEventi];
    
    const tipoFilter = document.getElementById('filter-tipo')?.value || '';
    const dataFilter = document.getElementById('filter-data')?.value || '';
    const prezzoFilter = document.getElementById('filter-prezzo')?.value || '';
    const searchFilter = document.getElementById('hero-search')?.value?.toLowerCase().trim() || '';
    
    if (tipoFilter) filtrati = filtrati.filter(e => e.tipo === tipoFilter);
    
    if (dataFilter) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        filtrati = filtrati.filter(e => {
            const eventDate = new Date(e.data_ora);
            switch (dataFilter) {
                case 'oggi': return eventDate >= today && eventDate < new Date(today.getTime() + 86400000);
                case 'settimana': return eventDate >= today && eventDate < new Date(today.getTime() + 7 * 86400000);
                case 'mese': return eventDate >= today && eventDate < new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
                case 'futuro': return eventDate >= today && eventDate < new Date(today.getTime() + 90 * 86400000);
                default: return true;
            }
        });
    }
    
    if (prezzoFilter) {
        filtrati = filtrati.filter(e => {
            switch (prezzoFilter) {
                case 'gratis': return e.prezzo === 0;
                case 'sotto-20': return e.prezzo > 0 && e.prezzo < 20;
                case 'sopra-20': return e.prezzo >= 20;
                default: return true;
            }
        });
    }
    
    if (searchFilter) {
        filtrati = filtrati.filter(e => 
            e.titolo.toLowerCase().includes(searchFilter) ||
            (e.descrizione || '').toLowerCase().includes(searchFilter) ||
            getTipoLabel(e.tipo).toLowerCase().includes(searchFilter)
        );
    }

    // Ordinamento
    const sortBy = document.getElementById('sort-by')?.value || 'data-asc';
    filtrati.sort((a, b) => {
        switch (sortBy) {
            case 'data-asc': return new Date(a.data_ora) - new Date(b.data_ora);
            case 'data-desc': return new Date(b.data_ora) - new Date(a.data_ora);
            case 'prezzo-asc': return a.prezzo - b.prezzo;
            case 'prezzo-desc': return b.prezzo - a.prezzo;
            case 'titolo-asc': return a.titolo.localeCompare(b.titolo);
            default: return 0;
        }
    });

    loading.style.display = 'none';
    
    const pagBox = document.getElementById('paginazione-eventi');

    if (filtrati.length === 0) {
        lista.style.display = 'none';
        if (pagBox) pagBox.style.display = 'none';
        vuoto.style.display = 'block';
        mapSection.style.display = 'none';
        return;
    }
    
    vuoto.style.display = 'none';

    // Paginazione: mostra 5 eventi per pagina
    const totalePagine = Math.max(1, Math.ceil(filtrati.length / PER_PAGINA_EVENTI));
    if (paginaEventi > totalePagine) paginaEventi = totalePagine;
    const inizio = (paginaEventi - 1) * PER_PAGINA_EVENTI;
    const visibili = filtrati.slice(inizio, inizio + PER_PAGINA_EVENTI);
    
    // Render card della pagina corrente
    let html = '';
    for (const e of visibili) {
        html += renderEventCard(e);
    }
    lista.innerHTML = html;
    lista.style.display = 'grid';

    // Controlli paginazione
    if (pagBox) {
        pagBox.style.display = 'flex';
        pagBox.innerHTML =
            '<span class="text-sm text-muted">Pagina ' + paginaEventi + ' di ' + totalePagine + ' (' + filtrati.length + ' eventi)</span>' +
            '<div style="display: flex; gap: 8px;">' +
            '  <button type="button" class="btn btn-secondary btn-sm" id="ev-prev" ' + (paginaEventi <= 1 ? 'disabled' : '') + '>Precedente</button>' +
            '  <button type="button" class="btn btn-secondary btn-sm" id="ev-next" ' + (paginaEventi >= totalePagine ? 'disabled' : '') + '>Successiva</button>' +
            '</div>';
        document.getElementById('ev-prev').onclick = function() {
            if (paginaEventi > 1) { paginaEventi--; aggiornaListaEventi(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        };
        document.getElementById('ev-next').onclick = function() {
            if (paginaEventi < totalePagine) { paginaEventi++; aggiornaListaEventi(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        };
    }
    
    // Event listeners per prenotazione rapida
    lista.querySelectorAll('.btn-prenota-rapida').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.dataset.id;
            const title = this.dataset.title;
            window.location.href = 'evento.html?id=' + id;
        });
    });
    
    // Aggiorna mappa se visibile
    if (mapSection.style.display !== 'none') {
        aggiornaMappaEventi(filtrati);
    }
}

// Mappa eventi (lista)
function initMapEventi() {
    const mapDiv = document.getElementById('map-eventi');
    if (!mapDiv) return;
    
    mapEventi = L.map('map-eventi', {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: true,
        scrollWheelZoom: false
    });
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18
    }).addTo(mapEventi);
    
    if (typeof L.markerClusterGroup === 'function') {
        markerCluster = L.markerClusterGroup({
            iconCreateFunction: function(cluster) {
                const count = cluster.getChildCount();
                return L.divIcon({
                    html: '<div class="marker-cluster"><span>' + count + '</span></div>',
                    className: '',
                    iconSize: [40, 40]
                });
            },
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false
        });
    } else {
        markerCluster = L.layerGroup();
    }
    mapEventi.addLayer(markerCluster);
}

function aggiornaMappaEventi(eventi) {
    if (!mapEventi || !markerCluster) return;
    
    markerCluster.clearLayers();
    
    const bounds = [];
    eventi.forEach(e => {
        const lat = Number(e.lat);
        const lng = Number(e.lng);
        if (e.lat && e.lng && !isNaN(lat) && !isNaN(lng)) {
            const marker = L.marker([lat, lng], { icon: ICON_EVENTO });
            const postiLiberi = e.posti_totali - e.occupati;
            const prezzoNum = Number(e.prezzo || 0);
            const popupHtml = 
                '<div style="min-width: 200px;">' +
                '<h4 style="margin: 0 0 6px; font-size: 1rem;">' + e.titolo + '</h4>' +
                (e.luogo ? '<p style="margin: 0 0 4px; color: #4b5563; font-size: 0.85rem;"><strong>' + e.luogo + '</strong></p>' : '') +
                '<p style="margin: 0 0 4px; color: #666; font-size: 0.85rem;">' + getTipoLabel(e.tipo) + ' &middot; ' + formatDate(e.data_ora) + '</p>' +
                '<p style="margin: 0 0 8px; font-weight: 600; color: ' + (prezzoNum === 0 ? '#2a7a52' : '#1f4e5f') + ';">' + (prezzoNum === 0 ? 'Gratuito' : formatPrice(prezzoNum)) + ' &middot; ' + postiLiberi + ' posti liberi</p>' +
                '<a href="evento.html?id=' + e.id + '" class="btn btn-primary btn-sm btn-block" style="text-align: center; color: white;">Vedi dettagli</a>' +
                '</div>';
            marker.bindPopup(popupHtml);
            markerCluster.addLayer(marker);
            bounds.push([lat, lng]);
        }
    });
    
    if (bounds.length > 0) {
        mapEventi.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
}

function toggleMappaEventi() {
    const mapSection = document.getElementById('map-section');
    const layout = document.getElementById('eventi-layout');
    const btn = document.getElementById('toggle-map-btn');
    if (!mapSection) return;
    
    if (mapSection.style.display === 'none') {
        mapSection.style.display = 'block';
        if (layout) layout.classList.add('con-mappa');
        if (!mapEventi) initMapEventi();
        setTimeout(() => {
            if (mapEventi) mapEventi.invalidateSize();
            aggiornaMappaEventi(tuttiEventi);
        }, 100);
        if (btn) btn.textContent = 'Nascondi mappa';
    } else {
        mapSection.style.display = 'none';
        if (layout) layout.classList.remove('con-mappa');
        if (btn) btn.textContent = 'Mostra mappa';
    }
}

// Mappa evento singolo (dettaglio)
function initMapEvento(lat, lng, titolo, indirizzo) {
    const mapDiv = document.getElementById('map-evento');
    if (!mapDiv) return;

    const latNum = Number(lat);
    const lngNum = Number(lng);

    // Mostra prima il contenitore così Leaflet calcola correttamente le dimensioni
    document.getElementById('map-section-event').style.display = 'block';
    document.getElementById('map-info').style.display = 'block';
    document.getElementById('map-indirizzo').textContent = indirizzo || 'Indirizzo non disponibile';

    if (mapEvento) {
        mapEvento.remove();
        mapEvento = null;
    }

    mapEvento = L.map('map-evento', {
        center: [latNum, lngNum],
        zoom: 15,
        zoomControl: true,
        scrollWheelZoom: true
    });
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18
    }).addTo(mapEvento);
    
    const marker = L.marker([latNum, lngNum], { icon: ICON_EVENTO }).addTo(mapEvento);
    marker.bindPopup('<strong>' + titolo + '</strong><br>' + (indirizzo || '')).openPopup();

    // Forza il ricalcolo delle dimensioni dei tile dopo il rendering
    setTimeout(function() {
        if (mapEvento) mapEvento.invalidateSize();
    }, 150);
    
    // Navigazione Google Maps
    const btnNav = document.getElementById('btn-naviga');
    if (btnNav) {
        btnNav.onclick = function() {
            window.open('https://www.google.com/maps/dir/?api=1&destination=' + latNum + ',' + lngNum, '_blank');
        };
    }

    // Condividi posizione (Web Share API o copia link)
    const btnCondividi = document.getElementById('btn-condividi-luogo');
    if (btnCondividi) {
        btnCondividi.onclick = function() {
            const testo = titolo + ' - ' + (indirizzo || '') + ' (' + window.location.href + ')';
            if (navigator.share) {
                navigator.share({ title: titolo, text: indirizzo || titolo, url: window.location.href }).catch(function() {});
            } else {
                navigator.clipboard.writeText(testo);
                mostraToast('Link e posizione copiati per la condivisione!', 'success');
            }
        };
    }

    // Copia indirizzo
    const btnCopiaInd = document.getElementById('btn-copia-indirizzo');
    if (btnCopiaInd) {
        btnCopiaInd.onclick = function() {
            navigator.clipboard.writeText(indirizzo || titolo);
            mostraToast('Indirizzo copiato negli appunti!', 'success');
        };
    }

    // Copia coordinate GPS
    const btnCopiaGps = document.getElementById('btn-copia-gps');
    if (btnCopiaGps) {
        btnCopiaGps.onclick = function() {
            navigator.clipboard.writeText(latNum.toFixed(6) + ', ' + lngNum.toFixed(6));
            mostraToast('Coordinate GPS copiate!', 'success');
        };
    }

    // Calcola distanza in linea d'aria dalla posizione dell'utente
    const btnDistanza = document.getElementById('btn-distanza');
    const elDistanza = document.getElementById('map-distanza');
    if (btnDistanza) {
        btnDistanza.onclick = function() {
            if (!navigator.geolocation) {
                mostraToast('Geolocalizzazione non supportata.', 'error');
                return;
            }
            impostaBottoneCaricamento(btnDistanza, 'Calcolo...');
            navigator.geolocation.getCurrentPosition(
                function(pos) {
                    // Formula di Haversine: calcola la distanza in km sulla sfera terrestre (R = 6371 km)
                    const R = 6371;
                    const dLat = (latNum - pos.coords.latitude) * Math.PI / 180;
                    const dLng = (lngNum - pos.coords.longitude) * Math.PI / 180;
                    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                        Math.cos(pos.coords.latitude * Math.PI / 180) * Math.cos(latNum * Math.PI / 180) *
                        Math.sin(dLng / 2) * Math.sin(dLng / 2);
                    const km = (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
                    if (elDistanza) {
                        elDistanza.innerHTML = 'Distanza stimata dalla tua posizione: <strong>circa ' + km + ' km</strong>';
                        elDistanza.style.display = 'flex';
                    }
                    ripristinaBottone(btnDistanza);
                },
                function() {
                    mostraToast('Impossibile rilevare la tua posizione.', 'error');
                    ripristinaBottone(btnDistanza);
                }
            );
        };
    }

    // Centra mappa sull'evento
    const btnCentra = document.getElementById('btn-centra-mappa');
    if (btnCentra) {
        btnCentra.onclick = function() {
            if (mapEvento) {
                mapEvento.invalidateSize();
                mapEvento.setView([latNum, lngNum], 15);
            }
        };
    }
}

// Caricamento eventi
async function caricaEventi() {
    const lista = document.getElementById('lista-eventi');
    const loading = document.getElementById('stato-caricamento');
    const vuoto = document.getElementById('stato-vuoto');
    if (!lista) return;

    // Mostra skeleton
    lista.innerHTML = renderEventiSkeleton(6);
    lista.style.display = 'grid';
    loading.style.display = 'none';

    try {
        const eventi = await getEventi();
        tuttiEventi = eventi;
        
        // Aggiorna statistiche hero se presenti
        aggiornaStatisticheHero(eventi);
        
        aggiornaListaEventi();
        
        // Inizializza mappa se sezione visibile
        const mapSection = document.getElementById('map-section');
        if (mapSection && mapSection.style.display !== 'none') {
            if (!mapEventi) initMapEventi();
            setTimeout(() => {
                if (mapEventi) mapEventi.invalidateSize();
                aggiornaMappaEventi(eventi);
            }, 100);
        }
    } catch (err) {
        loading.style.display = 'none';
        mostraErrore('stato-caricamento', 'Errore nel caricamento: ' + err.message);
    }
}

function aggiornaStatisticheHero(eventi) {
    const now = new Date();
    const futuri = eventi.filter(e => new Date(e.data_ora) >= now);
    const tipi = estraiValoriUnici(eventi, 'tipo').length;
    
    const statEventi = document.getElementById('stat-eventi');
    const statSedi = document.getElementById('stat-sedi');
    const statPartecipanti = document.getElementById('stat-partecipanti');
    
    if (statEventi) statEventi.textContent = futuri.length + '+';
    if (statSedi) statSedi.textContent = tipi + '+';
    if (statPartecipanti) statPartecipanti.textContent = '5000+'; // placeholder
}

// Event listeners
function setupEventListeners() {
    // Il menu mobile e' gia gestito da inizializzaMenuMobile() in api.js
    
    // Hero search
    const heroSearch = document.getElementById('hero-search');
    const heroSearchBtn = document.getElementById('hero-search-btn');
    if (heroSearch) {
        heroSearch.addEventListener('input', aggiornaListaEventi);
        heroSearch.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                aggiornaListaEventi();
            }
        });
    }
    if (heroSearchBtn) {
        heroSearchBtn.addEventListener('click', aggiornaListaEventi);
    }
    
    // Filtri
    ['filter-tipo', 'filter-data', 'filter-prezzo', 'sort-by'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', function() { paginaEventi = 1; aggiornaListaEventi(); });
    });
    
    // Reset filtri
    const resetBtn = document.getElementById('reset-filters');
    const clearBtn = document.getElementById('clear-filters-btn');
    if (resetBtn) resetBtn.addEventListener('click', resetFiltri);
    if (clearBtn) clearBtn.addEventListener('click', resetFiltri);
    
    // Toggle mappa (desktop e mobile)
    const toggleMapBtn = document.getElementById('toggle-map-btn');
    if (toggleMapBtn) toggleMapBtn.addEventListener('click', toggleMappaEventi);
    const toggleMapMobile = document.getElementById('toggle-map-btn-mobile');
    if (toggleMapMobile) toggleMapMobile.addEventListener('click', toggleMappaEventi);

    // Toggle toolbar minimal su mobile
    const btnToolbarMob = document.getElementById('toolbar-mobile-toggle');
    const bodyToolbar = document.getElementById('toolbar-body');
    if (btnToolbarMob && bodyToolbar) {
        btnToolbarMob.addEventListener('click', function() {
            bodyToolbar.classList.toggle('aperto');
        });
    }
}

function resetFiltri() {
    document.getElementById('filter-tipo').value = '';
    document.getElementById('filter-data').value = '';
    document.getElementById('filter-prezzo').value = '';
    document.getElementById('sort-by').value = 'data-asc';
    document.getElementById('hero-search').value = '';
    aggiornaListaEventi();
}

// Dettaglio evento
async function caricaDettaglio() {
    const contenuto = document.getElementById('contenuto-evento');
    const loading = document.getElementById('stato-caricamento');
    const errore = document.getElementById('stato-errore');
    if (!contenuto) return;

    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    if (!id) {
        loading.style.display = 'none';
        errore.style.display = 'block';
        return;
    }

    try {
        const e = await getEvento(id);
        loading.style.display = 'none';

        // Aggiorna hero
        const heroImg = document.getElementById('event-hero-image');
        if (heroImg) {
            heroImg.src = e.immagine ? e.immagine : ('data:image/svg+xml,' + encodeURIComponent('<svg viewBox="0 0 800 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#e8f0f8" width="800" height="300"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Segoe UI, Arial" font-size="32" fill="#2c5282" opacity="0.35">' + getTipoLabel(e.tipo) + '</text></svg>'));
            heroImg.alt = e.titolo;
            heroImg.style.display = 'block';
        }
        
        const postiLiberi = e.posti_totali - e.occupati;

        document.getElementById('badge-tipo').textContent = getTipoLabel(e.tipo);
        document.getElementById('badge-tipo').className = 'badge ' + getTipoBadge(e.tipo);
        document.getElementById('badge-stato').textContent = postiLiberi > 0 ? 'Disponibile' : 'Esaurito';
        document.getElementById('badge-stato').className = 'badge ' + (postiLiberi > 0 ? 'badge-success' : 'badge-error');
        document.getElementById('badge-stato').style.display = 'inline-flex';
        
        document.getElementById('titolo-evento').textContent = e.titolo;
        document.getElementById('titolo-evento-inline').textContent = e.titolo;
        document.getElementById('descrizione-evento').textContent = e.descrizione || 'Nessuna descrizione disponibile';
        
        const data = new Date(e.data_ora);
        const dataFormatted = data.toLocaleString('it-IT', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        document.getElementById('data-evento').textContent = dataFormatted.charAt(0).toUpperCase() + dataFormatted.slice(1);
        document.querySelector('#meta-data span').textContent = dataFormatted.charAt(0).toUpperCase() + dataFormatted.slice(1);
        
        document.getElementById('posti-evento').textContent = postiLiberi + ' posti liberi su ' + e.posti_totali;
        document.querySelector('#meta-posti span').textContent = postiLiberi + ' / ' + e.posti_totali + ' posti';
        
        const prezzoNum = Number(e.prezzo || 0);
        if (prezzoNum > 0) {
            document.getElementById('prezzo-evento').textContent = prezzoNum.toFixed(2).replace('.', ',') + ' € a persona';
            document.querySelector('#meta-prezzo span').textContent = prezzoNum.toFixed(2).replace('.', ',') + ' €';
        } else {
            document.getElementById('prezzo-evento').textContent = 'Gratuito';
            document.querySelector('#meta-prezzo span').textContent = 'Gratuito';
        }
        
        // Luogo - se presente nei dati
        if (e.luogo) {
            document.getElementById('luogo-evento').textContent = e.luogo;
            document.querySelector('#meta-luogo span').textContent = e.luogo;
            document.getElementById('meta-luogo').style.display = 'inline-flex';
        } else {
            document.getElementById('luogo-evento').textContent = 'Da definire';
            document.querySelector('#meta-luogo span').textContent = 'Da definire';
            document.getElementById('meta-luogo').style.display = 'inline-flex';
        }

        // Badge inline
        document.getElementById('badge-tipo-inline').textContent = getTipoLabel(e.tipo);
        document.getElementById('badge-tipo-inline').className = 'badge ' + getTipoBadge(e.tipo);

        contenuto.style.display = 'block';

        // Form prenotazione
        const form = document.getElementById('form-prenota');
        const msg = document.getElementById('messaggio');
        const prenotaInfo = document.getElementById('prenota-info');
        const personeHint = document.getElementById('persone-hint');
        const inputPersone = document.getElementById('persone');
        
        const maxPersone = Math.min(10, postiLiberi);
        inputPersone.max = maxPersone;

        // Aggiorna il totale nel riepilogo checkout quando cambia il numero di persone
        const elTotale = document.getElementById('checkout-totale');
        function aggiornaTotaleCheckout() {
            if (!elTotale) return;
            const n = parseInt(inputPersone.value, 10) || 1;
            const tot = prezzoNum * n;
            elTotale.textContent = tot > 0 ? tot.toFixed(2).replace('.', ',') + ' €' : 'Gratuito';
        }
        aggiornaTotaleCheckout();
        inputPersone.oninput = aggiornaTotaleCheckout;
        
        if (postiLiberi <= 0) {
            inputPersone.disabled = true;
            form.querySelector('button[type="submit"]').disabled = true;
            form.querySelector('button[type="submit"]').textContent = 'Esaurito';
            if (prenotaInfo) {
                prenotaInfo.style.display = 'flex';
                prenotaInfo.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"></svg>Evento esaurito, non &egrave; possibile prenotare.';
            }
        } else {
            form.style.display = 'block';
            if (personeHint) personeHint.textContent = 'Max ' + maxPersone + ' persone per prenotazione (' + postiLiberi + ' posti disponibili)';
            if (prenotaInfo) {
                prenotaInfo.style.display = 'flex';
                prenotaInfo.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' + postiLiberi + ' posti ancora disponibili per questo evento.';
            }
        }

        // Mappa se coordinate presenti
        if (e.lat && e.lng) {
            initMapEvento(e.lat, e.lng, e.titolo, e.indirizzo || e.luogo);
        }

        form.addEventListener('submit', async function(ev) {
            ev.preventDefault();
            const persone = parseInt(inputPersone.value);
            const btn = form.querySelector('button[type="submit"]');
            
            if (persone > postiLiberi) {
                msg.innerHTML = '<div class="alert alert-error">Non ci sono abbastanza posti disponibili (max ' + postiLiberi + ')</div>';
                return;
            }
            
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></div> Prenotazione...';

            try {
                const r = await prenota(id, persone);
                msg.innerHTML = '<div class="alert alert-success">Prenotazione confermata! ID: ' + r.id + '</div>';
                form.reset();
                form.style.display = 'none';
                if (prenotaInfo) prenotaInfo.style.display = 'none';
                // Ricarica per aggiornare posti
                setTimeout(() => caricaDettaglio(), 1500);
            } catch (err) {
                msg.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
            } finally {
                btn.disabled = false;
                btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg> Conferma prenotazione';
            }
        });
    } catch (err) {
        loading.style.display = 'none';
        errore.style.display = 'block';
    }
}

// Inizializzazione
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    caricaEventi();
    caricaDettaglio();
});