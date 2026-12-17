const dns = require('dns');
const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');

let memoryServer = null;

const redactMongoUri = (uri) =>
  String(uri || '').replace(/\/\/([^:@/]+):([^@/]+)@/, '//$1:***@');

const ensureSrvDnsServers = (uri) => {
  if (!/^mongodb\+srv:\/\//i.test(uri)) return;
  try {
    const current = dns.getServers();
    if (!current.length || current.every((s) => s === '127.0.0.1' || s === '::1')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  } catch {
    // ignore DNS customization errors
  }
};

const connectDB = async () => {
  const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
  const envUri = (process.env.MONGODB_URI || process.env.DATABASE_URL || '').trim();
  const allowInMemoryFallback = !isProduction && process.env.USE_IN_MEMORY_DB === 'true';

  if (isProduction) {
    if (!envUri) {
      throw new Error(
        'MONGODB_URI environment variable is required in production. Set your MongoDB Atlas connection string.'
      );
    }
    if (/^(mongodb(\+srv)?:\/\/)?(127\.0\.0\.1|localhost)(:|\/|$)/i.test(envUri)) {
      throw new Error(
        'Production deployment cannot connect to localhost MongoDB. Set MONGODB_URI to your MongoDB Atlas cluster URI.'
      );
    }
  }

  if (!envUri && !allowInMemoryFallback) {
    throw new Error(
      'MONGODB_URI environment variable is missing. Configure your MongoDB Atlas URI in backend/.env or environment variables.'
    );
  }

  if (envUri) {
    ensureSrvDnsServers(envUri);
    try {
      const conn = await mongoose.connect(envUri, {
        serverSelectionTimeoutMS: allowInMemoryFallback ? 4000 : 15000,
        maxPoolSize: 20,
      });
      console.log(`MongoDB connected (${conn.connection.host}/${conn.connection.name})`);
      return conn;
    } catch (err) {
      if (!allowInMemoryFallback) {
        console.error(`MongoDB connection error (${redactMongoUri(envUri)}):`, err.message);
        if (/ssl3_read_bytes|tlsv1 alert internal error|alert number 80/i.test(err.message)) {
          console.error(
            'Hint: MongoDB Atlas rejected the TLS handshake. Ensure your IP (or 0.0.0.0/0 for Render) is allowed in Atlas Network Access and your database user password is valid.'
          );
        }
        throw err;
      }
      console.warn(
        `Configured MongoDB unavailable (${err.message}). Starting isolated test/dev fallback...`
      );
    }
  }

  // Isolated in-memory fallback (non-production only when explicitly opted in via USE_IN_MEMORY_DB=true)
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const cacheDir = path.join(__dirname, '..', 'node_modules', '.cache', 'mongodb-memory-server');
  const localBase = process.env.LOCALAPPDATA || os.tmpdir();
  const preferredDbPath = path.join(localBase, 'CodeConnect', 'local-db');
  const workspaceDbPath = path.join(__dirname, '..', '.local-db');
  let dbPath = preferredDbPath;
  try {
    fs.mkdirSync(preferredDbPath, { recursive: true });
    const probe = path.join(preferredDbPath, `.write_probe_${process.pid}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    // Verify existing mongod.lock is also readable/writable if present
    const existingLock = path.join(preferredDbPath, 'mongod.lock');
    if (fs.existsSync(existingLock)) {
      fs.accessSync(existingLock, fs.constants.R_OK | fs.constants.W_OK);
    }
  } catch {
    dbPath = workspaceDbPath;
    fs.mkdirSync(dbPath, { recursive: true });
  }

  // Clear stale lock file left behind after abrupt process termination
  const lockFile = path.join(dbPath, 'mongod.lock');
  if (fs.existsSync(lockFile)) {
    try {
      fs.unlinkSync(lockFile);
    } catch {
      // ignore if actively locked
    }
  }

  memoryServer = await MongoMemoryServer.create({
    binary: {
      downloadDir: cacheDir,
    },
    instance: {
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  console.log(`Isolated local MongoDB started (${dbPath}): ${conn.connection.host}`);
  return conn;
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
