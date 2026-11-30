import os
import sys
import pytest

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "backend"))

import database
from modelli.evento import Evento


@pytest.fixture
def conn():
    # Setup: apre una connessione MySQL prima di ogni singolo test.
    # Il codice dopo 'yield' (teardown) viene eseguito automaticamente a fine test:
    # c.rollback() annulla tutte le modifiche di prova lasciando pulito il database reale.
    c = database.get_db()
    yield c
    c.rollback()
    database.chiudi_db(c)


def test_crea_e_trova_evento_con_gps(conn):
    nuovo_id = Evento.crea(
        conn, "Mostra di prova", "Descrizione test", "visita",
        "2030-05-10 10:00", 20, 8.50,
        "Sala Esposizioni", "Via Roma 1, Roma", 41.9028, 12.4964
    )
    riga = Evento.cerca(conn, nuovo_id)
    assert riga is not None
    assert riga["titolo"] == "Mostra di prova"
    assert riga["luogo"] == "Sala Esposizioni"
    assert float(riga["lat"]) == pytest.approx(41.9028, rel=1e-4)


def test_modifica_evento(conn):
    nuovo_id = Evento.crea(
        conn, "Evento iniziale", "Desc", "laboratorio",
        "2030-06-01 15:00", 15, 10.0
    )
    Evento.modifica(
        conn, nuovo_id, "Evento aggiornato", "Desc 2", "laboratorio",
        "2030-06-01 15:00", 30, 12.0, "Laboratorio A"
    )
    riga = Evento.cerca(conn, nuovo_id)
    assert riga["titolo"] == "Evento aggiornato"
    assert riga["posti_totali"] == 30
    assert riga["luogo"] == "Laboratorio A"


def test_disattiva_nasconde_dall_elenco(conn):
    nuovo_id = Evento.crea(
        conn, "Evento temporaneo", "Desc", "conferenza",
        "2030-07-01 18:00", 40, 0.0
    )
    Evento.disattiva(conn, nuovo_id)
    attivi = Evento.elenco(conn, solo_attivi=True)
    ids_attivi = [e["id"] for e in attivi]
    assert nuovo_id not in ids_attivi
