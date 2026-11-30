class Evento:
    def __init__(self, id, titolo, descrizione, tipo, data_ora, posti_totali, prezzo, attivo,
                 luogo=None, indirizzo=None, lat=None, lng=None):
        self.id = id
        self.titolo = titolo
        self.descrizione = descrizione
        self.tipo = tipo
        self.data_ora = data_ora
        self.posti_totali = posti_totali
        self.prezzo = prezzo
        self.luogo = luogo
        self.indirizzo = indirizzo
        self.lat = lat
        self.lng = lng
        self.attivo = attivo

    @staticmethod
    def elenco(conn, solo_attivi=True):
        # LEFT JOIN include anche eventi senza prenotazioni; COALESCE trasforma NULL in 0
        sql = '''
            SELECT e.*, COALESCE(SUM(p.numero_persone), 0) AS occupati
            FROM eventi e
            LEFT JOIN prenotazioni p ON p.evento_id = e.id AND p.stato = %s
        '''
        params = ('confermata',)
        if solo_attivi:
            sql += ' WHERE e.attivo = 1'
        sql += ' GROUP BY e.id ORDER BY e.data_ora'
        cur = conn.cursor()
        try:
            cur.execute(sql, params)
            return cur.fetchall()
        finally:
            cur.close()

    @staticmethod
    def cerca(conn, id_evento):
        sql = '''
            SELECT e.*, COALESCE(SUM(p.numero_persone), 0) AS occupati
            FROM eventi e
            LEFT JOIN prenotazioni p ON p.evento_id = e.id AND p.stato = %s
            WHERE e.id = %s
            GROUP BY e.id
        '''
        cur = conn.cursor()
        try:
            cur.execute(sql, ('confermata', id_evento))
            return cur.fetchone()
        finally:
            cur.close()

    @staticmethod
    def crea(conn, titolo, descrizione, tipo, data_ora, posti_totali, prezzo,
             luogo=None, indirizzo=None, lat=None, lng=None, immagine=None):
        cur = conn.cursor()
        try:
            cur.execute(
                '''INSERT INTO eventi
                   (titolo, descrizione, tipo, data_ora, posti_totali, prezzo, luogo, indirizzo, lat, lng, immagine)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)''',
                (titolo, descrizione, tipo, data_ora, posti_totali, prezzo, luogo, indirizzo, lat, lng, immagine)
            )
            return cur.lastrowid
        finally:
            cur.close()

    @staticmethod
    def modifica(conn, id_evento, titolo, descrizione, tipo, data_ora, posti_totali, prezzo,
                 luogo=None, indirizzo=None, lat=None, lng=None, immagine=None):
        cur = conn.cursor()
        try:
            cur.execute(
                '''UPDATE eventi
                   SET titolo=%s, descrizione=%s, tipo=%s, data_ora=%s, posti_totali=%s,
                       prezzo=%s, luogo=%s, indirizzo=%s, lat=%s, lng=%s, immagine=%s
                   WHERE id=%s''',
                (titolo, descrizione, tipo, data_ora, posti_totali, prezzo,
                 luogo, indirizzo, lat, lng, immagine, id_evento)
            )
        finally:
            cur.close()

    @staticmethod
    def disattiva(conn, id_evento):
        cur = conn.cursor()
        try:
            cur.execute('UPDATE eventi SET attivo = 0 WHERE id = %s', (id_evento,))
        finally:
            cur.close()
