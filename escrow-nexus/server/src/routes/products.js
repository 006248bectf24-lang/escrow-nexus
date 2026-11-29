const express = require('express');
const store = require('../data/store');

const router = express.Router();

/**
 * GET /api/products
 * Supports full-text search, faceted filters (category, minPrice, maxPrice, minRating, inStock),
 * sorting (price_asc, price_desc, newest, popularity), and offset pagination.
 */
router.get('/', (req, res) => {
  const db = store.get();
  const {
    q = '',
    category = '',
    minPrice,
    maxPrice,
    minRating,
    inStock,
    sort = 'popularity',
    page = '1',
    limit = '12',
  } = req.query;

  // Use synchronized search index for full-text matching
  const queryTerms = String(q).trim().toLowerCase().split(/\s+/).filter(Boolean);
  let matchingIds = null;
  if (queryTerms.length > 0) {
    matchingIds = new Set(
      db.searchIndex
        .filter((entry) => queryTerms.every((term) => entry.text.includes(term)))
        .map((entry) => entry.id)
    );
  }

  let results = db.products.filter((p) => {
    if (p.status !== 'ACTIVE' || p.flagged) return false;
    if (matchingIds && !matchingIds.has(p.id)) return false;
    if (category && category !== 'All' && p.category !== category) return false;
    if (minPrice !== undefined && minPrice !== '' && p.priceMinor < Number(minPrice) * 100) return false;
    if (maxPrice !== undefined && maxPrice !== '' && p.priceMinor > Number(maxPrice) * 100) return false;
    if (minRating !== undefined && minRating !== '' && p.rating < Number(minRating)) return false;
    if (inStock === 'true' && p.stock <= 0) return false;
    return true;
  });

  if (sort === 'price_asc') results.sort((a, b) => a.priceMinor - b.priceMinor);
  else if (sort === 'price_desc') results.sort((a, b) => b.priceMinor - a.priceMinor);
  else if (sort === 'newest') results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  else results.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const total = results.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const offset = (pageNum - 1) * limitNum;
  const paginated = results.slice(offset, offset + limitNum).map((p) => {
    const vendor = db.users.find((u) => u.id === p.vendorId);
    return {
      ...p,
      vendor: vendor
        ? {
            id: vendor.id,
            name: vendor.name,
            businessName: vendor.kyc?.businessName || vendor.name,
            kycStatus: vendor.kyc?.status || 'UNSUBMITTED',
          }
        : null,
    };
  });

  const categories = [...new Set(db.products.filter((p) => p.status === 'ACTIVE').map((p) => p.category))];

  return res.json({
    products: paginated,
    categories,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
    },
  });
});

router.get('/:id', (req, res) => {
  const db = store.get();
  const product = db.products.find((p) => p.id === req.params.id && p.status !== 'DELETED');
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const vendor = db.users.find((u) => u.id === product.vendorId);
  return res.json({
    product: {
      ...product,
      vendor: vendor
        ? {
            id: vendor.id,
            name: vendor.name,
            businessName: vendor.kyc?.businessName || vendor.name,
            kycStatus: vendor.kyc?.status || 'UNSUBMITTED',
          }
        : null,
    },
  });
});

module.exports = router;
