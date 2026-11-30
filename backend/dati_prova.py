import os
import sys
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

sys.path.insert(0, os.path.dirname(__file__))

from database import get_db, chiudi_db, test_connessione
from modelli.utente import Utente
from modelli.evento import Evento
from modelli.opera import Opera


def main():
    print("=== Popolamento dati di prova MySQL ===")
    if not test_connessione():
        print("ERRORE: impossibile connettersi a MySQL")
        return

    conn = get_db()
    try:
        cur = conn.cursor()

        # 1. UTENTI (2 operatori + 18 visitatori = 20 utenti)
        utenti_base = [
            ("Admin Test", "admin@test.it", "+39 06 5550101", "admin123", "operatore", 1),
            ("Chiara Conti", "chiara.conti@museo.it", "+39 06 5550102", "operatore123", "operatore", 1),
            ("Mario Rossi", "mario@test.it", "+39 333 1112233", "mario123", "visitatore", 1),
            ("Laura Bianchi", "laura@test.it", "+39 347 2223344", "laura123", "visitatore", 1),
            ("Giuseppe Verdi", "giuseppe@test.it", "+39 320 3334455", "giuseppe123", "visitatore", 1),
            ("Elena Ferrari", "elena.ferrari@email.it", "+39 338 4445566", "visitatore1", "visitatore", 1),
            ("Luca Esposito", "luca.esposito@email.it", "+39 349 5556677", "visitatore1", "visitatore", 1),
            ("Sara Romano", "sara.romano@email.it", "+39 328 6667788", "visitatore1", "visitatore", 1),
            ("Marco Colombo", "marco.colombo@email.it", "+39 335 7778899", "visitatore1", "visitatore", 1),
            ("Giulia Ricci", "giulia.ricci@email.it", "+39 340 8889900", "visitatore1", "visitatore", 1),
            ("Andrea Marino", "andrea.marino@email.it", "+39 339 9990011", "visitatore1", "visitatore", 1),
            ("Federica Greco", "federica.greco@email.it", "+39 342 1234501", "visitatore1", "visitatore", 1),
            ("Matteo Bruno", "matteo.bruno@email.it", "+39 331 1234502", "visitatore1", "visitatore", 1),
            ("Valentina Gallo", "valentina.gallo@email.it", "+39 345 1234503", "visitatore1", "visitatore", 1),
            ("Davide De Luca", "davide.deluca@email.it", "+39 329 1234504", "visitatore1", "visitatore", 1),
            ("Silvia Costa", "silvia.costa@email.it", "+39 334 1234505", "visitatore1", "visitatore", 1),
            ("Paolo Giordano", "paolo.giordano@email.it", "+39 348 1234506", "visitatore1", "visitatore", 1),
            ("Martina Mancini", "martina.mancini@email.it", "+39 327 1234507", "visitatore1", "visitatore", 1),
            ("Simone Rizzo", "simone.rizzo@email.it", "+39 333 1234508", "visitatore1", "visitatore", 0),
            ("Alessia Lombardi", "alessia.lombardi@email.it", "+39 346 1234509", "visitatore1", "visitatore", 1),
        ]

        for nome, email, tel, pwd, ruolo, ver in utenti_base:
            if Utente.cerca_per_email(conn, email) is None:
                cur.execute(
                    "INSERT INTO utenti (nome, email, telefono, password_hash, ruolo, verificato) VALUES (%s,%s,%s,%s,%s,%s)",
                    (nome, email, tel, generate_password_hash(pwd), ruolo, ver)
                )
        conn.commit()

        # 2. EVENTI (18 eventi con sedi italiane reali e coordinate GPS)
        cur.execute("SELECT titolo FROM eventi")
        titoli_esistenti = {r["titolo"] for r in cur.fetchall()}

        adesso = datetime.now()
        eventi_base = [
            ("Visita guidata Pinacoteca", "Percorso tra i dipinti principali del museo.", "visita", 7, 20, 10.00, "Pinacoteca Civica", "Via Roma 12, Roma", 41.9028, 12.4964),
            ("Laboratorio ceramica", "Introduzione alla lavorazione dell'argilla.", "laboratorio", 14, 15, 25.00, "Atelier Museo delle Arti", "Piazza del Duomo 5, Firenze", 43.7731, 11.2560),
            ("Conferenza Arte Rinascimentale", "Incontro con lo storico dell'arte sul Quattrocento.", "conferenza", 21, 50, 0.00, "Auditorium Palazzo Cultura", "Via Brera 28, Milano", 45.4722, 9.1879),
            ("Visita notturna Museo", "Apertura serale straordinaria delle sale storiche.", "visita", 30, 25, 15.00, "Museo Archeologico", "Piazza Museo 19, Napoli", 40.8534, 14.2505),
            ("Laboratorio pittura bambini", "Attivita pratica di disegno per fascia 6-10 anni.", "laboratorio", 45, 12, 12.00, "Spazio Didattico", "Via Po 14, Torino", 45.0697, 7.6901),
            ("Percorso scultura classica", "Guida dedicata ai marmi e ai bronzi antichi.", "visita", 5, 18, 9.00, "Ala Sculture", "Via Zamboni 33, Bologna", 44.4968, 11.3510),
            ("Restauro dal vivo", "Dimostrazione delle tecniche di pulitura su tela.", "laboratorio", 10, 10, 18.00, "Laboratorio Restauro", "Dorsoduro 1050, Venezia", 45.4312, 12.3281),
            ("Conferenza fotografia storica", "Archivio fotografico cittadino dal 1880 al 1950.", "conferenza", 12, 40, 0.00, "Sala Conferenze", "Via Garibaldi 18, Genova", 44.4112, 8.9328),
            ("Visita guidata arte moderna", "Le avanguardie del Novecento in collezione.", "visita", 16, 22, 11.00, "Galleria Novecento", "Piazza Bra 10, Verona", 45.4384, 10.9916),
            ("Laboratorio incisione", "Stampa manuale con torchio calcografico.", "laboratorio", 19, 12, 22.00, "Stamperia Civica", "Corso Vannucci 19, Perugia", 43.1107, 12.3908),
            ("Incontro architettura barocca", "Chiese e palazzi del Seicento nel territorio.", "conferenza", 24, 45, 5.00, "Sala Affreschi", "Via Maqueda 172, Palermo", 38.1157, 13.3615),
            ("Visita famiglie in museo", "Caccia ai dettagli tra le opere della pinacoteca.", "visita", 27, 24, 8.00, "Pinacoteca Civica", "Via Roma 12, Roma", 41.9035, 12.4952),
            ("Laboratorio calligrafia antica", "Scrittura con pennino su carta cotone.", "laboratorio", 33, 14, 20.00, "Archivio Storico", "Piazza dei Signori 4, Padova", 45.4079, 11.8734),
            ("Conferenza musei e digitale", "Come cambia la gestione culturale con il web.", "conferenza", 36, 60, 0.00, "Auditorium Civico", "Via Sparano 40, Bari", 41.1253, 16.8698),
            ("Visita guidata affreschi", "Cicli pittorici medievali e simbolismo.", "visita", 40, 16, 12.50, "Sala Medievale", "Piazza del Campo 1, Siena", 43.3188, 11.3316),
            ("Laboratorio mosaico", "Composizione di una tessera decorativa.", "laboratorio", 48, 15, 24.00, "Atelier Mosaico", "Via di Roma 13, Ravenna", 44.4184, 12.2035),
            ("Visita collezione stampe", "Carte geografiche e incisioni dal XVI secolo.", "visita", 52, 15, 7.00, "Gabinetto Stampe", "Via Cavour 20, Parma", 44.8015, 10.3279),
            ("Conferenza conservazione preventiva", "Clima, luce e tutela delle opere esposte.", "conferenza", 60, 35, 0.00, "Sala Studi", "Piazza Unita 3, Trieste", 45.6495, 13.7768),
        ]

        for titolo, desc, tipo, giorni, posti, prezzo, luogo, ind, lat, lng in eventi_base:
            if titolo not in titoli_esistenti:
                data_str = (adesso + timedelta(days=giorni)).strftime("%Y-%m-%d %H:%M")
                Evento.crea(conn, titolo, desc, tipo, data_str, posti, prezzo, luogo, ind, lat, lng)
        conn.commit()

        # 3. OPERE (20 opere distribuite in 8 sale)
        cur.execute("SELECT titolo FROM opere")
        opere_esistenti = {r["titolo"] for r in cur.fetchall()}

        opere_base = [
            ("Notte stellata", "Vincent van Gogh", 1889, "Sala 1", "Paesaggio notturno post-impressionista."),
            ("La Gioconda", "Leonardo da Vinci", 1503, "Sala 2", "Ritratto rinascimentale su tavola di pioppo."),
            ("Il Bacio", "Gustav Klimt", 1907, "Sala 3", "Dipinto con foglia d'oro della Secessione viennese."),
            ("Guernica", "Pablo Picasso", 1937, "Sala 4", "Grande tela monocroma contro la guerra."),
            ("La nascita di Venere", "Sandro Botticelli", 1485, "Sala 5", "Tempera su tela del Rinascimento fiorentino."),
            ("Campbell's Soup Cans", "Andy Warhol", 1962, "Sala 6", "Serie simbolo della Pop Art americana."),
            ("La Primavera", "Sandro Botticelli", 1482, "Sala 5", "Allegoria mitologica su tavola."),
            ("Ragazza col turbante", "Johannes Vermeer", 1665, "Sala 2", "Celebre ritratto della pittura olandese."),
            ("Il Quarto Stato", "Giuseppe Pellizza da Volpedo", 1901, "Sala 4", "Opera divisionista a tema sociale."),
            ("Impressione, levar del sole", "Claude Monet", 1872, "Sala 1", "Dipinto che diede il nome all'Impressionismo."),
            ("La persistenza della memoria", "Salvador Dali", 1931, "Sala 6", "Olio su tela surrealista con orologi molli."),
            ("Amore e Psiche", "Antonio Canova", 1793, "Sala 7", "Gruppo scultoreo in marmo bianco neoclassico."),
            ("La vocazione di San Matteo", "Caravaggio", 1600, "Sala 2", "Uso drammatico della luce naturale."),
            ("Il viandante sul mare di nebbia", "Caspar David Friedrich", 1818, "Sala 3", "Paesaggio simbolo del Romanticismo."),
            ("Forme uniche della continuita nello spazio", "Umberto Boccioni", 1913, "Sala 7", "Scultura in bronzo del Futurismo italiano."),
            ("La scuola di Atene", "Raffaello Sanzio", 1511, "Sala 5", "Studio prospettico dei filosofi antichi."),
            ("I girasoli", "Vincent van Gogh", 1888, "Sala 1", "Natura morta dai toni caldi gialli e ocra."),
            ("Composizione VIII", "Vasilij Kandinskij", 1923, "Sala 6", "Geometrie e colori dell'arte astratta."),
            ("Il bacio di Hayez", "Francesco Hayez", 1859, "Sala 3", "Dipinto storico del Romanticismo italiano."),
            ("Ritratto di dama", "Piero del Pollaiolo", 1470, "Sala 8", "Profilo femminile su tavola del Quattrocento."),
        ]

        for titolo, autore, anno, sala, desc in opere_base:
            if titolo not in opere_esistenti:
                Opera.crea(conn, titolo, autore, anno, sala, desc, "")
        conn.commit()

        # 4. PRENOTAZIONI (porta il totale a ~22 distribuite su 4 mesi, con confermate e annullate)
        cur.execute("SELECT COUNT(*) AS n FROM prenotazioni")
        if cur.fetchone()["n"] < 20:
            cur.execute("SELECT id FROM utenti WHERE ruolo = 'visitatore' ORDER BY id")
            id_utenti = [r["id"] for r in cur.fetchall()]
            cur.execute("SELECT id FROM eventi ORDER BY id")
            id_eventi = [r["id"] for r in cur.fetchall()]

            nuove_pren = [
                (0, 0, 2, "confermata", 75),
                (1, 1, 1, "confermata", 70),
                (2, 2, 3, "confermata", 62),
                (3, 3, 2, "annullata", 58),
                (4, 4, 2, "confermata", 50),
                (5, 5, 4, "confermata", 46),
                (6, 6, 2, "confermata", 40),
                (7, 7, 1, "annullata", 35),
                (8, 8, 3, "confermata", 28),
                (9, 9, 2, "confermata", 24),
                (10, 10, 2, "confermata", 19),
                (11, 11, 5, "confermata", 16),
                (12, 12, 1, "confermata", 13),
                (13, 13, 2, "annullata", 10),
                (14, 14, 3, "confermata", 8),
                (15, 15, 2, "confermata", 6),
                (0, 5, 2, "confermata", 4),
                (1, 8, 3, "confermata", 3),
                (2, 11, 2, "confermata", 2),
                (3, 14, 4, "confermata", 1),
            ]
            for iu, ie, pers, stato, giorni_fa in nuove_pren:
                uid = id_utenti[iu % len(id_utenti)]
                eid = id_eventi[ie % len(id_eventi)]
                creata = (adesso - timedelta(days=giorni_fa)).strftime("%Y-%m-%d %H:%M:%S")
                cur.execute(
                    "INSERT INTO prenotazioni (utente_id, evento_id, numero_persone, stato, creata_il) VALUES (%s,%s,%s,%s,%s)",
                    (uid, eid, pers, stato, creata)
                )
            conn.commit()

        # 5. FEEDBACK (porta a ~16 recensioni realistiche)
        cur.execute("SELECT id FROM prenotazioni WHERE stato = 'confermata' ORDER BY id")
        id_pren_conf = [r["id"] for r in cur.fetchall()]
        commenti = [
            (5, "Visita ben organizzata e guida molto chiara."),
            (4, "Laboratorio divertente, materiali gia pronti sul tavolo."),
            (5, "Spiegazione chiara e sala molto accogliente."),
            (4, "Bella esperienza serale, pochi tempi di attesa all'ingresso."),
            (5, "I bambini si sono divertiti molto, consigliato."),
            (3, "Interessante ma leggermente breve la parte sulle sculture."),
            (5, "Vedere il restauro dal vivo e stato davvero utile."),
            (4, "Archivio fotografico ben presentato."),
            (5, "Ottima gestione della prenotazione online."),
            (4, "Buon ritmo della visita, sale ordinate."),
            (5, "Conferenza chiara e ricca di esempi."),
            (4, "Percorso adatto anche alle famiglie."),
            (5, "Insegnante paziente e laboratorio ben strutturato."),
            (4, "Molto comodo scaricare il promemoria calendario."),
        ]
        for idx, pid in enumerate(id_pren_conf[:14]):
            cur.execute("SELECT id FROM feedback WHERE prenotazione_id = %s", (pid,))
            if cur.fetchone() is None:
                voto, testo = commenti[idx % len(commenti)]
                cur.execute(
                    "INSERT INTO feedback (prenotazione_id, voto, commento) VALUES (%s, %s, %s)",
                    (pid, voto, testo)
                )
        conn.commit()

        # 6. RICHIESTE MODIFICA (6 richieste in vari stati per il CRM)
        cur.execute("SELECT COUNT(*) AS n FROM richieste_modifica")
        if cur.fetchone()["n"] < 5:
            cur.execute("SELECT id, utente_id, numero_persone FROM prenotazioni WHERE stato = 'confermata' ORDER BY id LIMIT 6")
            righe_p = cur.fetchall()
            stati_rich = [
                ("in_attesa", "Vorrei aggiungere un familiare alla visita.", None),
                ("in_attesa", "Siamo un partecipante in meno rispetto alla prenotazione.", None),
                ("accettata", "Possiamo passare a 4 persone?", "Richiesta approvata, posti aggiornati."),
                ("rifiutata", "Vorrei aggiungere 6 persone.", "Purtroppo non ci sono abbastanza posti liberi."),
                ("in_attesa", "Confermo presenza di un accompagnatore in piu.", None),
            ]
            for i, rp in enumerate(righe_p[:5]):
                stato_r, msg_u, risp_op = stati_rich[i]
                nuove_p = max(1, int(rp["numero_persone"]) + (1 if i % 2 == 0 else -1))
                cur.execute(
                    "INSERT INTO richieste_modifica (prenotazione_id, utente_id, nuove_persone, messaggio_utente, stato, risposta_operatore) VALUES (%s,%s,%s,%s,%s,%s)",
                    (rp["id"], rp["utente_id"], nuove_p, msg_u, stato_r, risp_op)
                )
            conn.commit()

        # Riepilogo conteggi finali
        for tab in ("utenti", "eventi", "opere", "prenotazioni", "feedback", "richieste_modifica"):
            cur.execute(f"SELECT COUNT(*) AS n FROM {tab}")
            print(f"  {tab}: {cur.fetchone()['n']} record")
        cur.close()
        print("=== Popolamento completato ===")

    except Exception as e:
        conn.rollback()
        print(f"ERRORE: {e}")
    finally:
        chiudi_db(conn)


if __name__ == "__main__":
    main()
