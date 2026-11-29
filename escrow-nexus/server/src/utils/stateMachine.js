/**
 * Order & Dispute State Machine
 * Enforces valid transitions, logs timestamp + actor, and guards against race conditions.
 */

const ORDER_STATES = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  REFUNDED: 'REFUNDED',
  DISPUTED: 'DISPUTED',
  CANCELLED: 'CANCELLED',
};

const VALID_TRANSITIONS = {
  [ORDER_STATES.PENDING]: [ORDER_STATES.PAID, ORDER_STATES.CANCELLED],
  [ORDER_STATES.PAID]: [ORDER_STATES.SHIPPED, ORDER_STATES.DISPUTED, ORDER_STATES.REFUNDED, ORDER_STATES.CANCELLED],
  [ORDER_STATES.SHIPPED]: [ORDER_STATES.DELIVERED, ORDER_STATES.DISPUTED],
  [ORDER_STATES.DELIVERED]: [ORDER_STATES.DISPUTED],
  [ORDER_STATES.DISPUTED]: [ORDER_STATES.REFUNDED, ORDER_STATES.DELIVERED],
  [ORDER_STATES.REFUNDED]: [],
  [ORDER_STATES.CANCELLED]: [],
};

function canTransition(currentState, nextState) {
  const allowed = VALID_TRANSITIONS[currentState] || [];
  return allowed.includes(nextState);
}

/**
 * Transitions an order safely.
 * Includes an idempotent check for duplicate webhook/retry events and throws on invalid transitions.
 */
function transitionOrderState(order, nextState, actor, note = '') {
  if (!order || !order.status) {
    throw new Error('Order object with valid status is required');
  }

  // Idempotent guard: if an async webhook delivers PAID when already PAID, skip duplicate transition
  if (order.status === nextState) {
    return { order, changed: false };
  }

  if (!canTransition(order.status, nextState)) {
    const err = new Error(`Invalid state transition: ${order.status} -> ${nextState}`);
    err.statusCode = 409;
    throw err;
  }

  const previousState = order.status;
  order.status = nextState;
  order.updatedAt = new Date().toISOString();

  if (!Array.isArray(order.stateHistory)) {
    order.stateHistory = [];
  }

  order.stateHistory.push({
    from: previousState,
    to: nextState,
    actor: {
      id: actor?.id || 'system',
      role: actor?.role || 'System',
      name: actor?.name || 'System',
    },
    note,
    timestamp: order.updatedAt,
  });

  return { order, changed: true };
}

module.exports = {
  ORDER_STATES,
  VALID_TRANSITIONS,
  canTransition,
  transitionOrderState,
};
