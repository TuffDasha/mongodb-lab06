// 09_geo_ttl.js: геопросторові індекси та TTL-індекс
const lib = db.getSiblingDB("library");
const show = (title, data) => { print("\n=== " + title + " ==="); printjson(data); };

// ---------- 1. Координати місць народження авторів (GeoJSON: [довгота, широта]) ----------
const places = {
  "Тарас Шевченко": [31.00, 49.15],  "Леся Українка": [27.60, 50.58],
  "Іван Франко": [23.55, 49.25],     "Михайло Коцюбинський": [28.47, 49.23],
  "Панас Мирний": [33.60, 49.97],    "Григорій Квітка-Основ'яненко": [36.25, 49.98],
  "Василь Стефаник": [25.05, 48.60], "Ольга Кобилянська": [25.89, 47.55],
  "Іван Нечуй-Левицький": [31.10, 49.40], "Марко Вовчок": [36.10, 52.90]
};
for (const [name, coords] of Object.entries(places)) {
  lib.authors.updateOne({ name }, { $set: { "birth_place.location": { type: "Point", coordinates: coords } } });
}
print(lib.authors.createIndex({ "birth_place.location": "2dsphere" }));

// ---------- 2. Бібліотеки ----------
lib.libraries.drop();
lib.libraries.insertMany([
  { name: "Національна бібліотека України ім. Вернадського", city: "Київ",   location: { type: "Point", coordinates: [30.52, 50.45] } },
  { name: "Львівська національна наукова бібліотека",        city: "Львів",  location: { type: "Point", coordinates: [24.03, 49.84] } },
  { name: "Харківська державна наукова бібліотека",          city: "Харків", location: { type: "Point", coordinates: [36.23, 49.99] } },
  { name: "Одеська національна наукова бібліотека",          city: "Одеса",  location: { type: "Point", coordinates: [30.73, 46.48] } },
  { name: "Дніпровська обласна бібліотека",                  city: "Дніпро", location: { type: "Point", coordinates: [35.04, 48.46] } }
]);
print(lib.libraries.createIndex({ location: "2dsphere" }));

// ---------- 3. Геозапити ----------
show("1. Бібліотеки за відстанню від Одеси (км), $geoNear",
  lib.libraries.aggregate([
    { $geoNear: { near: { type: "Point", coordinates: [30.73, 46.48] },
                  distanceField: "distance_km", distanceMultiplier: 0.001, spherical: true } },
    { $project: { _id: 0, city: 1, distance_km: { $round: ["$distance_km", 0] } } }
  ]).toArray());

show("2. Бібліотеки в радіусі 450 км від Києва ($near)",
  lib.libraries.find({ location: { $near: { $geometry: { type: "Point", coordinates: [30.52, 50.45] },
                                            $maxDistance: 450000 } } }, { city: 1, _id: 0 }).toArray());

show("3. Місця народження авторів у радіусі 150 км від Львова ($geoWithin)",
  lib.authors.find({ "birth_place.location": { $geoWithin: { $centerSphere: [[24.03, 49.84], 150 / 6378.1] } } },
                   { name: 1, "birth_place.village": 1, _id: 0 }).toArray());

show("4. П'ять місць народження авторів, найближчих до Києва",
  lib.authors.aggregate([
    { $geoNear: { near: { type: "Point", coordinates: [30.52, 50.45] }, key: "birth_place.location",
                  distanceField: "dist", distanceMultiplier: 0.001, spherical: true } },
    { $project: { _id: 0, name: 1, village: "$birth_place.village", km: { $round: ["$dist", 0] } } },
    { $limit: 5 }
  ]).toArray());

// ---------- 4. TTL-індекс: автоматичне видалення старих записів ----------
lib.sessions.drop();
const now = Date.now();
lib.sessions.insertMany([
  { user: "ivan_petrov",     action: "login", created_at: new Date(now - 2 * 3600 * 1000) },  // старіші за 1 хв
  { user: "maria_kovalenko", action: "login", created_at: new Date(now - 3 * 3600 * 1000) },
  { user: "anna_melnyk",     action: "login", created_at: new Date(now) },                      // свіжий
  { user: "olena_shevchuk",  action: "login", created_at: new Date(now) }
]);
print("\n" + lib.sessions.createIndex({ created_at: 1 }, { expireAfterSeconds: 60 }));
print("Записів у sessions одразу після створення: " + lib.sessions.countDocuments());
printjson(lib.sessions.getIndexes().filter(i => i.expireAfterSeconds !== undefined)
  .map(i => ({ name: i.name, expireAfterSeconds: i.expireAfterSeconds })));

print("\nЧекаємо 75 секунд: фоновий процес TTL запускається раз на хвилину...");
sleep(75000);
print("Записів у sessions після очікування: " + lib.sessions.countDocuments() + " (мають лишитися 2 нових)");