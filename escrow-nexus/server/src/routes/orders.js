const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Stripe = require('stripe');
const store = require('../data/store');
const { requireAuth, requireRole } = require('../middleware/auth');
const { calculateVendorSplit } = require('../utils/money');
const { ORDER_STATES, transitionOrderState } = require('../utils/stateMachine');
const { enqueueJob } = require('../jobs/queue');

const router = express.Router();

/**
 * POST /api/orders/checkout
 * Groups multi-vendor cart items by vendor, calculates per-vendor totals + 5% platform fee,
 * creates Stripe/Sandbox PaymentIntent, and persists sub-orders in PENDING or PAID state.
 */
router.post('/checkout', requireAuth, requireRole('Buyer', 'Admin'), async (req, res) => {
  const { items = [], shippingAddress = '', autoConfirmSandbox = true } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }
  if (!shippingAddress.trim()) {
    return res.status(400).json({ error: 'Shipping address is required' });
  }

  const db = store.get();
  const groupedByVendor = {};

  for (const cartItem of items) {
    const product = db.products.find((p) => p.id === cartItem.productId && p.status === 'ACTIVE');
    if (!product) {
      return res.status(404).json({ error: `Product not found: ${cartItem.productId}` });
    }
    const qty = parseInt(cartItem.quantity, 10);
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: `Invalid quantity for ${product.name}` });
    }
    if (product.stock < qty) {
      return res.status(400).json({ error: `Insufficient stock for ${product.name} (${product.stock} left)` });
    }

    if (!groupedByVendor[product.vendorId]) {
      groupedByVendor[product.vendorId] = [];
    }
    groupedByVendor[product.vendorId].push({
      product,
      quantity: qty,
      variant: cartItem.variant || 'Standard',
    });
  }

  let grandTotalMinor = 0;
  let totalPlatformFeeMinor = 0;
  const vendorBreakdowns = [];

  for (const [vendorId, vendorItems] of Object.entries(groupedByVendor)) {
    const split = calculateVendorSplit(
      vendorItems.map((vi) => ({
        unitPriceMinor: vi.product.priceMinor,
        quantity: vi.quantity,
      }))
    );
    grandTotalMinor += split.subtotalMinor;
    totalPlatformFeeMinor += split.platformFeeMinor;
    vendorBreakdowns.push({ vendorId, vendorItems, split });
  }

  let paymentIntentId = `pi_sandbox_${uuidv4().slice(0, 12)}`;
  let clientSecret = `${paymentIntentId}_secret_sandbox`;
  let paymentMode = 'sandbox';

  if (process.env.STRIPE_SECRET_KEY) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const intent = await stripe.paymentIntents.create({
      amount: grandTotalMinor,
      currency: 'usd',
      metadata: {
        buyerId: req.user.id,
        vendorCount: String(vendorBreakdowns.length),
      },
    });
    paymentIntentId = intent.id;
    clientSecret = intent.client_secret;
    paymentMode = 'stripe';
  }

  const checkoutGroupId = `chk_${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();
  const createdOrders = [];

  for (const { vendorId, vendorItems, split } of vendorBreakdowns) {
    // Decrement stock
    for (const vi of vendorItems) {
      vi.product.stock -= vi.quantity;
      vi.product.popularity = (vi.product.popularity || 0) + vi.quantity;
    }

    const order = {
      id: `ord_${Math.floor(1000 + Math.random() * 9000)}_${uuidv4().slice(0, 4)}`,
      checkoutGroupId,
      buyerId: req.user.id,
      vendorId,
      paymentIntentId,
      items: vendorItems.map((vi) => ({
        productId: vi.product.id,
        name: vi.product.name,
        variant: vi.variant,
        quantity: vi.quantity,
        unitPriceMinor: vi.product.priceMinor,
      })),
      subtotalMinor: split.subtotalMinor,
      platformFeeMinor: split.platformFeeMinor,
      vendorNetMinor: split.vendorNetMinor,
      status: ORDER_STATES.PENDING,
      escrowStatus: 'AWAITING_PAYMENT',
      trackingNumber: null,
      shippingAddress: shippingAddress.trim(),
      disputeReason: null,
      stateHistory: [
        {
          from: 'NONE',
          to: ORDER_STATES.PENDING,
          actor: { id: req.user.id, role: req.user.role, name: req.user.name },
          note: 'Multi-vendor sub-order created at checkout',
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    // Reconcile if webhook already arrived early (race condition) OR if sandbox instant-pay is enabled
    const bufferedWebhook = db.pendingWebhookIntents[paymentIntentId];
    if (bufferedWebhook || (paymentMode === 'sandbox' && autoConfirmSandbox)) {
      transitionOrderState(
        order,
        ORDER_STATES.PAID,
        { id: 'system', role: 'EscrowGateway', name: paymentMode === 'stripe' ? 'Stripe Webhook' : 'Escrow Sandbox' },
        'Payment captured and held safely in platform escrow'
      );
      order.escrowStatus = 'HELD';
      db.ledger.unshift({
        id: `ldg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        orderId: order.id,
        type: 'ESCROW_HOLD',
        amountMinor: order.subtotalMinor,
        feeMinor: order.platformFeeMinor,
        netMinor: order.vendorNetMinor,
        actorId: req.user.id,
        description: `Escrow hold for Order #${order.id}`,
        timestamp: now,
      });
    }

    db.orders.unshift(order);
    createdOrders.push(order);
  }

  if (db.pendingWebhookIntents[paymentIntentId]) {
    delete db.pendingWebhookIntents[paymentIntentId];
  }

  store.save();

  await enqueueJob('SEND_EMAIL', {
    to: req.user.email,
    subject: `Order Placed (${checkoutGroupId}) — Escrow Protected`,
    body: `Your checkout (${createdOrders.length} vendor order(s)) is confirmed. Funds are held in escrow until delivery.`,
  });

  return res.status(201).json({
    checkoutGroupId,
    paymentMode,
    paymentIntentId,
    clientSecret,
    grandTotalMinor,
    totalPlatformFeeMinor,
    orders: createdOrders,
  });
});

router.get('/my', requireAuth, (req, res) => {
  const db = store.get();
  const orders = db.orders
    .filter((o) => o.buyerId === req.user.id)
    .map((o) => {
      const vendor = db.users.find((u) => u.id === o.vendorId);
      return {
        ...o,
        vendorName: vendor?.kyc?.businessName || vendor?.name || 'Verified Vendor',
      };
    });
  return res.json({ orders });
});

router.post('/:id/confirm-delivery', requireAuth, requireRole('Buyer', 'Admin'), async (req, res) => {
  const db = store.get();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.buyerId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Not authorized to confirm this order' });
  }

  try {
    transitionOrderState(
      order,
      ORDER_STATES.DELIVERED,
      { id: req.user.id, role: req.user.role, name: req.user.name },
      'Buyer confirmed delivery; escrow released for vendor payout'
    );
    order.escrowStatus = 'RELEASED';

    db.ledger.unshift({
      id: `ldg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      orderId: order.id,
      type: 'ESCROW_RELEASE',
      amountMinor: order.vendorNetMinor,
      feeMinor: order.platformFeeMinor,
      netMinor: order.vendorNetMinor,
      actorId: req.user.id,
      description: `Escrow released for Order #${order.id}`,
      timestamp: new Date().toISOString(),
    });

    store.save();

    await enqueueJob('SCHEDULE_PAYOUT', {
      orderId: order.id,
      vendorId: order.vendorId,
      amountMinor: order.vendorNetMinor,
      platformFeeMinor: order.platformFeeMinor,
    });

    await enqueueJob('SEND_EMAIL', {
      to: req.user.email,
      subject: `Delivery Confirmed for Order #${order.id}`,
      body: 'Thank you for confirming delivery. Escrow funds have been released to the vendor.',
    });

    return res.json({ order });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

router.post('/:id/dispute', requireAuth, requireRole('Buyer', 'Admin'), async (req, res) => {
  const { reason = 'Item not as described or damaged' } = req.body || {};
  const db = store.get();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.buyerId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Not authorized to dispute this order' });
  }

  try {
    transitionOrderState(
      order,
      ORDER_STATES.DISPUTED,
      { id: req.user.id, role: req.user.role, name: req.user.name },
      `Dispute opened: ${reason}`
    );
    order.escrowStatus = 'FROZEN';
    order.disputeReason = reason;

    db.ledger.unshift({
      id: `ldg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      orderId: order.id,
      type: 'ESCROW_FREEZE',
      amountMinor: order.subtotalMinor,
      feeMinor: order.platformFeeMinor,
      netMinor: order.vendorNetMinor,
      actorId: req.user.id,
      description: `Escrow frozen due to dispute on Order #${order.id}`,
      timestamp: new Date().toISOString(),
    });

    store.save();
    return res.json({ order });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

router.post('/:id/cancel', requireAuth, async (req, res) => {
  const db = store.get();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.buyerId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    transitionOrderState(
      order,
      ORDER_STATES.CANCELLED,
      { id: req.user.id, role: req.user.role, name: req.user.name },
      'Order cancelled'
    );
    order.escrowStatus = 'CANCELLED';
    store.save();
    return res.json({ order });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

module.exports = router;
