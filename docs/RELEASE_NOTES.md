**MediaChef 0.8.8 — исправление субтитров на Windows**

На некоторых компьютерах Windows блокировала запуск Whisper с ошибкой 4551. Из-за этого прерывалось создание SRT, даже когда MediaChef уже извлёк звук из видео. Теперь распознавание речи на Windows работает внутри MediaChef. Это изменение касается также расшифровки, перевода речи и диктовки. Уже скачанные модели можно использовать сразу.

Если Windows блокирует другой компонент, MediaChef объяснит причину на языке интерфейса. Технические подробности по-прежнему доступны в журнале задачи.

На macOS после обновления может понадобиться заново разрешить универсальный доступ и доступ к микрофону для диктовки.

---

**MediaChef 0.8.8 — Windows subtitle fix**

Windows App Control could block Whisper with error 4551 after MediaChef extracted the audio from a video. Speech recognition now runs inside MediaChef on Windows. This covers subtitles, transcription, speech translation and dictation. Your downloaded models are ready to use.

If Windows blocks another media tool, the job now explains the policy restriction in your language. You can expand the error to see the original log.

On macOS, dictation may ask for Accessibility and microphone permissions again after the update.
