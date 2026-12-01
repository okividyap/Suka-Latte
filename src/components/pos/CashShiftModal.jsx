import React, { useState } from 'react';
import { X, Clock, Banknote, Printer, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ORDER_STATUS, PAYMENT_STATUS } from '../../constants/orderStatus';

export default function CashShiftModal({ onClose }) {
  const {
    cashShift,
    orders,
    dailyCashEntries,
    openCashShift,
    closeCashShift,
    currentUser
  } = useApp();

  const isShiftOpen = cashShift?.status !== 'CLOSED';

  // Open Shift form
  const [shiftName, setShiftName] = useState('Shift Sore / Malam');
  const [openingCash, setOpeningCash] = useState('300000');
  const [openNotes, setOpenNotes] = useState('');

  // Close Shift form
  const [actualCash, setActualCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  // Compute current shift / today metrics
  const todayStr = new Date().toISOString().slice(0, 10);
  const shiftOrders = orders.filter(o => (o.completed_at || o.voided_at || o.submitted_at || '').slice(0, 10) === todayStr);
  const completedOrders = shiftOrders.filter(o => o.payment_status === PAYMENT_STATUS.PAID && o.order_status === ORDER_STATUS.COMPLETED);
  const voidOrders = shiftOrders.filter(o => o.order_status === ORDER_STATUS.CANCELLED);

  const salesIncome = completedOrders.reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const cashSales = completedOrders
    .filter(o => !o.is_complimentary && (o.payment?.method || 'CASH') === 'CASH')
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const qrisSales = completedOrders
    .filter(o => o.payment?.method === 'QRIS')
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const edcBriSales = completedOrders
    .filter(o => o.payment?.method === 'EDC_BRI')
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);

  const totalDiscount = completedOrders.reduce((acc, o) => acc + (o.discount_total || 0), 0);
  const todayCashEntries = dailyCashEntries.filter(e => (e.created_at || '').slice(0, 10) === todayStr);
  const otherIncome = todayCashEntries.filter(e => e.type === 'INCOME').reduce((acc, e) => acc + (e.amount || 0), 0);
  const totalExpense = todayCashEntries.filter(e => e.type === 'EXPENSE').reduce((acc, e) => acc + (e.amount || 0), 0);

  let barQty = 0;
  let kitchenQty = 0;
  completedOrders.forEach(o => {
    o.items.forEach(i => {
      if (i.station_id === 'BAR') barQty += i.quantity;
      else kitchenQty += i.quantity;
    });
  });

  const netCashFlow = cashSales + otherIncome - totalExpense;
  const expectedCash = (cashShift?.opening_cash || 0) + netCashFlow;
  const actualNum = parseFloat(actualCash) || 0;
  const diff = actualCash !== '' ? actualNum - expectedCash : null;

  const handleOpenShift = (e) => {
    e.preventDefault();
    openCashShift(shiftName, openingCash, openNotes, currentUser?.name);
    onClose();
  };

  const handleCloseShift = (e) => {
    e.preventDefault();
    if (actualCash === '') return;
    closeCashShift(
      actualNum,
      closeNotes,
      {
        completedCount: completedOrders.length,
        voidCount: voidOrders.length,
        barQty,
        kitchenQty,
        openingCash: cashShift?.opening_cash || 0,
        salesIncome,
        cashSales,
        qrisSales,
        edcBriSales,
        otherIncome,
        totalDiscount,
        totalExpense,
        netCashFlow,
        expectedCash
      },
      currentUser?.name
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-black text-sm">
                {isShiftOpen ? `Tutup Shift Kasir (${cashShift.shift_name || 'Shift Aktif'})` : 'Buka Shift Kasir Baru'}
              </h3>
              <p className="text-[11px] text-stone-400">
                {isShiftOpen ? `Dibuka oleh: ${cashShift.opened_by}` : 'Mulai shift kasir baru (Pagi / Sore)'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isShiftOpen ? (
          <form onSubmit={handleCloseShift} className="p-5 space-y-4 text-xs">
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-stone-600">Order Lunas / Batal:</span>
                <span className="font-bold text-stone-900">{completedOrders.length} lunas • {voidOrders.length} batal</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Terjual Bar / Kitchen:</span>
                <span className="font-bold text-stone-900">{barQty} cup • {kitchenQty} porsi</span>
              </div>
              <div className="border-t border-stone-200 my-1.5 pt-1.5 space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-600">Modal Awal Laci:</span>
                  <span className="font-mono font-bold">Rp {(cashShift?.opening_cash || 0).toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Penjualan Tunai (Cash) + Lain:</span>
                  <span className="font-mono font-bold">+Rp {(cashSales + otherIncome).toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-amber-700">
                  <span>Non-Tunai QRIS (Rekening):</span>
                  <span className="font-mono font-bold">Rp {qrisSales.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-blue-700">
                  <span>Non-Tunai EDC BRI (Rekening):</span>
                  <span className="font-mono font-bold">Rp {edcBriSales.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span>Total Pengeluaran Kas:</span>
                  <span className="font-mono font-bold">-Rp {totalExpense.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between font-black text-sm text-stone-900 pt-1.5 border-t border-stone-200">
                  <span>Kas Tunai Seharusnya di Laci:</span>
                  <span className="text-amber-800">Rp {expectedCash.toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Hitung Uang Fisik Nyata di Laci (Rp) *</label>
              <input
                type="number"
                required
                min={0}
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                placeholder={expectedCash.toString()}
                className="w-full p-2.5 border border-emerald-300 rounded-xl font-mono font-black text-base"
              />
              {diff !== null && (
                <p className={`mt-1.5 font-mono font-black ${
                  diff === 0 ? 'text-emerald-700' : diff > 0 ? 'text-blue-700' : 'text-red-600'
                }`}>
                  Selisih: {diff === 0 ? '✓ Cocok (Rp 0)' : `${diff > 0 ? '+' : '-'}Rp ${Math.abs(diff).toLocaleString('id-ID')}`}
                </p>
              )}
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Catatan Serah Terima Shift:</label>
              <input
                type="text"
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="Contoh: Setoran disiapkan ke brankas owner"
                className="w-full p-2.5 border border-stone-300 rounded-xl"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
              <button type="button" onClick={onClose} className="px-4 py-2 font-bold text-stone-600">
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-black rounded-xl shadow transition"
              >
                <Printer className="w-4 h-4" />
                <span>Tutup Shift &amp; Cetak Struk Z-Report</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleOpenShift} className="p-5 space-y-4 text-xs">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Nama Shift</label>
              <select
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value)}
                className="w-full p-2.5 border border-stone-300 rounded-xl bg-white font-bold"
              >
                <option value="Shift Pagi">Shift Pagi (08:00 - 15:00)</option>
                <option value="Shift Sore / Malam">Shift Sore / Malam (15:00 - 22:00)</option>
                <option value="Full Day Shift">Full Day Shift</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Modal Awal Laci Kasir (Rp) *</label>
              <input
                type="number"
                required
                min={0}
                step={5000}
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                className="w-full p-2.5 border border-stone-300 rounded-xl font-mono font-black text-base"
              />
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Catatan Pembukaan Shift:</label>
              <input
                type="text"
                value={openNotes}
                onChange={(e) => setOpenNotes(e.target.value)}
                placeholder="Contoh: Uang kembalian pecahan kecil lengkap"
                className="w-full p-2.5 border border-stone-300 rounded-xl"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
              <button type="button" onClick={onClose} className="px-4 py-2 font-bold text-stone-600">
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Buka Shift Kasir Sekarang</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
