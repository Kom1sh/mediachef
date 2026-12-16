import type { Locale, IntentId } from "./content";
import type { GuideId } from "./guides";

export type Task = GuideId | IntentId;
export const exampleVersion = "1.0.1";
export const testedOn = "2026-12-16";

// Values measured on the public aurora demo. Update only after repeating
// the exports. The sample version is independent of the current download.
export const examples: Record<Locale, Record<Task | "heading", string>> = {
  "ru": {
    "heading": "Проверка на примере",
    "trim": "Отметили в aurora.mp4 отрезок с 00:06,520 до 00:15,120. Выбрали 8,60 с, а в aurora.trim.mp4 получили 8,78 с. При обрезке без перекодирования начало может сместиться к опорному кадру. Проверьте первые кадры результата.",
    "compress": "Для 25-секундного aurora.mp4 размером 15,75 МБ задали лимит 10 МБ. Получили aurora.small.mp4 на 8,45 МБ с видео 1080p и звуком AAC. Если важен предел в мегабайтах, выберите режим «По размеру».",
    "gif": "Отрезок 00:06,520–00:15,120 из aurora.mp4 при 15 кадрах/с и ширине 480 пикселей дал GIF из 129 кадров. Размер файла 1,93 МБ. Чтобы сделать GIF легче, сократите отрезок или снизьте частоту кадров.",
    "mp3": "Из 25 секунд aurora.mp4 получили aurora.audio.mp3 на 602 КБ при 192 кбит/с. Для записи речи попробуйте 128 кбит/с. Видео останется в исходном файле.",
    "transcribe": "Перед русской речью из aurora.mp3 добавили 71,6 секунды тишины. В режиме автоопределения Whisper tiny распознал русский. Если вместо слов получились метки [FOREIGN], откройте исходную запись в версии 1.0.1 или новее и снова создайте TXT.",
    "srt": "Выбрали в aurora.mp4 отрезок 00:02–00:12. В aurora.subs.srt последняя реплика заканчивается на 00:00:10,000. Время в субтитрах отсчитывается от начала фрагмента. Для просмотра с полным видео создайте SRT для всего файла.",
    "dictation": "На Mac поставьте курсор в поле ввода и нажмите правый ⌥ дважды — перед фразой и после неё. Выберите «Печатать» для ввода в поле или «В буфер» для ручной вставки. Кнопка «Начать запись» выводит текст в самом MediaChef."
  },
  "en": {
    "heading": "Worked example",
    "trim": "We selected 00:06.520–00:15.120 in aurora.mp4. The selection lasted 8.60 seconds and aurora.trim.mp4 ran for 8.78 seconds. A lossless cut can start at an earlier keyframe. Check the first frames before sharing.",
    "compress": "We set a 10 MB limit for aurora.mp4, a 25-second, 15.75 MB recording. The output, aurora.small.mp4, was 8.45 MB with 1080p video and AAC audio. Choose the size option when you have an upload limit.",
    "gif": "At 480 px wide and 15 fps, the 00:06.520–00:15.120 selection in aurora.mp4 produced 129 GIF frames and a 1.93 MB file. Shorten the selection or lower the frame rate to reduce the size.",
    "mp3": "At 192 kbps, 25 seconds of aurora.mp4 produced a 602 KB file named aurora.audio.mp3. Try 128 kbps for spoken audio. The original video stays intact.",
    "transcribe": "We added 71.6 seconds of silence before the Russian speech in aurora.mp3. Whisper tiny detected Russian automatically. If an earlier transcript contains only [FOREIGN] markers, reopen the recording in 1.0.1 or later and generate the TXT again.",
    "srt": "For the 00:02–00:12 selection in aurora.mp4, the last cue in aurora.subs.srt ended at 00:00:10,000. Subtitle time starts at the beginning of the clip. Select the whole video if you need subtitles for the original.",
    "dictation": "On a Mac, place the cursor in a text field and press right Option once before speaking and again to finish. Choose typing for direct entry or the clipboard for manual pasting. The record button keeps the text inside MediaChef."
  },
  "es": {
    "heading": "Ejemplo práctico",
    "trim": "En aurora.mp4 seleccionamos de 00:06,520 a 00:15,120. Los 8,60 s elegidos dieron 8,78 s en aurora.trim.mp4. Sin recodificar, el corte puede adelantarse al fotograma clave anterior. Revisa el inicio.",
    "compress": "Fijamos un límite de 10 MB para aurora.mp4, un vídeo de 25 s y 15,75 MB. El archivo aurora.small.mp4 ocupó 8,45 MB con vídeo 1080p y audio AAC. Elige el modo por tamaño si tienes un límite de carga.",
    "gif": "Con 480 px de ancho y 15 fps, el tramo 00:06,520–00:15,120 de aurora.mp4 generó un GIF de 129 fotogramas y 1,93 MB. Para aligerarlo, acorta el tramo o reduce los fps.",
    "mp3": "Al extraer los 25 s de aurora.mp4 a 192 kbps, obtuvimos aurora.audio.mp3 de 602 KB. Para voz, prueba 128 kbps. El vídeo original se conserva.",
    "transcribe": "Añadimos 71,6 s de silencio antes de la voz en ruso de aurora.mp3. Whisper tiny detectó el ruso automáticamente. Si solo ves etiquetas [FOREIGN], abre el original con la versión 1.0.1 o posterior y vuelve a generar el TXT.",
    "srt": "En el tramo 00:02–00:12 de aurora.mp4, el último subtítulo de aurora.subs.srt termina en 00:00:10,000. El tiempo empieza al inicio del clip. Selecciona el vídeo completo para subtitular el original.",
    "dictation": "En Mac, coloca el cursor en el campo y pulsa Opción derecha antes y después de hablar. Puedes escribir directamente o copiar al portapapeles. El botón de grabación deja el texto en MediaChef."
  },
  "pt": {
    "heading": "Exemplo prático",
    "trim": "Em aurora.mp4 selecionamos 00:06,520–00:15,120. Os 8,60 s selecionados geraram 8,78 s em aurora.trim.mp4. Sem recodificar, o corte pode começar no quadro-chave anterior. Confira o início.",
    "compress": "Definimos 10 MB como limite para aurora.mp4, um vídeo de 25 s e 15,75 MB. O arquivo aurora.small.mp4 ficou com 8,45 MB, vídeo 1080p e áudio AAC. Escolha o modo por tamanho quando houver limite de envio.",
    "gif": "Com largura de 480 px e 15 fps, o trecho 00:06,520–00:15,120 de aurora.mp4 gerou um GIF de 129 quadros e 1,93 MB. Reduza a duração ou a taxa de quadros para diminuir o arquivo.",
    "mp3": "Os 25 s de aurora.mp4 a 192 kbps geraram aurora.audio.mp3 de 602 KB. Para voz, experimente 128 kbps. O vídeo original é preservado.",
    "transcribe": "Adicionamos 71,6 s de silêncio antes da fala em russo em aurora.mp3. O Whisper tiny detectou o russo automaticamente. Se só aparecerem marcas [FOREIGN], abra a gravação original na versão 1.0.1 ou posterior e gere o TXT novamente.",
    "srt": "No trecho 00:02–00:12 de aurora.mp4, a última legenda de aurora.subs.srt terminou em 00:00:10,000. O tempo começa no início do trecho. Selecione o vídeo inteiro para legendar o original.",
    "dictation": "No Mac, posicione o cursor e pressione Option direito antes e depois de falar. Escolha digitar no campo ou copiar para a área de transferência. O botão de gravação mantém o texto no MediaChef."
  },
  "fr": {
    "heading": "Exemple pratique",
    "trim": "Dans aurora.mp4, nous avons sélectionné 00:06,520–00:15,120. Les 8,60 s donnent 8,78 s dans aurora.trim.mp4. Sans réencodage, la coupe peut commencer à l’image clé précédente. Vérifiez le début.",
    "compress": "Pour aurora.mp4, une vidéo de 25 s et 15,75 Mo, nous avons fixé une limite de 10 Mo. Le fichier aurora.small.mp4 pèse 8,45 Mo en 1080p avec son AAC. Choisissez le mode par taille si l’envoi est limité.",
    "gif": "À 480 px de large et 15 images/s, l’extrait 00:06,520–00:15,120 de aurora.mp4 donne un GIF de 129 images et 1,93 Mo. Raccourcissez l’extrait ou réduisez la cadence pour alléger le fichier.",
    "mp3": "Les 25 s de aurora.mp4 à 192 kbit/s donnent aurora.audio.mp3 de 602 Ko. Pour la parole, essayez 128 kbit/s. La vidéo d’origine reste intacte.",
    "transcribe": "Nous avons ajouté 71,6 s de silence avant la voix russe dans aurora.mp3. Whisper tiny a reconnu le russe automatiquement. Si vous obtenez uniquement des balises [FOREIGN], rouvrez la source dans la version 1.0.1 ou ultérieure et recréez le TXT.",
    "srt": "Pour l’extrait 00:02–00:12 de aurora.mp4, le dernier sous-titre de aurora.subs.srt se termine à 00:00:10,000. Les temps partent du début de l’extrait. Sélectionnez la vidéo entière pour sous-titrer l’original.",
    "dictation": "Sur Mac, placez le curseur dans le champ et appuyez sur Option droite avant et après la dictée. Choisissez la saisie directe ou le presse-papiers. Le bouton d’enregistrement laisse le texte dans MediaChef."
  },
  "de": {
    "heading": "Praxisbeispiel",
    "trim": "In aurora.mp4 haben wir 00:06,520–00:15,120 ausgewählt. Aus den gewählten 8,60 s wurden in aurora.trim.mp4 8,78 s. Ohne Neukodierung kann der Schnitt am vorherigen Schlüsselbild beginnen. Prüfe den Anfang.",
    "compress": "Für aurora.mp4 mit 25 s und 15,75 MB haben wir 10 MB als Grenze gesetzt. aurora.small.mp4 war 8,45 MB groß, mit 1080p-Video und AAC-Ton. Wähle bei einem Upload-Limit die Zielgröße.",
    "gif": "Bei 480 px Breite und 15 Bildern/s ergab der Abschnitt 00:06,520–00:15,120 aus aurora.mp4 ein GIF mit 129 Bildern und 1,93 MB. Verkürze den Ausschnitt oder senke die Bildrate für eine kleinere Datei.",
    "mp3": "25 Sekunden aus aurora.mp4 mit 192 kbit/s ergaben die 602 KB große Datei aurora.audio.mp3. Probiere für Sprache 128 kbit/s. Das Originalvideo bleibt erhalten.",
    "transcribe": "Wir haben der russischen Sprachaufnahme aurora.mp3 71,6 s Stille vorangestellt. Whisper tiny erkannte Russisch automatisch. Enthält dein TXT nur [FOREIGN], öffne das Original mit Version 1.0.1 oder neuer und erstelle das TXT erneut.",
    "srt": "Für 00:02–00:12 aus aurora.mp4 endet der letzte Untertitel in aurora.subs.srt bei 00:00:10,000. Die Zeiten laufen ab Beginn des Ausschnitts. Für das Original wähle das gesamte Video.",
    "dictation": "Auf dem Mac setzt du den Cursor ins Textfeld und drückst vor und nach dem Sprechen die rechte Wahltaste. Wähle direkte Eingabe oder Zwischenablage. Mit der Aufnahmetaste bleibt der Text in MediaChef."
  },
  "pl": {
    "heading": "Przykład",
    "trim": "W pliku aurora.mp4 zaznaczyliśmy odcinek 00:06,520–00:15,120. Z 8,60 s powstało 8,78 s w aurora.trim.mp4. Bez ponownego kodowania cięcie może zacząć się od wcześniejszej klatki kluczowej. Sprawdź początek.",
    "compress": "Dla aurora.mp4 o długości 25 s i rozmiarze 15,75 MB ustawiliśmy limit 10 MB. Plik aurora.small.mp4 ma 8,45 MB, obraz 1080p i dźwięk AAC. Wybierz rozmiar docelowy, gdy obowiązuje limit wysyłania.",
    "gif": "Przy szerokości 480 px i 15 kl./s odcinek 00:06,520–00:15,120 z aurora.mp4 dał GIF o 129 klatkach i rozmiarze 1,93 MB. Aby zmniejszyć plik, skróć klip lub zmniejsz liczbę klatek na sekundę.",
    "mp3": "Z 25 s aurora.mp4 przy 192 kb/s powstał plik aurora.audio.mp3 o rozmiarze 602 KB. Dla mowy wypróbuj 128 kb/s. Oryginał pozostaje bez zmian.",
    "transcribe": "Dodaliśmy 71,6 s ciszy przed rosyjską wypowiedzią w aurora.mp3. Whisper tiny automatycznie rozpoznał język rosyjski. Jeśli widać tylko znaczniki [FOREIGN], otwórz oryginał w wersji 1.0.1 lub nowszej i ponownie utwórz TXT.",
    "srt": "Dla odcinka 00:02–00:12 z aurora.mp4 ostatni napis w aurora.subs.srt kończy się w 00:00:10,000. Czas liczy się od początku klipu. Do oryginału wybierz cały film.",
    "dictation": "Na Macu ustaw kursor w polu i naciśnij prawy Option przed i po wypowiedzi. Wybierz wpisywanie w polu lub schowek. Przycisk nagrywania pozostawia tekst w MediaChef."
  },
  "it": {
    "heading": "Esempio pratico",
    "trim": "In aurora.mp4 abbiamo selezionato 00:06,520–00:15,120. Gli 8,60 s selezionati diventano 8,78 s in aurora.trim.mp4. Senza ricodifica, il taglio può partire dal fotogramma chiave precedente. Controlla l’inizio.",
    "compress": "Per aurora.mp4, un video di 25 s e 15,75 MB, abbiamo impostato il limite a 10 MB. aurora.small.mp4 pesa 8,45 MB con video 1080p e audio AAC. Scegli la dimensione di destinazione se hai un limite di caricamento.",
    "gif": "Con una larghezza di 480 px e 15 fps, il tratto 00:06,520–00:15,120 di aurora.mp4 ha prodotto una GIF di 129 fotogrammi e 1,93 MB. Riduci la durata o gli fps per alleggerire il file.",
    "mp3": "I 25 s di aurora.mp4 a 192 kbps hanno generato aurora.audio.mp3 da 602 KB. Per la voce prova 128 kbps. Il video originale resta intatto.",
    "transcribe": "Abbiamo aggiunto 71,6 s di silenzio prima della voce russa in aurora.mp3. Whisper tiny ha riconosciuto automaticamente il russo. Se trovi solo marcatori [FOREIGN], apri l’originale nella versione 1.0.1 o successiva e genera di nuovo il TXT.",
    "srt": "Per il tratto 00:02–00:12 di aurora.mp4, l’ultimo sottotitolo di aurora.subs.srt termina a 00:00:10,000. I tempi partono dall’inizio del tratto. Per sottotitolare l’originale seleziona l’intero video.",
    "dictation": "Sul Mac posiziona il cursore nel campo e premi Opzione destro prima e dopo aver parlato. Scegli tra inserimento diretto e appunti. Il pulsante di registrazione lascia il testo in MediaChef."
  },
  "zh": {
    "heading": "实测示例",
    "trim": "在 aurora.mp4 中选择 00:06.520–00:15.120，共 8.60 秒。输出的 aurora.trim.mp4 时长为 8.78 秒。无损剪切可能从前一个关键帧开始，请检查片头。",
    "compress": "将 25 秒、15.75 MB 的 aurora.mp4 的目标大小设为 10 MB。输出的 aurora.small.mp4 为 8.45 MB，视频为 1080p，音频为 AAC。上传有大小限制时，请选择按大小压缩。",
    "gif": "从 aurora.mp4 选取 00:06.520–00:15.120，宽度设为 480 像素，帧率为 15 fps。导出的 GIF 共 129 帧，大小为 1.93 MB。缩短片段或降低帧率可减小文件。",
    "mp3": "将 25 秒的 aurora.mp4 以 192 kbps 导出为 aurora.audio.mp3，文件大小为 602 KB。语音录音可试用 128 kbps。原视频保持不变。",
    "transcribe": "在 aurora.mp3 的俄语语音前加上 71.6 秒静音，Whisper tiny 仍能自动识别俄语。如果旧版结果只有 [FOREIGN] 标记，用 1.0.1 或更新版本重新打开原录音并生成 TXT。",
    "srt": "从 aurora.mp4 选取 00:02–00:12，生成的 aurora.subs.srt 最后一条字幕在 00:00:10,000 结束。时间从片段起点开始计算。要给原视频加字幕，请选择整个视频。",
    "dictation": "在 Mac 上把光标放到输入框中，按一次右侧 Option 开始说话，再按一次结束。可选择直接输入或复制到剪贴板。使用录音按钮时，文字保留在 MediaChef 内。"
  },
  "ar": {
    "heading": "مثال عملي",
    "trim": "اخترنا المقطع 00:06.520–00:15.120 من aurora.mp4. كانت مدة التحديد 8.60 ثوانٍ وأصبحت 8.78 ثوانٍ في aurora.trim.mp4. قد يبدأ القص دون إعادة ترميز عند الإطار الرئيسي السابق. راجع بداية المقطع.",
    "compress": "حدّدنا 10 ميغابايت سقفًا لملف aurora.mp4 ومدته 25 ثانية وحجمه 15.75 ميغابايت. بلغ حجم aurora.small.mp4 نحو 8.45 ميغابايت مع فيديو 1080p وصوت AAC. اختر الضغط حسب الحجم عند وجود حد للرفع.",
    "gif": "حوّلنا المقطع 00:06.520–00:15.120 من aurora.mp4 بعرض 480 بكسل ومعدل 15 إطارًا في الثانية إلى GIF من 129 إطارًا بحجم 1.93 ميغابايت. قلّل مدة المقطع أو معدل الإطارات لتصغير الملف.",
    "mp3": "أنتجت 25 ثانية من aurora.mp4 بمعدل 192 كيلوبت في الثانية ملف aurora.audio.mp3 بحجم 602 كيلوبايت. جرّب 128 كيلوبت في الثانية للكلام. يبقى الفيديو الأصلي كما هو.",
    "transcribe": "أضفنا 71.6 ثانية من الصمت قبل الكلام بالروسية في aurora.mp3. تعرّف Whisper tiny على الروسية تلقائيًا. إذا ظهر فقط [FOREIGN] فافتح التسجيل الأصلي بالإصدار 1.0.1 أو أحدث وأعد إنشاء ملف TXT.",
    "srt": "للمقطع 00:02–00:12 من aurora.mp4 انتهى آخر سطر في aurora.subs.srt عند 00:00:10,000. يبدأ التوقيت من بداية المقطع. اختر الفيديو كاملًا إذا أردت ترجمة للأصل.",
    "dictation": "على Mac ضع المؤشر في الحقل واضغط على Option الأيمن قبل الكلام وبعده. اختر الكتابة المباشرة أو النسخ إلى الحافظة. عند استخدام زر التسجيل يبقى النص داخل MediaChef."
  }
};
