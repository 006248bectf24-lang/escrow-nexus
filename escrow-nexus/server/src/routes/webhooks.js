const express = require('express');
const Stripe = require('stripe');
const store = require('../data/store');
const { ORDER_STATES, transitionOrderState } = require('../utils/stateMachine');
const { enqueueJob } = require('../jobs/queue');

const router = express.Router();

/**
 * Process a payment_intent.succeeded event idempotently.
 * Handles race condition where webhook arrives before order persistence completes.
 */
async function handleStripeEvent(event) {
  const db = store.get();
  const eventId = event.id;

  // Idempotency key check
  if (db.processedWebhookEvents.includes(eventId)) {
    return { status: 'duplicate_ignored', eventId };
  }

  db.processedWebhookEvents.push(eventId);

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntentId = event.data?.object?.id;
    const matchingOrders = db.orders.filter((o) => o.paymentIntentId === paymentIntentId);

    if (matchingOrders.length === 0) {
      // Race-condition buffer: store intent so order creation can immediately reconcile it
      db.pendingWebhookIntents[paymentIntentId] = {
        eventId,
        status: 'PAID',
        receivedAt: new Date().toISOString(),
      };
      store.save();
      await enqueueJob('PROCESS_WEBHOOK', { eventId, type: event.type, buffered: true });
      return { status: 'buffered_for_race_condition', eventId, paymentIntentId };
    }

    for (const order of matchingOrders) {
      const { changed } = transitionOrderState(
        order,
        ORDER_STATES.PAID,
        { id: 'system', role: 'Webhook', name: 'Stripe Webhook' },
        `PaymentIntent ${paymentIntentId} succeeded; funds held in escrow`
      );
      if (changed) {
        order.escrowStatus = 'HELD';
        db.ledger.unshift({
          id: `ldg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          orderId: order.id,
          type: 'ESCROW_HOLD',
          amountMinor: order.subtotalMinor,
          feeMinor: order.platformFeeMinor,
          netMinor: order.vendorNetMinor,
          actorId: order.buyerId,
          description: `Escrow hold for Order #${order.id} via webhook`,
          timestamp: new Date().toISOString(),
        });
      }
    }

    store.save();
    await enqueueJob('PROCESS_WEBHOOK', { eventId, type: event.type, orderCount: matchingOrders.length });
    return { status: 'processed', eventId, updatedOrders: matchingOrders.length };
  }

  store.save();
  return { status: 'ignored_event_type', eventId, type: event.type };
}

router.post('/stripe', async (req, res) => {
  try {
    let event = req.body;
    if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && req.headers['stripe-signature']) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      event = stripe.webhooks.constructEvent(
        req.rawBody || JSON.stringify(req.body),
        req.headers['stripe-signature'],
        process.env.STRIPE_WEBHOOK_SECRET
      );
    }

    if (!event || !event.id || !event.type) {
      return res.status(400).json({ error: 'Invalid webhook payload: id and type are required' });
    }

    const result = await handleStripeEvent(event);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: `Webhook error: ${err.message}` });
  }
});

module.exports = { router, handleStripeEvent };
