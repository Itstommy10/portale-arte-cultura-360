class Utente:
    def __init__(self, id, nome, email, ruolo, password_hash=None, creato_il=None):
        self.id = id
        self.nome = nome
        self.email = email
        self.ruolo = ruolo
        self.password_hash = password_hash
        self.creato_il = creato_il

    @staticmethod
    def cerca_per_email(conn, email):
        # torna l'utente con quella email o None
        cur = conn.execute("SELECT * FROM utenti WHERE email = ?", (email,))
        riga = cur.fetchone()
        if riga is None:
            return None
        return Utente(*riga)

    @staticmethod
    def crea(conn, nome, email, password_hash, ruolo="visitatore"):
        cur = conn.execute(
            "INSERT INTO utenti (nome, email, password_hash, ruolo) VALUES (?,?,?,?)",
            (nome, email, password_hash, ruolo)
        )
        return cur.lastrowid
