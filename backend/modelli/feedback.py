class Feedback:
    def __init__(self, id, prenotazione_id, voto, commento, creato_il):
        self.id = id
        self.prenotazione_id = prenotazione_id
        self.voto = voto
        self.commento = commento
        self.creato_il = creato_il

    @staticmethod
    def esiste(conn, id_prenotazione):
        cur = conn.cursor()
        try:
            cur.execute('SELECT id FROM feedback WHERE prenotazione_id = %s', (id_prenotazione,))
            return cur.fetchone() is not None
        finally:
            cur.close()

    @staticmethod
    def crea(conn, id_prenotazione, voto, commento):
        cur = conn.cursor()
        try:
            cur.execute(
                'INSERT INTO feedback (prenotazione_id, voto, commento) VALUES (%s,%s,%s)',
                (id_prenotazione, voto, commento)
            )
            return cur.lastrowid
        finally:
            cur.close()

    @staticmethod
    def media_per_tipo(conn):
        cur = conn.cursor()
        try:
            cur.execute(
                '''SELECT e.tipo, ROUND(AVG(f.voto), 2) AS media, COUNT(f.id) AS quanti
                   FROM feedback f
                   JOIN prenotazioni p ON p.id = f.prenotazione_id
                   JOIN eventi e ON e.id = p.evento_id
                   GROUP BY e.tipo'''
            )
            return cur.fetchall()
        finally:
            cur.close()
