import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app import app


def test_api_eventi_risponde_200_json():
    client = app.test_client()
    res = client.get("/api/eventi")
    assert res.status_code == 200
    dati = res.get_json()
    assert isinstance(dati, list)


def test_api_statistiche_senza_operatore_risponde_403():
    client = app.test_client()
    res = client.get("/api/statistiche")
    assert res.status_code == 403
    dati = res.get_json()
    assert "errore" in dati


def test_api_rotta_inesistente_risponde_404_json():
    client = app.test_client()
    res = client.get("/api/rotta-inesistente")
    assert res.status_code == 404
    dati = res.get_json()
    assert "errore" in dati
