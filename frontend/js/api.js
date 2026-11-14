const API_URL = "/api";

async function getJson(url) {
    const ris = await fetch(API_URL + url);
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || "errore");
    }
    return data;
}

async function postJson(url, body) {
    const ris = await fetch(API_URL + url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || "errore");
    }
    return data;
}

async function deleteJson(url) {
    const ris = await fetch(API_URL + url, { method: "DELETE" });
    const data = await ris.json();
    if (!ris.ok) {
        throw new Error(data.errore || "errore");
    }
    return data;
}

async function getEventi() { return getJson("/eventi"); }
async function getEvento(id) { return getJson("/eventi/" + id); }
async function postEvento(e) { return postJson("/eventi", e); }
async function prenota(eventoId, persone) {
    return postJson("/prenotazioni", { evento_id: eventoId, numero_persone: persone });
}
async function getMiePrenotazioni() { return getJson("/prenotazioni/mie"); }
async function annullaPrenotazione(id) { return deleteJson("/prenotazioni/" + id); }
async function lasciaFeedback(id, voto, commento) {
    return postJson("/feedback", { prenotazione_id: id, voto: voto, commento: commento });
}
async function getOpere(cerca) {
    let url = "/opere";
    if (cerca) {
        url += "?cerca=" + encodeURIComponent(cerca);
    }
    return getJson(url);
}
async function getStatistiche() { return getJson("/statistiche"); }
