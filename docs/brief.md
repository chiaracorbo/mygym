# Gym Tracker: brief di progetto (documento vivo)

## Obiettivo
App web mobile-first (PWA, installabile su Android) da usare in palestra per:
1. caricare e gestire i miei programmi di allenamento (nome esercizio, serie, ripetizioni, peso);
2. scegliere ogni giorno quale programma/giornata fare e svolgere gli esercizi;
3. segnare ogni esercizio come fatto;
4. usare timer (recupero e cardio);
5. consultare un breve tutorial sulla corretta esecuzione di ogni esercizio.

Uso personale, un solo utente, niente account né social. Meglio poche funzioni fatte bene che molte a metà.

## Come si lavora su questo progetto
- Questo brief è un documento vivo: i dettagli verranno definiti via via. Salvalo nella repo (es. docs/brief.md) e aggiornalo a ogni decisione, con una sezione "Decisioni prese" datata.
- Prima di scrivere codice per una nuova funzione: proponi struttura delle schermate e dubbi aperti, aspetta la mia conferma, poi implementa a passi piccoli.
- Se una richiesta è ambigua, chiedi prima di assumere. Segnala sempre i compromessi tecnici e ciò che hai deciso senza consultarmi.

## Repository e pubblicazione
- Repository GitHub pubblica, mia (nome da definire).
- Pubblicazione con GitHub Pages e deploy automatico (GitHub Actions) a ogni push sul ramo principale. L'app si usa sul telefono come PWA installata, dopo la prima apertura funziona offline.
- Attenzione al base path (l'app è servita da /nome-repo/) per router, service worker e manifest PWA.
- I dati dell'utente vivono solo nel browser del telefono (IndexedDB) e non vanno mai committati nella repo: niente file di esempio con programmi o pesi reali, solo dati fittizi.
- Tutti i contenuti nella repo (immagini e testi dei tutorial) devono essere miei o con licenza che ne permetta la ridistribuzione pubblica.

## Contesto d'uso (guida il design)
- Uso con una mano, mani sudate, tra una serie e l'altra: target touch grandi (min 48px), pochi tap per azione.
- Segnale scarso in palestra: tutto funziona offline, compreso il tutorial (immagini incluse nella cache).
- Testo grande, contrasto alto, tema scuro.

## Direzione visiva (design completamente nuovo)
Il riferimento è solo uno stile (immagine allegata), non una struttura da copiare. Prendere:
- sfondo quasi nero con card scure arrotondate;
- un solo colore d'accento giallo-lime per azioni principali, elemento attivo ed evidenziazioni, con testo scuro sopra le superfici lime;
- numeri grandi e leggibili (serie, ripetizioni, kg, timer);
- navigazione in basso con icone in pastiglie rotonde, quella attiva piena di colore;
- selettore orizzontale dei giorni/giornate con quella scelta evidenziata;
- anello o barra di avanzamento per la sessione.
NON prendere: meteo, follower, calorie, frequenza cardiaca, offerte, foto decorative, funzioni social.
Struttura e flussi delle schermate sono da progettare da zero partendo dalle esigenze sotto, non dall'app di esempio né dal riferimento UI.

## Sezione 1: Programmi
- Creare, modificare, duplicare ed eliminare un programma (es. "Push Pull Leg").
- Ogni programma ha N giornate, ognuna con una lista ordinata di esercizi.
- Ogni esercizio in un programma: nome (scelto dalla libreria esercizi), serie, ripetizioni, peso in kg, recupero in secondi (opzionale), note (opzionale).
- Esercizi cardio: durata target in minuti e distanza opzionale in km, al posto di serie/ripetizioni/peso.
- Riordino con drag & drop.
- Import rapido (da confermare): incollare testo o CSV tipo "Panca piana manubri, 3x10, 24kg", con anteprima da rivedere prima del salvataggio.

## Sezione 2: Allenamento
- Home: scelta del programma e della giornata, pulsante "Inizia" (max 2 tap).
- Sessione: elenco verticale di TUTTI gli esercizi, sempre visibile, senza carosello.
  - Ogni riga: nome, target (es. 3×10 · 24 kg), stato (da fare / fatto).
  - Tap sulla riga = si espande con dettagli, timer e accesso al tutorial.
  - Pulsante grande "Fatto" per completare l'esercizio; completamento reversibile, mai bloccato.
- Avanzamento (es. 4/9 esercizi) e "Termina allenamento".
- Il peso è pre-compilato dal programma e modificabile in sessione. Il valore effettivo viene salvato nello storico; il programma originale non cambia salvo mia scelta esplicita.
- La sessione in corso sopravvive alla chiusura dell'app.

## Timer
- Timer di recupero: durata presa dall'esercizio (default configurabile, es. 90 s), avvio con un tap, pulsanti +15 s / −15 s e "Salta".
- Timer cardio: conto alla rovescia sulla durata target (con possibilità di cronometro libero), avvio/pausa/reset.
- Mini-timer sempre visibile se sto navigando altrove nell'app mentre è attivo.
- Fine tempo: vibrazione e suono (se l'app è in primo piano). Schermo mantenuto acceso mentre il timer è attivo (Wake Lock API, con fallback silenzioso se non supportata).
- Implementazione: salvare l'orario di fine (timestamp) e calcolare il tempo residuo da quello, non contare i secondi con setInterval, così resta corretto anche se il browser sospende la pagina.
- Limite noto da dichiarare in app: con telefono bloccato o app in background l'allarme non è garantito.
- Da decidere: il timer di recupero parte in automatico quando segno un esercizio come fatto, o solo su comando?

## Libreria esercizi e tutorial
- Libreria di esercizi separata dai programmi: ogni esercizio ha nome, gruppo muscolare, tipo (forza/cardio) e un tutorial.
- Tutorial: breve testo a passi (preparazione, esecuzione, errori comuni) e una o più immagini; accessibile con un tap dalla riga dell'esercizio, in una schermata o pannello dedicato (non nella lista principale, che resta compatta).
- Nuovi esercizi creabili da me; il tutorial è opzionale ma incoraggiato.
- Fonte dei contenuti (da decidere): testi scritti da me, mie foto/illustrazioni, oppure dataset open source con licenza verificata. Non usare immagini prese da altre app o siti senza licenza.
- Le immagini devono essere leggere (WebP, ridimensionate) per non appesantire cache e repo.

## Cronologia (minima)
Elenco delle sessioni completate con data, programma/giornata ed esercizi fatti. Ogni sessione salva una copia dei dati del programma di quel giorno, così le modifiche future non alterano lo storico.

## Fuori scope per la v1
Account/login, sincronizzazione cloud, grafici di progressione, piani nutrizionali, funzioni social, notifiche push, video. Da valutare dopo: esportazione/importazione dati in JSON (consigliata subito dopo la v1, perché i dati vivono solo nel browser).

## Modello dati (indicativo)
- Exercise (libreria) { id, nome, gruppoMuscolare, tipo (forza|cardio), tutorial { passi[], erroriComuni[], immagini[] } }
- Program { id, nome }
- Day { id, programId, nome, ordine }
- ExerciseTemplate { id, dayId, exerciseId, serie, ripetizioni, pesoKg, recuperoSec, durataMin, distanzaKm, note, ordine }
- Session { id, programNome, dayNome, data, stato, esercizi[] (copia con valori effettivi) }
- SessionExercise { nome, serie, ripetizioni, pesoKgEffettivo, durataEffettiva, completato }

## Stack proposto (modificabile)
React + TypeScript + Vite, PWA con service worker (precache anche delle immagini dei tutorial), dati locali su IndexedDB (Dexie), Tailwind per lo stile, deploy su GitHub Pages. Nessun backend. Contro: i dati restano sul dispositivo; se cancello i dati del browser o cambio telefono li perdo (da mitigare con export JSON).

## Criteri di accettazione della v1
1. Creo un programma da 3 giornate con almeno 8 esercizi ciascuna in meno di 5 minuti.
2. Dalla home avvio una sessione in massimo 2 tap.
3. Segno un esercizio come fatto con 1 tap e posso annullarlo.
4. Chiudo l'app a metà allenamento e la riapro: la sessione è ancora lì.
5. Il timer di recupero resta corretto anche dopo che sono uscita dall'app e rientrata.
6. Apro il tutorial di un esercizio con 1 tap, anche offline.
7. Tutto funziona in modalità aereo dopo la prima apertura.
8. Dopo "Termina allenamento" la sessione compare nello storico.
9. L'app è installabile e raggiungibile all'indirizzo GitHub Pages.
