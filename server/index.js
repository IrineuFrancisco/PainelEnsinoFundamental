import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3005);
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = process.env.AULAS_DATA_DIR || path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'aulas.db');

let db = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function persistDatabase() {
  ensureDataDir();
  const binary = Buffer.from(db.export());
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, binary);
  fs.renameSync(tmpPath, DB_PATH);
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

const VALID_DIAS_SEMANA = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'];

function normalizeSala(value) {
  const str = String(value || '').trim().toLowerCase();
  if (str === '2' || str.includes('2')) return '2';
  return '1';
}

function normalizeDiaSemana(value) {
  const str = String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (str.startsWith('seg')) return 'segunda';
  if (str.startsWith('ter')) return 'terca';
  if (str.startsWith('qua')) return 'quarta';
  if (str.startsWith('qui')) return 'quinta';
  if (str.startsWith('sex')) return 'sexta';
  return 'segunda';
}

function formatAulaRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    sala: normalizeSala(row.sala),
    dia_semana: normalizeDiaSemana(row.dia_semana),
    periodo: row.periodo === 'tarde' ? 'tarde' : 'manha',
    ordem: Number(row.ordem) || 1,
    materia: String(row.materia || 'portugues'),
    disciplina: String(row.disciplina || ''),
    horario: String(row.horario || ''),
    cor: String(row.cor || 'pink'),
    ativo: Boolean(row.ativo),
    created_at: row.created_at || null,
    updated_at: row.updated_at || null
  };
}

async function initDatabase() {
  const SQL = await initSqlJs();
  ensureDataDir();

  const dbExisted = fs.existsSync(DB_PATH);
  if (dbExisted) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS aulas_periodo (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sala TEXT NOT NULL DEFAULT '1',
      dia_semana TEXT NOT NULL DEFAULT 'segunda',
      periodo TEXT NOT NULL CHECK (periodo IN ('manha', 'tarde')),
      ordem INTEGER NOT NULL DEFAULT 1,
      materia TEXT NOT NULL,
      disciplina TEXT NOT NULL,
      horario TEXT NOT NULL,
      cor TEXT NOT NULL DEFAULT 'pink',
      ativo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Migrações automáticas caso o aulas.db já existisse sem 'sala' ou 'dia_semana'
  let columns = queryAll('PRAGMA table_info(aulas_periodo)');
  const hasSalaCol = columns.some((c) => c.name === 'sala');
  if (!hasSalaCol) {
    db.run("ALTER TABLE aulas_periodo ADD COLUMN sala TEXT NOT NULL DEFAULT '1'");
    columns = queryAll('PRAGMA table_info(aulas_periodo)');
    persistDatabase();
  }

  const hasDiaSemanaCol = columns.some((c) => c.name === 'dia_semana');
  if (!hasDiaSemanaCol) {
    db.run("ALTER TABLE aulas_periodo ADD COLUMN dia_semana TEXT NOT NULL DEFAULT 'segunda'");
    // Replica as aulas já existentes (marcadas como 'segunda') para terça a sexta,
    // evitando que o painel fique vazio nos demais dias logo após a atualização.
    const existingRows = queryAll("SELECT * FROM aulas_periodo WHERE dia_semana = 'segunda'");
    for (const dia of ['terca', 'quarta', 'quinta', 'sexta']) {
      for (const row of existingRows) {
        db.run(
          `INSERT INTO aulas_periodo (sala, dia_semana, periodo, ordem, materia, disciplina, horario, cor, ativo, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            row.sala,
            dia,
            row.periodo,
            row.ordem,
            row.materia,
            row.disciplina,
            row.horario,
            row.cor,
            row.ativo,
            row.created_at,
            row.updated_at
          ]
        );
      }
    }
    persistDatabase();
  }

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_aulas_periodo_ordem
      ON aulas_periodo (sala, dia_semana, periodo, ativo, ordem, id);
  `);

  // Seed inicial somente quando o banco é criado pela primeira vez
  if (!dbExisted) {
    const countRow = queryOne('SELECT COUNT(*) AS total FROM aulas_periodo');
    if (!countRow || Number(countRow.total) === 0) {
      const defaults = [
        ['1', 'manha', 1, 'portugues', 'PORTUGUÊS', '7:00 ÀS 7:50', 'pink'],
        ['1', 'manha', 2, 'ciencias', 'CIÊNCIAS', '8:10 ÀS 9:00', 'green'],
        ['1', 'manha', 3, 'matematica', 'MATEMÁTICA', '9:00 ÀS 9:50', 'yellow'],
        ['1', 'tarde', 1, 'portugues', 'PORTUGUÊS', '13:00 ÀS 13:50', 'pink'],
        ['1', 'tarde', 2, 'ciencias', 'CIÊNCIAS', '14:20 ÀS 15:10', 'green'],
        ['1', 'tarde', 3, 'matematica', 'MATEMÁTICA', '15:10 ÀS 16:00', 'yellow'],
        ['2', 'manha', 1, 'matematica', 'MATEMÁTICA', '7:00 ÀS 7:50', 'yellow'],
        ['2', 'manha', 2, 'portugues', 'PORTUGUÊS', '8:10 ÀS 9:00', 'pink'],
        ['2', 'manha', 3, 'historia', 'HISTÓRIA', '9:00 ÀS 9:50', 'orange'],
        ['2', 'tarde', 1, 'geografia', 'GEOGRAFIA', '13:00 ÀS 13:50', 'blue'],
        ['2', 'tarde', 2, 'artes', 'ARTES', '14:20 ÀS 15:10', 'purple'],
        ['2', 'tarde', 3, 'ciencias', 'CIÊNCIAS', '15:10 ÀS 16:00', 'green']
      ];
      for (const dia of VALID_DIAS_SEMANA) {
        for (const [sala, periodo, ordem, materia, disciplina, horario, cor] of defaults) {
          db.run(
            `INSERT INTO aulas_periodo (sala, dia_semana, periodo, ordem, materia, disciplina, horario, cor, ativo)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [sala, dia, periodo, ordem, materia, disciplina, horario, cor]
          );
        }
      }
    }
    persistDatabase();
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Corpo da requisição muito grande'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

async function handleRequest(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';

  try {
    // Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      const countRow = queryOne('SELECT COUNT(*) AS total FROM aulas_periodo');
      sendJson(res, 200, {
        ok: true,
        engine: 'sqlite',
        dbPath: DB_PATH,
        totalAulas: Number(countRow?.total || 0)
      });
      return;
    }

    // GET /api/aulas
    if (req.method === 'GET' && pathname === '/api/aulas') {
      const salaParam = parsedUrl.searchParams.get('sala');
      const diaSemanaParam =
        parsedUrl.searchParams.get('dia_semana') || parsedUrl.searchParams.get('diaSemana');
      const periodo = parsedUrl.searchParams.get('periodo');
      const onlyActive = parsedUrl.searchParams.get('onlyActive') !== 'false';

      const conditions = [];
      const params = [];

      if (salaParam) {
        conditions.push('sala = ?');
        params.push(normalizeSala(salaParam));
      }
      if (diaSemanaParam) {
        conditions.push('dia_semana = ?');
        params.push(normalizeDiaSemana(diaSemanaParam));
      }
      if (periodo === 'manha' || periodo === 'tarde') {
        conditions.push('periodo = ?');
        params.push(periodo);
      }
      if (onlyActive) {
        conditions.push('ativo = 1');
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const rows = queryAll(
        `SELECT * FROM aulas_periodo ${where}
         ORDER BY
           sala ASC,
           CASE dia_semana
             WHEN 'segunda' THEN 1
             WHEN 'terca' THEN 2
             WHEN 'quarta' THEN 3
             WHEN 'quinta' THEN 4
             WHEN 'sexta' THEN 5
             ELSE 6
           END ASC,
           ordem ASC,
           id ASC`,
        params
      );

      sendJson(res, 200, {
        success: true,
        data: rows.map(formatAulaRow)
      });
      return;
    }

    // POST /api/aulas
    if (req.method === 'POST' && pathname === '/api/aulas') {
      const body = await readJsonBody(req);
      const sala = normalizeSala(body.sala);
      const periodo = body.periodo === 'tarde' ? 'tarde' : 'manha';
      const ordem = Math.max(1, Number(body.ordem) || 1);
      const materia = String(body.materia || 'portugues').trim();
      const disciplina = String(body.disciplina || '').trim().toUpperCase();
      const horario = String(body.horario || '').trim().toUpperCase();
      const cor = String(body.cor || 'pink').trim();
      const ativo = body.ativo === false ? 0 : 1;

      const rawDias =
        Array.isArray(body.dias_semana) && body.dias_semana.length > 0
          ? body.dias_semana
          : [body.dia_semana || 'segunda'];
      const diasUnicos = [...new Set(rawDias.map(normalizeDiaSemana))];

      if (!disciplina || !horario) {
        sendJson(res, 400, { success: false, error: 'Disciplina e horário são obrigatórios.' });
        return;
      }

      const now = new Date().toISOString();
      const createdList = [];
      for (const dia of diasUnicos) {
        db.run(
          `INSERT INTO aulas_periodo (sala, dia_semana, periodo, ordem, materia, disciplina, horario, cor, ativo, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [sala, dia, periodo, ordem, materia, disciplina, horario, cor, ativo, now, now]
        );
        const idRow = queryOne('SELECT last_insert_rowid() AS id');
        const created = queryOne('SELECT * FROM aulas_periodo WHERE id = ?', [idRow.id]);
        if (created) createdList.push(formatAulaRow(created));
      }
      persistDatabase();

      sendJson(res, 201, {
        success: true,
        data: createdList[0] || null,
        items: createdList
      });
      return;
    }

    // PATCH / PUT / DELETE /api/aulas/:id
    const idMatch = pathname.match(/^\/api\/aulas\/(\d+)$/);
    if (idMatch) {
      const id = Number(idMatch[1]);
      const existing = queryOne('SELECT * FROM aulas_periodo WHERE id = ?', [id]);
      if (!existing) {
        sendJson(res, 404, { success: false, error: 'Aula não encontrada.' });
        return;
      }

      if (req.method === 'PATCH' || req.method === 'PUT') {
        const body = await readJsonBody(req);
        const sala = body.sala !== undefined ? normalizeSala(body.sala) : normalizeSala(existing.sala);
        const dia_semana =
          body.dia_semana !== undefined
            ? normalizeDiaSemana(body.dia_semana)
            : normalizeDiaSemana(existing.dia_semana);
        const periodo =
          body.periodo !== undefined
            ? body.periodo === 'tarde'
              ? 'tarde'
              : 'manha'
            : existing.periodo;
        const ordem =
          body.ordem !== undefined ? Math.max(1, Number(body.ordem) || 1) : existing.ordem;
        const materia =
          body.materia !== undefined ? String(body.materia).trim() : existing.materia;
        const disciplina =
          body.disciplina !== undefined
            ? String(body.disciplina).trim().toUpperCase()
            : existing.disciplina;
        const horario =
          body.horario !== undefined
            ? String(body.horario).trim().toUpperCase()
            : existing.horario;
        const cor = body.cor !== undefined ? String(body.cor).trim() : existing.cor;
        const ativo =
          body.ativo !== undefined ? (body.ativo ? 1 : 0) : existing.ativo;
        const now = new Date().toISOString();

        db.run(
          `UPDATE aulas_periodo
             SET sala = ?, dia_semana = ?, periodo = ?, ordem = ?, materia = ?, disciplina = ?, horario = ?, cor = ?, ativo = ?, updated_at = ?
           WHERE id = ?`,
          [sala, dia_semana, periodo, ordem, materia, disciplina, horario, cor, ativo, now, id]
        );

        const updated = queryOne('SELECT * FROM aulas_periodo WHERE id = ?', [id]);
        persistDatabase();

        sendJson(res, 200, {
          success: true,
          data: formatAulaRow(updated)
        });
        return;
      }

      if (req.method === 'DELETE') {
        db.run('DELETE FROM aulas_periodo WHERE id = ?', [id]);
        persistDatabase();
        sendJson(res, 200, { success: true });
        return;
      }
    }

    sendJson(res, 404, { success: false, error: 'Rota não encontrada.' });
  } catch (err) {
    console.error('[SQLite API] Erro:', err);
    sendJson(res, 500, { success: false, error: err?.message || 'Erro interno no servidor SQLite.' });
  }
}

initDatabase()
  .then(() => {
    const server = http.createServer(handleRequest);
    server.listen(PORT, HOST, () => {
      console.log(`[SQLite API] Rodando em http://${HOST}:${PORT} | Banco: ${DB_PATH}`);
    });
  })
  .catch((err) => {
    console.error('[SQLite API] Falha ao iniciar banco SQLite:', err);
    process.exit(1);
  });
