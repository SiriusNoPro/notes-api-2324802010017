const { register, metricsMiddleware } = require('./metrics');
const express = require('express');
const os = require('os');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const notesRouter = require('./routes/notes');
const authRouter = require('./routes/auth');

mongoose.set('sanitizeFilter', true);

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(metricsMiddleware);
app.use(express.json({
  limit: '100kb'
}));

app.use(
  '/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  }),
  authRouter
);

// Hello Cloud - Lab 1
app.get('/', (req, res) => {
  res.json({
    message: 'Xin chào từ đám mây!',
    host: os.hostname(),
    platform: `${os.type()} ${os.release()}`,
    cpus: os.cpus().length,
    memoryGB: Number(
      (os.totalmem() / 1024 ** 3).toFixed(1)
    ),
    uptimeSec: Math.round(os.uptime()),
    time: new Date().toISOString()
  });
});
app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;

  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'up' : 'down',
    uptimeSec: Math.round(process.uptime()),
    version:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7)
      || 'local'
  });
});
// Notes API - Lab 3 + Lab 4
if (process.env.ENABLE_METRICS === 'true') {
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
}
app.use('/notes', notesRouter);

// Error handling
app.use((err, req, res, next) => {
  console.error(
    'API error:',
    err.name || 'Error',
    err.code || ''
  );

  if (err.code === 11000) {
    return res.status(409).json({
      error: 'Dữ liệu đã tồn tại'
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Dữ liệu gửi lên quá lớn'
    });
  }

  if (
    ['ValidationError', 'CastError'].includes(err.name) ||
    err.code === 'LIMIT_FILE_SIZE' ||
    err.name === 'MulterError' ||
    err.type === 'entity.parse.failed'
  ) {
    return res.status(400).json({
      error: 'Dữ liệu không hợp lệ'
    });
  }

  res.status(500).json({
    error: 'Lỗi máy chủ'
  });
});

module.exports = app;
