import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { initializeDatabase } from '../src/db.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dbPath = process.env.DB_PATH ?? resolve(ROOT, 'data/app.sqlite');
const username = process.argv[2]?.trim();
const usernamePattern = /^[a-zA-Z0-9._-]{3,30}$/;

function askHidden(prompt) {
  return new Promise((resolvePromise, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
      reject(new Error('Este comando necesita una terminal interactiva para pedir la contraseña.'));
      return;
    }
    stdout.write(prompt);
    let value = '';
    const onData = (chunk) => {
      const character = chunk.toString('utf8');
      if (character === '\u0003') {
        cleanup();
        stdout.write('\n');
        reject(new Error('Operación cancelada.'));
      } else if (character === '\r' || character === '\n') {
        cleanup();
        stdout.write('\n');
        resolvePromise(value);
      } else if (character === '\u007f' || character === '\b') {
        value = value.slice(0, -1);
        stdout.write('\b \b');
      } else if (character >= ' ') {
        value += character;
        stdout.write('*');
      }
    };
    const cleanup = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function main() {
  if (!usernamePattern.test(username ?? '')) {
    throw new Error('Uso: npm run create-admin -- nombre_usuario (3-30 caracteres: letras, números, punto, guion o guion bajo).');
  }
  const db = initializeDatabase(dbPath);
  try {
    if (db.prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get()) {
      throw new Error('Ya existe un superusuario. Para seguridad, este comando solo crea el inicial.');
    }
    const password = await askHidden('Contraseña (mínimo 8 caracteres): ');
    const confirmation = await askHidden('Repite la contraseña: ');
    if (password !== confirmation) throw new Error('Las contraseñas no coinciden.');
    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error('La contraseña debe tener entre 8 y 72 bytes.');
    }
    const hash = await bcrypt.hash(password, 12);
    db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')").run(username, hash);
    console.log(`Superusuario «${username}» creado.`);
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
