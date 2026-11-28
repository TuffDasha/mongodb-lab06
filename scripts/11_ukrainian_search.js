// 11_ukrainian_search.js: пошук українською з урахуванням словоформ
const lib = db.getSiblingDB("library");
const names = (arr) => arr.map(b => b.title);
const run = (title, arr) => { print("\n=== " + title + " ==="); printjson(names(arr)); };

const STOP = new Set(["про", "для", "при", "під", "над", "між", "який", "яка", "яке", "що",
                      "як", "але", "чи", "його", "вона", "вони", "коли"]);

// розбиття на слова: нижній регістр, без апострофів, без службових слів
function tokens(text) {
  return (text || "").toLowerCase().replace(/['’ʼ`]/g, "")
    .split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !STOP.has(w));
}
// спрощений «стемінг»: основа = перші 5 літер (відкидає закінчення: Карпатах, Карпати -> карпа)
function stem(w) { return w.length > 5 ? w.slice(0, 5) : w; }

// ---------- 1. Побудова основ для кожної книги ----------
lib.books.find().forEach(b => {
  const text = [b.title, b.description, (b.genres || []).join(" "), b.author].join(" ");
  lib.books.updateOne({ _id: b._id }, { $set: { search_terms: [...new Set(tokens(text).map(stem))] } });
});
print(lib.books.createIndex({ search_terms: 1 }));
print("\nОснови для «Тіні забутих предків»:");
print(JSON.stringify(lib.books.findOne({ title: "Тіні забутих предків" }).search_terms));

// ---------- 2. Функція пошуку ----------
function searchUA(query, mode) {
  const stems = [...new Set(tokens(query).map(stem))];
  const cond = (mode === "all") ? { $all: stems } : { $in: stems };
  return lib.books.find({ search_terms: cond }, { title: 1, _id: 0 }).toArray();
}

// ---------- 3. Порівняння з вбудованим $text ----------
print("\n########## ПОРІВНЯННЯ ##########");
let builtin = [];
try { builtin = lib.books.find({ $text: { $search: "Карпати" } }, { title: 1, _id: 0 }).toArray(); }
catch (e) { print("Текстовий індекс відсутній: запустіть 06_compound_text_index.js"); }
run("Вбудований $text: «Карпати» (немає стемінгу, слово в тексті «Карпатах»)", builtin);
run("Власний пошук: «Карпати»", searchUA("Карпати"));
run("Власний пошук: «КАРПАТАМИ» (регістр і закінчення не важливі)", searchUA("КАРПАТАМИ"));

print("\n########## ЗАПИТИ ##########");
run("«коханню» (форма слова «кохання»)", searchUA("коханню"));
run("«повісті про кохання» (обидва слова, режим all)", searchUA("повісті про кохання", "all"));
run("«селянина» (знаходить «селян» в описах)", searchUA("селянина"));
run("«драма фольклору» (хоча б одне слово, режим any)", searchUA("драма фольклору"));
run("«поезії» (форма слова «поезія»)", searchUA("поезії"));