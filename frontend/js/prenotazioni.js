async function caricaMie() {
    const contenitore = document.getElementById("lista-prenotazioni");
    if (!contenitore) {
        return;
    }
    try {
        const prenotazioni = await getMiePrenotazioni();
        if (prenotazioni.length === 0) {
            contenitore.innerHTML = "<p>Nessuna prenotazione.</p>";
            return;
        }
        let html = "<table><tr><th>Evento</th><th>Data</th><th>Persone</th><th>Stato</th><th></th></tr>";
        for (const p of prenotazioni) {
            html += "<tr><td>" + p.titolo + "</td><td>" + p.data_ora + "</td><td>" + p.numero_persone + "</td><td>" + p.stato + "</td>";
            html += '<td><button data-id="' + p.id + '">Annulla</button></td></tr>';
        }
        html += "</table>";
        contenitore.innerHTML = html;
        contenitore.querySelectorAll("button").forEach(function(b) {
            b.addEventListener("click", annulla);
        });
    } catch (err) {
        contenitore.textContent = err.message;
    }
}

async function annulla(e) {
    const id = e.target.dataset.id;
    if (!confirm("Annullare questa prenotazione?")) {
        return;
    }
    try {
        await annullaPrenotazione(id);
        caricaMie();
    } catch (err) {
        document.getElementById("messaggio").textContent = err.message;
    }
}

caricaMie();
