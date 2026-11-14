async function caricaStats() {
    const contenitore = document.getElementById("statistiche");
    if (!contenitore) {
        return;
    }
    try {
        const s = await getStatistiche();
        let html = "<h4>Prenotazioni per stato</h4><table><tr><th>Stato</th><th>Quante</th></tr>";
        for (const r of s.prenotazioni) {
            html += "<tr><td>" + r.stato + "</td><td>" + r.n + "</td></tr>";
        }
        html += "</table><h4>Voti medi per tipo</h4><table><tr><th>Tipo</th><th>Media</th><th>Quante</th></tr>";
        for (const v of s.voti) {
            html += "<tr><td>" + v.tipo + "</td><td>" + v.media + "</td><td>" + v.n + "</td></tr>";
        }
        html += "</table>";
        contenitore.innerHTML = html;
    } catch (err) {
        contenitore.textContent = err.message;
    }
}

const form = document.getElementById("form-evento");
if (form) {
    form.addEventListener("submit", async function(e) {
        e.preventDefault();
        const evento = {
            titolo: document.getElementById("titolo").value,
            descrizione: document.getElementById("descrizione").value,
            tipo: document.getElementById("tipo").value,
            data_ora: document.getElementById("data_ora").value,
            posti_totali: parseInt(document.getElementById("posti_totali").value),
            prezzo: parseFloat(document.getElementById("prezzo").value)
        };
        try {
            await postEvento(evento);
            document.getElementById("messaggio").textContent = "Evento creato.";
        } catch (err) {
            document.getElementById("messaggio").textContent = err.message;
        }
    });
}

caricaStats();
