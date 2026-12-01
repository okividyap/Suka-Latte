import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { OUTLET_CONFIG, CATEGORIES } from '../../data/seedData';
import { PAYMENT_STATUS, isAdminOrSuperAdmin } from '../../constants/orderStatus';
import {
  Download,
  Banknote,
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  MinusCircle,
  PlusCircle,
  Trash2,
  Lock,
  Calendar,
  X,
  BarChart3
} from 'lucide-react';

// Data historis bulanan untuk laporan bulanan (digabung dengan data live hari ini untuk bulan berjalan)
const HISTORICAL_MONTHLY_BASELINE = {
  '2026-12': {
    label: 'Desember 2026 (Bulan Berjalan)',
    baseIncome: 18450000,
    baseExpense: 6240000,
    baseTransactions: 214,
    weeks: [
      { label: 'Minggu 1', income: 4850000, expense: 1620000 },
      { label: 'Minggu 2', income: 5120000, expense: 1710000 },
      { label: 'Minggu 3', income: 4680000, expense: 1540000 },
      { label: 'Minggu 4 (Berjalan)', income: 3800000, expense: 1370000 },
    ],
    expenseBreakdown: [
      { category: 'Bahan Baku', amount: 3850000 },
      { category: 'Utilitas & Galon', amount: 890000 },
      { category: 'Operasional', amount: 950000 },
      { category: 'Perlengkapan', amount: 550000 },
    ]
  },
  '2026-11': {
    label: 'November 2026',
    baseIncome: 24800000,
    baseExpense: 8150000,
    baseTransactions: 298,
    weeks: [
      { label: 'Minggu 1', income: 5900000, expense: 1950000 },
      { label: 'Minggu 2', income: 6450000, expense: 2100000 },
      { label: 'Minggu 3', income: 6150000, expense: 2020000 },
      { label: 'Minggu 4', income: 6300000, expense: 2080000 },
    ],
    expenseBreakdown: [
      { category: 'Bahan Baku', amount: 5100000 },
      { category: 'Utilitas & Galon', amount: 1150000 },
      { category: 'Operasional', amount: 1200000 },
      { category: 'Perlengkapan', amount: 700000 },
    ]
  },
  '2026-10': {
    label: 'Oktober 2026',
    baseIncome: 22150000,
    baseExpense: 7620000,
    baseTransactions: 265,
    weeks: [
      { label: 'Minggu 1', income: 5250000, expense: 1850000 },
      { label: 'Minggu 2', income: 5600000, expense: 1920000 },
      { label: 'Minggu 3', income: 5500000, expense: 1890000 },
      { label: 'Minggu 4', income: 5800000, expense: 1960000 },
    ],
    expenseBreakdown: [
      { category: 'Bahan Baku', amount: 4720000 },
      { category: 'Utilitas & Galon', amount: 1080000 },
      { category: 'Operasional', amount: 1120000 },
      { category: 'Perlengkapan', amount: 700000 },
    ]
  }
};

export default function ReportsManagement() {
  const {
    orders,
    cashShift,
    dailyCashEntries,
    addDailyCashEntry,
    deleteDailyCashEntry,
    currentRole,
    currentUser
  } = useApp();

  const canViewMonthly = isAdminOrSuperAdmin(currentRole);

  const [reportTab, setReportTab] = useState('daily'); // 'daily' | 'monthly'
  const [cashFlowFilter, setCashFlowFilter] = useState('ALL'); // 'ALL' | 'INCOME' | 'EXPENSE'
  const [selectedMonth, setSelectedMonth] = useState('2026-12');

  // Cash shift reconciliation
  const [actualCashCount, setActualCashCount] = useState('');
  const [shiftNote, setShiftNote] = useState('');

  // Modal state for adding daily expense or extra income
  const [cashModalType, setCashModalType] = useState(null); // null | 'EXPENSE' | 'INCOME'
  const [entryForm, setEntryForm] = useState({
    category: 'Bahan Baku',
    description: '',
    amount: ''
  });

  // Ensure non-admin roles are locked strictly to daily tab
  useEffect(() => {
    if (!canViewMonthly && reportTab === 'monthly') {
      setReportTab('daily');
    }
  }, [canViewMonthly, reportTab]);

  // ==========================================
  // PERHITUNGAN REPORT HARIAN (PEMASUKAN & PENGELUARAN)
  // ==========================================
  const todayStr = new Date().toISOString().slice(0, 10);
  const paidOrders = orders.filter(
    o =>
      o.payment_status === PAYMENT_STATUS.PAID &&
      (o.completed_at || o.submitted_at || '').slice(0, 10) === todayStr
  );
  const dailySalesIncome = paidOrders.reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const dailyCashSales = paidOrders
    .filter(o => !o.is_complimentary && (o.payment?.method || 'CASH') === 'CASH')
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const dailyQrisSales = paidOrders
    .filter(o => o.payment?.method === 'QRIS')
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const dailyEdcBriSales = paidOrders
    .filter(o => o.payment?.method === 'EDC_BRI')
    .reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const dailyTaxTotal = paidOrders.reduce((acc, o) => acc + (o.tax_total || 0), 0);

  const todayCashEntries = dailyCashEntries.filter(
    e => (e.created_at || '').slice(0, 10) === todayStr
  );
  const manualIncomeEntries = todayCashEntries.filter(e => e.type === 'INCOME');
  const expenseEntries = todayCashEntries.filter(e => e.type === 'EXPENSE');

  const dailyOtherIncome = manualIncomeEntries.reduce((acc, e) => acc + (e.amount || 0), 0);
  const dailyTotalIncome = dailySalesIncome + dailyOtherIncome;
  const dailyTotalExpense = expenseEntries.reduce((acc, e) => acc + (e.amount || 0), 0);
  const dailyNetCashFlow = dailyTotalIncome - dailyTotalExpense;

  // Cash drawer reconciliation: Modal Awal + Pemasukan TUNAI (Cash) + Pemasukan Lain - Pengeluaran Harian
  // (QRIS & EDC BRI masuk rekening bank, tidak dihitung sebagai uang fisik di laci kasir!)
  const expectedCashInDrawer = (cashShift?.opening_cash || 0) + dailyCashSales + dailyOtherIncome - dailyTotalExpense;
  const actualCashNum = parseFloat(actualCashCount) || 0;
  const cashDifference = actualCashCount !== '' ? actualCashNum - expectedCashInDrawer : null;

  // Unified daily cash flow ledger rows
  const unifiedDailyLedger = [
    ...paidOrders.map(o => {
      const m = o.payment?.method || 'CASH';
      const catLabel =
        m === 'QRIS'
          ? 'Penjualan QRIS'
          : m === 'EDC_BRI'
          ? 'Penjualan EDC BRI'
          : m === 'COMPLIMENTARY'
          ? 'Complimentary'
          : 'Penjualan Cash';
      return {
        id: `ord-inc-${o.id}`,
        type: 'INCOME',
        source: 'ORDER_POS',
        category: catLabel,
        description: `Order #${o.order_number} (${o.table_name}) — ${o.items.length} menu${o.payment?.reference_code ? ` [${o.payment.reference_code}]` : ''}`,
        amount: o.grand_total,
        recorded_by: o.payment?.received_by || 'Kasir',
        created_at: o.completed_at || o.submitted_at,
        deletable: false
      };
    }),
    ...todayCashEntries.map(e => ({
      ...e,
      source: 'MANUAL',
      deletable: true
    }))
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const filteredDailyLedger = unifiedDailyLedger.filter(row => {
    if (cashFlowFilter === 'ALL') return true;
    return row.type === cashFlowFilter;
  });

  // Top selling products today
  const productSalesMap = {};
  paidOrders.forEach(o => {
    o.items.forEach(item => {
      if (!productSalesMap[item.product_name]) {
        productSalesMap[item.product_name] = { name: item.product_name, qty: 0, revenue: 0 };
      }
      productSalesMap[item.product_name].qty += item.quantity;
      productSalesMap[item.product_name].revenue += item.line_total;
    });
  });
  const topProducts = Object.values(productSalesMap).sort((a, b) => b.qty - a.qty).slice(0, 5);

  // ==========================================
  // PERHITUNGAN REPORT BULANAN (KHUSUS ADMIN & SUPER ADMIN)
  // ==========================================
  const monthBaseline = HISTORICAL_MONTHLY_BASELINE[selectedMonth] || HISTORICAL_MONTHLY_BASELINE['2026-12'];
  const isCurrentMonth = selectedMonth === '2026-12';

  const monthlyIncome = monthBaseline.baseIncome + (isCurrentMonth ? dailyTotalIncome : 0);
  const monthlyExpense = monthBaseline.baseExpense + (isCurrentMonth ? dailyTotalExpense : 0);
  const monthlyNetProfit = monthlyIncome - monthlyExpense;
  const monthlyProfitMargin = monthlyIncome > 0 ? ((monthlyNetProfit / monthlyIncome) * 100).toFixed(1) : '0.0';
  const monthlyTransactions = monthBaseline.baseTransactions + (isCurrentMonth ? paidOrders.length : 0);
  const monthlyAov = monthlyTransactions > 0 ? Math.round(monthlyIncome / monthlyTransactions) : 0;

  const monthlyWeeks = monthBaseline.weeks.map((w, idx) => {
    if (isCurrentMonth && idx === monthBaseline.weeks.length - 1) {
      return {
        ...w,
        income: w.income + dailyTotalIncome,
        expense: w.expense + dailyTotalExpense
      };
    }
    return w;
  });
  const maxWeekValue = Math.max(...monthlyWeeks.map(w => Math.max(w.income, w.expense)), 1);

  const monthlyExpenseByCat = monthBaseline.expenseBreakdown.map(b => {
    const extraToday = isCurrentMonth
      ? expenseEntries.filter(e => e.category === b.category).reduce((s, e) => s + e.amount, 0)
      : 0;
    return { ...b, amount: b.amount + extraToday };
  });

  // ==========================================
  // HANDLERS
  // ==========================================
  const openCashModal = (type) => {
    setCashModalType(type);
    setEntryForm({
      category: type === 'EXPENSE' ? 'Bahan Baku' : 'Pemasukan Lain',
      description: '',
      amount: ''
    });
  };

  const handleSubmitCashEntry = (e) => {
    e.preventDefault();
    if (!entryForm.description.trim() || !entryForm.amount || Number(entryForm.amount) <= 0) return;
    addDailyCashEntry(
      {
        type: cashModalType,
        category: entryForm.category,
        description: entryForm.description,
        amount: Number(entryForm.amount)
      },
      currentUser?.name
    );
    setCashModalType(null);
  };

  const handleExportDailyCSV = () => {
    let csv = `Waktu (WITA),Tipe,Kategori,Keterangan,Dicatat Oleh,Nominal (IDR)\n`;
    unifiedDailyLedger.forEach(r => {
      const timeStr = new Date(r.created_at).toLocaleString('id-ID', { timeZone: OUTLET_CONFIG.timezone });
      const signedAmount = r.type === 'EXPENSE' ? -r.amount : r.amount;
      csv += `"${timeStr}","${r.type === 'INCOME' ? 'PEMASUKAN' : 'PENGELUARAN'}","${r.category}","${r.description.replace(/"/g, '""')}","${r.recorded_by}",${signedAmount}\n`;
    });
    csv += `\n"RINGKASAN HARIAN","TOTAL PEMASUKAN","","","",${dailyTotalIncome}\n`;
    csv += `"RINGKASAN HARIAN","TOTAL PENGELUARAN","","","",${-dailyTotalExpense}\n`;
    csv += `"RINGKASAN HARIAN","SALDO BERSIH HARIAN","","","",${dailyNetCashFlow}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Report_Harian_CoffeeFlow_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportMonthlyCSV = () => {
    let csv = `Periode,Total Pemasukan,Total Pengeluaran,Laba Bersih,Margin (%),Total Transaksi\n`;
    csv += `"${monthBaseline.label}",${monthlyIncome},${monthlyExpense},${monthlyNetProfit},${monthlyProfitMargin}%,${monthlyTransactions}\n\n`;
    csv += `Minggu,Pemasukan,Pengeluaran,Selisih Bersih\n`;
    monthlyWeeks.forEach(w => {
      csv += `"${w.label}",${w.income},${w.expense},${w.income - w.expense}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Report_Bulanan_CoffeeFlow_${selectedMonth}.csv`;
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
              {canViewMonthly ? 'Laporan Keuangan Harian & Bulanan' : 'Report Harian (Pemasukan & Pengeluaran)'}
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              WITA
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            {canViewMonthly
              ? 'Anda login sebagai Admin/Super Admin dengan akses penuh ke Report Harian dan Report Bulanan.'
              : 'Mode Staf Biasa: Anda dapat mencatat pengeluaran harian, memantau pemasukan hari ini, dan melakukan tutup kas shift.'}
          </p>
        </div>

        {/* Report Type Switcher Tabs */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setReportTab('daily')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
              reportTab === 'daily'
                ? 'bg-stone-900 text-white shadow'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Report Harian</span>
          </button>

          {canViewMonthly ? (
            <button
              onClick={() => setReportTab('monthly')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                reportTab === 'monthly'
                  ? 'bg-amber-600 text-white shadow'
                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Report Bulanan</span>
            </button>
          ) : (
            <div
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-stone-100 text-stone-400 border border-stone-200 flex items-center space-x-1.5 cursor-not-allowed select-none"
              title="Report Bulanan hanya dapat diakses oleh Admin dan Super Admin"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Report Bulanan (Khusus Admin)</span>
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          TAB 1: REPORT HARIAN (PEMASUKAN & PENGELUARAN) — STAF, ADMIN, SUPER ADMIN
      ==================================================================== */}
      {reportTab === 'daily' && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => openCashModal('EXPENSE')}
                className="flex items-center space-x-1.5 bg-red-600 hover:bg-red-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow transition"
              >
                <MinusCircle className="w-4 h-4" />
                <span>Catat Pengeluaran Harian</span>
              </button>

              <button
                onClick={() => openCashModal('INCOME')}
                className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Catat Pemasukan Lain</span>
              </button>
            </div>

            <button
              onClick={handleExportDailyCSV}
              className="flex items-center space-x-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow transition"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV Harian</span>
            </button>
          </div>

          {/* Daily KPI Cards (Pemasukan, Pengeluaran, Saldo Bersih, Kas Laci) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Pemasukan Hari Ini</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-emerald-700">
                +Rp {dailyTotalIncome.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">
                Cash: Rp {dailyCashSales.toLocaleString('id-ID')} • QRIS: Rp {dailyQrisSales.toLocaleString('id-ID')} • EDC BRI: Rp {dailyEdcBriSales.toLocaleString('id-ID')}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-red-200 shadow-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Pengeluaran Hari Ini</span>
                <TrendingDown className="w-4 h-4 text-red-600" />
              </div>
              <p className="text-2xl font-black text-red-600">
                -Rp {dailyTotalExpense.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">
                Dari {expenseEntries.length} catatan pengeluaran operasional
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Saldo Bersih Harian</span>
                <Wallet className="w-4 h-4 text-amber-600" />
              </div>
              <p className={`text-2xl font-black ${dailyNetCashFlow >= 0 ? 'text-stone-900' : 'text-red-600'}`}>
                {dailyNetCashFlow >= 0 ? '' : '-'}Rp {Math.abs(dailyNetCashFlow).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">
                Pemasukan − Pengeluaran (Inc. PB1 Rp {dailyTaxTotal.toLocaleString('id-ID')})
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">Kas di Laci (Expected)</span>
                <Banknote className="w-4 h-4 text-stone-600" />
              </div>
              <p className="text-2xl font-black text-stone-900">
                Rp {expectedCashInDrawer.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">
                Modal awal Rp {cashShift.opening_cash.toLocaleString('id-ID')} + Saldo Bersih
              </p>
            </div>
          </div>

          {/* Daily Cash Flow Ledger Table (Pemasukan & Pengeluaran) */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="font-black text-stone-900 text-sm">
                  Rincian Arus Kas Harian (Pemasukan &amp; Pengeluaran)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Seluruh transaksi penjualan cash yang lunas otomatis tercatat di daftar ini bersama pengeluaran harian.
                </p>
              </div>

              <div className="flex items-center space-x-1.5 text-xs">
                {[
                  { id: 'ALL', label: `Semua (${unifiedDailyLedger.length})` },
                  { id: 'INCOME', label: 'Pemasukan (+)' },
                  { id: 'EXPENSE', label: 'Pengeluaran (-)' }
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setCashFlowFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      cashFlowFilter === f.id
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3.5">Waktu (WITA)</th>
                    <th className="p-3.5">Tipe</th>
                    <th className="p-3.5">Kategori</th>
                    <th className="p-3.5">Keterangan</th>
                    <th className="p-3.5">Staf / Kasir</th>
                    <th className="p-3.5 text-right">Nominal</th>
                    <th className="p-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredDailyLedger.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-stone-400">
                        Belum ada catatan arus kas untuk filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredDailyLedger.map(row => (
                      <tr key={row.id} className="hover:bg-stone-50 transition">
                        <td className="p-3.5 font-mono text-stone-500 whitespace-nowrap">
                          {new Date(row.created_at).toLocaleTimeString('id-ID', {
                            timeZone: OUTLET_CONFIG.timezone,
                            hour: '2-digit',
                            minute: '2-digit'
                          })} WITA
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            row.type === 'INCOME'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-red-100 text-red-900'
                          }`}>
                            {row.type === 'INCOME' ? 'PEMASUKAN' : 'PENGELUARAN'}
                          </span>
                        </td>
                        <td className="p-3.5 font-semibold text-stone-700 whitespace-nowrap">{row.category}</td>
                        <td className="p-3.5 font-bold text-stone-900">{row.description}</td>
                        <td className="p-3.5 text-stone-600 whitespace-nowrap">{row.recorded_by}</td>
                        <td className={`p-3.5 font-mono font-black text-right whitespace-nowrap ${
                          row.type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'
                        }`}>
                          {row.type === 'INCOME' ? '+' : '-'}Rp {row.amount.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 text-right">
                          {row.deletable ? (
                            <button
                              onClick={() => deleteDailyCashEntry(row.id, currentUser?.name)}
                              className="p-1 text-stone-400 hover:text-red-600 rounded transition"
                              title="Hapus catatan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-stone-400 font-mono">POS</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cash Shift Drawer Reconciliation Section */}
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <Banknote className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-stone-900 text-sm">Rekonsiliasi Laci Kasir Harian (Tutup Shift)</h3>
              </div>
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded">
                Modal + Pemasukan Tunai − Pengeluaran
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200">
                <span className="text-stone-500">Modal Awal Kasir:</span>
                <p className="font-mono font-bold text-base text-stone-900 mt-0.5">
                  Rp {(cashShift?.opening_cash || 0).toLocaleString('id-ID')}
                </p>
              </div>
              <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-200">
                <span className="text-emerald-800">Pemasukan Tunai (Laci):</span>
                <p className="font-mono font-bold text-base text-emerald-700 mt-0.5">
                  +Rp {(dailyCashSales + dailyOtherIncome).toLocaleString('id-ID')}
                </p>
              </div>
              <div className="p-3.5 bg-red-50/50 rounded-xl border border-red-200">
                <span className="text-red-800">Total Pengeluaran:</span>
                <p className="font-mono font-bold text-base text-red-600 mt-0.5">
                  -Rp {dailyTotalExpense.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="p-3.5 bg-stone-900 text-white rounded-xl">
                <span className="text-stone-300">Seharusnya di Laci:</span>
                <p className="font-mono font-black text-base text-amber-400 mt-0.5">
                  Rp {expectedCashInDrawer.toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-950 block mb-1">
                    Hitung Uang Fisik Nyata di Laci (Actual Cash):
                  </label>
                  <input
                    type="number"
                    placeholder={expectedCashInDrawer.toString()}
                    value={actualCashCount}
                    onChange={(e) => setActualCashCount(e.target.value)}
                    className="w-full text-xs font-bold p-2.5 border border-emerald-300 rounded-xl bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-950 block mb-1">
                    Catatan Penutupan Shift:
                  </label>
                  <input
                    type="text"
                    value={shiftNote}
                    onChange={(e) => setShiftNote(e.target.value)}
                    placeholder="Contoh: Semua uang tunai cocok dengan catatan kas"
                    className="w-full text-xs p-2.5 border border-emerald-300 rounded-xl bg-white"
                  />
                </div>
              </div>

              {cashDifference !== null && (
                <div className="flex justify-between items-center pt-2 border-t border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-950">Selisih Kas Fisik vs Sistem:</span>
                  <span className={`font-mono font-black text-sm ${
                    cashDifference === 0 ? 'text-emerald-700' : cashDifference > 0 ? 'text-blue-700' : 'text-red-600'
                  }`}>
                    {cashDifference === 0
                      ? '✓ Cocok (Rp 0)'
                      : cashDifference > 0
                      ? `+Rp ${cashDifference.toLocaleString('id-ID')} (Lebih)`
                      : `-Rp ${Math.abs(cashDifference).toLocaleString('id-ID')} (Kurang)`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Top Products Today */}
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3">
            <h3 className="font-black text-stone-900 text-sm">Produk Terlaris Hari Ini</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Nama Produk</th>
                    <th className="p-3">Terjual (Qty)</th>
                    <th className="p-3 text-right">Total Pendapatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {topProducts.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-stone-400">
                        Belum ada transaksi order selesai hari ini.
                      </td>
                    </tr>
                  ) : (
                    topProducts.map((p, idx) => (
                      <tr key={idx} className="hover:bg-stone-50">
                        <td className="p-3 font-bold text-stone-900">{p.name}</td>
                        <td className="p-3 font-mono font-bold">{p.qty} cup / porsi</td>
                        <td className="p-3 font-mono font-bold text-right text-amber-800">
                          Rp {p.revenue.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: REPORT BULANAN (KHUSUS ADMIN & SUPER ADMIN)
      ==================================================================== */}
      {reportTab === 'monthly' && canViewMonthly && (
        <div className="space-y-6">
          {/* Month Selector & Export */}
          <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-amber-600" />
              <div>
                <span className="text-[10px] font-black uppercase text-amber-800 block">
                  Akses Eksklusif Admin &amp; Super Admin
                </span>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="text-sm font-black text-stone-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  {Object.entries(HISTORICAL_MONTHLY_BASELINE).map(([key, val]) => (
                    <option key={key} value={key}>{val.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleExportMonthlyCSV}
              className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2 rounded-xl text-xs shadow transition"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV Bulanan</span>
            </button>
          </div>

          {/* Monthly KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-1">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Pemasukan Bulanan</span>
              <p className="text-2xl font-black text-emerald-700">
                Rp {monthlyIncome.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">{monthlyTransactions} total transaksi</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-red-200 shadow-sm space-y-1">
              <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Pengeluaran Bulanan</span>
              <p className="text-2xl font-black text-red-600">
                Rp {monthlyExpense.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">Bahan baku, utilitas &amp; operasional</p>
            </div>

            <div className="bg-stone-900 text-white p-5 rounded-2xl shadow-md space-y-1">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Laba Bersih Bulanan</span>
              <p className="text-2xl font-black text-white">
                Rp {monthlyNetProfit.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-emerald-400 font-bold">Margin Laba: {monthlyProfitMargin}%</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Rata-rata Order (AOV)</span>
              <p className="text-2xl font-black text-stone-900">
                Rp {monthlyAov.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500">Per transaksi bulan ini</p>
            </div>
          </div>

          {/* Weekly Income vs Expense Visual Bar Chart */}
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-stone-900 text-sm">
                Grafik Pemasukan vs Pengeluaran Mingguan ({monthBaseline.label})
              </h3>
              <div className="flex items-center space-x-3 text-[11px] font-bold">
                <span className="flex items-center space-x-1 text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                  <span>Pemasukan</span>
                </span>
                <span className="flex items-center space-x-1 text-red-600">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" />
                  <span>Pengeluaran</span>
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {monthlyWeeks.map((w, idx) => {
                const incPct = Math.round((w.income / maxWeekValue) * 100);
                const expPct = Math.round((w.expense / maxWeekValue) * 100);
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-stone-700">
                      <span>{w.label}</span>
                      <span className="font-mono text-stone-900">
                        Laba: Rp {(w.income - w.expense).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-stone-100 rounded-full h-3 overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${incPct}%` }} />
                        </div>
                        <span className="text-[11px] font-mono font-bold text-emerald-700 w-28 text-right">
                          Rp {w.income.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-stone-100 rounded-full h-3 overflow-hidden">
                          <div className="bg-red-500 h-full rounded-full transition-all" style={{ width: `${expPct}%` }} />
                        </div>
                        <span className="text-[11px] font-mono font-bold text-red-600 w-28 text-right">
                          Rp {w.expense.toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Monthly Expense Breakdown by Category */}
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3">
            <h3 className="font-black text-stone-900 text-sm">Rincian Pengeluaran Bulanan per Kategori</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {monthlyExpenseByCat.map((item, idx) => (
                <div key={idx} className="p-3.5 bg-red-50/50 border border-red-100 rounded-xl space-y-1">
                  <span className="text-xs font-bold text-red-900">{item.category}</span>
                  <p className="font-mono font-black text-base text-red-700">
                    Rp {item.amount.toLocaleString('id-ID')}
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {monthlyExpense > 0 ? Math.round((item.amount / monthlyExpense) * 100) : 0}% dari total pengeluaran
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CATAT PENGELUARAN HARIAN / PEMASUKAN LAIN
      ==================================================================== */}
      {cashModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitCashEntry}
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className={`p-4 text-white flex items-center justify-between ${
              cashModalType === 'EXPENSE' ? 'bg-red-700' : 'bg-emerald-700'
            }`}>
              <h3 className="font-black text-sm">
                {cashModalType === 'EXPENSE' ? 'Catat Pengeluaran Harian (-)' : 'Catat Pemasukan Lain (+)'}
              </h3>
              <button
                type="button"
                onClick={() => setCashModalType(null)}
                className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Kategori</label>
                <select
                  value={entryForm.category}
                  onChange={(e) => setEntryForm(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full p-2.5 border border-stone-300 rounded-xl bg-white font-semibold"
                >
                  {cashModalType === 'EXPENSE' ? (
                    <>
                      <option value="Bahan Baku">Bahan Baku (Es Batu, Susu, Kopi, dll)</option>
                      <option value="Utilitas & Galon">Utilitas &amp; Air Galon</option>
                      <option value="Operasional">Operasional (Uang Makan, Bensin, dll)</option>
                      <option value="Perlengkapan">Perlengkapan (Cup, Sedotan, Tisu)</option>
                      <option value="Lain-lain">Lain-lain</option>
                    </>
                  ) : (
                    <>
                      <option value="Pemasukan Lain">Pemasukan Lain</option>
                      <option value="Penjualan Biji Kopi">Penjualan Biji Kopi / Merchandise</option>
                      <option value="Tambahan Modal Kasir">Tambahan Modal Kasir</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Keterangan *</label>
                <input
                  type="text"
                  required
                  value={entryForm.description}
                  onChange={(e) => setEntryForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder={
                    cashModalType === 'EXPENSE'
                      ? 'Contoh: Beli Susu Fresh Milk 4 karton di Indomaret'
                      : 'Contoh: Jual 1 pack House Blend 250g'
                  }
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Nominal (Rp) *</label>
                <input
                  type="number"
                  required
                  min={500}
                  step={500}
                  value={entryForm.amount}
                  onChange={(e) => setEntryForm(prev => ({ ...prev, amount: e.target.value }))}
                  placeholder="50000"
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-mono font-black text-base"
                />
              </div>
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setCashModalType(null)}
                className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-200 rounded-xl"
              >
                Batal
              </button>
              <button
                type="submit"
                className={`px-5 py-2 text-white font-black rounded-xl text-xs shadow transition ${
                  cashModalType === 'EXPENSE'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {cashModalType === 'EXPENSE' ? 'Simpan Pengeluaran' : 'Simpan Pemasukan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
