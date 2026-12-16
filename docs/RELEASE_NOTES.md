**MediaChef 1.0.1**

- Если встреча начинается с долгой тишины, MediaChef определяет язык после паузы. Запись без звука и расшифровка из одних служебных меток больше не получают статус «Готово».
- В SRT и WebVTT последняя реплика заканчивается в пределах записи или выбранного фрагмента. Если Whisper поместил последние слова за границу, они остаются в предыдущей реплике.

Чтобы исправить ранее созданный TXT или файл субтитров, откройте исходную запись и запустите обработку заново.

---

**MediaChef 1.0.1**

- MediaChef now detects the language after a long silent opening. Silent recordings and transcripts containing only non-speech markers no longer appear as completed jobs.
- SRT and WebVTT captions now end within the recording or selected clip. Words placed beyond the end by Whisper are kept in the preceding cue.

To correct an existing transcript or subtitle file, open the original recording and run the task again.
