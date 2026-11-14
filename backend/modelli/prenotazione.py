class Prenotazione:
    def __init__(self, id, utente_id, evento_id, numero_persone, stato, creata_il):
        self.id = id
        self.utente_id = utente_id
        self.evento_id = evento_id
        self.numero_persone = numero_persone
        self.stato = stato
        self.creata_il = creata_il

    @staticmethod
    def posti_occupati(conn, id_evento):
        # sommo solo le prenotazioni confermate
        cur = conn.execute(
            "SELECT COALESCE(SUM(numero_persone), 0) FROM prenotazioni WHERE evento_id = ? AND stato = 'confermata'",
            (id_evento,)
        )
        return cur.fetchone()[0]

    @staticmethod
    def crea(conn, utente_id, id_evento, numero_persone):
        cur = conn.execute(
            "INSERT INTO prenotazioni (utente_id, evento_id, numero_persone) VALUES (?,?,?)",
            (utente_id, id_evento, numero_persone)
        )
        return cur.lastrowid

    @staticmethod
    def mie(conn, utente_id):
        # prenotazioni dell'utente con i dati dell'evento
        cur = conn.execute(
            """SELECT p.*, e.titolo, e.data_ora, e.tipo
               FROM prenotazioni p
               JOIN eventi e ON e.id = p.evento_id
               WHERE p.utente_id = ?
               ORDER BY e.data_ora DESC""",
            (utente_id,)
        )
        return cur.fetchall()

    @staticmethod
    def cerca(conn, id_prenotazione):
        cur = conn.execute("SELECT * FROM prenotazioni WHERE id = ?", (id_prenotazione,))
        return cur.fetchone()

    @staticmethod
    def annulla(conn, id_prenotazione, utente_id):
        # cambio lo stato, la riga resta per le statistiche
        cur = conn.execute(
            "UPDATE prenotazioni SET stato = 'annullata' WHERE id = ? AND utente_id = ?",
            (id_prenotazione, utente_id)
        )
        return cur.rowcount > 0
