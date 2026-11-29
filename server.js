const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.set('view engine', 'ejs');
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
  sql += ' ORDER BY e.full_name';

  let employees = db.prepare(sql).all(...params);
  // поиск делаем в JS: LIKE в SQLite не учитывает регистр кириллицы
  const needle = q.trim().toLowerCase();
  if (needle) employees = employees.filter(e => e.full_name.toLowerCase().includes(needle));

  res.render('index', { employees, ...refs(), filters: { department, position, q } });
});

app.listen(3000, () => console.log('http://localhost:3000'));