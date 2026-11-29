import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Lock, Store, CreditCard, ArrowRight, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatMoney } from '../services/api';

export default function CartCheckoutPage() {
  const { items, groupedByVendor, grandSubtotalMinor, updateQuantity, removeFromCart, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState('House 14, Street 7, Sector F-10/3, Islamabad');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const platformFeeTotal = Math.round((grandSubtotalMinor * 500) / 10000);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        shippingAddress,
        autoConfirmSandbox: true,
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          variant: i.variant,
        })),
      };
      await apiRequest('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      clearCart();
      navigate('/orders');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <div className="glass-card rounded-2xl p-12 space-y-4">
          <h1 className="text-2xl font-extrabold text-white">Your Multi-Vendor Cart is Empty</h1>
          <p className="text-sm text-slate-400">
            Add hardware from different vendors — our checkout automatically splits and protects every order in escrow.
          </p>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-[#040b16]"
          >
            Browse Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white">
          Multi-Vendor <span className="text-sky-400">Escrow Checkout</span>
        </h1>
        <p className="text-sm text-slate-400">
          Items are automatically grouped by vendor with per-vendor split totals and 5% platform fee.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Grouped Vendor Carts */}
        <div className="lg:col-span-8 space-y-5">
          {groupedByVendor.map((group) => {
            const feeMinor = Math.round((group.subtotalMinor * 500) / 10000);
            const vendorNetMinor = group.subtotalMinor - feeMinor;
            return (
              <div key={group.vendorId} className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-sky-400" />
                    <span className="font-bold text-white">{group.vendorName}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Vendor Net: <span className="text-emerald-400 font-semibold">{formatMoney(vendorNetMinor)}</span>
                    {' '}&bull; Platform Fee (5%): <span className="text-sky-400 font-semibold">{formatMoney(feeMinor)}</span>
                  </div>
                </div>

                <div className="divide-y divide-sky-500/10">
                  {group.items.map((item) => (
                    <div key={`${item.product.id}-${item.variant}`} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{item.product.name}</div>
                        <div className="text-xs text-slate-400">
                          Variant: {item.variant} &bull; {formatMoney(item.product.priceMinor)} each
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center rounded-lg border border-sky-500/25 bg-[#040b16]">
                          <button
                            onClick={() => updateQuantity(item.product.id, item.variant, item.quantity - 1)}
                            className="px-2.5 py-1 text-xs font-bold text-slate-300"
                          >
                            -
                          </button>
                          <span className="px-2 text-xs font-bold text-white">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.product.id, item.variant, item.quantity + 1)}
                            className="px-2.5 py-1 text-xs font-bold text-slate-300"
                          >
                            +
                          </button>
                        </div>
                        <div className="w-20 text-right font-bold text-white text-sm">
                          {formatMoney(item.product.priceMinor * item.quantity)}
                        </div>
                        <button
                          onClick={() => removeFromCart(item.product.id, item.variant)}
                          className="text-slate-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary & Payment */}
        <form onSubmit={handleCheckout} className="lg:col-span-4 space-y-5">
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-extrabold text-white border-b border-sky-500/20 pb-3">
              Escrow Order Summary
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Vendors in Checkout</span>
                <span className="font-semibold text-white">{groupedByVendor.length}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Included Platform Fee (5%)</span>
                <span className="font-semibold text-sky-400">{formatMoney(platformFeeTotal)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-sky-500/20">
                <span>Total Held in Escrow</span>
                <span className="text-sky-400">{formatMoney(grandSubtotalMinor)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Shipping Address
              </label>
              <textarea
                required
                rows={3}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] p-3 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3 text-xs text-sky-200 flex gap-2.5">
              <Lock className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                Your payment is held safely in platform escrow and released to each vendor only after you confirm delivery.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 py-3.5 text-sm font-bold text-[#040b16] shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:bg-sky-400 disabled:opacity-50 transition"
            >
              <CreditCard className="h-4 w-4" />
              {submitting ? 'Creating Escrow PaymentIntent...' : `Pay ${formatMoney(grandSubtotalMinor)} via Escrow`}
            </button>

            {!user && (
              <p className="text-center text-xs text-amber-300">
                You will be prompted to sign in before completing checkout.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
