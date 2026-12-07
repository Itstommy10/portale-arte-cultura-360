# Portale Arte & Cultura 360

Applicazione web per la gestione digitale di un museo civico, sviluppata per il Project Work PW22 (Informatica per le Aziende Digitali, L-31).
Il portale permette ai visitatori di registrarsi con verifica email a 6 cifre, consultare gli eventi, visualizzare le sedi su mappa, prenotare online, scaricare ricevute in stile fattura e consultare il catalogo delle opere. L'area operatore offre un pannello di gestione con KPI, grafici, DataTable filtrabili, gestione richieste di modifica e configurazione email SMTP.

## Requisiti

- Python 3.10 o superiore
- MySQL Server 8.0+ (attivo su localhost porta 3306)
- Browser moderno (Chrome, Edge, Firefox)

## Installazione e avvio rapido (Windows)

1. Copiare `.env.example` in `.env` e impostare le credenziali MySQL (`MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`).
2. Avviare `avvia_locale.bat` oppure eseguire manualmente:

```bash
pip install -r requirements.txt
mysql -u root -p < setup_mysql.sql
python backend/dati_prova.py
python backend/app.py
```

Il server risponde su `http://localhost:5000`.

## Utenti di prova

- **Operatore:** `admin@test.it` / `admin123`
- **Visitatori:** `mario@test.it` / `mario123`, `laura@test.it` / `laura123`, `giuseppe@test.it` / `giuseppe123`

## Struttura del repository

```text
portale-arte-cultura-360/
  README.md
  requirements.txt
  avvia_locale.bat
  setup_mysql.sql
  .env.example
  backend/
    app.py              avvio Flask, registrazione blueprint e presenza utenti online
    config.py           lettura configurazione da .env
    database.py         pool connessioni MySQL e wrapper cursore a dizionario
    email_service.py    invio email SMTP con template HTML e salvataggio configurazione
    schema.sql          tabelle utenti, eventi, prenotazioni, feedback, opere, richieste_modifica
    dati_prova.py       inserimento utenti, eventi con coordinate GPS, opere e prenotazioni
    modelli/            classi Utente, Evento, Prenotazione, Feedback, Opera
    rotte/              blueprint REST per utenti, eventi, prenotazioni, feedback, catalogo, statistiche, media_email
  frontend/
    index.html          calendario eventi, filtri, ricerca e mappa Leaflet
    evento.html         dettaglio evento, mappa GPS, calcolo distanza e checkout
    accesso.html        login e registrazione con verifica email a 6 cifre
    mie-prenotazioni.html elenco prenotazioni, ricevuta fattura, .ics, promemoria e richiesta modifica
    catalogo.html       catalogo opere con DataTable e scheda dettaglio collegata agli eventi
    admin.html          pannello operatore con menu verticale sinistro e grafici Chart.js
    css/stile.css       foglio di stile del portale
    js/                 logica client (api.js, eventi.js, prenotazioni.js, catalogo.js, accesso.js, admin.js)
  test/
    test_eventi.py      test pytest su modello Evento
    test_prenotazioni.py test pytest su modello Prenotazione
    test_api.py         test pytest HTTP sulle rotte REST
    scenari.md          tabella dei test manuali eseguiti
  docs/
    api.md              documentazione completa degli endpoint REST
    diagrammi/          schemi esportati per il report
```

## Esecuzione dei test

```bash
python -m pytest test -v
```

I 9 test automatici coprono i modelli MySQL (con transazione a rollback automatico, senza modificare i dati di prova) e le rotte HTTP tramite `test_client()`. I 15 scenari manuali verificati sul browser sono raccolti in [`test/scenari.md`](test/scenari.md).

## Anteprima dell'applicazione

### Portale pubblico e mappa eventi (Leaflet + OpenStreetMap)
![Portale pubblico e mappa eventi](docs/diagrammi/10_portale_pubblico_mappa.png)

### Pannello operatore (KPI, utenti online e grafici Chart.js)
![Pannello operatore](docs/diagrammi/11_pannello_operatore.png)

## Documentazione tecnica

- Indice completo documentazione e diagrammi: [`docs/README.md`](docs/README.md)
- Specifiche complete degli endpoint REST: [`docs/api.md`](docs/api.md)
- Scenari di test manuali (T01-T15): [`test/scenari.md`](test/scenari.md)
