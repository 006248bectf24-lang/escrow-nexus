const express = require('express');
const store = require('../data/store');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ORDER_STATES, transitionOrderState } = require('../utils/stateMachine');
const { enqueueJob } = require('../jobs/queue');

const router = express.Router();

router.use(requireAuth, requireRole('Admin'));

router.get('/overview', (req, res) => {
  const db = store.get();

  const totalGmvMinor = db.orders
    .filter((o) => !['CANCELLED', 'REFUNDED'].includes(o.status))
    .reduce((sum, o) => sum + o.subtotalMinor, 0);

  const platformRevenueMinor = db.orders
    .filter((o) => !['CANCELLED', 'REFUNDED'].includes(o.status))
    .reduce((sum, o) => sum + o.platformFeeMinor, 0);

  const escrowHeldMinor = db.orders
    .filter((o) => o.escrowStatus === 'HELD' || o.escrowStatus === 'FROZEN')
    .reduce((sum, o) => sum + o.subtotalMinor, 0);

  // Revenue per vendor analytics
  const vendorMap = {};
  for (const order of db.orders) {
    if (['CANCELLED', 'REFUNDED'].includes(order.status)) continue;
    if (!vendorMap[order.vendorId]) {
      const v = db.users.find((u) => u.id === order.vendorId);
      vendorMap[order.vendorId] = {
        vendorId: order.vendorId,
        businessName: v?.kyc?.businessName || v?.name || 'Vendor',
        ordersCount: 0,
        revenueMinor: 0,
      };
    }
    vendorMap[order.vendorId].ordersCount += 1;
    vendorMap[order.vendorId].revenueMinor += order.subtotalMinor;
  }

  // Orders per day analytics
  const dayMap = {};
  for (const order of db.orders) {
    const day = order.createdAt.slice(0, 10);
    dayMap[day] = (dayMap[day] || 0) + 1;
  }

  return res.json({
    metrics: {
      totalGmvMinor,
      platformRevenueMinor,
      escrowHeldMinor,
      totalUsers: db.users.length,
      totalProducts: db.products.filter((p) => p.status !== 'DELETED').length,
      openDisputes: db.orders.filter((o) => o.status === ORDER_STATES.DISPUTED).length,
      pendingPayouts: db.payouts.filter((p) => p.status === 'PENDING_ADMIN_APPROVAL').length,
    },
    analytics: {
      revenuePerVendor: Object.values(vendorMap),
      ordersPerDay: Object.entries(dayMap).map(([date, count]) => ({ date, count })),
    },
    users: db.users.map(({ passwordHash, resetToken, ...u }) => u),
    products: db.products.filter((p) => p.status !== 'DELETED'),
    orders: db.orders,
    payouts: db.payouts,
    ledger: db.ledger,
    jobLogs: db.jobLogs,
  });
});

router.post('/vendors/:id/kyc', (req, res) => {
  const { status } = req.body || {};
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ error: 'Status must be APPROVED or REJECTED' });
  }
  const db = store.get();
  const vendor = db.users.find((u) => u.id === req.params.id && u.role === 'Vendor');
  if (!vendor) return res.status(404).json({ error: 'Vendor not found' });

  vendor.kyc = { ...(vendor.kyc || {}), status };
  store.save();
  return res.json({ vendor });
});

router.post('/products/:id/moderate', async (req, res) => {
  const { flagged } = req.body || {};
  const db = store.get();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  product.flagged = Boolean(flagged);
  store.save();
  await enqueueJob('SYNC_SEARCH_INDEX', { productId: product.id });
  return res.json({ product });
});

router.post('/orders/:id/resolve-dispute', async (req, res) => {
  const { decision, note = '' } = req.body || {};
  if (!['APPROVE_REFUND', 'REJECT_DISPUTE'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be APPROVE_REFUND or REJECT_DISPUTE' });
  }

  const db = store.get();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  try {
    if (decision === 'APPROVE_REFUND') {
      transitionOrderState(
        order,
        ORDER_STATES.REFUNDED,
        { id: req.user.id, role: req.user.role, name: req.user.name },
        note || 'Admin approved buyer refund dispute'
      );
      order.escrowStatus = 'REFUNDED';
      db.ledger.unshift({
        id: `ldg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        orderId: order.id,
        type: 'ESCROW_REFUND',
        amountMinor: order.subtotalMinor,
        feeMinor: 0,
        netMinor: order.subtotalMinor,
        actorId: req.user.id,
        description: `Refunded ${order.id} to buyer from frozen escrow`,
        timestamp: new Date().toISOString(),
      });
    } else {
      transitionOrderState(
        order,
        ORDER_STATES.DELIVERED,
        { id: req.user.id, role: req.user.role, name: req.user.name },
        note || 'Admin rejected dispute; escrow released to vendor'
      );
      order.escrowStatus = 'RELEASED';
      await enqueueJob('SCHEDULE_PAYOUT', {
        orderId: order.id,
        vendorId: order.vendorId,
        amountMinor: order.vendorNetMinor,
        platformFeeMinor: order.platformFeeMinor,
      });
    }

    store.save();
    return res.json({ order });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

router.post('/payouts/:id/decision', async (req, res) => {
  const { status } = req.body || {};
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ error: 'Status must be APPROVED or REJECTED' });
  }

  const db = store.get();
  const payout = db.payouts.find((p) => p.id === req.params.id);
  if (!payout) return res.status(404).json({ error: 'Payout not found' });

  payout.status = status;
  payout.processedAt = new Date().toISOString();
  store.save();

  const vendor = db.users.find((u) => u.id === payout.vendorId);
  if (vendor && status === 'APPROVED') {
    await enqueueJob('SEND_EMAIL', {
      to: vendor.email,
      subject: `Payout Approved (${payout.id})`,
      body: `Your payout for Order #${payout.orderId} has been released to ${payout.destinationAccount}.`,
    });
  }

  return res.json({ payout });
});

module.exports = router;
