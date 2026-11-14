import os
import sys

import pytest

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "backend"))

import database
from modelli.evento import Evento


@pytest.fixture
def conn(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DB", str(tmp_path / "test.db"))
    database.crea_schema()
    conn = database.get_db()
    yield conn
    conn.close()


def test_elenco_vuoto(conn):
    assert Evento.elenco(conn) == []


def test_crea_e_trova(conn):
    id = Evento.crea(conn, "Mostra", "desc", "visita", "2030-01-01 10:00", 10, 5.0)
    riga = Evento.cerca(conn, id)
    assert riga["titolo"] == "Mostra"


def test_disattiva_nasconde_dall_elenco(conn):
    id = Evento.crea(conn, "Mostra", "desc", "visita", "2030-01-01 10:00", 10, 5.0)
    Evento.disattiva(conn, id)
    assert len(Evento.elenco(conn, True)) == 0
