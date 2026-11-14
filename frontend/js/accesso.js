document.getElementById("form-login").addEventListener("submit", async function(e) {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    try {
        const data = await postJson("/login", { email: email, password: password });
        localStorage.setItem("ruolo", data.ruolo);
        window.location.href = "index.html";
    } catch (err) {
        document.getElementById("messaggio").textContent = err.message;
    }
});

document.getElementById("form-registrazione").addEventListener("submit", async function(e) {
    e.preventDefault();
    const nome = document.getElementById("nome-reg").value;
    const email = document.getElementById("email-reg").value;
    const password = document.getElementById("password-reg").value;
    try {
        await postJson("/registrazione", { nome: nome, email: email, password: password });
        document.getElementById("messaggio").textContent = "Account creato, ora accedi.";
    } catch (err) {
        document.getElementById("messaggio").textContent = err.message;
    }
});
