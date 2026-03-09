import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import pinoHttp from 'pino-http';
import path from 'path';
import config from './config.js';
import logger from './logger.js';
import { pool, connectWithRetry, initDb } from './db.js';
import { generateQRCodes } from './qr.js';
import { requireAuth, signToken, verifyToken } from './auth.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/auth/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username',
      [username, hash]
    );
    return res.status(201).json({ token: signToken(rows[0]) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'username already exists' });
    }
    return res.status(500).json({ error: 'failed to register' });
  }
});

app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const { rows } = await pool.query('SELECT id, username, password_hash FROM users WHERE username = $1', [username]);
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'invalid credentials' });
  }

  return res.json({ token: signToken(user) });
});

app.post('/vote', async (req, res) => {
  const { choiceId, userToken } = req.body;

  try {
    const payload = verifyToken(userToken);
    const { rows: sessions } = await pool.query('SELECT ends_at FROM vote_session ORDER BY id DESC LIMIT 1');
    const activeSession = sessions[0];

    if (!activeSession || new Date(activeSession.ends_at) < new Date()) {
      return res.status(410).json({ error: 'vote session expired' });
    }

    await pool.query('INSERT INTO votes (user_id, choice_id) VALUES ($1, $2)', [payload.sub, choiceId]);
    return res.status(201).json({ ok: true });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'user already voted' });
    }
    return res.status(400).json({ error: 'invalid vote request' });
  }
});

app.get('/config', requireAuth, async (_req, res) => {
  const session = await pool.query('SELECT question, ends_at FROM vote_session ORDER BY id DESC LIMIT 1');
  const choices = await pool.query('SELECT id, label FROM choices ORDER BY id');

  return res.json({
    question: session.rows[0].question,
    voteEndsAt: session.rows[0].ends_at,
    choices: choices.rows.map((choice) => ({
      ...choice,
      qrCodeUrl: `/qrcodes/${choice.id}`
    }))
  });
});

app.get('/qrcodes/:choiceId', requireAuth, async (req, res) => {
  const choiceId = Number(req.params.choiceId);
  if (![1, 2, 3].includes(choiceId)) {
    return res.status(404).json({ error: 'choice not found' });
  }

  return res.sendFile(path.join(config.qrStoragePath, `choice-${choiceId}.png`));
});

app.get('/results', requireAuth, async (_req, res) => {
  const result = await pool.query(`
    SELECT c.id as "choiceId", c.label, COUNT(v.id)::int AS count
    FROM choices c
    LEFT JOIN votes v ON c.id = v.choice_id
    GROUP BY c.id, c.label
    ORDER BY c.id
  `);

  const totalVotes = result.rows.reduce((acc, row) => acc + row.count, 0);
  return res.json({ totalVotes, results: result.rows });
});

async function start() {
  await connectWithRetry();
  await initDb();
  await generateQRCodes();

  app.listen(config.port, () => {
    logger.info({ port: config.port }, 'Quizzy backend listening');
  });
}

start().catch((error) => {
  logger.error({ err: error }, 'Backend startup failed');
  process.exit(1);
});
