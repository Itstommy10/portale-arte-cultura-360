import os
import sys

import pytest

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "backend"))

import database
from modelli.evento import Evento
from modelli.prenotazione import Prenotazione


@pytest.fixture
def conn(tmp_path, monkeypatch):
    # uso un db di prova su file temporaneo
    monkeypatch.setattr(database, "DB", str(tmp_path / "test.db"))
    database.crea_schema()
    conn = database.get_db()
    conn.execute(
        "INSERT INTO eventi (titolo, tipo, data_ora, posti_totali) VALUES (?,?,?,?)",
        ("Prova", "visita", "2030-01-01 10:00", 10)
    )
    conn.commit()
    yield conn
    conn.close()


def test_posti_occupati_parte_da_zero(conn):
    assert Prenotazione.posti_occupati(conn, 1) == 0


def test_crea_e_conta(conn):
    Prenotazione.crea(conn, 1, 1, 2)
    assert Prenotazione.posti_occupati(conn, 1) == 2


def test_annulla_toglie_i_posti(conn):
    id = Prenotazione.crea(conn, 1, 1, 2)
    Prenotazione.annulla(conn, id, 1)
    assert Prenotazione.posti_occupati(conn, 1) == 0
