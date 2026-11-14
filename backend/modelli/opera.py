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
    def elenco(conn, cerca=""):
        # filtro semplice su titolo e autore
        if cerca:
            testo = "%" + cerca + "%"
            cur = conn.execute(
                "SELECT * FROM opere WHERE titolo LIKE ? OR autore LIKE ? ORDER BY titolo",
                (testo, testo)
            )
        else:
            cur = conn.execute("SELECT * FROM opere ORDER BY titolo")
        return cur.fetchall()
