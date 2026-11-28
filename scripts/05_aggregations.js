// 05_aggregations.js: агрегаційні pipeline
const lib = db.getSiblingDB("library");
const show = (title, cursor) => { print("\n=== " + title + " ==="); printjson(cursor.toArray()); };

show("1. Кількість книг за жанрами ($unwind, $group, $sort)",
  lib.books.aggregate([
    { $unwind: "$genres" },
    { $group: { _id: "$genres", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } }
  ]));

show("2. Середня кількість сторінок і кількість книг за автором",
  lib.books.aggregate([
    { $group: { _id: "$author", total_books: { $sum: 1 }, avg_pages: { $avg: "$pages" } } },
    { $project: { _id: 0, author: "$_id", total_books: 1, avg_pages: { $round: ["$avg_pages", 1] } } },
    { $sort: { avg_pages: -1 } }
  ]));

show("3. Статистика за століттями ($project, $group, $addToSet)",
  lib.books.aggregate([
    { $project: { title: 1, author: 1, century: { $ceil: { $divide: ["$publication_year", 100] } } } },
    { $group: { _id: "$century", books_count: { $sum: 1 }, authors: { $addToSet: "$author" } } },
    { $sort: { _id: 1 } }
  ]));

show("4. Доступні та недоступні книги",
  lib.books.aggregate([
    { $group: { _id: "$available", count: { $sum: 1 }, titles: { $push: "$title" } } }
  ]));

show("5. Середній рейтинг книг (лише ті, що мають оцінки)",
  lib.books.aggregate([
    { $match: { "ratings.0": { $exists: true } } },
    { $project: { _id: 0, title: 1, ratings_count: { $size: "$ratings" }, avg_score: { $avg: "$ratings.score" } } },
    { $sort: { avg_score: -1, ratings_count: -1 } }
  ]));

show("6. Розподіл книг за обсягом ($bucket)",
  lib.books.aggregate([
    { $bucket: { groupBy: "$pages", boundaries: [0, 100, 200, 300, 500],
                 default: "інше", output: { count: { $sum: 1 }, titles: { $push: "$title" } } } }
  ]));

show("7. Топ користувачів за кількістю взятих книг ($size)",
  lib.users.aggregate([
    { $project: { _id: 0, username: 1, status: 1, borrowed_count: { $size: "$borrowed_books" } } },
    { $sort: { borrowed_count: -1, username: 1 } },
    { $limit: 5 }
  ]));

show("8. Користувачі за містами та статусом",
  lib.users.aggregate([
    { $group: { _id: { city: "$contacts.city", status: "$status" }, users: { $sum: 1 } } },
    { $sort: { users: -1, "_id.city": 1 } },
    { $limit: 6 }
  ]));