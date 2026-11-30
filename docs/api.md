# Documentazione API REST

Tutte le rotte sono esposte sotto il prefisso `/api` e scambiano dati in formato JSON.
Le rotte riservate all'operatore rispondono con stato HTTP `403` se la sessione non ha `ruolo = "operatore"`. Le rotte riservate agli utenti autenticati rispondono `401` se non risulta alcun login attivo.

## Utenti e autenticazione

- `POST /api/registrazione`
  Crea un nuovo utente visitatore (ruolo forzato lato server, limitato a 5 richieste/minuto per IP). Body JSON: `nome`, `email`, `telefono` (opzionale), `password`. Genera un codice a 6 cifre, imposta `verificato = 0` e invia il codice via email HTML. Risponde `201`.
- `POST /api/verifica-email`
  Verifica il codice a 6 cifre ricevuto via email. Body JSON: `email`, `codice`. Se corretto imposta `verificato = 1` e risponde `{"ok": true}`.
- `POST /api/login`
  Verifica le credenziali con `check_password_hash`, controlla che l'account sia verificato (`verificato = 1`) e applica il rate limiting per IP. Risponde `200` con `{"ruolo": "visitatore" | "operatore"}`, `401` se errate, `403` se non verificato, `429` se troppi tentativi.
- `GET /api/logout`
  Chiude la sessione corrente e risponde `{"ok": true}`.
- `GET /api/utenti` (solo operatore)
  Restituisce l'elenco degli utenti iscritti (`id`, `nome`, `email`, `telefono`, `ruolo`, `verificato`, `creato_il`), escludendo il campo `password_hash`.
- `PUT /api/utenti/<id>/ruolo` (solo operatore)
  Promuove un visitatore a `operatore` oppure rimuove il ruolo (`visitatore`). Non permette all'operatore di modificare il proprio ruolo.

## Eventi

- `GET /api/eventi`
  Restituisce gli eventi attivi (o tutti gli eventi per l'operatore) con il conteggio `occupati` calcolato tramite `LEFT JOIN` sulle prenotazioni confermate, inclusi `luogo`, `indirizzo`, `lat`, `lng` e `immagine`.
- `GET /api/eventi/<id>`
  Restituisce il dettaglio di un singolo evento con i posti occupati oppure `404`.
- `POST /api/eventi` (solo operatore)
  Crea un nuovo evento. Body JSON: `titolo`, `descrizione`, `tipo`, `data_ora`, `posti_totali`, `prezzo`, piu i campi opzionali `luogo`, `indirizzo`, `lat`, `lng`, `immagine`.
- `PUT /api/eventi/<id>` (solo operatore)
  Aggiorna i dati di un evento esistente (usato dalla modifica inline nel CRM).
- `DELETE /api/eventi/<id>` (solo operatore)
  Disattiva l'evento (`attivo = 0`) senza eliminare lo storico delle prenotazioni.

## Prenotazioni e richieste di modifica

- `GET /api/prenotazioni` (solo operatore)
  Restituisce tutte le prenotazioni con dati utente ed evento, usato per la tabella check-in e l'export CSV.
- `POST /api/prenotazioni` (autenticato)
  Registra una prenotazione controllando che l'evento non sia passato e che i posti richiesti non superino la disponibilita. Invia una email HTML di conferma (o la simula in console se SMTP non e configurato).
- `GET /api/prenotazioni/mie` (autenticato)
  Restituisce le prenotazioni dell'utente loggato con titolo, data, tipo, prezzo e luogo dell'evento.
- `DELETE /api/prenotazioni/<id>` (autenticato)
  Annulla la prenotazione propria, calcola l'importo del rimborso (`numero_persone * prezzo`), invia l'email di annullamento e risponde `{"ok": true, "rimborso": ...}`.
- `POST /api/prenotazioni/<id>/richiesta-modifica` (autenticato)
  Invia una richiesta di variazione del numero di persone con una nota per l'operatore.
- `GET /api/richieste-modifica` (solo operatore)
  Restituisce tutte le richieste di modifica ricevute.
- `POST /api/richieste-modifica/<id>/rispondi` (solo operatore)
  Accetta o rifiuta una richiesta (`azione`: `"accettata"` o `"rifiutata"`, `risposta`: testo). Se accettata, aggiorna automaticamente `numero_persone` nella prenotazione e invia una email HTML al visitatore.

## Feedback e catalogo opere

- `POST /api/feedback` (autenticato)
  Salva voto (1-5) e commento per una prenotazione propria confermata (massimo un feedback per prenotazione).
- `GET /api/opere?cerca=...`
  Restituisce le opere del catalogo filtrate per titolo o autore.
- `POST /api/opere` (solo operatore)
  Inserisce una nuova opera nel catalogo (con eventuale immagine di copertina).
- `PUT /api/opere/<id>` (solo operatore)
  Aggiorna titolo, autore, anno, sala e copertina di un'opera esistente.

## Statistiche, upload immagini e SMTP (solo operatore)

- `GET /api/statistiche`
  Restituisce KPI (prenotazioni, visitatori, incassi stimati, recensioni e media voti, tasso di riempimento %, tasso di cancellazione %, utenti online negli ultimi 5 minuti), storico utenti online, andamento mensile, incassi per tipologia, eventi quasi pieni e ultime recensioni.
- `POST /api/upload`
  Carica una immagine (`png`, `jpg`, `jpeg`, `webp`, `gif`) in `frontend/uploads/` e restituisce `{"url": "/uploads/..."}`.
- `GET /api/email/config` e `POST /api/email/config`
  Legge e salva i parametri del server SMTP su `backend/smtp_config.json` senza esporre la password.
- `POST /api/email/test`
  Invia una email HTML di prova all'indirizzo indicato per verificare la configurazione SMTP.
