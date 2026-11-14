from flask import Flask, jsonify

from rotte import eventi, prenotazioni, feedback, utenti, catalogo, statistiche

app = Flask(__name__, static_folder="../frontend", static_url_path="")
app.secret_key = "arte-cultura-360-chiave-segreta"

app.register_blueprint(eventi.bp, url_prefix="/api")
app.register_blueprint(prenotazioni.bp, url_prefix="/api")
app.register_blueprint(feedback.bp, url_prefix="/api")
app.register_blueprint(utenti.bp, url_prefix="/api")
app.register_blueprint(catalogo.bp, url_prefix="/api")
app.register_blueprint(statistiche.bp, url_prefix="/api")

@app.route("/")
def home():
    # la home e' la pagina degli eventi
    return app.send_static_file("index.html")

@app.errorhandler(404)
def not_found(e):
    return jsonify({"errore": "risorsa non trovata"}), 404

if __name__ == "__main__":
    app.run(debug=True)
