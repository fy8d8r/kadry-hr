const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
const refs = () => ({
  departments: db.prepare('SELECT * FROM departments ORDER BY name').all(),
  positions: db.prepare('SELECT * FROM positions ORDER BY name').all(),
});

app.get('/', (req, res) => {
  const { department = '', position = '', q = '' } = req.query;
  let sql = `
    SELECT e.*, d.name AS department, p.name AS position
    FROM employees e
    JOIN departments d ON d.id = e.department_id
    JOIN positions p ON p.id = e.position_id
    WHERE 1=1`;
  const params = [];
  if (department) { sql += ' AND e.department_id = ?'; params.push(department); }
  if (position)   { sql += ' AND e.position_id = ?';   params.push(position); }
    sql += ' ORDER BY e.is_fired, e.full_name';

  let employees = db.prepare(sql).all(...params);
  // поиск делаем в JS: LIKE в SQLite не учитывает регистр кириллицы
  const needle = q.trim().toLowerCase();
  if (needle) employees = employees.filter(e => e.full_name.toLowerCase().includes(needle));

  res.render('index', { employees, ...refs(), filters: { department, position, q } });
});
function validate(b) {
  const errors = [];
  if (!b.full_name || b.full_name.trim().split(/\s+/).length < 2) errors.push('Введите ФИО полностью');
  if (!b.birth_date) errors.push('Укажите дату рождения');
  if (!/^\d{4} \d{6}$/.test(b.passport || '')) errors.push('Паспорт: формат 1234 567890');
  if (!/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(b.phone || '')) errors.push('Телефон: формат +7 (999) 123-45-67');
  if (!b.address || !b.address.trim()) errors.push('Укажите адрес');
  if (!b.department_id) errors.push('Выберите отдел');
  if (!b.position_id) errors.push('Выберите должность');
  if (!(Number(b.salary) > 0)) errors.push('Зарплата должна быть больше 0');
  if (!b.hire_date) errors.push('Укажите дату приёма на работу');
  return errors;
}

app.get('/employees/new', (req, res) => {
  res.render('form', { title: 'Новый сотрудник', action: '/employees', emp: {}, errors: [], ...refs() });
});

app.post('/employees', (req, res) => {
  const b = req.body;
  const errors = validate(b);
  if (!errors.length) {
    try {
      db.prepare(`INSERT INTO employees
        (full_name, birth_date, passport, phone, address, department_id, position_id, salary, hire_date)
        VALUES (?,?,?,?,?,?,?,?,?)`)
        .run(b.full_name.trim(), b.birth_date, b.passport, b.phone, b.address.trim(),
             b.department_id, b.position_id, Number(b.salary), b.hire_date);
      return res.redirect('/');
    } catch (e) {
      errors.push(String(e.message).includes('UNIQUE')
        ? 'Сотрудник с таким паспортом уже существует' : 'Ошибка сохранения');
    }
  }
  res.status(400).render('form', { title: 'Новый сотрудник', action: '/employees', emp: b, errors, ...refs() });
});
const getEmp = id => db.prepare('SELECT * FROM employees WHERE id = ?').get(id);

app.get('/employees/:id/edit', (req, res) => {
  const emp = getEmp(req.params.id);
  if (!emp) return res.status(404).send('Сотрудник не найден');
  if (emp.is_fired) return res.status(403).send('Редактирование уволенного сотрудника запрещено');
  res.render('form', { title: 'Редактирование', action: `/employees/${emp.id}`, emp, errors: [], ...refs() });
});

app.post('/employees/:id', (req, res) => {
  const emp = getEmp(req.params.id);
  if (!emp) return res.status(404).send('Сотрудник не найден');
  if (emp.is_fired) return res.status(403).send('Редактирование уволенного сотрудника запрещено');

  const b = req.body;
  const errors = validate(b);
  if (!errors.length) {
    try {
      db.prepare(`UPDATE employees SET full_name=?, birth_date=?, passport=?, phone=?, address=?,
        department_id=?, position_id=?, salary=?, hire_date=? WHERE id=?`)
        .run(b.full_name.trim(), b.birth_date, b.passport, b.phone, b.address.trim(),
             b.department_id, b.position_id, Number(b.salary), b.hire_date, emp.id);
      return res.redirect('/');
    } catch (e) {
      errors.push(String(e.message).includes('UNIQUE')
        ? 'Сотрудник с таким паспортом уже существует' : 'Ошибка сохранения');
    }
  }
  res.status(400).render('form', { title: 'Редактирование', action: `/employees/${emp.id}`,
    emp: { ...b, id: emp.id }, errors, ...refs() });
});
app.post('/employees/:id/fire', (req, res) => {
  db.prepare(`UPDATE employees SET is_fired = 1, fired_date = date('now')
              WHERE id = ? AND is_fired = 0`).run(req.params.id);
  res.redirect('/');
});
app.listen(3000, () => console.log('http://localhost:3000'));
