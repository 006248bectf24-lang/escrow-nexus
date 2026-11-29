import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Laptop,
  Network,
  Cpu,
  ArrowRight,
  Lock,
  CheckCircle2,
  Split,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import ProductCard from '../components/ProductCard';
import { CATEGORY_PILLARS } from '../data/categories';

const PILLAR_ICONS = { Laptop, Network, Cpu, ShieldCheck };

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/products?limit=4&sort=popularity')
      .then((data) => setFeatured(data.products || []))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Banner inspired by dark cyber-tech reference */}
      <section className="relative overflow-hidden border-b border-sky-500/20 bg-gradient-to-b from-[#061224] via-[#040b16] to-[#040b16]">
        <div className="absolute inset-0 tech-grid-bg opacity-80" />
        {/* Decorative glowing circuit lines */}
        <svg
          className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-25 text-sky-400"
          viewBox="0 0 600 400"
          fill="none"
        >
          <path d="M120 40 H360 L410 90 H580" stroke="currentColor" strokeWidth="2" />
          <circle cx="120" cy="40" r="5" fill="currentColor" />
          <path d="M220 140 H440 L480 180 H600" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="220" cy="140" r="4" fill="currentColor" />
          <path d="M80 320 H300 L350 270 H590" stroke="currentColor" strokeWidth="2" />
          <circle cx="80" cy="320" r="5" fill="currentColor" />
        </svg>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300 shadow-[0_0_15px_rgba(14,165,233,0.2)]">
                <Sparkles className="h-3.5 w-3.5" />
                Escrow-Backed Multi-Vendor Hardware Marketplace
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                Multi-Vendor Tech{' '}
                <span className="text-sky-400 drop-shadow-[0_0_18px_rgba(56,189,248,0.45)]">
                  Escrow Marketplace
                </span>
              </h1>

              <div className="flex items-center gap-4 text-xs sm:text-sm font-bold tracking-[0.25em] text-sky-300/90 uppercase">
                <span className="h-px flex-1 max-w-[48px] bg-sky-400/50" />
                <span>SHOP &bull; ESCROW &bull; DELIVER</span>
                <span className="h-px flex-1 max-w-[48px] bg-sky-400/50" />
              </div>

              <p className="max-w-xl text-base text-slate-300 leading-relaxed">
                Purchase workstations, networking gear, embedded kits, and security hardware from multiple
                KYC-verified vendors in a single checkout. Funds stay locked in platform escrow until you
                confirm delivery.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/catalog"
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-[#040b16] shadow-[0_0_25px_rgba(14,165,233,0.45)] hover:bg-sky-400 transition"
                >
                  Explore Marketplace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/35 bg-[#0a1628]/80 px-6 py-3 text-sm font-semibold text-sky-200 hover:bg-sky-500/15 transition"
                >
                  Open Vendor / Demo Portal
                </Link>
              </div>
            </div>

            {/* Right-side glowing Escrow Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="glass-card rounded-2xl p-6 space-y-5 relative overflow-hidden">
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-sky-500/15 blur-2xl" />
                <div className="flex items-center justify-between border-b border-sky-500/20 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15">
                      <Lock className="h-5 w-5 text-sky-400" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">Escrow Protection Active</div>
                      <div className="text-xs text-sky-400">Integer Minor-Unit Ledger</div>
                    </div>
                  </div>
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    LIVE SANDBOX
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-sky-500/20 bg-[#040b16]/80 p-3.5">
                    <div className="text-xs text-slate-400">Split Payment Fee</div>
                    <div className="mt-1 text-xl font-extrabold text-white">5.00%</div>
                    <div className="text-[11px] text-sky-400">Automated per-vendor</div>
                  </div>
                  <div className="rounded-xl border border-sky-500/20 bg-[#040b16]/80 p-3.5">
                    <div className="text-xs text-slate-400">Webhook Guard</div>
                    <div className="mt-1 text-xl font-extrabold text-white">100%</div>
                    <div className="text-[11px] text-emerald-400">Idempotent + Queued</div>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
                    <span>Multi-vendor cart splits automatically at checkout</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
                    <span>Funds held safely until buyer confirms delivery</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
                    <span>Strict state machine prevents invalid order transitions</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Pillar Category Strip (matching the 4-icon divider bar in reference image) */}
          <div className="mt-12 grid grid-cols-2 gap-4 rounded-2xl border border-sky-500/20 bg-[#071122]/85 p-5 sm:grid-cols-4 sm:divide-x sm:divide-sky-500/20">
            {CATEGORY_PILLARS.map((pillar) => {
              const IconComp = PILLAR_ICONS[pillar.icon] || Cpu;
              return (
                <Link
                  key={pillar.name}
                  to={`/catalog?category=${encodeURIComponent(pillar.name)}`}
                  className="flex flex-col items-center text-center px-3 py-2 group hover:bg-sky-500/5 rounded-xl sm:rounded-none transition"
                >
                  <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/10 text-sky-400 group-hover:shadow-[0_0_15px_rgba(14,165,233,0.35)] transition">
                    <IconComp className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-white group-hover:text-sky-300 transition">
                    {pillar.name}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{pillar.subtitle}</div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Featured <span className="text-sky-400">Hardware &amp; Gear</span>
            </h2>
            <p className="text-sm text-slate-400">
              Top-rated equipment from KYC-verified marketplace vendors
            </p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-400 hover:text-sky-300"
          >
            View All Products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="glass-card h-80 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* How Escrow Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-card rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-white mb-6">
            How <span className="text-sky-400">Escrow &amp; Split Payments</span> Work
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-sky-500/20 bg-[#040b16]/75 p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Split className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white">1. Multi-Vendor Checkout</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Add items from multiple sellers into one cart. Checkout automatically groups sub-orders per
                vendor and calculates the 5% platform fee in integer cents.
              </p>
            </div>
            <div className="rounded-xl border border-sky-500/20 bg-[#040b16]/75 p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white">2. Platform Escrow Hold</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Payment is captured safely into the Escrow Ledger. Vendors ship with tracking numbers while
                funds remain protected against non-delivery.
              </p>
            </div>
            <div className="rounded-xl border border-sky-500/20 bg-[#040b16]/75 p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white">3. Confirm &amp; Release</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Once you confirm delivery, a background job schedules the vendor payout. Need help? Open a
                dispute to freeze escrow for Admin resolution.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
