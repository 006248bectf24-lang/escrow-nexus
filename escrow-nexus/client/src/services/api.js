const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function formatMoney(minorUnits = 0) {
  return `$${(Number(minorUnits) / 100).toFixed(2)}`;
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('escrow_nexus_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
