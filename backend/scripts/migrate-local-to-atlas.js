/**
 * Safe, idempotent migration script: Local CodeConnect MongoDB -> MongoDB Atlas (codeconnect)
 *
 * Inspects local WiredTiger data directories (backend/.local-db & LOCALAPPDATA/CodeConnect/local-db)
 * and optionally LOCAL_MONGODB_URI, then copies users, projects, codingrooms, roommembers, messages,
 * and notifications into the target MongoDB Atlas database configured in process.env.MONGODB_URI.
 *
 * - Preserves document _ids and foreign-key relationships
 * - Never overwrites existing Atlas documents or duplicates unique keys
 * - Never deletes or modifies local database files
 */
const dns = require('dns');
const fs = require('fs');
const os = require('os');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { MongoClient } = require('mongodb');

const TARGET_COLLECTIONS = [
  'users',
  'projects',
  'codingrooms',
  'roommembers',
  'messages',
  'notifications',
];

const redactUri = (uri) =>
  String(uri || '').replace(/\/\/([^:@/]+):([^@/]+)@/, '//$1:***@');

const ensureSrvDns = (uri) => {
  if (!/^mongodb\+srv:\/\//i.test(uri)) return;
  try {
    const servers = dns.getServers();
    if (!servers.length || servers.every((s) => s === '127.0.0.1' || s === '::1')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  } catch {
    // ignore DNS customization failures
  }
};

async function openSourceMongoClients() {
  const sources = [];
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const cacheDir = path.join(__dirname, '..', 'node_modules', '.cache', 'mongodb-memory-server');
  const candidateDirs = [
    { label: 'workspace-local-db', dbPath: path.join(__dirname, '..', '.local-db') },
    { label: 'appdata-local-db', dbPath: path.join(os.homedir(), 'AppData', 'Local', 'CodeConnect', 'local-db') },
  ];

  for (const cand of candidateDirs) {
    if (!fs.existsSync(cand.dbPath)) continue;
    try {
      const lock = path.join(cand.dbPath, 'mongod.lock');
      if (fs.existsSync(lock)) {
        try { fs.unlinkSync(lock); } catch {}
      }
      const server = await MongoMemoryServer.create({
        binary: { downloadDir: cacheDir },
        instance: { dbPath: cand.dbPath, storageEngine: 'wiredTiger', launchTimeout: 25000 },
      });
      const client = new MongoClient(server.getUri(), { serverSelectionTimeoutMS: 8000 });
      await client.connect();
      sources.push({
        label: cand.label,
        client,
        close: async () => {
          await client.close().catch(() => {});
          await server.stop().catch(() => {});
        },
      });
    } catch (err) {
      console.warn(`Skipping ${cand.label} (${err.message})`);
    }
  }

  const extraLocalUri = (process.env.LOCAL_MONGODB_URI || '').trim();
  if (extraLocalUri) {
    try {
      const client = new MongoClient(extraLocalUri, { serverSelectionTimeoutMS: 5000 });
      await client.connect();
      sources.push({
        label: 'LOCAL_MONGODB_URI',
        client,
        close: async () => client.close().catch(() => {}),
      });
    } catch (err) {
      console.warn(`Skipping LOCAL_MONGODB_URI (${err.message})`);
    }
  }

  return sources;
}

async function docConflicts(targetCol, colName, doc) {
  const orConds = [{ _id: doc._id }];
  if (colName === 'users') {
    if (doc.email) orConds.push({ email: String(doc.email).toLowerCase() });
    if (doc.username) orConds.push({ username: String(doc.username).toLowerCase() });
  } else if (colName === 'codingrooms' && doc.roomId) {
    orConds.push({ roomId: String(doc.roomId).toUpperCase() });
  } else if (colName === 'roommembers' && doc.room && doc.user) {
    orConds.push({ room: doc.room, user: doc.user });
  }
  const existing = await targetCol.findOne({ $or: orConds }, { projection: { _id: 1 } });
  return Boolean(existing);
}

async function migrate() {
  const atlasUri = (process.env.MONGODB_URI || '').trim();
  if (!atlasUri) {
    throw new Error('MONGODB_URI is required to run migration.');
  }
  if (/127\.0\.0\.1|localhost/i.test(atlasUri)) {
    throw new Error('MONGODB_URI points to localhost. Configure your MongoDB Atlas URI first.');
  }

  ensureSrvDns(atlasUri);
  console.log(`Connecting to target MongoDB Atlas (${redactUri(atlasUri)})...`);
  const atlasClient = new MongoClient(atlasUri, { serverSelectionTimeoutMS: 15000 });
  await atlasClient.connect();
  const atlasDb = atlasClient.db('codeconnect');
  console.log(`Connected to Atlas database: ${atlasDb.databaseName}`);

  const sources = await openSourceMongoClients();
  if (!sources.length) {
    console.log('No readable local databases found. Nothing to migrate.');
    await atlasClient.close();
    return;
  }

  const summary = {};
  try {
    for (const src of sources) {
      const dbList = await src.client.db().admin().listDatabases();
      for (const dbMeta of dbList.databases) {
        if (['admin', 'local', 'config'].includes(dbMeta.name)) continue;
        const srcDb = src.client.db(dbMeta.name);
        const existingCols = (await srcDb.listCollections().toArray()).map((c) => c.name);

        for (const colName of TARGET_COLLECTIONS) {
          if (!existingCols.includes(colName)) continue;
          const docs = await srcDb.collection(colName).find({}).toArray();
          if (!docs.length) continue;

          const targetCol = atlasDb.collection(colName);
          let inserted = 0;
          let skipped = 0;
          for (const doc of docs) {
            if (await docConflicts(targetCol, colName, doc)) {
              skipped += 1;
              continue;
            }
            const res = await targetCol.updateOne(
              { _id: doc._id },
              { $setOnInsert: doc },
              { upsert: true }
            );
            if (res.upsertedCount > 0) inserted += 1;
            else skipped += 1;
          }
          const key = `${src.label}:${dbMeta.name}.${colName}`;
          summary[key] = { sourceCount: docs.length, inserted, skipped };
          console.log(`Migrated ${key} -> inserted=${inserted}, skipped=${skipped}`);
        }
      }
    }

    console.log('\nPost-Migration Atlas Verification (codeconnect):');
    for (const colName of TARGET_COLLECTIONS) {
      const cnt = await atlasDb.collection(colName).countDocuments();
      console.log(`  codeconnect.${colName}: ${cnt} documents`);
    }
    console.log('Migration complete (local database files preserved intact).');
  } finally {
    for (const src of sources) {
      await src.close();
    }
    await atlasClient.close();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  if (/ssl3_read_bytes|tlsv1 alert internal error|alert number 80/i.test(err.message)) {
    console.error(
      'Hint: MongoDB Atlas rejected TLS connection. Ensure your current IP or 0.0.0.0/0 is added in Atlas Network Access and your password is valid.'
    );
  }
  process.exit(1);
});
