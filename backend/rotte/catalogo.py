from flask import Blueprint, jsonify, request, session
from database import get_db, chiudi_db
from modelli.opera import Opera

bp = Blueprint("catalogo", __name__)

@bp.route("/opere")
def opere():
    cerca = request.args.get("cerca", "")
    conn = get_db()
    try:
        righe = Opera.elenco(conn, cerca)
        return jsonify([dict(r) for r in righe])
    finally:
        chiudi_db(conn)

@bp.route("/opere", methods=["POST"])
def crea_opera():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    d = request.get_json()
    if not d.get("titolo"):
        return jsonify({"errore": "titolo obbligatorio"}), 400
    conn = get_db()
    try:
        nuova = Opera.crea(
            conn, d["titolo"], d.get("autore"), d.get("anno"),
            d.get("sala"), d.get("descrizione"), d.get("immagine")
        )
        conn.commit()
        return jsonify({"id": nuova}), 201
    finally:
        chiudi_db(conn)

@bp.route("/opere/<int:id_opera>", methods=["PUT"])
def modifica_opera(id_opera):
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    d = request.get_json()
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "UPDATE opere SET titolo=%s, autore=%s, anno=%s, sala=%s, immagine=COALESCE(%s, immagine) WHERE id=%s",
            (d.get("titolo"), d.get("autore"), d.get("anno"), d.get("sala"), d.get("immagine"), id_opera)
        )
        conn.commit()
        cur.close()
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)
