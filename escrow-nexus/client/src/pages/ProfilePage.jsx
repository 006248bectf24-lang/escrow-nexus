import React, { useState } from 'react';
import { Save, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [saved, setSaved] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved('');
    await updateProfile({ name, avatar });
    setSaved('Profile updated successfully.');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 space-y-6">
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4 border-b border-sky-500/20 pb-5">
          <img
            src={avatar || user?.avatar}
            alt={name}
            className="h-16 w-16 rounded-2xl border border-sky-400/40 object-cover"
          />
          <div>
            <h1 className="text-2xl font-extrabold text-white">{user?.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-slate-400">{user?.email}</span>
              <StatusBadge status={user?.role} />
            </div>
          </div>
        </div>

        {saved && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
            <UserCheck className="h-4 w-4" /> {saved}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Display Name</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Avatar URL</label>
            <input
              type="url"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              className="w-full rounded-xl border border-sky-500/25 bg-[#040b16] px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-[#040b16] hover:bg-sky-400 transition"
          >
            <Save className="h-4 w-4" />
            Save Profile
          </button>
        </form>
      </div>
    </div>
  );
}
