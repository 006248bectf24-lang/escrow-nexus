import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CheckCircle,
  XCircle,
  Flag,
  BarChart3,
  Activity,
} from 'lucide-react';
import { apiRequest, formatMoney } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('analytics');
  const [feedback, setFeedback] = useState('');

  const loadOverview = () => {
    apiRequest('/admin/overview')
      .then(setData)
      .catch((err) => setFeedback(err.message));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleKyc = async (vendorId, status) => {
    await apiRequest(`/admin/vendors/${vendorId}/kyc`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    setFeedback(`Vendor KYC updated to ${status}`);
    loadOverview();
  };

  const handleResolveDispute = async (orderId, decision) => {
    await apiRequest(`/admin/orders/${orderId}/resolve-dispute`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    setFeedback(`Dispute on #${orderId} resolved (${decision})`);
    loadOverview();
  };

  const handlePayoutDecision = async (payoutId, status) => {
    await apiRequest(`/admin/payouts/${payoutId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    setFeedback(`Payout ${payoutId} marked ${status}`);
    loadOverview();
  };

  const handleFlagProduct = async (product) => {
    await apiRequest(`/admin/products/${product.id}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ flagged: !product.flagged }),
    });
    loadOverview();
  };

  if (!data) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sky-400">Loading Admin Console...</div>;
  }

  const { metrics, analytics, users, products, orders, payouts, ledger, jobLogs } = data;
  const maxVendorRev = Math.max(1, ...analytics.revenuePerVendor.map((v) => v.revenueMinor));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white flex items-center gap-2.5">
          <LayoutDashboard className="h-7 w-7 text-sky-400" />
          Admin <span className="text-sky-400">Moderation &amp; Ledger Console</span>
        </h1>
        <p className="text-sm text-slate-400">
          Platform revenue, escrow ledger, KYC approvals, refund disputes, payouts, and BullMQ job logs.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-sky-400/40 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          {feedback}
        </div>
      )}

      {/* Top Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Total GMV</div>
          <div className="mt-1 text-2xl font-extrabold text-white">{formatMoney(metrics.totalGmvMinor)}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Platform Revenue (5%)</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-400">{formatMoney(metrics.platformRevenueMinor)}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Escrow Held / Frozen</div>
          <div className="mt-1 text-2xl font-extrabold text-sky-400">{formatMoney(metrics.escrowHeldMinor)}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Open Disputes / Pending Payouts</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-400">
            {metrics.openDisputes} / {metrics.pendingPayouts}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sky-500/20 pb-3">
        {['analytics', 'disputes', 'payouts', 'vendors', 'products', 'ledger', 'jobs'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === t ? 'bg-sky-500 text-[#040b16]' : 'border border-sky-500/20 text-slate-300 hover:bg-sky-500/10'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Analytics */}
      {tab === 'analytics' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-sky-400" /> Revenue per Vendor
            </h3>
            <div className="space-y-3">
              {analytics.revenuePerVendor.map((v) => (
                <div key={v.vendorId} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-white">{v.businessName} ({v.ordersCount} orders)</span>
                    <span className="text-sky-400 font-bold">{formatMoney(v.revenueMinor)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#040b16] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300"
                      style={{ width: `${Math.round((v.revenueMinor / maxVendorRev) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-400" /> Orders per Day
            </h3>
            <div className="space-y-2.5">
              {analytics.ordersPerDay.map((d) => (
                <div key={d.date} className="flex items-center justify-between rounded-xl border border-sky-500/15 bg-[#040b16]/70 px-4 py-2.5 text-sm">
                  <span className="font-mono text-slate-300">{d.date}</span>
                  <span className="font-bold text-sky-400">{d.count} order(s)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Disputes */}
      {tab === 'disputes' && (
        <div className="space-y-4">
          {orders.filter((o) => o.status === 'DISPUTED').length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-slate-400">No open refund disputes.</div>
          ) : (
            orders
              .filter((o) => o.status === 'DISPUTED')
              .map((o) => (
                <div key={o.id} className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">Order #{o.id}</span>
                      <StatusBadge status={o.status} />
                      <span className="text-sm font-bold text-sky-400">{formatMoney(o.subtotalMinor)}</span>
                    </div>
                    <p className="text-xs text-amber-200">{o.disputeReason}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleResolveDispute(o.id, 'APPROVE_REFUND')}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white"
                    >
                      <CheckCircle className="h-3.5 w-3.5" /> Approve Refund
                    </button>
                    <button
                      onClick={() => handleResolveDispute(o.id, 'REJECT_DISPUTE')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-[#040b16]"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject &amp; Release
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {/* Payouts */}
      {tab === 'payouts' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-500/20 bg-[#071122] text-xs uppercase text-sky-400">
              <tr>
                <th className="px-4 py-3">Payout ID</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-500/10">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs text-white">{p.id}</td>
                  <td className="px-4 py-3 text-slate-300">#{p.orderId}</td>
                  <td className="px-4 py-3 font-bold text-emerald-400">{formatMoney(p.amountMinor)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {p.status === 'PENDING_ADMIN_APPROVAL' && (
                      <>
                        <button
                          onClick={() => handlePayoutDecision(p.id, 'APPROVED')}
                          className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-[#040b16]"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handlePayoutDecision(p.id, 'REJECTED')}
                          className="rounded-lg bg-rose-500 px-3 py-1 text-xs font-bold text-white"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Vendors KYC */}
      {tab === 'vendors' && (
        <div className="space-y-3">
          {users
            .filter((u) => u.role === 'Vendor')
            .map((v) => (
              <div key={v.id} className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{v.kyc?.businessName || v.name}</span>
                    <StatusBadge status={v.kyc?.status || 'UNSUBMITTED'} />
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {v.email} &bull; Tax ID: {v.kyc?.taxId || 'N/A'} &bull; Account: {v.kyc?.bankAccount || 'N/A'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleKyc(v.id, 'APPROVED')}
                    className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-[#040b16]"
                  >
                    Approve KYC
                  </button>
                  <button
                    onClick={() => handleKyc(v.id, 'REJECTED')}
                    className="rounded-xl border border-rose-500/40 px-3.5 py-2 text-xs font-bold text-rose-300"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Product Moderation */}
      {tab === 'products' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-500/20 bg-[#071122] text-xs uppercase text-sky-400">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Moderation</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-500/10">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                  <td className="px-4 py-3 text-slate-400">{p.category}</td>
                  <td className="px-4 py-3 text-sky-300 font-bold">{formatMoney(p.priceMinor)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.flagged ? 'REJECTED' : 'APPROVED'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleFlagProduct(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 px-3 py-1 text-xs font-semibold text-amber-300"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      {p.flagged ? 'Unflag' : 'Flag'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Transaction Ledger */}
      {tab === 'ledger' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-500/20 bg-[#071122] text-xs uppercase text-sky-400">
              <tr>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-500/10">
              {ledger.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{l.id}</td>
                  <td className="px-4 py-3"><StatusBadge status={l.type} /></td>
                  <td className="px-4 py-3 font-bold text-white">{formatMoney(l.amountMinor)}</td>
                  <td className="px-4 py-3 text-sky-400">{formatMoney(l.feeMinor)}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">{l.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Background Job Logs */}
      {tab === 'jobs' && (
        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          {jobLogs.length === 0 ? (
            <p className="text-sm text-slate-400">No background jobs executed yet in this session.</p>
          ) : (
            jobLogs.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/15 bg-[#040b16]/75 px-4 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-sky-400 mr-2">[{j.name}]</span>
                  <span className="text-slate-200">{j.summary}</span>
                </div>
                <span className="font-mono text-slate-500">{new Date(j.timestamp).toLocaleTimeString()}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
