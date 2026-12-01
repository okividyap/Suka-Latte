import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { USER_ROLES } from '../../constants/orderStatus';
import { Lock, ArrowLeft, UserCheck } from 'lucide-react';

export default function ServerLogin() {
  const { staffAccounts, loginStaff } = useApp();
  const navigate = useNavigate();

  const activeAccounts = (staffAccounts || []).filter(a => a.is_active !== false);
  const [selectedAccountId, setSelectedAccountId] = useState(activeAccounts[0]?.id || '');
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedAccount = activeAccounts.find(a => a.id === selectedAccountId) || activeAccounts[0] || {
    id: '',
    name: 'Staf',
    label: 'Staf',
    pin: '',
    scope: ''
  };

  const redirectByRole = (account) => {
    if (account.role === USER_ROLES.BARISTA) {
      navigate('/server/bar');
    } else if (account.role === USER_ROLES.KITCHEN) {
      navigate('/server/kitchen');
    } else {
      navigate('/server/pos');
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (pin !== selectedAccount.pin) {
      setErrorMsg(`PIN salah untuk ${selectedAccount.label}. (PIN demo: ${selectedAccount.pin})`);
      return;
    }
    loginStaff(selectedAccount);
    redirectByRole(selectedAccount);
  };

  const handleQuickLogin = (account) => {
    loginStaff(account);
    redirectByRole(account);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-5">
        <Link
          to="/"
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-stone-400 hover:text-amber-400 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Portal Pilih Sistem</span>
        </Link>

        <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-2xl space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-600 mx-auto flex items-center justify-center text-white shadow-lg shadow-amber-600/30">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-black text-white">Login Akun Server</h1>
            <p className="text-xs text-stone-400">
              Hak akses dipisahkan otomatis: <b>Admin &amp; Super Admin</b> dapat edit menu &amp; lihat report bulanan, sedangkan <b>Staf Biasa</b> fokus melayani customer, repeat order, kirim orderan, dan report harian.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-300 block">Pilih Akun Staf:</label>
              <select
                value={selectedAccountId}
                onChange={(e) => {
                  setSelectedAccountId(e.target.value);
                  setErrorMsg('');
                }}
                className="w-full bg-stone-950 border border-stone-700 text-white text-xs font-bold rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {activeAccounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} — {acc.label} (PIN: {acc.pin})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-amber-400/90 pl-1">
                Akses: {selectedAccount.scope}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-300 block">
                Masukkan PIN Staf <span className="text-amber-400 font-mono">(Demo: {selectedAccount.pin})</span>:
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Ketik 4 digit PIN..."
                className="w-full bg-stone-950 border border-stone-700 text-white text-center tracking-[0.5em] font-mono text-base font-bold rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 font-bold bg-red-950/50 border border-red-800/60 p-2.5 rounded-xl">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-extrabold py-3 rounded-xl text-xs shadow-lg transition"
            >
              Masuk dengan PIN
            </button>
          </form>

          {/* 1-Click Quick Demo Login */}
          <div className="pt-4 border-t border-stone-800 space-y-2.5">
            <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider text-center">
              Atau Masuk Cepat (Uji Coba Hak Akses):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeAccounts.map(acc => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleQuickLogin(acc)}
                  className="p-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-800 hover:border-amber-600/50 text-left transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="text-xs font-bold text-white">{acc.label}</span>
                    </span>
                    <span className="text-[10px] font-mono text-stone-500">PIN {acc.pin}</span>
                  </div>
                  <p className="text-[10px] text-stone-400 mt-1 leading-snug">{acc.scope}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
