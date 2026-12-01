import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { USER_ROLES } from '../../constants/orderStatus';
import { Users, Plus, Edit3, Eye, EyeOff, CheckCircle2, XCircle, X, KeyRound, Save } from 'lucide-react';

export default function StaffManagement() {
  const {
    staffAccounts,
    staffSession,
    addStaffAccount,
    updateStaffAccount,
    toggleStaffAccountActive,
    currentUser
  } = useApp();

  const [revealedPins, setRevealedPins] = useState({});
  const [modalMode, setModalMode] = useState(null); // null | 'add' | 'edit'
  const [editingStaff, setEditingStaff] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: USER_ROLES.STAFF,
    pin: ''
  });

  const openAddModal = () => {
    setEditingStaff(null);
    setForm({ name: '', email: '', role: USER_ROLES.STAFF, pin: '' });
    setModalMode('add');
  };

  const openEditModal = (acc) => {
    setEditingStaff(acc);
    setForm({
      name: acc.name,
      email: acc.email || '',
      role: acc.role,
      pin: acc.pin
    });
    setModalMode('edit');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.pin.trim()) return;
    if (modalMode === 'add') {
      addStaffAccount(form, currentUser?.name);
    } else if (modalMode === 'edit' && editingStaff) {
      updateStaffAccount(editingStaff.id, form, currentUser?.name);
    }
    setModalMode(null);
    setEditingStaff(null);
  };

  const activeCount = staffAccounts.filter(s => s.is_active !== false).length;

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-black text-stone-900 tracking-tight">
              Manajemen Akun Staf &amp; PIN
            </h1>
            <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
              Khusus Super Admin
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Tambah akun staf baru, ubah PIN login &amp; absensi, atur role akses, atau nonaktifkan akun staf yang sudah keluar.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs font-bold text-stone-600 bg-stone-100 px-3 py-2 rounded-xl">
            {activeCount} Aktif / {staffAccounts.length} Total Akun
          </span>
          <button
            onClick={openAddModal}
            className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow transition"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Akun Staf</span>
          </button>
        </div>
      </div>

      {/* Staff Accounts Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Nama &amp; Email</th>
                <th className="p-3.5">Role / Jabatan</th>
                <th className="p-3.5">PIN Login &amp; Absensi</th>
                <th className="p-3.5">Hak Akses</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {staffAccounts.map(acc => {
                const isSelf = acc.id === staffSession?.id;
                const isActive = acc.is_active !== false;
                const showPin = !!revealedPins[acc.id];

                return (
                  <tr key={acc.id} className={`hover:bg-stone-50 transition ${!isActive ? 'opacity-60' : ''}`}>
                    <td className="p-3.5">
                      <p className="font-bold text-stone-900 text-sm">
                        {acc.name}
                        {isSelf && (
                          <span className="ml-1.5 text-[10px] font-black bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">
                            Anda
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-stone-500">{acc.email}</p>
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${
                        acc.role === USER_ROLES.SUPER_ADMIN
                          ? 'bg-emerald-100 text-emerald-900'
                          : acc.role === USER_ROLES.ADMIN
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-blue-100 text-blue-900'
                      }`}>
                        {acc.label}
                      </span>
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <div className="inline-flex items-center space-x-2 bg-stone-100 px-2.5 py-1 rounded-lg font-mono font-bold text-stone-800">
                        <span>{showPin ? acc.pin : '••••'}</span>
                        <button
                          type="button"
                          onClick={() => setRevealedPins(prev => ({ ...prev, [acc.id]: !prev[acc.id] }))}
                          className="text-stone-500 hover:text-stone-800"
                        >
                          {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                    <td className="p-3.5 text-stone-600 max-w-xs">{acc.scope}</td>
                    <td className="p-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => toggleStaffAccountActive(acc.id, currentUser?.name)}
                        className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition disabled:opacity-50 ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                        }`}
                      >
                        {isActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{isActive ? 'Aktif' : 'Nonaktif'}</span>
                      </button>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEditModal(acc)}
                        className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold px-3 py-1.5 rounded-lg text-xs transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit / Ganti PIN</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Staff Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
          <form onSubmit={handleSave} className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <h3 className="font-black text-sm">
                  {modalMode === 'add' ? 'Tambah Akun Staf Baru' : `Edit Akun: ${editingStaff?.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-7 h-7 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Nama Lengkap Staf *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: Ayu Lestari"
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Email Staf</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="ayu@coffeeflow.id"
                  className="w-full p-2.5 border border-stone-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Role / Hak Akses *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl bg-white font-bold"
                  >
                    <option value={USER_ROLES.STAFF}>Staf Biasa (Server/Kasir)</option>
                    <option value={USER_ROLES.ADMIN}>Admin / Manager</option>
                    <option value={USER_ROLES.SUPER_ADMIN}>Super Admin (Owner)</option>
                    <option value={USER_ROLES.BARISTA}>Barista (Bar KDS)</option>
                    <option value={USER_ROLES.KITCHEN}>Kitchen Staff (Dapur)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">PIN (4–6 Digit) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    minLength={4}
                    maxLength={6}
                    value={form.pin}
                    onChange={(e) => setForm(prev => ({ ...prev, pin: e.target.value.replace(/\D/g, '') }))}
                    placeholder="Contoh: 4567"
                    className="w-full p-2.5 border border-amber-300 rounded-xl font-mono font-black tracking-widest text-center text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 text-xs font-bold text-stone-600"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow transition"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Akun</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
