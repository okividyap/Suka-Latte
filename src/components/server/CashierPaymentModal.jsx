import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, QrCode, Banknote, CreditCard, CheckCircle2, Printer, Sparkles } from 'lucide-react';

export default function CashierPaymentModal({ order, onClose, onSettle }) {
  if (!order) return null;

  const [paymentMethod, setPaymentMethod] = useState('QRIS Dinamis');
  const [cashAmount, setCashAmount] = useState('');
  const [cashierName, setCashierName] = useState('Siti (Kasir 01)');
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);

  const subtotal = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const tax = Math.round(subtotal * 0.1);
  const grandTotal = subtotal + tax;

  const cashNum = parseFloat(cashAmount) || 0;
  const change = Math.max(0, cashNum - grandTotal);

  const handleSettle = () => {
    setIsPaidSuccess(true);
    setTimeout(() => {
      onSettle(order.id, paymentMethod, cashierName);
      onClose();
    }, 1200);
  };

  // Realistic dynamic QRIS payload string format
  const qrisPayload = `00020101021226680016ID.GO.BI.QRIS011893600911002030405002150000000000000010303UME51440014ID.DOKU.WWW011893600911002030405002150000000000000010303UME520458125303360540${grandTotal.toString().length}${grandTotal}5802ID5914RESTOKU BALI6008DENPASAR62240120ORD${order.id.slice(-5)}${Date.now()}6304ABCD`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider bg-orange-600 px-2 py-0.5 rounded">
                Kasir & Pembayaran
              </span>
              <span className="text-xs text-slate-400">Order #{order.id.slice(-5)}</span>
            </div>
            <h3 className="text-lg font-black mt-0.5">Billing {order.tableName}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success overlay state */}
        {isPaidSuccess ? (
          <div className="p-12 text-center space-y-4">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-12 h-12" />
            </div>
            <h3 className="text-2xl font-black text-slate-900">Pembayaran Berhasil!</h3>
            <p className="text-xs text-slate-500">
              Struk pembayaran kasir sedang dicetak dan meja telah ditutup.
            </p>
          </div>
        ) : (
          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {/* Bill Summary Table */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 border-b border-slate-200 pb-2">
                <span>Rincian Item ({order.items.length} menu)</span>
                <span>Subtotal</span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs text-slate-800">
                    <span>{item.quantity}x {item.name}</span>
                    <span className="font-mono">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-200 pt-2 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>Rp {subtotal.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>PB1 / Pajak Resto (10%)</span>
                  <span>Rp {tax.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total Tagihan</span>
                  <span className="text-orange-600">Rp {grandTotal.toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Pilih Metode Pembayaran:
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('QRIS Dinamis')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition ${
                    paymentMethod === 'QRIS Dinamis'
                      ? 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <QrCode className="w-5 h-5 mb-1 text-orange-600" />
                  <span>QRIS Dinamis</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Tunai (Cash)')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition ${
                    paymentMethod === 'Tunai (Cash)'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="w-5 h-5 mb-1 text-emerald-600" />
                  <span>Tunai (Cash)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Kartu Debit / EDC')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition ${
                    paymentMethod === 'Kartu Debit / EDC'
                      ? 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-5 h-5 mb-1 text-blue-600" />
                  <span>Debit / EDC</span>
                </button>
              </div>
            </div>

            {/* Dynamic Content based on selected method */}
            {paymentMethod === 'QRIS Dinamis' && (
              <div className="p-4 bg-slate-900 text-white rounded-2xl text-center space-y-3">
                <div className="flex items-center justify-center space-x-2">
                  <span className="text-xs font-extrabold tracking-widest text-slate-400">QRIS STANDAR NASIONAL</span>
                </div>
                <div className="bg-white p-3 rounded-xl inline-block shadow-inner">
                  <QRCodeSVG value={qrisPayload} size={150} level="M" />
                </div>
                <div>
                  <p className="text-xs text-slate-300">Arahkan kamera aplikasi GoPay, BCA, OVO, ShopeePay</p>
                  <p className="text-lg font-black text-amber-400 mt-1">
                    Rp {grandTotal.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === 'Tunai (Cash)' && (
              <div className="space-y-3 bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                <div>
                  <label className="text-xs font-bold text-emerald-900 block mb-1">Nominal Uang Tunai Diterima:</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">Rp</span>
                    <input
                      type="number"
                      placeholder="0"
                      value={cashAmount}
                      onChange={(e) => setCashAmount(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm font-bold border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Quick Cash Buttons */}
                <div className="flex gap-2">
                  {[grandTotal, 100000, 200000, 500000].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCashAmount(val.toString())}
                      className="text-[10px] font-bold bg-white border border-emerald-300 text-emerald-800 px-2 py-1 rounded-lg hover:bg-emerald-100"
                    >
                      {val.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-emerald-200">
                  <span className="text-xs font-bold text-emerald-900">Uang Kembalian:</span>
                  <span className="text-base font-black text-emerald-700">
                    Rp {change.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        {!isPaidSuccess && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition"
            >
              Batal
            </button>

            <button
              onClick={handleSettle}
              className="flex-1 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-extrabold py-3 px-4 rounded-xl shadow-lg shadow-orange-500/20 text-xs flex items-center justify-center space-x-2 transition"
            >
              <Printer className="w-4 h-4" />
              <span>Selesaikan Transaksi & Cetak Struk Kasir</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
