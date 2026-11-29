import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, UserPlus, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Buyer');
  const [resetCode, setResetCode] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        navigate(u.role === 'Vendor' ? '/vendor' : u.role === 'Admin' ? '/admin' : '/');
      } else if (mode === 'register') {
        const u = await register(name, email, password, role);
        navigate(u.role === 'Vendor' ? '/vendor' : u.role === 'Admin' ? '/admin' : '/');
      } else if (mode === 'forgot') {
        if (!resetSent) {
          const res = await apiRequest('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
          });
          setResetSent(true);
          setMessage(res.message);
        } else {
          const res = await apiRequest('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email, code: resetCode, newPassword: password }),
          });
          setMessage(res.message);
          setMode('login');
          setResetSent(false);
        }
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const quickDemoLogin = async (demoEmail) => {
    setError('');
    try {
      const u = await login(demoEmail, 'Password123!');
      navigate(u.role === 'Vendor' ? '/vendor' : u.role === 'Admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/40 bg-sky-500/15">
            <ShieldCheck className="h-6 w-6 text-sky-400" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">
            {mode === 'login' ? 'Sign In to EscrowNexus' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p className="text-xs text-slate-400">
            Role-based access for Buyers, Vendors, and Platform Admins
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-sky-500/20 bg-[#040b16] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-lg py-2 transition ${mode === 'login' ? 'bg-sky-500 text-[#040b16]' : 'text-slate-400'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-lg py-2 transition ${mode === 'register' ? 'bg-sky-500 text-[#040b16]' : 'text-slate-400'}`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => setMode('forgot')}
            className={`rounded-lg py-2 transition ${mode === 'forgot' ? 'bg-sky-500 text-[#040b16]' : 'text-slate-400'}`}
          >
            Forgot
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ayesha Khan"
                className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          {mode === 'forgot' && resetSent && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">6-Digit Email Code</label>
              <input
                required
                type="text"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          )}

          {(mode !== 'forgot' || resetSent) && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {mode === 'forgot' ? 'New Password' : 'Password'}
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Account Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="Buyer">Buyer (Shop with Escrow Protection)</option>
                <option value="Vendor">Vendor (Sell Products &amp; Receive Payouts)</option>
                <option value="Admin">Admin (Moderation &amp; Dispute Resolution)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 py-3 text-sm font-bold text-[#040b16] shadow-[0_0_20px_rgba(14,165,233,0.35)] hover:bg-sky-400 transition"
          >
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : mode === 'register' ? <UserPlus className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            {mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : resetSent
              ? 'Confirm Password Reset'
              : 'Send Reset Code'}
          </button>
        </form>

        {/* One-Click Demo Logins */}
        <div className="border-t border-sky-500/20 pt-4 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
            Instant Demo Accounts (Password: Password123!)
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickDemoLogin('buyer@escrownexus.dev')}
              className="rounded-lg border border-sky-500/25 bg-[#040b16] py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/15 transition"
            >
              Buyer Demo
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin('vendor1@escrownexus.dev')}
              className="rounded-lg border border-sky-500/25 bg-[#040b16] py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/15 transition"
            >
              Vendor Demo
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin('admin@escrownexus.dev')}
              className="rounded-lg border border-sky-500/25 bg-[#040b16] py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/15 transition"
            >
              Admin Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
