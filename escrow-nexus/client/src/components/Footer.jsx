import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Cpu, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-sky-500/20 bg-[#030811] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-sky-400" />
              <span className="text-lg font-extrabold text-white">
                Escrow<span className="text-sky-400">Nexus</span>
              </span>
            </div>
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              Multi-vendor hardware &amp; engineering marketplace powered by integer-precision escrow accounting,
              automated split payouts, and idempotent payment webhooks.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs text-sky-300/80">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1">
                <Lock className="h-3.5 w-3.5" /> Escrow Protected
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1">
                <Cpu className="h-3.5 w-3.5" /> BullMQ Job Queue
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1">
                <Globe className="h-3.5 w-3.5" /> Stripe Connect Ready
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-sky-400 mb-3">Marketplace</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/catalog" className="hover:text-sky-300">Browse Catalog</Link></li>
              <li><Link to="/cart" className="hover:text-sky-300">Multi-Vendor Cart</Link></li>
              <li><Link to="/orders" className="hover:text-sky-300">Track Escrow Orders</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-sky-400 mb-3">Portals</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/vendor" className="hover:text-sky-300">Vendor Dashboard</Link></li>
              <li><Link to="/admin" className="hover:text-sky-300">Admin Console</Link></li>
              <li><Link to="/auth" className="hover:text-sky-300">Sign In / Register</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-sky-500/10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <span>EscrowNexus &bull; Multi-Vendor Marketplace with Escrow Payments</span>
          <span>5% Platform Fee &bull; Integer Minor-Unit Ledger</span>
        </div>
      </div>
    </footer>
  );
}
