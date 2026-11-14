# Portale Arte & Cultura 360

Piattaforma web per un ente culturale: prenotazione di visite ed eventi, catalogo consultabile, raccolta feedback e una dashboard per l'operatore.

Il caso di studio e' un ente culturale cittadino che oggi gestisce le prenotazioni con Excel e email.

## Requisiti

- Python 3.10 o superiore
- Flask

## Installazione

1. Apri la cartella del progetto
2. Crea l'ambiente virtuale: `python -m venv venv`
3. Attivalo: `venv\Scripts\activate`
4. Installa le librerie: `pip install -r requirements.txt`
5. Crea il database con i dati di prova: `python backend/dati_prova.py`
6. Avvia il server: `python backend/app.py`
7. Apri il browser su http://localhost:5000

## Utenti di prova

| Ruolo | Email | Password |
|---|---|---|
| visitatore | marco@esempio.it | prova123 |
| operatore | giulia@esempio.it | prova123 |

## Struttura delle cartelle

```
portale-arte-cultura-360/
  backend/    rotte, modelli e accesso al database
  frontend/   pagine html, css e javascript
  test/       test automatici e scenari manuali
  docs/       documentazione delle api e diagrammi
```

Il database e' un file SQLite (`cultura.db`) creato da `schema.sql`. Non serve installare un server.

