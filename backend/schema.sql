-- tabella utenti
CREATE TABLE IF NOT EXISTS utenti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    ruolo TEXT NOT NULL DEFAULT 'visitatore',
    creato_il TEXT DEFAULT CURRENT_TIMESTAMP
);

-- tabella eventi
CREATE TABLE IF NOT EXISTS eventi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titolo TEXT NOT NULL,
    descrizione TEXT,
    tipo TEXT CHECK(tipo IN ('visita','laboratorio','conferenza')),
    data_ora TEXT NOT NULL,
    posti_totali INTEGER NOT NULL DEFAULT 0,
    prezzo REAL DEFAULT 0,
    attivo INTEGER DEFAULT 1
);

-- tabella prenotazioni
CREATE TABLE IF NOT EXISTS prenotazioni (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    utente_id INTEGER NOT NULL,
    evento_id INTEGER NOT NULL,
    numero_persone INTEGER NOT NULL DEFAULT 1,
    stato TEXT DEFAULT 'confermata',
    creata_il TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utente_id) REFERENCES utenti(id),
    FOREIGN KEY (evento_id) REFERENCES eventi(id)
);

-- tabella feedback
CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prenotazione_id INTEGER NOT NULL UNIQUE,
    voto INTEGER CHECK(voto >= 1 AND voto <= 5),
    commento TEXT,
    creato_il TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prenotazione_id) REFERENCES prenotazioni(id)
);

-- tabella opere
CREATE TABLE IF NOT EXISTS opere (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titolo TEXT NOT NULL,
    autore TEXT,
    anno INTEGER,
    sala TEXT,
    descrizione TEXT,
    immagine TEXT
);

-- indice per cercare eventi per data
CREATE INDEX IF NOT EXISTS idx_eventi_data ON eventi(data_ora);
