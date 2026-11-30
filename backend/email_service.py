import json
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

CONFIG_FILE = os.path.join(os.path.dirname(__file__), "smtp_config.json")


def leggi_config_smtp():
    # Legge prima da smtp_config.json (salvato da browser), altrimenti da .env
    dati = {
        "host": os.getenv("SMTP_HOST", ""),
        "port": int(os.getenv("SMTP_PORT", "587")),
        "user": os.getenv("SMTP_USER", ""),
        "password": os.getenv("SMTP_PASSWORD", ""),
        "from_addr": os.getenv("SMTP_FROM", "")
    }
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                salvati = json.load(f)
            dati.update({k: v for k, v in salvati.items() if v is not None})
        except Exception:
            pass
    if not dati["from_addr"]:
        dati["from_addr"] = dati["user"] or "noreply@museocivico.it"
    return dati


def salva_config_smtp(nuovi):
    attuale = leggi_config_smtp()
    attuale["host"] = (nuovi.get("host") or "").strip()
    attuale["port"] = int(nuovi.get("port") or 587)
    attuale["user"] = (nuovi.get("user") or "").strip()
    attuale["from_addr"] = (nuovi.get("from_addr") or "").strip() or attuale["user"]
    # Aggiorna la password solo se inserita
    if nuovi.get("password"):
        attuale["password"] = nuovi["password"]
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(attuale, f, indent=2)
    return attuale


def costruisci_template_html(titolo, corpo_html):
    # Template HTML semplice e pulito per le email del portale
    return f"""
    <!DOCTYPE html>
    <html lang="it">
    <head><meta charset="UTF-8"></head>
    <body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f4f4; padding: 24px; color: #222;">
        <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #d8d8d8; border-radius: 4px; overflow: hidden;">
            <div style="background: #2c5282; color: #ffffff; padding: 16px 24px;">
                <h2 style="margin: 0; font-size: 18px;">Portale Arte &amp; Cultura 360</h2>
            </div>
            <div style="padding: 24px;">
                <h3 style="margin-top: 0; color: #2c5282;">{titolo}</h3>
                {corpo_html}
                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;">
                <p style="font-size: 12px; color: #666; margin: 0;">
                    Museo Civico - Email automatica generata dal Portale Arte &amp; Cultura 360.
                </p>
            </div>
        </div>
    </body>
    </html>
    """


def invia_email_html(destinatario, oggetto, titolo, corpo_html):
    cfg = leggi_config_smtp()
    # Se SMTP non è configurato, registra in console senza bloccare l'applicazione
    if not cfg["host"] or not cfg["user"] or not cfg["password"]:
        print(f"[EMAIL SIMULATA] A: {destinatario} | Oggetto: {oggetto}")
        return {"inviata": False, "simulata": True, "messaggio": "SMTP non configurato (email simulata in console)"}

    msg = MIMEMultipart("alternative")
    msg["Subject"] = oggetto
    msg["From"] = cfg["from_addr"]
    msg["To"] = destinatario
    msg.attach(MIMEText(costruisci_template_html(titolo, corpo_html), "html", "utf-8"))

    try:
        # Connessione SMTP con STARTTLS per cifrare il canale prima del login
        with smtplib.SMTP(cfg["host"], int(cfg["port"]), timeout=10) as server:
            server.starttls()
            server.login(cfg["user"], cfg["password"])
            server.sendmail(cfg["from_addr"], destinatario, msg.as_string())
        return {"inviata": True, "simulata": False, "messaggio": "Email inviata correttamente"}
    except Exception as err:
        print(f"[ERRORE SMTP] {err}")
        return {"inviata": False, "simulata": False, "messaggio": str(err)}


def invia_conferma_prenotazione(destinatario, nome, titolo_evento, data_ora, persone, luogo=None):
    corpo = f"""
        <p>Ciao <strong>{nome}</strong>,</p>
        <p>La tua prenotazione è stata confermata:</p>
        <ul>
            <li><strong>Evento:</strong> {titolo_evento}</li>
            <li><strong>Data e ora:</strong> {data_ora}</li>
            <li><strong>Numero persone:</strong> {persone}</li>
            <li><strong>Sede:</strong> {luogo or 'Museo Civico'}</li>
        </ul>
        <p>Ti aspettiamo!</p>
    """
    return invia_email_html(destinatario, f"Conferma prenotazione: {titolo_evento}", "Prenotazione confermata", corpo)


def invia_annullamento_prenotazione(destinatario, nome, titolo_evento):
    corpo = f"""
        <p>Ciao <strong>{nome}</strong>,</p>
        <p>La tua prenotazione per l'evento <strong>{titolo_evento}</strong> è stata annullata come richiesto.</p>
    """
    return invia_email_html(destinatario, f"Annullamento prenotazione: {titolo_evento}", "Prenotazione annullata", corpo)
