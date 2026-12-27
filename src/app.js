import { randomBytes, randomUUID } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { getDataset, getItems, initializeDatabase } from './db.js';
import { SQLiteSessionStore } from './session-store.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SESSION_COOKIE = 'capitales.sid';
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,30}$/;
const CONTINENTS = ['Africa', 'America', 'Asia', 'Europe', 'Oceania'];

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.' },
});

function sendError(res, status, message, code) {
  return res.status(status).json({ error: message, ...(code ? { code } : {}) });
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    active: Boolean(user.active),
    mustChangePassword: Boolean(user.must_change_password),
    createdAt: user.created_at,
  };
}

function validatePassword(password) {
  return typeof password === 'string'
    && password.length >= PASSWORD_MIN_LENGTH
    && Buffer.byteLength(password, 'utf8') <= PASSWORD_MAX_LENGTH;
}

function safeJson(value, fallback = []) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function shuffle(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function getMode(dataset, modeId) {
  return dataset?.modes.find((mode) => mode.id === modeId) ?? null;
}

function getSessionUser(db, req) {
  if (!req.session?.userId) return null;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  if (!user || !user.active || req.session.sessionVersion !== user.session_version) return null;
  return user;
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function readGameSession(db, userId, gameId) {
  return db.prepare('SELECT * FROM game_sessions WHERE id = ? AND user_id = ?').get(gameId, userId);
}

function setGameCompleted(db, gameId) {
  db.prepare(`
    UPDATE game_sessions
    SET status = 'completed', completed_at = COALESCE(completed_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    WHERE id = ? AND status = 'active'
  `).run(gameId);
}

function presentQuestion(db, userId, game, dataset, mode) {
  if (game.status === 'completed') return null;
  let question = db.prepare(`
    SELECT * FROM game_questions
    WHERE game_id = ? AND answered_at IS NULL
    ORDER BY position ASC LIMIT 1
  `).get(game.id);
  if (!question) {
    setGameCompleted(db, game.id);
    return null;
  }
  if (!question.shown_at) {
    db.prepare('UPDATE game_questions SET shown_at = ? WHERE id = ? AND shown_at IS NULL').run(Date.now(), question.id);
    question = { ...question, shown_at: Date.now() };
  }
  const item = safeJson(question.item_snapshot_json, {});
  const marked = Boolean(db.prepare(`
    SELECT 1 FROM study_items
    WHERE user_id = ? AND dataset_slug = ? AND mode = ? AND item_id = ?
  `).get(userId, game.dataset_slug, game.mode, question.item_id));
  let prompt;
  if (mode.id === 'guess-country') {
    prompt = { type: 'capital', text: item.capital };
  } else if (mode.id === 'guess-capital') {
    prompt = { type: 'country', text: item.name, flag: item.flag };
  } else if (mode.id === 'guess-symbol') {
    prompt = { type: 'element-name', text: item.name, atomicNumber: item.showAtomicNumber ? item.atomicNumber : null, category: item.category, period: item.period };
  } else if (mode.id === 'guess-element') {
    prompt = { type: 'element-symbol', text: item.symbol, atomicNumber: item.showAtomicNumber ? item.atomicNumber : null, category: item.category, period: item.period };
  } else {
    const promptField = mode.prompt;
    prompt = { type: 'property', text: item[promptField] ?? item.name };
  }
  return {
    id: question.position,
    itemId: question.item_id,
    position: question.position + 1,
    total: game.question_count,
    prompt,
    options: safeJson(question.options_json),
    marked,
    timerSeconds: game.timer_seconds,
    mode: game.mode,
  };
}

function buildOptions(items, target, answerField, modeId) {
  const answerLabel = String(target[answerField] ?? '').trim();
  const correct = { id: target.id, label: answerLabel, ...(modeId === 'guess-country' ? { flag: target.flag } : {}) };
  const seen = new Set([answerLabel.toLocaleLowerCase()]);
  const candidates = [];
  for (const item of items) {
    if (item.id === target.id) continue;
    const label = String(item[answerField] ?? '').trim();
    if (!label || seen.has(label.toLocaleLowerCase())) continue;
    seen.add(label.toLocaleLowerCase());
    candidates.push({ id: item.id, label, ...(modeId === 'guess-country' ? { flag: item.flag } : {}) });
  }
  if (!answerLabel || candidates.length < 2) throw new Error(`No hay suficientes opciones únicas para ${target.id}`);
  return shuffle([correct, ...shuffle(candidates).slice(0, 2)]);
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return sendError(res, 403, 'Esta sección es solo para el superusuario.');
  return next();
}

export function createApp({ dbPath, sessionSecret, trustProxy = false } = {}) {
  const resolvedDbPath = dbPath ?? process.env.DB_PATH ?? resolve(ROOT, 'data/app.sqlite');
  const db = initializeDatabase(resolvedDbPath);
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';
  const secret = sessionSecret ?? process.env.SESSION_SECRET ?? (isProduction ? '' : randomBytes(32).toString('hex'));
  if (!secret) throw new Error('Define SESSION_SECRET en el entorno de producción.');
  if (trustProxy || isProduction) app.set('trust proxy', 1);

  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }));
  app.use(express.json({ limit: '32kb' }));
  app.use(session({
    name: SESSION_COOKIE,
    secret,
    store: new SQLiteSessionStore(db),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: 8 * 60 * 60 * 1000,
    },
  }));

  app.use('/api', (req, res, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (!origin) return next();
    try {
      const originUrl = new URL(origin);
      if (originUrl.origin !== `${req.protocol}://${req.get('host')}`) return sendError(res, 403, 'Origen de la petición no permitido.');
    } catch {
      return sendError(res, 403, 'Origen de la petición no válido.');
    }
    return next();
  });

  const requireUser = (req, res, next) => {
    const user = getSessionUser(db, req);
    if (!user) {
      if (req.session?.userId) {
        req.session.destroy(() => {});
        res.clearCookie(SESSION_COOKIE);
      }
      return sendError(res, 401, 'Inicia sesión para continuar.', 'AUTH_REQUIRED');
    }
    req.user = user;
    return next();
  };
  const requireChangedPassword = (req, res, next) => {
    if (req.user.must_change_password) {
      return sendError(res, 428, 'Debes cambiar la contraseña temporal antes de continuar.', 'PASSWORD_CHANGE_REQUIRED');
    }
    return next();
  };

  app.post('/api/auth/register', loginLimiter, async (req, res, next) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = req.body?.password;
      if (!USERNAME_PATTERN.test(username)) {
        return sendError(res, 400, 'El usuario debe tener entre 3 y 30 caracteres: letras, números, punto, guion o guion bajo.');
      }
      if (!validatePassword(password)) {
        return sendError(res, 400, `La contraseña debe tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} bytes.`);
      }
      const passwordHash = await bcrypt.hash(password, 12);
      let result;
      try {
        result = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, passwordHash);
      } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return sendError(res, 409, 'Ese nombre de usuario ya está registrado.');
        throw error;
      }
      await regenerateSession(req);
      const createdUser = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      req.session.userId = createdUser.id;
      req.session.sessionVersion = createdUser.session_version;
      return res.status(201).json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid)) });
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = req.body?.password;
      if (!username || typeof password !== 'string') return sendError(res, 400, 'Introduce usuario y contraseña.');
      const user = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE').get(username);
      const matches = user && user.active ? await bcrypt.compare(password, user.password_hash) : false;
      if (!matches) return sendError(res, 401, 'El usuario o la contraseña no son correctos.');
      await regenerateSession(req);
      req.session.userId = user.id;
      req.session.sessionVersion = user.session_version;
      return res.json({ user: publicUser(user) });
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/auth/logout', async (req, res, next) => {
    try {
      if (req.session) await destroySession(req);
      res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'lax', secure: isProduction });
      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/auth/me', requireUser, (req, res) => res.json({ user: publicUser(req.user) }));

  app.post('/api/auth/change-password', requireUser, async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      if (!validatePassword(newPassword)) {
        return sendError(res, 400, `La nueva contraseña debe tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} bytes.`);
      }
      if (!req.user.must_change_password) {
        if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, req.user.password_hash))) {
          return sendError(res, 400, 'La contraseña actual no es correcta.');
        }
      }
      if (currentPassword && currentPassword === newPassword) return sendError(res, 400, 'La nueva contraseña debe ser distinta de la actual.');
      const passwordHash = await bcrypt.hash(newPassword, 12);
      db.prepare(`
        UPDATE users SET password_hash = ?, must_change_password = 0, session_version = session_version + 1,
          updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ?
      `).run(passwordHash, req.user.id);
      const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      await regenerateSession(req);
      req.session.userId = updatedUser.id;
      req.session.sessionVersion = updatedUser.session_version;
      return res.json({ ok: true, user: publicUser(updatedUser) });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api', requireUser);

  app.get('/api/datasets', requireChangedPassword, (req, res) => {
    const rows = db.prepare('SELECT * FROM datasets ORDER BY name').all();
    return res.json({ datasets: rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      description: row.description,
      icon: row.icon,
      modes: JSON.parse(row.modes_json),
      properties: JSON.parse(row.properties_json),
      itemCount: db.prepare('SELECT COUNT(*) AS count FROM dataset_items WHERE dataset_slug = ?').get(row.slug).count,
      continentCounts: getItems(db, row.slug).reduce((counts, item) => {
        if (item.continent) counts[item.continent] = (counts[item.continent] ?? 0) + 1;
        return counts;
      }, {}),
    })) });
  });

  app.get('/api/me', (req, res) => res.json({ user: publicUser(req.user) }));

  app.get('/api/study', requireChangedPassword, (req, res) => {
    const datasetSlug = String(req.query.dataset ?? 'capitales');
    const modeId = String(req.query.mode ?? 'guess-country');
    const continent = String(req.query.continent ?? 'all');
    const dataset = getDataset(db, datasetSlug);
    const mode = getMode(dataset, modeId);
    if (!dataset || !mode) return sendError(res, 404, 'No se encontró ese conjunto o modo.');
    const rows = db.prepare(`
      SELECT si.item_id, si.created_at, di.properties_json
      FROM study_items si
      JOIN dataset_items di ON di.dataset_slug = si.dataset_slug AND di.item_id = si.item_id
      WHERE si.user_id = ? AND si.dataset_slug = ? AND si.mode = ?
      ORDER BY si.created_at DESC
    `).all(req.user.id, datasetSlug, modeId);
    const items = rows
      .map((row) => ({ id: row.item_id, createdAt: row.created_at, ...JSON.parse(row.properties_json) }))
      .filter((item) => datasetSlug !== 'capitales' || continent === 'all' || item.continent === continent);
    return res.json({ dataset: datasetSlug, mode: modeId, continent, items });
  });

  app.put('/api/study/:dataset/:mode/:itemId', requireChangedPassword, (req, res) => {
    const { dataset: datasetSlug, mode: modeId, itemId } = req.params;
    const marked = req.body?.marked;
    if (typeof marked !== 'boolean') return sendError(res, 400, 'Indica si la pregunta debe quedar marcada.');
    const dataset = getDataset(db, datasetSlug);
    if (!getMode(dataset, modeId)) return sendError(res, 404, 'No se encontró ese conjunto o modo.');
    if (!db.prepare('SELECT 1 FROM dataset_items WHERE dataset_slug = ? AND item_id = ?').get(datasetSlug, itemId)) {
      return sendError(res, 404, 'No se encontró la pregunta.');
    }
    if (marked) {
      db.prepare(`
        INSERT OR IGNORE INTO study_items (user_id, dataset_slug, mode, item_id)
        VALUES (?, ?, ?, ?)
      `).run(req.user.id, datasetSlug, modeId, itemId);
    } else {
      db.prepare('DELETE FROM study_items WHERE user_id = ? AND dataset_slug = ? AND mode = ? AND item_id = ?')
        .run(req.user.id, datasetSlug, modeId, itemId);
    }
    return res.json({ marked });
  });

  app.post('/api/games', requireChangedPassword, (req, res) => {
    const datasetSlug = typeof req.body?.dataset === 'string' ? req.body.dataset : 'capitales';
    const modeId = req.body?.mode;
    const studyMode = req.body?.studyMode === true;
    const continent = req.body?.continent ?? 'all';
    const difficulty = req.body?.difficulty === 'hard' ? 'hard' : 'easy';
    const showAtomicNumber = req.body?.showAtomicNumber === true;
    const requestedCount = req.body?.count;
    const timerSeconds = req.body?.timerSeconds === 10 ? 10 : null;
    const dataset = getDataset(db, datasetSlug);
    const mode = getMode(dataset, modeId);
    if (!dataset || !mode) return sendError(res, 400, 'Elige un conjunto y un modo válidos.');
    if (datasetSlug === 'capitales' && continent !== 'all' && !CONTINENTS.includes(continent)) return sendError(res, 400, 'El continente seleccionado no es válido.');
    const validCounts = datasetSlug === 'elementos-quimicos'
      ? ['10', '20', '50', 'all', 10, 20, 50]
      : ['10', '20', 'all', 10, 20];
    if (!validCounts.includes(requestedCount)) {
      return sendError(res, 400, datasetSlug === 'elementos-quimicos'
        ? 'Elige 10, 20, 50 o todas las preguntas.'
        : 'Elige 10, 20 o todas las preguntas.');
    }

    const allItems = getItems(db, datasetSlug);
    const studyIds = studyMode
      ? new Set(db.prepare('SELECT item_id FROM study_items WHERE user_id = ? AND dataset_slug = ? AND mode = ?')
        .all(req.user.id, datasetSlug, modeId).map((row) => row.item_id))
      : null;
    const eligible = allItems.filter((item) => (
      (datasetSlug !== 'capitales' || continent === 'all' || item.continent === continent)
      && (datasetSlug !== 'elementos-quimicos'
        || difficulty === 'hard'
        || (item.category !== 'Lantánidos'
          && item.category !== 'Actínidos'
          && item.atomicNumber < 104))
    ) && (!studyMode || studyIds.has(item.id)));
    if (studyMode && eligible.length === 0) return sendError(res, 400, 'Todavía no tienes preguntas guardadas para este modo y filtro.');
    if (eligible.length === 0) return sendError(res, 400, 'No hay preguntas disponibles con ese filtro.');

    const selected = shuffle(eligible).slice(0, requestedCount === 'all' ? eligible.length : Math.min(Number(requestedCount), eligible.length));
    const gameId = randomUUID();
    const requestedText = String(requestedCount);
    const insertSession = db.prepare(`
      INSERT INTO game_sessions (id, user_id, dataset_slug, mode, study_mode, continent, difficulty, show_atomic_number, timer_seconds, requested_count, question_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertQuestion = db.prepare(`
      INSERT INTO game_questions (game_id, position, item_id, item_snapshot_json, options_json, correct_option_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const createGame = db.transaction(() => {
      insertSession.run(gameId, req.user.id, datasetSlug, modeId, studyMode ? 1 : 0, continent,
        datasetSlug === 'elementos-quimicos' ? difficulty : 'easy',
        datasetSlug === 'elementos-quimicos' && showAtomicNumber ? 1 : 0,
        timerSeconds, requestedText, selected.length);
      selected.forEach((item, index) => {
        const options = buildOptions(allItems, item, mode.answer, modeId);
        const itemSnapshot = datasetSlug === 'elementos-quimicos'
          ? { ...item, showAtomicNumber, difficulty }
          : item;
        insertQuestion.run(gameId, index, item.id, JSON.stringify(itemSnapshot), JSON.stringify(options), item.id);
      });
    });
    createGame();
    const game = readGameSession(db, req.user.id, gameId);
    return res.status(201).json({
      game: { id: game.id, mode: game.mode, studyMode, continent, difficulty: datasetSlug === 'elementos-quimicos' ? difficulty : null, showAtomicNumber: datasetSlug === 'elementos-quimicos' ? showAtomicNumber : false, timerSeconds, total: game.question_count },
      question: presentQuestion(db, req.user.id, game, dataset, mode),
    });
  });

  app.get('/api/games/:gameId/current', requireChangedPassword, (req, res) => {
    const game = readGameSession(db, req.user.id, req.params.gameId);
    if (!game) return sendError(res, 404, 'No se encontró la partida.');
    const dataset = getDataset(db, game.dataset_slug);
    const mode = getMode(dataset, game.mode);
    return res.json({ question: presentQuestion(db, req.user.id, game, dataset, mode) });
  });

  app.post('/api/games/:gameId/answer', requireChangedPassword, (req, res) => {
    const game = readGameSession(db, req.user.id, req.params.gameId);
    if (!game) return sendError(res, 404, 'No se encontró la partida.');
    if (game.status !== 'active') return sendError(res, 409, 'La partida ya terminó.');
    const question = db.prepare(`
      SELECT * FROM game_questions WHERE game_id = ? AND answered_at IS NULL ORDER BY position ASC LIMIT 1
    `).get(game.id);
    if (!question) return sendError(res, 409, 'No hay una pregunta pendiente.');
    if (!question.shown_at) return sendError(res, 409, 'Carga la pregunta antes de responder.');

    const now = Date.now();
    const elapsed = Math.max(0, now - question.shown_at);
    const timerExpired = game.timer_seconds && elapsed >= game.timer_seconds * 1000 - 250;
    let timedOut = req.body?.timedOut === true;
    let selectedId = req.body?.optionId;
    if (game.timer_seconds && (timerExpired || timedOut)) {
      if (!timerExpired) return res.status(409).json({ error: 'Aún queda tiempo para responder.', retryAfterMs: Math.max(100, game.timer_seconds * 1000 - elapsed) });
      timedOut = true;
      selectedId = null;
    } else {
      timedOut = false;
      if (typeof selectedId !== 'string') return sendError(res, 400, 'Selecciona una de las opciones.');
      const options = safeJson(question.options_json);
      if (!options.some((option) => option.id === selectedId)) return sendError(res, 400, 'La opción elegida no pertenece a esta pregunta.');
    }

    const correct = !timedOut && selectedId === question.correct_option_id;
    const options = safeJson(question.options_json);
    const correctOption = options.find((option) => option.id === question.correct_option_id);
    const selectedOption = options.find((option) => option.id === selectedId) ?? null;
    const item = safeJson(question.item_snapshot_json, {});
    const record = db.transaction(() => {
      db.prepare(`
        UPDATE game_questions SET selected_option_id = ?, is_correct = ?, timed_out = ?, elapsed_ms = ?,
          answered_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ? AND answered_at IS NULL
      `).run(selectedId ?? null, correct ? 1 : 0, timedOut ? 1 : 0, elapsed, question.id);
      if (correct) db.prepare('UPDATE game_sessions SET score = score + 1 WHERE id = ?').run(game.id);
      else db.prepare(`
        INSERT OR IGNORE INTO study_items (user_id, dataset_slug, mode, item_id)
        VALUES (?, ?, ?, ?)
      `).run(req.user.id, game.dataset_slug, game.mode, question.item_id);
      const answered = db.prepare('SELECT COUNT(*) AS count FROM game_questions WHERE game_id = ? AND answered_at IS NOT NULL').get(game.id).count;
      if (answered >= game.question_count) setGameCompleted(db, game.id);
      const marked = Boolean(db.prepare(`
        SELECT 1 FROM study_items WHERE user_id = ? AND dataset_slug = ? AND mode = ? AND item_id = ?
      `).get(req.user.id, game.dataset_slug, game.mode, question.item_id));
      return { answered, marked };
    })();

    return res.json({
      correct,
      timedOut,
      selected: selectedOption,
      correctAnswer: correctOption,
      note: item.note || '',
      marked: record.marked,
      progress: { answered: record.answered, total: game.question_count, score: game.score + (correct ? 1 : 0) },
      isLast: record.answered >= game.question_count,
    });
  });

  app.get('/api/games/:gameId/summary', requireChangedPassword, (req, res) => {
    const game = readGameSession(db, req.user.id, req.params.gameId);
    if (!game) return sendError(res, 404, 'No se encontró la partida.');
    if (game.status !== 'completed') return sendError(res, 409, 'La partida aún no ha terminado.');
    const questions = db.prepare('SELECT * FROM game_questions WHERE game_id = ? ORDER BY position').all(game.id);
    const results = questions.map((question) => {
      const item = safeJson(question.item_snapshot_json, {});
      const options = safeJson(question.options_json);
      return {
        itemId: question.item_id,
        item,
        options,
        selected: options.find((option) => option.id === question.selected_option_id) ?? null,
        correctAnswer: options.find((option) => option.id === question.correct_option_id),
        correct: Boolean(question.is_correct),
        marked: Boolean(db.prepare(`
          SELECT 1 FROM study_items WHERE user_id = ? AND dataset_slug = ? AND mode = ? AND item_id = ?
        `).get(req.user.id, game.dataset_slug, game.mode, question.item_id)),
        timedOut: Boolean(question.timed_out),
        elapsedMs: question.elapsed_ms,
      };
    });
    return res.json({
      game: {
        id: game.id,
        dataset: game.dataset_slug,
        mode: game.mode,
        studyMode: Boolean(game.study_mode),
        continent: game.continent,
        difficulty: game.difficulty,
        showAtomicNumber: Boolean(game.show_atomic_number),
        timerSeconds: game.timer_seconds,
        total: game.question_count,
        score: game.score,
        createdAt: game.created_at,
        completedAt: game.completed_at,
      },
      results,
    });
  });

  app.get('/api/stats', requireChangedPassword, (req, res) => {
    const datasetSlug = String(req.query.dataset ?? 'capitales');
    const modeId = String(req.query.mode ?? 'guess-country');
    const dataset = getDataset(db, datasetSlug);
    if (!getMode(dataset, modeId)) return sendError(res, 404, 'No se encontró ese conjunto o modo.');

    const aggregate = db.prepare(`
      SELECT COUNT(DISTINCT CASE WHEN gq.id IS NOT NULL THEN gs.id END) AS games,
        COUNT(gq.id) AS answers,
        COALESCE(SUM(CASE WHEN gq.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct,
        COALESCE(SUM(CASE WHEN gq.timed_out = 1 THEN 1 ELSE 0 END), 0) AS timed_out
      FROM game_sessions gs
      LEFT JOIN game_questions gq ON gq.game_id = gs.id AND gq.answered_at IS NOT NULL
      WHERE gs.user_id = ? AND gs.dataset_slug = ? AND gs.mode = ?
    `).get(req.user.id, datasetSlug, modeId);
    const marked = db.prepare('SELECT COUNT(*) AS count FROM study_items WHERE user_id = ? AND dataset_slug = ? AND mode = ?')
      .get(req.user.id, datasetSlug, modeId).count;
    const trendRows = db.prepare(`
      SELECT date(gs.created_at) AS day,
        COUNT(gq.id) AS answers,
        COALESCE(SUM(CASE WHEN gq.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct
      FROM game_sessions gs
      JOIN game_questions gq ON gq.game_id = gs.id AND gq.answered_at IS NOT NULL
      WHERE gs.user_id = ? AND gs.dataset_slug = ? AND gs.mode = ?
        AND gs.created_at >= date('now', '-29 days')
      GROUP BY date(gs.created_at) ORDER BY day
    `).all(req.user.id, datasetSlug, modeId);
    const itemRows = db.prepare(`
      SELECT gq.item_id, gq.item_snapshot_json,
        COUNT(gq.id) AS answers,
        COALESCE(SUM(CASE WHEN gq.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct,
        COALESCE(SUM(CASE WHEN gq.is_correct = 0 THEN 1 ELSE 0 END), 0) AS incorrect
      FROM game_sessions gs
      JOIN game_questions gq ON gq.game_id = gs.id AND gq.answered_at IS NOT NULL
      WHERE gs.user_id = ? AND gs.dataset_slug = ? AND gs.mode = ?
      GROUP BY gq.item_id
    `).all(req.user.id, datasetSlug, modeId);
    const attempts = new Map(itemRows.map((row) => [row.item_id, row]));
    const itemStats = getItems(db, datasetSlug).map((item) => {
      const row = attempts.get(item.id);
      return {
        id: item.id,
        name: item.name,
        symbol: item.symbol,
        atomicNumber: item.atomicNumber,
        category: item.category,
        period: item.period,
        capital: item.capital,
        flag: item.flag,
        continent: item.continent,
        answers: row?.answers ?? 0,
        correct: row?.correct ?? 0,
        incorrect: row?.incorrect ?? 0,
        accuracy: row?.answers ? Math.round((row.correct / row.answers) * 100) : null,
      };
    }).sort((a, b) => {
      if (a.answers !== b.answers) return b.answers - a.answers;
      return a.name.localeCompare(b.name, 'es');
    });
    const history = db.prepare(`
      SELECT gs.id, gs.mode, gs.study_mode, gs.continent, gs.timer_seconds, gs.question_count, gs.score,
        gs.status, gs.created_at, gs.completed_at,
        COUNT(gq.id) AS answered,
        COALESCE(SUM(CASE WHEN gq.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct
      FROM game_sessions gs
      LEFT JOIN game_questions gq ON gq.game_id = gs.id AND gq.answered_at IS NOT NULL
      WHERE gs.user_id = ? AND gs.dataset_slug = ? AND gs.mode = ?
      GROUP BY gs.id HAVING COUNT(gq.id) > 0 ORDER BY gs.created_at DESC LIMIT 50
    `).all(req.user.id, datasetSlug, modeId);
    const games = Number(aggregate.games);
    const answers = Number(aggregate.answers);
    const correct = Number(aggregate.correct);
    return res.json({
      dataset: datasetSlug,
      mode: modeId,
      summary: {
        games,
        answers,
        correct,
        incorrect: answers - correct,
        timedOut: Number(aggregate.timed_out),
        accuracy: answers ? Math.round((correct / answers) * 100) : 0,
        marked,
      },
      trend: trendRows,
      items: itemStats,
      history,
    });
  });

  app.get('/api/admin/users', requireChangedPassword, requireAdmin, (req, res) => {
    const users = db.prepare(`
      SELECT u.id, u.username, u.role, u.active, u.must_change_password, u.created_at,
        COUNT(DISTINCT gs.id) AS games
      FROM users u LEFT JOIN game_sessions gs ON gs.user_id = u.id
      GROUP BY u.id ORDER BY u.created_at DESC
    `).all().map((user) => ({ ...user, active: Boolean(user.active), mustChangePassword: Boolean(user.must_change_password) }));
    return res.json({ users });
  });

  app.get('/api/admin/users/:userId', requireChangedPassword, requireAdmin, (req, res) => {
    const user = db.prepare('SELECT id, username, role, active, must_change_password, created_at FROM users WHERE id = ?')
      .get(Number(req.params.userId));
    if (!user) return sendError(res, 404, 'No se encontró el usuario.');
    const games = db.prepare(`
      SELECT id, dataset_slug, mode, study_mode, continent, timer_seconds, question_count, score, status, created_at, completed_at
      FROM game_sessions WHERE user_id = ? ORDER BY created_at DESC
    `).all(user.id);
    const getAnswers = db.prepare(`
      SELECT position, item_id, item_snapshot_json, selected_option_id, correct_option_id,
        options_json, is_correct, timed_out, elapsed_ms, answered_at
      FROM game_questions WHERE game_id = ? ORDER BY position
    `);
    return res.json({
      user: { ...user, active: Boolean(user.active), mustChangePassword: Boolean(user.must_change_password) },
      games: games.map((game) => ({
        ...game,
        studyMode: Boolean(game.study_mode),
        answers: getAnswers.all(game.id).map((answer) => {
          const options = safeJson(answer.options_json);
          return {
            position: answer.position + 1,
            item: safeJson(answer.item_snapshot_json, {}),
            selected: options.find((option) => option.id === answer.selected_option_id) ?? null,
            correctAnswer: options.find((option) => option.id === answer.correct_option_id) ?? null,
            correct: answer.is_correct === null ? null : Boolean(answer.is_correct),
            timedOut: Boolean(answer.timed_out),
            elapsedMs: answer.elapsed_ms,
            answeredAt: answer.answered_at,
          };
        }),
      })),
    });
  });

  app.patch('/api/admin/users/:userId/active', requireChangedPassword, requireAdmin, (req, res) => {
    const userId = Number(req.params.userId);
    const active = req.body?.active;
    if (!Number.isInteger(userId) || typeof active !== 'boolean') return sendError(res, 400, 'Datos de cuenta no válidos.');
    if (userId === req.user.id && !active) return sendError(res, 400, 'No puedes desactivar tu propia cuenta de superusuario.');
    const result = db.prepare(`
      UPDATE users SET active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?
    `).run(active ? 1 : 0, userId);
    if (!result.changes) return sendError(res, 404, 'No se encontró el usuario.');
    return res.json({ active });
  });

  app.post('/api/admin/users/:userId/reset-password', requireChangedPassword, requireAdmin, async (req, res, next) => {
    try {
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) return sendError(res, 400, 'Usuario no válido.');
      if (userId === req.user.id) return sendError(res, 400, 'Cambia tu contraseña desde los ajustes de cuenta.');
      const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
      if (!user) return sendError(res, 404, 'No se encontró el usuario.');
      const temporaryPassword = randomBytes(10).toString('base64url');
      const passwordHash = await bcrypt.hash(temporaryPassword, 12);
      db.prepare(`
        UPDATE users SET password_hash = ?, must_change_password = 1, session_version = session_version + 1,
          updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?
      `).run(passwordHash, userId);
      return res.json({ temporaryPassword });
    } catch (error) {
      return next(error);
    }
  });

  app.use('/flags', express.static(resolve(ROOT, 'node_modules/flag-icons/flags/4x3'), { maxAge: '7d', immutable: true }));
  app.use(express.static(resolve(ROOT, 'public'), { index: false, maxAge: isProduction ? '1h' : 0 }));
  app.get('/api/*splat', (req, res) => sendError(res, 404, 'No se encontró ese recurso.'));
  app.get('*splat', (req, res) => res.sendFile(resolve(ROOT, 'public/index.html')));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error?.type === 'entity.parse.failed') return sendError(res, 400, 'El cuerpo de la petición no es JSON válido.');
    console.error(error);
    return sendError(res, 500, 'Ha ocurrido un error interno.');
  });
  app.locals.db = db;
  app.locals.close = () => db.close();
  return app;
}
