import React from 'react';
import { Link } from 'react-router-dom';
import {
  Laptop,
  Network,
  ShieldCheck,
  Keyboard,
  Cpu,
  Monitor,
  Radar,
  Activity,
  Package,
  Star,
  ShoppingCart,
  BadgeCheck,
} from 'lucide-react';
import { formatMoney } from '../services/api';
import { useCart } from '../context/CartContext';

const ICON_MAP = {
  Laptop,
  Network,
  ShieldCheck,
  Keyboard,
  Cpu,
  Monitor,
  Radar,
  Activity,
  Package,
};

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const IconComp = ICON_MAP[product.visualTheme?.icon] || Package;
  const outOfStock = product.stock <= 0;

  return (
    <div className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
      {/* Cyber-tech visual header */}
      <Link
        to={`/product/${product.id}`}
        className="relative h-44 bg-gradient-to-br from-[#081529] via-[#0b1f3a] to-[#050d1a] flex items-center justify-center border-b border-sky-500/15 overflow-hidden group"
      >
        <div className="absolute inset-0 tech-grid-bg opacity-60" />
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-sky-500/10 blur-2xl group-hover:bg-sky-400/20 transition" />
        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl border border-sky-400/35 bg-[#040b16]/80 shadow-[0_0_24px_rgba(14,165,233,0.28)] group-hover:scale-105 transition">
          <IconComp className="h-10 w-10 text-sky-400" />
        </div>

        {product.visualTheme?.badge && (
          <span className="absolute top-3 left-3 rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300 backdrop-blur-sm">
            {product.visualTheme.badge}
          </span>
        )}

        <span className="absolute top-3 right-3 rounded-full bg-[#040b16]/80 border border-slate-700 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
          {product.category}
        </span>
      </Link>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
            <span className="inline-flex items-center gap-1 truncate">
              <BadgeCheck className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span className="truncate">{product.vendor?.businessName || 'Verified Vendor'}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-400 font-semibold shrink-0">
              <Star className="h-3.5 w-3.5 fill-amber-400" />
              {product.rating}
            </span>
          </div>

          <Link
            to={`/product/${product.id}`}
            className="block font-bold text-white hover:text-sky-300 transition line-clamp-1"
          >
            {product.name}
          </Link>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="pt-3 border-t border-sky-500/15 flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-extrabold text-white">{formatMoney(product.priceMinor)}</div>
            <div className={`text-[11px] font-medium ${outOfStock ? 'text-rose-400' : 'text-emerald-400'}`}>
              {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
            </div>
          </div>

          <button
            disabled={outOfStock}
            onClick={() => addToCart(product, 1, product.variants?.colors?.[0] || 'Standard')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-[#040b16] shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
