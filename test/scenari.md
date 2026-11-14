# Scenari di test manuali

## Scenari di registrazione e login
1. Registrazione con email già esistente → errore 400
2. Registrazione con dati validi → successo 201
3. Login con password errata → errore 401
4. Login con credenziali corrette → successo

## Scenari di prenotazione
5. Prenotazione evento con posti sufficienti → successo 201
6. Prenotazione evento con posti insufficienti → errore 400
7. Prenotazione evento passato → errore 400
8. Prenotazione senza autenticazione → errore 401

## Scenari di feedback
9. Feedback su prenotazione altrui → errore 403
10. Feedback con voto < 1 o > 5 → errore 400
11. Feedback già presente → errore 400
12. Feedback valido → successo 201

## Scenari di catalogo
13. Ricerca opera per titolo → risultati filtrati
14. Ricerca opera per autore → risultati filtrati
15. Elenco completo senza filtro → tutte le opere
