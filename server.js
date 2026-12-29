import express from 'express';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('megasena.db');
db.exec(`CREATE TABLE IF NOT EXISTS cartoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cartao INTEGER NOT NULL,
  jogos TEXT NOT NULL,
  criado_em TEXT DEFAULT (datetime('now','localtime'))
)`);

// Atualiza bancos criados pela versão anterior, sem apagar os dados
if (!db.prepare('PRAGMA table_info(cartoes)').all().some((c) => c.name === 'nomes'))
  db.exec("ALTER TABLE cartoes ADD COLUMN nomes TEXT NOT NULL DEFAULT '[]'");

const jogoValido = (j) =>
  Array.isArray(j) && j.length === 6 && new Set(j).size === 6 &&
  j.every((n) => Number.isInteger(n) && n >= 1 && n <= 60);

const app = express();
app.use(express.json());

app.get('/api/cartoes', (req, res) => {
  const linhas = db.prepare('SELECT * FROM cartoes ORDER BY id DESC').all();
  res.json(linhas.map((l) => ({ ...l, jogos: JSON.parse(l.jogos), nomes: JSON.parse(l.nomes) })));
});

app.post('/api/cartoes', (req, res) => {
  const { nome, cartao, jogos, nomes } = req.body ?? {};
  if (!Array.isArray(nomes) || nomes.length !== 10 || !nomes.every((n) => typeof n === 'string'))
    return res.status(400).json({ erro: 'Nomes dos jogos inválidos.' });
  const limpo = typeof nome === 'string' ? nome.trim().slice(0, 80) : '';
  if (!limpo) return res.status(400).json({ erro: 'Digite o nome do jogador.' });
  if (!Number.isInteger(cartao) || cartao < 1 || cartao > 10 ||
      !Array.isArray(jogos) || jogos.length !== 10 || !jogos.every(jogoValido))
    return res.status(400).json({ erro: 'Cartão inválido.' });
  const r = db.prepare('INSERT INTO cartoes (nome, cartao, jogos, nomes) VALUES (?, ?, ?, ?)')
    .run(limpo, cartao, JSON.stringify(jogos), JSON.stringify(nomes.map((n) => n.trim().slice(0, 80))));
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});

app.use(express.static('dist'));
app.listen(3001, () => console.log('Servidor em http://localhost:3001'));
