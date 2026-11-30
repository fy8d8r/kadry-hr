const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('hr.db');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS positions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  passport TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  position_id INTEGER NOT NULL REFERENCES positions(id),
  salary REAL NOT NULL CHECK (salary > 0),
  hire_date TEXT NOT NULL,
  is_fired INTEGER NOT NULL DEFAULT 0,
  fired_date TEXT
);
`);

const seed = (table, names) => {
  if (db.prepare(`SELECT COUNT(*) c FROM ${table}`).get().c === 0) {
    const ins = db.prepare(`INSERT INTO ${table} (name) VALUES (?)`);
    names.forEach(n => ins.run(n));
  }
};
seed('departments', ['Бухгалтерия', 'IT', 'Продажи', 'Маркетинг', 'HR']);
seed('positions', ['Менеджер', 'Разработчик', 'Бухгалтер', 'Аналитик', 'Директор']);

// тестовые сотрудники, чтобы таблица не была пустой
if (db.prepare('SELECT COUNT(*) c FROM employees').get().c === 0) {
  const ins = db.prepare(`INSERT INTO employees
    (full_name, birth_date, passport, phone, address, department_id, position_id, salary, hire_date)
    VALUES (?,?,?,?,?,?,?,?,?)`);
  ins.run('Иванов Иван Иванович', '1990-05-14', '4510 123456', '+7 (912) 345-67-89',
          'г. Москва, ул. Ленина, д. 5, кв. 12', 2, 2, 150000, '2022-03-01');
  ins.run('Петрова Анна Сергеевна', '1988-11-02', '4511 654321', '+7 (903) 111-22-33',
          'г. Москва, ул. Мира, д. 20, кв. 7', 1, 3, 95000, '2021-09-15');
  ins.run('Сидоров Пётр Алексеевич', '1995-01-23', '4512 777888', '+7 (926) 555-44-33',
          'г. Химки, ул. Школьная, д. 3, кв. 41', 3, 1, 80000, '2023-06-10');
}

module.exports = db;