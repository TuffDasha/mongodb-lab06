// 06_compound_text_index.js: складені індекси та текстовий пошук
const lib = db.getSiblingDB("library");
const show = (title, data) => { print("\n=== " + title + " ==="); printjson(data); };

// ---------- 1. Складений індекс: порівняння до/після (колекція books_perf з кроку 3) ----------
function analyze(name, cursor) {
  const e = cursor.explain("executionStats");
  const p = JSON.stringify(e.queryPlanner.winningPlan);
  return {
    query: name,
    stage: p.includes("IXSCAN") ? "IXSCAN" : "COLLSCAN",
    sort_in_memory: p.includes('"stage":"SORT"') ? "так" : "ні",
    docsExamined: e.executionStats.totalDocsExamined,
    returned: e.executionStats.nReturned,
    ms: e.executionStats.executionTimeMillis
  };
}
const q = () => lib.books_perf.find({ available: false, publication_year: 1950 }).sort({ pages: -1 });

try { lib.books_perf.dropIndex("available_1_publication_year_1_pages_-1"); } catch (e) {}
q().explain("executionStats");                       // прогрів
const before = analyze("available + рік (рівність), сортування за pages", q());

print(lib.books_perf.createIndex({ available: 1, publication_year: 1, pages: -1 }));
q().explain("executionStats");
const after = analyze("available + рік (рівність), сортування за pages", q());

print("\n=== Складений індекс: ДО і ПІСЛЯ ===");
console.table([ Object.assign({ етап: "до" }, before), Object.assign({ етап: "після" }, after) ]);

// ---------- 2. Складені індекси для основних колекцій ----------
lib.books.createIndex({ genres: 1, publication_year: -1 });
lib.books.createIndex({ available: 1, publication_year: -1 });
lib.users.createIndex({ status: 1, "contacts.city": 1 });
show("Індекси books", lib.books.getIndexes().map(i => i.name));
show("Індекси users", lib.users.getIndexes().map(i => i.name));

// ---------- 3. Текстовий індекс ----------
try { lib.books.dropIndex("title_text_description_text"); } catch (e) {}
print("\n" + lib.books.createIndex(
  { title: "text", description: "text" },
  { default_language: "none", weights: { title: 5, description: 1 } }
));

show("Текстовий пошук: слово «кохання»",
  lib.books.find({ $text: { $search: "кохання" } }, { title: 1, _id: 0 }).toArray());

show("Кілька слів (логічне АБО): «Карпатах Шевченка»",
  lib.books.find({ $text: { $search: "Карпатах Шевченка" } }, { title: 1, _id: 0 }).toArray());

show("Точна фраза: \"кохання в Карпатах\"",
  lib.books.find({ $text: { $search: "\"кохання в Карпатах\"" } }, { title: 1, _id: 0 }).toArray());

show("Виключення слова: «повість» без «кохання»",
  lib.books.find({ $text: { $search: "повість -кохання" } }, { title: 1, _id: 0 }).toArray());

show("Сортування за релевантністю: «повість кохання»",
  lib.books.find({ $text: { $search: "повість кохання" } },
                 { title: 1, score: { $meta: "textScore" }, _id: 0 })
    .sort({ score: { $meta: "textScore" } }).toArray());