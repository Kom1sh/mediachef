// Тексты локали «it». Структура зеркальна остальным локалям.
import { FACTS } from "../facts";

export const ui = {
  title: "Convertitore video e audio offline con trascrizione — MediaChef",
  description:
    "App gratuita e open source per macOS, Windows e Linux: converti video e audio sul tuo computer e trasforma il parlato in testo con Whisper. Senza caricamenti, senza limiti di dimensione, senza abbonamento.",
  nav: { recipes: "Ricette", transcribe: "Trascrizione", privacy: "Offline", faq: "Domande" },
  skipToContent: "Vai al contenuto",
  heroTitle1: "Qualsiasi file, in qualsiasi formato.",
  heroTitle2: "Il parlato, in testo.",
  heroAccent: "Tutto sul tuo computer.",
  heroSub:
    "MediaChef è un'app gratuita che trasforma FFmpeg e Whisper in schede ricetta: converti video e audio, estrai il suono da un clip, trasforma una registrazione in testo — offline, sulla tua macchina, senza caricare nulla da nessuna parte.",
  trust: [
    `Versione ${FACTS.version}`,
    `${FACTS.recipeCount} ricette incluse`,
    `${FACTS.modelCount} modelli Whisper`,
    "macOS · Windows · Linux",
    "Open source · GPL-3.0",
  ],
  ctaMac: "Scarica per macOS",
  ctaWin: "Scarica per Windows",
  ctaLinux: "Scarica per Linux",
  ctaNote: "Gratuito e open source —",
  ctaNoteLink: "guarda il codice su GitHub",
  howTitle: "Come funziona",
  steps: [
    { n: "1", h: "Trascina un file", p: "Trascina un video o una registrazione. MediaChef analizza il file e mostra solo le ricette adatte a ciò che ha trovato dentro." },
    { n: "2", h: "Scegli una ricetta", p: "Ogni azione è una scheda semplice: «Estrai audio in MP3», «Crea sottotitoli SRT per un video», «Comprimi video». I valori predefiniti sono già sensati e l'anteprima mostra il comando FFmpeg esatto." },
    { n: "3", h: "Ritira il risultato", p: "Il file compare accanto all'originale — o nella cartella che scegli tu. La coda mostra avanzamento, tempo rimanente e dove è finito il risultato." },
  ],
  shotAlt:
    "Schermata principale di MediaChef: menu laterale con Conversione, Modelli e Impostazioni, un'area per trascinare i file e la coda delle attività a destra.",
  shotCaption:
    "La finestra vera, nello stesso tema in cui stai leggendo. L'area dei file al centro, la coda a destra, i motori già dentro.",
  outTitle: "Cosa fa appena installata",
  outLead:
    `L'app include ${FACTS.recipeCount} ricette. Ognuna è un vero lavoro di FFmpeg o Whisper con i parametri già impostati, e ognuna scrive il risultato accanto al tuo file come {nome}.{cosa}.{estensione}.`,
  outHead: ["Direzione", "Ricetta nell'app", "Cosa ottieni"],
  outRows: [
    ["Video → audio", "Estrai audio in MP3", "<code>clip.audio.mp3</code> a 128, 192 o 320 kbps"],
    ["Video → sottotitoli", "Crea sottotitoli SRT", "<code>clip.subs.srt</code> con i tempi"],
    ["Audio → testo", "Trascrivi audio in testo", "<code>talk.transcript.txt</code>, testo semplice"],
    ["Qualsiasi lingua → inglese", "Traduci il parlato in testo inglese", "<code>talk.english.txt</code> in un solo passaggio"],
    ["MP4 → MKV", "Converti MP4 in MKV", "Reimpacchettato, non ricodificato — secondi, senza perdita"],
    ["Video → più leggero", "Comprimi video (preset di qualità)", "H.264 con CRF 23, 28 o 33"],
    ["Video → GIF", "Video in GIF", "10–24 fps, larghezza 320–640"],
    ["Tutto il resto", "Comando FFmpeg personalizzato", "I tuoi argomenti, con l'anteprima del comando"],
  ],
  modelsTitle: "Modelli Whisper",
  modelsLead:
    "La trascrizione gira su whisper.cpp con i modelli Whisper di OpenAI. Scarichi un modello una volta dalla schermata Modelli; dopo di che tutto funziona con la rete spenta. Modello più grande, testo migliore, elaborazione più lunga.",
  modelsHead: ["Modello", "Download", "A cosa serve"],
  modelSizes: {
    tiny: "78 MB",
    base: "148 MB",
    small: "488 MB",
    "large-v3-turbo": "1,62 GB",
  },
  modelNotes: {
    tiny: "Il più veloce, qualità approssimativa. Una bozza di parlato chiaro in una frazione del tempo.",
    base: "Veloce, qualità discreta. Basta per ritrovare in una registrazione il passaggio che ti serve.",
    small: "L'equilibrio consigliato — il valore predefinito in tutte le ricette di trascrizione.",
    "large-v3-turbo": "La qualità migliore, ottimizzato per Apple Silicon. Per testo destinato alla pubblicazione.",
  },
  defaultTag: "predefinito",
  recipesTitle: "Ricette al posto dei comandi",
  recipesLead:
    "FFmpeg sa fare quasi tutto — nella lingua del terminale. MediaChef traduce: scegli cosa fare, i parametri sono già pronti. L'anteprima mostra il comando reale, così lo impari strada facendo.",
  recipes: [
    { tile: "tile-ochre", h: "Estrai audio in MP3", p: "Tira fuori la traccia sonora da qualsiasi video." },
    { tile: "tile-green", h: "Crea sottotitoli SRT", p: "Whisper ascolta e scrive un file SRT." },
    { tile: "tile-green", h: "Comprimi video", p: "Fai stare un clip nella dimensione accettata dalla messaggistica." },
    { tile: "tile-purple", h: "Video in GIF", p: "Una GIF nitida in loop, da 10 a 24 fps." },
    { tile: "tile-green", h: "Trascrivi audio in testo", p: "Una riunione o un messaggio vocale in testo semplice." },
    { tile: "tile-blue", h: "Traduci il parlato in inglese", p: "Whisper trascrive e traduce in un solo passaggio." },
    { tile: "tile-blue", h: "Converti MP4 in MKV", p: "Reimpacchetta senza ricodificare — istantaneo." },
    { tile: "tile-red", h: "Togli l'audio dal video", p: "Elimina tutte le tracce audio e tieni l'immagine." },
    { tile: "tile-purple", h: "Tagliare un video", p: "Ritaglia un pezzo senza ricodificare — istantaneo." },
    { tile: "tile-blue", h: "Dettatura vocale", p: "Tieni premuto un tasto, parla: il testo arriva dov'è il cursore." },
  ],
  trTitle: "Trascrivi l'audio in testo senza uscire dal tuo computer",
  trBullets: [
    { h: "Whisper gira in locale.", p: "Il modello vocale di OpenAI viene eseguito sul tuo processore tramite whisper.cpp — le registrazioni non lasciano mai la macchina." },
    { h: "Modelli scaricati nell'app.", p: "Da tiny, 78 MB, a large-v3-turbo, 1,62 GB — scegli in base al lavoro dalla schermata Modelli." },
    { h: "Testo o sottotitoli.", p: "TXT semplice, SRT e VTT con i tempi, oppure JSON con il tempo di ogni segmento per i tuoi strumenti." },
    { h: "Risultati onesti.", p: "Se in un file non c'è parlato, MediaChef lo dice: «Nessun parlato rilevato» — non consegna mai un file vuoto con la spunta verde." },
  ],
  recipesLink: "Guida completa: convertire MP4 in MP3 →",
  catalogLink: `Tutte le ${FACTS.recipeCount} ricette, per categoria →`,
  trLink: "Guida completa: trascrivere audio in testo →",
  privTitle: "I tuoi file non vanno da nessuna parte",
  privLead:
    "Un convertitore online ti chiede di caricare il file sul server di qualcun altro, aspettare in coda e fidarti della sua politica di conservazione. MediaChef lavora sulla tua CPU: un gigabyte di registrazione dello schermo e l'audio privato di una riunione si convertono allo stesso modo — con il Wi-Fi spento.",
  privChips: ["Nessun caricamento", "Nessun limite di dimensione", "Nessun abbonamento"],
  ossTitle: "Open source, motori inclusi",
  ossLead:
    "GPL-3.0, con tutta la storia dello sviluppo pubblica su GitHub. Dalla 0.4.0 ogni download porta con sé i propri motori — niente da installare nel PATH, niente da configurare.",
  engineRows: [
    { k: `FFmpeg ${FACTS.ffmpeg}`, v: "conversione · GPL v3" },
    { k: `whisper.cpp ${FACTS.whisper}`, v: "riconoscimento vocale · MIT" },
    { k: "macOS · Windows · Linux", v: "dmg ~66 MB · installer ~82 MB · AppImage ~181 MB · deb ~118 MB" },
  ],
  ossNotice: "Versioni e licenze esatte di tutto ciò che è incluso — NOTICE.md",
  faqTitle: "Domande frequenti",
  faq: [
    { q: "È davvero gratuito?", a: "Sì. MediaChef è open source sotto GPL-3.0 — nessun account, nessuna prova, nessuna filigrana. Il convertitore e la trascrizione sono l'intera app, e il codice è pubblico su GitHub." },
    { q: "Quali formati sono supportati?", a: "Tutto ciò che FFmpeg legge: MP4, MKV, MOV, WebM, AVI, TS, MP3, WAV, FLAC, M4A, OGG e decine di altri. MediaChef analizza il file con ffprobe invece di fidarsi dell'estensione, quindi le ricette che vedi sono quelle che si adattano davvero." },
    { q: "Dove vengono caricati i miei file?", a: "Da nessuna parte. Conversione e trascrizione vengono eseguite interamente sul tuo computer. L'unica cosa che MediaChef scarica è un modello Whisper — una volta sola, dalla schermata Modelli." },
    { q: "Quanto è accurata la trascrizione?", a: "Usa i modelli Whisper di OpenAI tramite whisper.cpp v1.7.6. L'accuratezza dipende dal modello scelto: tiny è immediato e approssimativo, small è l'equilibrio predefinito, large-v3-turbo sfiora il livello umano su parlato chiaro. La lingua viene rilevata automaticamente." },
    { q: "Funziona offline?", a: "Sì. FFmpeg e Whisper viaggiano dentro il download, quindi la conversione funziona offline dal primo avvio, e la trascrizione dal momento in cui hai scaricato un modello una volta." },
    { q: "Perché non usare un convertitore online?", a: "Per un file piccolo e pubblico, un convertitore online va benissimo. Registrazioni private, video da più gigabyte, lotti e qualsiasi cosa coperta da riservatezza si trattano meglio in locale: nessuna attesa di caricamento, nessun tetto di dimensione e niente che resti sul disco di qualcun altro." },
  ],
  finalTitle: "Metti uno chef al comando dei tuoi file",
  finalSub: `Gratuito, open source, ${FACTS.platformCount} piattaforme. Versione ${FACTS.version}.`,
  betaNote:
    "MediaChef è giovane: le build non sono ancora firmate da Apple né da Microsoft, quindi il primo avvio chiede conferma — dentro ogni download c'è una guida in testo semplice.",
  contactNote:
    "Qualcosa non funziona o manca? Scrivici:",
  // Форма обратной связи. Отдельным блоком, а не россыпью ключей: у неё
  // своя страница, и держать её строки вместе — единственный способ не
  // потерять половину при добавлении языка.
  fb: {
    title: "Contatti — MediaChef",
    description: "Dicci cosa non funziona o cosa manca. Il modulo funziona nel browser, senza client di posta.",
    h1: "Dicci cosa è andato storto",
    crumb: "Contatti",
    lead: "Leggiamo tutto quello che arriva qui, e risponde una persona vera. Se qualcosa non ti ha funzionato, scrivere qui è la cosa più utile che puoi fare: senza messaggi semplicemente non lo veniamo a sapere.",
    kindLabel: "Di cosa si tratta",
    kindBug: "Qualcosa non funziona",
    kindIdea: "Ho un suggerimento",
    messageLabel: "Messaggio",
    messagePlaceholder: "Cosa stavi facendo e cosa è successo invece. Più è concreto, più in fretta troviamo la causa.",
    contactLabel: "Dove risponderti",
    contactHint: "Facoltativo. Senza indirizzo leggeremo il messaggio ma non potremo risponderti.",
    send: "Invia",
    privacy: "Conserviamo solo ciò che scrivi, più la versione e il sistema se il modulo è stato aperto dall'app. Qui non registriamo né indirizzo IP, né browser, né posizione.",
    mailAlt: "Preferisci l'email? Scrivi a",
    thanks: "Grazie — il messaggio è arrivato.",
    thanksBody: "Lo leggeremo. Se hai lasciato un indirizzo, ti risponderemo lì.",
  },
  footRights: "© 2026 mediachef.app · GPL-3.0",
  footTagline: "Una cucina multimediale open source.",
  // Подпись автора перед именем-ссылкой: подвал и блок «Открытый код».
  footAuthor: "Creato da",
  consent: {
    label: "Consenso ai cookie",
    settings: "Impostazioni cookie",
    noticeText: "Contiamo visite, clic e download con Yandex Metrica e Google Analytics, che usano i cookie. Puoi disattivarli: il sito funziona allo stesso modo. L'app MediaChef di per sé non raccoglie nulla.",
    ok: "Ok",
    off: "Disattiva",
  },
  tocLabel: "In questa pagina",
  breadcrumbHome: "Home",
  alsoLabel: "Da leggere dopo",
  footNavLabel: "Link del progetto",

  menu: {
    navLabel: "Sito",
    menu: "Menu",
    features: "Funzioni",
    guides: "Guide",
    download: "Scarica",
    faq: "Domande",
    gConvert: "Conversione",
    gTranscribe: "Trascrizione",
    gTrust: "Privacy e codice",
    gMac: "macOS",
    gWin: "Windows",
    gLinux: "Linux",
    allFiles: "Tutti i file e le note di rilascio",
    footProduct: "Prodotto",
    footGuides: "Guide",
    footDownload: "Scarica",
    footContacts: "Contatti",
    footBlurb: `Una cucina multimediale gratuita per macOS, Windows e Linux. FFmpeg ${FACTS.ffmpeg} e whisper.cpp ${FACTS.whisper} viaggiano dentro il download — non c'è nulla da installare a parte.`,
    releases: "Tutte le versioni",
    langLabel: "Lingua",
    // Подпись на схеме окна приложения в hero.
    dropHere: "Trascina qui i file",
    dlWin: "Windows · installer",
    nApple: "Apple Silicon",
    nZip: "Apple Silicon, senza installer",
    nWin: "64 bit",
    nAppimage: "x86_64, si avvia così com'è",
    nDeb: "x86_64, Debian e Ubuntu",
    sHow: "Come funziona",
    sRecipes: "Ricette",
    sOut: "Cosa fa appena installata",
    sTranscribe: "Trascrizione",
    sModels: "Modelli Whisper",
    sPrivacy: "Offline e privato",
    sOss: "Open source",
    sFaq: "Domande",
    pMp3: "MP4 in MP3",
    pTranscribe: "Audio in testo",
  },
};

export const landings = {
  mp3: {
    title: "Convertire MP4 in MP3 gratis e offline — MediaChef",
    description:
      "Estrai l'audio da un MP4 e salvalo come MP3 sul tuo computer: senza caricamenti, senza tetto di dimensione, senza filigrana. App gratuita e open source per macOS, Windows e Linux.",
    h1: "Convertire MP4 in MP3 — gratis, offline, sul tuo computer",
    crumb: "MP4 in MP3",
    lead:
      "Trascina un MP4 con audio in MediaChef. Scegli «Estrai audio in MP3», parti da 192 kbps e fai clic su «Aggiungi alla coda». Al termine apri clip.audio.mp3 dalla coda. Il video originale viene conservato e l’audio è elaborato sul tuo computer.",
    sections: { how: "how", table: "bitrate", why: "offline", faq: "faq" },
    toc: ["Come convertire MP4 in MP3", "Quale bitrate scegliere", "Perché convertire sul tuo computer", "Domande"],
    stepsTitle: "Come convertire MP4 in MP3",
    steps: [
      { h: "Scarica MediaChef", p: "Un file per macOS, Windows o Linux. FFmpeg è già dentro — niente da installare a parte, niente da aggiungere al PATH." },
      { h: "Trascina l'MP4 nell'area", p: "MediaChef legge il file con ffprobe e tiene solo le ricette adatte. Un video con traccia audio riceve subito la scheda MP3." },
      { h: "Scegli «Estrai audio in MP3»", p: "Parti da 192 kbps. Prova 128 se conta la dimensione o 320 per ridurre la compressione. Conserva l’originale per il montaggio o l’archivio." },
      { h: "Fai clic su «Aggiungi alla coda»", p: "Al termine apri clip.audio.mp3 dalla coda. Lì trovi il percorso del file." },
    ],
    shotAlt:
      "MediaChef pronto a convertire MP4 in MP3: l'area attende un file video, con la coda delle attività a destra.",
    shotCaption: "L'area dove finisce l'MP4. Le ricette compaiono appena MediaChef ha letto il file.",
    tableTitle: "Quale bitrate scegliere",
    tableLead:
      "La ricetta offre tre bitrate. Le dimensioni qui sotto valgono per un'ora di audio — è aritmetica del bitrate, quindi una registrazione di due ore pesa semplicemente il doppio.",
    tableHead: ["Bitrate", "Un'ora di audio", "Scegli quando"],
    tableRows: [
      ["128 kbps", "≈ 58 MB", "Voce quando conta di più avere un file piccolo."],
      ["192 kbps", "≈ 86 MB", "Il valore predefinito. Musica che ascolti davvero, e tutto ciò di cui non sei sicuro."],
      ["320 kbps", "≈ 144 MB", "Meno compressione se serve proprio un MP3. Per l’archivio conserva il file originale."],
    ],
    tableNote:
      "Non solo MP4: la stessa ricetta compare per MKV, MOV, WebM, AVI, TS e qualsiasi altra cosa FFmpeg sappia leggere, purché il file abbia una traccia audio.",
    whyTitle: "Perché convertire sul tuo computer",
    whyBullets: [
      { h: "Non viene caricato nulla.", p: "Una chiamata registrata o un montaggio non ancora uscito resta sul tuo disco. Non esiste una copia sul server della cui politica di conservazione fidarsi." },
      { h: "Nessun tetto di dimensione.", p: "I convertitori online si fermano tra 100 MB e 2 GB e ti mettono in coda. Una registrazione dello schermo da quattro gigabyte si converte come una da quattro megabyte." },
      { h: "Più veloce sui file reali.", p: "Estrarre una traccia audio già presente è rapido. La parte lenta è caricare prima il video — e in locale quella parte non esiste." },
      { h: "Gratis, senza account.", p: "Open source GPL-3.0: nessuna registrazione, nessuna prova, nessuna filigrana, nessun limite per file." },
      { h: "A lotti, non uno alla volta.", p: "Trascina tutti i clip in una volta; la coda li lavora e ti dice dove è finito ogni MP3." },
    ],
    faqTitle: "Domande frequenti",
    faq: [
      { q: "Convertire MP4 in MP3 fa perdere qualità?", a: "La codifica MP3 comporta una perdita. Per l’ascolto quotidiano, parti da 192 kbps. Conserva il file sorgente per archiviare o modificare l’audio." },
      { q: "Qual è il file più grande che posso convertire?", a: "MediaChef non impone limiti — il limite è lo spazio libero sul disco, e l'app lo controlla prima di partire. Nemmeno la durata conta: una registrazione di tre ore è un solo lavoro in coda." },
      { q: "Funziona senza internet?", a: "Sì, del tutto. FFmpeg viaggia dentro il download, quindi la conversione non tocca mai la rete. Solo la trascrizione richiede di scaricare un modello una volta." },
      { q: "Posso convertire più video insieme?", a: "Sì. Trascinali tutti nell'area, aggiungi la ricetta e la coda li esegue uno dopo l'altro, con avanzamento e tempo rimanente per ciascuno." },
      { q: "C'è una filigrana o una versione a pagamento?", a: "No. MediaChef è open source GPL-3.0 senza alcuna versione a pagamento, e non tocca il tuo audio oltre la conversione che hai chiesto." },
      { q: "Se trasformo un MP4 in MP3, il video originale resta?", a: "Sì. MediaChef legge il video e scrive un MP3 nuovo accanto: l’MP4 non viene sovrascritto, rinominato né cancellato, quindi puoi estrarre l’audio dallo stesso file tutte le volte che vuoi. Non viene caricato nulla, tutto gira senza connessione." },
    ],
    ctaTitle: "Tira fuori l'MP3 da quel video",
    ctaSub: `MediaChef ${FACTS.version} — gratis, open source, macOS · Windows · Linux.`,
    also: [
      { page: "catalog", label: "Il catalogo completo delle ricette, per categoria" },
      { page: "transcribe", label: "Trascrivere audio in testo — offline, con Whisper" },
      { page: "home", label: `Tutte le ${FACTS.recipeCount} ricette e come funziona MediaChef` },
    ],
  },
  transcribe: {
    title: "Trascrivere audio in testo offline con Whisper — MediaChef",
    description:
      "Trasforma le registrazioni in testo sul tuo computer con Whisper: TXT, SRT, VTT o JSON. Senza caricamenti, senza tariffa al minuto, senza limiti di durata. App gratuita per macOS, Windows e Linux.",
    h1: "Trascrivere audio in testo — offline, sul tuo computer",
    crumb: "Audio in testo",
    lead:
      "Scarica una volta un modello Whisper in «Modelli». Trascina un audio o un video in MediaChef, scegli «Trascrivi audio in testo» e fai clic su «Aggiungi alla coda» per ottenere un TXT. Per i riferimenti temporali, scegli SRT, WebVTT o JSON. La registrazione è elaborata sul tuo computer.",
    sections: { how: "how", table: "models", why: "offline", faq: "faq" },
    toc: ["Come trascrivere una registrazione", "Quale modello Whisper scegliere", "Perché trascrivere sul tuo computer", "Domande"],
    outLabel: "Esempio di trascrizione TXT",
    outSample: "Ciao a tutti, cominciamo…\nPrimo punto: i piani del trimestre.\nCi sono tre scenari, vi mostro la tabella.",
    outNote: "TXT contiene testo semplice. Per i riferimenti temporali scegli SRT, WebVTT o JSON.",
    stepsTitle: "Come trascrivere una registrazione",
    steps: [
      { h: "Scarica MediaChef", p: "Un file per macOS, Windows o Linux. whisper.cpp v1.7.6 è già dentro il download; solo il modello si scarica a parte." },
      { h: "Scegli un modello Whisper", p: "Apri Modelli e scaricane uno — small (488 MB) è l'equilibrio predefinito. Si scarica una volta; dopo la trascrizione funziona con la rete spenta." },
      { h: "Trascina la registrazione o il video", p: "Vanno bene sia audio sia video: MediaChef estrae il suono dal video da solo, quindi la registrazione di una riunione e un MP4 seguono la stessa strada." },
      { h: "Scegli l'uscita che ti serve", p: "«Trascrivi audio in testo» per il TXT, «Trascrivi audio in sottotitoli SRT» o «Trascrivi audio in WebVTT» per sottotitoli con i tempi, «Trascrivi audio in JSON con i tempi» per gli strumenti." },
      { h: "Fai clic su «Aggiungi alla coda»", p: "La coda indica dove sono stati salvati i file. Per il testo semplice apri talk.transcript.txt. Per i sottotitoli apri il .srt o il .vtt del lavoro." },
    ],
    shotAlt:
      "MediaChef prima della trascrizione: l'area per trascinare una registrazione, con Modelli nel menu laterale da cui si scaricano i modelli Whisper.",
    shotCaption: "I modelli stanno nel menu laterale — scarichi una volta e poi trascrivi offline.",
    tableTitle: "Quale modello Whisper scegliere",
    tableLead:
      "Inizia con small. Se il testo è difficile da leggere, confronta i modelli sullo stesso breve estratto. La scelta dipende dall’audio e dalla lingua.",
    tableHead: ["Modello", "Download", "Quando sceglierlo"],
    tableRows: [
      ["tiny", "78 MB", "Un primo passaggio su parlato chiaro, o quando ti serve solo trovare dove inizia un argomento."],
      ["base", "148 MB", "Appunti per te: testo leggibile che comunque riguarderai e correggerai."],
      ["small", "488 MB", "Il predefinito in tutte le ricette di trascrizione, e quello con cui restano quasi tutti. Interviste, riunioni, lezioni."],
      ["large-v3-turbo", "1,62 GB", "Testo destinato ad altri: sottotitoli che pubblichi, citazioni che riporti. Ottimizzato per Apple Silicon."],
    ],
    tableNote:
      "La lingua viene rilevata automaticamente, e puoi anche fissarla. Due ricette aggiuntive traducono qualsiasi lingua in inglese — come testo o come sottotitoli con i tempi — nello stesso passaggio.",
    whyTitle: "Perché trascrivere sul tuo computer",
    whyBullets: [
      { h: "L'audio riservato resta riservato.", p: "Interviste, appunti clinici, telefonate legali, qualsiasi cosa sotto accordo di riservatezza: il file lo legge un processo sulla tua macchina e nient'altro." },
      { h: "Nessuna tariffa al minuto.", p: "La trascrizione nel cloud fattura al minuto. In locale la decima ora di audio costa quanto la prima: nulla." },
      { h: "Nessun limite di durata o dimensione.", p: "Una registrazione di quattro ore è un lavoro in coda, non un piano a pagamento né un espediente per spezzare il file." },
      { h: "Funziona senza alcuna rete.", p: "Una volta che il modello è sul disco, la trascrizione è offline: in aereo, in laboratorio, su una macchina isolata." },
    ],
    faqTitle: "Domande frequenti",
    faq: [
      { q: "Quanto è accurata la trascrizione di Whisper?", a: "L’accuratezza dipende da registrazione, lingua e modello. Parti da small e confronta un altro modello se serve. Controlla nomi, numeri e termini prima di pubblicare." },
      { q: "Quali lingue gestisce?", a: "Whisper copre un centinaio di lingue e rileva la lingua da solo; puoi anche fissarla se sbaglia. Due ricette traducono il parlato da qualsiasi di esse in inglese in un solo passaggio, come testo o come sottotitoli SRT. Per tradurre in inglese, parti da small. large-v3-turbo è adatto alla trascrizione e non è addestrato per la traduzione." },
      { q: "In quali formati esce la trascrizione?", a: "TXT per il testo semplice, SRT e VTT con i tempi per lettori e programmi di montaggio, e JSON con inizio e fine di ogni segmento per script e strumenti. Ogni attività salva il formato della ricetta scelta. Per ottenere un altro formato, aggiungi un’attività separata." },
      { q: "Serve internet?", a: "Una volta, per scaricare un modello Whisper dalla schermata Modelli — da 78 MB a 1,62 GB a seconda di quale scegli. Dopo, la trascrizione gira interamente offline." },
      { q: "E se la registrazione non contiene parlato?", a: "MediaChef segnala «Nessun parlato rilevato» invece di scrivere un file vuoto e spuntare il lavoro in verde. Silenzio, musica senza voce e un file scelto per errore finiscono con la stessa onestà." },
      { q: "Posso trasformare un video in testo o solo l’audio?", a: "Il video funziona allo stesso modo. MediaChef estrae l’audio dal file stesso, quindi un MP4, MKV o MOV va dritto alla trascrizione: c’è perfino una ricetta a parte, «Ricava il testo da un video». Non devi cambiarlo prima in audio." },
    ],
    ctaTitle: "Trasforma quella registrazione in testo",
    ctaSub: `MediaChef ${FACTS.version} — Whisper in locale, gratuito e open source.`,
    also: [
      { page: "catalog", label: "Il catalogo completo delle ricette, per categoria" },
      { page: "mp3", label: "Convertire MP4 in MP3 — gratis e offline" },
      { page: "home", label: `Tutte le ${FACTS.recipeCount} ricette e come funziona MediaChef` },
    ],
  },
};

/** Каталог рецептов: /<locale>/<slug>/. Названия рецептов, описания и алиасы
 *  берутся из recipes/*.yaml — здесь только обвязка страницы. */
export const catalog = {
  title: `Tutte le ${FACTS.recipeCount} ricette di MediaChef — video, audio e trascrizione`,
  description: "Tutte le ricette incluse in MediaChef: convertire video e audio, comprimere, tagliare, ridimensionare, estrarre l'audio, creare una GIF, trascrivere il parlato in testo con Whisper. Gratis, open source, funziona senza connessione su macOS, Windows e Linux.",
  h1: `Tutte le ${FACTS.recipeCount} ricette`,
  crumb: "Ricette",
  lead: "MediaChef non ti chiede di imparare le opzioni da riga di comando. Ogni lavoro è una scheda: trascina il file, scegli la scheda, avvia. Questo è il catalogo completo così come arriva — cosa accetta ogni ricetta, cosa restituisce e cosa puoi scrivere nella ricerca dell'applicazione per trovarla.",
  // Разделы страницы. Категории из YAML сведены в них по смыслу
  // результата — см. BUCKET в recipes.ts.
  sections: {
    speech: "Voce, testo e sottotitoli",
    video: "Video",
    audio: "Audio",
    advanced: "Avanzate",
  },
  // Названия категорий совпадают с теми, что человек увидит в самом приложении.
  cats: {
    "extract": "Estrai",
    "transcribe": "Trascrivi",
    "convert-video": "Converti video",
    "convert-audio": "Converti audio",
    "compress": "Comprimi",
    "cut": "Taglia",
    "geometry": "Dimensioni",
    "gif": "GIF",
    "audio-in-video": "Audio nel video",
    "advanced": "Avanzate",
  },
  accepts: "Accetta",
  produces: "Restituisce",
  settings: "Impostazioni",
  searchAs: "Si trova anche con",
  types: { video: "video", audio: "audio", any: "qualsiasi file" },
  noParams: "Niente da impostare.",
  ctaTitle: "Prendi tutto il set",
  ctaSub: `MediaChef ${FACTS.version} — gratis, open source, macOS · Windows · Linux.`,
  also: [
    { page: "mp3", label: "Convertire MP4 in MP3 — gratis e offline" },
    { page: "transcribe", label: "Trascrivere audio in testo — offline, con Whisper" },
  ],
};

export default { ui, landings, catalog };
