const express = require('express');
const cors = require('cors');
const store = require('./data/store');
const { initQueue } = require('./jobs/queue');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const { router: webhookRoutes } = require('./routes/webhooks');
const vendorRoutes = require('./routes/vendor');
const adminRoutes = require('./routes/admin');

function createApp() {
  store.init();
  initQueue();

  const app = express();
  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );

  // Capture rawBody for Stripe webhook signature verification
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        if (req.originalUrl.startsWith('/api/webhooks')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );

  app.get('/', (_req, res) => {
    res.json({ status: 'ok', service: 'EscrowNexus API', health: '/api/health' });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'EscrowNexus API',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/webhooks', webhookRoutes);
  app.use('/api/vendor', vendorRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((err, _req, res, _next) => {
    console.error('[Server Error]', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };