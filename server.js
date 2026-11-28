const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  const employees = db.prepare(`
    SELECT e.*, d.name AS department, p.name AS position
    FROM employees e
    JOIN departments d ON d.id = e.department_id
    JOIN positions p ON p.id = e.position_id
    ORDER BY e.full_name`).all();
  res.render('index', { employees });
});

app.listen(3000, () => console.log('http://localhost:3000'));