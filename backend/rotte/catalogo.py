from flask import Blueprint, jsonify, request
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
