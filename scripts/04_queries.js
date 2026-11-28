// 04_queries.js: складні запити з $and, $or, $in, $nin, $regex, $elemMatch, $all, $size
const lib = db.getSiblingDB("library");
const show = (title, data) => { print("\n=== " + title + " ==="); printjson(data); };

show("1. $and: доступні книги, видані з 1900 року",
  lib.books.find({ $and: [ { available: true }, { publication_year: { $gte: 1900 } } ] },
                 { title: 1, publication_year: 1, _id: 0 }).toArray());

show("2. $or: автор Шевченко або жанр «драма»",
  lib.books.find({ $or: [ { author: "Тарас Шевченко" }, { genres: "драма" } ] },
                 { title: 1, author: 1, genres: 1, _id: 0 }).toArray());

show("3. $in: жанр поезія або новела",
  lib.books.find({ genres: { $in: ["поезія", "новела"] } },
                 { title: 1, genres: 1, _id: 0 }).toArray());

show("4. $nin: книги, де немає жанру «реалізм» і «романтизм»",
  lib.books.find({ genres: { $nin: ["реалізм", "романтизм"] } },
                 { title: 1, genres: 1, _id: 0 }).toArray());

show("5. $regex: назви, що починаються на «К» (без урахування регістру)",
  lib.books.find({ title: { $regex: "^К", $options: "i" } },
                 { title: 1, _id: 0 }).toArray());

show("6. $regex: автори з ім'ям «Іван»",
  lib.authors.find({ name: { $regex: /^Іван/ } }, { name: 1, _id: 0 }).toArray());

show("7. Комбінація $and + $or + $in + $regex",
  lib.books.find({
    $and: [
      { $or: [ { available: true }, { pages: { $lt: 100 } } ] },
      { genres: { $in: ["повість", "новела"] } },
      { title: { $regex: /а/i } }
    ]
  }, { title: 1, genres: 1, pages: 1, available: 1, _id: 0 }).toArray());

show("8. $all: жанри містять і «повість», і «романтизм»",
  lib.books.find({ genres: { $all: ["повість", "романтизм"] } },
                 { title: 1, genres: 1, _id: 0 }).toArray());

show("9. $size: книги рівно з двома жанрами",
  lib.books.find({ genres: { $size: 2 } }, { title: 1, genres: 1, _id: 0 }).toArray());

show("10. $elemMatch: рейтинг 5 від користувача ivan_petrov",
  lib.books.find({ ratings: { $elemMatch: { user: "ivan_petrov", score: 5 } } },
                 { title: 1, _id: 0 }).toArray());

show("11. Вкладений документ: видавець з Києва",
  lib.books.find({ "publisher.city": "Київ" }, { title: 1, publisher: 1, _id: 0 }).toArray());

show("12. users: активні користувачі зі Львова або Києва, що взяли хоча б одну книгу",
  lib.users.find({
    status: "active",
    "contacts.city": { $in: ["Львів", "Київ"] },
    "borrowed_books.0": { $exists: true }
  }, { username: 1, "contacts.city": 1, borrowed_books: 1, _id: 0 }).toArray());