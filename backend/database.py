import sqlite3
import os

DB = "cultura.db"
SCHEMA = os.path.join(os.path.dirname(__file__), "schema.sql")

def get_db():
    # apro la connessione
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

def chiudi_db(conn):
    conn.close()

def leggi(query, parametri=()):
    conn = get_db()
    righe = conn.execute(query, parametri).fetchall()
    chiudi_db(conn)
    return righe

def scrivi(query, parametri=()):
    conn = get_db()
    conn.execute(query, parametri)
    conn.commit()
    ultimo = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    chiudi_db(conn)
    return ultimo

def crea_schema():
    # leggo schema.sql e creo le tabelle
    conn = get_db()
    with open(SCHEMA) as f:
        conn.executescript(f.read())
    conn.commit()
    chiudi_db(conn)
