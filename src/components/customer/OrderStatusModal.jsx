import React from 'react';
import { CheckCircle2, Clock, ChefHat, Coffee, Sparkles, X } from 'lucide-react';

export default function OrderStatusModal({ order, onClose }) {
  if (!order) return null;

  const statusConfig = {
    pending_approval: {
      title: 'Menunggu Konfirmasi Waiter',
      subtitle: 'Waiter kami sedang menuju meja Anda untuk melakukan repeat order guna memastikan pesanan sudah tepat.',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: Clock,
      step: 1
    },
    cooking: {
      title: 'Pesanan Dikonfirmasi & Sedang Diproses',
      subtitle: 'Koki di dapur sedang memasak dan barista di bar sedang meracik minuman Anda.',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: ChefHat,
      step: 2
    },
    ready: {
      title: 'Pesanan Siap Disajikan!',
      subtitle: 'Makanan dan minuman Anda sudah siap dan sedang diantar oleh staf penyaji.',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      icon: CheckCircle2,
      step: 3
    },
    paid: {
      title: 'Pesanan Selesai (Lunas)',
      subtitle: 'Terima kasih atas kunjungan Anda ke RestoKu!',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
      icon: Sparkles,
      step: 4
    }
  };

  const current = statusConfig[order.status] || statusConfig.pending_approval;
  const Icon = current.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-slate-900">Status Pesanan {order.tableName}</span>
            <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono">
              #{order.id.slice(-5)}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center text-slate-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Hero */}
        <div className="p-6 text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-orange-50 border border-orange-200 shadow-sm animate-order-alert">
            <Icon className="w-8 h-8 text-orange-600" />
          </div>

          <div className="space-y-1">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${current.badgeColor}`}>
              {current.title}
            </span>
            <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed mt-2">
              {current.subtitle}
            </p>
          </div>

          {/* Stepper Progress */}
          <div className="grid grid-cols-3 gap-2 pt-4">
            <div className={`p-2 rounded-xl text-center text-[10px] font-bold border ${
              current.step >= 1 ? 'bg-orange-50 border-orange-300 text-orange-800' : 'bg-slate-50 text-slate-400 border-slate-200'
            }`}>
              1. Repeat Order Waiter
            </div>
            <div className={`p-2 rounded-xl text-center text-[10px] font-bold border ${
              current.step >= 2 ? 'bg-orange-50 border-orange-300 text-orange-800' : 'bg-slate-50 text-slate-400 border-slate-200'
            }`}>
              2. Dapur & Bar Proses
            </div>
            <div className={`p-2 rounded-xl text-center text-[10px] font-bold border ${
              current.step >= 3 ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 text-slate-400 border-slate-200'
            }`}>
              3. Siap Diantar
            </div>
          </div>
        </div>

        {/* Item Summary List */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 max-h-48 overflow-y-auto">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Item yang Dipesan:</p>
          <div className="space-y-1.5">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs text-slate-700">
                <span className="font-medium">{item.quantity}x {item.name}</span>
                <span className="text-slate-500 font-mono">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-slate-200 text-center">
          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
