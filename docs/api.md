# API del portale

Base URL: http://localhost:5000/api

Tutte le risposte sono JSON. Gli endpoint che cambiano dati o leggono dati privati
usano la sessione: prima bisogna fare il login.

## Autenticazione

- POST /api/registrazione
  body: {"nome": "...", "email": "...", "password": "..."}
  crea un utente con ruolo visitatore

- POST /api/login
  body: {"email": "...", "password": "..."}
  apre la sessione, torna {"ruolo": "visitatore"} o {"ruolo": "operatore"}

- GET /api/logout
  chiude la sessione

## Eventi

- GET /api/eventi
  elenco eventi attivi con i posti occupati (chi e' operatore vede anche quelli disattivati)

- GET /api/eventi/1
  dettaglio di un evento

- POST /api/eventi  (solo operatore)
  body: {"titolo": "...", "descrizione": "...", "tipo": "visita",
         "data_ora": "2026-12-01 10:00", "posti_totali": 20, "prezzo": 5.0}

- PUT /api/eventi/1  (solo operatore) - modifica
- DELETE /api/eventi/1  (solo operatore) - disattiva, non cancella

## Prenotazioni

- POST /api/prenotazioni  (serve login)
  body: {"evento_id": 1, "numero_persone": 2}
  controlla posti liberi e data non passata

- GET /api/prenotazioni/mie  (serve login)

- DELETE /api/prenotazioni/1  (serve login, solo del proprietario)
  cambia stato in annullata

## Feedback

- POST /api/feedback  (serve login)
  body: {"prenotazione_id": 1, "voto": 4, "commento": "..."}
  ammesso solo su prenotazione propria, confermata, evento gia' concluso,
  un solo feedback per prenotazione, voto tra 1 e 5

## Catalogo

- GET /api/opere
- GET /api/opere?cerca=titolo  (filtra per titolo o autore)

## Statistiche

- GET /api/statistiche  (solo operatore)
  prenotazioni per stato e voto medio per tipo di evento
