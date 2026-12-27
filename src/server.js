import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const app = createApp({ trustProxy: process.env.TRUST_PROXY === 'true' });
const server = app.listen(port, () => {
  console.log(`Juegos para memorizar disponible en http://localhost:${port}`);
});

function shutdown(signal) {
  console.log(`\n${signal}: cerrando el servidor…`);
  server.close(() => {
    app.locals.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
