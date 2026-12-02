// Тексты локали «pl». Структура зеркальна остальным локалям.
import { FACTS } from "../facts";

export const ui = {
  title: "Offline'owy konwerter wideo i audio z transkrypcją — MediaChef",
  description:
    "Darmowa aplikacja open source na macOS, Windows i Linux: konwertuj wideo i audio na własnym komputerze i zamieniaj mowę na tekst przy pomocy Whisper. Bez wysyłania plików, bez limitu rozmiaru, bez abonamentu.",
  nav: { recipes: "Przepisy", transcribe: "Transkrypcja", privacy: "Offline", faq: "Pytania" },
  skipToContent: "Przejdź do treści",
  heroTitle1: "Każdy plik na każdy format.",
  heroTitle2: "Mowa na tekst.",
  heroAccent: "Wszystko na twoim komputerze.",
  heroSub:
    "MediaChef to darmowa aplikacja, która zamienia FFmpeg i Whisper w karty przepisów: konwertuj wideo i audio, wyciągaj dźwięk z klipu, zamieniaj nagranie w tekst — offline, na własnym komputerze, bez wysyłania czegokolwiek gdziekolwiek.",
  trust: [
    `Wersja ${FACTS.version}`,
    `${FACTS.recipeCount} gotowych przepisów`,
    `${FACTS.modelCount} modele Whisper`,
    "macOS · Windows · Linux",
    "Otwarty kod · GPL-3.0",
  ],
  ctaMac: "Pobierz na macOS",
  ctaWin: "Pobierz na Windows",
  ctaLinux: "Pobierz na Linux",
  ctaNote: "Za darmo i z otwartym kodem —",
  ctaNoteLink: "zobacz kod na GitHubie",
  howTitle: "Jak to działa",
  steps: [
    { n: "1", h: "Upuść plik", p: "Przeciągnij wideo albo nagranie. MediaChef zagląda do środka pliku i pokazuje tylko te przepisy, które do niego pasują." },
    { n: "2", h: "Wybierz przepis", p: "Każde działanie to zwykła karta: „Wyciągnij audio do MP3”, „Zrób napisy SRT do wideo”, „Skompresuj wideo”. Ustawienia domyślne są już sensowne, a podgląd pokazuje dokładne polecenie FFmpeg." },
    { n: "3", h: "Odbierz wynik", p: "Plik pojawia się obok oryginału — albo w wybranym przez ciebie folderze. Kolejka pokazuje postęp, pozostały czas i miejsce, w którym wylądował wynik." },
  ],
  shotAlt:
    "Główny ekran MediaChef: menu boczne z Konwersją, Modelami i Ustawieniami, pole na pliki oraz kolejka zadań po prawej.",
  shotCaption:
    "Prawdziwe okno, w tym samym motywie, w którym właśnie czytasz. Pole na pliki pośrodku, kolejka po prawej, silniki już w środku.",
  outTitle: "Co potrafi zaraz po instalacji",
  outLead:
    `W aplikacji jest ${FACTS.recipeCount} przepisów. Każdy to prawdziwe zadanie FFmpeg albo Whisper z gotowymi parametrami, i każdy zapisuje wynik obok twojego pliku jako {nazwa}.{co}.{rozszerzenie}.`,
  outHead: ["Kierunek", "Przepis w aplikacji", "Co dostajesz"],
  outRows: [
    ["Wideo → audio", "Wyciągnij audio do MP3", "<code>clip.audio.mp3</code> w 128, 192 lub 320 kbps"],
    ["Wideo → napisy", "Zrób napisy SRT do wideo", "<code>clip.subs.srt</code> z czasami"],
    ["Audio → tekst", "Przepisz audio na tekst", "<code>talk.transcript.txt</code>, zwykły tekst"],
    ["Dowolny język → angielski", "Przetłumacz mowę na tekst angielski", "<code>talk.english.txt</code> w jednym przebiegu"],
    ["MP4 → MKV", "Konwertuj MP4 na MKV", "Przepakowanie bez ponownego kodowania — sekundy, bez straty jakości"],
    ["Wideo → mniejsze", "Skompresuj wideo (ustawienie jakości)", "H.264 z CRF 23, 28 lub 33"],
    ["Wideo → GIF", "Wideo na GIF", "10–24 kl./s, szerokość 320–640"],
    ["Cała reszta", "Własne polecenie FFmpeg", "Twoje własne argumenty, z podglądem polecenia"],
  ],
  modelsTitle: "Modele Whisper",
  modelsLead:
    "Transkrypcja działa na whisper.cpp z modelami Whisper od OpenAI. Model pobierasz raz na ekranie Modele; potem wszystko działa przy wyłączonej sieci. Większy model — lepszy tekst i dłuższe liczenie.",
  modelsHead: ["Model", "Pobranie", "Do czego"],
  modelSizes: {
    tiny: "78 MB",
    base: "148 MB",
    small: "488 MB",
    "large-v3-turbo": "1,62 GB",
  },
  modelNotes: {
    tiny: "Najszybszy, jakość zgrubna. Szkic wyraźnej mowy w ułamku czasu.",
    base: "Szybki, przyzwoita jakość. Wystarczy, żeby znaleźć w nagraniu potrzebny fragment.",
    small: "Zalecana równowaga — domyślny we wszystkich przepisach transkrypcji.",
    "large-v3-turbo": "Najlepsza jakość, zoptymalizowany pod Apple Silicon. Do tekstu, który pójdzie do publikacji.",
  },
  defaultTag: "domyślnie",
  recipesTitle: "Przepisy zamiast poleceń",
  recipesLead:
    "FFmpeg potrafi prawie wszystko — w języku terminala. MediaChef tłumaczy: ty wybierasz, co zrobić, parametry są już ustawione. Podgląd pokazuje prawdziwe polecenie, więc przy okazji się go uczysz.",
  recipes: [
    { tile: "tile-ochre", h: "Wyciągnij audio do MP3", p: "Wyjmij ścieżkę dźwiękową z dowolnego wideo." },
    { tile: "tile-green", h: "Zrób napisy SRT", p: "Whisper słucha i zapisuje plik SRT." },
    { tile: "tile-green", h: "Skompresuj wideo", p: "Zmieść klip w rozmiarze, który przyjmie komunikator." },
    { tile: "tile-purple", h: "Wideo na GIF", p: "Ostry GIF w pętli, od 10 do 24 kl./s." },
    { tile: "tile-green", h: "Przepisz audio na tekst", p: "Spotkanie albo wiadomość głosowa w zwykłym tekście." },
    { tile: "tile-blue", h: "Przetłumacz mowę na angielski", p: "Whisper przepisuje i tłumaczy w jednym przebiegu." },
    { tile: "tile-blue", h: "Konwertuj MP4 na MKV", p: "Przepakowanie bez ponownego kodowania — natychmiast." },
    { tile: "tile-red", h: "Usuń dźwięk z wideo", p: "Skasuj wszystkie ścieżki audio, zostaw obraz." },
    { tile: "tile-purple", h: "Przyciąć wideo", p: "Wytnij fragment bez ponownego kodowania — natychmiast." },
    { tile: "tile-blue", h: "Wprowadzanie głosem", p: "Przytrzymaj klawisz, powiedz — tekst pojawi się tam, gdzie kursor." },
  ],
  trTitle: "Przepisz audio na tekst bez wychodzenia z komputera",
  trBullets: [
    { h: "Whisper działa lokalnie.", p: "Model mowy od OpenAI wykonuje się na twoim procesorze przez whisper.cpp — nagrania nigdy nie opuszczają komputera." },
    { h: "Modele pobierane w aplikacji.", p: "Od tiny na 78 MB po large-v3-turbo na 1,62 GB — wybierz pod zadanie na ekranie Modele." },
    { h: "Tekst albo napisy.", p: "Zwykły TXT, SRT i VTT ze znacznikami czasu albo JSON z czasem każdego fragmentu dla twoich narzędzi." },
    { h: "Uczciwy wynik.", p: "Jeśli w pliku nie ma mowy, MediaChef tak powie: „Nie wykryto mowy” — zamiast pustego pliku z zielonym ptaszkiem." },
  ],
  recipesLink: "Pełny poradnik: konwersja MP4 na MP3 →",
  catalogLink: `Wszystkie ${FACTS.recipeCount} przepisy, kategoria po kategorii →`,
  trLink: "Pełny poradnik: przepisanie audio na tekst →",
  privTitle: "Twoje pliki nigdzie nie jadą",
  privLead:
    "Konwerter online prosi, żebyś wysłał plik na cudzy serwer, poczekał w kolejce i zaufał jego polityce przechowywania. MediaChef pracuje na twoim procesorze: gigabajtowe nagranie ekranu i prywatne nagranie spotkania konwertują się tak samo — przy wyłączonym Wi-Fi.",
  privChips: ["Bez wysyłania", "Bez limitu rozmiaru", "Bez abonamentu"],
  ossTitle: "Otwarty kod, silniki w komplecie",
  ossLead:
    "GPL-3.0, cała historia rozwoju jest publiczna na GitHubie. Od wersji 0.4.0 każde pobranie niesie własne silniki — nic do instalowania w PATH, nic do konfigurowania.",
  engineRows: [
    { k: `FFmpeg ${FACTS.ffmpeg}`, v: "konwersja · GPL v3" },
    { k: `whisper.cpp ${FACTS.whisper}`, v: "rozpoznawanie mowy · MIT" },
    { k: "macOS · Windows · Linux", v: "dmg ~66 MB · instalator ~82 MB · AppImage ~181 MB · deb ~118 MB" },
  ],
  ossNotice: "Dokładne wersje i licencje wszystkiego, co w środku — NOTICE.md",
  faqTitle: "Częste pytania",
  faq: [
    { q: "Czy to naprawdę za darmo?", a: "Tak. MediaChef ma otwarty kod na licencji GPL-3.0 — bez konta, bez okresu próbnego, bez znaku wodnego. Konwerter i transkrypcja to cała aplikacja, a kod jest publiczny na GitHubie." },
    { q: "Jakie formaty są obsługiwane?", a: "Wszystko, co czyta FFmpeg: MP4, MKV, MOV, WebM, AVI, TS, MP3, WAV, FLAC, M4A, OGG i dziesiątki innych. MediaChef zagląda do pliku przez ffprobe, zamiast wierzyć rozszerzeniu, więc widoczne przepisy to te, które naprawdę pasują." },
    { q: "Gdzie trafiają moje pliki?", a: "Nigdzie. Konwersja i transkrypcja wykonują się w całości na twoim komputerze. Jedyne, co MediaChef kiedykolwiek pobiera, to model Whisper — raz, na ekranie Modele." },
    { q: "Jak dokładna jest transkrypcja?", a: "Korzysta z modeli Whisper od OpenAI przez whisper.cpp v1.7.6. Dokładność zależy od wybranego modelu: tiny jest natychmiastowy i zgrubny, small to zrównoważona wartość domyślna, large-v3-turbo przy wyraźnej mowie zbliża się do poziomu człowieka. Język wykrywany jest automatycznie." },
    { q: "Czy działa offline?", a: "Tak. FFmpeg i Whisper jadą wewnątrz pobrania, więc konwersja działa offline od pierwszego uruchomienia, a transkrypcja — gdy raz pobierzesz model." },
    { q: "Po co, skoro jest konwerter online?", a: "Do jednego małego, publicznego pliku konwerter online w zupełności wystarczy. Prywatne nagrania, wielogigabajtowe filmy, partie plików i wszystko objęte poufnością lepiej robić lokalnie: bez czekania na wysyłkę, bez limitu rozmiaru i bez niczego leżącego na cudzym dysku." },
  ],
  finalTitle: "Postaw szefa kuchni przy swoich plikach",
  finalSub: `Za darmo, otwarty kod, ${FACTS.platformCount} platformy. Wersja ${FACTS.version}.`,
  betaNote:
    "MediaChef jest młody: kompilacje nie są jeszcze podpisane przez Apple ani Microsoft, więc pierwsze uruchomienie prosi o potwierdzenie — w każdym pobraniu jest instrukcja w zwykłym tekście.",
  contactNote:
    "Coś nie działa albo czegoś brakuje? Napisz do nas:",
  // Форма обратной связи. Отдельным блоком, а не россыпью ключей: у неё
  // своя страница, и держать её строки вместе — единственный способ не
  // потерять половину при добавлении языка.
  fb: {
    title: "Kontakt — MediaChef",
    description: "Napisz, co nie działa albo czego brakuje. Formularz działa w przeglądarce, klient poczty nie jest potrzebny.",
    h1: "Napisz, co poszło nie tak",
    crumb: "Kontakt",
    lead: "Czytamy wszystko, co tu przychodzi, i odpowiada żywy człowiek. Jeśli coś ci nie zadziałało, napisanie tutaj jest najbardziej pożyteczną rzeczą, jaką możesz zrobić — bez wiadomości po prostu się o tym nie dowiemy.",
    kindLabel: "O czym mowa",
    kindBug: "Coś nie działa",
    kindIdea: "Mam propozycję",
    messageLabel: "Wiadomość",
    messagePlaceholder: "Co robiłeś i co się stało zamiast tego. Im konkretniej, tym szybciej znajdziemy przyczynę.",
    contactLabel: "Gdzie odpowiedzieć",
    contactHint: "Opcjonalnie. Bez adresu przeczytamy wiadomość, ale nie będziemy mogli odpowiedzieć.",
    send: "Wyślij",
    privacy: "Zapisujemy tylko to, co napiszesz, plus wersję i system, jeśli formularz otworzyła aplikacja. Nie zapisujemy tu adresu IP, przeglądarki ani lokalizacji.",
    mailAlt: "Wolisz e-mail? Napisz na",
    thanks: "Dziękujemy — wiadomość dotarła.",
    thanksBody: "Przeczytamy ją. Jeśli zostawiłeś adres, odpowiemy na niego.",
  },
  footRights: "© 2026 mediachef.app · GPL-3.0",
  footTagline: "Otwartoźródłowa kuchnia mediów.",
  // Подпись автора перед именем-ссылкой: подвал и блок «Открытый код».
  footAuthor: "Autor:",
  consent: {
    label: "Zgoda na pliki cookie",
    settings: "Ustawienia cookie",
    noticeText: "Liczymy wizyty, kliknięcia i pobrania przez Yandex Metrica i Google Analytics, które używają plików cookie. Możesz je wyłączyć — strona działa tak samo. Sama aplikacja MediaChef niczego nie zbiera.",
    ok: "OK",
    off: "Wyłącz",
  },
  tocLabel: "Na tej stronie",
  breadcrumbHome: "Strona główna",
  alsoLabel: "Czytaj dalej",
  footNavLabel: "Linki projektu",

  menu: {
    navLabel: "Serwis",
    menu: "Menu",
    features: "Możliwości",
    guides: "Poradniki",
    download: "Pobierz",
    faq: "Pytania",
    gConvert: "Konwersja",
    gTranscribe: "Transkrypcja",
    gTrust: "Prywatność i kod",
    gMac: "macOS",
    gWin: "Windows",
    gLinux: "Linux",
    allFiles: "Wszystkie pliki i informacje o wydaniu",
    footProduct: "Produkt",
    footGuides: "Poradniki",
    footDownload: "Pobierz",
    footContacts: "Kontakt",
    footBlurb: `Darmowa kuchnia mediów na macOS, Windows i Linux. FFmpeg ${FACTS.ffmpeg} i whisper.cpp ${FACTS.whisper} jadą wewnątrz pobrania — nie ma czego instalować osobno.`,
    releases: "Wszystkie wydania",
    langLabel: "Język",
    // Подпись на схеме окна приложения в hero.
    dropHere: "Upuść pliki tutaj",
    dlWin: "Windows · instalator",
    nApple: "Apple Silicon",
    nZip: "Apple Silicon, bez instalatora",
    nWin: "64-bitowy",
    nAppimage: "x86_64, uruchamia się od razu",
    nDeb: "x86_64, Debian i Ubuntu",
    sHow: "Jak to działa",
    sRecipes: "Przepisy",
    sOut: "Co potrafi od razu",
    sTranscribe: "Transkrypcja",
    sModels: "Modele Whisper",
    sPrivacy: "Offline i prywatnie",
    sOss: "Otwarty kod",
    sFaq: "Pytania",
    pMp3: "MP4 na MP3",
    pTranscribe: "Audio na tekst",
  },
};

export const landings = {
  mp3: {
    title: "Konwersja MP4 na MP3 za darmo i offline — MediaChef",
    description:
      "Wyciągnij dźwięk z MP4 i zapisz go jako MP3 na własnym komputerze: bez wysyłania, bez limitu rozmiaru, bez znaku wodnego. Darmowa aplikacja open source na macOS, Windows i Linux.",
    h1: "Konwersja MP4 na MP3 — za darmo, offline, na twoim komputerze",
    crumb: "MP4 na MP3",
    lead:
      "Przeciągnij MP4 ze ścieżką dźwiękową do MediaChef. Wybierz „Wyciągnij audio do MP3”, zacznij od 192 kb/s i kliknij „Dodaj do kolejki”. Po zakończeniu otwórz clip.audio.mp3 z kolejki. Oryginalny film zostaje zachowany, a dźwięk jest przetwarzany na komputerze.",
    sections: { how: "how", table: "bitrate", why: "offline", faq: "faq" },
    toc: ["Jak przekonwertować MP4 na MP3", "Jaki bitrate wybrać", "Dlaczego konwertować u siebie", "Pytania"],
    stepsTitle: "Jak przekonwertować MP4 na MP3",
    steps: [
      { h: "Pobierz MediaChef", p: "Jeden plik na macOS, Windows albo Linux. FFmpeg jest już w środku — nic nie trzeba instalować osobno ani dopisywać do PATH." },
      { h: "Upuść MP4 na pole", p: "MediaChef czyta plik przez ffprobe i zostawia tylko pasujące przepisy. Wideo ze ścieżką dźwiękową od razu dostaje kartę MP3." },
      { h: "Wybierz „Wyciągnij audio do MP3”", p: "Zacznij od 192 kb/s. Spróbuj 128, jeśli ważny jest rozmiar, lub 320 dla mniejszej kompresji. Zachowaj oryginał do montażu lub archiwum." },
      { h: "Kliknij „Dodaj do kolejki”", p: "Po zakończeniu otwórz clip.audio.mp3 z kolejki. W kolejce widać ścieżkę pliku." },
    ],
    shotAlt:
      "MediaChef gotowy do konwersji MP4 na MP3: pole czeka na plik wideo, po prawej kolejka zadań.",
    shotCaption: "Pole, na które trafia MP4. Przepisy pojawiają się, gdy MediaChef przeczyta plik.",
    tableTitle: "Jaki bitrate wybrać",
    tableLead:
      "Przepis oferuje trzy bitrate'y. Rozmiary poniżej dotyczą godziny dźwięku — to zwykła arytmetyka z bitrate'u, więc dwugodzinne nagranie waży po prostu dwa razy tyle.",
    tableHead: ["Bitrate", "Godzina dźwięku", "Wybierz, gdy"],
    tableRows: [
      ["128 kbps", "≈ 58 MB", "Mowa, gdy ważniejszy jest mniejszy plik."],
      ["192 kbps", "≈ 86 MB", "Wartość domyślna. Muzyka, której naprawdę słuchasz, i wszystko, czego nie jesteś pewien."],
      ["320 kbps", "≈ 144 MB", "Mniejsza kompresja, gdy potrzebujesz MP3. Do archiwum zachowaj źródło."],
    ],
    tableNote:
      "Nie tylko MP4: ten sam przepis pojawia się dla MKV, MOV, WebM, AVI, TS i wszystkiego innego, co FFmpeg umie przeczytać — o ile plik ma ścieżkę dźwiękową.",
    whyTitle: "Dlaczego konwertować u siebie",
    whyBullets: [
      { h: "Nic nie jest wysyłane.", p: "Nagrana rozmowa albo niewydany montaż zostaje na twoim dysku. Nie ma kopii na serwerze, której polityce przechowywania trzeba by wierzyć." },
      { h: "Bez limitu rozmiaru.", p: "Konwertery online kończą się między 100 MB a 2 GB i wstawiają cię do kolejki. Czterogigabajtowe nagranie ekranu konwertuje się tak samo jak czteromegabajtowe." },
      { h: "Szybciej na prawdziwych plikach.", p: "Wyciągnięcie istniejącej ścieżki dźwiękowej jest szybkie. Wolne jest wcześniejsze wysłanie wideo — a lokalnie tego kroku po prostu nie ma." },
      { h: "Za darmo, bez konta.", p: "Otwarty kod GPL-3.0: bez rejestracji, bez okresu próbnego, bez znaku wodnego, bez limitu na plik." },
      { h: "Partiami, a nie po jednym.", p: "Upuść wszystkie klipy naraz; kolejka je przerobi i powie, gdzie wylądował każdy MP3." },
    ],
    faqTitle: "Częste pytania",
    faq: [
      { q: "Czy konwersja MP4 na MP3 traci jakość?", a: "Kodowanie MP3 jest stratne. Do codziennego odsłuchu zacznij od 192 kb/s. Zatrzymaj źródło do archiwum lub dalszej obróbki." },
      { q: "Jak duży plik mogę przekonwertować?", a: "MediaChef nie ustawia limitu — limitem jest wolne miejsce na dysku, a aplikacja sprawdza je przed startem. Długość też nie ma znaczenia: trzygodzinne nagranie to jedno zadanie w kolejce." },
      { q: "Czy działa bez internetu?", a: "Tak, całkowicie. FFmpeg jedzie wewnątrz pobrania, więc konwersja nigdy nie dotyka sieci. Tylko transkrypcja wymaga jednorazowego pobrania modelu." },
      { q: "Czy mogę przekonwertować kilka filmów naraz?", a: "Tak. Upuść wszystkie na pole, dodaj przepis, a kolejka wykona je jeden po drugim, z postępem i pozostałym czasem dla każdego." },
      { q: "Czy jest znak wodny albo wersja płatna?", a: "Nie. MediaChef to otwarty kod GPL-3.0 zupełnie bez wersji płatnej i nie rusza twojego dźwięku poza konwersją, o którą poprosiłeś." },
      { q: "Jeśli zmienię MP4 na MP3, czy oryginalne wideo zostanie?", a: "Tak. MediaChef czyta wideo i zapisuje obok nowy plik MP3: MP4 nie jest nadpisywany, przemianowany ani usuwany, więc ten sam film możesz zamienić na dźwięk dowolną liczbę razy. Nic też nie jest wysyłane, całość działa bez sieci." },
    ],
    ctaTitle: "Wyciągnij MP3 z tego wideo",
    ctaSub: `MediaChef ${FACTS.version} — za darmo, otwarty kod, macOS · Windows · Linux.`,
    also: [
      { page: "catalog", label: "Pełny katalog przepisów, kategoria po kategorii" },
      { page: "transcribe", label: "Przepisz audio na tekst — offline, przez Whisper" },
      { page: "home", label: `Wszystkie ${FACTS.recipeCount} przepisów i jak działa MediaChef` },
    ],
  },
  transcribe: {
    title: "Transkrypcja audio na tekst offline z Whisper — MediaChef",
    description:
      "Zamień nagrania w tekst na własnym komputerze przy pomocy Whisper: TXT, SRT, VTT albo JSON. Bez wysyłania, bez opłaty za minutę, bez limitu długości. Darmowa aplikacja na macOS, Windows i Linux.",
    h1: "Transkrypcja audio na tekst — offline, na własnym komputerze",
    crumb: "Audio na tekst",
    lead:
      "Pobierz raz model Whisper w zakładce „Modele”. Przeciągnij audio lub wideo do MediaChef, wybierz „Przepisz audio na tekst” i kliknij „Dodaj do kolejki”, aby uzyskać TXT. Jeśli potrzebujesz znaczników czasu, wybierz SRT, WebVTT lub JSON. Nagranie jest przetwarzane na komputerze.",
    sections: { how: "how", table: "models", why: "offline", faq: "faq" },
    toc: ["Jak przepisać nagranie", "Który model Whisper wybrać", "Dlaczego przepisywać u siebie", "Pytania"],
    outLabel: "Przykład transkrypcji TXT",
    outSample: "Cześć wszystkim, zaczynamy…\nPierwszy punkt: plany na kwartał.\nSą trzy scenariusze, pokażę tabelę.",
    outNote: "TXT zawiera sam tekst. Do znaczników czasu wybierz SRT, WebVTT lub JSON.",
    stepsTitle: "Jak przepisać nagranie",
    steps: [
      { h: "Pobierz MediaChef", p: "Jeden plik na macOS, Windows albo Linux. whisper.cpp v1.7.6 jest już w pobraniu; osobno pobiera się tylko model." },
      { h: "Wybierz model Whisper", p: "Otwórz Modele i pobierz jeden — small (488 MB) to zrównoważona wartość domyślna. Pobiera się raz; potem transkrypcja działa przy wyłączonej sieci." },
      { h: "Upuść nagranie albo wideo", p: "Działa i audio, i wideo: MediaChef sam wyciąga dźwięk z filmu, więc nagranie spotkania i MP4 idą tą samą drogą." },
      { h: "Wybierz potrzebne wyjście", p: "„Przepisz audio na tekst” dla TXT, „Przepisz audio na napisy SRT” albo „Przepisz audio na WebVTT” dla napisów z czasami, „Przepisz audio na JSON z czasami” dla narzędzi." },
      { h: "Kliknij „Dodaj do kolejki”", p: "Kolejka pokazuje ścieżkę każdego pliku. Aby odczytać sam tekst, otwórz talk.transcript.txt. Napisy znajdziesz w pliku .srt lub .vtt z odpowiedniego zadania." },
    ],
    shotAlt:
      "MediaChef przed transkrypcją: pole na nagranie, w menu bocznym Modele, skąd pobiera się modele Whisper.",
    shotCaption: "Modele mieszkają w menu bocznym — pobierz raz i przepisuj offline.",
    tableTitle: "Który model Whisper wybrać",
    tableLead:
      "Zacznij od small. Jeśli tekst jest trudny do odczytania, porównaj modele na tym samym krótkim fragmencie. Wybór zależy od nagrania i języka.",
    tableHead: ["Model", "Pobranie", "Kiedy wybrać"],
    tableRows: [
      ["tiny", "78 MB", "Pierwsze przejście po wyraźnej mowie albo gdy trzeba tylko znaleźć, gdzie zaczyna się temat."],
      ["base", "148 MB", "Notatki dla siebie: czytelny tekst, który i tak przejrzysz i poprawisz."],
      ["small", "488 MB", "Wartość domyślna we wszystkich przepisach transkrypcji i model, przy którym większość zostaje. Wywiady, spotkania, wykłady."],
      ["large-v3-turbo", "1,62 GB", "Tekst, który pójdzie do kogoś innego: publikowane napisy, cytowane fragmenty. Zoptymalizowany pod Apple Silicon."],
    ],
    tableNote:
      "Język wykrywany jest automatycznie, można go też ustawić na sztywno. Dwa dodatkowe przepisy tłumaczą dowolny język na angielski — jako tekst albo jako napisy z czasami — w tym samym przebiegu.",
    whyTitle: "Dlaczego przepisywać u siebie",
    whyBullets: [
      { h: "Poufne nagranie zostaje poufne.", p: "Wywiady, notatki terapeutyczne, rozmowy prawne, wszystko objęte poufnością: plik czyta proces na twojej własnej maszynie i nic poza tym." },
      { h: "Bez opłaty za minutę.", p: "Transkrypcja w chmurze liczy za minutę. Lokalnie dziesiąta godzina dźwięku kosztuje tyle co pierwsza: nic." },
      { h: "Bez limitu długości i rozmiaru.", p: "Czterogodzinne nagranie to jedno zadanie w kolejce, a nie płatny plan ani obejście z dzieleniem pliku." },
      { h: "Działa całkiem bez sieci.", p: "Gdy model leży na dysku, transkrypcja jest offline: w samolocie, w laboratorium, na maszynie odciętej od sieci." },
    ],
    faqTitle: "Częste pytania",
    faq: [
      { q: "Jak dokładna jest transkrypcja Whisper?", a: "Dokładność zależy od nagrania, języka i modelu. Zacznij od small i w razie potrzeby porównaj inny model. Przed publikacją sprawdź nazwy, liczby i terminologię." },
      { q: "Jakie języki obsługuje?", a: "Whisper obejmuje około stu języków i sam wykrywa język; można go też ustawić, jeśli trafi źle. Dwa przepisy tłumaczą mowę z każdego z nich na angielski w jednym przebiegu, jako tekst albo jako napisy SRT. Do tłumaczenia na angielski zacznij od small. large-v3-turbo służy do transkrypcji i nie był trenowany do tłumaczenia." },
      { q: "W jakich formatach wychodzi transkrypcja?", a: "TXT dla zwykłego tekstu, SRT i VTT ze znacznikami czasu dla odtwarzaczy i programów montażowych oraz JSON z początkiem i końcem każdego fragmentu dla skryptów i narzędzi. Jedno zadanie zapisuje format wybranego przepisu. Aby uzyskać inny format, dodaj osobne zadanie." },
      { q: "Czy potrzebuję internetu?", a: "Raz, żeby pobrać model Whisper na ekranie Modele — od 78 MB do 1,62 GB, zależnie od wyboru. Potem transkrypcja działa całkowicie offline." },
      { q: "A jeśli w nagraniu nie ma mowy?", a: "MediaChef zgłasza „Nie wykryto mowy” zamiast zapisać pusty plik i odhaczyć zadanie na zielono. Cisza, muzyka bez wokalu i omyłkowo wybrany plik kończą się tak samo uczciwie." },
      { q: "Czy mogę zamienić wideo na tekst, czy tylko audio?", a: "Wideo działa tak samo. MediaChef sam wyciąga dźwięk z pliku, więc MP4, MKV czy MOV od razu trafia do transkrypcji — jest nawet osobny przepis „Wyciągnij tekst z wideo”. Nie musisz wcześniej przerobić filmu na audio." },
    ],
    ctaTitle: "Zamień to nagranie w tekst",
    ctaSub: `MediaChef ${FACTS.version} — Whisper lokalnie, za darmo i z otwartym kodem.`,
    also: [
      { page: "catalog", label: "Pełny katalog przepisów, kategoria po kategorii" },
      { page: "mp3", label: "Konwersja MP4 na MP3 — za darmo i offline" },
      { page: "home", label: `Wszystkie ${FACTS.recipeCount} przepisów i jak działa MediaChef` },
    ],
  },
};

/** Каталог рецептов: /<locale>/<slug>/. Названия рецептов, описания и алиасы
 *  берутся из recipes/*.yaml — здесь только обвязка страницы. */
export const catalog = {
  title: `Wszystkie ${FACTS.recipeCount} przepisy MediaChef — wideo, dźwięk i transkrypcja`,
  description: "Pełny zestaw przepisów MediaChef: konwersja wideo i audio, kompresja, przycinanie, zmiana rozmiaru, wyciąganie dźwięku, GIF, transkrypcja mowy na tekst przez Whisper. Za darmo, otwarty kod, działa bez sieci na macOS, Windows i Linux.",
  h1: `Wszystkie ${FACTS.recipeCount} przepisy`,
  crumb: "Przepisy",
  lead: "MediaChef nie każe uczyć się przełączników wiersza poleceń. Każde zadanie to karta: upuść plik, wybierz kartę, naciśnij start. Oto cały katalog w takiej postaci, w jakiej jedzie z aplikacją — co każdy przepis przyjmuje, co oddaje i co wpisać w wyszukiwarkę aplikacji, żeby go znaleźć.",
  // Разделы страницы. Категории из YAML сведены в них по смыслу
  // результата — см. BUCKET в recipes.ts.
  sections: {
    speech: "Mowa, tekst i napisy",
    video: "Wideo",
    audio: "Dźwięk",
    advanced: "Zaawansowane",
  },
  // Названия категорий совпадают с теми, что человек увидит в самом приложении.
  cats: {
    "extract": "Wyciąganie",
    "transcribe": "Transkrypcja",
    "convert-video": "Konwersja wideo",
    "convert-audio": "Konwersja audio",
    "compress": "Kompresja",
    "cut": "Przycinanie",
    "geometry": "Rozmiar",
    "gif": "GIF",
    "audio-in-video": "Dźwięk w wideo",
    "advanced": "Zaawansowane",
  },
  accepts: "Przyjmuje",
  produces: "Oddaje",
  settings: "Ustawienia",
  searchAs: "Znajdziesz też przez",
  types: { video: "wideo", audio: "audio", any: "dowolny plik" },
  noParams: "Nie ma czego ustawiać.",
  ctaTitle: "Weź cały zestaw",
  ctaSub: `MediaChef ${FACTS.version} — za darmo, otwarty kod, macOS · Windows · Linux.`,
  also: [
    { page: "mp3", label: "Konwersja MP4 na MP3 — za darmo i offline" },
    { page: "transcribe", label: "Przepisz audio na tekst — offline, przez Whisper" },
  ],
};

export default { ui, landings, catalog };
