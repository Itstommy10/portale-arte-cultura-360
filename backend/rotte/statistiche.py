from flask import Blueprint, jsonify, session
from database import leggi

bp = Blueprint("statistiche", __name__)

@bp.route("/statistiche")
def stats():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    prenotazioni = leggi("SELECT stato, COUNT(*) AS n FROM prenotazioni GROUP BY stato")
    voti = leggi("""SELECT e.tipo, ROUND(AVG(f.voto), 2) AS media, COUNT(f.id) AS n
                    FROM feedback f
                    JOIN prenotazioni p ON p.id = f.prenotazione_id
                    JOIN eventi e ON e.id = p.evento_id
                    GROUP BY e.tipo""")
    return jsonify({
        "prenotazioni": [dict(r) for r in prenotazioni],
        "voti": [dict(r) for r in voti]
    })
