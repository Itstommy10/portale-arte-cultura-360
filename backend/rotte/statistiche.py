from flask import Blueprint, jsonify, session, current_app
from database import leggi

bp = Blueprint("statistiche", __name__)

@bp.route("/statistiche")
def stats():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403

    totale_eventi = leggi("SELECT COUNT(*) AS n FROM eventi WHERE attivo = 1")
    totale_prenotazioni = leggi("SELECT COUNT(*) AS n FROM prenotazioni")
    totale_utenti = leggi("SELECT COUNT(*) AS n FROM utenti")

    riepilogo_economico = leggi("""
        SELECT
            COALESCE(SUM(p.numero_persone), 0) AS visitatori_totali,
            COALESCE(SUM(p.numero_persone * e.prezzo), 0) AS incassi_totali
        FROM prenotazioni p
        JOIN eventi e ON e.id = p.evento_id
        WHERE p.stato = 'confermata'
    """)

    riepilogo_recensioni = leggi("SELECT COUNT(*) AS totale_recensioni, ROUND(AVG(voto), 2) AS media_voti FROM feedback")

    ultime_recensioni = leggi("""
        SELECT f.id, f.voto, f.commento, f.creato_il, u.nome AS utente, e.titolo AS evento
        FROM feedback f
        JOIN prenotazioni p ON p.id = f.prenotazione_id
        JOIN utenti u ON u.id = p.utente_id
        JOIN eventi e ON e.id = p.evento_id
        ORDER BY f.creato_il DESC
        LIMIT 10
    """)

    prenotazioni_stato = leggi("SELECT stato, COUNT(*) AS n FROM prenotazioni GROUP BY stato")

    voti_tipo = leggi("""
        SELECT e.tipo, ROUND(AVG(f.voto), 2) AS media, COUNT(f.id) AS n
        FROM feedback f
        JOIN prenotazioni p ON p.id = f.prenotazione_id
        JOIN eventi e ON e.id = p.evento_id
        GROUP BY e.tipo
    """)

    # Tasso di riempimento medio ed eventi quasi pieni (< 5 posti rimasti)
    riempimento_eventi = leggi("""
        SELECT e.id, e.titolo, e.posti_totali,
               COALESCE(SUM(CASE WHEN p.stato = 'confermata' THEN p.numero_persone ELSE 0 END), 0) AS occupati
        FROM eventi e
        LEFT JOIN prenotazioni p ON p.evento_id = e.id
        WHERE e.attivo = 1
        GROUP BY e.id
    """)
    somma_posti = sum(int(r["posti_totali"] or 0) for r in riempimento_eventi)
    somma_occupati = sum(int(r["occupati"] or 0) for r in riempimento_eventi)
    tasso_riempimento = round((somma_occupati / somma_posti) * 100, 1) if somma_posti > 0 else 0
    eventi_quasi_pieni = [
        {"id": r["id"], "titolo": r["titolo"], "rimasti": int(r["posti_totali"]) - int(r["occupati"])}
        for r in riempimento_eventi if (int(r["posti_totali"]) - int(r["occupati"])) < 5
    ]

    # Tasso di cancellazione (%)
    tot_p = totale_prenotazioni[0]["n"] if totale_prenotazioni else 0
    annullate = next((r["n"] for r in prenotazioni_stato if r["stato"] == "annullata"), 0)
    tasso_cancellazione = round((annullate / tot_p) * 100, 1) if tot_p > 0 else 0

    # Andamento prenotazioni per mese
    prenotazioni_per_mese = leggi("""
        SELECT DATE_FORMAT(creata_il, '%Y-%m') AS mese, COUNT(*) AS n
        FROM prenotazioni
        GROUP BY mese
        ORDER BY mese
    """)

    # Incassi per tipologia di evento
    incassi_per_tipo = leggi("""
        SELECT e.tipo, COALESCE(SUM(p.numero_persone * e.prezzo), 0) AS incasso
        FROM prenotazioni p
        JOIN eventi e ON e.id = p.evento_id
        WHERE p.stato = 'confermata'
        GROUP BY e.tipo
    """)

    econ = riepilogo_economico[0] if riepilogo_economico else {}
    rec = riepilogo_recensioni[0] if riepilogo_recensioni else {}

    utenti_online_dict = current_app.config.get("UTENTI_ONLINE", {})
    storico_online = current_app.config.get("STORICO_ONLINE", [])

    return jsonify({
        "totale_eventi": totale_eventi[0]["n"] if totale_eventi else 0,
        "totale_prenotazioni": tot_p,
        "totale_utenti": totale_utenti[0]["n"] if totale_utenti else 0,
        "utenti_online": len(utenti_online_dict),
        "storico_online": storico_online,
        "visitatori_totali": int(econ.get("visitatori_totali") or 0),
        "incassi_totali": float(econ.get("incassi_totali") or 0),
        "totale_recensioni": int(rec.get("totale_recensioni") or 0),
        "media_voti": float(rec.get("media_voti") or 0),
        "tasso_riempimento": tasso_riempimento,
        "tasso_cancellazione": tasso_cancellazione,
        "eventi_quasi_pieni": eventi_quasi_pieni,
        "prenotazioni_per_mese": prenotazioni_per_mese,
        "incassi_per_tipo": [{"tipo": r["tipo"], "incasso": float(r["incasso"] or 0)} for r in incassi_per_tipo],
        "ultime_recensioni": ultime_recensioni,
        "prenotazioni": prenotazioni_stato,
        "voti": voti_tipo
    })
