# Gym Engine

Личный дневник тренировок (пятидневный сплит Push · Pull · Legs · Upper · Lower).
Статическое PWA-приложение для GitHub Pages: все данные хранятся на устройстве
(localStorage), резервная копия — кнопки «Экспорт» и «Импорт».

## Публикация обновлений

```
node scripts/bump-version.mjs
git add -A
git commit -m "Обновление"
git push
```

`bump-version.mjs` меняет версию офлайн-кэша в `sw.js`, чтобы телефон сразу
получил новую версию. GitHub Pages обновляется примерно за минуту после push.

## Локальный просмотр

```
python -m http.server 8080
```

и открыть http://localhost:8080/
