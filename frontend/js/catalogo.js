async function caricaOpere(testo) {
    const contenitore = document.getElementById("lista-opere");
    if (!contenitore) {
        return;
    }
    try {
        const opere = await getOpere(testo);
        if (opere.length === 0) {
            contenitore.innerHTML = "<p>Nessun risultato.</p>";
            return;
        }
        let html = "<table><tr><th>Titolo</th><th>Autore</th><th>Anno</th><th>Sala</th></tr>";
        for (const o of opere) {
            html += "<tr><td>" + o.titolo + "</td><td>" + o.autore + "</td><td>" + o.anno + "</td><td>" + o.sala + "</td></tr>";
        }
        html += "</table>";
        contenitore.innerHTML = html;
    } catch (err) {
        contenitore.textContent = err.message;
    }
}

const btn = document.getElementById("btn-cerca");
if (btn) {
    btn.addEventListener("click", function() {
        caricaOpere(document.getElementById("cerca").value);
    });
}

caricaOpere("");
