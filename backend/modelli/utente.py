class Utente:
    def __init__(self, id, nome, email, password_hash, ruolo, creato_il=None,
                 telefono=None, verificato=1, codice_verifica=None):
        self.id = id
        self.nome = nome
        self.email = email
        self.telefono = telefono
        self.password_hash = password_hash
        self.ruolo = ruolo
        self.verificato = verificato
        self.codice_verifica = codice_verifica
        self.creato_il = creato_il

    @staticmethod
    def cerca_per_email(conn, email):
        cur = conn.cursor()
        try:
            cur.execute('SELECT * FROM utenti WHERE email = %s', (email,))
            riga = cur.fetchone()
            if riga is None:
                return None
            return Utente(**riga)
        finally:
            cur.close()

    @staticmethod
    def crea(conn, nome, email, password_hash, ruolo='visitatore'):
        cur = conn.cursor()
        try:
            cur.execute(
                'INSERT INTO utenti (nome, email, password_hash, ruolo) VALUES (%s,%s,%s,%s)',
                (nome, email, password_hash, ruolo)
            )
            return cur.lastrowid
        finally:
            cur.close()
