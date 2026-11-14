from flask import Blueprint, jsonify, request, session
from werkzeug.security import generate_password_hash, check_password_hash
from database import get_db, chiudi_db
from modelli.utente import Utente

bp = Blueprint("utenti", __name__)

@bp.route("/registrazione", methods=["POST"])
def registra():
    d = request.get_json()
    nome = d.get("nome")
    email = d.get("email")
    password = d.get("password")
    if not (nome and email and password):
        return jsonify({"errore": "dati mancanti"}), 400
    conn = get_db()
    try:
        if Utente.cerca_per_email(conn, email) is not None:
            return jsonify({"errore": "email gia' usata"}), 400
        hash = generate_password_hash(password)
        nuovo = Utente.crea(conn, nome, email, hash, "visitatore")
        conn.commit()
        return jsonify({"id": nuovo}), 201
    finally:
        chiudi_db(conn)

@bp.route("/login", methods=["POST"])
def login():
    d = request.get_json()
    email = d.get("email")
    password = d.get("password")
    conn = get_db()
    try:
        utente = Utente.cerca_per_email(conn, email)
        if utente is None or not check_password_hash(utente.password_hash, password):
            return jsonify({"errore": "credenziali errate"}), 401
        session["utente_id"] = utente.id
        session["ruolo"] = utente.ruolo
        return jsonify({"ruolo": utente.ruolo})
    finally:
        chiudi_db(conn)

@bp.route("/logout")
def logout():
    session.pop("utente_id", None)
    session.pop("ruolo", None)
    return jsonify({"ok": True})
