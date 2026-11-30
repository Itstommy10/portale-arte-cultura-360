// Script per accesso e registrazione (accesso.html)

// Alterna tra card login e card registrazione
const boxLogin = document.getElementById('box-login');
const boxReg = document.getElementById('box-registrazione');
const linkMostraReg = document.getElementById('mostra-registrazione');
const linkMostraLogin = document.getElementById('mostra-login');

if (linkMostraReg && boxLogin && boxReg) {
    linkMostraReg.addEventListener('click', function(e) {
        e.preventDefault();
        boxLogin.style.display = 'none';
        boxReg.style.display = 'block';
    });
}

if (linkMostraLogin && boxLogin && boxReg) {
    linkMostraLogin.addEventListener('click', function(e) {
        e.preventDefault();
        boxReg.style.display = 'none';
        boxLogin.style.display = 'block';
    });
}

// Controllo semplice del formato email
function emailValida(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Gestione form di login
const formLogin = document.getElementById('form-login');
if (formLogin) {
    formLogin.addEventListener('submit', async function(e) {
        e.preventDefault();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const msg = document.getElementById('messaggio-login');
        const btn = this.querySelector('button[type="submit"]');

        msg.innerHTML = '';

        // Validazione lato client
        if (!emailValida(email)) {
            msg.innerHTML = '<div class="alert alert-error">Inserisci un indirizzo email valido.</div>';
            mostraToast('Email non valida.', 'error');
            return;
        }
        if (!password) {
            msg.innerHTML = '<div class="alert alert-error">Inserisci la password.</div>';
            mostraToast('Inserisci la password.', 'error');
            return;
        }

        impostaBottoneCaricamento(btn, 'Accesso in corso...');

        try {
            const data = await postJson('/login', { email: email, password: password });
            // Salva il ruolo in localStorage solo per gestire la UI (menu/pagine).
            // I controlli reali di sicurezza avvengono sempre lato server tramite sessione Flask.
            localStorage.setItem('ruolo', data.ruolo);
            msg.innerHTML = '<div class="alert alert-success">Accesso effettuato! Reindirizzamento...</div>';
            mostraToast('Benvenuto!', 'success');

            const destinazione = data.ruolo === 'operatore' ? 'admin.html' : 'index.html';
            setTimeout(function() { window.location.href = destinazione; }, 800);
        } catch (err) {
            msg.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
            mostraToast(err.message, 'error');
        } finally {
            ripristinaBottone(btn);
        }
    });
}

// Gestione form di registrazione
const formReg = document.getElementById('form-registrazione');
if (formReg) {
    formReg.addEventListener('submit', async function(e) {
        e.preventDefault();
        const nome = document.getElementById('nome-reg').value.trim();
        const email = document.getElementById('email-reg').value.trim();
        const telefono = (document.getElementById('telefono-reg')?.value || '').trim();
        const password = document.getElementById('password-reg').value;
        const msg = document.getElementById('messaggio-reg');
        const btn = this.querySelector('button[type="submit"]');

        msg.innerHTML = '';

        // Validazione lato client
        if (nome.length < 2) {
            msg.innerHTML = '<div class="alert alert-error">Inserisci il tuo nome (almeno 2 caratteri).</div>';
            mostraToast('Nome troppo corto.', 'error');
            return;
        }
        if (!emailValida(email)) {
            msg.innerHTML = '<div class="alert alert-error">Inserisci un indirizzo email valido.</div>';
            mostraToast('Email non valida.', 'error');
            return;
        }
        if (telefono && !/^[0-9+\-\s]{6,20}$/.test(telefono)) {
            msg.innerHTML = '<div class="alert alert-error">Numero di telefono non valido.</div>';
            mostraToast('Telefono non valido.', 'error');
            return;
        }
        if (password.length < 6) {
            msg.innerHTML = '<div class="alert alert-error">La password deve avere almeno 6 caratteri.</div>';
            mostraToast('Password troppo corta (minimo 6 caratteri).', 'error');
            return;
        }

        impostaBottoneCaricamento(btn, 'Creazione account...');

        try {
            const res = await postJson('/registrazione', { nome: nome, email: email, telefono: telefono, password: password });
            this.reset();

            // Mostra la schermata di verifica codice email
            const boxVer = document.getElementById('box-verifica');
            if (boxReg && boxVer) {
                boxReg.style.display = 'none';
                boxVer.style.display = 'block';
                document.getElementById('email-verifica').value = email;
                const dbg = document.getElementById('debug-codice-box');
                if (dbg && res.codice_debug) {
                    dbg.innerHTML = 'Modalità test locale (SMTP non configurato): codice <strong>' + res.codice_debug + '</strong>';
                    dbg.style.display = 'block';
                }
            }
            mostraToast('Codice di verifica inviato via email!', 'success');
        } catch (err) {
            msg.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
            mostraToast(err.message, 'error');
        } finally {
            ripristinaBottone(btn);
        }
    });
}

// Gestione conferma codice verifica email
const formVerifica = document.getElementById('form-verifica');
if (formVerifica) {
    formVerifica.addEventListener('submit', async function(e) {
        e.preventDefault();
        const email = document.getElementById('email-verifica').value.trim();
        const codice = document.getElementById('codice-verifica').value.trim();
        const msg = document.getElementById('messaggio-verifica');
        const btn = this.querySelector('button[type="submit"]');
        msg.innerHTML = '';

        impostaBottoneCaricamento(btn, 'Verifica...');
        try {
            await postJson('/verifica-email', { email: email, codice: codice });
            mostraToast('Email verificata! Ora puoi accedere.', 'success');
            document.getElementById('box-verifica').style.display = 'none';
            if (boxLogin) boxLogin.style.display = 'block';
            document.getElementById('email').value = email;
        } catch (err) {
            msg.innerHTML = '<div class="alert alert-error">' + err.message + '</div>';
            mostraToast(err.message, 'error');
        } finally {
            ripristinaBottone(btn);
        }
    });
}
