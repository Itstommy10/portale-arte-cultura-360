from datetime import datetime
from flask import Blueprint, jsonify, request, session
from database import get_db, chiudi_db
from modelli.evento import Evento
from modelli.prenotazione import Prenotazione
from email_service import invia_conferma_prenotazione, invia_annullamento_prenotazione, invia_email_html

bp = Blueprint("prenotazioni", __name__)

@bp.route("/prenotazioni", methods=["GET"])
def elenco_tutte():
    # Solo l'operatore può vedere tutte le prenotazioni (check-in / CSV)
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT p.id, p.numero_persone, p.stato, p.creata_il,
                   u.nome AS utente, u.email AS email_utente,
                   e.titolo AS evento, e.data_ora, e.prezzo
            FROM prenotazioni p
            JOIN utenti u ON u.id = p.utente_id
            JOIN eventi e ON e.id = p.evento_id
            ORDER BY p.creata_il DESC
        """)
        righe = cur.fetchall()
        cur.close()
        return jsonify(righe)
    finally:
        chiudi_db(conn)

@bp.route("/prenotazioni", methods=["POST"])
def prenota():
    if "utente_id" not in session:
        return jsonify({"errore": "devi accedere"}), 401
    d = request.get_json()
    id_evento = d.get("evento_id")
    persone = int(d.get("numero_persone", 1))
    if persone < 1:
        return jsonify({"errore": "numero persone non valido"}), 400
    conn = get_db()
    try:
        evento = Evento.cerca(conn, id_evento)
        if evento is None:
            return jsonify({"errore": "evento non trovato"}), 404
        data_ev = evento["data_ora"]
        if isinstance(data_ev, str):
            data_ev = datetime.strptime(data_ev[:16], "%Y-%m-%d %H:%M")
        if data_ev < datetime.now():
            return jsonify({"errore": "evento gia' passato"}), 400
        occupati = Prenotazione.posti_occupati(conn, id_evento)
        if occupati + persone > evento["posti_totali"]:
            return jsonify({"errore": "posti insufficienti"}), 400
        nuova = Prenotazione.crea(conn, session["utente_id"], id_evento, persone)
        conn.commit()

        # Invia email HTML di conferma (o simula se SMTP non configurato)
        cur = conn.cursor()
        cur.execute("SELECT nome, email FROM utenti WHERE id = %s", (session["utente_id"],))
        u = cur.fetchone()
        cur.close()
        if u:
            invia_conferma_prenotazione(
                u["email"], u["nome"], evento["titolo"],
                str(evento["data_ora"]), persone, evento.get("luogo")
            )
        return jsonify({"id": nuova}), 201
    finally:
        chiudi_db(conn)

@bp.route("/prenotazioni/mie")
def mie():
    if "utente_id" not in session:
        return jsonify({"errore": "devi accedere"}), 401
    conn = get_db()
    try:
        righe = Prenotazione.mie(conn, session["utente_id"])
        return jsonify([dict(r) for r in righe])
    finally:
        chiudi_db(conn)

@bp.route("/prenotazioni/<int:id_prenotazione>", methods=["DELETE"])
def annulla(id_prenotazione):
    if "utente_id" not in session:
        return jsonify({"errore": "devi accedere"}), 401
    conn = get_db()
    try:
        ok = Prenotazione.annulla(conn, id_prenotazione, session["utente_id"])
        conn.commit()
        if not ok:
            return jsonify({"errore": "prenotazione non trovata"}), 404

        cur = conn.cursor()
        cur.execute("""
            SELECT u.nome, u.email, e.titolo, e.prezzo, p.numero_persone
            FROM prenotazioni p
            JOIN utenti u ON u.id = p.utente_id
            JOIN eventi e ON e.id = p.evento_id
            WHERE p.id = %s
        """, (id_prenotazione,))
        info = cur.fetchone()
        cur.close()
        rimborso = 0.0
        if info:
            rimborso = round(float(info["prezzo"] or 0) * int(info["numero_persone"] or 1), 2)
            invia_annullamento_prenotazione(info["email"], info["nome"], info["titolo"])
        return jsonify({"ok": True, "rimborso": rimborso})
    finally:
        chiudi_db(conn)


@bp.route("/prenotazioni/<int:id_prenotazione>/richiesta-modifica", methods=["POST"])
def crea_richiesta_modifica(id_prenotazione):
    if "utente_id" not in session:
        return jsonify({"errore": "devi accedere"}), 401
    d = request.get_json() or {}
    nuove_persone = int(d.get("nuove_persone", 1))
    messaggio = (d.get("messaggio") or "").strip()
    if nuove_persone < 1:
        return jsonify({"errore": "numero persone non valido"}), 400
    conn = get_db()
    try:
        pren = Prenotazione.cerca(conn, id_prenotazione)
        if not pren or pren["utente_id"] != session["utente_id"]:
            return jsonify({"errore": "prenotazione non trovata"}), 404
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO richieste_modifica (prenotazione_id, utente_id, nuove_persone, messaggio_utente) VALUES (%s, %s, %s, %s)",
            (id_prenotazione, session["utente_id"], nuove_persone, messaggio)
        )
        conn.commit()
        nuovo_id = cur.lastrowid
        cur.close()
        return jsonify({"id": nuovo_id}), 201
    finally:
        chiudi_db(conn)


@bp.route("/richieste-modifica", methods=["GET"])
def elenco_richieste_modifica():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT r.*, u.nome AS utente, u.email AS email_utente,
                   p.numero_persone AS persone_attuali, e.titolo AS evento
            FROM richieste_modifica r
            JOIN utenti u ON u.id = r.utente_id
            JOIN prenotazioni p ON p.id = r.prenotazione_id
            JOIN eventi e ON e.id = p.evento_id
            ORDER BY r.creata_il DESC
        """)
        righe = cur.fetchall()
        cur.close()
        return jsonify(righe)
    finally:
        chiudi_db(conn)


@bp.route("/richieste-modifica/<int:id_richiesta>/rispondi", methods=["POST"])
def rispondi_richiesta_modifica(id_richiesta):
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    d = request.get_json() or {}
    azione = d.get("azione")
    risposta = (d.get("risposta") or "").strip()
    if azione not in ("accettata", "rifiutata"):
        return jsonify({"errore": "azione non valida"}), 400
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT r.*, u.nome AS utente, u.email AS email_utente, e.titolo AS evento
            FROM richieste_modifica r
            JOIN utenti u ON u.id = r.utente_id
            JOIN prenotazioni p ON p.id = r.prenotazione_id
            JOIN eventi e ON e.id = p.evento_id
            WHERE r.id = %s
        """, (id_richiesta,))
        rich = cur.fetchone()
        if not rich:
            cur.close()
            return jsonify({"errore": "richiesta non trovata"}), 404

        cur.execute(
            "UPDATE richieste_modifica SET stato=%s, risposta_operatore=%s WHERE id=%s",
            (azione, risposta, id_richiesta)
        )
        # Se accettata, aggiorna automaticamente il numero di persone nella prenotazione
        if azione == "accettata":
            cur.execute(
                "UPDATE prenotazioni SET numero_persone=%s WHERE id=%s",
                (rich["nuove_persone"], rich["prenotazione_id"])
            )
        conn.commit()
        cur.close()

        # Notifica email HTML al visitatore
        invia_email_html(
            rich["email_utente"],
            f"Richiesta modifica {azione}: {rich['evento']}",
            f"Richiesta di modifica {azione}",
            f"<p>Ciao <strong>{rich['utente']}</strong>,</p><p>La tua richiesta di modifica per <strong>{rich['evento']}</strong> ({rich['nuove_persone']} persone) è stata <strong>{azione}</strong>.</p><p><strong>Risposta operatore:</strong> {risposta or 'Nessuna nota aggiuntiva'}</p>"
        )
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)
