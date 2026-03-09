import pg from 'pg';
import config from './config.js';
import logger from './logger.js';

const { Pool } = pg;

export const pool = new Pool({ connectionString: config.dbUrl });

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function connectWithRetry() {
  let attempt = 0;
  while (attempt < config.dbMaxRetries) {
    attempt += 1;
    try {
      await pool.query('SELECT 1');
      logger.info({ attempt }, 'Database connection established');
      return;
    } catch (error) {
      logger.warn({ attempt, err: error.message }, 'Database not ready yet');
      await sleep(config.dbRetryIntervalMs);
    }
  }

  throw new Error('Failed to connect to database after retries');
}

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS choices (
      id INTEGER PRIMARY KEY,
      label VARCHAR(50) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS votes (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL UNIQUE,
      choice_id INTEGER NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (choice_id) REFERENCES choices(id)
    );

    CREATE TABLE IF NOT EXISTS vote_session (
      id SERIAL PRIMARY KEY,
      question TEXT NOT NULL,
      starts_at TIMESTAMP NOT NULL,
      ends_at TIMESTAMP NOT NULL
    );
  `);

  await pool.query('TRUNCATE TABLE votes RESTART IDENTITY');
  await pool.query('DELETE FROM choices');

  for (const choice of config.choices) {
    await pool.query('INSERT INTO choices (id, label) VALUES ($1, $2)', [choice.id, choice.label]);
  }

  await pool.query('INSERT INTO vote_session (question, starts_at, ends_at) VALUES ($1, NOW(), $2)', [config.question, config.voteEndsAt]);
}
