// Entry point of the co-op server. All settings come from the environment: PORT and ALLOWED_ORIGINS.
import { startServer } from './server';

const port = Number(process.env.PORT) || 8787;
const allowedOrigins = process.env.ALLOWED_ORIGINS ?? '';
const server = startServer({ port, allowedOrigins });
console.log(`co-op server listening on port ${port}; origins: ${allowedOrigins || 'localhost only (set ALLOWED_ORIGINS)'}`);

const stop = () => {
  void server.close().then(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
