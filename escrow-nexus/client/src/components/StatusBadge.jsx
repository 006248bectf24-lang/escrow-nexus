import React from 'react';

const STATUS_STYLES = {
  PENDING: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
  PAID: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
  SHIPPED: 'border-indigo-400/40 bg-indigo-500/15 text-indigo-300',
  DELIVERED: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  DISPUTED: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  REFUNDED: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
  CANCELLED: 'border-slate-600/40 bg-slate-700/20 text-slate-400',
  HELD: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
  RELEASED: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  FROZEN: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  APPROVED: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  PENDING_ADMIN_APPROVAL: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  REJECTED: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'border-slate-500/30 bg-slate-800 text-slate-300';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${cls}`}>
      {String(status).replace(/_/g, ' ')}
    </span>
  );
}
