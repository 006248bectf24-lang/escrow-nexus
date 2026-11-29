import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Clock, Truck, XCircle } from 'lucide-react';
import { apiRequest, formatMoney } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [disputeOrder, setDisputeOrder] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadOrders = () => {
    setLoading(true);
    apiRequest('/orders/my')
      .then((data) => setOrders(data.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleConfirmDelivery = async (orderId) => {
    try {
      await apiRequest(`/orders/${orderId}/confirm-delivery`, { method: 'POST' });
      setFeedback(`Delivery confirmed for #${orderId}. Escrow released to vendor!`);
      loadOrders();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleCancel = async (orderId) => {
    try {
      await apiRequest(`/orders/${orderId}/cancel`, { method: 'POST' });
      loadOrders();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleSubmitDispute = async (e) => {
    e.preventDefault();
    if (!disputeOrder) return;
    try {
      await apiRequest(`/orders/${disputeOrder.id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason }),
      });
      setDisputeOrder(null);
      setDisputeReason('');
      setFeedback('Dispute opened and escrow frozen pending Admin review.');
      loadOrders();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white">
          My Escrow <span className="text-sky-400">Orders</span>
        </h1>
        <p className="text-sm text-slate-400">
          Track state transitions, confirm delivery to release escrow, or open a refund dispute.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-sky-400/40 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="glass-card h-48 rounded-2xl animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400">
          No orders yet. Visit the Marketplace to place your first escrow-protected order.
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div key={order.id} className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-500/20 pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg font-extrabold text-white">Order #{order.id}</span>
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.escrowStatus} />
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Vendor: <span className="text-sky-300 font-semibold">{order.vendorName}</span>
                    {order.trackingNumber && (
                      <>
                        {' '}&bull; Tracking: <span className="text-white font-mono">{order.trackingNumber}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xl font-extrabold text-white">{formatMoney(order.subtotalMinor)}</div>
                  <div className="text-xs text-slate-400">
                    Platform Fee: {formatMoney(order.platformFeeMinor)}
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-2">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm bg-[#040b16]/70 rounded-xl px-4 py-2.5 border border-sky-500/10">
                    <div>
                      <span className="font-semibold text-white">{item.name}</span>
                      <span className="text-xs text-slate-400 ml-2">({item.variant}) &times; {item.quantity}</span>
                    </div>
                    <span className="font-bold text-sky-300">
                      {formatMoney(item.unitPriceMinor * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {order.disputeReason && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <strong>Dispute Reason:</strong> {order.disputeReason}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap gap-2">
                  {order.status === 'SHIPPED' && (
                    <button
                      onClick={() => handleConfirmDelivery(order.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-[#040b16] hover:bg-emerald-400 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Delivery &amp; Release Escrow
                    </button>
                  )}
                  {['PAID', 'SHIPPED', 'DELIVERED'].includes(order.status) && (
                    <button
                      onClick={() => setDisputeOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/20 transition"
                    >
                      <AlertTriangle className="h-4 w-4" />
                      Request Refund / Dispute
                    </button>
                  )}
                  {order.status === 'PENDING' && (
                    <button
                      onClick={() => handleCancel(order.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel Order
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-sky-400" />
                  {order.shippingAddress}
                </div>
              </div>

              {/* State Machine Audit Log */}
              <div className="border-t border-sky-500/15 pt-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-sky-400" />
                  Order State Machine Audit Log
                </div>
                <div className="space-y-1.5">
                  {(order.stateHistory || []).map((h, i) => (
                    <div key={i} className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-sky-400">{new Date(h.timestamp).toLocaleString()}</span>
                      <span className="font-bold text-white">{h.from} &rarr; {h.to}</span>
                      <span>by {h.actor?.name} ({h.actor?.role})</span>
                      {h.note && <span className="text-slate-500">&mdash; {h.note}</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dispute Modal */}
      {disputeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleSubmitDispute} className="glass-card w-full max-w-md rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-white">
              Open Refund Dispute (#{disputeOrder.id})
            </h3>
            <p className="text-xs text-slate-400">
              Opening a dispute immediately freezes the escrow funds until an Admin reviews your claim.
            </p>
            <textarea
              required
              rows={3}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Describe the issue (e.g., damaged hardware, wrong variant, non-delivery)..."
              className="w-full rounded-xl border border-sky-500/30 bg-[#040b16] p-3 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeOrder(null)}
                className="rounded-xl border border-slate-600 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-[#040b16]"
              >
                Freeze Escrow &amp; Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
