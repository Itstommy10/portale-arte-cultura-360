from database import get_db, chiudi_db, crea_schema
from werkzeug.security import generate_password_hash

def avvia():
    crea_schema()
    conn = get_db()

    # svuoto le tabelle cosi' si puo' rilanciare lo script
    conn.executescript("DELETE FROM feedback; DELETE FROM prenotazioni; DELETE FROM eventi; DELETE FROM utenti;")

    conn.execute(
        "INSERT INTO utenti (nome, email, password_hash, ruolo) VALUES (?,?,?,?)",
        ("Marco", "marco@esempio.it", generate_password_hash("prova123"), "visitatore")
    )
    conn.execute(
        "INSERT INTO utenti (nome, email, password_hash, ruolo) VALUES (?,?,?,?)",
        ("Giulia", "giulia@esempio.it", generate_password_hash("prova123"), "operatore")
    )

    eventi = [
        ("Visita guidata alla collezione", "Giro tra le sale espositive", "visita", "2026-12-01 10:00", 20, 5.0, 1),
        ("Laboratorio per bambini", "Coloriamo insieme", "laboratorio", "2026-12-05 15:00", 12, 8.0, 1),
        ("Conferenza sull'arte moderna", "Relazione del prof. Bianchi", "conferenza", "2026-12-10 18:00", 50, 0.0, 1),
    ]
    for e in eventi:
        conn.execute(
            "INSERT INTO eventi (titolo, descrizione, tipo, data_ora, posti_totali, prezzo, attivo) VALUES (?,?,?,?,?,?,?)",
            e
        )

    opere = [
        ("Ritratto di famiglia", "Anonimo", 1630, "Sala 1", "Olio su tela", None),
        ("Paesaggio invernale", "L. Ferrari", 1889, "Sala 2", "Tempera su tavola", None),
    ]
    for o in opere:
        conn.execute(
            "INSERT INTO opere (titolo, autore, anno, sala, descrizione, immagine) VALUES (?,?,?,?,?,?)",
            o
        )

    conn.commit()
    chiudi_db(conn)
    print("Database creato e dati di prova inseriti.")

if __name__ == "__main__":
    avvia()
