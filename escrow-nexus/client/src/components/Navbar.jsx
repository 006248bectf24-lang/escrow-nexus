import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  ShoppingCart,
  Search,
  User,
  LogOut,
  Store,
  LayoutDashboard,
  PackageCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/catalog?q=${encodeURIComponent(searchTerm.trim())}`);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-sky-500/20 bg-[#040b16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/10 shadow-[0_0_15px_rgba(14,165,233,0.3)] group-hover:bg-sky-500/20 transition">
            <ShieldCheck className="h-6 w-6 text-sky-400" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Escrow<span className="text-sky-400">Nexus</span>
            </span>
            <p className="text-[10px] font-medium uppercase tracking-widest text-sky-300/70">
              Multi-Vendor Escrow
            </p>
          </div>
        </Link>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-400/70" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search hardware, security keys, networking..."
            className="w-full rounded-xl border border-sky-500/25 bg-[#0a1628] py-2 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400/50"
          />
        </form>

        <nav className="hidden lg:flex items-center gap-2">
          <Link
            to="/catalog"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-sky-500/10 hover:text-sky-300 transition"
          >
            Marketplace
          </Link>

          {user && (
            <Link
              to="/orders"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-sky-500/10 hover:text-sky-300 transition"
            >
              <PackageCheck className="h-4 w-4 text-sky-400" />
              Orders
            </Link>
          )}

          {user && (user.role === 'Vendor' || user.role === 'Admin') && (
            <Link
              to="/vendor"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-sky-500/10 hover:text-sky-300 transition"
            >
              <Store className="h-4 w-4 text-sky-400" />
              Vendor Hub
            </Link>
          )}

          {user?.role === 'Admin' && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-sky-500/10 hover:text-sky-300 transition"
            >
              <LayoutDashboard className="h-4 w-4 text-sky-400" />
              Admin
            </Link>
          )}

          <Link
            to="/cart"
            className="relative flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-sm font-semibold text-sky-300 hover:bg-sky-500/20 transition"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Cart</span>
            {totalCount > 0 && (
              <span className="ml-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sky-400 px-1.5 text-xs font-bold text-[#040b16]">
                {totalCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-sky-500/20">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-200 hover:bg-sky-500/10 transition"
              >
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-full border border-sky-400/40 object-cover"
                />
                <div className="text-left leading-tight">
                  <div className="text-xs font-semibold text-white">{user.name}</div>
                  <div className="text-[10px] text-sky-400">{user.role}</div>
                </div>
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign Out"
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-[#040b16] shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:bg-sky-400 transition"
            >
              <User className="h-4 w-4" />
              Sign In
            </Link>
          )}
        </nav>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden rounded-lg border border-sky-500/30 p-2 text-sky-300"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-sky-500/20 bg-[#071122] px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-400/70" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] py-2 pl-9 pr-4 text-sm text-white"
            />
          </form>
          <div className="flex flex-col gap-2">
            <Link to="/catalog" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-slate-200 hover:bg-sky-500/10">Marketplace</Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sky-300 hover:bg-sky-500/10">Cart ({totalCount})</Link>
            {user && <Link to="/orders" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-slate-200 hover:bg-sky-500/10">My Orders</Link>}
            {user && (user.role === 'Vendor' || user.role === 'Admin') && (
              <Link to="/vendor" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-slate-200 hover:bg-sky-500/10">Vendor Hub</Link>
            )}
            {user?.role === 'Admin' && (
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-slate-200 hover:bg-sky-500/10">Admin Console</Link>
            )}
            {user ? (
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-slate-200 hover:bg-sky-500/10">Profile ({user.name})</Link>
            ) : (
              <Link to="/auth" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-sky-500 text-center font-bold text-[#040b16]">Sign In</Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
