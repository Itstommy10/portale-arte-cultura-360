async function caricaEventi() {
    const lista = document.getElementById("lista-eventi");
    if (!lista) {
        return;
    }
    try {
        const eventi = await getEventi();
        let html = "";
        for (const e of eventi) {
            html += '<div class="card"><h3><a href="evento.html?id=' + e.id + '">' + e.titolo + "</a></h3>";
            html += "<p>" + e.descrizione + "</p>";
            html += "<p>Data: " + e.data_ora + "</p>";
            html += "<p>Posti: " + e.occupati + " / " + e.posti_totali + "</p></div>";
        }
        lista.innerHTML = html || "<p>Nessun evento.</p>";
    } catch (err) {
        lista.textContent = err.message;
    }
}

async function caricaDettaglio() {
    const dettaglio = document.getElementById("dettaglio");
    if (!dettaglio) {
        return;
    }
    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    if (!id) {
        return;
    }
    try {
        const e = await getEvento(id);
        dettaglio.innerHTML =
            "<h2>" + e.titolo + "</h2><p>" + e.descrizione + "</p>" +
            "<p>Data: " + e.data_ora + "</p>" +
            "<p>Posti: " + e.occupati + " / " + e.posti_totali + "</p>";
        const form = document.getElementById("form-prenota");
        form.style.display = "block";
        form.addEventListener("submit", async function(ev) {
            ev.preventDefault();
            const persone = parseInt(document.getElementById("persone").value);
            try {
                const r = await prenota(id, persone);
                document.getElementById("messaggio").textContent = "Prenotazione fatta, id " + r.id;
            } catch (err) {
                document.getElementById("messaggio").textContent = err.message;
            }
        });
    } catch (err) {
        dettaglio.textContent = err.message;
    }
}

caricaEventi();
caricaDettaglio();
