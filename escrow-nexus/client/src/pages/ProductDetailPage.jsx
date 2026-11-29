import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  ShieldCheck,
  ShoppingCart,
  Star,
  Package,
  Lock,
} from 'lucide-react';
import { apiRequest, formatMoney } from '../services/api';
import { useCart } from '../context/CartContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/products/${id}`)
      .then((data) => {
        setProduct(data.product);
        setSelectedColor(data.product.variants?.colors?.[0] || 'Standard');
        setSelectedSize(data.product.variants?.sizes?.[0] || 'Default');
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sky-400">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center space-y-4">
        <p className="text-xl font-bold text-white">Product not found</p>
        <Link to="/catalog" className="text-sky-400 hover:underline">Back to Marketplace</Link>
      </div>
    );
  }

  const variantLabel = `${selectedColor} / ${selectedSize}`;
  const outOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-400 hover:text-sky-300"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Visual Preview */}
        <div className="lg:col-span-6 glass-card rounded-2xl p-8 flex flex-col items-center justify-center min-h-[360px] relative overflow-hidden">
          <div className="absolute inset-0 tech-grid-bg opacity-70" />
          <div className="relative z-10 flex h-32 w-32 items-center justify-center rounded-3xl border border-sky-400/40 bg-[#040b16]/90 shadow-[0_0_40px_rgba(14,165,233,0.3)]">
            <Package className="h-16 w-16 text-sky-400" />
          </div>
          <div className="relative z-10 mt-6 text-center">
            <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              {product.category}
            </span>
          </div>
        </div>

        {/* Info & Purchase */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-3 text-xs text-slate-400 mb-2">
              <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                <Star className="h-4 w-4 fill-amber-400" /> {product.rating} ({product.reviewCount} reviews)
              </span>
              <span>&bull;</span>
              <span className={outOfStock ? 'text-rose-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                {outOfStock ? 'Out of Stock' : `${product.stock} units available`}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold text-white">{product.name}</h1>
            <div className="mt-3 text-3xl font-extrabold text-sky-400">
              {formatMoney(product.priceMinor)}
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{product.description}</p>

          {/* Variants */}
          <div className="space-y-4 border-y border-sky-500/20 py-4">
            {product.variants?.colors?.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Finish / Color
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.colors.map((c) => (
                    <button
                      key={c}
                      onClick={() => setSelectedColor(c)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        selectedColor === c
                          ? 'bg-sky-500 text-[#040b16]'
                          : 'border border-sky-500/25 bg-[#040b16] text-slate-300'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.variants?.sizes?.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Configuration / Edition
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        selectedSize === s
                          ? 'bg-sky-500 text-[#040b16]'
                          : 'border border-sky-500/25 bg-[#040b16] text-slate-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quantity + Add to Cart */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-xl border border-sky-500/30 bg-[#040b16]">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-bold text-slate-300 hover:text-white"
              >
                -
              </button>
              <span className="px-3 text-sm font-bold text-white">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                className="px-3.5 py-2.5 text-sm font-bold text-slate-300 hover:text-white"
              >
                +
              </button>
            </div>

            <button
              disabled={outOfStock}
              onClick={() => {
                addToCart(product, quantity, variantLabel);
                navigate('/cart');
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-[#040b16] shadow-[0_0_20px_rgba(14,165,233,0.35)] hover:bg-sky-400 disabled:opacity-40 transition"
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart &amp; Checkout
            </button>
          </div>

          {/* Vendor & Escrow Card */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="glass-card rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                <BadgeCheck className="h-4 w-4" />
                {product.vendor?.kycStatus === 'APPROVED' ? 'KYC Verified Vendor' : 'Marketplace Vendor'}
              </div>
              <div className="text-sm font-bold text-white">
                {product.vendor?.businessName || 'Verified Seller'}
              </div>
              <div className="text-xs text-slate-400">Managed by {product.vendor?.name}</div>
            </div>

            <div className="glass-card rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <Lock className="h-4 w-4" />
                Escrow Protected
              </div>
              <div className="text-sm font-bold text-white">Delivery Guarantee</div>
              <div className="text-xs text-slate-400">Funds released only after your confirmation</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
