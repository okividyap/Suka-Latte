import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ORDER_STATUS, isAdminOrSuperAdmin } from '../../constants/orderStatus';
import {
  History,
  Search,
  Printer,
  Download,
  Eye,
  X,
  Clock,
  CheckCircle2,
  Ban,
  Gift,
  Lock
} from 'lucide-react';

export default function SalesHistory() {
  const { orders, outletConfig, currentRole, currentUser, reprintTicket } = useApp();
  const isAdmin = isAdminOrSuperAdmin(currentRole);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('TODAY'); // 'TODAY' | 'YESTERDAY' | '7DAYS' | 'ALL'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PAID' | 'VOID' | 'COMP'
  const [selectedOrder, setSelectedOrder] = useState(null);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterdayStr = new Date(now.getTime() - 24 * 3600000).toISOString().slice(0, 10);
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 3600000;

  // Only finished or cancelled orders belong in Sales History
  const historicalOrders = orders
    .filter(o => o.order_status === ORDER_STATUS.COMPLETED || o.order_status === ORDER_STATUS.CANCELLED)
    .sort((a, b) => new Date(b.completed_at || b.voided_at || b.submitted_at) - new Date(a.completed_at || a.voided_at || a.submitted_at));

  const effectiveDateFilter = isAdmin ? dateFilter : 'TODAY';

  const filteredOrders = historicalOrders.filter(o => {
    const refDateStr = (o.completed_at || o.voided_at || o.submitted_at || '');
    const refDay = refDateStr.slice(0, 10);
    const refMs = new Date(refDateStr).getTime();

    if (effectiveDateFilter === 'TODAY' && refDay !== todayStr) return false;
    if (effectiveDateFilter === 'YESTERDAY' && refDay !== yesterdayStr) return false;
    if (effectiveDateFilter === '7DAYS' && refMs < sevenDaysAgoMs) return false;

    const payMethod = o.payment?.method || 'CASH';
    if (statusFilter === 'CASH' && (o.order_status !== ORDER_STATUS.COMPLETED || o.is_complimentary || payMethod !== 'CASH')) return false;
    if (statusFilter === 'QRIS' && (o.order_status !== ORDER_STATUS.COMPLETED || payMethod !== 'QRIS')) return false;
    if (statusFilter === 'EDC_BRI' && (o.order_status !== ORDER_STATUS.COMPLETED || payMethod !== 'EDC_BRI')) return false;
    if (statusFilter === 'VOID' && o.order_status !== ORDER_STATUS.CANCELLED) return false;
    if (statusFilter === 'COMP' && !o.is_complimentary) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchOrder = o.order_number.toLowerCase().includes(q);
      const matchTable = (o.table_name || '').toLowerCase().includes(q);
      const matchItem = o.items.some(i => i.product_name.toLowerCase().includes(q));
      const matchStaff = (o.payment?.received_by || o.confirmed_by || '').toLowerCase().includes(q);
      if (!matchOrder && !matchTable && !matchItem && !matchStaff) return false;
    }

    return true;
  });

  const paidCount = filteredOrders.filter(o => o.order_status === ORDER_STATUS.COMPLETED).length;
  const voidCount = filteredOrders.filter(o => o.order_status === ORDER_STATUS.CANCELLED).length;
  const totalRevenue = filteredOrders
    .filter(o => o.order_status === ORDER_STATUS.COMPLETED)
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);

  const handleExportCSV = () => {
    let csv = `Nomor Order,Waktu (WITA),Tipe,Meja/Customer,Metode Bayar,Kode Ref,Status,Staf Konfirmasi,Kasir,Subtotal,Diskon,PB1,Grand Total,Alasan Void/Promo\n`;
    filteredOrders.forEach(o => {
      const timeStr = new Date(o.completed_at || o.voided_at || o.submitted_at).toLocaleString('id-ID', { timeZone: outletConfig.timezone });
      const statusTxt = o.order_status === ORDER_STATUS.CANCELLED ? 'VOID/BATAL' : o.is_complimentary ? 'COMPLIMENTARY' : 'LUNAS';
      const payMethod = o.order_status === ORDER_STATUS.CANCELLED ? '-' : (o.payment?.method || 'CASH');
      const refCode = o.payment?.reference_code || '-';
      csv += `"${o.order_number}","${timeStr}","${o.order_type || 'DINE_IN'}","${o.table_name}","${payMethod}","${refCode}","${statusTxt}","${o.confirmed_by || '-'}","${o.payment?.received_by || '-'}",${o.subtotal || 0},${o.discount_total || 0},${o.tax_total || 0},${o.grand_total || 0},"${(o.void_reason || o.discount_reason || '').replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `History_Penjualan_CoffeeFlow_${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              History Penjualan (Riwayat Transaksi)
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              {isAdmin ? 'Lintas Tanggal' : 'Hari Ini Saja'}
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            {isAdmin
              ? 'Lihat seluruh riwayat transaksi lunas, complimentary, dan void/batal beserta cetak ulang struk kasir.'
              : 'Mode Staf Biasa: menampilkan riwayat transaksi hari ini untuk pengecekan dan cetak ulang struk.'}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow transition"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV History</span>
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-stone-500 font-bold uppercase">Transaksi Lunas</span>
          <p className="text-2xl font-black text-emerald-700 mt-0.5">{paidCount} Order</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-stone-500 font-bold uppercase">Transaksi Batal / Void</span>
          <p className="text-2xl font-black text-red-600 mt-0.5">{voidCount} Order</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-stone-500 font-bold uppercase">Total Nominal (Filter Aktif)</span>
          <p className="text-2xl font-black text-amber-800 mt-0.5">Rp {totalRevenue.toLocaleString('id-ID')}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Cari no. order, meja, menu, atau kasir..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Date Filter (Locked to Today for Staf Biasa) */}
          {isAdmin ? (
            <div className="flex items-center space-x-1 bg-stone-100 p-1 rounded-xl">
              {[
                { id: 'TODAY', label: 'Hari Ini' },
                { id: 'YESTERDAY', label: 'Kemarin' },
                { id: '7DAYS', label: '7 Hari' },
                { id: 'ALL', label: 'Semua' }
              ].map(d => (
                <button
                  key={d.id}
                  onClick={() => setDateFilter(d.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    dateFilter === d.id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="inline-flex items-center space-x-1 text-[11px] font-bold bg-stone-100 text-stone-500 px-3 py-1.5 rounded-xl border border-stone-200">
              <Lock className="w-3 h-3" />
              <span>Riwayat Hari Ini</span>
            </span>
          )}

          {/* Status / Payment Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-700"
          >
            <option value="ALL">Semua Metode &amp; Status</option>
            <option value="CASH">Lunas — Cash (Tunai)</option>
            <option value="QRIS">Lunas — QRIS</option>
            <option value="EDC_BRI">Lunas — EDC BRI</option>
            <option value="COMP">Complimentary (Gratis)</option>
            <option value="VOID">Batal / Void</option>
          </select>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">No. Order</th>
                <th className="p-3.5">Waktu (WITA)</th>
                <th className="p-3.5">Meja / Customer</th>
                <th className="p-3.5">Kasir / Staf</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Total Akhir</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-stone-400">
                    Tidak ada transaksi pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => {
                  const isVoid = order.order_status === ORDER_STATUS.CANCELLED;
                  const isComp = !!order.is_complimentary;
                  const timeStr = new Date(order.completed_at || order.voided_at || order.submitted_at).toLocaleString('id-ID', {
                    timeZone: outletConfig.timezone,
                    dateStyle: 'short',
                    timeStyle: 'short'
                  });

                  return (
                    <tr key={order.id} className="hover:bg-stone-50 transition">
                      <td className="p-3.5 font-mono font-black text-stone-900 whitespace-nowrap">
                        #{order.order_number}
                      </td>
                      <td className="p-3.5 font-mono text-stone-500 whitespace-nowrap">{timeStr}</td>
                      <td className="p-3.5">
                        <p className="font-bold text-stone-900">{order.table_name}</p>
                        <p className="text-[10px] text-stone-500">{order.items.reduce((a, b) => a + b.quantity, 0)} item • {order.order_type || 'DINE_IN'}</p>
                      </td>
                      <td className="p-3.5 text-stone-700 whitespace-nowrap">
                        {isVoid ? order.voided_by || '-' : order.payment?.received_by || order.confirmed_by || '-'}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        {isVoid ? (
                          <span className="inline-flex items-center space-x-1 text-[10px] font-black bg-red-100 text-red-900 px-2 py-0.5 rounded-full">
                            <Ban className="w-3 h-3" />
                            <span>VOID / BATAL</span>
                          </span>
                        ) : isComp ? (
                          <span className="inline-flex items-center space-x-1 text-[10px] font-black bg-purple-100 text-purple-900 px-2 py-0.5 rounded-full">
                            <Gift className="w-3 h-3" />
                            <span>COMPLIMENTARY</span>
                          </span>
                        ) : order.payment?.method === 'QRIS' ? (
                          <div>
                            <span className="inline-flex items-center space-x-1 text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>LUNAS QRIS</span>
                            </span>
                            {order.payment?.reference_code && (
                              <p className="text-[10px] font-mono text-stone-400 mt-0.5">{order.payment.reference_code}</p>
                            )}
                          </div>
                        ) : order.payment?.method === 'EDC_BRI' ? (
                          <div>
                            <span className="inline-flex items-center space-x-1 text-[10px] font-black bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>LUNAS EDC BRI</span>
                            </span>
                            {order.payment?.reference_code && (
                              <p className="text-[10px] font-mono text-stone-400 mt-0.5">{order.payment.reference_code}</p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>LUNAS CASH</span>
                          </span>
                        )}
                      </td>
                      <td className={`p-3.5 font-mono font-black text-right whitespace-nowrap ${
                        isVoid ? 'text-stone-400 line-through' : 'text-stone-900'
                      }`}>
                        Rp {(order.grand_total || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center space-x-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-2.5 py-1.5 rounded-lg text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detail</span>
                        </button>
                        {!isVoid && (
                          <button
                            onClick={() => reprintTicket(order.id, 'RECEIPT', currentUser?.name)}
                            className="inline-flex items-center space-x-1 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold px-2.5 py-1.5 rounded-lg text-xs"
                            title="Cetak Ulang Struk Kasir"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Struk</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-black text-base">Detail Transaksi #{selectedOrder.order_number}</h3>
                <p className="text-xs text-stone-400">{selectedOrder.table_name} • {selectedOrder.order_type || 'DINE_IN'}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              {/* Timeline */}
              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 space-y-1.5">
                <p className="font-black text-stone-700 uppercase text-[10px]">Kronologi Waktu (WITA)</p>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <span>Submit Order: <b>{selectedOrder.submitted_at ? new Date(selectedOrder.submitted_at).toLocaleTimeString('id-ID') : '-'}</b></span>
                  <span>Konfirmasi Staf: <b>{selectedOrder.confirmed_at ? new Date(selectedOrder.confirmed_at).toLocaleTimeString('id-ID') : '-'}</b></span>
                  <span>Disajikan: <b>{selectedOrder.served_at ? new Date(selectedOrder.served_at).toLocaleTimeString('id-ID') : '-'}</b></span>
                  <span>{selectedOrder.order_status === ORDER_STATUS.CANCELLED ? 'Waktu Void' : 'Waktu Lunas'}: <b>{new Date(selectedOrder.completed_at || selectedOrder.voided_at || selectedOrder.submitted_at).toLocaleTimeString('id-ID')}</b></span>
                </div>
                {selectedOrder.void_reason && (
                  <p className="text-red-700 font-bold pt-1 border-t border-stone-200">
                    Alasan Void: "{selectedOrder.void_reason}" (Oleh: {selectedOrder.voided_by})
                  </p>
                )}
              </div>

              {/* Items */}
              <div className="space-y-2">
                <p className="font-black text-stone-700 uppercase text-[10px]">Item Pesanan</p>
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="flex justify-between items-start p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                    <div>
                      <p className="font-bold text-stone-900">{item.quantity}x {item.product_name}</p>
                      {item.modifiers?.length > 0 && (
                        <p className="text-[10px] text-stone-500">{item.modifiers.map(m => m.option_name).join(', ')}</p>
                      )}
                      {item.item_note && <p className="text-[10px] text-amber-700 italic">"{item.item_note}"</p>}
                    </div>
                    <span className="font-mono font-bold text-stone-800">Rp {item.line_total.toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">Rp {(selectedOrder.subtotal || 0).toLocaleString('id-ID')}</span></div>
                {(selectedOrder.discount_total || 0) > 0 && (
                  <div className="flex justify-between text-purple-700 font-bold">
                    <span>Diskon ({selectedOrder.discount_reason || 'Promo'})</span>
                    <span className="font-mono">-Rp {selectedOrder.discount_total.toLocaleString('id-ID')}</span>
                  </div>
                )}
                {(selectedOrder.service_charge_total || 0) > 0 && (
                  <div className="flex justify-between"><span>Service Charge</span><span className="font-mono">Rp {selectedOrder.service_charge_total.toLocaleString('id-ID')}</span></div>
                )}
                <div className="flex justify-between"><span>Pajak PB1</span><span className="font-mono">Rp {(selectedOrder.tax_total || 0).toLocaleString('id-ID')}</span></div>
                <div className="flex justify-between font-black text-sm text-stone-900 pt-1.5 border-t border-stone-200">
                  <span>Grand Total</span>
                  <span className="font-mono text-amber-800">Rp {(selectedOrder.grand_total || 0).toLocaleString('id-ID')}</span>
                </div>
                {selectedOrder.payment && !selectedOrder.is_complimentary && (
                  <div className="pt-1.5 border-t border-stone-200 text-[11px] text-stone-600 space-y-0.5">
                    <div className="flex justify-between">
                      <span>Metode Pembayaran</span>
                      <span className="font-bold text-stone-900">
                        {selectedOrder.payment.method === 'QRIS'
                          ? 'QRIS'
                          : selectedOrder.payment.method === 'EDC_BRI'
                          ? `EDC BRI${selectedOrder.payment.card_type ? ` (${selectedOrder.payment.card_type})` : ''}`
                          : 'Cash (Tunai)'}
                      </span>
                    </div>
                    {selectedOrder.payment.reference_code && (
                      <div className="flex justify-between">
                        <span>Kode Ref / Approval</span>
                        <span className="font-mono font-bold text-stone-800">{selectedOrder.payment.reference_code}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Nominal Diterima</span>
                      <span className="font-mono">Rp {(selectedOrder.payment.amount_received || 0).toLocaleString('id-ID')}</span>
                    </div>
                    {(selectedOrder.payment.method || 'CASH') === 'CASH' && (
                      <div className="flex justify-between">
                        <span>Kembalian</span>
                        <span className="font-mono">Rp {(selectedOrder.payment.change_amount || 0).toLocaleString('id-ID')}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Kasir Penerima</span>
                      <span className="font-bold">{selectedOrder.payment.received_by || '-'}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-between items-center">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-200 rounded-xl"
              >
                Tutup
              </button>
              {selectedOrder.order_status === ORDER_STATUS.COMPLETED && (
                <button
                  onClick={() => reprintTicket(selectedOrder.id, 'RECEIPT', currentUser?.name)}
                  className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-black px-4 py-2 rounded-xl text-xs shadow transition"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Ulang Struk Kasir [REPRINT]</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
