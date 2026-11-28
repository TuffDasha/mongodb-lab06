# Звіт з лабораторної роботи №6

## Загальна інформація
- ПІБ студента: Матяш Дарія Сергіївна
- Група: ІПЗ-31
- Тема: Робота з СУБД MongoDB та реалізація операцій
- Предметна область: бібліотека (база `library`, колекції `books`, `authors`, `users`)
- Рівень виконання: 3
- Репозиторій: https://github.com/TuffDasha/mongodb-lab06.git

Усі скрипти лежать у папці [`scripts/`](../scripts/). У звіті наведено ключові фрагменти та результати, повний код можна переглянути у відповідних файлах.

| Файл | Зміст | Рівень |
|---|---|---|
| `01_seed.js` | створення бази та наповнення колекцій | 1 |
| `02_crud.js` | CRUD-операції | 1 |
| `03_indexes.js` | три індекси, порівняння швидкості | 1 |
| `04_queries.js` | складні запити (`$and`, `$or`, `$in`, `$regex` та ін.) | 2 |
| `05_aggregations.js` | агрегаційні pipeline | 2 |
| `06_compound_text_index.js` | складені індекси, текстовий пошук | 2 |
| `07_lookup_view.js` | `$lookup`, представлення | 2 |
| `08_validation.js` | валідація схеми (JSON Schema) | 3 |
| `09_geo_ttl.js` | геопросторові та TTL-індекси | 3 |
| `10_versioning.js` | версіонування документів | 3 |
| `11_ukrainian_search.js` | пошук українською з урахуванням словоформ | 3 |
| `backup.ps1` | автоматичне резервне копіювання `mongodump` | 3 |

---

## 1. Встановлення та підключення

Встановлено MongoDB Community Server 9.0.8 (служба Windows), MongoDB Shell (`mongosh` 2.14.3), MongoDB Database Tools (`mongodump` 100.20.1) та MongoDB Compass. Для роботи з командами `mongod` додано шлях `C:\Program Files\MongoDB\Server\9.0\bin` у змінну середовища `PATH`.

![Версії встановлених програм](docs/screenshots/lab06_01_versions.png)

Підключення через `mongosh` (перевірка командою `ping`) та Compass:

![Підключення mongosh](docs/screenshots/lab06_02_mongosh_connect.png)
![Підключення Compass](docs/screenshots/lab06_03_compass.png)

---

## 2. База даних та колекції (рівень 1)

Створено базу `library` з колекціями `books`, `authors`, `users` по 10 документів кожна (скрипт `01_seed.js`). Структури документів різні:

- **вкладені документи:** `authors.birth_place` (`village`, `region`), `books.publisher` (`name`, `city`), `users.contacts` (`phone`, `city`);
- **масиви рядків:** `books.genres`, `authors.awards`, `users.borrowed_books`;
- **масиви документів:** `books.ratings` (`user`, `score`, `date`);
- **зв'язок між колекціями:** `books.author_id` посилається на `authors._id`.

Приклад документа колекції `books`:

```javascript
{
  title: "Кобзар", author: "Тарас Шевченко", author_id: ObjectId("..."),
  publication_year: 1840, pages: 238, isbn: "978-966-03-4421-6",
  genres: ["поезія", "романтизм"], available: true,
  publisher: { name: "Просвіта", city: "Київ" },
  ratings: [ { user: "ivan_petrov", score: 5, date: ISODate("2024-03-15") } ]
}
```

![Виконання скрипта наповнення](docs/screenshots/lab06_04_seed.png)
![Колекції бази library](docs/screenshots/lab06_05_collections.png)
![База library у Compass](docs/screenshots/lab06_06_compass_library.png)

---

## 3. CRUD-операції (рівень 1)

Скрипт `02_crud.js` виконує всі операції та наприкінці повертає дані в початковий стан.

**Create.** `insertOne` (автор і книга), `insertMany` (дві тимчасові книги).

![Create]docs/(screenshots/lab06_07_crud_create.png)

**Read.** Пошук за рівністю, порівнянням (`$gt`, `$lte`), у масиві (`genres: "поезія"`), логічні оператори `$or` та `$and`, регулярний вираз, проєкція, сортування з `limit`, `findOne` з вкладеним документом.

![Read, частина 1](docs/screenshots/lab06_08_crud_read_1.png)
![Read, частина 2](docs/screenshots/lab06_08_crud_read_2.png)
![Read, частина 3](docs/screenshots/lab06_08_crud_read_3.png)
![Read, частина 4](docs/screenshots/lab06_08_crud_read_4.png)
![Read, частина 5](docs/screenshots/lab06_08_crud_read_5.png)

**Update.** `$set`, `$push` (додавання рейтингу в масив), `$inc`, `$unset`, `updateMany` для кількох документів, `replaceOne` (повна заміна документа).

![Update, частина 1](docs/screenshots/lab06_09_crud_update_1.png)
![Update, частина 2](docs/screenshots/lab06_09_crud_update_2.png)
![Update, частина 3](docs/screenshots/lab06_09_crud_update_3.png)

**Delete.** `deleteOne`, `deleteMany` за умовою (видалено лише тимчасові документи з позначкою `temp: true`, основні дані не зачеплено).

![Delete](docs/screenshots/lab06_10_crud_delete.png)

Різниця між `updateOne` і `replaceOne`: перший змінює вказані поля, другий замінює весь документ (крім `_id`), тому поля, яких немає в новому документі, втрачаються.

---

## 4. Індекси та порівняння продуктивності (рівень 1)

На 10 документах різниця в часі непомітна, тому для порівняння створено окрему колекцію `books_perf` із 200 000 документів. Запити виконувалися з `explain("executionStats")` до та після створення індексів (скрипт `03_indexes.js`).

Створені індекси:

```javascript
db.books_perf.createIndex({ title: 1 });                                  // простий
db.books_perf.createIndex({ author: 1, publication_year: -1 });           // складений
db.books_perf.createIndex({ isbn: 1 }, { unique: true });                 // унікальний
```

| Запит | Індекс | До | Після | Переглянуто документів |
|---|---|---|---|---|
| Q1: пошук за назвою | `title_1` | 488 мс, `COLLSCAN` | 0 мс, `IXSCAN` | 200 000 → 1 |
| Q2: автор + рік із сортуванням за роком | `author_1_publication_year_-1` | 372 мс, `COLLSCAN` | 78 мс, `IXSCAN` | 200 000 → 11 111 |
| Q3: пошук за ISBN | `isbn_1` (унікальний) | 489 мс, `COLLSCAN` | 0 мс, `IXSCAN` | 200 000 → 1 |

![Запити до створення індексів](docs/screenshots/lab06_11_index_before.png)
![Створення індексів](docs/screenshots/lab06_12_index_create.png)
![Запити після створення індексів](docs/screenshots/lab06_13_index_after.png)
![Порівняльна таблиця](docs/screenshots/lab06_14_index_compare.png)

Ті самі індекси створено й на основній колекції `books`:

![Індекси колекції books, частина 1](docs/screenshots/lab06_15_books_indexes_1.png)
![Індекси колекції books, частина 2](docs/screenshots/lab06_15_books_indexes_2.png)

**Висновки.** Без індексу MongoDB переглядає всю колекцію (`COLLSCAN`), з індексом використовує `IXSCAN`. У запитах Q1 і Q3 результат один документ, тому виграш максимальний. У Q2 запит повертає 11 111 документів (кожен десятий автор), тому виграш менший (≈ 79 %), але індекс віддає їх уже відсортованими за роком і окреме сортування не потрібне. Унікальний індекс на `isbn` ще й забороняє дублікати.

---

## 5. Складні запити (рівень 2)

Скрипт `04_queries.js` містить 12 запитів: `$and`, `$or`, `$in`, `$nin`, `$regex`, `$all`, `$size`, `$elemMatch`, пошук за вкладеними полями та комбінації цих операторів. Приклад:

```javascript
db.books.find({
  $and: [
    { $or: [ { available: true }, { pages: { $lt: 100 } } ] },
    { genres: { $in: ["повість", "новела"] } },
    { title: { $regex: /а/i } }
  ]
});
```

![Складні запити 1](docs/screenshots/lab06_16_queries_1.png)
![Складні запити 2](docs/screenshots/lab06_16_queries_2.png)
![Складні запити 3](docs/screenshots/lab06_16_queries_3.png)
![Складні запити 4](docs/screenshots/lab06_16_queries_4.png)
![Складні запити 5](docs/screenshots/lab06_16_queries_5.png)
![Складні запити 6](docs/screenshots/lab06_16_queries_6.png)
![Складні запити 7](docs/screenshots/lab06_16_queries_7.png)
![Складні запити 8](docs/screenshots/lab06_16_queries_8.png)

`$elemMatch` вимагає, щоб один і той самий елемент масиву задовольняв усі умови одночасно, а `$all` вимагає наявності всіх перелічених значень.

---

## 6. Агрегаційні запити (рівень 2)

Скрипт `05_aggregations.js` містить 8 pipeline: кількість книг за жанрами (`$unwind`, `$group`, `$sort`), середня кількість сторінок за автором (`$avg`), статистика за століттями (`$project`, `$addToSet`), розподіл за наявністю, середній рейтинг книг, розподіл за обсягом (`$bucket`), топ користувачів за кількістю взятих книг (`$size`), користувачі за містами. Приклад:

```javascript
db.books.aggregate([
  { $unwind: "$genres" },
  { $group: { _id: "$genres", count: { $sum: 1 } } },
  { $sort: { count: -1, _id: 1 } }
]);
```

![Агрегації 1](docs/screenshots/lab06_17_aggregations_1.png)
![Агрегації 2](docs/screenshots/lab06_17_aggregations_2.png)
![Агрегації 3](docs/screenshots/lab06_17_aggregations_3.png)
![Агрегації 4](docs/screenshots/lab06_17_aggregations_4.png)
![Агрегації 5](docs/screenshots/lab06_17_aggregations_5.png)
![Агрегації 6](docs/screenshots/lab06_17_aggregations_6.png)
![Агрегації 7](docs/screenshots/lab06_17_aggregations_7.png)

Pipeline виконується послідовно: кожен етап отримує результат попереднього. `$unwind` розгортає масив у окремі документи, `$group` відповідає `GROUP BY` в SQL.

---

## 7. Складені та текстові індекси (рівень 2)

### 7.1. Складений індекс

Запит із рівністю за двома полями та сортуванням виконувався на колекції `books_perf` до і після створення індексу:

```javascript
db.books_perf.find({ available: false, publication_year: 1950 }).sort({ pages: -1 });
db.books_perf.createIndex({ available: 1, publication_year: 1, pages: -1 });
```

| Етап | Тип | Сортування в пам'яті | Переглянуто документів | Повернуто | Час |
|---|---|---|---|---|---|
| до | `COLLSCAN` | так | 200 000 | 889 | 695 мс |
| після | `IXSCAN` | ні | 889 | 889 | 4 мс |

![Складений індекс](docs/screenshots/lab06_18_compound_index_1.png)

Порядок полів у складеному індексі важливий: спочатку поля з умовою рівності (`available`, `publication_year`), потім поле сортування (`pages`). Тоді індекс сам віддає документи у потрібному порядку, і етап `SORT` не потрібен. Також створено складені індекси `genres + publication_year`, `available + publication_year` для `books` і `status + contacts.city` для `users`.

### 7.2. Текстовий індекс

```javascript
db.books.createIndex(
  { title: "text", description: "text" },
  { default_language: "none", weights: { title: 5, description: 1 } }
);
db.books.find({ $text: { $search: "кохання" } });
db.books.find({ $text: { $search: "\"кохання в Карпатах\"" } });   // точна фраза
db.books.find({ $text: { $search: "повість -кохання" } });         // виключення слова
db.books.find({ $text: { $search: "повість кохання" } },
              { score: { $meta: "textScore" } }).sort({ score: { $meta: "textScore" } });
```

Пошук слова «кохання» знаходить книги Intermezzo, Маруся, Тіні забутих предків. Параметр `weights` робить збіг у назві важливішим за збіг в описі, а `textScore` задає релевантність.

![Текстовий пошук, частина 1](docs/screenshots/lab06_19_text_search_1.png)
![Текстовий пошук, частина 2](docs/screenshots/lab06_19_text_search_2.png)

У колекції може бути лише один текстовий індекс.

---

## 8. Об'єднання колекцій `$lookup` (рівень 2)

`$lookup` є аналогом `LEFT JOIN`: до кожного документа додається масив знайдених документів іншої колекції.

```javascript
db.books.aggregate([
  { $lookup: { from: "authors", localField: "author_id", foreignField: "_id", as: "author_details" } },
  { $unwind: "$author_details" },
  { $project: { _id: 0, title: 1, author: "$author_details.name",
                region: "$author_details.birth_place.region" } }
]);
```

У скрипті `07_lookup_view.js` чотири приклади: книги з даними авторів, автори з кількістю їхніх книг, користувачі з даними взятих книг (зв'язок масиву `borrowed_books` з полем `title`), `$lookup` з вкладеним pipeline і змінною `let`.

![Lookup 1](docs/screenshots/lab06_20_lookup_1.png)
![Lookup 2, частина 1](docs/screenshots/lab06_20_lookup_2_1.png)
![Lookup 2, частина 2](docs/screenshots/lab06_20_lookup_2_2.png)
![Lookup 3](docs/screenshots/lab06_20_lookup_3.png)
![Lookup 4, частина 1](docs/screenshots/lab06_20_lookup_4_1.png)
![Lookup 4, частина 2](docs/screenshots/lab06_20_lookup_4_2.png)

---

## 9. Представлення (рівень 2)

Створено три представлення. Вони не зберігають дані, а виконують pipeline щоразу при зверненні, і доступні лише для читання.

```javascript
db.createView("available_books", "books", [
  { $match: { available: true } },
  { $project: { title: 1, author: 1, publication_year: 1, pages: 1, genres: 1, _id: 0 } }
]);
db.createView("books_with_authors", "books", [ /* $lookup + $unwind + $project */ ]);
db.createView("author_stats", "books", [ /* $group за автором: кількість, середні сторінки, перший і останній рік */ ]);
```

![Створені представлення](docs/screenshots/lab06_21_views_list.png)

---

## 10. Валідація схеми JSON Schema (рівень 3)

Для колекцій `books` і `users` додано правила `$jsonSchema` через `collMod` з параметрами `validationLevel: "strict"` і `validationAction: "error"` (скрипт `08_validation.js`). Правила для `books`: обов'язкові поля `title`, `author`, `publication_year`, `available`; рік цілим числом від 1000 до 2100; кількість сторінок від 1 до 10 000; ISBN за шаблоном; жанри лише рядками; оцінка в рейтингу від 1 до 5. Для `users`: формат email та допустимі значення `status` (`active`, `suspended`, `inactive`).

Існуючі 10 книг і 10 користувачів схемі відповідають (лічильники невідповідних документів дорівнюють 0). Результати тестових вставок:

| № | Тест | Результат |
|---|---|---|
| 1 | рік 3000 | відхилено, код 121 |
| 2 | немає поля `title` | відхилено, код 121 |
| 3 | від'ємна кількість сторінок | відхилено, код 121 |
| 4 | некоректний ISBN | відхилено, код 121 |
| 5 | рік рядком замість числа | відхилено, код 121 |
| 6 | число серед жанрів | відхилено, код 121 |
| 7 | оцінка 9 | відхилено, код 121 |
| 8 | коректний документ | вставлено |
| 9 | некоректний email користувача | відхилено, код 121 |
| 10 | невідомий статус користувача | відхилено, код 121 |

![Валідація, тести](docs/screenshots/lab06_22_validation_1.png)
![Схема валідації в Compass](docs/screenshots/lab06_22_validation_compass.png)

Код 121 означає `DocumentValidationFailure`.

---

## 11. Геопросторові та TTL-індекси (рівень 3)

### 11.1. Геопросторові індекси

Місця народження авторів і координати п'яти бібліотек збережено у форматі GeoJSON (`[довгота, широта]`) та проіндексовано типом `2dsphere`:

```javascript
db.authors.createIndex({ "birth_place.location": "2dsphere" });
db.libraries.createIndex({ location: "2dsphere" });
```

Виконано чотири геозапити: відстані від Одеси до бібліотек (`$geoNear`), бібліотеки в радіусі 450 км від Києва (`$near`), місця народження авторів у радіусі 150 км від Львова (`$geoWithin`), п'ять місць народження, найближчих до Києва.

![Геозапити, частина 1](docs/screenshots/lab06_23_geo_1.png)
![Геозапити, частина 2](docs/screenshots/lab06_23_geo_2.png)

### 11.2. TTL-індекс

```javascript
db.sessions.createIndex({ created_at: 1 }, { expireAfterSeconds: 60 });
```

У колекцію вставлено 4 записи: два старших за 2 години та два свіжих. Після очікування (фоновий процес TTL запускається раз на хвилину) лишилося 2 свіжі записи, старі видалено автоматично.

![TTL, до очікування](docs/screenshots/lab06_24_ttl_1.png)
![TTL, після очікування](docs/screenshots/lab06_24_ttl_2.png)

---

## 12. Версіонування документів (рівень 3)

Перед кожною зміною книги її поточний стан зберігається як знімок у колекції `books_history`, а в самій книзі збільшується поле `version` (скрипт `10_versioning.js`):

```javascript
function updateVersioned(filter, changes, user) {
  const cur = lib.books.findOne(filter);
  lib.books_history.insertOne({ book_id: cur._id, version: cur.version, snapshot: cur,
    changed_fields: Object.keys(changes), changed_by: user, changed_at: new Date() });
  // version у фільтрі: оптимістичне блокування від паралельних змін
  lib.books.updateOne({ _id: cur._id, version: cur.version },
                      { $set: changes, $inc: { version: 1 } });
}
```

Реалізовано: запис історії (хто, що і коли змінив), перегляд стану будь-якої версії, відкат до вказаної версії (сам відкат теж записується в історію), оптимістичне блокування (зміна за застарілою версією не виконується, `matchedCount = 0`) і захист від некоректних змін (зміну відхиляє схема, запис історії в такому випадку видаляється).

![Версіонування, частина 1](docs/screenshots/lab06_25_versioning_1.png)
![Версіонування, частина 2](docs/screenshots/lab06_25_versioning_2.png)

---

## 13. Пошук українською мовою (рівень 3)

Вбудований текстовий індекс MongoDB не підтримує української мови й не знає словоформ: слова «Карпати» і «Карпатах» для нього різні. Тому реалізовано простий обхід (скрипт `11_ukrainian_search.js`): для кожної книги зберігається масив основ слів `search_terms` (нижній регістр, без апострофів і службових слів, основа це перші 5 літер слова), на ньому створено індекс, а пошуковий запит обробляється так само.

```javascript
function stem(w) { return w.length > 5 ? w.slice(0, 5) : w; }   // «Карпатах», «Карпати» -> «карпа»
function searchUA(query, mode) {
  const stems = [...new Set(tokens(query).map(stem))];
  const cond = (mode === "all") ? { $all: stems } : { $in: stems };
  return lib.books.find({ search_terms: cond }, { title: 1, _id: 0 }).toArray();
}
```

Запит «Карпати» через вбудований `$text` нічого не знаходить, а власний пошук знаходить книгу «Тіні забутих предків». Також знайдено форми слів «коханню» (кохання), «селянина» (селян), «поезії» (поезія).

![Пошук українською, частина 1](docs/screenshots/lab06_26_ukrainian_1.png)
![Пошук українською, частина 2](docs/screenshots/lab06_26_ukrainian_2.png)

**Обмеження.** Стемінг за перетином перших літер спрощений і підходить лише для навчальних прикладів. Для реальної системи потрібен морфологічний словник. У MongoDB Atlas є аналізатор `lucene.ukrainian` з повноцінною морфологією, але він працює лише в хмарі, тому в локальній установці не використаний.

---

## 14. Реплікація (рівень 3)

На одному комп'ютері запущено три екземпляри `mongod` на портах 27018, 27019, 27020 і об'єднано в набір реплік `rs0`:

```powershell
Start-Process mongod -ArgumentList '--replSet rs0 --port 27018 --dbpath C:\mongo-rs\n1 --bind_ip localhost'
Start-Process mongod -ArgumentList '--replSet rs0 --port 27019 --dbpath C:\mongo-rs\n2 --bind_ip localhost'
Start-Process mongod -ArgumentList '--replSet rs0 --port 27020 --dbpath C:\mongo-rs\n3 --bind_ip localhost'
```
```javascript
rs.initiate({ _id: 'rs0', members: [
  { _id: 0, host: 'localhost:27018' }, { _id: 1, host: 'localhost:27019' }, { _id: 2, host: 'localhost:27020' } ] })
```

Стан набору: один вузол `PRIMARY` (приймає запис) і два `SECONDARY` (копіюють дані):

![Стан набору реплік](docs/screenshots/lab06_27_replication_status.png)

Дані записано на `PRIMARY` і прочитано з вторинного вузла (`readPreference=secondary`), що підтверджує реплікацію:

![Запис і читання](docs/screenshots/lab06_28_replication_write_read.png)

Відмовостійкість: після вимкнення головного вузла один із двох вузлів, що лишилися, автоматично став новим `PRIMARY`, дані збереглися, запис продовжив працювати:

![Відмовостійкість](docs/screenshots/lab06_29_replication_failover.png)

Для вибору нового головного вузла потрібна більшість голосів (2 із 3), тому набір реплік складається з непарної кількості вузлів. Реплікація копіює дані для надійності, а шардинг розподіляє дані між серверами для масштабування (у роботі не реалізовано).

---

## 15. Резервне копіювання `mongodump` (рівень 3)

Скрипт `backup.ps1` створює копію бази в папці `backup\library_<дата>_<час>`, веде журнал `backup.log` і видаляє копії старші за 7 днів (ротація):

```powershell
mongodump --db $Db --out $target --quiet
```

Запуск: `powershell -ExecutionPolicy Bypass -File scripts\backup.ps1`. Для щоденного автоматичного запуску можна створити завдання Планувальника Windows (`schtasks /Create /SC DAILY /ST 03:00 ...`).

![Запуск скрипта копіювання](docs/screenshots/lab06_30_backup_run.png)
![Папка з копіями](docs/screenshots/lab06_31_backup_folder.png)

Відновлення виконано в окрему базу `library_restored`, щоб не змінювати робочу:

```powershell
mongorestore --nsFrom "library.*" --nsTo "library_restored.*" backup\library_<дата>_<час>
```

Після відновлення кількість документів збігається з оригіналом (`books: 10`, `authors: 10`, `users: 10`).

![Відновлення, частина 1](docs/screenshots/lab06_32_restore_1.png)
![Відновлення, частина 2](docs/screenshots/lab06_32_restore_2.png)

---

## 16. Порівняльний аналіз реляційного та документного підходів (рівень 3)

Предметна область: бібліотека (книги, автори, жанри, користувачі, оцінки).

### 16.1. Модель даних

**Реляційний підхід (PostgreSQL).** Нормалізована схема: `authors`, `books`, `genres`, `book_genres` (зв'язок M:N), `users`, `loans` (видачі), `ratings`. Кожна сутність у власній таблиці, зв'язки через зовнішні ключі.

```sql
SELECT b.title, a.name, g.genre_name
FROM books b
JOIN authors a      ON b.author_id = a.author_id
JOIN book_genres bg ON b.book_id = bg.book_id
JOIN genres g       ON bg.genre_id = g.genre_id
WHERE b.available = TRUE;
```

**Документний підхід (MongoDB).** Книга зберігає разом із собою жанри (масив), видавця (вкладений документ) та оцінки (масив документів). Автор винесено в окрему колекцію, бо на нього посилаються багато книг, а поле `author` у книзі дублюється для швидкого читання.

```javascript
db.books.find({ available: true }, { title: 1, author: 1, genres: 1 });
```

### 16.2. Порівняння на прикладах із роботи

| Завдання | PostgreSQL | MongoDB (ця робота) |
|---|---|---|
| Книги з жанрами та автором | 4 таблиці, 3 `JOIN` | один запит до `books`, жанри всередині документа |
| Кількість книг за жанрами | `JOIN book_genres`, `JOIN genres`, `GROUP BY` | `$unwind` + `$group` |
| Книги з даними автора | `JOIN authors` | `$lookup` (аналог `LEFT JOIN`), результат масив, потрібен `$unwind` |
| Оцінки книги | окрема таблиця `ratings` | масив `ratings` у документі, доступний без об'єднань |
| Контроль даних | типи, `CHECK`, `FOREIGN KEY`, `NOT NULL` | `$jsonSchema` (типи, межі, шаблони, обов'язкові поля), зовнішніх ключів немає |
| Історія змін | тригери та таблиця аудиту | окрема колекція знімків у застосунку (скрипт `10_versioning.js`) |
| Пошук | `LIKE`, повнотекстовий пошук `tsvector` з підтримкою мов | `$text` (без української), власні основи слів |
| Індекси | B-tree, часткові, GIN, GiST | B-tree, складені, text, 2dsphere, TTL |

### 16.3. Загальна таблиця

| Аспект | Реляційний підхід | Документний підхід |
|---|---|---|
| Схема | жорстка, зміни потребують міграцій | гнучка, документи в колекції можуть відрізнятися, схему можна додати валідацією |
| Нормалізація | висока, мінімум дублювання | денормалізація, дублювання даних (`author` і `author_id`) |
| Запити | декларативний SQL, потужні `JOIN` | запити-документи та pipeline, `$lookup` складніший за `JOIN` |
| Цілісність | зовнішні ключі гарантує СУБД | цілісність посилань забезпечує застосунок |
| Транзакції | повні ACID для будь-яких таблиць | ACID на рівні документа, багатодокументні транзакції підтримуються, але дорожчі |
| Читання пов'язаних даних | залежить від `JOIN` | швидке, одним документом |
| Запис і зміна даних, що повторюються | змінюється один рядок | потрібно оновити всі копії |
| Масштабування | переважно вертикальне, реплікація | вбудовані реплікація та горизонтальний шардинг |
| Аналітика | сильна сторона: складні агрегації й звіти за кількома таблицями | можлива через pipeline, але менш зручна |
| Географічні дані | розширення PostGIS | вбудовані `2dsphere` індекси |

### 16.4. Переваги та недоліки на нашому прикладі

**Переваги MongoDB для бібліотеки:** книга з жанрами, видавцем і оцінками читається одним запитом; нова характеристика (наприклад, `publisher`) додається без міграції; вбудовані реплікація, TTL, геозапити та відмовостійкість налаштовуються кількома командами.

**Недоліки:** ім'я автора дублюється в кожній книзі, і при його зміні потрібно оновлювати всі книги; немає зовнішніх ключів, тому посилання `author_id` може вказувати на неіснуючого автора; запити, що об'єднують багато колекцій, виразніше й надійніше виконує SQL; пошук українською мовою потребує власного рішення.

### 16.5. Рекомендації

- **Каталог із різнорідними характеристиками, велика кількість читань, потреба горизонтального масштабування:** MongoDB.
- **Облік видач, штрафів і фінансів, складні звіти за кількома сутностями, сувора цілісність:** PostgreSQL.
- На практиці часто поєднують обидва підходи: нормалізовані транзакційні дані в реляційній базі, а кеш каталогу та пошук у документній.

---

## 17. Висновки

У роботі виконано всі три рівні: встановлено MongoDB, створено базу `library` із трьома колекціями по 10 документів різної структури, виконано CRUD-операції, створено простий, складений, унікальний, текстовий, геопросторовий та TTL-індекси, агрегації, `$lookup` і представлення, налаштовано валідацію JSON Schema, реалізовано версіонування, пошук українською, реплікацію із перевіркою відмовостійкості та автоматичне резервне копіювання з відновленням.

**Результати щодо продуктивності.** Індекси скоротили кількість переглянутих документів із 200 000 до 1 (для запитів за назвою та ISBN) і час з ~490 мс до 0 мс. Складений індекс із полем сортування прибрав сортування в пам'яті й скоротив час із 695 мс до 4 мс.

**Труднощі.**
- Після встановлення `mongod` не був доступний у терміналі, довелося додати шлях `bin` у `PATH`.
- Український текст у скрипті PowerShell дав помилку кодування, тому скрипт `backup.ps1` написано без кирилиці (альтернатива: зберегти файл у кодуванні UTF-8 with BOM).
- TTL-процес працює раз на хвилину, тому в скрипті потрібне очікування.
- Вбудований текстовий пошук не підтримує українську, довелося реалізувати обхід з основами слів.

**Рекомендації.** Використовувати схемний контроль (`$jsonSchema`) навіть у «безсхемній» базі, створювати індекси лише під реальні запити, а для критичних даних зберігати копії та перевіряти відновлення.
