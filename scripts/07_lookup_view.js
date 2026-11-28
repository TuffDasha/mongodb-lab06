// 07_lookup_view.js: $lookup (аналог JOIN) та представлення (view)
const lib = db.getSiblingDB("library");
const show = (title, cursor) => { print("\n=== " + title + " ==="); printjson(cursor.toArray ? cursor.toArray() : cursor); };

// ---------- $lookup ----------
show("1. Книги з даними автора (books -> authors)",
  lib.books.aggregate([
    { $lookup: { from: "authors", localField: "author_id", foreignField: "_id", as: "author_details" } },
    { $unwind: "$author_details" },
    { $project: { _id: 0, title: 1, publication_year: 1,
                  author: "$author_details.name", birth_year: "$author_details.birth_year",
                  region: "$author_details.birth_place.region" } },
    { $sort: { publication_year: 1 } },
    { $limit: 5 }
  ]));

show("2. Автори та їхні книги (authors -> books) з підрахунком",
  lib.authors.aggregate([
    { $lookup: { from: "books", localField: "_id", foreignField: "author_id", as: "books" } },
    { $project: { _id: 0, name: 1, books_count: { $size: "$books" }, titles: "$books.title" } },
    { $match: { books_count: { $gt: 0 } } },
    { $sort: { books_count: -1, name: 1 } }
  ]));

show("3. Користувачі та дані взятих книг (масив borrowed_books -> books.title)",
  lib.users.aggregate([
    { $match: { "borrowed_books.0": { $exists: true } } },
    { $lookup: { from: "books", localField: "borrowed_books", foreignField: "title", as: "books_info" } },
    { $project: { _id: 0, username: 1, books: "$books_info.title",
                  total_pages: { $sum: "$books_info.pages" } } },
    { $sort: { total_pages: -1 } },
    { $limit: 5 }
  ]));

show("4. $lookup з pipeline: автори і їхні доступні книги, видані після 1880",
  lib.authors.aggregate([
    { $lookup: { from: "books", let: { aid: "$_id" },
                 pipeline: [ { $match: { $expr: { $eq: ["$author_id", "$$aid"] },
                                         available: true, publication_year: { $gt: 1880 } } },
                             { $project: { _id: 0, title: 1, publication_year: 1 } } ],
                 as: "recent_books" } },
    { $match: { "recent_books.0": { $exists: true } } },
    { $project: { _id: 0, name: 1, recent_books: 1 } }
  ]));

// ---------- Представлення ----------
lib.available_books.drop();
lib.books_with_authors.drop();
lib.author_stats.drop();

lib.createView("available_books", "books", [
  { $match: { available: true } },
  { $project: { title: 1, author: 1, publication_year: 1, pages: 1, genres: 1, _id: 0 } }
]);

lib.createView("books_with_authors", "books", [
  { $lookup: { from: "authors", localField: "author_id", foreignField: "_id", as: "a" } },
  { $unwind: "$a" },
  { $project: { _id: 0, title: 1, publication_year: 1, pages: 1,
                author: "$a.name", author_birth_year: "$a.birth_year",
                region: "$a.birth_place.region" } }
]);

lib.createView("author_stats", "books", [
  { $group: { _id: "$author", books: { $sum: 1 }, avg_pages: { $avg: "$pages" },
              first_year: { $min: "$publication_year" }, last_year: { $max: "$publication_year" } } },
  { $project: { author: "$_id", _id: 0, books: 1, avg_pages: { $round: ["$avg_pages", 1] },
                first_year: 1, last_year: 1 } },
  { $sort: { books: -1, author: 1 } }
]);

print("\n=== Створені представлення ===");
printjson(lib.getCollectionInfos({ type: "view" }).map(v => ({ name: v.name, source: v.options.viewOn })));

show("5. available_books: доступні книги до 1900 року",
  lib.available_books.find({ publication_year: { $lt: 1900 } }, { title: 1, publication_year: 1 })
    .sort({ publication_year: 1 }));

show("6. books_with_authors: книги з регіоном автора",
  lib.books_with_authors.find({ region: /область/ }).limit(4));

show("7. author_stats: статистика за авторами",
  lib.author_stats.find());