class Opera:
    def __init__(self, id, titolo, autore, anno, sala, descrizione, immagine):
        self.id = id
        self.titolo = titolo
        self.autore = autore
        self.anno = anno
        self.sala = sala
        self.descrizione = descrizione
        self.immagine = immagine

    @staticmethod
    def elenco(conn, cerca=''):
        cur = conn.cursor()
        try:
            if cerca:
                testo = '%' + cerca + '%'
                cur.execute(
                    'SELECT * FROM opere WHERE titolo LIKE %s OR autore LIKE %s ORDER BY titolo',
                    (testo, testo)
                )
            else:
                cur.execute('SELECT * FROM opere ORDER BY titolo')
            return cur.fetchall()
        finally:
            cur.close()

    @staticmethod
    def crea(conn, titolo, autore, anno, sala, descrizione, immagine):
        cur = conn.cursor()
        try:
            cur.execute(
                'INSERT INTO opere (titolo, autore, anno, sala, descrizione, immagine) VALUES (%s,%s,%s,%s,%s,%s)',
                (titolo, autore, anno, sala, descrizione, immagine)
            )
            return cur.lastrowid
        finally:
            cur.close()
