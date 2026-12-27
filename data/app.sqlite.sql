-- Plantilla de inicialización de Juegos para memorizar
-- Contiene estructura y datos maestros. No contiene usuarios, sesiones, partidas ni progreso.

PRAGMA foreign_keys = ON;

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

INSERT INTO datasets (slug, name, description, icon, modes_json, properties_json)
VALUES ('capitales', 'Capitales del mundo', 'Aprende los países soberanos y sus capitales.', 'globe',
  '[{"id":"guess-country","label":"Adivina el país","prompt":"capital","answer":"name"},{"id":"guess-capital","label":"Adivina la capital","prompt":"name","answer":"capital"}]',
  '[{"id":"name","label":"País"},{"id":"capital","label":"Capital"},{"id":"continent","label":"Continente"},{"id":"flag","label":"Bandera"}]');

-- Datos maestros: 195 países
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'afg', '{"id":"afg","code":"af","name":"Afganistán","capital":"Kabul","continent":"Asia","flag":"af","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'alb', '{"id":"alb","code":"al","name":"Albania","capital":"Tirana","continent":"Europe","flag":"al","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'deu', '{"id":"deu","code":"de","name":"Alemania","capital":"Berlín","continent":"Europe","flag":"de","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'and', '{"id":"and","code":"ad","name":"Andorra","capital":"Andorra la Vieja","continent":"Europe","flag":"ad","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ago', '{"id":"ago","code":"ao","name":"Angola","capital":"Luanda","continent":"Africa","flag":"ao","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'atg', '{"id":"atg","code":"ag","name":"Antigua y Barbuda","capital":"Saint John","continent":"America","flag":"ag","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'sau', '{"id":"sau","code":"sa","name":"Arabia Saudita","capital":"Riad","continent":"Asia","flag":"sa","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'dza', '{"id":"dza","code":"dz","name":"Argelia","capital":"Argel","continent":"Africa","flag":"dz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'arg', '{"id":"arg","code":"ar","name":"Argentina","capital":"Buenos Aires","continent":"America","flag":"ar","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'arm', '{"id":"arm","code":"am","name":"Armenia","capital":"Ereván","continent":"Asia","flag":"am","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'aus', '{"id":"aus","code":"au","name":"Australia","capital":"Camberra","continent":"Oceania","flag":"au","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'aut', '{"id":"aut","code":"at","name":"Austria","capital":"Viena","continent":"Europe","flag":"at","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'aze', '{"id":"aze","code":"az","name":"Azerbaiyán","capital":"Bakú","continent":"Asia","flag":"az","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bhs', '{"id":"bhs","code":"bs","name":"Bahamas","capital":"Nasáu","continent":"America","flag":"bs","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bgd', '{"id":"bgd","code":"bd","name":"Bangladés","capital":"Daca","continent":"Asia","flag":"bd","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'brb', '{"id":"brb","code":"bb","name":"Barbados","capital":"Bridgetown","continent":"America","flag":"bb","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bhr', '{"id":"bhr","code":"bh","name":"Baréin","capital":"Manama","continent":"Asia","flag":"bh","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bel', '{"id":"bel","code":"be","name":"Bélgica","capital":"Bruselas","continent":"Europe","flag":"be","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'blz', '{"id":"blz","code":"bz","name":"Belice","capital":"Belmopán","continent":"America","flag":"bz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ben', '{"id":"ben","code":"bj","name":"Benín","capital":"Porto-Novo","continent":"Africa","flag":"bj","note":"Porto-Novo es la capital; Cotonú es la sede del gobierno."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'blr', '{"id":"blr","code":"by","name":"Bielorrusia","capital":"Minsk","continent":"Europe","flag":"by","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mmr', '{"id":"mmr","code":"mm","name":"Birmania","capital":"Naipyidó","continent":"Asia","flag":"mm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bol', '{"id":"bol","code":"bo","name":"Bolivia","capital":"Sucre","continent":"America","flag":"bo","note":"Sucre es la capital constitucional; La Paz es la sede del gobierno."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bih', '{"id":"bih","code":"ba","name":"Bosnia y Herzegovina","capital":"Sarajevo","continent":"Europe","flag":"ba","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bwa', '{"id":"bwa","code":"bw","name":"Botsuana","capital":"Gaborone","continent":"Africa","flag":"bw","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bra', '{"id":"bra","code":"br","name":"Brasil","capital":"Brasilia","continent":"America","flag":"br","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'brn', '{"id":"brn","code":"bn","name":"Brunéi","capital":"Bandar Seri Begawan","continent":"Asia","flag":"bn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bgr', '{"id":"bgr","code":"bg","name":"Bulgaria","capital":"Sofía","continent":"Europe","flag":"bg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bfa', '{"id":"bfa","code":"bf","name":"Burkina Faso","capital":"Uagadugú","continent":"Africa","flag":"bf","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'bdi', '{"id":"bdi","code":"bi","name":"Burundi","capital":"Gitega","continent":"Africa","flag":"bi","note":"Gitega es la capital política; Buyumbura sigue siendo una sede institucional importante."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'btn', '{"id":"btn","code":"bt","name":"Bután","capital":"Timbu","continent":"Asia","flag":"bt","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cpv', '{"id":"cpv","code":"cv","name":"Cabo Verde","capital":"Praia","continent":"Africa","flag":"cv","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'khm', '{"id":"khm","code":"kh","name":"Camboya","capital":"Nom Pen","continent":"Asia","flag":"kh","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cmr', '{"id":"cmr","code":"cm","name":"Camerún","capital":"Yaundé","continent":"Africa","flag":"cm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'can', '{"id":"can","code":"ca","name":"Canadá","capital":"Ottawa","continent":"America","flag":"ca","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'qat', '{"id":"qat","code":"qa","name":"Catar","capital":"Doha","continent":"Asia","flag":"qa","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'caf', '{"id":"caf","code":"cf","name":"República Centroafricana","capital":"Bangui","continent":"Africa","flag":"cf","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tcd', '{"id":"tcd","code":"td","name":"Chad","capital":"Yamena","continent":"Africa","flag":"td","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cze', '{"id":"cze","code":"cz","name":"República Checa","capital":"Praga","continent":"Europe","flag":"cz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'chl', '{"id":"chl","code":"cl","name":"Chile","capital":"Santiago","continent":"America","flag":"cl","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'chn', '{"id":"chn","code":"cn","name":"China","capital":"Pekín","continent":"Asia","flag":"cn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cyp', '{"id":"cyp","code":"cy","name":"Chipre","capital":"Nicosia","continent":"Europe","flag":"cy","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'col', '{"id":"col","code":"co","name":"Colombia","capital":"Bogotá","continent":"America","flag":"co","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'com', '{"id":"com","code":"km","name":"Comoras","capital":"Moroni","continent":"Africa","flag":"km","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cog', '{"id":"cog","code":"cg","name":"República del Congo","capital":"Brazzaville","continent":"Africa","flag":"cg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cod', '{"id":"cod","code":"cd","name":"República Democrática del Congo","capital":"Kinsasa","continent":"Africa","flag":"cd","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'prk', '{"id":"prk","code":"kp","name":"Corea del Norte","capital":"Pionyang","continent":"Asia","flag":"kp","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'kor', '{"id":"kor","code":"kr","name":"Corea del Sur","capital":"Seúl","continent":"Asia","flag":"kr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'civ', '{"id":"civ","code":"ci","name":"Costa de Marfil","capital":"Yamusukro","continent":"Africa","flag":"ci","note":"Yamusukro es la capital designada; muchos organismos oficiales siguen en Abiyán."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cri', '{"id":"cri","code":"cr","name":"Costa Rica","capital":"San José","continent":"America","flag":"cr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'hrv', '{"id":"hrv","code":"hr","name":"Croacia","capital":"Zagreb","continent":"Europe","flag":"hr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'cub', '{"id":"cub","code":"cu","name":"Cuba","capital":"La Habana","continent":"America","flag":"cu","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'dnk', '{"id":"dnk","code":"dk","name":"Dinamarca","capital":"Copenhague","continent":"Europe","flag":"dk","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'dma', '{"id":"dma","code":"dm","name":"Dominica","capital":"Roseau","continent":"America","flag":"dm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'dom', '{"id":"dom","code":"do","name":"República Dominicana","capital":"Santo Domingo","continent":"America","flag":"do","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ecu', '{"id":"ecu","code":"ec","name":"Ecuador","capital":"Quito","continent":"America","flag":"ec","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'egy', '{"id":"egy","code":"eg","name":"Egipto","capital":"El Cairo","continent":"Africa","flag":"eg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'slv', '{"id":"slv","code":"sv","name":"El Salvador","capital":"San Salvador","continent":"America","flag":"sv","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'are', '{"id":"are","code":"ae","name":"Emiratos Árabes Unidos","capital":"Abu Dabi","continent":"Asia","flag":"ae","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'eri', '{"id":"eri","code":"er","name":"Eritrea","capital":"Asmara","continent":"Africa","flag":"er","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'svk', '{"id":"svk","code":"sk","name":"Eslovaquia","capital":"Bratislava","continent":"Europe","flag":"sk","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'svn', '{"id":"svn","code":"si","name":"Eslovenia","capital":"Liubliana","continent":"Europe","flag":"si","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'esp', '{"id":"esp","code":"es","name":"España","capital":"Madrid","continent":"Europe","flag":"es","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'usa', '{"id":"usa","code":"us","name":"Estados Unidos","capital":"Washington D. C.","continent":"America","flag":"us","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'est', '{"id":"est","code":"ee","name":"Estonia","capital":"Tallin","continent":"Europe","flag":"ee","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'eth', '{"id":"eth","code":"et","name":"Etiopía","capital":"Adís Abeba","continent":"Africa","flag":"et","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'phl', '{"id":"phl","code":"ph","name":"Filipinas","capital":"Manila","continent":"Asia","flag":"ph","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'fin', '{"id":"fin","code":"fi","name":"Finlandia","capital":"Helsinki","continent":"Europe","flag":"fi","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'fji', '{"id":"fji","code":"fj","name":"Fiyi","capital":"Suva","continent":"Oceania","flag":"fj","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'fra', '{"id":"fra","code":"fr","name":"Francia","capital":"París","continent":"Europe","flag":"fr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gab', '{"id":"gab","code":"ga","name":"Gabón","capital":"Libreville","continent":"Africa","flag":"ga","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gmb', '{"id":"gmb","code":"gm","name":"Gambia","capital":"Banjul","continent":"Africa","flag":"gm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'geo', '{"id":"geo","code":"ge","name":"Georgia","capital":"Tiflis","continent":"Asia","flag":"ge","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gha', '{"id":"gha","code":"gh","name":"Ghana","capital":"Acra","continent":"Africa","flag":"gh","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'grd', '{"id":"grd","code":"gd","name":"Granada","capital":"Saint George","continent":"America","flag":"gd","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'grc', '{"id":"grc","code":"gr","name":"Grecia","capital":"Atenas","continent":"Europe","flag":"gr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gtm', '{"id":"gtm","code":"gt","name":"Guatemala","capital":"Ciudad de Guatemala","continent":"America","flag":"gt","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gin', '{"id":"gin","code":"gn","name":"Guinea","capital":"Conakri","continent":"Africa","flag":"gn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gnb', '{"id":"gnb","code":"gw","name":"Guinea-Bisáu","capital":"Bisáu","continent":"Africa","flag":"gw","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gnq', '{"id":"gnq","code":"gq","name":"Guinea Ecuatorial","capital":"Ciudad de la Paz","continent":"Africa","flag":"gq","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'guy', '{"id":"guy","code":"gy","name":"Guyana","capital":"Georgetown","continent":"America","flag":"gy","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'hti', '{"id":"hti","code":"ht","name":"Haití","capital":"Puerto Príncipe","continent":"America","flag":"ht","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'hnd', '{"id":"hnd","code":"hn","name":"Honduras","capital":"Tegucigalpa","continent":"America","flag":"hn","note":"La capital está constituida junto con Comayagüela."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'hun', '{"id":"hun","code":"hu","name":"Hungría","capital":"Budapest","continent":"Europe","flag":"hu","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ind', '{"id":"ind","code":"in","name":"India","capital":"Nueva Delhi","continent":"Asia","flag":"in","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'idn', '{"id":"idn","code":"id","name":"Indonesia","capital":"Yakarta","continent":"Asia","flag":"id","note":"La lista de referencia indica el traslado progresivo de la sede del gobierno a Nusantara."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'irq', '{"id":"irq","code":"iq","name":"Irak","capital":"Bagdad","continent":"Asia","flag":"iq","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'irn', '{"id":"irn","code":"ir","name":"Irán","capital":"Teherán","continent":"Asia","flag":"ir","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'irl', '{"id":"irl","code":"ie","name":"Irlanda","capital":"Dublín","continent":"Europe","flag":"ie","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'isl', '{"id":"isl","code":"is","name":"Islandia","capital":"Reikiavik","continent":"Europe","flag":"is","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'isr', '{"id":"isr","code":"il","name":"Israel","capital":"Jerusalén","continent":"Asia","flag":"il","note":"La capital indicada por la lista es Jerusalén; la nota de la fuente recoge la controversia internacional y la ubicación de la mayoría de embajadas en Tel Aviv."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ita', '{"id":"ita","code":"it","name":"Italia","capital":"Roma","continent":"Europe","flag":"it","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'jam', '{"id":"jam","code":"jm","name":"Jamaica","capital":"Kingston","continent":"America","flag":"jm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'jpn', '{"id":"jpn","code":"jp","name":"Japón","capital":"Tokio","continent":"Asia","flag":"jp","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'jor', '{"id":"jor","code":"jo","name":"Jordania","capital":"Amán","continent":"Asia","flag":"jo","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'kaz', '{"id":"kaz","code":"kz","name":"Kazajistán","capital":"Astaná","continent":"Asia","flag":"kz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ken', '{"id":"ken","code":"ke","name":"Kenia","capital":"Nairobi","continent":"Africa","flag":"ke","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'kgz', '{"id":"kgz","code":"kg","name":"Kirguistán","capital":"Biskek","continent":"Asia","flag":"kg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'kir', '{"id":"kir","code":"ki","name":"Kiribati","capital":"Tarawa","continent":"Oceania","flag":"ki","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'kwt', '{"id":"kwt","code":"kw","name":"Kuwait","capital":"Ciudad de Kuwait","continent":"Asia","flag":"kw","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lao', '{"id":"lao","code":"la","name":"Laos","capital":"Vientián","continent":"Asia","flag":"la","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lso', '{"id":"lso","code":"ls","name":"Lesoto","capital":"Maseru","continent":"Africa","flag":"ls","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lva', '{"id":"lva","code":"lv","name":"Letonia","capital":"Riga","continent":"Europe","flag":"lv","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lbn', '{"id":"lbn","code":"lb","name":"Líbano","capital":"Beirut","continent":"Asia","flag":"lb","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lbr', '{"id":"lbr","code":"lr","name":"Liberia","capital":"Monrovia","continent":"Africa","flag":"lr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lby', '{"id":"lby","code":"ly","name":"Libia","capital":"Trípoli","continent":"Africa","flag":"ly","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lie', '{"id":"lie","code":"li","name":"Liechtenstein","capital":"Vaduz","continent":"Europe","flag":"li","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ltu', '{"id":"ltu","code":"lt","name":"Lituania","capital":"Vilna","continent":"Europe","flag":"lt","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lux', '{"id":"lux","code":"lu","name":"Luxemburgo","capital":"Ciudad de Luxemburgo","continent":"Europe","flag":"lu","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mkd', '{"id":"mkd","code":"mk","name":"Macedonia del Norte","capital":"Skopie","continent":"Europe","flag":"mk","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mdg', '{"id":"mdg","code":"mg","name":"Madagascar","capital":"Antananarivo","continent":"Africa","flag":"mg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mys', '{"id":"mys","code":"my","name":"Malasia","capital":"Kuala Lumpur","continent":"Asia","flag":"my","note":"Kuala Lumpur es la capital; Putrajaya es la sede administrativa del gobierno."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mwi', '{"id":"mwi","code":"mw","name":"Malaui","capital":"Lilongüe","continent":"Africa","flag":"mw","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mdv', '{"id":"mdv","code":"mv","name":"Maldivas","capital":"Malé","continent":"Asia","flag":"mv","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mli', '{"id":"mli","code":"ml","name":"Mali","capital":"Bamako","continent":"Africa","flag":"ml","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mlt', '{"id":"mlt","code":"mt","name":"Malta","capital":"La Valeta","continent":"Europe","flag":"mt","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mar', '{"id":"mar","code":"ma","name":"Marruecos","capital":"Rabat","continent":"Africa","flag":"ma","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mhl', '{"id":"mhl","code":"mh","name":"Islas Marshall","capital":"Majuro","continent":"Oceania","flag":"mh","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mus', '{"id":"mus","code":"mu","name":"Mauricio","capital":"Port Louis","continent":"Africa","flag":"mu","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mrt', '{"id":"mrt","code":"mr","name":"Mauritania","capital":"Nuakchot","continent":"Africa","flag":"mr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mex', '{"id":"mex","code":"mx","name":"México","capital":"Ciudad de México","continent":"America","flag":"mx","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'fsm', '{"id":"fsm","code":"fm","name":"Micronesia","capital":"Palikir","continent":"Oceania","flag":"fm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mda', '{"id":"mda","code":"md","name":"Moldavia","capital":"Chisináu","continent":"Europe","flag":"md","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mco', '{"id":"mco","code":"mc","name":"Mónaco","capital":"Mónaco","continent":"Europe","flag":"mc","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mng', '{"id":"mng","code":"mn","name":"Mongolia","capital":"Ulán Bator","continent":"Asia","flag":"mn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'mne', '{"id":"mne","code":"me","name":"Montenegro","capital":"Podgorica","continent":"Europe","flag":"me","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'moz', '{"id":"moz","code":"mz","name":"Mozambique","capital":"Maputo","continent":"Africa","flag":"mz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nam', '{"id":"nam","code":"na","name":"Namibia","capital":"Windhoek","continent":"Africa","flag":"na","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nru', '{"id":"nru","code":"nr","name":"Nauru","capital":"Yaren","continent":"Oceania","flag":"nr","note":"Yaren se considera capital de facto, aunque Nauru no tiene una capital oficial claramente definida."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'npl', '{"id":"npl","code":"np","name":"Nepal","capital":"Katmandú","continent":"Asia","flag":"np","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nic', '{"id":"nic","code":"ni","name":"Nicaragua","capital":"Managua","continent":"America","flag":"ni","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ner', '{"id":"ner","code":"ne","name":"Níger","capital":"Niamey","continent":"Africa","flag":"ne","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nga', '{"id":"nga","code":"ng","name":"Nigeria","capital":"Abuya","continent":"Africa","flag":"ng","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nor', '{"id":"nor","code":"no","name":"Noruega","capital":"Oslo","continent":"Europe","flag":"no","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nzl', '{"id":"nzl","code":"nz","name":"Nueva Zelanda","capital":"Wellington","continent":"Oceania","flag":"nz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'omn', '{"id":"omn","code":"om","name":"Omán","capital":"Mascate","continent":"Asia","flag":"om","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'nld', '{"id":"nld","code":"nl","name":"Países Bajos","capital":"Ámsterdam","continent":"Europe","flag":"nl","note":"Ámsterdam es la capital; La Haya es la sede del gobierno y el parlamento."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'pak', '{"id":"pak","code":"pk","name":"Pakistán","capital":"Islamabad","continent":"Asia","flag":"pk","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'plw', '{"id":"plw","code":"pw","name":"Palaos","capital":"Ngerulmud","continent":"Oceania","flag":"pw","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'pse', '{"id":"pse","code":"ps","name":"Palestina","capital":"Jerusalén Este","continent":"Asia","flag":"ps","note":"Jerusalén Este es la capital declarada; Ramala es la sede administrativa de facto."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'pan', '{"id":"pan","code":"pa","name":"Panamá","capital":"Ciudad de Panamá","continent":"America","flag":"pa","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'png', '{"id":"png","code":"pg","name":"Papúa Nueva Guinea","capital":"Puerto Moresby","continent":"Oceania","flag":"pg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'pry', '{"id":"pry","code":"py","name":"Paraguay","capital":"Asunción","continent":"America","flag":"py","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'per', '{"id":"per","code":"pe","name":"Perú","capital":"Lima","continent":"America","flag":"pe","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'pol', '{"id":"pol","code":"pl","name":"Polonia","capital":"Varsovia","continent":"Europe","flag":"pl","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'prt', '{"id":"prt","code":"pt","name":"Portugal","capital":"Lisboa","continent":"Europe","flag":"pt","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'gbr', '{"id":"gbr","code":"gb","name":"Reino Unido","capital":"Londres","continent":"Europe","flag":"gb","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'rwa', '{"id":"rwa","code":"rw","name":"Ruanda","capital":"Kigali","continent":"Africa","flag":"rw","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'rou', '{"id":"rou","code":"ro","name":"Rumania","capital":"Bucarest","continent":"Europe","flag":"ro","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'rus', '{"id":"rus","code":"ru","name":"Rusia","capital":"Moscú","continent":"Europe","flag":"ru","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'slb', '{"id":"slb","code":"sb","name":"Islas Salomón","capital":"Honiara","continent":"Oceania","flag":"sb","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'wsm', '{"id":"wsm","code":"ws","name":"Samoa","capital":"Apia","continent":"Oceania","flag":"ws","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'kna', '{"id":"kna","code":"kn","name":"San Cristóbal y Nieves","capital":"Basseterre","continent":"America","flag":"kn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'smr', '{"id":"smr","code":"sm","name":"San Marino","capital":"Ciudad de San Marino","continent":"Europe","flag":"sm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'vct', '{"id":"vct","code":"vc","name":"San Vicente y las Granadinas","capital":"Kingstown","continent":"America","flag":"vc","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lca', '{"id":"lca","code":"lc","name":"Santa Lucía","capital":"Castries","continent":"America","flag":"lc","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'stp', '{"id":"stp","code":"st","name":"Santo Tomé y Príncipe","capital":"Santo Tomé","continent":"Africa","flag":"st","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'sen', '{"id":"sen","code":"sn","name":"Senegal","capital":"Dakar","continent":"Africa","flag":"sn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'srb', '{"id":"srb","code":"rs","name":"Serbia","capital":"Belgrado","continent":"Europe","flag":"rs","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'syc', '{"id":"syc","code":"sc","name":"Seychelles","capital":"Victoria","continent":"Africa","flag":"sc","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'sle', '{"id":"sle","code":"sl","name":"Sierra Leona","capital":"Freetown","continent":"Africa","flag":"sl","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'sgp', '{"id":"sgp","code":"sg","name":"Singapur","capital":"Ciudad de Singapur","continent":"Asia","flag":"sg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'syr', '{"id":"syr","code":"sy","name":"Siria","capital":"Damasco","continent":"Asia","flag":"sy","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'som', '{"id":"som","code":"so","name":"Somalia","capital":"Mogadiscio","continent":"Africa","flag":"so","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'lka', '{"id":"lka","code":"lk","name":"Sri Lanka","capital":"Sri Jayawardenepura Kotte","continent":"Asia","flag":"lk","note":"Sri Jayawardenepura Kotte es la capital; Colombo sigue albergando varias instituciones."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'swz', '{"id":"swz","code":"sz","name":"Esuatini","capital":"Mbabane","continent":"Africa","flag":"sz","note":"Mbabane es la capital administrativa; Lobamba es sede real y legislativa."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'zaf', '{"id":"zaf","code":"za","name":"Sudáfrica","capital":"Pretoria","continent":"Africa","flag":"za","note":"Pretoria es la capital administrativa; Ciudad del Cabo y Bloemfontein albergan otras ramas del poder."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'sdn', '{"id":"sdn","code":"sd","name":"Sudán","capital":"Jartum","continent":"Africa","flag":"sd","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ssd', '{"id":"ssd","code":"ss","name":"Sudán del Sur","capital":"Juba","continent":"Africa","flag":"ss","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'swe', '{"id":"swe","code":"se","name":"Suecia","capital":"Estocolmo","continent":"Europe","flag":"se","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'che', '{"id":"che","code":"ch","name":"Suiza","capital":"Berna","continent":"Europe","flag":"ch","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'sur', '{"id":"sur","code":"sr","name":"Surinam","capital":"Paramaribo","continent":"America","flag":"sr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tha', '{"id":"tha","code":"th","name":"Tailandia","capital":"Bangkok","continent":"Asia","flag":"th","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tza', '{"id":"tza","code":"tz","name":"Tanzania","capital":"Dodoma","continent":"Africa","flag":"tz","note":"Dodoma es la capital; algunas instituciones permanecen en Dar es-Salam."}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tjk', '{"id":"tjk","code":"tj","name":"Tayikistán","capital":"Dusambé","continent":"Asia","flag":"tj","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tls', '{"id":"tls","code":"tl","name":"Timor Oriental","capital":"Dili","continent":"Asia","flag":"tl","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tgo', '{"id":"tgo","code":"tg","name":"Togo","capital":"Lomé","continent":"Africa","flag":"tg","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ton', '{"id":"ton","code":"to","name":"Tonga","capital":"Nukualofa","continent":"Oceania","flag":"to","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tto', '{"id":"tto","code":"tt","name":"Trinidad y Tobago","capital":"Puerto España","continent":"America","flag":"tt","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tun', '{"id":"tun","code":"tn","name":"Túnez","capital":"Ciudad de Túnez","continent":"Africa","flag":"tn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tkm', '{"id":"tkm","code":"tm","name":"Turkmenistán","capital":"Asjabad","continent":"Asia","flag":"tm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tur', '{"id":"tur","code":"tr","name":"Turquía","capital":"Ankara","continent":"Europe","flag":"tr","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'tuv', '{"id":"tuv","code":"tv","name":"Tuvalu","capital":"Funafuti","continent":"Oceania","flag":"tv","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ukr', '{"id":"ukr","code":"ua","name":"Ucrania","capital":"Kiev","continent":"Europe","flag":"ua","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'uga', '{"id":"uga","code":"ug","name":"Uganda","capital":"Kampala","continent":"Africa","flag":"ug","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ury', '{"id":"ury","code":"uy","name":"Uruguay","capital":"Montevideo","continent":"America","flag":"uy","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'uzb', '{"id":"uzb","code":"uz","name":"Uzbekistán","capital":"Taskent","continent":"Asia","flag":"uz","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'vut', '{"id":"vut","code":"vu","name":"Vanuatu","capital":"Port Vila","continent":"Oceania","flag":"vu","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'vat', '{"id":"vat","code":"va","name":"Vaticano","capital":"Ciudad del Vaticano","continent":"Europe","flag":"va","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'ven', '{"id":"ven","code":"ve","name":"Venezuela","capital":"Caracas","continent":"America","flag":"ve","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'vnm', '{"id":"vnm","code":"vn","name":"Vietnam","capital":"Hanói","continent":"Asia","flag":"vn","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'yem', '{"id":"yem","code":"ye","name":"Yemen","capital":"Saná","continent":"Asia","flag":"ye","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'dji', '{"id":"dji","code":"dj","name":"Yibuti","capital":"Ciudad de Yibuti","continent":"Africa","flag":"dj","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'zmb', '{"id":"zmb","code":"zm","name":"Zambia","capital":"Lusaka","continent":"Africa","flag":"zm","note":""}');
INSERT INTO dataset_items (dataset_slug, item_id, properties_json) VALUES ('capitales', 'zwe', '{"id":"zwe","code":"zw","name":"Zimbabue","capital":"Harare","continent":"Africa","flag":"zw","note":""}');
