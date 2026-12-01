import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ORDER_STATUS, PAYMENT_STATUS, isAdminOrSuperAdmin } from '../../constants/orderStatus';
import CashShiftModal from '../pos/CashShiftModal';
import {
  ClipboardList,
  Coffee,
  ChefHat,
  Printer,
  Clock,
  Users,
  Layers,
  Tag,
  Archive
} from 'lucide-react';

export default function SalesRecap() {
  const {
    orders,
    categories,
    cashShift,
    closedShifts,
    dailyCashEntries,
    currentRole,
    currentUser,
    printZReport
  } = useApp();

  const isAdmin = isAdminOrSuperAdmin(currentRole);
  const [scope, setScope] = useState('TODAY'); // 'TODAY' | 'ALL' (ALL only for Admin/Super Admin)
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const effectiveScope = isAdmin ? scope : 'TODAY';

  const scopedOrders = orders.filter(o => {
    if (effectiveScope === 'ALL') return true;
    const ref = (o.completed_at || o.voided_at || o.submitted_at || '').slice(0, 10);
    return ref === todayStr;
  });

  const completedOrders = scopedOrders.filter(
    o => o.order_status === ORDER_STATUS.COMPLETED && o.payment_status === PAYMENT_STATUS.PAID
  );
  const voidOrders = scopedOrders.filter(o => o.order_status === ORDER_STATUS.CANCELLED);
  const compOrders = completedOrders.filter(o => o.is_complimentary);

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
  const otherIncome = dailyCashEntries.filter(e => e.type === 'INCOME').reduce((acc, e) => acc + e.amount, 0);
  const totalExpense = dailyCashEntries.filter(e => e.type === 'EXPENSE').reduce((acc, e) => acc + e.amount, 0);
  const netCashFlow = cashSales + otherIncome - totalExpense;
  const expectedCash = (cashShift?.opening_cash || 0) + netCashFlow;

  // Bar vs Kitchen item breakdown + Product Recap + Category Recap
  let barQty = 0;
  let barRevenue = 0;
  let kitchenQty = 0;
  let kitchenRevenue = 0;

  const productMap = {};
  const categoryMap = {};
  const staffMap = {};

  completedOrders.forEach(order => {
    // Staff recap
    const cashier = order.payment?.received_by || order.confirmed_by || 'Kasir';
    if (!staffMap[cashier]) {
      staffMap[cashier] = { name: cashier, orderCount: 0, totalSales: 0, itemCount: 0 };
    }
    staffMap[cashier].orderCount += 1;
    staffMap[cashier].totalSales += order.grand_total || 0;

    order.items.forEach(item => {
      staffMap[cashier].itemCount += item.quantity;

      if (item.station_id === 'BAR') {
        barQty += item.quantity;
        barRevenue += item.line_total || 0;
      } else {
        kitchenQty += item.quantity;
        kitchenRevenue += item.line_total || 0;
      }

      if (!productMap[item.product_name]) {
        productMap[item.product_name] = {
          name: item.product_name,
          station: item.station_id,
          qty: 0,
          revenue: 0
        };
      }
      productMap[item.product_name].qty += item.quantity;
      productMap[item.product_name].revenue += item.line_total || 0;

      const catObj = categories.find(c => c.id === item.category_id);
      const catName = catObj ? `${catObj.icon} ${catObj.name}` : (item.station_id === 'BAR' ? '☕ Minuman Bar' : '🍽️ Makanan Kitchen');
      if (!categoryMap[catName]) {
        categoryMap[catName] = { name: catName, qty: 0, revenue: 0 };
      }
      categoryMap[catName].qty += item.quantity;
      categoryMap[catName].revenue += item.line_total || 0;
    });
  });

  const productRecap = Object.values(productMap).sort((a, b) => b.qty - a.qty);
  const categoryRecap = Object.values(categoryMap).sort((a, b) => b.revenue - a.revenue);
  const staffRecap = Object.values(staffMap).sort((a, b) => b.totalSales - a.totalSales);

  const handlePrintZReport = () => {
    printZReport({
      shiftName: cashShift?.shift_name || 'Rekap Harian',
      cashierName: currentUser?.name || 'Kasir',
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
      expectedCash,
      actualCash: cashShift?.actual_cash
    });
  };

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              Rekap Penjualan &amp; Shift Kasir (Z-Report)
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              {cashShift?.status === 'CLOSED' ? 'Shift Ditutup' : cashShift?.shift_name || 'Shift Aktif'}
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Ringkasan 1 halaman: jumlah cup Bar vs porsi Kitchen, rekap produk &amp; kategori, performa staf, serta cetak struk Z-Report 80mm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <div className="flex items-center bg-stone-100 p-1 rounded-xl text-xs">
              <button
                onClick={() => setScope('TODAY')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${scope === 'TODAY' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
              >
                Hari Ini
              </button>
              <button
                onClick={() => setScope('ALL')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${scope === 'ALL' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
              >
                Semua Data
              </button>
            </div>
          )}

          <button
            onClick={() => setIsShiftModalOpen(true)}
            className="flex items-center space-x-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow transition"
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>{cashShift?.status === 'CLOSED' ? 'Buka Shift Baru' : 'Tutup Shift Kasir'}</span>
          </button>

          <button
            onClick={handlePrintZReport}
            className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow transition"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Struk Rekap 80mm</span>
          </button>
        </div>
      </div>

      {/* Rekap Metode Pembayaran (Cash vs QRIS vs EDC BRI) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="font-black text-emerald-900 uppercase text-[10px]">Penjualan Tunai (Cash)</span>
            <p className="text-xl font-black text-emerald-800 font-mono mt-0.5">Rp {cashSales.toLocaleString('id-ID')}</p>
            <p className="text-[10px] text-emerald-700">Masuk ke Laci Kasir</p>
          </div>
          <span className="text-2xl">💵</span>
        </div>

        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="font-black text-amber-900 uppercase text-[10px]">Non-Tunai QRIS</span>
            <p className="text-xl font-black text-amber-800 font-mono mt-0.5">Rp {qrisSales.toLocaleString('id-ID')}</p>
            <p className="text-[10px] text-amber-700">Masuk Rekening Settlement QRIS</p>
          </div>
          <span className="text-2xl">📱</span>
        </div>

        <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="font-black text-blue-900 uppercase text-[10px]">Non-Tunai EDC BRI</span>
            <p className="text-xl font-black text-blue-800 font-mono mt-0.5">Rp {edcBriSales.toLocaleString('id-ID')}</p>
            <p className="text-[10px] text-blue-700">Masuk Rekening Bank BRI</p>
          </div>
          <span className="text-2xl">💳</span>
        </div>
      </div>

      {/* Top Recap Cards: Bar vs Kitchen vs Orders vs Discount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-amber-800 font-bold uppercase">
            <span>Stasiun Bar (Minuman)</span>
            <Coffee className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-amber-900">{barQty} Cup</p>
          <p className="text-[11px] font-mono text-stone-500">Omzet: Rp {barRevenue.toLocaleString('id-ID')}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-orange-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-orange-800 font-bold uppercase">
            <span>Stasiun Kitchen (Makanan)</span>
            <ChefHat className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-orange-900">{kitchenQty} Porsi</p>
          <p className="text-[11px] font-mono text-stone-500">Omzet: Rp {kitchenRevenue.toLocaleString('id-ID')}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-stone-600 font-bold uppercase">
            <span>Status Order</span>
            <ClipboardList className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-700">
            {completedOrders.length} <span className="text-sm text-red-600 font-bold">/ {voidOrders.length} void</span>
          </p>
          <p className="text-[11px] text-stone-500">Complimentary: {compOrders.length} order</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-purple-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-purple-800 font-bold uppercase">
            <span>Total Diskon / Promo</span>
            <Tag className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-purple-800">Rp {totalDiscount.toLocaleString('id-ID')}</p>
          <p className="text-[11px] text-stone-500">Saldo Bersih: Rp {netCashFlow.toLocaleString('id-ID')}</p>
        </div>
      </div>

      {/* 2-Column Grid: Rekap Produk + Rekap Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Rekap per Produk */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-200 flex items-center justify-between">
            <h3 className="font-black text-stone-900 text-sm">Rekap Terjual per Produk</h3>
            <span className="text-xs font-mono text-stone-500">{productRecap.length} menu terjual</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Nama Menu</th>
                  <th className="p-3">Stasiun</th>
                  <th className="p-3 text-center">Terjual</th>
                  <th className="p-3 text-right">Total Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {productRecap.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-stone-400">Belum ada produk terjual pada periode ini.</td>
                  </tr>
                ) : (
                  productRecap.map((item, idx) => (
                    <tr key={idx} className="hover:bg-stone-50">
                      <td className="p-3 font-bold text-stone-900">{item.name}</td>
                      <td className="p-3">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                          item.station === 'BAR' ? 'bg-amber-100 text-amber-900' : 'bg-orange-100 text-orange-900'
                        }`}>
                          {item.station}
                        </span>
                      </td>
                      <td className="p-3 text-center font-mono font-black">{item.qty}x</td>
                      <td className="p-3 text-right font-mono font-bold text-amber-800">
                        Rp {item.revenue.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Rekap per Kategori */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-200 flex items-center space-x-2">
            <Layers className="w-4 h-4 text-amber-600" />
            <h3 className="font-black text-stone-900 text-sm">Rekap per Kategori</h3>
          </div>
          <div className="p-4 space-y-3 text-xs">
            {categoryRecap.length === 0 ? (
              <p className="text-center text-stone-400 py-8">Belum ada data kategori.</p>
            ) : (
              categoryRecap.map((cat, idx) => {
                const pct = salesIncome > 0 ? Math.min(100, Math.round((cat.revenue / (barRevenue + kitchenRevenue || 1)) * 100)) : 0;
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between font-bold text-stone-800">
                      <span>{cat.name} ({cat.qty} item)</span>
                      <span className="font-mono text-amber-800">Rp {cat.revenue.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="w-full bg-stone-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-amber-500 h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Rekap per Staf / Kasir — KHUSUS ADMIN & SUPER ADMIN */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-amber-600" />
              <h3 className="font-black text-stone-900 text-sm">Rekap Performa per Staf / Kasir</h3>
            </div>
            <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
              Khusus Admin &amp; Super Admin
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Nama Staf / Kasir</th>
                  <th className="p-3.5 text-center">Jumlah Transaksi</th>
                  <th className="p-3.5 text-center">Total Item</th>
                  <th className="p-3.5 text-right">Total Nominal Diterima</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {staffRecap.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-stone-400">Belum ada transaksi staf.</td>
                  </tr>
                ) : (
                  staffRecap.map((s, idx) => (
                    <tr key={idx} className="hover:bg-stone-50">
                      <td className="p-3.5 font-bold text-stone-900">{s.name}</td>
                      <td className="p-3.5 text-center font-mono font-bold">{s.orderCount} order</td>
                      <td className="p-3.5 text-center font-mono">{s.itemCount} item</td>
                      <td className="p-3.5 text-right font-mono font-black text-emerald-700">
                        Rp {s.totalSales.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Arsip Riwayat Tutup Shift */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Archive className="w-4 h-4 text-stone-600" />
            <h3 className="font-black text-stone-900 text-sm">Arsip Riwayat Tutup Shift Kasir</h3>
          </div>
          <span className="text-xs font-mono text-stone-500">{closedShifts.length} arsip shift</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Shift</th>
                <th className="p-3.5">Ditutup Oleh</th>
                <th className="p-3.5">Waktu Tutup</th>
                <th className="p-3.5 text-right">Expected Kas</th>
                <th className="p-3.5 text-right">Uang Fisik</th>
                <th className="p-3.5 text-right">Selisih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {closedShifts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-stone-400">
                    Belum ada shift yang ditutup. Klik tombol <b>Tutup Shift Kasir</b> di atas saat pergantian shift.
                  </td>
                </tr>
              ) : (
                closedShifts.map(sh => (
                  <tr key={sh.id} className="hover:bg-stone-50">
                    <td className="p-3.5 font-bold text-stone-900">{sh.shift_name}</td>
                    <td className="p-3.5 text-stone-700">{sh.closed_by}</td>
                    <td className="p-3.5 font-mono text-stone-500">
                      {new Date(sh.closed_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="p-3.5 text-right font-mono">Rp {sh.expected_cash.toLocaleString('id-ID')}</td>
                    <td className="p-3.5 text-right font-mono font-bold">Rp {sh.actual_cash.toLocaleString('id-ID')}</td>
                    <td className={`p-3.5 text-right font-mono font-black ${
                      sh.difference === 0 ? 'text-emerald-700' : sh.difference > 0 ? 'text-blue-700' : 'text-red-600'
                    }`}>
                      {sh.difference === 0 ? 'Cocok (0)' : `${sh.difference > 0 ? '+' : '-'}Rp ${Math.abs(sh.difference).toLocaleString('id-ID')}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isShiftModalOpen && (
        <CashShiftModal onClose={() => setIsShiftModalOpen(false)} />
      )}
    </div>
  );
}
