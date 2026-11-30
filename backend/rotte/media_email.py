import os
import time
from flask import Blueprint, jsonify, request, session
from werkzeug.utils import secure_filename
from email_service import invia_email_html, leggi_config_smtp, salva_config_smtp

bp = Blueprint("media_email", __name__)

ESTENSIONI_CONSENTITE = {"png", "jpg", "jpeg", "webp", "gif"}
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "uploads"))


def estensione_valida(nome_file):
    return "." in nome_file and nome_file.rsplit(".", 1)[1].lower() in ESTENSIONI_CONSENTITE


@bp.route("/upload", methods=["POST"])
def carica_immagine():
    # Riceve un file binario inviato dal frontend tramite FormData (multipart/form-data).
    # secure_filename() pulisce il nome del file da caratteri pericolosi (es. "../")
    # per impedire attacchi Path Traversal che scriverebbero fuori dalla cartella uploads/.
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403

    if "file" not in request.files:
        return jsonify({"errore": "nessun file inviato"}), 400

    file = request.files["file"]
    if not file.filename or not estensione_valida(file.filename):
        return jsonify({"errore": "formato non valido (usa png, jpg, webp)"}), 400

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    nome_sicuro = f"{int(time.time())}_{secure_filename(file.filename)}"
    file.save(os.path.join(UPLOAD_DIR, nome_sicuro))

    return jsonify({"url": f"/uploads/{nome_sicuro}"}), 201


@bp.route("/email/config", methods=["GET"])
def get_config_email():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    cfg = leggi_config_smtp()
    return jsonify({
        "host": cfg["host"],
        "port": cfg["port"],
        "user": cfg["user"],
        "from_addr": cfg["from_addr"],
        "password_impostata": bool(cfg["password"])
    })


@bp.route("/email/config", methods=["POST"])
def post_config_email():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403
    d = request.get_json() or {}
    salva_config_smtp(d)
    return jsonify({"ok": True})


@bp.route("/email/test", methods=["POST"])
def test_email():
    if session.get("ruolo") != "operatore":
        return jsonify({"errore": "non autorizzato"}), 403

    d = request.get_json() or {}
    dest = d.get("email", "").strip()
    if not dest:
        return jsonify({"errore": "inserisci una email destinatario"}), 400

    esito = invia_email_html(
        dest,
        "Test SMTP - Portale Arte & Cultura 360",
        "Email di prova SMTP",
        "<p>Questa è una email di test inviata dal pannello CRM Operatore.</p>"
    )
    return jsonify(esito)
