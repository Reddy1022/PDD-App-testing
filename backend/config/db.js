const dns = require('dns');
const mongoose = require('mongoose');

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
  const uri = (process.env.MONGODB_URI || '').trim();

  if (!uri) {
    throw new Error(
      'MONGODB_URI environment variable is required. Configure your MongoDB Atlas connection string.'
    );
  }

  if (/^(mongodb(\+srv)?:\/\/)?(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uri)) {
    throw new Error(
      'Localhost MongoDB connections are disabled. Set MONGODB_URI to your MongoDB Atlas cluster URI.'
    );
  }

  ensureSrvDnsServers(uri);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      maxPoolSize: 20,
    });
    console.log(`MongoDB Atlas connected (${conn.connection.host}/${conn.connection.name})`);
    return conn;
  } catch (err) {
    console.error(`MongoDB Atlas connection error (${redactMongoUri(uri)}):`, err.message);
    if (/ip.*whitelist|tlsv1 alert internal error|alert number 80/i.test(err.message)) {
      console.error(
        'Hint: Add your IP address (or 0.0.0.0/0 for Render/Vercel setups) under MongoDB Atlas -> Network Access -> IP Access List.'
      );
    }
    throw err;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
};

module.exports = { connectDB, disconnectDB };
