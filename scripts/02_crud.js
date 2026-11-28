// 02_crud.js: базові CRUD-операції над базою library
const lib = db.getSiblingDB("library");
const show = (title, data) => { print("\n=== " + title + " ==="); printjson(data); };

// чистка тимчасових даних з минулих запусків
lib.books.deleteMany({ temp: true });
lib.authors.deleteMany({ temp: true });

// ================= CREATE =================
print("\n########## CREATE ##########");

const a = lib.authors.insertOne({
  name: "Іван Багряний", birth_year: 1906, death_year: 1963,
  nationality: "український", biography: "Письменник, автор роману «Тигролови»", temp: true
});
show("insertOne (автор)", a);

const b = lib.books.insertOne({
  title: "Тигролови", author: "Іван Багряний", author_id: a.insertedId,
  publication_year: 1944, pages: 416, isbn: "978-966-03-3527-6",
  genres: ["роман", "пригоди", "політична проза"], available: true,
  temp: true
});
show("insertOne (книга)", b);

const m = lib.books.insertMany([
  { title: "Тимчасова книга 1", author: "Тест", publication_year: 2000, pages: 100, available: false, temp: true },
  { title: "Тимчасова книга 2", author: "Тест", publication_year: 2001, pages: 150, available: false, temp: true }
]);
show("insertMany (2 книги)", m);

print("\nКнижок у колекції: " + lib.books.countDocuments());

// ================= READ =================
print("\n########## READ ##########");

show("Усі доступні книги (назва, рік)",
  lib.books.find({ available: true }, { title: 1, publication_year: 1, _id: 0 }).toArray());

show("Книги Івана Франка (рівність)",
  lib.books.find({ author: "Іван Франко" }, { title: 1, _id: 0 }).toArray());

show("Сторінок більше 100 і не більше 300 (порівняння $gt, $lte)",
  lib.books.find({ pages: { $gt: 100, $lte: 300 } }, { title: 1, pages: 1, _id: 0 }).toArray());

show("Жанр «поезія» (пошук у масиві)",
  lib.books.find({ genres: "поезія" }, { title: 1, genres: 1, _id: 0 }).toArray());

show("Шевченко АБО жанр «романтизм» ($or)",
  lib.books.find({ $or: [ { author: "Тарас Шевченко" }, { genres: "романтизм" } ] },
                 { title: 1, _id: 0 }).toArray());

show("Доступні І видані до 1900 ($and)",
  lib.books.find({ $and: [ { available: true }, { publication_year: { $lt: 1900 } } ] },
                 { title: 1, publication_year: 1, _id: 0 }).toArray());

show("Назва містить «Лісова» (регулярний вираз)",
  lib.books.find({ title: { $regex: /Лісова/i } }, { title: 1, _id: 0 }).toArray());

show("Три найновіші книги (сортування, limit)",
  lib.books.find({ temp: { $ne: true } }, { title: 1, publication_year: 1, _id: 0 })
    .sort({ publication_year: -1 }).limit(3).toArray());

show("findOne: Кобзар, вкладений документ publisher",
  lib.books.findOne({ title: "Кобзар" }, { title: 1, publisher: 1, ratings: 1, _id: 0 }));

// ================= UPDATE =================
print("\n########## UPDATE ##########");

show("Кобзар ДО змін", lib.books.findOne({ title: "Кобзар" }, { title: 1, available: 1, ratings: 1, _id: 0 }));

show("updateOne $set (available -> false)",
  lib.books.updateOne({ title: "Кобзар" }, { $set: { available: false } }));

show("updateOne $push (додати рейтинг)",
  lib.books.updateOne({ title: "Кобзар" },
    { $push: { ratings: { user: "olena_shevchuk", score: 4, date: new Date() } } }));

show("updateOne $inc (лічильник видач)",
  lib.books.updateOne({ title: "Кобзар" }, { $inc: { borrowed_count: 1 } }));

show("updateMany $set (книги до 1900 року)",
  lib.books.updateMany({ publication_year: { $lt: 1900 }, temp: { $ne: true } },
                       { $set: { category: "класика XIX століття" } }));

show("updateOne $unset (видалити поле description у Каменярів)",
  lib.books.updateOne({ title: "Каменярі" }, { $unset: { description: "" } }));

show("replaceOne (повна заміна тимчасової книги 2)",
  lib.books.replaceOne({ title: "Тимчасова книга 2" },
    { title: "Тимчасова книга 2 (замінена)", author: "Тест", publication_year: 2002, available: true, temp: true }));

show("Кобзар ПІСЛЯ змін",
  lib.books.findOne({ title: "Кобзар" }, { title: 1, available: 1, borrowed_count: 1, category: 1, ratings: 1, _id: 0 }));

// ================= DELETE =================
print("\n########## DELETE ##########");

show("deleteOne (Тимчасова книга 1)",
  lib.books.deleteOne({ title: "Тимчасова книга 1" }));

show("deleteMany (усі тимчасові книги)",
  lib.books.deleteMany({ temp: true }));

show("deleteOne (тимчасовий автор)",
  lib.authors.deleteOne({ temp: true }));

// ================= ВІДНОВЛЕННЯ ДАНИХ =================
lib.books.updateOne({ title: "Кобзар" },
  { $set: { available: true }, $unset: { borrowed_count: "" }, $pull: { ratings: { user: "olena_shevchuk" } } });
lib.books.updateMany({}, { $unset: { category: "" } });
lib.books.updateOne({ title: "Каменярі" }, { $set: { description: "Збірка соціальної поезії" } });

print("\nПідсумок: authors " + lib.authors.countDocuments() +
      ", books " + lib.books.countDocuments() +
      ", users " + lib.users.countDocuments());