const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/data/store');
const { toMinorUnits, calculatePlatformFee, calculateVendorSplit } = require('../src/utils/money');
const { ORDER_STATES, canTransition, transitionOrderState } = require('../src/utils/stateMachine');
const { handleStripeEvent } = require('../src/routes/webhooks');

test('Money math uses integer minor units without floating-point drift', () => {
  assert.equal(toMinorUnits(19.99), 1999);
  assert.equal(calculatePlatformFee(10000, 500), 500); // 5% of $100.00 = $5.00 (500 cents)
  const split = calculateVendorSplit([
    { unitPriceMinor: 6900, quantity: 2 },
    { unitPriceMinor: 16500, quantity: 1 },
  ]);
  assert.equal(split.subtotalMinor, 30300);
  assert.equal(split.platformFeeMinor, 1515);
  assert.equal(split.vendorNetMinor, 28785);
});

test('Order state machine allows valid transitions and blocks invalid ones', () => {
  assert.equal(canTransition(ORDER_STATES.PENDING, ORDER_STATES.PAID), true);
  assert.equal(canTransition(ORDER_STATES.PENDING, ORDER_STATES.DELIVERED), false);

  const order = {
    id: 'ord_test_1',
    status: ORDER_STATES.PENDING,
    stateHistory: [],
  };

  const r1 = transitionOrderState(order, ORDER_STATES.PAID, { id: 'sys', role: 'Webhook', name: 'Stripe' }, 'Paid');
  assert.equal(r1.changed, true);
  assert.equal(order.status, ORDER_STATES.PAID);

  // Idempotent duplicate transition should not throw
  const r2 = transitionOrderState(order, ORDER_STATES.PAID, { id: 'sys', role: 'Webhook', name: 'Stripe' }, 'Retry');
  assert.equal(r2.changed, false);

  // Invalid transition PENDING/PAID -> DELIVERED directly should throw 409
  assert.throws(
    () => transitionOrderState(order, ORDER_STATES.DELIVERED, { id: 'b1', role: 'Buyer', name: 'Buyer' }),
    /Invalid state transition/
  );
});

test('Webhook handler enforces idempotency and buffers early webhook race conditions', async () => {
  store.resetForTests();
  const db = store.get();

  const earlyEvent = {
    id: 'evt_race_001',
    type: 'payment_intent.succeeded',
    data: { object: { id: 'pi_early_intent_99' } },
  };

  const first = await handleStripeEvent(earlyEvent);
  assert.equal(first.status, 'buffered_for_race_condition');
  assert.ok(db.pendingWebhookIntents['pi_early_intent_99']);

  // Duplicate delivery of the exact same webhook event ID must be ignored
  const duplicate = await handleStripeEvent(earlyEvent);
  assert.equal(duplicate.status, 'duplicate_ignored');
});
