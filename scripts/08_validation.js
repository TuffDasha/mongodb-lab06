// 08_validation.js: валідація схеми через JSON Schema
const lib = db.getSiblingDB("library");

const bookSchema = {
  bsonType: "object",
  required: ["title", "author", "publication_year", "available"],
  properties: {
    title:  { bsonType: "string", minLength: 1, maxLength: 200, description: "назва, 1-200 символів" },
    author: { bsonType: "string", minLength: 1 },
    publication_year: { bsonType: "int", minimum: 1000, maximum: 2100, description: "рік 1000-2100" },
    pages:  { bsonType: "int", minimum: 1, maximum: 10000 },
    isbn:   { bsonType: "string", pattern: "^978-\\d{1,5}-\\d{1,7}-\\d{1,7}-\\d$" },
    genres: { bsonType: "array", items: { bsonType: "string" } },
    available: { bsonType: "bool" },
    ratings: {
      bsonType: "array",
      items: { bsonType: "object", required: ["user", "score"],
               properties: { user: { bsonType: "string" },
                             score: { bsonType: "int", minimum: 1, maximum: 5 } } }
    }
  }
};

const userSchema = {
  bsonType: "object",
  required: ["username", "email", "status"],
  properties: {
    username: { bsonType: "string", minLength: 3 },
    email:    { bsonType: "string", pattern: "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$" },
    status:   { enum: ["active", "suspended", "inactive"] },
    borrowed_books: { bsonType: "array", items: { bsonType: "string" } }
  }
};

lib.runCommand({ collMod: "books", validator: { $jsonSchema: bookSchema },
                 validationLevel: "strict", validationAction: "error" });
lib.runCommand({ collMod: "users", validator: { $jsonSchema: userSchema },
                 validationLevel: "strict", validationAction: "error" });

print("Книг, що не відповідають схемі: " + lib.books.countDocuments({ $nor: [ { $jsonSchema: bookSchema } ] }));
print("Користувачів, що не відповідають схемі: " + lib.users.countDocuments({ $nor: [ { $jsonSchema: userSchema } ] }));

function tryInsert(col, title, doc) {
  print("\n--- " + title + " ---");
  try {
    const r = lib[col].insertOne(doc);
    print("ВСТАВЛЕНО: " + r.insertedId);
  } catch (e) {
    print("ВІДХИЛЕНО: " + (e.code === 121 ? "DocumentValidationFailure" : e.message) + " (код " + e.code + ")");
  }
}

print("\n########## ТЕСТИ КНИГ ##########");
tryInsert("books", "1. Рік 3000 (поза діапазоном)",
  { title: "Тест", author: "Автор", publication_year: 3000, available: true });
tryInsert("books", "2. Немає обов'язкового поля title",
  { author: "Автор", publication_year: 1990, available: true });
tryInsert("books", "3. Від'ємна кількість сторінок",
  { title: "Тест", author: "Автор", publication_year: 1990, pages: -5, available: true });
tryInsert("books", "4. Неправильний формат ISBN",
  { title: "Тест", author: "Автор", publication_year: 1990, isbn: "12345", available: true });
tryInsert("books", "5. Рік рядком замість числа",
  { title: "Тест", author: "Автор", publication_year: "1999", available: true });
tryInsert("books", "6. Жанри містять число",
  { title: "Тест", author: "Автор", publication_year: 1990, genres: ["роман", 5], available: true });
tryInsert("books", "7. Оцінка 9 (допустимо 1-5)",
  { title: "Тест", author: "Автор", publication_year: 1990, available: true,
    ratings: [ { user: "ivan_petrov", score: 9 } ] });
tryInsert("books", "8. КОРЕКТНИЙ документ",
  { title: "Валідна книга", author: "Автор", publication_year: 1990, pages: 100,
    isbn: "978-966-03-1111-1", genres: ["роман"], available: true });

print("\n########## ТЕСТИ КОРИСТУВАЧІВ ##########");
tryInsert("users", "9. Некоректний email",
  { username: "test_user", email: "not-an-email", status: "active" });
tryInsert("users", "10. Невідомий статус",
  { username: "test_user", email: "test@email.com", status: "banned" });

lib.books.deleteOne({ isbn: "978-966-03-1111-1" });
print("\nКнижок у колекції після тестів: " + lib.books.countDocuments());