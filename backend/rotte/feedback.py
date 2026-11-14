from datetime import datetime

from flask import Blueprint, jsonify, request, session
from database import get_db, chiudi_db
from modelli.prenotazione import Prenotazione
from modelli.feedback import Feedback
from modelli.evento import Evento

bp = Blueprint("feedback", __name__)

@bp.route("/feedback", methods=["POST"])
def crea():
    if "utente_id" not in session:
        return jsonify({"errore": "devi accedere"}), 401
    d = request.get_json()
    id_prenotazione = d.get("prenotazione_id")
    voto = int(d.get("voto", 0))
    commento = d.get("commento", "")
    conn = get_db()
    try:
        preno = Prenotazione.cerca(conn, id_prenotazione)
        if preno is None or preno["utente_id"] != session["utente_id"]:
            return jsonify({"errore": "prenotazione non tua"}), 403
        if preno["stato"] != "confermata":
            return jsonify({"errore": "prenotazione annullata"}), 400
        evento = Evento.cerca(conn, preno["evento_id"])
        if datetime.strptime(evento["data_ora"], "%Y-%m-%d %H:%M") > datetime.now():
            return jsonify({"errore": "l'evento non e' ancora concluso"}), 400
        if Feedback.esiste(conn, id_prenotazione):
            return jsonify({"errore": "feedback gia' lasciato"}), 400
        if voto < 1 or voto > 5:
            return jsonify({"errore": "il voto va da 1 a 5"}), 400
        nuovo = Feedback.crea(conn, id_prenotazione, voto, commento)
        conn.commit()
        return jsonify({"id": nuovo}), 201
    finally:
        chiudi_db(conn)
