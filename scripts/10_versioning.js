// 10_versioning.js: версіонування документів з історією змін та відкатом
const lib = db.getSiblingDB("library");
const show = (title, data) => { print("\n=== " + title + " ==="); printjson(data); };

lib.books_history.drop();
lib.books_history.createIndex({ book_id: 1, version: -1 });
lib.books.updateMany({}, { $set: { version: 1 } });

// Зміна з версіонуванням: спочатку знімок поточного стану, потім оновлення
function updateVersioned(filter, changes, user) {
  const cur = lib.books.findOne(filter);
  if (!cur) { print("Документ не знайдено"); return false; }
  const histId = lib.books_history.insertOne({
    book_id: cur._id, version: cur.version, snapshot: cur,
    changed_fields: Object.keys(changes), changed_by: user, changed_at: new Date()
  }).insertedId;
  try {
    // фільтр по version: оптимістичне блокування від паралельних змін
    const r = lib.books.updateOne({ _id: cur._id, version: cur.version },
                                  { $set: changes, $inc: { version: 1 } });
    if (r.modifiedCount !== 1) { lib.books_history.deleteOne({ _id: histId }); return false; }
    return true;
  } catch (e) {
    lib.books_history.deleteOne({ _id: histId });   // зміну відхилено схемою: запис історії не потрібен
    print("ВІДХИЛЕНО схемою (код " + e.code + "): " + JSON.stringify(changes));
    return false;
  }
}

// Відкат до вказаної версії (сам відкат теж записується в історію)
function rollbackTo(filter, toVersion, user) {
  const cur = lib.books.findOne(filter);
  const h = lib.books_history.findOne({ book_id: cur._id, version: toVersion });
  if (!h) { print("Версії " + toVersion + " немає в історії"); return false; }
  lib.books_history.insertOne({
    book_id: cur._id, version: cur.version, snapshot: cur,
    changed_fields: ["(відкат до версії " + toVersion + ")"], changed_by: user, changed_at: new Date()
  });
  const restored = Object.assign({}, h.snapshot);
  delete restored._id;
  restored.version = cur.version + 1;
  lib.books.replaceOne({ _id: cur._id }, restored);
  return true;
}

const fields = { title: 1, pages: 1, available: 1, description: 1, genres: 1, version: 1, _id: 0 };
const kobzar = () => lib.books.findOne({ title: "Кобзар" }, fields);
const bookId = lib.books.findOne({ title: "Кобзар" })._id;

show("1. Кобзар: початковий стан (версія 1)", kobzar());

updateVersioned({ title: "Кобзар" }, { pages: 240 }, "librarian_anna");
updateVersioned({ title: "Кобзар" },
  { available: false, description: "Збірка віршів Тараса Шевченка (нове видання)" }, "librarian_ivan");
updateVersioned({ title: "Кобзар" },
  { pages: 256, genres: ["поезія", "романтизм", "класика"] }, "admin");

show("2. Кобзар після трьох змін", kobzar());

print("\n=== 3. Історія змін Кобзаря ===");
console.table(lib.books_history.find({ book_id: bookId }).sort({ version: 1 }).toArray().map(h => ({
  version: h.version,
  changed_by: h.changed_by,
  changed_fields: h.changed_fields.join(", "),
  pages_in_snapshot: h.snapshot.pages,
  available_in_snapshot: h.snapshot.available
})));
print("(рядок історії = стан документа цієї версії до наступної зміни)");

show("4. Стан Кобзаря у версії 2 (з історії)",
  (({ title, pages, available, description }) => ({ title, pages, available, description }))(
    lib.books_history.findOne({ book_id: bookId, version: 2 }).snapshot));

print("\n=== 5. Спроба змінити за застарілою версією (оптимістичне блокування) ===");
const stale = lib.books.updateOne({ title: "Кобзар", version: 1 }, { $set: { pages: 1 }, $inc: { version: 1 } });
print("matchedCount = " + stale.matchedCount + " (0 означає, що зміну відхилено, бо версія застаріла)");

print("\n=== 6. Некоректна зміна: схема відхиляє, історія не засмічується ===");
const before = lib.books_history.countDocuments({ book_id: bookId });
updateVersioned({ title: "Кобзар" }, { pages: -10 }, "admin");
print("Записів історії до: " + before + ", після: " + lib.books_history.countDocuments({ book_id: bookId }));

rollbackTo({ title: "Кобзар" }, 1, "admin");
show("7. Після відкату до версії 1 (вміст як на початку, версія збільшилась)", kobzar());
print("Записів в історії Кобзаря: " + lib.books_history.countDocuments({ book_id: bookId }));