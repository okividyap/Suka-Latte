import React from 'react';
import { Clock, ChefHat, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { ORDER_STATUS } from '../../constants/orderStatus';

export default function CustomerOrderStatus({ order }) {
  if (!order) return null;

  const getStatusInfo = (status) => {
    switch (status) {
      case ORDER_STATUS.WAITING_CONFIRMATION:
        return {
          title: 'Menunggu Repeat Order',
          desc: 'Staf layanan kami sedang menuju meja Anda untuk membacakan ulang pesanan agar tidak terjadi kesalahan.',
          badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
          step: 1
        };
      case ORDER_STATUS.REVISION_REQUESTED:
        return {
          title: 'Revisi Diminta oleh Staf',
          desc: 'Staf layanan sedang mendiskusikan penyesuaian pesanan di meja Anda.',
          badgeColor: 'bg-red-100 text-red-900 border-red-300',
          step: 1
        };
      case ORDER_STATUS.CONFIRMED:
      case ORDER_STATUS.SENT_TO_STATIONS:
      case ORDER_STATUS.PREPARING:
      case ORDER_STATUS.PARTIALLY_READY:
        return {
          title: 'Sedang Diproduksi di Bar & Kitchen',
          desc: 'Pesanan telah dikonfirmasi! Barista sedang meracik minuman dan koki sedang memasak makanan Anda.',
          badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
          step: 2
        };
      case ORDER_STATUS.READY:
        return {
          title: 'Pesanan Selesai & Siap Diantar',
          desc: 'Semua minuman dan makanan Anda sudah siap dan sedang diantar staf penyaji.',
          badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
          step: 3
        };
      case ORDER_STATUS.SERVED:
        return {
          title: 'Pesanan Telah Disajikan',
          desc: 'Selamat menikmati hidangan Anda! Pembayaran dapat dilakukan di kasir (Cash, QRIS, atau EDC BRI) saat selesai makan.',
          badgeColor: 'bg-teal-100 text-teal-900 border-teal-300',
          step: 3
        };
      case ORDER_STATUS.COMPLETED:
        return {
          title: 'Pesanan Selesai (Lunas)',
          desc: 'Terima kasih atas kunjungan Anda di CoffeeFlow!',
          badgeColor: 'bg-stone-100 text-stone-900 border-stone-300',
          step: 4
        };
      default:
        return {
          title: status,
          desc: 'Status pesanan aktif.',
          badgeColor: 'bg-stone-100 text-stone-900 border-stone-300',
          step: 1
        };
    }
  };

  const current = getStatusInfo(order.order_status);

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Status Pesanan Meja {order.table_code}
          </span>
          <h3 className="text-base font-black text-stone-900">Order #{order.order_number}</h3>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${current.badgeColor}`}>
          {current.title}
        </span>
      </div>

      {/* Progress Steps */}
      <div className="grid grid-cols-3 gap-2">
        <div className={`p-2 rounded-xl text-center text-[10px] font-bold border transition ${
          current.step >= 1 ? 'bg-amber-50 border-amber-300 text-amber-900 font-extrabold' : 'bg-stone-50 border-stone-200 text-stone-400'
        }`}>
          1. Repeat Order
        </div>
        <div className={`p-2 rounded-xl text-center text-[10px] font-bold border transition ${
          current.step >= 2 ? 'bg-amber-50 border-amber-300 text-amber-900 font-extrabold' : 'bg-stone-50 border-stone-200 text-stone-400'
        }`}>
          2. Produksi Bar/Kitchen
        </div>
        <div className={`p-2 rounded-xl text-center text-[10px] font-bold border transition ${
          current.step >= 3 ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-extrabold' : 'bg-stone-50 border-stone-200 text-stone-400'
        }`}>
          3. Disajikan ke Meja
        </div>
      </div>

      <p className="text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200 leading-relaxed">
        {current.desc}
      </p>

      {/* Order Items List */}
      <div className="space-y-1.5 pt-1">
        <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">Item Dipesan:</p>
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center text-xs text-stone-700 py-1 border-b border-stone-100 last:border-0">
            <div>
              <span className="font-bold">{item.quantity}x {item.product_name}</span>
              {item.modifiers && item.modifiers.length > 0 && (
                <span className="text-[10px] text-stone-500 block">
                  {item.modifiers.map(m => m.option_name).join(', ')}
                </span>
              )}
            </div>
            <span className="font-mono text-stone-900 font-bold">
              Rp {item.line_total.toLocaleString('id-ID')}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-stone-200 flex justify-between items-center text-xs">
        <span className="text-stone-500">Grand Total (Inc. 10% PB1)</span>
        <span className="text-sm font-black text-amber-800">
          Rp {order.grand_total.toLocaleString('id-ID')}
        </span>
      </div>
    </div>
  );
}
