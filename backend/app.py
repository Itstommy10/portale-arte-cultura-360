import os
import time
from datetime import datetime
from flask import Flask, jsonify, request, session
from config import Config

from rotte import eventi, prenotazioni, feedback, utenti, catalogo, statistiche, media_email

# Tracciamento leggero in memoria degli utenti attivi negli ultimi 5 minuti
UTENTI_ONLINE = {}
STORICO_ONLINE = []
FINESTRA_SECONDI = 300

def aggiorna_online():
    adesso = time.time()
    chiave = f"u_{session['utente_id']}" if "utente_id" in session else f"ip_{request.remote_addr}"
    UTENTI_ONLINE[chiave] = adesso
    # Rimuove chi è inattivo da più di 5 minuti
    scaduti = [k for k, ts in UTENTI_ONLINE.items() if adesso - ts > FINESTRA_SECONDI]
    for k in scaduti:
        del UTENTI_ONLINE[k]
    ora_str = datetime.now().strftime("%H:%M")
    if not STORICO_ONLINE or STORICO_ONLINE[-1]["ora"] != ora_str:
        STORICO_ONLINE.append({"ora": ora_str, "utenti": len(UTENTI_ONLINE)})
        if len(STORICO_ONLINE) > 12:
            STORICO_ONLINE.pop(0)
    else:
        STORICO_ONLINE[-1]["utenti"] = len(UTENTI_ONLINE)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, '..', 'frontend')

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path='')
app.config.from_object(Config)
app.secret_key = Config.SECRET_KEY
# Protezione cookie di sessione:
# HttpOnly impedisce a JavaScript di leggere il cookie (difesa da XSS)
# SameSite=Lax blocca l'invio del cookie in richieste POST da siti esterni (difesa da CSRF)
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'

@app.after_request
def aggiungi_header_sicurezza(risposta):
    # Header HTTP di base contro clickjacking e MIME sniffing
    risposta.headers['X-Content-Type-Options'] = 'nosniff'
    risposta.headers['X-Frame-Options'] = 'DENY'
    risposta.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    return risposta

# Registrazione dei Blueprint: ogni file in rotte/ raggruppa gli endpoint di un'area
# Il prefisso /api fa si che "/eventi" diventi "/api/eventi"
app.register_blueprint(eventi.bp, url_prefix='/api')
app.register_blueprint(prenotazioni.bp, url_prefix='/api')
app.register_blueprint(feedback.bp, url_prefix='/api')
app.register_blueprint(utenti.bp, url_prefix='/api')
app.register_blueprint(catalogo.bp, url_prefix='/api')
app.register_blueprint(statistiche.bp, url_prefix='/api')
app.register_blueprint(media_email.bp, url_prefix='/api')

app.config["UTENTI_ONLINE"] = UTENTI_ONLINE
app.config["STORICO_ONLINE"] = STORICO_ONLINE

@app.before_request
def registra_presenza():
    if not request.path.startswith("/css/") and not request.path.startswith("/js/"):
        aggiorna_online()

@app.route('/')
def home():
    return app.send_static_file('index.html')

@app.errorhandler(404)
def not_found(e):
    return jsonify({'errore': 'risorsa non trovata'}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({'errore': 'errore interno del server'}), 500

if __name__ == '__main__':
    app.run(debug=Config.DEBUG)