import os
import sys
import pytest

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "backend"))

import database
from modelli.evento import Evento
from modelli.prenotazione import Prenotazione


@pytest.fixture
def conn_e_evento():
    # Crea un evento di prova dentro una transazione che viene annullata a fine test
    c = database.get_db()
    id_evento = Evento.crea(
        c, "Visita test prenotazioni", "Desc", "visita",
        "2030-09-15 11:00", 10, 12.0
    )
    yield c, id_evento
    c.rollback()
    database.chiudi_db(c)


def test_posti_occupati_parte_da_zero(conn_e_evento):
    conn, id_evento = conn_e_evento
    assert Prenotazione.posti_occupati(conn, id_evento) == 0


def test_crea_e_conta_posti(conn_e_evento):
    conn, id_evento = conn_e_evento
    # Usa l'utente 1 (presente nei dati di prova)
    Prenotazione.crea(conn, 1, id_evento, 3)
    assert Prenotazione.posti_occupati(conn, id_evento) == 3


def test_annulla_libera_i_posti(conn_e_evento):
    conn, id_evento = conn_e_evento
    id_pren = Prenotazione.crea(conn, 1, id_evento, 4)
    assert Prenotazione.posti_occupati(conn, id_evento) == 4

    ok = Prenotazione.annulla(conn, id_pren, 1)
    assert ok is True
    assert Prenotazione.posti_occupati(conn, id_evento) == 0
