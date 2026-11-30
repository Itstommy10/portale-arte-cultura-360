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
        cur = conn.cursor()
        try:
            cur.execute(
                'SELECT COALESCE(SUM(numero_persone), 0) AS occupati FROM prenotazioni WHERE evento_id = %s AND stato = %s',
                (id_evento, 'confermata')
            )
            riga = cur.fetchone()
            return int(riga['occupati']) if riga else 0
        finally:
            cur.close()

    @staticmethod
    def crea(conn, utente_id, id_evento, numero_persone):
        cur = conn.cursor()
        try:
            cur.execute(
                'INSERT INTO prenotazioni (utente_id, evento_id, numero_persone) VALUES (%s,%s,%s)',
                (utente_id, id_evento, numero_persone)
            )
            return cur.lastrowid
        finally:
            cur.close()

    @staticmethod
    def mie(conn, utente_id):
        cur = conn.cursor()
        try:
            cur.execute(
                '''SELECT p.*, e.titolo, e.data_ora, e.tipo, e.prezzo, e.luogo
                   FROM prenotazioni p
                   JOIN eventi e ON e.id = p.evento_id
                   WHERE p.utente_id = %s
                   ORDER BY e.data_ora DESC''',
                (utente_id,)
            )
            return cur.fetchall()
        finally:
            cur.close()

    @staticmethod
    def cerca(conn, id_prenotazione):
        cur = conn.cursor()
        try:
            cur.execute('SELECT * FROM prenotazioni WHERE id = %s', (id_prenotazione,))
            return cur.fetchone()
        finally:
            cur.close()

    @staticmethod
    def annulla(conn, id_prenotazione, utente_id):
        cur = conn.cursor()
        try:
            cur.execute(
                'UPDATE prenotazioni SET stato = %s WHERE id = %s AND utente_id = %s',
                ('annullata', id_prenotazione, utente_id)
            )
            return cur.rowcount > 0
        finally:
            cur.close()
