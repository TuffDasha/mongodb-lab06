# Налаштування реплікації MongoDB (набір реплік rs0 із трьох вузлів)

Три екземпляри `mongod` запускаються на одному комп'ютері на портах 27018, 27019 і 27020. Основний сервер на порту 27017 не змінюється.

## 1. Папки для даних

```powershell
mkdir C:\mongo-rs\n1, C:\mongo-rs\n2, C:\mongo-rs\n3
```

## 2. Запуск трьох вузлів

Кожна команда відкриває окреме вікно з `mongod`, їх потрібно залишити відкритими.

```powershell
Start-Process mongod -ArgumentList '--replSet rs0 --port 27018 --dbpath C:\mongo-rs\n1 --bind_ip localhost'
Start-Process mongod -ArgumentList '--replSet rs0 --port 27019 --dbpath C:\mongo-rs\n2 --bind_ip localhost'
Start-Process mongod -ArgumentList '--replSet rs0 --port 27020 --dbpath C:\mongo-rs\n3 --bind_ip localhost'
```

## 3. Ініціалізація набору реплік

```powershell
mongosh --port 27018 --quiet --eval "rs.initiate({ _id: 'rs0', members: [ { _id: 0, host: 'localhost:27018' }, { _id: 1, host: 'localhost:27019' }, { _id: 2, host: 'localhost:27020' } ] })"
```

Після 10-15 секунд вузли обирають головний (`PRIMARY`).

## 4. Перевірка стану

```powershell
mongosh --port 27018 --quiet --eval "rs.status().members.forEach(m => print(m.name + '  ' + m.stateStr))"
```

Очікується один `PRIMARY` і два `SECONDARY`.

## 5. Запис на PRIMARY і читання зі SECONDARY

Рядок підключення з усіма вузлами дозволяє драйверу самому знайти головний.

```powershell
# запис
mongosh "mongodb://localhost:27018,localhost:27019,localhost:27020/?replicaSet=rs0" --quiet --eval "db.getSiblingDB('library_rep').books.insertMany([{title:'Кобзар'},{title:'Лісова пісня'},{title:'Захар Беркут'}]); print('записано на primary: ' + db.hello().primary)"

# читання з вторинного вузла
mongosh "mongodb://localhost:27018,localhost:27019,localhost:27020/?replicaSet=rs0&readPreference=secondary" --quiet --eval "print(db.getSiblingDB('library_rep').books.countDocuments() + ' документів, прочитано з secondary')"
```

Очікується `3 документів`, тобто дані реплікувалися.

## 6. Перевірка відмовостійкості

Вимкнення поточного головного вузла (порт підставити свій):

```powershell
mongosh --port 27018 --quiet --eval "db.getSiblingDB('admin').shutdownServer()"
```

Через 15 секунд стан перевіряється через вузли, що лишилися:

```powershell
mongosh "mongodb://localhost:27018,localhost:27019,localhost:27020/?replicaSet=rs0" --quiet --eval "rs.status().members.forEach(m => print(m.name + '  ' + m.stateStr))"
```

Один із двох вузлів, що лишилися, автоматично стає новим `PRIMARY`, вимкнений позначається як недоступний. Дані зберігаються, запис продовжує працювати.

## 7. Прибирання

Закрити вікна `mongod` і видалити папку даних:

```powershell
Remove-Item -Recurse -Force C:\mongo-rs
```

## Пояснення

- **PRIMARY** приймає запис, **SECONDARY** копіюють його дані.
- Для обрання нового `PRIMARY` потрібна більшість голосів (2 із 3), тому набір реплік складається з непарної кількості вузлів.
- Реплікація копіює дані для надійності та відмовостійкості. Шардинг, який розподіляє дані між серверами для масштабування, у роботі не реалізовано.

Скріншоти цього розділу: `docs/screenshots/lab06_27_replication_status.png`, `lab06_28_replication_write_read.png`, `lab06_29_replication_failover.png`.