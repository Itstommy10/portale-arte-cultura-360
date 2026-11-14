class Evento:
    def __init__(self, id, titolo, descrizione, tipo, data_ora, posti_totali, prezzo, attivo):
        self.id = id
        self.titolo = titolo
        self.descrizione = descrizione
        self.tipo = tipo
        self.data_ora = data_ora
        self.posti_totali = posti_totali
        self.prezzo = prezzo
        self.attivo = attivo

    @staticmethod
    def elenco(conn, solo_attivi=True):
        # eventi con i posti ancora liberi
        sql = """
            SELECT e.*, COALESCE(SUM(p.numero_persone), 0) AS occupati
            FROM eventi e
            LEFT JOIN prenotazioni p ON p.evento_id = e.id AND p.stato = 'confermata'
        """
        if solo_attivi:
            sql += " WHERE e.attivo = 1"
        sql += " GROUP BY e.id ORDER BY e.data_ora"
        return conn.execute(sql).fetchall()

    @staticmethod
    def cerca(conn, id_evento):
        cur = conn.execute("SELECT * FROM eventi WHERE id = ?", (id_evento,))
        return cur.fetchone()

    @staticmethod
    def crea(conn, titolo, descrizione, tipo, data_ora, posti_totali, prezzo):
        cur = conn.execute(
            "INSERT INTO eventi (titolo, descrizione, tipo, data_ora, posti_totali, prezzo) VALUES (?,?,?,?,?,?)",
            (titolo, descrizione, tipo, data_ora, posti_totali, prezzo)
        )
        return cur.lastrowid

    @staticmethod
    def modifica(conn, id_evento, titolo, descrizione, tipo, data_ora, posti_totali, prezzo):
        conn.execute(
            "UPDATE eventi SET titolo=?, descrizione=?, tipo=?, data_ora=?, posti_totali=?, prezzo=? WHERE id=?",
            (titolo, descrizione, tipo, data_ora, posti_totali, prezzo, id_evento)
        )

    @staticmethod
    def disattiva(conn, id_evento):
        # non cancello la riga, la segno come non attiva
        conn.execute("UPDATE eventi SET attivo = 0 WHERE id = ?", (id_evento,))
