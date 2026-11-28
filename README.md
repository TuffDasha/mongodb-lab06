# Лабораторна робота №6: Робота з СУБД MongoDB

Предметна область: бібліотека (база `library`, колекції `books`, `authors`, `users`).

**Автор:** Матяш Дарія Сергіївна
**Група:** ІПЗ-31
**Рівень виконання:** 3
**Звіт:** [docs/report_lab06.md](docs/report_lab06.md)

## Що реалізовано

- **Рівень 1:** база `library` з трьома колекціями по 10 документів, CRUD-операції, три індекси та порівняння швидкості запитів
- **Рівень 2:** складні запити (`$and`, `$or`, `$in`, `$regex`), агрегаційні pipeline, складені та текстовий індекси, `$lookup`, представлення
- **Рівень 3:** валідація JSON Schema, геопросторові та TTL-індекси, версіонування документів, пошук українською, реплікація (3 вузли), автоматичне резервне копіювання `mongodump`, порівняльний аналіз з реляційним підходом

## Структура репозиторію

```
lab6/
├── README.md
├── .gitignore
├── docs/
│   ├── report_lab06.md
│   └── screenshots/          # скріншоти до звіту
└── scripts/
    ├── 01_seed.js
    ├── 02_crud.js
    ├── 03_indexes.js
    ├── 04_queries.js
    ├── 05_aggregations.js
    ├── 06_compound_text_index.js
    ├── 07_lookup_view.js
    ├── 08_validation.js
    ├── 09_geo_ttl.js
    ├── 10_versioning.js
    ├── 11_ukrainian_search.js
    ├── 12_replication.md
    └── backup.ps1
```

## Вимоги

- MongoDB Community Server (використано 9.0.8)
- MongoDB Shell (`mongosh`)
- MongoDB Database Tools (`mongodump`, `mongorestore`)
- MongoDB Compass (за бажанням)

Сервер має працювати на `localhost:27017` (без автентифікації).

## Запуск

Скрипти запускаються з кореня репозиторію по порядку:

```powershell
mongosh --quiet --file scripts/01_seed.js
mongosh --quiet --file scripts/02_crud.js
mongosh --quiet --file scripts/03_indexes.js
mongosh --quiet --file scripts/04_queries.js
mongosh --quiet --file scripts/05_aggregations.js
mongosh --quiet --file scripts/06_compound_text_index.js
mongosh --quiet --file scripts/07_lookup_view.js
mongosh --quiet --file scripts/08_validation.js
mongosh --quiet --file scripts/09_geo_ttl.js
mongosh --quiet --file scripts/10_versioning.js
mongosh --quiet --file scripts/11_ukrainian_search.js
```

Примітки:

- `01_seed.js` видаляє та створює заново базу `library`, тому його можна запускати повторно.
- `06_compound_text_index.js` використовує колекцію `books_perf`, яку створює `03_indexes.js`.
- `09_geo_ttl.js` працює близько 80 секунд (очікування фонового процесу TTL).
- `11_ukrainian_search.js` використовує текстовий індекс із `06_compound_text_index.js` для порівняння з `$text`.

## Резервне копіювання

```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
```

Копії створюються в папці `backup/` (вона в `.gitignore`). Відновлення в окрему базу:

```powershell
mongorestore --nsFrom "library.*" --nsTo "library_restored.*" backup\library_<дата>_<час>
```

## Реплікація

Опис налаштування набору реплік із трьох вузлів (порти 27018-27020) наведено в розділі 14 звіту.
