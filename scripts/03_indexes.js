// 03_indexes.js: три індекси та порівняння швидкості запитів до/після
const lib = db.getSiblingDB("library");

// ---------- 1. Тестова колекція на 200 000 документів ----------
lib.books_perf.drop();
const names = ["Іван Франко", "Тарас Шевченко", "Леся Українка", "Панас Мирний",
               "Михайло Коцюбинський", "Василь Стефаник", "Ольга Кобилянська",
               "Марко Вовчок", "Іван Нечуй-Левицький", "Григорій Квітка-Основ'яненко"];
const genres = ["поезія", "роман", "повість", "драма", "новела", "реалізм", "романтизм"];
const N = 200000;
let batch = [];
for (let i = 1; i <= N; i++) {
  batch.push({
    title: "Книга " + i,
    author: names[i % names.length],
    publication_year: 1800 + (i % 225),
    pages: 50 + (i % 750),
    isbn: "978-966-" + String(i).padStart(7, "0"),
    genres: [genres[i % genres.length], genres[(i + 3) % genres.length]],
    available: i % 3 !== 0
  });
  if (batch.length === 10000) { lib.books_perf.insertMany(batch); batch = []; }
}
print("books_perf: " + lib.books_perf.countDocuments() + " документів");

// ---------- 2. Три запити ----------
const queries = [
  { name: "Q1: пошук за назвою",
    run: () => lib.books_perf.find({ title: "Книга 150000" }) },
  { name: "Q2: автор + рік, сортування за роком",
    run: () => lib.books_perf.find({ author: "Іван Франко", publication_year: { $gte: 1900 } })
                             .sort({ publication_year: -1 }) },
  { name: "Q3: пошук за ISBN",
    run: () => lib.books_perf.find({ isbn: "978-966-0150000" }) }
];

function measure() {
  return queries.map(q => {
    q.run().explain("executionStats");               // прогрів
    const e = q.run().explain("executionStats");
    const plan = JSON.stringify(e.queryPlanner.winningPlan);
    return {
      query: q.name,
      stage: plan.includes("IXSCAN") ? "IXSCAN" : "COLLSCAN",
      docsExamined: e.executionStats.totalDocsExamined,
      returned: e.executionStats.nReturned,
      ms: e.executionStats.executionTimeMillis
    };
  });
}

// ---------- 3. ДО індексів ----------
lib.books_perf.dropIndexes();                        // лишається лише _id
print("\n=== ДО створення індексів ===");
const before = measure();
console.table(before);

// ---------- 4. Створення трьох індексів ----------
print("\n=== Створення індексів ===");
print(lib.books_perf.createIndex({ title: 1 }));                                    // простий
print(lib.books_perf.createIndex({ author: 1, publication_year: -1 }));            // складений
print(lib.books_perf.createIndex({ isbn: 1 }, { unique: true }));                  // унікальний

// ---------- 5. ПІСЛЯ індексів ----------
print("\n=== ПІСЛЯ створення індексів ===");
const after = measure();
console.table(after);

// ---------- 6. Підсумкова таблиця ----------
print("\n=== Порівняння ===");
console.table(before.map((b, i) => ({
  query: b.query,
  before_ms: b.ms, after_ms: after[i].ms,
  before_docs: b.docsExamined, after_docs: after[i].docsExamined,
  stage_before: b.stage, stage_after: after[i].stage
})));

// ---------- 7. Ті самі індекси на основній колекції books ----------
lib.books.createIndex({ title: 1 });
lib.books.createIndex({ author: 1, publication_year: -1 });
lib.books.createIndex({ isbn: 1 }, { unique: true });
print("\nІндекси колекції books:");
printjson(lib.books.getIndexes().map(i => ({ name: i.name, key: i.key, unique: !!i.unique })));