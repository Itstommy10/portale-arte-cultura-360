from datetime import datetime

from flask import Blueprint, jsonify, request, session
from database import get_db, chiudi_db
from modelli.evento import Evento
from modelli.prenotazione import Prenotazione

bp = Blueprint("prenotazioni", __name__)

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
        if datetime.strptime(evento["data_ora"], "%Y-%m-%d %H:%M") < datetime.now():
            return jsonify({"errore": "evento gia' passato"}), 400
        occupati = Prenotazione.posti_occupati(conn, id_evento)
        if occupati + persone > evento["posti_totali"]:
            return jsonify({"errore": "posti insufficienti"}), 400
        nuova = Prenotazione.crea(conn, session["utente_id"], id_evento, persone)
        conn.commit()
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
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)
