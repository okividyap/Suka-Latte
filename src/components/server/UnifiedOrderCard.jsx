import React from 'react';
import { ChefHat, Coffee, Clock, CheckCircle2, Printer, Edit3, CreditCard, AlertCircle } from 'lucide-react';

export default function UnifiedOrderCard({
  order,
  onOpenRepeatOrder,
  onDirectConfirmAndPrint,
  onOpenCashier,
  onSetStatus
}) {
  const foodItems = order.items.filter(i => i.station === 'kitchen' || i.category === 'makanan' || i.category === 'snack');
  const drinkItems = order.items.filter(i => i.station === 'bar' || i.category === 'minuman' || i.category === 'dessert');

  const totalItems = order.items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = order.items.reduce((acc, i) => acc + (i.price * i.quantity), 0);
  const timeFormatted = new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  const isPending = order.status === 'pending_approval';
  const isCooking = order.status === 'cooking';
  const isReady = order.status === 'ready';
  const isPaid = order.status === 'paid';

  return (
    <div className={`rounded-2xl border transition shadow-sm overflow-hidden flex flex-col bg-white ${
      isPending
        ? 'border-amber-400 ring-2 ring-amber-400/30'
        : isCooking
        ? 'border-blue-300'
        : isReady
        ? 'border-emerald-300 bg-emerald-50/20'
        : 'border-slate-200 opacity-75'
    }`}>
      {/* Top Header */}
      <div className={`p-4 flex items-center justify-between border-b ${
        isPending
          ? 'bg-amber-500 text-white'
          : isCooking
          ? 'bg-blue-600 text-white'
          : isReady
          ? 'bg-emerald-600 text-white'
          : 'bg-slate-800 text-white'
      }`}>
        <div className="flex items-center space-x-2">
          <span className="text-base font-black tracking-tight">{order.tableName}</span>
          <span className="text-[11px] font-mono bg-black/20 px-2 py-0.5 rounded">
            #{order.id.slice(-5)}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold flex items-center space-x-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{timeFormatted}</span>
          </span>
          <span className="text-[10px] uppercase font-extrabold bg-white text-slate-900 px-2 py-0.5 rounded-full shadow-sm">
            {isPending && '⚠️ Menunggu Repeat Order'}
            {isCooking && '🍳 Sedang Dimasak'}
            {isReady && '✅ Siap Disajikan'}
            {isPaid && '💳 Selesai / Lunas'}
          </span>
        </div>
      </div>

      {/* Unified Card Body: Both Kitchen and Bar displayed together */}
      <div className="p-4 space-y-4 flex-1">
        {/* Customer Note if any */}
        {order.notes && (
          <div className="bg-amber-50 border border-amber-200/80 p-2.5 rounded-xl text-xs text-amber-900 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <p><span className="font-bold">Pesan Customer:</span> "{order.notes}"</p>
          </div>
        )}

        {/* Section 1: Kitchen / Makanan */}
        {foodItems.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-extrabold text-amber-800 border-b border-amber-100 pb-1">
              <span className="flex items-center space-x-1.5">
                <ChefHat className="w-3.5 h-3.5 text-amber-600" />
                <span>BAGIAN DAPUR (KITCHEN)</span>
              </span>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-mono">
                {foodItems.reduce((a, b) => a + b.quantity, 0)} item
              </span>
            </div>
            <div className="space-y-1">
              {foodItems.map((item, idx) => (
                <div key={idx} className="text-xs bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{item.quantity}x {item.name}</span>
                    <span className="font-mono text-slate-500">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
                  </div>
                  {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.values(item.selectedModifiers).map((m, i) => (
                        <span key={i} className="text-[10px] bg-white border border-slate-200 text-slate-600 px-1.5 py-0.2 rounded">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                  {item.notes && (
                    <p className="text-[11px] text-amber-700 italic mt-0.5 font-medium">
                      "{item.notes}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section 2: Bar / Minuman */}
        {drinkItems.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800 border-b border-emerald-100 pb-1">
              <span className="flex items-center space-x-1.5">
                <Coffee className="w-3.5 h-3.5 text-emerald-600" />
                <span>BAGIAN BAR (MINUMAN)</span>
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-mono">
                {drinkItems.reduce((a, b) => a + b.quantity, 0)} item
              </span>
            </div>
            <div className="space-y-1">
              {drinkItems.map((item, idx) => (
                <div key={idx} className="text-xs bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{item.quantity}x {item.name}</span>
                    <span className="font-mono text-slate-500">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
                  </div>
                  {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.values(item.selectedModifiers).map((m, i) => (
                        <span key={i} className="text-[10px] bg-white border border-slate-200 text-slate-600 px-1.5 py-0.2 rounded">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                  {item.notes && (
                    <p className="text-[11px] text-emerald-700 italic mt-0.5 font-medium">
                      "{item.notes}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Card Footer: Summary & Operation Action Buttons */}
      <div className="p-3.5 bg-slate-50 border-t border-slate-200 space-y-2.5">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">Total: {totalItems} item</span>
          <span className="font-extrabold text-slate-900 text-sm">
            Rp {subtotal.toLocaleString('id-ID')}
          </span>
        </div>

        {/* Action Buttons based on order state */}
        {isPending && (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onOpenRepeatOrder(order)}
              className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 border border-blue-200 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Repeat Order</span>
            </button>

            <button
              onClick={() => onDirectConfirmAndPrint(order.id)}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Terpisah</span>
            </button>
          </div>
        )}

        {isCooking && (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onSetStatus(order.id, 'ready')}
              className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center space-x-1 border border-emerald-200 transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Siap Diantar</span>
            </button>

            <button
              onClick={() => onOpenCashier(order)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center space-x-1 transition"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Bayar / Kasir</span>
            </button>
          </div>
        )}

        {isReady && (
          <button
            onClick={() => onOpenCashier(order)}
            className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md shadow-orange-500/20 transition"
          >
            <CreditCard className="w-4 h-4" />
            <span>Proses Pembayaran (Kasir / QRIS)</span>
          </button>
        )}

        {isPaid && (
          <div className="text-center text-xs font-bold text-slate-500 py-1">
            ✓ Transaksi Lunas ({order.paymentMethod || 'QRIS'})
          </div>
        )}
      </div>
    </div>
  );
}
