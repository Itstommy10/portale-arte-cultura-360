-- Script di setup MySQL per Portale Arte & Cultura 360
-- Eseguire come utente root: mysql -u root -p < setup_mysql.sql

-- Crea database con charset UTF-8 completo
CREATE DATABASE IF NOT EXISTS cultura
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Crea utente dedicato (opzionale ma raccomandato per sicurezza)
-- Sostituisci 'password_sicura' con una password forte
CREATE USER IF NOT EXISTS 'cultura_user'@'localhost' IDENTIFIED BY 'password_sicura';

-- Assegna privilegi sul database cultura
GRANT ALL PRIVILEGES ON cultura.* TO 'cultura_user'@'localhost';

-- Applica i privilegi
FLUSH PRIVILEGES;

-- Mostra conferma
SELECT 'Database e utente creati con successo' AS messaggio;
SHOW DATABASES LIKE 'cultura';
SELECT User, Host FROM mysql.user WHERE User = 'cultura_user';
