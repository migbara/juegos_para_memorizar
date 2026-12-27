import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { initializeDatabase } from '../src/db.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let app;
let agent;
let db;

test('crea una base nueva desde app.sqlite.sql sin datos personales', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'capitales-init-'));
  const dbPath = join(directory, 'app.sqlite');
  const freshDb = initializeDatabase(dbPath);
  try {
    assert.equal(freshDb.prepare('SELECT COUNT(*) AS count FROM dataset_items').get().count, 313);
    assert.equal(freshDb.prepare("SELECT COUNT(*) AS count FROM dataset_items WHERE dataset_slug = 'capitales'").get().count, 195);
    assert.equal(freshDb.prepare("SELECT COUNT(*) AS count FROM dataset_items WHERE dataset_slug = 'elementos-quimicos'").get().count, 118);
    assert.equal(freshDb.prepare('SELECT COUNT(*) AS count FROM users').get().count, 0);
    assert.equal(freshDb.prepare('SELECT COUNT(*) AS count FROM game_sessions').get().count, 0);
    assert.equal(freshDb.prepare('SELECT COUNT(*) AS count FROM study_items').get().count, 0);
    assert.equal(freshDb.prepare('SELECT COUNT(*) AS count FROM web_sessions').get().count, 0);
  } finally {
    freshDb.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('API de capitales y cuentas', async (suite) => {
  before(() => {
    app = createApp({ dbPath: ':memory:', sessionSecret: 'test-secret-with-more-than-thirty-two-characters' });
    db = app.locals.db;
    agent = request.agent(app);
  });
  after(() => app?.locals.close());

  await suite.test('sirve la interfaz, las banderas locales y un estado de salud público', async () => {
    const page = await request(app).get('/');
    assert.equal(page.status, 200);
    assert.match(page.text, /Juegos para memorizar/);
    assert.equal((await request(app).get('/app.js')).status, 200);
    assert.equal((await request(app).get('/flags/es.svg')).status, 200);
    assert.equal((await request(app).get('/api/health')).body.ok, true);
  });

  await suite.test('exige iniciar sesión para consultar datos', async () => {
    const response = await request(app).get('/api/datasets');
    assert.equal(response.status, 401);
  });

  await suite.test('conserva las decisiones de nombres, capitales y continentes acordadas', async () => {
    const item = (id) => JSON.parse(db.prepare('SELECT properties_json FROM dataset_items WHERE dataset_slug = ? AND item_id = ?').get('capitales', id).properties_json);
    assert.equal(item('bol').capital, 'Sucre');
    assert.equal(item('zaf').capital, 'Pretoria');
    assert.equal(item('pse').capital, 'Jerusalén Este');
    assert.equal(item('vat').name, 'Vaticano');
    assert.equal(item('mco').capital, 'Mónaco');
    assert.equal(item('kir').capital, 'Tarawa');
    assert.equal(item('usa').capital, 'Washington D. C.');
    assert.equal(item('swz').name, 'Esuatini');
    assert.equal(item('rus').continent, 'Europe');
    assert.equal(item('tur').continent, 'Europe');
    assert.equal(item('egy').continent, 'Africa');
  });

  await suite.test('registra una cuenta y lista el conjunto de 195 países', async () => {
    const registration = await agent.post('/api/auth/register').send({ username: 'viajera_1', password: 'contraseña-segura-1' });
    assert.equal(registration.status, 201);
    assert.equal(registration.body.user.username, 'viajera_1');
    assert.equal(registration.body.user.role, 'user');

    const datasets = await agent.get('/api/datasets');
    assert.equal(datasets.status, 200);
    assert.equal(datasets.body.datasets.some((dataset) => dataset.slug === 'capitales' && dataset.itemCount === 195), true);
    assert.equal(datasets.body.datasets.some((dataset) => dataset.slug === 'elementos-quimicos' && dataset.itemCount === 118), true);
  });

  await suite.test('permite 50 preguntas solo en el conjunto químico', async () => {
    const chemical = await agent.post('/api/games').send({
      dataset: 'elementos-quimicos', mode: 'guess-symbol', count: 50, continent: 'all', studyMode: false,
    });
    assert.equal(chemical.status, 201);
    assert.equal(chemical.body.question.total, 50);

    const capitals = await agent.post('/api/games').send({
      dataset: 'capitales', mode: 'guess-country', count: 50, continent: 'all', studyMode: false,
    });
    assert.equal(capitals.status, 400);
  });

  await suite.test('aplica dificultad y número atómico en partidas químicas', async () => {
    const easy = await agent.post('/api/games').send({
      dataset: 'elementos-quimicos', mode: 'guess-symbol', count: 'all', difficulty: 'easy', showAtomicNumber: false, continent: 'all', studyMode: false,
    });
    assert.equal(easy.status, 201);
    assert.equal(easy.body.game.difficulty, 'easy');
    assert.equal(easy.body.game.showAtomicNumber, false);
    assert.equal(easy.body.game.total, 73);
    assert.equal(easy.body.question.prompt.atomicNumber, null);
    assert.ok(easy.body.question.prompt.category);
    assert.ok(easy.body.question.prompt.period);

    const hardVisible = await agent.post('/api/games').send({
      dataset: 'elementos-quimicos', mode: 'guess-element', count: 'all', difficulty: 'hard', showAtomicNumber: true, continent: 'all', studyMode: false,
    });
    assert.equal(hardVisible.status, 201);
    assert.equal(hardVisible.body.game.difficulty, 'hard');
    assert.equal(hardVisible.body.game.showAtomicNumber, true);
    assert.equal(hardVisible.body.game.total, 118);
    assert.ok(hardVisible.body.question.prompt.atomicNumber);
  });

  await suite.test('ofrece estadísticas separadas por juego y modo', async () => {
    const datasets = await agent.get('/api/datasets');
    assert.equal(datasets.status, 200);

    const combinations = datasets.body.datasets.flatMap((dataset) =>
      dataset.modes.map((mode) => ({ dataset: dataset.slug, mode: mode.id })));

    assert.ok(combinations.some((option) => option.dataset === 'capitales' && option.mode === 'guess-country'));
    assert.ok(combinations.some((option) => option.dataset === 'capitales' && option.mode === 'guess-capital'));
    assert.ok(combinations.some((option) => option.dataset === 'elementos-quimicos' && option.mode === 'guess-symbol'));
    assert.ok(combinations.some((option) => option.dataset === 'elementos-quimicos' && option.mode === 'guess-element'));

    for (const option of combinations) {
      const stats = await agent.get(`/api/stats?dataset=${option.dataset}&mode=${option.mode}`);
      assert.equal(stats.status, 200);
      assert.equal(stats.body.dataset, option.dataset);
      assert.equal(stats.body.mode, option.mode);
    }
  });

  await suite.test('marca y carga elementos químicos en Marcadas', async () => {
    const mark = await agent.put('/api/study/elementos-quimicos/guess-symbol/h').send({ marked: true });
    assert.equal(mark.status, 200);

    const study = await agent.get('/api/study?dataset=elementos-quimicos&mode=guess-symbol');
    assert.equal(study.status, 200);
    assert.equal(study.body.items.length, 1);
    assert.equal(study.body.items[0].symbol, 'H');
    assert.equal(study.body.items[0].atomicNumber, 1);
    assert.equal(study.body.items[0].category, 'No metales');
  });

  await suite.test('carga estadísticas del conjunto químico tras terminar una partida', async () => {
    const started = await agent.post('/api/games').send({
      dataset: 'elementos-quimicos', mode: 'guess-symbol', count: 10, difficulty: 'easy', showAtomicNumber: true, continent: 'all', studyMode: false,
    });
    assert.equal(started.status, 201);
    const gameId = started.body.game.id;

    for (let position = 0; position < 10; position += 1) {
      if (position > 0) await agent.get(`/api/games/${gameId}/current`);
      const questionRow = db.prepare('SELECT * FROM game_questions WHERE game_id = ? AND position = ?').get(gameId, position);
      const answer = await agent.post(`/api/games/${gameId}/answer`).send({ optionId: questionRow.correct_option_id });
      assert.equal(answer.status, 200);
    }

    const stats = await agent.get('/api/stats?dataset=elementos-quimicos&mode=guess-symbol');
    assert.equal(stats.status, 200);
    assert.equal(stats.body.dataset, 'elementos-quimicos');
    assert.equal(stats.body.summary.answers, 10);
    assert.equal(stats.body.summary.correct, 10);
    assert.ok(stats.body.items.some((item) => item.symbol && item.atomicNumber));
  });

  await suite.test('crea partidas con los dos modos del conjunto químico', async () => {
    for (const mode of ['guess-symbol', 'guess-element']) {
      const started = await agent.post('/api/games').send({
        dataset: 'elementos-quimicos', mode, count: 10, continent: 'all', studyMode: false,
      });
      assert.equal(started.status, 201);
      assert.equal(started.body.question.total, 10);
      assert.ok(['element-name', 'element-symbol'].includes(started.body.question.prompt.type));
      assert.equal(started.body.question.options.length, 3);
    }
  });

  await suite.test('registra fallos en estudio y completa una partida', async () => {
    const started = await agent.post('/api/games').send({
      dataset: 'capitales', mode: 'guess-country', count: 10, continent: 'all', studyMode: false,
    });
    assert.equal(started.status, 201);
    const gameId = started.body.game.id;
    const firstItemId = started.body.question.itemId;
    const firstQuestion = db.prepare('SELECT * FROM game_questions WHERE game_id = ? AND position = 0').get(gameId);
    const firstOptions = JSON.parse(firstQuestion.options_json);
    const wrongChoice = firstOptions.find((option) => option.id !== firstQuestion.correct_option_id);

    const incorrect = await agent.post(`/api/games/${gameId}/answer`).send({ optionId: wrongChoice.id });
    assert.equal(incorrect.status, 200);
    assert.equal(incorrect.body.correct, false);
    assert.equal(incorrect.body.marked, true);

    let answered = 1;
    while (answered < 10) {
      const current = await agent.get(`/api/games/${gameId}/current`);
      assert.equal(current.status, 200);
      const row = db.prepare('SELECT * FROM game_questions WHERE game_id = ? AND position = ?').get(gameId, answered);
      const answer = await agent.post(`/api/games/${gameId}/answer`).send({ optionId: row.correct_option_id });
      assert.equal(answer.status, 200);
      assert.equal(answer.body.correct, true);
      answered += 1;
    }

    const study = await agent.get('/api/study?dataset=capitales&mode=guess-country');
    assert.equal(study.status, 200);
    assert.ok(study.body.items.some((item) => item.id === firstItemId));
    const reverseStudy = await agent.get('/api/study?dataset=capitales&mode=guess-capital');
    assert.equal(reverseStudy.status, 200);
    assert.equal(reverseStudy.body.items.length, 0);

    const summary = await agent.get(`/api/games/${gameId}/summary`);
    assert.equal(summary.status, 200);
    assert.equal(summary.body.game.score, 9);
    assert.equal(summary.body.results.length, 10);

    const stats = await agent.get('/api/stats?dataset=capitales&mode=guess-country');
    assert.equal(stats.status, 200);
    assert.equal(stats.body.summary.answers, 10);
    assert.equal(stats.body.summary.correct, 9);

    const abandoned = await agent.post('/api/games').send({
      dataset: 'capitales', mode: 'guess-country', count: 10, continent: 'all', studyMode: false,
    });
    assert.equal(abandoned.status, 201);
    const statsAfterAbandon = await agent.get('/api/stats?dataset=capitales&mode=guess-country');
    assert.equal(statsAfterAbandon.body.summary.games, 1);
    assert.equal(statsAfterAbandon.body.history.length, 1);
  });

  await suite.test('registra la contraseña de un administrador sin revelarla', async () => {
    const adminHash = await bcrypt.hash('clave-admin-1234', 4);
    db.prepare("INSERT INTO users (username, password_hash, role) VALUES ('admin_pruebas', ?, 'admin')").run(adminHash);
    const adminAgent = request.agent(app);
    const login = await adminAgent.post('/api/auth/login').send({ username: 'admin_pruebas', password: 'clave-admin-1234' });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'admin');
    assert.equal(Object.hasOwn(login.body.user, 'password_hash'), false);
    const users = await adminAgent.get('/api/admin/users');
    assert.equal(users.status, 200);
    assert.ok(users.body.users.some((user) => user.username === 'viajera_1'));

    const detail = await adminAgent.get(`/api/admin/users/${users.body.users.find((user) => user.username === 'viajera_1').id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.games.length, 8);
    assert.equal(detail.body.games.filter((game) => game.status === 'completed').length, 2);

    const reset = await adminAgent.post(`/api/admin/users/${detail.body.user.id}/reset-password`).send({});
    assert.equal(reset.status, 200);
    assert.ok(reset.body.temporaryPassword.length >= 10);
    assert.equal((await agent.get('/api/datasets')).status, 401);
    const tempAgent = request.agent(app);
    assert.equal((await tempAgent.post('/api/auth/login').send({ username: 'viajera_1', password: reset.body.temporaryPassword })).status, 200);
    assert.equal((await tempAgent.get('/api/datasets')).status, 428);
    const changed = await tempAgent.post('/api/auth/change-password').send({ newPassword: 'nueva-clave-segura-2' });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.user.mustChangePassword, false);

    await adminAgent.patch(`/api/admin/users/${detail.body.user.id}/active`).send({ active: false });
    assert.equal((await tempAgent.get('/api/datasets')).status, 401);
    await adminAgent.patch(`/api/admin/users/${detail.body.user.id}/active`).send({ active: true });
    const recovered = request.agent(app);
    assert.equal((await recovered.post('/api/auth/login').send({ username: 'viajera_1', password: 'nueva-clave-segura-2' })).status, 200);
  });
});
