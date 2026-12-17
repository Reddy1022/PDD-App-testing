const fs = require('fs');
const path = require('path');
const os = require('os');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const { connectDB, disconnectDB } = require('./config/db');
const { SUPPORTED_LANGUAGES } = require('./config/languages');
const { setupSocketIO } = require('./sockets');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const roomRoutes = require('./routes/roomRoutes');
const messageRoutes = require('./routes/messageRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const executeRoutes = require('./routes/executeRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const buildAllowedOrigins = (...sources) => {
  const list = sources
    .filter(Boolean)
    .flatMap((raw) => String(raw).split(','))
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return [...new Set(list)];
};

const createApp = () => {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = buildAllowedOrigins(
    process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
    process.env.FRONTEND_URL,
    process.env.VERCEL_FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.RENDER_EXTERNAL_URL || 'https://pdd-app-testing.onrender.com'
  );

  const isOriginAllowed = (origin) => {
    if (!origin) return true;
    if (process.env.NODE_ENV !== 'production') return true;
    const normalized = origin.trim().replace(/\/+$/, '');
    return allowedOrigins.includes(normalized) || allowedOrigins.includes('*');
  };

  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/api', apiLimiter);

  app.get('/api/health', async (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    if (!dbReady) {
      return res.status(503).json({
        status: 'degraded',
        service: 'CodeConnect API',
        dbConnected: false,
      });
    }
    const nets = os.networkInterfaces();
    const candidates = [];
    for (const [ifaceName, iface] of Object.entries(nets)) {
      const lower = ifaceName.toLowerCase();
      const isVirtual =
        lower.includes('virtualbox') ||
        lower.includes('vmware') ||
        lower.includes('vethernet') ||
        lower.includes('wsl') ||
        lower.includes('docker') ||
        lower.includes('loopback');
      const isWifi = lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan');
      for (const addr of iface || []) {
        if (addr.family === 'IPv4' && !addr.internal) {
          const isVboxDefault = addr.address.startsWith('192.168.56.');
          const priority = isVirtual || isVboxDefault ? 2 : isWifi ? 0 : 1;
          candidates.push({ address: addr.address, priority });
        }
      }
    }
    candidates.sort((a, b) => a.priority - b.priority);
    const lanIps = candidates.map((c) => c.address);

    res.json({
      status: 'ok',
      service: 'CodeConnect API',
      dbConnected: true,
      database: 'connected',
      lanIps,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/languages', (req, res) => {
    res.json({ languages: SUPPORTED_LANGUAGES });
  });

  app.get('/api/download-apk', (req, res) => {
    const releaseApk = path.join(__dirname, '..', 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
    const debugApk = path.join(__dirname, '..', 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
    const rootApk = path.join(__dirname, '..', 'CodeConnect.apk');
    const apkPath = fs.existsSync(releaseApk)
      ? releaseApk
      : fs.existsSync(debugApk)
      ? debugApk
      : rootApk;
    res.download(apkPath, 'CodeConnect.apk', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ message: 'APK file not found.' });
      }
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/execute', executeRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        return next();
      }
      return res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const createServer = () => {
  const app = createApp();
  const server = http.createServer(app);

  const allowedOrigins = buildAllowedOrigins(
    process.env.SOCKET_CORS_ORIGIN ||
      process.env.CLIENT_URL ||
      process.env.FRONTEND_URL ||
      'http://localhost:5173',
    process.env.FRONTEND_URL,
    process.env.VERCEL_FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.RENDER_EXTERNAL_URL || 'https://pdd-app-testing.onrender.com'
  );

  const io = new Server(server, {
    cors: {
      origin: process.env.NODE_ENV !== 'production' ? true : allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  setupSocketIO(io);

  return { app, server, io };
};

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      const { server } = createServer();
      server.listen(PORT, () => {
        console.log(`CodeConnect backend listening on http://localhost:${PORT}`);
      });

      const shutdown = async () => {
        server.close(async () => {
          await disconnectDB().catch(() => {});
          process.exit(0);
        });
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
    })
    .catch((err) => {
      console.error('Failed to start CodeConnect server:', err);
      process.exit(1);
    });
}

module.exports = { createApp, createServer };
