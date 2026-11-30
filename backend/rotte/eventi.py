from flask import Blueprint, jsonify, request, session
from database import get_db, chiudi_db
from modelli.evento import Evento

bp = Blueprint("eventi", __name__)

@bp.route("/eventi")
def elenco():
    conn = get_db()
    try:
        # l'operatore vede anche gli eventi disattivati
        solo_attivi = session.get("ruolo") != "operatore"
        righe = Evento.elenco(conn, solo_attivi)
        return jsonify([dict(r) for r in righe])
    finally:
        chiudi_db(conn)

@bp.route("/eventi/<int:id_evento>")
def dettaglio(id_evento):
    conn = get_db()
    try:
        riga = Evento.cerca(conn, id_evento)
        if riga is None:
            return jsonify({"errore": "evento non trovato"}), 404
        return jsonify(dict(riga))
    finally:
        chiudi_db(conn)

@bp.route("/eventi", methods=["POST"])
def crea():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    d = request.get_json()
    conn = get_db()
    try:
        nuovo = Evento.crea(
            conn, d["titolo"], d.get("descrizione"), d["tipo"],
            d["data_ora"], d["posti_totali"], d.get("prezzo", 0),
            d.get("luogo"), d.get("indirizzo"), d.get("lat"), d.get("lng"),
            d.get("immagine")
        )
        conn.commit()
        return jsonify({"id": nuovo}), 201
    finally:
        chiudi_db(conn)

@bp.route("/eventi/<int:id_evento>", methods=["PUT"])
def modifica(id_evento):
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    d = request.get_json()
    conn = get_db()
    try:
        if Evento.cerca(conn, id_evento) is None:
            return jsonify({"errore": "evento non trovato"}), 404
        Evento.modifica(
            conn, id_evento, d["titolo"], d.get("descrizione"), d["tipo"],
            d["data_ora"], d["posti_totali"], d.get("prezzo", 0),
            d.get("luogo"), d.get("indirizzo"), d.get("lat"), d.get("lng"),
            d.get("immagine")
        )
        conn.commit()
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)

@bp.route("/eventi/<int:id_evento>", methods=["DELETE"])
def disattiva(id_evento):
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    conn = get_db()
    try:
        Evento.disattiva(conn, id_evento)
        conn.commit()
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)
