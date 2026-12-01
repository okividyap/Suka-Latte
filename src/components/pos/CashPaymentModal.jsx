import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Printer, CheckCircle2, AlertCircle, Tag, Gift, Lock, Banknote, QrCode, CreditCard } from 'lucide-react';
import { useApp, calculateOrderTotals, verifyAdminPin } from '../../context/AppContext';
import { isAdminOrSuperAdmin } from '../../constants/orderStatus';

export default function CashPaymentModal({ order, onClose }) {
  const { processCashPayment, currentUser, currentRole, outletConfig } = useApp();

  const [paymentMethod, setPaymentMethod] = useState('CASH'); // 'CASH' | 'QRIS' | 'EDC_BRI'
  const [amountReceived, setAmountReceived] = useState('');
  const [qrisRef, setQrisRef] = useState(() => `QRIS-${Date.now().toString().slice(-6)}`);
  const [edcCardType, setEdcCardType] = useState('Debit BRI');
  const [edcApprovalCode, setEdcApprovalCode] = useState(() => `BRI-${Math.floor(100000 + Math.random() * 900000)}`);
  const [cashierName, setCashierName] = useState(currentUser?.name || 'Kasir');

  // Discount / Promo / Complimentary state
  const [discountType, setDiscountType] = useState('NONE'); // 'NONE' | 'PERCENT' | 'FIXED' | 'COMPLIMENTARY'
  const [discountValue, setDiscountValue] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [adminPin, setAdminPin] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  if (!order) return null;

  const isAdmin = isAdminOrSuperAdmin(currentRole);
  const needsAdminPin = discountType !== 'NONE' && !isAdmin;
  const isComplimentary = discountType === 'COMPLIMENTARY';

  let computedDiscount = 0;
  if (discountType === 'PERCENT') {
    const pct = Math.min(100, Math.max(0, Number(discountValue) || 0));
    computedDiscount = Math.round(order.subtotal * (pct / 100));
  } else if (discountType === 'FIXED') {
    computedDiscount = Math.max(0, Math.round(Number(discountValue) || 0));
  }

  const totals = calculateOrderTotals(order.items, outletConfig, computedDiscount, isComplimentary);
  const due = totals.grand_total;
  const receivedNum = parseFloat(amountReceived) || 0;
  const change = Math.max(0, receivedNum - due);
  const isSufficient = isComplimentary || paymentMethod !== 'CASH' || receivedNum >= due;

  // Dynamic QRIS string matching exact Rupiah amount
  const qrisPayload = `00020101021226680016ID.CO.BRI.WWW011893600002001020304002150000000000000010303UME520458125303360540${due.toString().length}${due}5802ID5914${(outletConfig.name || 'COFFEEFLOW').slice(0, 14).toUpperCase()}6008DENPASAR62200116${order.order_number}${Date.now().toString().slice(-4)}6304B12F`;

  const handlePay = () => {
    setErrorMsg('');

    let authorizedBy = currentUser?.name;
    if (discountType !== 'NONE') {
      if (!discountReason.trim()) {
        setErrorMsg('Isi alasan promo / diskon / complimentary terlebih dahulu.');
        return;
      }
      if (needsAdminPin) {
        const admin = verifyAdminPin(adminPin);
        if (!admin) {
          setErrorMsg('PIN Admin / Super Admin salah! (Demo: Admin 1212 / Super Admin 1234)');
          return;
        }
        authorizedBy = `${admin.name} (PIN)`;
      }
    }

    if (!isSufficient) {
      setErrorMsg('Uang tunai yang diterima kurang dari total tagihan.');
      return;
    }

    const referenceCode =
      paymentMethod === 'QRIS'
        ? qrisRef.trim()
        : paymentMethod === 'EDC_BRI'
        ? `${edcCardType} • ${edcApprovalCode.trim()}`
        : '';

    try {
      setIsSuccess(true);
      setTimeout(() => {
        processCashPayment(order.id, paymentMethod === 'CASH' && !isComplimentary ? receivedNum : due, cashierName, {
          paymentMethod,
          referenceCode,
          discountType,
          discountValue: Number(discountValue) || 0,
          discountReason: discountReason.trim(),
          authorizedBy
        });
        onClose();
      }, 850);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses pembayaran.');
      setIsSuccess(false);
    }
  };

  const methodTitle =
    isComplimentary
      ? 'Complimentary (Gratis)'
      : paymentMethod === 'QRIS'
      ? 'QRIS'
      : paymentMethod === 'EDC_BRI'
      ? 'EDC BRI'
      : 'Cash (Tunai)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-950/75 backdrop-blur-sm">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-900 text-white">
          <div className="flex items-center space-x-3">
            <span className="text-[11px] font-black uppercase tracking-wider bg-emerald-600 px-2.5 py-1 rounded-lg text-white">
              Kasir • Cash / QRIS / EDC BRI
            </span>
            <h3 className="text-base sm:text-lg font-black">
              Billing {order.table_name} <span className="text-stone-400 font-mono text-sm">#{order.order_number}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-black text-stone-900">
              Pembayaran {methodTitle} Berhasil!
            </h3>
            <p className="text-xs text-stone-500">
              Struk kasir 80mm sedang dicetak, laporan &amp; history diperbarui secara otomatis.
            </p>
          </div>
        ) : (
          /* Landscape 2-Column Split Body for Tablet */
          <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
            {/* LEFT COLUMN (5 cols): Bill Breakdown & Diskon/Promo */}
            <div className="md:col-span-5 p-5 bg-stone-50 border-b md:border-b-0 md:border-r border-stone-200 space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 text-xs">
                <div className="flex justify-between text-stone-600 border-b border-stone-100 pb-2 font-bold">
                  <span>Rincian Item ({order.items.length} menu)</span>
                  <span>Subtotal</span>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-stone-800">
                      <span>{item.quantity}x {item.product_name}</span>
                      <span className="font-mono">Rp {item.line_total.toLocaleString('id-ID')}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-stone-200 pt-2 space-y-1">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span className="font-mono">Rp {totals.subtotal.toLocaleString('id-ID')}</span>
                  </div>
                  {totals.discount_total > 0 && (
                    <div className="flex justify-between text-purple-700 font-bold">
                      <span>{isComplimentary ? 'Complimentary (100%)' : 'Diskon / Promo'}</span>
                      <span className="font-mono">-Rp {totals.discount_total.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {totals.service_charge_total > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Service Charge ({Math.round((outletConfig.serviceChargeRate || 0) * 100)}%)</span>
                      <span className="font-mono">Rp {totals.service_charge_total.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {totals.tax_total > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Pajak PB1 ({Math.round((outletConfig.taxRate || 0) * 100)}%)</span>
                      <span className="font-mono">Rp {totals.tax_total.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-base text-stone-900 pt-2 border-t border-stone-200">
                    <span>Grand Total</span>
                    <span className="text-amber-800 font-mono">Rp {due.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              {/* Diskon / Promo / Complimentary */}
              <div className="bg-purple-50/70 p-3.5 rounded-2xl border border-purple-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-purple-950 flex items-center space-x-1.5">
                    <Tag className="w-3.5 h-3.5 text-purple-600" />
                    <span>Diskon / Promo</span>
                  </span>
                  {!isAdmin && (
                    <span className="text-[10px] font-bold text-purple-700 flex items-center space-x-1">
                      <Lock className="w-3 h-3" />
                      <span>PIN Admin</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'NONE', label: 'Normal' },
                    { id: 'PERCENT', label: '% Off' },
                    { id: 'FIXED', label: 'Rp Off' },
                    { id: 'COMPLIMENTARY', label: 'Gratis' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setDiscountType(opt.id);
                        setErrorMsg('');
                        if (opt.id === 'PERCENT' && !discountValue) setDiscountValue('10');
                        if (opt.id === 'FIXED' && !discountValue) setDiscountValue('10000');
                      }}
                      className={`py-1.5 px-1.5 rounded-lg font-bold text-[11px] border transition ${
                        discountType === opt.id
                          ? 'bg-purple-700 text-white border-purple-700'
                          : 'bg-white text-purple-900 border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {discountType !== 'NONE' && (
                  <div className="space-y-2 pt-1">
                    {(discountType === 'PERCENT' || discountType === 'FIXED') && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min={0}
                          max={discountType === 'PERCENT' ? 100 : order.subtotal}
                          value={discountValue}
                          onChange={(e) => setDiscountValue(e.target.value)}
                          className="w-28 p-2 border border-purple-300 rounded-lg bg-white font-mono font-bold"
                        />
                        <span className="text-purple-900 font-bold">
                          {discountType === 'PERCENT' ? '%' : 'Rp'}
                        </span>
                      </div>
                    )}

                    <input
                      type="text"
                      value={discountReason}
                      onChange={(e) => setDiscountReason(e.target.value)}
                      placeholder="Alasan promo / complimentary..."
                      className="w-full p-2 border border-purple-300 rounded-lg bg-white"
                    />

                    {needsAdminPin && (
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={adminPin}
                        onChange={(e) => setAdminPin(e.target.value)}
                        placeholder="PIN Admin (1212) / Super Admin (1234)"
                        className="w-full p-2 border border-red-300 rounded-lg bg-white font-mono font-bold text-center tracking-widest"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN (7 cols): Payment Method Selector (CASH / QRIS / EDC BRI) */}
            <div className="md:col-span-7 p-5 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 font-bold rounded-xl flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {!isComplimentary ? (
                <>
                  {/* 3 Metode Pembayaran Utama */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-stone-700 uppercase tracking-wider block">
                      Pilih Metode Pembayaran:
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => { setPaymentMethod('CASH'); setErrorMsg(''); }}
                        className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center space-y-1 transition ${
                          paymentMethod === 'CASH'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-sm'
                            : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <Banknote className="w-6 h-6 text-emerald-600" />
                        <span className="text-xs font-black">Cash (Tunai)</span>
                        <span className="text-[10px] text-stone-500">Masuk Laci Kas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setPaymentMethod('QRIS'); setErrorMsg(''); }}
                        className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center space-y-1 transition ${
                          paymentMethod === 'QRIS'
                            ? 'border-amber-600 bg-amber-50 text-amber-950 shadow-sm'
                            : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <QrCode className="w-6 h-6 text-amber-600" />
                        <span className="text-xs font-black">QRIS</span>
                        <span className="text-[10px] text-stone-500">Scan E-Wallet/Bank</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setPaymentMethod('EDC_BRI'); setErrorMsg(''); }}
                        className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center space-y-1 transition ${
                          paymentMethod === 'EDC_BRI'
                            ? 'border-blue-600 bg-blue-50 text-blue-950 shadow-sm'
                            : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <CreditCard className="w-6 h-6 text-blue-600" />
                        <span className="text-xs font-black">EDC BRI</span>
                        <span className="text-[10px] text-stone-500">Debit / Kredit BRI</span>
                      </button>
                    </div>
                  </div>

                  {/* PANEL 1: CASH (TUNAI) */}
                  {paymentMethod === 'CASH' && (
                    <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 space-y-3">
                      <div>
                        <label className="text-xs font-bold text-emerald-950 block mb-1">
                          Nominal Uang Tunai Diterima:
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500">
                            Rp
                          </span>
                          <input
                            type="number"
                            value={amountReceived}
                            onChange={(e) => { setAmountReceived(e.target.value); setErrorMsg(''); }}
                            placeholder={due.toString()}
                            className="w-full pl-9 pr-3 py-2.5 text-lg font-black border border-emerald-300 rounded-xl bg-white text-stone-900 font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAmountReceived(due.toString())}
                          className="text-xs font-bold bg-emerald-600 text-white px-3 py-1.5 rounded-lg shadow-sm hover:bg-emerald-700"
                        >
                          Uang Pas (Rp {due.toLocaleString('id-ID')})
                        </button>
                        {[50000, 100000, 200000, 500000].filter(v => v >= due).map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAmountReceived(val.toString())}
                            className="text-xs font-bold bg-white border border-emerald-300 text-emerald-900 px-3 py-1.5 rounded-lg hover:bg-emerald-100"
                          >
                            Rp {val.toLocaleString('id-ID')}
                          </button>
                        ))}
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-emerald-200">
                        <span className="text-xs font-bold text-emerald-950">Kembalian Uang:</span>
                        <span className={`text-lg font-black font-mono ${isSufficient ? 'text-emerald-700' : 'text-red-500'}`}>
                          {isSufficient ? `Rp ${change.toLocaleString('id-ID')}` : 'Uang Kurang'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* PANEL 2: QRIS */}
                  {paymentMethod === 'QRIS' && (
                    <div className="bg-stone-900 text-white p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
                      <div className="bg-white p-2.5 rounded-xl flex-shrink-0">
                        <QRCodeSVG value={qrisPayload} size={130} level="M" />
                      </div>
                      <div className="flex-1 space-y-2 text-xs w-full">
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                          QRIS STANDAR NASIONAL — {outletConfig.name}
                        </span>
                        <p className="text-xl font-black text-white font-mono">
                          Rp {due.toLocaleString('id-ID')}
                        </p>
                        <p className="text-stone-400">
                          Arahkan pelanggan scan via BRImo, BCA, Mandiri, GoPay, OVO, Dana, atau ShopeePay.
                        </p>
                        <div>
                          <label className="text-[10px] font-bold text-stone-400 block mb-1">
                            Nomor Referensi / RRN QRIS:
                          </label>
                          <input
                            type="text"
                            value={qrisRef}
                            onChange={(e) => setQrisRef(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-amber-300 font-mono text-xs font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PANEL 3: EDC BRI */}
                  {paymentMethod === 'EDC_BRI' && (
                    <div className="bg-blue-50/80 p-4 rounded-2xl border border-blue-200 space-y-3 text-xs">
                      <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                        <div className="flex items-center space-x-2">
                          <span className="bg-blue-700 text-white font-black px-2 py-0.5 rounded text-[11px]">
                            BANK BRI
                          </span>
                          <span className="font-black text-blue-950">Mesin EDC BRI</span>
                        </div>
                        <span className="font-mono font-black text-base text-blue-800">
                          Rp {due.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {['Debit BRI', 'Kredit BRI', 'Debit Bank Lain (EDC BRI)', 'BRIZZI'].map(type => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setEdcCardType(type)}
                            className={`py-2 px-3 rounded-xl font-bold border text-left transition ${
                              edcCardType === type
                                ? 'bg-blue-700 text-white border-blue-700'
                                : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-100'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>

                      <div>
                        <label className="font-bold text-blue-950 block mb-1">
                          Kode Approval / Trace No. dari Struk Mesin EDC BRI:
                        </label>
                        <input
                          type="text"
                          value={edcApprovalCode}
                          onChange={(e) => setEdcApprovalCode(e.target.value)}
                          placeholder="Contoh: BRI-402918"
                          className="w-full p-2.5 border border-blue-300 rounded-xl bg-white font-mono font-bold text-sm text-blue-950"
                        />
                        <p className="text-[10px] text-blue-700 mt-1">
                          *Otomatis masuk ke laporan Non-Tunai <b>EDC BRI</b> (terpisah dari uang tunai laci kasir).
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-5 bg-purple-100/70 border border-purple-300 rounded-2xl flex items-center space-x-3 text-xs text-purple-950">
                  <Gift className="w-8 h-8 text-purple-700 flex-shrink-0" />
                  <div>
                    <p className="font-black text-sm">Mode Complimentary (Gratis Rp 0)</p>
                    <p className="mt-1">Stok bahan baku tetap terpotong rapi tanpa membuat kas laci maupun settlement non-tunai selisih.</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
                <span>Kasir Bertugas:</span>
                <input
                  type="text"
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-900 font-bold"
                />
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        {!isSuccess && (
          <div className="px-5 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between space-x-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-200 rounded-xl transition"
            >
              Batal
            </button>

            <button
              onClick={handlePay}
              disabled={!isSufficient}
              className={`flex-1 max-w-md font-black py-3 px-5 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg transition disabled:opacity-50 text-white ${
                paymentMethod === 'EDC_BRI' && !isComplimentary
                  ? 'bg-blue-700 hover:bg-blue-800'
                  : paymentMethod === 'QRIS' && !isComplimentary
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Selesaikan Pembayaran ({methodTitle}) &amp; Cetak Struk</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
