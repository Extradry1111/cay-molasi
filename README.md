# Çay molası

Турецкий за чаем: 7-10 минут в день, продвинутый уровень. 30 уроков, 210 слов и выражений, озвучка, повторение, ежедневное напоминание.

## Запуск на Vercel
1. Import этого репозитория, ничего не менять, Deploy.
2. Storage, Upstash for Redis, подключить базу к проекту (можно ту же, что у другого приложения, записи лежат с приставкой `cay:`).
3. Deployments, Redeploy. Ключи для уведомлений создадутся сами.

## Добавить уроки
Тексты в `content/*.txt`. Потом `python3 tools/build.py` и `python3 tools/audio.py` (нужен `piper-tts` и голоса `tr_TR-fettah-medium`, `tr_TR-fahrettin-medium`, лицензия CC0).
После изменений в `public` поднять номер `V` в `public/sw.js`.
