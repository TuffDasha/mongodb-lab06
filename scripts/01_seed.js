// 01_seed.js: створює базу library і наповнює три колекції по 10 документів
const lib = db.getSiblingDB("library");
lib.dropDatabase();

lib.createCollection("authors");
lib.createCollection("books");
lib.createCollection("users");

// ===== authors (10) =====
lib.authors.insertMany([
  { name: "Тарас Шевченко", birth_year: 1814, death_year: 1861, nationality: "український",
    biography: "Найвідоміший український поет, письменник, художник",
    awards: ["Національна легенда"], birth_place: { village: "Моринці", region: "Черкаська область" } },
  { name: "Леся Українка", birth_year: 1871, death_year: 1913, nationality: "український",
    biography: "Видатна українська письменниця, поетеса",
    awards: [], birth_place: { village: "Звягель", region: "Житомирська область" } },
  { name: "Іван Франко", birth_year: 1856, death_year: 1916, nationality: "український",
    biography: "Письменник, поет, публіцист, перекладач",
    awards: ["Почесний доктор"], birth_place: { village: "Нагуєвичі", region: "Львівська область" } },
  { name: "Михайло Коцюбинський", birth_year: 1864, death_year: 1913, nationality: "український",
    biography: "Український письменник-модерніст",
    awards: [], birth_place: { village: "Вінниця", region: "Вінницька область" } },
  { name: "Панас Мирний", birth_year: 1849, death_year: 1920, nationality: "український",
    biography: "Український письменник-реаліст",
    awards: [], birth_place: { village: "Миргород", region: "Полтавська область" } },
  { name: "Григорій Квітка-Основ'яненко", birth_year: 1778, death_year: 1843, nationality: "український",
    biography: "Письменник, засновник новітньої української прози",
    awards: [], birth_place: { village: "Основа", region: "Харківська область" } },
  { name: "Василь Стефаник", birth_year: 1871, death_year: 1936, nationality: "український",
    biography: "Письменник-новеліст, майстер психологічної малої прози",
    awards: [], birth_place: { village: "Русів", region: "Івано-Франківська область" } },
  { name: "Ольга Кобилянська", birth_year: 1863, death_year: 1942, nationality: "український",
    biography: "Письменниця, представниця модернізму",
    awards: ["Орден Святої Ольги"], birth_place: { village: "Гура-Гумора", region: "Буковина" } },
  { name: "Іван Нечуй-Левицький", birth_year: 1838, death_year: 1918, nationality: "український",
    biography: "Письменник-реаліст, автор соціально-побутових романів",
    awards: [], birth_place: { village: "Стебляів", region: "Черкаська область" } },
  { name: "Марко Вовчок", birth_year: 1833, death_year: 1907, nationality: "український",
    biography: "Письменниця, авторка «Народних оповідань»",
    awards: [], birth_place: { village: "Катеринівка", region: "Орловська область" } }
]);

// допоміжна мапа: ім'я автора -> _id
const ids = {};
lib.authors.find().forEach(a => { ids[a.name] = a._id; });

// ===== books (10) =====
lib.books.insertMany([
  { title: "Кобзар", author: "Тарас Шевченко", author_id: ids["Тарас Шевченко"],
    publication_year: 1840, pages: 238, isbn: "978-966-03-4421-6",
    genres: ["поезія", "романтизм"], available: true,
    description: "Збірка віршів Тараса Шевченка",
    publisher: { name: "Просвіта", city: "Київ" },
    ratings: [ { user: "ivan_petrov", score: 5, date: new Date("2024-03-15") },
               { user: "maria_kovalenko", score: 5, date: new Date("2024-03-20") } ] },
  { title: "Лісова пісня", author: "Леся Українка", author_id: ids["Леся Українка"],
    publication_year: 1911, pages: 128, isbn: "978-966-03-3918-2",
    genres: ["драма", "феєрія", "романтизм"], available: true,
    description: "Драма-феєрія за мотивами українського фольклору",
    publisher: { name: "А-БА-БА-ГА-ЛА-МА-ГА", city: "Київ" },
    ratings: [ { user: "ivan_petrov", score: 5, date: new Date("2024-04-02") } ] },
  { title: "Захар Беркут", author: "Іван Франко", author_id: ids["Іван Франко"],
    publication_year: 1883, pages: 256, isbn: "978-966-03-6127-5",
    genres: ["роман", "історична проза"], available: false,
    description: "Історичний роман про боротьбу карпатських горян",
    ratings: [ { user: "anna_melnyk", score: 4, date: new Date("2024-05-10") } ] },
  { title: "Тіні забутих предків", author: "Михайло Коцюбинський", author_id: ids["Михайло Коцюбинський"],
    publication_year: 1911, pages: 96, isbn: "978-966-03-5214-3",
    genres: ["повість", "романтизм", "модернізм"], available: true,
    description: "Поетична повість про кохання в Карпатах",
    publisher: { name: "Фоліо", city: "Харків" },
    ratings: [ { user: "ivan_petrov", score: 5, date: new Date("2024-02-11") },
               { user: "olena_shevchuk", score: 4, date: new Date("2024-06-01") } ] },
  { title: "Хіба ревуть воли, як ясла повні", author: "Панас Мирний", author_id: ids["Панас Мирний"],
    publication_year: 1880, pages: 384, isbn: "978-966-03-4856-6",
    genres: ["роман", "реалізм"], available: true,
    description: "Соціально-побутовий роман про життя селян",
    ratings: [] },
  { title: "Каменярі", author: "Іван Франко", author_id: ids["Іван Франко"],
    publication_year: 1878, pages: 64, isbn: "978-966-03-7841-9",
    genres: ["поезія", "реалізм"], available: true,
    description: "Збірка соціальної поезії" },
  { title: "Конотопська відьма", author: "Григорій Квітка-Основ'яненко", author_id: ids["Григорій Квітка-Основ'яненко"],
    publication_year: 1837, pages: 112, isbn: "978-966-03-3762-1",
    genres: ["повість", "містика"], available: true,
    description: "Перша українська романтична повість" },
  { title: "Маруся", author: "Григорій Квітка-Основ'яненко", author_id: ids["Григорій Квітка-Основ'яненко"],
    publication_year: 1834, pages: 96, isbn: "978-966-03-4125-3",
    genres: ["повість", "сентименталізм"], available: false,
    description: "Сентиментальна повість про нещасливе кохання" },
  { title: "Камінний хрест", author: "Василь Стефаник", author_id: ids["Василь Стефаник"],
    publication_year: 1900, pages: 48, isbn: "978-966-03-5427-7",
    genres: ["новела", "реалізм"], available: true,
    description: "Збірка новел про важке життя селян",
    ratings: [ { user: "dmytro_bondar", score: 4, date: new Date("2024-07-19") } ] },
  { title: "Intermezzo", author: "Михайло Коцюбинський", author_id: ids["Михайло Коцюбинський"],
    publication_year: 1909, pages: 72, isbn: "978-966-03-6843-4",
    genres: ["повість", "імпресіонізм"], available: true,
    description: "Імпресіоністична повість про кохання" }
]);

// ===== users (10) =====
lib.users.insertMany([
  { username: "ivan_petrov", email: "ivan.petrov@email.com", registration_date: new Date("2024-01-15"),
    borrowed_books: ["Кобзар", "Тіні забутих предків"], status: "active",
    contacts: { phone: "+380501112233", city: "Київ" } },
  { username: "maria_kovalenko", email: "maria.kovalenko@email.com", registration_date: new Date("2024-02-20"),
    borrowed_books: ["Лісова пісня"], status: "active",
    contacts: { phone: "+380672223344", city: "Львів" } },
  { username: "oleksandr_sydorov", email: "alex.sydorov@email.com", registration_date: new Date("2024-03-10"),
    borrowed_books: [], status: "active",
    contacts: { city: "Одеса" } },
  { username: "anna_melnyk", email: "anna.melnyk@email.com", registration_date: new Date("2023-11-05"),
    borrowed_books: ["Хіба ревуть воли, як ясла повні"], status: "active",
    contacts: { phone: "+380933334455", city: "Харків" } },
  { username: "dmytro_bondar", email: "dmytro.bondar@email.com", registration_date: new Date("2024-01-28"),
    borrowed_books: ["Захар Беркут", "Каменярі"], status: "suspended",
    contacts: { city: "Дніпро" } },
  { username: "olena_shevchuk", email: "olena.shevchuk@email.com", registration_date: new Date("2024-04-12"),
    borrowed_books: ["Intermezzo"], status: "active",
    contacts: { phone: "+380504445566", city: "Київ" } },
  { username: "taras_kravchuk", email: "taras.kravchuk@email.com", registration_date: new Date("2023-09-01"),
    borrowed_books: ["Камінний хрест", "Маруся", "Конотопська відьма"], status: "active",
    contacts: { city: "Вінниця" } },
  { username: "sofia_lysenko", email: "sofia.lysenko@email.com", registration_date: new Date("2024-05-30"),
    borrowed_books: [], status: "active",
    contacts: { phone: "+380675556677", city: "Львів" } },
  { username: "vasyl_petrenko", email: "vasyl.petrenko@email.com", registration_date: new Date("2022-12-14"),
    borrowed_books: ["Кобзар"], status: "inactive",
    contacts: { city: "Полтава" } },
  { username: "natalia_hrytsenko", email: "natalia.hrytsenko@email.com", registration_date: new Date("2024-06-18"),
    borrowed_books: ["Лісова пісня", "Каменярі"], status: "active",
    contacts: { phone: "+380936667788", city: "Тернопіль" } }
]);

print("authors: " + lib.authors.countDocuments());
print("books:   " + lib.books.countDocuments());
print("users:   " + lib.users.countDocuments());