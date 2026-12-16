const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codeconnect';
  const allowInMemoryFallback = process.env.USE_IN_MEMORY_DB === 'true';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: allowInMemoryFallback ? 2500 : 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    if (!allowInMemoryFallback) {
      console.error('MongoDB connection error:', err.message);
      throw err;
    }

    console.warn(
      `Local MongoDB unavailable (${err.message}). Starting persistent local MongoDB server...`
    );
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const cacheDir = path.join(__dirname, '..', 'node_modules', '.cache', 'mongodb-memory-server');
    const localBase = process.env.LOCALAPPDATA || os.tmpdir();
    const dbPath = path.join(localBase, 'CodeConnect', 'local-db');
    fs.mkdirSync(dbPath, { recursive: true });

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
    console.log(`Local MongoDB started (${dbPath}): ${conn.connection.host}`);
    return conn;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
