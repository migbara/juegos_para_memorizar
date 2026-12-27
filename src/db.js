import Database from 'better-sqlite3';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const COUNTRY_DATA = JSON.parse(readFileSync(resolve(ROOT, 'data/countries.json'), 'utf8'));
const ELEMENT_DATA = JSON.parse(readFileSync(resolve(ROOT, 'data/elements.json'), 'utf8'));

export const ELEMENTS_DATASET = {
  slug: 'elementos-quimicos',
  name: 'Elementos químicos',
  description: 'Aprende los nombres, símbolos y propiedades de los 118 elementos.',
  icon: 'flask',
  modes: [
    { id: 'guess-symbol', label: 'Adivina el símbolo', prompt: 'name', answer: 'symbol' },
    { id: 'guess-element', label: 'Adivina el elemento', prompt: 'symbol', answer: 'name' },
  ],
  properties: [
    { id: 'name', label: 'Elemento' },
    { id: 'symbol', label: 'Símbolo' },
    { id: 'atomicNumber', label: 'Número atómico' },
    { id: 'category', label: 'Categoría' },
    { id: 'period', label: 'Periodo' },
    { id: 'group', label: 'Grupo' },
    { id: 'atomicMass', label: 'Masa atómica' },
    { id: 'block', label: 'Bloque' },
  ],
};

export const CAPITALS_DATASET = {
  slug: 'capitales',
  name: 'Capitales del mundo',
  description: 'Aprende los países soberanos y sus capitales.',
  icon: 'globe',
  modes: [
    { id: 'guess-country', label: 'Adivina el país', prompt: 'capital', answer: 'name' },
    { id: 'guess-capital', label: 'Adivina la capital', prompt: 'name', answer: 'capital' },
  ],
  properties: [
    { id: 'name', label: 'País' },
    { id: 'capital', label: 'Capital' },
    { id: 'continent', label: 'Continente' },
    { id: 'flag', label: 'Bandera' },
  ],
};

export function initializeDatabase(dbPath = resolve(ROOT, 'data/app.sqlite')) {
  const isMemoryDatabase = dbPath === ':memory:';
  const resolvedDbPath = isMemoryDatabase ? dbPath : resolve(dbPath);
  if (!isMemoryDatabase) mkdirSync(dirname(resolvedDbPath), { recursive: true });

  const isNewDatabase = !isMemoryDatabase && !existsSync(resolvedDbPath);
  const db = new Database(resolvedDbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  if (isNewDatabase) {
    const initializationSql = readFileSync(resolve(ROOT, 'data/app.sqlite.sql'), 'utf8');
    db.exec(initializationSql);
  } else if (isMemoryDatabase) {
    const initializationSql = readFileSync(resolve(ROOT, 'data/app.sqlite.sql'), 'utf8');
    db.exec(initializationSql);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
      session_version INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS datasets (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT NOT NULL,
      modes_json TEXT NOT NULL,
      properties_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS dataset_items (
      dataset_slug TEXT NOT NULL REFERENCES datasets(slug) ON DELETE CASCADE,
      item_id TEXT NOT NULL,
      properties_json TEXT NOT NULL,
      PRIMARY KEY (dataset_slug, item_id)
    );
    CREATE TABLE IF NOT EXISTS study_items (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      dataset_slug TEXT NOT NULL REFERENCES datasets(slug) ON DELETE CASCADE,
      mode TEXT NOT NULL,
      item_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      PRIMARY KEY (user_id, dataset_slug, mode, item_id)
    );
    CREATE TABLE IF NOT EXISTS game_sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      dataset_slug TEXT NOT NULL REFERENCES datasets(slug),
      mode TEXT NOT NULL,
      study_mode INTEGER NOT NULL DEFAULT 0,
      continent TEXT NOT NULL DEFAULT 'all',
      difficulty TEXT NOT NULL DEFAULT 'easy',
      show_atomic_number INTEGER NOT NULL DEFAULT 0 CHECK (show_atomic_number IN (0, 1)),
      timer_seconds INTEGER,
      requested_count TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      completed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS game_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
      position INTEGER NOT NULL,
      item_id TEXT NOT NULL,
      item_snapshot_json TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_option_id TEXT NOT NULL,
      selected_option_id TEXT,
      is_correct INTEGER,
      timed_out INTEGER NOT NULL DEFAULT 0,
      elapsed_ms INTEGER,
      shown_at INTEGER,
      answered_at TEXT,
      UNIQUE (game_id, position)
    );
    CREATE INDEX IF NOT EXISTS idx_game_sessions_user_date ON game_sessions(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_game_questions_game_position ON game_questions(game_id, position);
    CREATE INDEX IF NOT EXISTS idx_study_items_user_dataset ON study_items(user_id, dataset_slug, mode);
    CREATE TABLE IF NOT EXISTS web_sessions (
      sid TEXT PRIMARY KEY,
      sess TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_web_sessions_expiry ON web_sessions(expires_at);
  `);
  const userColumns = db.pragma('table_info(users)');
  if (!userColumns.some((column) => column.name === 'session_version')) {
    db.exec('ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0');
  }
  const gameColumns = db.pragma('table_info(game_sessions)');
  if (!gameColumns.some((column) => column.name === 'difficulty')) {
    db.exec("ALTER TABLE game_sessions ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'easy'");
  }
  if (!gameColumns.some((column) => column.name === 'show_atomic_number')) {
    db.exec('ALTER TABLE game_sessions ADD COLUMN show_atomic_number INTEGER NOT NULL DEFAULT 0 CHECK (show_atomic_number IN (0, 1))');
  }

  const insertDataset = db.prepare(`
    INSERT INTO datasets (slug, name, description, icon, modes_json, properties_json)
    VALUES (@slug, @name, @description, @icon, @modes, @properties)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      icon = excluded.icon,
      modes_json = excluded.modes_json,
      properties_json = excluded.properties_json
  `);
  const insertItem = db.prepare(`
    INSERT INTO dataset_items (dataset_slug, item_id, properties_json)
    VALUES (?, ?, ?)
    ON CONFLICT(dataset_slug, item_id) DO UPDATE SET properties_json = excluded.properties_json
  `);
  const seed = db.transaction(() => {
    insertDataset.run({
      slug: CAPITALS_DATASET.slug,
      name: CAPITALS_DATASET.name,
      description: CAPITALS_DATASET.description,
      icon: CAPITALS_DATASET.icon,
      modes: JSON.stringify(CAPITALS_DATASET.modes),
      properties: JSON.stringify(CAPITALS_DATASET.properties),
    });
    insertDataset.run({
      slug: ELEMENTS_DATASET.slug,
      name: ELEMENTS_DATASET.name,
      description: ELEMENTS_DATASET.description,
      icon: ELEMENTS_DATASET.icon,
      modes: JSON.stringify(ELEMENTS_DATASET.modes),
      properties: JSON.stringify(ELEMENTS_DATASET.properties),
    });
    for (const country of COUNTRY_DATA) {
      insertItem.run(CAPITALS_DATASET.slug, country.id, JSON.stringify(country));
    }
    for (const element of ELEMENT_DATA) {
      insertItem.run(ELEMENTS_DATASET.slug, element.id, JSON.stringify(element));
    }
    db.prepare('DELETE FROM web_sessions WHERE expires_at <= ?').run(Date.now());
  });
  seed();
  return db;
}

export function getDataset(db, slug) {
  const row = db.prepare('SELECT * FROM datasets WHERE slug = ?').get(slug);
  if (!row) return null;
  return {
    slug: row.slug,
    name: row.name,
    description: row.description,
    icon: row.icon,
    modes: JSON.parse(row.modes_json),
    properties: JSON.parse(row.properties_json),
  };
}

export function getItems(db, datasetSlug) {
  return db.prepare('SELECT item_id AS id, properties_json FROM dataset_items WHERE dataset_slug = ?')
    .all(datasetSlug)
    .map((row) => ({ id: row.id, ...JSON.parse(row.properties_json) }));
}
