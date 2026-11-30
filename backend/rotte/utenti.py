import random
import re
import time
from flask import Blueprint, jsonify, request, session, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from database import get_db, chiudi_db
from modelli.utente import Utente
from email_service import invia_email_html

bp = Blueprint("utenti", __name__)

# Rate limiting per IP (difesa anti brute-force):
# Salva in memoria i timestamp delle richieste degli ultimi 60 secondi per ogni IP.
# Se un IP supera 5 tentativi in un minuto, la rotta risponde HTTP 429 (Too Many Requests).
TENTATIVI_IP = {}

def controlla_rate_limit(chiave_azione):
    ip = request.remote_addr or "locale"
    chiave = f"{chiave_azione}:{ip}"
    adesso = time.time()
    lista = [t for t in TENTATIVI_IP.get(chiave, []) if adesso - t < 60]
    if len(lista) >= 5:
        TENTATIVI_IP[chiave] = lista
        return False
    lista.append(adesso)
    TENTATIVI_IP[chiave] = lista
    return True


@bp.route("/registrazione", methods=["POST"])
def registra():
    if not controlla_rate_limit("reg"):
        return jsonify({"errore": "troppi tentativi, riprova tra un minuto"}), 429

    d = request.get_json() or {}
    nome = (d.get("nome") or "").strip()
    email = (d.get("email") or "").strip().lower()
    telefono = (d.get("telefono") or "").strip()
    password = d.get("password") or ""

    if len(nome) < 2 or len(nome) > 100:
        return jsonify({"errore": "nome non valido"}), 400
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify({"errore": "email non valida"}), 400
    if telefono and not re.match(r"^[0-9+\-\s]{6,20}$", telefono):
        return jsonify({"errore": "numero di telefono non valido"}), 400
    if len(password) < 6:
        return jsonify({"errore": "la password deve avere almeno 6 caratteri"}), 400

    conn = get_db()
    try:
        if Utente.cerca_per_email(conn, email) is not None:
            return jsonify({"errore": "email gia' usata"}), 400

        pwd_hash = generate_password_hash(password)
        codice = str(random.randint(100000, 999999))

        cur = conn.cursor()
        # Query parametrizzata contro SQL injection; il ruolo pubblico e' sempre 'visitatore'
        cur.execute(
            "INSERT INTO utenti (nome, email, telefono, password_hash, ruolo, verificato, codice_verifica) VALUES (%s, %s, %s, %s, 'visitatore', 0, %s)",
            (nome, email, telefono or None, pwd_hash, codice)
        )
        conn.commit()
        nuovo_id = cur.lastrowid
        cur.close()

        esito_mail = invia_email_html(
            email,
            "Codice di verifica - Portale Arte & Cultura 360",
            "Conferma la tua registrazione",
            f"<p>Ciao <strong>{nome}</strong>,</p><p>Inserisci questo codice a 6 cifre per attivare il tuo account:</p><p style='font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #7c2d2d;'>{codice}</p>"
        )

        risposta = {"id": nuovo_id, "verifica_richiesta": True}
        # In ambiente locale senza SMTP configurato mostra il codice per permettere il test
        if esito_mail.get("simulata") and current_app.debug:
            risposta["codice_debug"] = codice
        return jsonify(risposta), 201
    finally:
        chiudi_db(conn)


@bp.route("/verifica-email", methods=["POST"])
def verifica_email():
    d = request.get_json() or {}
    email = (d.get("email") or "").strip().lower()
    codice = (d.get("codice") or "").strip()
    if not email or not codice:
        return jsonify({"errore": "email e codice obbligatori"}), 400

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, codice_verifica FROM utenti WHERE email = %s", (email,))
        u = cur.fetchone()
        if not u or u["codice_verifica"] != codice:
            cur.close()
            return jsonify({"errore": "codice di verifica errato"}), 400
        cur.execute("UPDATE utenti SET verificato = 1, codice_verifica = NULL WHERE id = %s", (u["id"],))
        conn.commit()
        cur.close()
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)


@bp.route("/login", methods=["POST"])
def login():
    if not controlla_rate_limit("login"):
        return jsonify({"errore": "troppi tentativi di accesso, riprova tra un minuto"}), 429

    d = request.get_json() or {}
    email = (d.get("email") or "").strip().lower()
    password = d.get("password") or ""
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, nome, email, password_hash, ruolo, verificato FROM utenti WHERE email = %s", (email,))
        u = cur.fetchone()
        cur.close()
        if u is None or not check_password_hash(u["password_hash"], password):
            return jsonify({"errore": "credenziali errate"}), 401
        if u.get("verificato") == 0:
            return jsonify({"errore": "account non ancora verificato: inserisci il codice inviato via email"}), 403

        session["utente_id"] = u["id"]
        session["ruolo"] = u["ruolo"]
        return jsonify({"ruolo": u["ruolo"]})
    finally:
        chiudi_db(conn)


@bp.route("/logout")
def logout():
    session.pop("utente_id", None)
    session.pop("ruolo", None)
    return jsonify({"ok": True})


@bp.route("/utenti")
def elenco_utenti():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, nome, email, telefono, ruolo, verificato, creato_il FROM utenti ORDER BY creato_il DESC")
        righe = cur.fetchall()
        cur.close()
        return jsonify(righe)
    finally:
        chiudi_db(conn)


@bp.route("/utenti/<int:id_utente>/ruolo", methods=["PUT"])
def cambia_ruolo_utente(id_utente):
    # Solo un operatore puo promuovere o rimuovere un altro operatore
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    if id_utente == session.get("utente_id"):
        return jsonify({"errore": "non puoi modificare il tuo stesso ruolo"}), 400
    d = request.get_json() or {}
    nuovo_ruolo = d.get("ruolo")
    if nuovo_ruolo not in ("visitatore", "operatore"):
        return jsonify({"errore": "ruolo non valido"}), 400

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("UPDATE utenti SET ruolo = %s WHERE id = %s", (nuovo_ruolo, id_utente))
        conn.commit()
        cur.close()
        return jsonify({"ok": True})
    finally:
        chiudi_db(conn)
