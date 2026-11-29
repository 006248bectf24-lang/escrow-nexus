const express = require('express');
const { v4: uuidv4 } = require('uuid');
const store = require('../data/store');
const { requireAuth, requireRole } = require('../middleware/auth');
const { toMinorUnits } = require('../utils/money');
const { ORDER_STATES, transitionOrderState } = require('../utils/stateMachine');
const { enqueueJob } = require('../jobs/queue');

const router = express.Router();

router.use(requireAuth, requireRole('Vendor', 'Admin'));

router.post('/kyc', (req, res) => {
  const { businessName, taxId, bankAccount } = req.body || {};
  if (!businessName || !taxId || !bankAccount) {
    return res.status(400).json({ error: 'Business name, Tax ID, and Bank Account are required' });
  }

  req.user.kyc = {
    status: 'PENDING',
    businessName: String(businessName).trim(),
    taxId: String(taxId).trim(),
    bankAccount: String(bankAccount).trim(),
    stripeAccountId: req.user.kyc?.stripeAccountId || `acct_sandbox_${uuidv4().slice(0, 8)}`,
    submittedAt: new Date().toISOString(),
  };
  store.save();
  return res.json({ kyc: req.user.kyc, message: 'KYC submitted for Admin verification' });
});

router.get('/products', (req, res) => {
  const db = store.get();
  // Server-side enforced ownership: vendors only see their own products
  const products = db.products.filter(
    (p) => p.vendorId === req.user.id && p.status !== 'DELETED'
  );
  return res.json({ products });
});

router.post('/products', async (req, res) => {
  const { name, description, category, price, stock, variants } = req.body || {};
  if (!name || !description || !category || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'Name, description, category, price, and stock are required' });
  }

  const db = store.get();
  const product = {
    id: `prod_${uuidv4().slice(0, 8)}`,
    vendorId: req.user.id,
    name: String(name).trim(),
    description: String(description).trim(),
    category: String(category).trim(),
    priceMinor: toMinorUnits(price),
    stock: Math.max(0, parseInt(stock, 10) || 0),
    rating: 5.0,
    reviewCount: 0,
    popularity: 50,
    images: ['/api/placeholder/custom'],
    visualTheme: { icon: 'Package', accent: '#0ea5e9', badge: 'New Arrival' },
    variants: variants || { colors: ['Standard'], sizes: ['Default'] },
    status: 'ACTIVE',
    flagged: false,
    createdAt: new Date().toISOString(),
  };

  db.products.unshift(product);
  store.save();
  await enqueueJob('SYNC_SEARCH_INDEX', { productId: product.id });
  return res.status(201).json({ product });
});

router.put('/products/:id', async (req, res) => {
  const db = store.get();
  const product = db.products.find((p) => p.id === req.params.id && p.status !== 'DELETED');
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (product.vendorId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'You can only edit your own products' });
  }

  const { name, description, category, price, stock, status } = req.body || {};
  if (name !== undefined) product.name = String(name).trim();
  if (description !== undefined) product.description = String(description).trim();
  if (category !== undefined) product.category = String(category).trim();
  if (price !== undefined) product.priceMinor = toMinorUnits(price);
  if (stock !== undefined) product.stock = Math.max(0, parseInt(stock, 10) || 0);
  if (status && ['ACTIVE', 'ARCHIVED'].includes(status)) product.status = status;

  store.save();
  await enqueueJob('SYNC_SEARCH_INDEX', { productId: product.id });
  return res.json({ product });
});

router.delete('/products/:id', async (req, res) => {
  const db = store.get();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (product.vendorId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'You can only delete your own products' });
  }

  product.status = 'DELETED';
  store.save();
  await enqueueJob('SYNC_SEARCH_INDEX', { productId: product.id });
  return res.json({ deleted: true, id: product.id });
});

router.get('/orders', (req, res) => {
  const db = store.get();
  const orders = db.orders
    .filter((o) => o.vendorId === req.user.id)
    .map((o) => {
      const buyer = db.users.find((u) => u.id === o.buyerId);
      return { ...o, buyerName: buyer?.name || 'Buyer' };
    });
  return res.json({ orders });
});

router.post('/orders/:id/ship', async (req, res) => {
  const { trackingNumber = `TRK-${Math.floor(100000 + Math.random() * 900000)}` } = req.body || {};
  const db = store.get();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.vendorId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Not authorized for this order' });
  }

  try {
    transitionOrderState(
      order,
      ORDER_STATES.SHIPPED,
      { id: req.user.id, role: req.user.role, name: req.user.name },
      `Order shipped with tracking ${trackingNumber}`
    );
    order.trackingNumber = trackingNumber;
    store.save();

    const buyer = db.users.find((u) => u.id === order.buyerId);
    if (buyer) {
      await enqueueJob('SEND_EMAIL', {
        to: buyer.email,
        subject: `Order #${order.id} Shipped (${trackingNumber})`,
        body: `Your order has been dispatched. Confirm delivery once received to release escrow.`,
      });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

router.get('/payouts', (req, res) => {
  const db = store.get();
  const payouts = db.payouts.filter((p) => p.vendorId === req.user.id);
  const vendorOrders = db.orders.filter((o) => o.vendorId === req.user.id);
  const escrowHeldMinor = vendorOrders
    .filter((o) => o.escrowStatus === 'HELD' || o.escrowStatus === 'FROZEN')
    .reduce((sum, o) => sum + o.vendorNetMinor, 0);
  const releasedMinor = vendorOrders
    .filter((o) => o.escrowStatus === 'RELEASED')
    .reduce((sum, o) => sum + o.vendorNetMinor, 0);

  return res.json({
    payouts,
    summary: { escrowHeldMinor, releasedMinor },
  });
});

module.exports = router;
