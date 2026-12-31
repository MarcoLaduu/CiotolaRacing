# 🏁 CiotolaRacing

Corse in pixel art viste dall'alto tra amici armati fino ai paraurti. Dodici piloti, dodici auto fatte su misura, armi vere comprate con le monete dei rottami avversari e una mossa finale a testa che non ha alcun senso fisico.

Gioco **vibe coded**: scritto chiacchierando con Claude (Anthropic), una richiesta alla volta.

▶ **Gioca:** https://marcoladuu.github.io/CiotolaRacing/

## Come si gioca

Tre o quattro giri, sei o più auto, nessuna regola di cavalleria. Spara, piazza mine, lancia molotov: le auto distrutte esplodono e lasciano monete in pista. Chi le raccoglie le spende in Garage. All'arrivo c'è un bonus in monete in base al piazzamento.

Quando tagliano il traguardo i primi tre la gara finisce per tutti: gli altri restano nella posizione che avevano in quel momento.

La velocità massima è uguale per tutti. Chi è indietro riceve una piccola spinta e la scia di chi sta davanti, così la gara resta aperta fino all'ultima curva.

## Piste

Si scelgono col pulsante **PISTA** (nella scelta del pilota, nella stanza online e in modalità TV). Online decide chi crea la stanza.

| Pista | Carattere | Giri |
|---|---|---|
| Città al tramonto | Equilibrata: curve per tutti i gusti | 3 |
| Porto di notte | Veloce: strada larga e curvoni | 4 |
| Monte sotto la pioggia | Tecnica: stretta e tortuosa, l'asfalto bagnato tiene meno | 3 |
| Canyon | Due scorciatoie sterrate: più corte, ma lente e strette | 3 |

Per aggiungerne una basta una voce in `PISTE` (`src/contenuti/pista.js`): punti del tracciato, larghezza, tenuta e, se servono, le scorciatoie. Il lato del mondo non deve superare i 4096 px.

## Modalità

- **Da solo**: tu contro le auto del computer.
- **2 giocatori**: sulla stessa tastiera, a schermo diviso.
- **Online**: ognuno dal suo dispositivo. Uno crea la stanza e passa il codice di 4 lettere agli altri.
- **Modalità TV**: il gioco va sulla TV e i telefoni diventano controller (sempre in orizzontale). Lo schermo si divide in base a quanti giocano.

Il pulsante **MODALITÀ** (accanto a PISTA) sceglie come si corre:

- **Corsa**: la gara normale.
- **Retromarcia**: stesse piste e stesso verso, ma col muso all'indietro. Il gas spinge in retromarcia, lo sterzo risponde al contrario, si va un po' più piano e si tiene meno la strada. Le armi sparano dal lato del bagagliaio, cioè verso chi sta davanti in gara; mine e chiodi restano alle spalle. I due numeri da ritoccare sono in `RETRO` (`src/gara/sim.js`).
- **Arena**: niente pista. Tutti contro tutti nel Colosseo per 3 minuti: vince chi distrugge più auto. A pari uccisioni conta chi è morto meno, poi chi ha fatto più danni. Le colonne fermano i colpi; lame e fosse di fuoco lampeggiano prima di scattare. Se una trappola, un muro o la tua stessa arma ti finisce entro 4 secondi da un colpo nemico, il punto va a chi ti ha colpito. Si rinasce al cancello più lontano dai nemici, protetti per 2 secondi o finché non spari. Nell'arena le armi hanno valori propri (`ARMI_ARENA`), regolati simulando partite tra computer: in campo aperto quelle a tiro dritto sarebbero troppo forti. Colonne, trappole, tempi, danni e armi stanno in `src/contenuti/arena.js`.

Online decide chi crea la stanza.

Ogni pilota si sceglie una volta sola per gara: niente doppioni.

Il computer ha tre livelli, da scegliere col pulsante **COMPUTER** (nella scelta del pilota, nella stanza online e in modalità TV): **facile**, **normale** (traiettoria ideale, sorpassi, armi mirate, mosse al momento giusto) e **cattivo** (in più frena all'ultimo, sperona, punta prima i giocatori e chi è in testa, piazza mine e chiodi prima delle curve).

## Comandi

| | Tastiera | 2 giocatori: G1 | 2 giocatori: G2 | Controller |
|---|---|---|---|---|
| Guida | frecce o WASD | WASD | frecce | levetta sinistra o croce, A o RT gas, B o LT freno |
| Derapata | Spazio | Spazio | Shift destro | X o LB |
| Spara | X o K | F | . o 0 del tastierino | RB |
| Mossa finale | C o L | G | - o 1 del tastierino | Y |
| Pausa | Esc o P | | | Start |

Questi sono i tasti predefiniti. Dal pulsante **COMANDI** (nel menu principale e nella pausa) si cambiano: due tasti per azione, per ogni schema (da solo, G1, G2). Se scegli un tasto già usato, i due si scambiano; G1 e G2 non possono condividerne uno. Esc, P e Tab restano per la pausa e i menu. **Ripristina tasti predefiniti** torna a quelli della tabella. La scelta resta salvata nel browser.

Tieni la derapata in curva: quando lasci parte un mini-turbo. Le scintille sulle ruote diventano arancioni quando il turbo è carico, azzurre quando è al massimo. Derapare carica anche un po' la mossa finale.

Se ti giri e vai contro il senso della pista compare l'avviso **CONTROMANO!**, con un bip, finché non riprendi la direzione giusta.

Con un controller collegato si gioca anche nei menu: croce o levetta per spostarsi, A per confermare, B per tornare indietro. In 2 giocatori il primo controller è G1, il secondo G2.

Sul telefono ci sono i tasti a schermo ◀ ▶, freno, gas, derapata, FUOCO e MOSSA. Nel controller da telefono l'acceleratore può restare automatico.

I tasti a schermo si spostano e si ingrandiscono: **COMANDI → DISPONI I TASTI** per la gara sul telefono, **DISPONI I TASTI** nella stanza per il controller della modalità TV. Trascini un tasto per spostarlo; col cursore cambi la dimensione di quello scelto, o di tutti se non ne hai scelto nessuno. **RIPRISTINA** torna alla disposizione di fabbrica. Anche questa resta salvata.

## Piloti e mosse finali

Ogni auto ha accelerazione, manovrabilità e resistenza diverse, ma la somma dei punti è la stessa per tutti. La mossa finale si carica col tempo, più in fretta se sei indietro, se colpisci, se vieni colpito o se derapi.

| Pilota | Mossa finale | Cosa fa |
|---|---|---|
| Gungui | Fumata Verde | Una nube verde alle sue spalle che appanna e rallenta chi lo segue |
| Porcelli | Posto di Blocco | Sirena e ganasce alle auto vicine |
| Jlavio | Sfera Cattura | Una sfera a ricerca che blocca l'auto davanti per 3 secondi |
| Fabrizio | Pestone | Sneaker giganti dal cielo sulle auto davanti |
| Jollinas | Calcio Rotante | Giro di 360° che scaraventa via chi è intorno |
| Pino Ketch | Seduta Express | Riparazione completa, poi per qualche secondo più veloce e più resistente |
| Borighedda | Il Rimorchio | Aggancia un'auto con un cavo a cuori e la tiene dietro |
| Jimmy | Vaccinazione di Massa | Siringhe a ricerca su chi è davanti, lui immune ai malus |
| Dm5 | Visualizzato | Diventa un fantasma con due spunte grigie: intoccabile |
| Marcolino | Virus | Comandi invertiti e schermo in tilt alle 5 auto davanti |
| Bubu | Cortocircuito | Una scarica salta da un'auto all'altra (fino a 4): motore spento per un attimo |
| Bitt1 | Culurgiones | Cinque culurgiones bollenti a ventaglio verso chi è davanti: chi viene centrato scivola sul ripieno, rallenta e perde aderenza |

Auto e mosse sono state bilanciate simulando migliaia di gare tra computer. I numeri stanno in cima a `src/gara/sim.js`: `COEF` è il valore di ogni punto delle statistiche, `CARICA` è la velocità di carica di ogni mossa, `ULT_DRIFT` quanto carica la derapata, `CULURGIONI` la forza della mossa di Bitt1.

Per rifare i conti: `node scripts/bilancia.js [gare] [livello]`. Ogni gara si corre due volte con lo stesso seme, la seconda con la mossa di un pilota spenta: il **valore** di una mossa è quante posizioni perde quel pilota senza. Il computer non deriva, quindi gli si conta una derapata "virtuale" in curva per caricare la mossa come farebbe un giocatore. Tra computer il Virus vale meno che contro un giocatore, a cui inverte davvero i comandi.

## Garage

Porti un'arma sola. Si compra con le monete e si equipaggia dal Garage.

| Arma | Prezzo |
|---|---|
| Mitragliatrice leggera | gratis |
| Fucile a pompa | 40 |
| Mine | 60 |
| Chiodi | 70 |
| Molotov | 90 |
| Mitragliatrice pesante | 120 |
| Lanciagranate | 150 |
| Lanciarazzi | 220 |

## Musica

Brani originali fatti con Suno: "Griglia di partenza" per i menu uno per ogni pista, ispirato all'ambientazione, e uno per l'arena (`src/audio/brani/`). La musica parte appena il browser lo permette, cioè subito oppure al primo tocco o tasto. Il pulsante ♪ (in alto nella schermata iniziale e nella pausa) la spegne e si ricorda la scelta.

## Account e salvataggi

Si può giocare senza account: monete e armi restano salvate nel browser. Con l'accesso Google, monete e armi vengono salvate online e ti seguono su ogni dispositivo, anche quando usi il telefono come controller.

Il piano gratuito di Supabase mette in pausa i progetti poco usati, e con lui si fermano accesso, Online e modalità TV. L'azione `.github/workflows/supabase-sveglio.yml` fa una lettura ogni due giorni per evitarlo e, se il server non risponde, fallisce (GitHub avvisa via email). In quel caso si riattiva dalla dashboard di Supabase.

## Struttura del progetto

```
index.html               tutte le schermate (menu, garage, lobby, controller, gara)
src/
  main.js                punto di ingresso
  stile.css              stile di tutte le schermate
  gara/
    sim.js               simulazione: fisica, IA (3 livelli), armi, mosse finali, bilanciamento
    gara.js              grafica della gara con Phaser 4, HUD, schermo diviso, podio
  contenuti/
    pista.js             piste: tracciati, ambientazioni, scorciatoie e disegno del mondo
    arena.js             il Colosseo: muri, colonne, trappole e disegno
    auto.js              auto in pixel art e dati dei piloti
    facce.js             facce dei piloti in pixel art
    armi.js              armi, icone e salvataggio di monete e armi
  schermate/
    home.js              schermata iniziale animata e sfondo dei menu
    menu.js              navigazione e scelta del pilota
    scelta.js            schermata di scelta della pista
    garage.js            negozio delle armi
    livello.js           pulsante del livello del computer
    installa.js          installazione del gioco come app
    orizzontale.js       blocco in orizzontale sui telefoni
  comandi/
    controller.js        controller (gamepad) in gara e nei menu
    tasti.js             tasti personalizzabili e schermata COMANDI
    disponi.js           tasti a schermo spostabili e ridimensionabili
  rete/
    online.js            accesso Google con Supabase
    net.js               collegamento WebRTC diretto, con ripiego tramite Supabase
    lobby.js             modalità online
    remota.js            stato della gara inviato in rete e ricostruito dagli ospiti
    tv.js                modalità TV
    pad.js               telefono come controller
  audio/
    musica.js            musica di menu e gara in loop, con pulsante ♪ ON/OFF
    suoni.js             effetti sonori sintetizzati: motore, armi, mosse finali, gara
    brani/               i brani (fatti con Suno)
public/                  icone, manifest e service worker
supabase/                script SQL del database
scripts/
  deploy.js              pubblicazione su GitHub Pages
  bilancia.js            simulazioni per bilanciare le mosse finali
docs/                    il sito compilato (lo crea npm run build, non va modificato a mano)
```

## Sviluppo

Serve Node.js 18 o più recente.

```
npm install
npm run dev       # server locale, raggiungibile anche dai telefoni sulla stessa rete
npm run build     # compila nella cartella docs/
npm run preview   # prova la versione compilata
```

## Pubblicazione su GitHub Pages

Il sito viene servito dalla cartella `docs/` del ramo `main` (Settings → Pages → Deploy from a branch → main, /docs).

```
npm run deploy                  # build, commit e push con data e ora
npm run deploy -- "messaggio"   # con un messaggio a scelta
```

Dopo circa un minuto il sito è aggiornato.

Per l'accesso Google, l'indirizzo del sito deve essere tra le Redirect URLs di Supabase (Authentication → URL Configuration).

## Crediti

- Idea, piloti e caos: Marco e la sua ciurma.
- Sviluppato con l'aiuto di Claude (Anthropic), in pieno vibe coding.
- Motore grafico: [Phaser](https://phaser.io). Account e stanze online: [Supabase](https://supabase.com). Server TURN: [Metered](https://www.metered.ca).
