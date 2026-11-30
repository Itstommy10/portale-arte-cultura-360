-- Schema MySQL per Portale Arte & Cultura 360
-- Carattere set e collation per supporto UTF-8 completo (emoji, accenti, ecc.)

CREATE DATABASE IF NOT EXISTS cultura
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE cultura;

-- Tabella utenti
CREATE TABLE IF NOT EXISTS utenti (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    telefono VARCHAR(30),
    password_hash VARCHAR(255) NOT NULL,
    ruolo ENUM('visitatore', 'operatore') NOT NULL DEFAULT 'visitatore',
    verificato TINYINT(1) DEFAULT 1,
    codice_verifica VARCHAR(10),
    creato_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabella eventi
CREATE TABLE IF NOT EXISTS eventi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titolo VARCHAR(255) NOT NULL,
    descrizione TEXT,
    tipo ENUM('visita', 'laboratorio', 'conferenza') NOT NULL,
    data_ora DATETIME NOT NULL,
    posti_totali INT NOT NULL DEFAULT 0,
    prezzo DECIMAL(10,2) DEFAULT 0.00,
    luogo VARCHAR(255),
    indirizzo VARCHAR(255),
    lat DECIMAL(9,6),
    lng DECIMAL(9,6),
    immagine VARCHAR(500),
    attivo TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabella prenotazioni
CREATE TABLE IF NOT EXISTS prenotazioni (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utente_id INT NOT NULL,
    evento_id INT NOT NULL,
    numero_persone INT NOT NULL DEFAULT 1,
    stato ENUM('confermata', 'annullata') DEFAULT 'confermata',
    creata_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utente_id) REFERENCES utenti(id) ON DELETE CASCADE,
    FOREIGN KEY (evento_id) REFERENCES eventi(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabella feedback
CREATE TABLE IF NOT EXISTS feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    prenotazione_id INT NOT NULL UNIQUE,
    voto TINYINT UNSIGNED NOT NULL CHECK (voto >= 1 AND voto <= 5),
    commento TEXT,
    creato_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prenotazione_id) REFERENCES prenotazioni(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabella opere (catalogo)
CREATE TABLE IF NOT EXISTS opere (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titolo VARCHAR(255) NOT NULL,
    autore VARCHAR(255),
    anno INT,
    sala VARCHAR(100),
    descrizione TEXT,
    immagine VARCHAR(500)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabella richieste di modifica prenotazione
CREATE TABLE IF NOT EXISTS richieste_modifica (
    id INT AUTO_INCREMENT PRIMARY KEY,
    prenotazione_id INT NOT NULL,
    utente_id INT NOT NULL,
    nuove_persone INT NOT NULL,
    messaggio_utente TEXT,
    stato ENUM('in_attesa', 'accettata', 'rifiutata') DEFAULT 'in_attesa',
    risposta_operatore TEXT,
    creata_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prenotazione_id) REFERENCES prenotazioni(id) ON DELETE CASCADE,
    FOREIGN KEY (utente_id) REFERENCES utenti(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_eventi_data ON eventi(data_ora);
CREATE INDEX IF NOT EXISTS idx_prenotazioni_utente ON prenotazioni(utente_id);
CREATE INDEX IF NOT EXISTS idx_prenotazioni_evento ON prenotazioni(evento_id);
CREATE INDEX IF NOT EXISTS idx_opere_titolo ON opere(titolo);
CREATE INDEX IF NOT EXISTS idx_opere_autore ON opere(autore);
