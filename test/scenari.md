# Scenari di test manuali (PW22)

Elenco dei casi d'uso verificati sul portale in locale (`http://localhost:5000`). Questa tabella puo essere riportata nel capitolo 6.7 del report.

| ID | Area | Azione eseguita | Risultato atteso | Esito |
|---|---|---|---|---|
| T01 | Accesso | Registrazione con email gia presente | Errore 400 e messaggio di avviso | Superato |
| T02 | Accesso | Registrazione con dati validi | Account creato (201) e notifica di conferma | Superato |
| T03 | Accesso | Login con password errata | Errore 401 ("credenziali errate") | Superato |
| T04 | Accesso | Login operatore (`admin@test.it`) | Sessione aperta e accesso al CRM | Superato |
| T05 | Eventi e GPS | Filtro per tipo, prezzo e apertura mappa a destra | Card filtrate e 5 marker cliccabili su Leaflet | Superato |
| T06 | Dettaglio evento | Click su "Calcola distanza da me" e "Copia GPS" | Distanza stimata in km nel box e copia negli appunti | Superato |
| T07 | Checkout | Prenotazione con posti sufficienti e scelta metodo | Prenotazione salvata (201) e posti scalati | Superato |
| T08 | Checkout | Prenotazione oltre i posti disponibili | Blocco lato client/server con errore 400 | Superato |
| T09 | Prenotazioni | Click su "Fattura" e ".ics" nella scheda dettagli | Finestra stampa ricevuta e download file calendario | Superato |
| T10 | Prenotazioni | Annullamento con rimborso | Stato "annullata", posti liberati e importo rimborso | Superato |
| T11 | Modifiche | Invio richiesta modifica persone e accettazione operatore | Richiesta visibile nel CRM e posti aggiornati | Superato |
| T12 | Catalogo | Filtro a popup con checkbox per Sala e click Dettagli | Opere filtrate, scheda aperta e link evento collegato | Superato |
| T13 | CRM Operatore | Verifica KPI, grafici Chart.js, utenti online ed export CSV | Dati coerenti con il database e file CSV scaricato | Superato |
| T14 | CRM Operatore | Modifica inline evento/opera e configurazione SMTP | Salvataggio persistente su MySQL e su `smtp_config.json` | Superato |
| T15 | Sicurezza | Accesso a `/api/statistiche` o `/api/utenti` da visitatore | Risposta HTTP 403 ("non autorizzato") | Superato |
