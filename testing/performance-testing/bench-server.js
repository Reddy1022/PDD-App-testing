const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '..', '..', 'backend', '.env'),
});
process.env.API_RATE_LIMIT_MAX = process.env.API_RATE_LIMIT_MAX || '2000000';
process.env.AUTH_RATE_LIMIT_MAX = process.env.AUTH_RATE_LIMIT_MAX || '2000000';
process.env.NODE_ENV = 'test';

const mongoose = require('../../backend/node_modules/mongoose');
const { MongoMemoryServer } = require('../../backend/node_modules/mongodb-memory-server');
const { createServer } = require('../../backend/server');

async function start() {
  const mongo = await MongoMemoryServer.create({
    binary: {
      downloadDir: path.join(__dirname, '..', '..', 'backend', 'node_modules', '.cache', 'mongodb-memory-server'),
    },
  });
  await mongoose.connect(mongo.getUri());
  const { server } = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  console.log(`BENCH_URL=http://127.0.0.1:${port}/api`);

  const shutdown = async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect().catch(() => {});
    await mongo.stop().catch(() => {});
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
