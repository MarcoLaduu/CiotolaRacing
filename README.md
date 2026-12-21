# 🏁 CiotolaRacing

Corse in pixel art viste dall'alto tra amici armati fino ai paraurti. Undici piloti, undici auto fatte su misura, armi vere comprate con le monete dei rottami avversari e una mossa finale a testa che non ha alcun senso fisico.

Gioco **vibe coded**: scritto chiacchierando con Claude (Anthropic), una richiesta alla volta.

▶ **Gioca:** https://marcoladuu.github.io/CiotolaRacing/

## Come si gioca

Tre o quattro giri, sei o più auto, nessuna regola di cavalleria. Spara, piazza mine, lancia molotov: le auto distrutte esplodono e lasciano monete in pista. Chi le raccoglie le spende in Garage. All'arrivo c'è un bonus in monete in base al piazzamento.

La velocità massima è uguale per tutti. Chi è indietro riceve una piccola spinta e la scia di chi sta davanti, così la gara resta aperta fino all'ultima curva.

## Piste

Si scelgono col pulsante **PISTA** (nella scelta del pilota, nella stanza online e in modalità TV). Online decide chi crea la stanza.

| Pista | Carattere | Giri |
|---|---|---|
| Città al tramonto | Equilibrata: curve per tutti i gusti | 3 |
| Porto di notte | Veloce: strada larga e curvoni | 4 |
| Monte sotto la pioggia | Tecnica: stretta e tortuosa, l'asfalto bagnato tiene meno | 3 |
| Canyon | Due scorciatoie sterrate: più corte, ma lente e strette | 3 |

Per aggiungerne una basta una voce in `PISTE` (`src/pista.js`): punti del tracciato, larghezza, tenuta e, se servono, le scorciatoie. Il lato del mondo non deve superare i 4096 px.

## Modalità

- **Da solo**: tu contro le auto del computer.
- **2 giocatori**: sulla stessa tastiera, a schermo diviso.
- **Online**: ognuno dal suo dispositivo. Uno crea la stanza e passa il codice di 4 lettere agli altri.
- **Modalità TV**: il gioco va sulla TV e i telefoni diventano controller (sempre in orizzontale). Lo schermo si divide in base a quanti giocano.

Ogni pilota si sceglie una volta sola per gara: niente doppioni.

Il computer ha tre livelli, da scegliere col pulsante **COMPUTER** (nella scelta del pilota, nella stanza online e in modalità TV): **facile**, **normale** (traiettoria ideale, sorpassi, armi mirate, mosse al momento giusto) e **cattivo** (in più frena all'ultimo, sperona, punta prima i giocatori e chi è in testa, piazza mine e chiodi prima delle curve).

## Comandi

| | Tastiera | 2 giocatori: G1 | 2 giocatori: G2 | Controller |
|---|---|---|---|---|
| Guida | frecce o WASD | WASD | frecce | levetta sinistra o croce, A o RT gas, B o LT freno |
| Derapata | Spazio | Spazio | Shift destro | X o LB |
| Spara | X o K | F | . | RB |
| Mossa finale | C o L | G | - | Y |
| Pausa | Esc o P | | | Start |

Tieni la derapata in curva: quando lasci parte un mini-turbo. Le scintille sulle ruote diventano arancioni quando il turbo è carico, azzurre quando è al massimo.

Con un controller collegato si gioca anche nei menu: croce o levetta per spostarsi, A per confermare, B per tornare indietro. In 2 giocatori il primo controller è G1, il secondo G2.

Sul telefono ci sono i tasti a schermo ◀ ▶, freno, gas, derapata, FUOCO e MOSSA. Nel controller da telefono l'acceleratore può restare automatico.

## Piloti e mosse finali

Ogni auto ha accelerazione, manovrabilità e resistenza diverse, ma la somma dei punti è la stessa per tutti. La mossa finale si carica col tempo, più in fretta se sei indietro, se colpisci o se vieni colpito.

| Pilota | Mossa finale | Cosa fa |
|---|---|---|
| Gungui | Fumata Verde | Una nube verde che appanna e rallenta chi ci entra |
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

Auto e mosse sono state bilanciate simulando migliaia di gare tra computer. I numeri stanno in cima a `src/sim.js`: `COEF` è il valore di ogni punto delle statistiche, `CARICA` è la velocità di carica di ogni mossa.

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

Brani originali fatti con Suno: "Griglia di partenza" per i menu e uno per ogni pista, ispirato all'ambientazione (`src/audio/`). La musica parte appena il browser lo permette, cioè subito oppure al primo tocco o tasto. Il pulsante ♪ (in alto nella schermata iniziale e nella pausa) la spegne e si ricorda la scelta.

## Account e salvataggi

Si può giocare senza account: monete e armi restano salvate nel browser. Con l'accesso Google, monete e armi vengono salvate online e ti seguono su ogni dispositivo, anche quando usi il telefono come controller.

Il piano gratuito di Supabase mette in pausa i progetti poco usati, e con lui si fermano accesso, Online e modalità TV. L'azione `.github/workflows/supabase-sveglio.yml` fa una lettura ogni due giorni per evitarlo e, se il server non risponde, fallisce (GitHub avvisa via email). In quel caso si riattiva dalla dashboard di Supabase.

## Struttura del progetto

```
index.html          tutte le schermate (menu, garage, lobby, controller, gara)
src/main.js         punto di ingresso
src/home.js         schermata iniziale animata e sfondo dei menu
src/menu.js         navigazione e scelta del pilota
src/gara.js         grafica della gara con Phaser 4, HUD, schermo diviso, podio
src/pista.js        piste: tracciati, ambientazioni, scorciatoie e disegno del mondo
src/scelta.js       schermata di scelta della pista
src/suoni.js        effetti sonori sintetizzati: motore, armi, mosse finali, gara
src/sim.js          simulazione: fisica, IA (3 livelli), armi, mosse finali, bilanciamento
src/remota.js       stato della gara inviato in rete e ricostruito dagli ospiti
src/net.js          collegamento WebRTC diretto, con ripiego tramite Supabase
src/lobby.js        modalità online
src/tv.js           modalità TV
src/pad.js          telefono come controller
src/garage.js       negozio delle armi
src/armi.js         armi, icone e salvataggio di monete e armi
src/online.js       accesso Google con Supabase
src/auto.js         auto in pixel art e dati dei piloti
src/facce.js        facce dei piloti in pixel art
src/pista.js        la pista e la città intorno
src/livello.js      pulsante del livello del computer
src/orizzontale.js  blocco in orizzontale sui telefoni
src/musica.js       musica di menu e gara in loop, con pulsante ♪ ON/OFF
src/audio/          i brani (fatti con Suno)
src/stile.css       stile di tutte le schermate
supabase/           script SQL del database
scripts/deploy.js   pubblicazione su GitHub Pages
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
