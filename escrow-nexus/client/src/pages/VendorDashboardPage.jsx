import React, { useEffect, useState } from 'react';
import {
  Store,
  Plus,
  Archive,
  Trash2,
  Truck,
  BadgeCheck,
  DollarSign,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatMoney } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function VendorDashboardPage() {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [summary, setSummary] = useState({ escrowHeldMinor: 0, releasedMinor: 0 });
  const [feedback, setFeedback] = useState('');

  // KYC form
  const [businessName, setBusinessName] = useState(user?.kyc?.businessName || '');
  const [taxId, setTaxId] = useState(user?.kyc?.taxId || '');
  const [bankAccount, setBankAccount] = useState(user?.kyc?.bankAccount || '');

  // New Product form
  const [showNew, setShowNew] = useState(false);
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCategory, setPCategory] = useState('Workstations');
  const [pPrice, setPPrice] = useState('');
  const [pStock, setPStock] = useState('10');

  const loadVendorData = async () => {
    try {
      const [prodRes, ordRes, payRes] = await Promise.all([
        apiRequest('/vendor/products'),
        apiRequest('/vendor/orders'),
        apiRequest('/vendor/payouts'),
      ]);
      setProducts(prodRes.products || []);
      setOrders(ordRes.orders || []);
      setPayouts(payRes.payouts || []);
      setSummary(payRes.summary || { escrowHeldMinor: 0, releasedMinor: 0 });
    } catch (err) {
      setFeedback(err.message);
    }
  };

  useEffect(() => {
    loadVendorData();
  }, []);

  const handleKycSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/vendor/kyc', {
        method: 'POST',
        body: JSON.stringify({ businessName, taxId, bankAccount }),
      });
      await refreshUser();
      setFeedback(res.message);
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/vendor/products', {
        method: 'POST',
        body: JSON.stringify({
          name: pName,
          description: pDesc,
          category: pCategory,
          price: Number(pPrice),
          stock: Number(pStock),
        }),
      });
      setPName('');
      setPDesc('');
      setPPrice('');
      setShowNew(false);
      setFeedback('Product created and synced to search index.');
      loadVendorData();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleToggleArchive = async (product) => {
    const nextStatus = product.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
    await apiRequest(`/vendor/products/${product.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    loadVendorData();
  };

  const handleDeleteProduct = async (id) => {
    await apiRequest(`/vendor/products/${id}`, { method: 'DELETE' });
    loadVendorData();
  };

  const handleShipOrder = async (orderId) => {
    const tracking = `TRK-${Math.floor(100000 + Math.random() * 900000)}`;
    await apiRequest(`/vendor/orders/${orderId}/ship`, {
      method: 'POST',
      body: JSON.stringify({ trackingNumber: tracking }),
    });
    setFeedback(`Order #${orderId} marked as SHIPPED (${tracking}).`);
    loadVendorData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Store className="h-7 w-7 text-sky-400" />
            Vendor <span className="text-sky-400">Dashboard</span>
          </h1>
          <p className="text-sm text-slate-400">
            Manage your inventory, fulfill orders, track escrow holds, and submit KYC verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">KYC Status:</span>
          <StatusBadge status={user?.kyc?.status || 'UNSUBMITTED'} />
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-sky-400/40 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          {feedback}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-sky-400" /> Held in Escrow
          </div>
          <div className="mt-1 text-2xl font-extrabold text-white">{formatMoney(summary.escrowHeldMinor)}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" /> Released Earnings
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-400">{formatMoney(summary.releasedMinor)}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Active Products</div>
          <div className="mt-1 text-2xl font-extrabold text-white">{products.length}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Vendor Orders</div>
          <div className="mt-1 text-2xl font-extrabold text-white">{orders.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sky-500/20 pb-3">
        {['products', 'orders', 'payouts', 'kyc'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === t ? 'bg-sky-500 text-[#040b16]' : 'border border-sky-500/20 text-slate-300 hover:bg-sky-500/10'
            }`}
          >
            {t === 'kyc' ? 'KYC Onboarding' : t}
          </button>
        ))}
      </div>

      {/* Products Tab */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">My Products (Vendor-Scoped)</h2>
            <button
              onClick={() => setShowNew(!showNew)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-[#040b16]"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>

          {showNew && (
            <form onSubmit={handleCreateProduct} className="glass-card rounded-2xl p-5 grid gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="Product Name"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="rounded-xl border border-sky-500/25 bg-[#040b16] px-3 py-2 text-sm text-white"
              />
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                className="rounded-xl border border-sky-500/25 bg-[#040b16] px-3 py-2 text-sm text-white"
              >
                <option>Workstations</option>
                <option>Networking</option>
                <option>Embedded Systems</option>
                <option>Cybersecurity</option>
                <option>Peripherals</option>
              </select>
              <input
                required
                type="number"
                step="0.01"
                placeholder="Price ($)"
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                className="rounded-xl border border-sky-500/25 bg-[#040b16] px-3 py-2 text-sm text-white"
              />
              <input
                required
                type="number"
                placeholder="Stock Quantity"
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
                className="rounded-xl border border-sky-500/25 bg-[#040b16] px-3 py-2 text-sm text-white"
              />
              <textarea
                required
                placeholder="Product description..."
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-sky-500/25 bg-[#040b16] px-3 py-2 text-sm text-white"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowNew(false)} className="px-4 py-2 text-xs text-slate-400">
                  Cancel
                </button>
                <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-bold text-[#040b16]">
                  Publish Product
                </button>
              </div>
            </form>
          )}

          <div className="glass-card rounded-2xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sky-500/20 bg-[#071122] text-xs uppercase text-sky-400">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-500/10">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-sky-500/5">
                    <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                    <td className="px-4 py-3 text-slate-400">{p.category}</td>
                    <td className="px-4 py-3 font-bold text-sky-300">{formatMoney(p.priceMinor)}</td>
                    <td className="px-4 py-3 text-slate-300">{p.stock}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleToggleArchive(p)}
                        title="Archive / Activate"
                        className="rounded-lg border border-sky-500/25 p-1.5 text-slate-300 hover:text-sky-400"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        title="Delete"
                        className="rounded-lg border border-rose-500/25 p-1.5 text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">Order #{o.id}</span>
                  <StatusBadge status={o.status} />
                  <StatusBadge status={o.escrowStatus} />
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Buyer: {o.buyerName} &bull; Net Payout: <span className="text-emerald-400 font-bold">{formatMoney(o.vendorNetMinor)}</span>
                </div>
              </div>
              <div>
                {o.status === 'PAID' && (
                  <button
                    onClick={() => handleShipOrder(o.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-[#040b16]"
                  >
                    <Truck className="h-4 w-4" /> Mark as Shipped
                  </button>
                )}
                {o.trackingNumber && (
                  <span className="text-xs font-mono text-sky-300">Tracking: {o.trackingNumber}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Payouts Tab */}
      {tab === 'payouts' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-500/20 bg-[#071122] text-xs uppercase text-sky-400">
              <tr>
                <th className="px-4 py-3">Payout ID</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Net Amount</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-500/10">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No payouts scheduled yet. Payouts are queued automatically when buyers confirm delivery.
                  </td>
                </tr>
              ) : (
                payouts.map((pay) => (
                  <tr key={pay.id}>
                    <td className="px-4 py-3 font-mono text-xs text-white">{pay.id}</td>
                    <td className="px-4 py-3 text-slate-300">#{pay.orderId}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400">{formatMoney(pay.amountMinor)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">{pay.destinationAccount}</td>
                    <td className="px-4 py-3"><StatusBadge status={pay.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* KYC Tab */}
      {tab === 'kyc' && (
        <form onSubmit={handleKycSubmit} className="glass-card max-w-xl rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold">
            <BadgeCheck className="h-5 w-5 text-sky-400" />
            Vendor KYC Verification (Stripe Connect Onboarding)
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Registered Business Name</label>
            <input
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g., CyberCore Hardware Labs"
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Tax ID / NTN</label>
            <input
              required
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="PK-NTN-0000000"
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Bank IBAN / Payout Account</label>
            <input
              required
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
              placeholder="IBAN-PK..."
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2 text-sm text-white"
            />
          </div>
          <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-[#040b16]">
            Submit KYC for Admin Approval
          </button>
        </form>
      )}
    </div>
  );
}
