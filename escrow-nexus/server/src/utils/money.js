/**
 * Integer Minor-Unit Money Utilities (cents / paisa)
 * Prevents IEEE-754 floating-point rounding drift in escrow & split-payment ledgers.
 */

const DEFAULT_FEE_BPS = Number(process.env.PLATFORM_FEE_BPS || 500); // 500 bps = 5.00%

function assertMinorInt(value, label = 'amount') {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Invalid minor-unit integer for ${label}: ${value}`);
  }
}

/**
 * Convert major currency unit (e.g., 49.99) to integer minor units (4999)
 */
function toMinorUnits(majorAmount) {
  const num = Number(majorAmount);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`Invalid major amount: ${majorAmount}`);
  }
  return Math.round(num * 100);
}

/**
 * Format integer minor units (4999) to display string ("$49.99")
 */
function formatMinorUnits(minorAmount, currency = '$') {
  assertMinorInt(minorAmount, 'formatMinorUnits');
  return `${currency}${(minorAmount / 100).toFixed(2)}`;
}

/**
 * Calculate platform fee in minor units using basis points (100 bps = 1%)
 */
function calculatePlatformFee(subtotalMinor, feeBps = DEFAULT_FEE_BPS) {
  assertMinorInt(subtotalMinor, 'subtotalMinor');
  return Math.round((subtotalMinor * feeBps) / 10000);
}

/**
 * Compute split-payment breakdown for a vendor sub-order
 */
function calculateVendorSplit(items, feeBps = DEFAULT_FEE_BPS) {
  let subtotalMinor = 0;
  for (const item of items) {
    assertMinorInt(item.unitPriceMinor, 'unitPriceMinor');
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Invalid quantity: ${item.quantity}`);
    }
    subtotalMinor += item.unitPriceMinor * item.quantity;
  }
  const platformFeeMinor = calculatePlatformFee(subtotalMinor, feeBps);
  const vendorNetMinor = subtotalMinor - platformFeeMinor;
  return {
    subtotalMinor,
    platformFeeMinor,
    vendorNetMinor,
  };
}

module.exports = {
  DEFAULT_FEE_BPS,
  assertMinorInt,
  toMinorUnits,
  formatMinorUnits,
  calculatePlatformFee,
  calculateVendorSplit,
};
