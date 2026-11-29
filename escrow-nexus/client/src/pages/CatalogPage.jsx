import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { apiRequest } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('popularity');
  const [page, setPage] = useState(1);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (category && category !== 'All') params.set('category', category);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (minRating) params.set('minRating', minRating);
      if (inStock) params.set('inStock', 'true');
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '8');

      const data = await apiRequest(`/products?${params.toString()}`);
      setProducts(data.products || []);
      setCategories(['All', ...(data.categories || [])]);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [category, sort, page, inStock, minRating]);

  // Client-side instant .filter() refinement on top of backend full-text search
  const visibleProducts = products.filter((p) => {
    if (!query.trim()) return true;
    const term = query.trim().toLowerCase();
    return p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term);
  });

  const handleReset = () => {
    setQuery('');
    setCategory('All');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setInStock(false);
    setSort('popularity');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">
            Marketplace <span className="text-sky-400">Catalog</span>
          </h1>
          <p className="text-sm text-slate-400">
            Full-text search, faceted filters, and verified vendor inventory ({pagination.total} items)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-sky-500/30 bg-[#0a1628] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Faceted Filters Sidebar */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="glass-card rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-sky-500/20 pb-3">
              <span className="flex items-center gap-2 text-sm font-bold text-white">
                <SlidersHorizontal className="h-4 w-4 text-sky-400" />
                Faceted Filters
              </span>
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            {/* Search Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-400/70" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
                  placeholder="Filter by name..."
                  className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] py-2 pl-9 pr-3 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Category */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setCategory(cat);
                      setPage(1);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      category === cat
                        ? 'bg-sky-500 text-[#040b16]'
                        : 'border border-sky-500/20 bg-[#040b16] text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Price Range ($)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="rounded-lg border border-sky-500/25 bg-[#040b16] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="rounded-lg border border-sky-500/25 bg-[#040b16] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <button
                onClick={() => {
                  setPage(1);
                  fetchProducts();
                }}
                className="w-full rounded-lg border border-sky-400/35 bg-sky-500/10 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition"
              >
                Apply Price &amp; Search
              </button>
            </div>

            {/* Rating */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Minimum Rating
              </label>
              <select
                value={minRating}
                onChange={(e) => {
                  setMinRating(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-sky-500/25 bg-[#040b16] px-2.5 py-2 text-xs text-white"
              >
                <option value="">Any Rating</option>
                <option value="4.8">4.8+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.0">4.0+ Stars</option>
              </select>
            </div>

            {/* In Stock */}
            <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => {
                  setInStock(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-sky-500/40 bg-[#040b16] text-sky-500"
              />
              In Stock Only
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="glass-card h-80 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center space-y-3">
              <p className="text-lg font-bold text-white">No matching products found</p>
              <p className="text-sm text-slate-400">Try clearing your filters or searching another keyword.</p>
              <button
                onClick={handleReset}
                className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-[#040b16]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-sky-500/30 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-sky-500/30 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
