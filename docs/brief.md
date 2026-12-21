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
- Nell'editor della giornata le note sono un campo su più righe e si salvano direttamente sulla giornata.
- Esercizi cardio: durata target in minuti e distanza opzionale in km, al posto di serie/ripetizioni/peso.
- Riordino con drag & drop.
- ~~Import rapido~~: tolto il 2026-12-20 (vedi "Decisioni prese").
- Gruppi (dal 2026-12-20): un livello sopra i programmi, con nome libero (es. "Inverno 2026" con "Push Pull Leg" e "Full body"), salvato per riutilizzarlo.
  - Creare, rinominare, duplicare (con copia dei programmi contenuti, giornate ed esercizi compresi) ed eliminare un gruppo. Eliminare un gruppo chiede conferma e non elimina i programmi: passano in "Senza gruppo".
  - Un programma appartiene a un solo gruppo o a nessuno ("Senza gruppo"). Lo sposto dal campo "Gruppo" nella pagina del programma.
  - "Riordina" nella schermata Programmi: ordine dei gruppi tra loro e dei programmi dentro ogni gruppo.

## Sezione 2: Allenamento
- Home: scelta del programma e della giornata, pulsante "Inizia" (max 2 tap).
  - Dal 2026-12-21 la home ha 3 livelli di pagina, ciascuno con il tasto indietro:
    1. Home: elenco dei gruppi (nome, numero e nomi dei programmi); "Senza gruppo" è una voce in fondo, se ha programmi.
    2. Gruppo: elenco dei suoi programmi con il numero di giornate.
    3. Programma: giornate a schede (A, B, C…) con quella da fare già scelta, il riquadro lime con "Inizia" e gli esercizi della giornata.
  - Criterio v1 n. 2 aggiornato su mia scelta: dalla home avvio una sessione in 3 tap (gruppo, programma, "Inizia"), 4 se cambio giornata. Nessuna scorciatoia in home.
- Sessione: elenco verticale di TUTTI gli esercizi, sempre visibile, senza carosello.
  - Ogni riga: nome, target (es. 3×10 · 24 kg), stato (da fare / fatto).
  - Nomi lunghi (dal 2026-12-20): nella riga chiusa il nome va su massimo 2 righe, sempre a 18px; nella riga espansa si legge intero. Nelle altre liste i nomi vanno a capo, senza tagli.
  - Tap sulla riga = si espande con dettagli, timer e accesso al tutorial.
  - Note (dal 2026-12-20): nella riga espansa, in alto, il campo "Note" su più righe mostra e modifica la nota dell'esercizio. La nota si salva sulla sessione (e nello storico). Se è diversa da quella della giornata compare "Salva anche nella giornata"; la differenza compare anche nel riepilogo di "Termina". Nella riga chiusa un'icona segnala che c'è una nota. La "i" porta sempre al tutorial, con 1 tap.
  - Pulsante grande "Fatto" per completare l'esercizio; completamento reversibile, mai bloccato.
- Avanzamento (es. 4/9 esercizi) e "Termina allenamento".
- Modificare la giornata avviata (dal 2026-12-09):
  - nella riga espansa cambio serie ("+ Serie" / "− Serie"), ripetizioni, peso e recupero di un esercizio;
  - con la matita in alto apro "Modifica elenco", dove aggiungo esercizi dalla libreria, li tolgo e li riordino;
  - le modifiche valgono solo per la sessione e finiscono nello storico. La lista resta compatta: niente controlli sempre visibili.
- "Applica anche al programma": quando tocco "Termina" un riepilogo elenca le differenze dal programma, tutte non spuntate. Il programma cambia solo per le voci che spunto (c'è "Seleziona tutte").
- Il peso è pre-compilato dal programma e modificabile in sessione. Il valore effettivo viene salvato nello storico; il programma originale non cambia salvo mia scelta esplicita.
- Peso per ogni serie (dal 2026-12-09): nella riga espansa di un esercizio di forza c'è una riga per serie (Serie 1, 2, 3…) con:
  - peso in kg pre-compilato dal programma, o dalla serie precedente se l'ho cambiato, modificabile con − / + (passo 1 o 2,5 kg, da Impostazioni) e con il campo numerico;
  - ripetizioni effettive, pre-compilate dal target e modificabili;
  - spunta "serie completata".
  Quando tutte le serie sono spuntate l'esercizio è "fatto" da solo. "Fatto" sull'esercizio completa in un tap tutte le serie rimaste; tutto resta reversibile. Il cardio resta con durata e distanza. Lo storico mostra peso e ripetizioni di ogni serie.
- La sessione in corso sopravvive alla chiusura dell'app.

## Timer
- Timer di recupero: durata presa dall'esercizio (default configurabile, es. 90 s), avvio con un tap, pulsanti +15 s / −15 s e "Salta".
- Dal 2026-12-09 il recupero si avvia solo a mano, dopo ogni serie: ogni serie ha il suo pulsante "Recupero" (almeno 48 px). Se avvio un recupero mentre un altro timer è attivo, il nuovo sostituisce il vecchio.
- Timer cardio: conto alla rovescia sulla durata target (con possibilità di cronometro libero), avvio/pausa/reset.
- Mini-timer sempre visibile se sto navigando altrove nell'app mentre è attivo.
- Fine tempo: vibrazione e suono (se l'app è in primo piano). Schermo mantenuto acceso mentre il timer è attivo (Wake Lock API, con fallback silenzioso se non supportata).
- Implementazione: salvare l'orario di fine (timestamp) e calcolare il tempo residuo da quello, non contare i secondi con setInterval, così resta corretto anche se il browser sospende la pagina.
- Limite noto da dichiarare in app: con telefono bloccato o app in background l'allarme non è garantito.
- Il recupero parte in automatico? Deciso il 2026-12-09: solo manuale, per serie.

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
- Group { id, nome, ordine } (dal 2026-12-20)
- Program { id, nome, groupId (opzionale: assente = "Senza gruppo"), ordine (posizione nel gruppo) }
- Day { id, programId, nome, ordine }
- ExerciseTemplate { id, dayId, exerciseId, serie, ripetizioni, pesoKg, recuperoSec, durataMin, distanzaKm, note, ordine }
- Session { id, groupNome (dal 2026-12-20, assente nelle sessioni precedenti), programNome, dayNome, data, stato, esercizi[] (copia con valori effettivi) }
- SessionExercise { id, nome, tipo, serie[] (vuoto per il cardio), recuperoSec, durataEffettiva, distanzaKm, completato, programma (valori del programma all'avvio) }
- SerieSessione { numero, ripetizioniTarget, ripetizioniEffettive, pesoKg, completata }
- Dal 2026-12-20 (schema Dexie v3): tabella `groups`; i programmi esistenti restano senza gruppo e ricevono `ordine` in base alla data di creazione. Giornate, esercizi, sessione in corso e storico non cambiano. Backup JSON formato 3 (i formati 1 e 2 si importano ancora).
- Dal 2026-12-09 (schema Dexie v2) `SessionExercise` non ha più `serie` come numero, `ripetizioni` e `pesoKgEffettivo`: le sessioni esistenti sono convertite copiando il vecchio peso su tutte le serie.

## Stack proposto (modificabile)
React + TypeScript + Vite, PWA con service worker (precache anche delle immagini dei tutorial), dati locali su IndexedDB (Dexie), Tailwind per lo stile, deploy su GitHub Pages. Nessun backend. Contro: i dati restano sul dispositivo; se cancello i dati del browser o cambio telefono li perdo (da mitigare con export JSON).

## Criteri di accettazione della v1
1. Creo un programma da 3 giornate con almeno 8 esercizi ciascuna in meno di 5 minuti.
2. Dalla home avvio una sessione in massimo 2 tap. (Dal 2026-12-21: 3 tap, gruppo → programma → "Inizia", per mia scelta.)
3. Segno un esercizio come fatto con 1 tap e posso annullarlo.
4. Chiudo l'app a metà allenamento e la riapro: la sessione è ancora lì.
5. Il timer di recupero resta corretto anche dopo che sono uscita dall'app e rientrata.
6. Apro il tutorial di un esercizio con 1 tap, anche offline.
7. Tutto funziona in modalità aereo dopo la prima apertura.
8. Dopo "Termina allenamento" la sessione compare nello storico.
9. L'app è installabile e raggiungibile all'indirizzo GitHub Pages.

## Decisioni prese

### 26 novembre 2026 — v1

**Prese prima dello sviluppo (prompt della v1)**
- Questo giro sostituisce la regola "proponi e aspetta conferma per ogni funzione": la v1 è stata implementata tutta insieme, con revisione finale tramite pull request.
- Nome repo `mygym`; app servita da `/mygym/` (`base` di Vite, `start_url` e `scope` del manifest, scope del service worker).
- Stack: React + TypeScript + Vite, Tailwind, Dexie (IndexedDB), `vite-plugin-pwa`, dnd-kit. Routing con HashRouter (URL tipo `/mygym/#/sessione`) per evitare i 404 di GitHub Pages.
- Interfaccia solo in italiano. Licenza MIT per il codice e per i testi dei tutorial.
- Timer di recupero: parte in automatico quando segno un esercizio come fatto (disattivabile in Impostazioni); recupero predefinito 90 s, configurabile.
- Import rapido incluso, con anteprima modificabile e righe non riconosciute segnalate.
- Esportazione/importazione JSON di tutti i dati inclusa in Impostazioni (anticipata rispetto al brief).
- Libreria iniziale di circa 30 esercizi con tutorial testuali scritti per il progetto; nessuna immagine dal web; immagini mie caricate dall'app, convertite in WebP (lato lungo max 1200 px) e salvate in IndexedDB.
- Solo dati di esempio fittizi nella repo.

**Prese durante lo sviluppo, senza consultarti**
- *Dipendenze aggiuntive*: `react-router-dom` (HashRouter); `dexie-react-hooks` 4.x (le schermate si aggiornano da sole quando cambiano i dati; la 1.x non funziona con Dexie 4); `@dnd-kit/sortable` e `@dnd-kit/utilities` (parti di dnd-kit per le liste riordinabili); `@fontsource-variable/outfit` (font geometrico simile al riferimento, servito dall'app e quindi disponibile offline, licenza OFL); `vitest` per i test; `postcss` e `autoprefixer` richiesti da Tailwind.
- *Riferimenti visivi*: come stile ho usato solo l'immagine con le tre schermate scure e lime. Gli screenshot WhatsApp mostrano un'app esistente (tema blu) e non li ho usati né come stile né come struttura.
- *Stile*: sfondo `#0b0b0c`, card `#17181a` con angoli da 28 px, accento lime `#dcf563` con testo scuro `#111208`, pastiglie rotonde da 56 px nella navigazione, numeri grandi con cifre a larghezza fissa. Icone disegnate da zero nel codice.
- *Navigazione*: 5 pastiglie con sola icona (Allenamento, Programmi, Libreria, Cronologia, Impostazioni), con etichetta accessibile.
- *Home*: propone l'ultimo programma usato e la giornata successiva all'ultima completata, quindi spesso basta un tap su "Inizia"; scegliere un'altra giornata porta a 2 tap.
- *Sessione*: ogni riga ha un cerchio di spunta (1 tap per "fatto" e 1 per annullare), l'area centrale che apre i dettagli e un pulsante "i" per il tutorial. Nei dettagli: peso del giorno (passi da 2,5 kg), pulsante timer e pulsante grande "Fatto". Dopo "Fatto" si apre il prossimo esercizio da fare.
- *Una sola sessione in corso alla volta*; dalla home si può annullare (non finisce nello storico). "Termina" chiede conferma, avvisando se mancano esercizi.
- *Peso*: il programma cambia solo con "Aggiorna il programma con questo peso", mostrato quando il peso del giorno differisce da quello del programma.
- *Cardio*: alla spunta la durata effettiva viene presa dal timer collegato all'esercizio, altrimenti dalla durata target; minuti e km restano modificabili. L'avvio automatico del recupero vale solo per gli esercizi di forza.
- *Timer*: un solo timer attivo alla volta. Il pannello del timer è il mini-timer stesso, fisso sopra la navigazione in tutte le schermate (sessione compresa), con +15/−15/Salta per il recupero e avvio/pausa/azzera per cardio e cronometro. Lo stato del timer è salvato in IndexedDB.
- *Allarme in ritardo*: se torno nell'app più di 5 s dopo la fine del tempo, niente suono né vibrazione in ritardo; il timer mostra "finito".
- *Avviso sul telefono bloccato*: banner discreto nel mini-timer al primo utilizzo, finché non tocco "Ho capito"; si può far riapparire da Impostazioni.
- *Impostazioni aggiuntive*: suono e vibrazione disattivabili separatamente.
- *Import rapido*: separatori virgola, punto e virgola o tabulazione; decimali con la virgola (`22,5kg`); recupero con `90s`; una riga `Nome:` o `# Nome` apre una giornata; testo libero salvato come nota. Le righe con problemi restano visibili, evidenziate con il motivo e il testo originale, ed escluse dal salvataggio finché non le sistemo. Gli esercizi che non esistono in libreria vengono creati (gruppo "Altro" o "Cardio"). Si può creare un programma nuovo o aggiungere a uno esistente (giornate con lo stesso nome vengono unite).
- *Programmi*: un programma nuovo parte con 3 giornate vuote (A, B, C). Gli esercizi si aggiungono scegliendone più di uno insieme dalla libreria (ricerca e creazione al volo), con valori iniziali 3×10 o 20 min. Riordino trascinando la maniglia (tocco prolungato) o da tastiera.
- *Eliminazioni*: eliminare un programma non tocca lo storico; un esercizio di libreria usato in un programma non si può eliminare.
- *Tutorial*: schermata dedicata (`#/libreria/<id>`) con preparazione, esecuzione a passi numerati, errori comuni e immagini; segnaposto neutro se non ci sono immagini.
- *Modello dati* (estende quello indicativo): `Exercise.tutorial` ha in più `preparazione`; `Exercise.predefinito` distingue la libreria iniziale; `Program.creatoIl`; `Session` ha anche `programId`, `dayId` e `finitaIl`; `SessionExercise` conserva sia i target (`pesoKgTarget`, `durataMinTarget`) sia gli effettivi (`pesoKgEffettivo`, `durataEffettivaMin`), più `exerciseId`, `templateId`, `tipo`, `recuperoSec`, `distanzaKm`, `note` e `completatoIl`. Tabelle in più: `images` (blob WebP) e `kv` (impostazioni, timer, preferenze).
- *Backup JSON*: formato versionato (`app: "mygym"`, `formato: 1`), immagini in base64, stato del timer escluso. L'import valida il file, mostra un riepilogo e sostituisce tutti i dati solo dopo conferma.
- *Persistenza*: all'avvio l'app chiede al browser lo storage persistente (`navigator.storage.persist`), per ridurre il rischio che i dati vengano cancellati automaticamente.
- *Conferme*: per ora uso le finestre di conferma native del browser.
- *Deploy*: il workflow esegue anche i test prima della build; si può avviare anche a mano (`workflow_dispatch`).

### 2026-12-09 — Modifiche alla sessione

**Peso per ogni serie**
- `SessionExercise.serie` diventa un elenco di serie `{ numero, ripetizioniTarget, ripetizioniEffettive, pesoKg, completata }`. Spariscono `ripetizioni`, `pesoKgTarget` e `pesoKgEffettivo`.
- Ogni esercizio della sessione ha in più un `id` stabile e `programma`, cioè i valori del programma all'avvio (serie, ripetizioni, peso, recupero, durata, distanza). Lo storico li usa come riferimento.
- Migrazione allo schema Dexie v2: tutte le sessioni, quella in corso e lo storico, vengono convertite. Il vecchio peso unico va su tutte le serie, le ripetizioni diventano target ed effettive, "fatto" diventa la spunta di ogni serie. Senza numero di serie si crea una serie sola, per non perdere il peso. La migrazione è a senso unico.
- Il formato del backup JSON passa a 2; i backup di formato 1 vengono convertiti con la stessa migrazione al momento dell'import.
- Pre-compilazione dalla serie precedente: se cambio il peso della serie N, cambiano anche le serie successive non spuntate che avevano ancora lo stesso peso di N. Le ripetizioni non si propagano.
- Il passo dei pulsanti − / + del peso è un'impostazione unica: 1 kg oppure 2,5 kg (predefinito).
- "Annulla fatto" sull'esercizio toglie la spunta a tutte le serie.
- Dipendenza di sviluppo in più: `fake-indexeddb`, per provare la migrazione su un vero database v1 nei test.

**Recupero avviato a mano dopo ogni serie**
- Il recupero si avvia solo a mano. Tolti l'avvio automatico quando segno "Fatto" (sostituisce la decisione del 26 novembre), la relativa opzione in Impostazioni e il pulsante di recupero a livello di esercizio.
- Ogni serie ha un pulsante "Recupero" che usa la durata dell'esercizio, o il default. L'etichetta del timer indica la serie, per esempio "Panca piana · serie 2".
- C'è sempre un solo timer: un recupero nuovo sostituisce quello attivo, anche se era un timer cardio o il cronometro.
- Restano +15 s / −15 s / Salta, il mini-timer e il calcolo dal timestamp di fine.
- Spuntare l'ultima serie non chiude il pannello dell'esercizio, così il pulsante "Recupero" resta a portata. Il tasto "Fatto" invece apre l'esercizio successivo, come prima.

**Modificare la giornata dopo averla avviata**
- Riga espansa di un esercizio di forza: "+ Serie" (copia l'ultima serie), "− Serie" (toglie l'ultima, solo se non è spuntata e se ne resta almeno una) e "Recupero" con − / + a passi di 15 s. Serie, ripetizioni e peso si cambiano dalle righe delle serie.
- "Modifica elenco" (matita nell'intestazione della sessione): riordino con la maniglia, rimozione con il cestino (chiede conferma se l'esercizio era già iniziato), "+ Esercizio" dalla libreria con valori iniziali 3×10 o 20 min, poi "Fine". Fuori da questa modalità la lista è quella di prima.
- "Applica anche al programma" sta solo nel riepilogo di "Termina", non sulle singole righe. Ogni voce è non spuntata e "Termina" applica solo quelle spuntate. Senza differenze il riepilogo mostra solo il conteggio: "Termina" resta a un tap più la conferma, come prima. Tolto il vecchio pulsante "Aggiorna il programma con questo peso".
- Voci del riepilogo, calcolate confrontando la sessione con il programma com'è al momento di chiudere:
  - valori (serie, ripetizioni, peso, recupero);
  - esercizi aggiunti;
  - esercizi tolti;
  - ordine diverso.
- Valori scritti nel programma per un esercizio di forza:
  - serie = numero di serie di oggi;
  - peso = il più alto tra le serie fatte (o tra tutte, se nessuna è fatta);
  - ripetizioni = il valore più frequente tra le serie (a parità, il più alto).
- Ordine: se lo applico, il programma prende l'ordine di oggi; gli esercizi tolti oggi ma non tolti dal programma restano alla loro posizione. Se non lo applico, gli esercizi aggiunti vanno in fondo.
- Le differenze sui valori riguardano solo gli esercizi di forza. Del cardio cambiano in sessione solo i valori effettivi, quindi non viene proposto.
- La sessione registra gli esercizi tolti (`Session.rimossi`) e lo storico li elenca; gli esercizi aggiunti in sessione sono segnati come tali.
- Il timer ora è collegato all'esercizio tramite il suo `id` invece della posizione, perché la posizione cambia quando riordino.
- La schermata "Termina" sostituisce la finestra di conferma nativa.

### 2026-12-20 — Gruppi, nomi lunghi, note dell'esercizio

**Gruppi di programmi**
- "Senza gruppo" non è un gruppo salvato: è dove finiscono i programmi senza `groupId` (o con un gruppo che non esiste più, così nessun programma sparisce). Sta in fondo, non si rinomina né si elimina e compare solo se contiene programmi. Se non ci sono gruppi la schermata Programmi è quella di prima, senza intestazioni.
- Un gruppo vuoto compare in Programmi (con "+" per creare un programma dentro) ma non nel pannello della home.
- Duplicare un gruppo lo mette subito dopo l'originale, con nome "… (copia)"; i programmi copiati tengono il loro nome. Duplicare un programma lo mette in fondo al suo gruppo.
- Spostare un programma in un altro gruppo lo mette in fondo a quel gruppo. Eliminare un gruppo mette i suoi programmi in fondo a "Senza gruppo", nel loro ordine.
- Home: non c'è una "ultima scelta del gruppo" separata. Riapro l'ultimo programma avviato e il gruppo è il suo.
- Home rivista lo stesso giorno, su mia richiesta: al posto del pannello "Gruppo · Programma" ci sono le capsule dei gruppi e, sotto, l'elenco delle giornate del gruppo divise per programma (scelta "Elenco con titoli"). Ogni giornata mostra lettera, nome e numero di esercizi. Il riquadro lime con "Inizia" sta sotto l'elenco, seguito dagli esercizi della giornata. Un programma senza giornate mostra il collegamento per aggiungerne. Le capsule delle giornate (`DayPicker`) non servono più e sono state tolte.
- Storico: la sessione salva il nome del gruppo all'avvio (`groupNome`). Le sessioni passate restano come sono, senza gruppo.

**Nomi lunghi**
- Solo la riga chiusa della sessione limita il nome a 2 righe: lì serve che la lista resti compatta. Aperta la riga, il limite sparisce.
- Altrove (anteprima in home, Modifica elenco, storico e dettaglio, intestazioni delle pagine e della sessione) i nomi vanno a capo per intero: lì un taglio avrebbe nascosto il nome senza un posto dove leggerlo. Nelle capsule delle giornate in home il nome va su 2 righe; intero si legge subito sotto, nel riquadro lime.
- Interlinea compatta (`leading-snug`/`leading-tight`); dimensioni del testo invariate, target touch sempre ≥ 48px.
- Verificando a 360px è emerso che due campi numerici affiancati (Serie e Ripetizioni nell'editor giornata, Minuti e Distanza del cardio in sessione) lasciavano il valore illeggibile: sotto i 420px di larghezza ora vanno uno sotto l'altro.



**Note dell'esercizio**
- Le note stanno nella riga espansa, non dietro la "i": così la "i" resta il tutorial a 1 tap (criterio v1 n. 6) e la nota si legge mentre mi alleno, senza aprire altro.
- In sessione la nota si salva sulla sessione quando esco dal campo. La giornata cambia solo per mia scelta: col pulsante "Salva anche nella giornata" (subito) oppure spuntando la voce nel riepilogo di "Termina". Se cancello la nota il pulsante diventa "Togli la nota anche dalla giornata".
- Il confronto è con la nota attuale della giornata (non con quella all'avvio), come per gli altri valori del riepilogo; vale anche per il cardio. Spazi iniziali e finali non contano.
- Per gli esercizi aggiunti in sessione la nota segue l'esercizio se lo aggiungo al programma dal riepilogo.
- Campo su più righe che cresce col testo, testo a 16px (sotto i 16px iOS e Android ingrandiscono la pagina).

**Import rapido tolto, icona del programma**
- Su mia richiesta l'import rapido è stato tolto del tutto: pulsante, pagina `/importa`, parser e relativi test. Il codice resta nella cronologia di Git. Restano export e import del backup JSON in Impostazioni, che sono un'altra cosa.
- Il pulsante "Programma" nella schermata Programmi ha un'icona propria (cartellina con foglio) al posto del "+", così si distingue da "+ Gruppo". "Riordina" va a tutta larghezza sotto i due pulsanti e compare solo quando c'è qualcosa da riordinare.

### 2026-12-21 — Home a 3 livelli, testo a 16px

- La home con capsule dei gruppi ed elenco delle giornate non era comoda: sostituita da 3 pagine (gruppi → programmi del gruppo → programma), con tasto indietro in alto. Il tasto indietro porta sempre al livello superiore, anche se apro una pagina direttamente o dopo aver ricaricato.
- Programma: giornate a schede con la successiva all'ultima fatta già scelta; sotto, riquadro lime con "Inizia" ed elenco degli esercizi (scelta "Giornate a schede").
- Nessuna scorciatoia in home: avvio in 3 tap (scelta mia, criterio n. 2 aggiornato).
- "Senza gruppo" è una voce dell'elenco dei gruppi, in fondo. I gruppi senza programmi non compaiono nella home.
- Se c'è un allenamento in corso la home mostra solo "Riprendi", come prima. Se arrivo comunque alla pagina di un programma, al posto di "Inizia" c'è "Riprendi «giornata» in corso", così non parte per sbaglio un secondo allenamento.
- In barra di navigazione "Allenamento" resta acceso anche nelle pagine di gruppo e programma.
- Testo di base a 16px (prima 17px), campi compresi: 16px è il minimo per evitare lo zoom automatico di iOS e Android sui campi. I titoli e le altre dimensioni non cambiano.

