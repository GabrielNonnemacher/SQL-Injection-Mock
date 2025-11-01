const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '@Password123',
  database: 'seguranca',
  multipleStatements: false
};

const connection = mysql.createConnection(dbConfig);
connection.connect(err => {
  if (err) {
    console.error('Erro ao conectar no MySQL:', err.message);
    process.exit(1);
  }
  console.log('Conectado ao MySQL (seguranca)');
});

app.post('/vuln/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Faltam credenciais' });
  const sql = "SELECT id, username, role FROM users WHERE username = '" + username + "' AND password = '" + password + "' LIMIT 1";

  console.log('[vuln/login] SQL gerada:', sql);
  connection.query(sql, (err, results) => {
    if (err) {
      console.error('Query error:', err);
      return res.status(500).json({ error: 'Erro no servidor' });
    }
    if (results.length === 0) return res.status(401).json({ ok: false, message: 'Credenciais inválidas' });
    return res.json({ ok: true, user: results[0] });
  });
});

app.post('/safe/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Faltam credenciais' });

  const sql = 'SELECT id, username, role FROM users WHERE username = ? AND password = ? LIMIT 1';
  connection.execute(sql, [username, password], (err, results) => {
    if (err) {
      console.error('Query error:', err);
      return res.status(500).json({ error: 'Erro no servidor' });
    }
    if (results.length === 0) return res.status(401).json({ ok: false, message: 'Credenciais inválidas' });
    return res.json({ ok: true, user: results[0] });
  });
});

app.get('/vuln/search', (req, res) => {
  const q = req.query.q || '';
  const sql = "SELECT id, name, description FROM products WHERE name LIKE '" + q + "%' LIMIT 50";
  console.log('[vuln/search] SQL gerada:', sql);
  connection.query(sql, (err, results) => {
    if (err) {
      console.error('Query error:', err);
      return res.status(500).json({ error: 'Erro no servidor' });
    }
    res.json({ count: results.length, results });
  });
});

app.get('/safe/search', (req, res) => {
  let q = req.query.q || '';
  if (q.length > 800) return res.status(400).json({ error: 'query muito longa' });

  const sql = 'SELECT id, name, description FROM products WHERE name LIKE ? LIMIT 50';
  const likeParam = '%' + q + '%';
  connection.execute(sql, [likeParam], (err, results) => {
    if (err) {
      console.error('Query error:', err);
      return res.status(500).json({ error: 'Erro no servidor' });
    }
    res.json({ count: results.length, results });
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`App rodando na porta ${PORT}`);
});
