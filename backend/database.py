import mysql.connector
from mysql.connector import pooling
import os
from config import Config

# Pool di connessioni MySQL
_pool = None

def get_pool():
    global _pool
    if _pool is None:
        _pool = pooling.MySQLConnectionPool(
            pool_name='cultura_pool',
            pool_size=15,
            host=Config.MYSQL_HOST,
            port=Config.MYSQL_PORT,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DATABASE,
            autocommit=False,
            charset='utf8mb4',
            collation='utf8mb4_unicode_ci'
        )
    return _pool

class ConnessioneDict:
    # Wrapper semplice per avere sempre i risultati delle query come dizionari
    def __init__(self, conn):
        self._conn = conn

    def cursor(self, *args, **kwargs):
        kwargs.setdefault('dictionary', True)
        return self._conn.cursor(*args, **kwargs)

    def commit(self):
        return self._conn.commit()

    def rollback(self):
        return self._conn.rollback()

    def close(self):
        return self._conn.close()

def get_db():
    # Ottiene una connessione dal pool con cursore a dizionario
    conn = get_pool().get_connection()
    return ConnessioneDict(conn)

def chiudi_db(conn):
    if conn:
        conn.close()

def leggi(query, parametri=()):
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(query, parametri)
        righe = cursor.fetchall()
        cursor.close()
        return righe
    finally:
        chiudi_db(conn)

def scrivi(query, parametri=()):
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(query, parametri)
        conn.commit()
        ultimo = cursor.lastrowid
        cursor.close()
        return ultimo
    finally:
        chiudi_db(conn)

def esegui_script(sql_script):
    # Esegue script SQL multipli (per schema.sql)
    conn = get_db()
    try:
        cursor = conn.cursor()
        for statement in sql_script.split(';'):
            stmt = statement.strip()
            if stmt:
                cursor.execute(stmt)
        conn.commit()
        cursor.close()
    finally:
        chiudi_db(conn)

def crea_schema():
    # Legge schema.sql e crea le tabelle
    schema_path = os.path.join(os.path.dirname(__file__), 'schema.sql')
    with open(schema_path, 'r', encoding='utf-8') as f:
        sql_script = f.read()
    esegui_script(sql_script)

def test_connessione():
    # Test rapido della connessione
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('SELECT 1')
        cursor.fetchone()
        cursor.close()
        chiudi_db(conn)
        return True
    except Exception as e:
        print(f'Errore connessione MySQL: {e}')
        return False
