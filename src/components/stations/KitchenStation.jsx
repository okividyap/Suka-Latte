import React from 'react';
import { useOrder } from '../../context/OrderContext';
import { printService } from '../../services/printService';
import { ChefHat, Printer, Clock, CheckCircle2, Wifi, FileText } from 'lucide-react';

export default function KitchenStation() {
  const { orders, setActivePreviewTicket } = useOrder();
  const settings = printService.settings.kitchenPrinter;

  // Active cooking orders that have food items
  const activeKitchenOrders = orders
    .filter(o => o.status === 'cooking' || o.status === 'ready')
    .map(order => {
      const foodItems = order.items.filter(i => i.station === 'kitchen' || i.category === 'makanan' || i.category === 'snack');
      return { ...order, foodItems };
    })
    .filter(o => o.foodItems.length > 0);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Station Header */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-black tracking-tight text-white">Stasiun Dapur (Kitchen KDS)</h1>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 font-extrabold px-2 py-0.5 rounded border border-amber-500/30">
                KHUSUS MAKANAN
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Menerima tiket cetak otomatis setelah Waiter repeat order di meja.
            </p>
          </div>
        </div>

        {/* LAN Printer Status Badge */}
        <div className="bg-slate-900/80 px-4 py-2.5 rounded-xl border border-slate-700 flex items-center space-x-3 text-xs">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div>
            <div className="flex items-center space-x-1.5 font-bold text-white">
              <Wifi className="w-3.5 h-3.5 text-blue-400" />
              <span>Target: {settings.name}</span>
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              LAN IP: {settings.ip}:{settings.port} ({settings.paperWidth})
            </p>
          </div>
        </div>
      </div>

      {/* Orders Stream Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {activeKitchenOrders.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl bg-slate-800/40">
            <ChefHat className="w-12 h-12 mx-auto text-slate-600 mb-2" />
            <p className="font-bold text-slate-400">Semua pesanan makanan sudah selesai dimasak</p>
            <p className="text-xs text-slate-500 mt-1">Tiket baru akan otomatis muncul ketika waiter mengonfirmasi order.</p>
          </div>
        ) : (
          activeKitchenOrders.map(order => (
            <div
              key={order.id}
              className="bg-slate-800 rounded-2xl border border-amber-500/30 overflow-hidden shadow-xl flex flex-col"
            >
              {/* Ticket Top bar */}
              <div className="bg-amber-600 p-3.5 flex items-center justify-between text-white">
                <div className="flex items-center space-x-2">
                  <span className="font-black text-lg">{order.tableName}</span>
                  <span className="text-xs font-mono bg-black/20 px-2 py-0.5 rounded">
                    #{order.id.slice(-5)}
                  </span>
                </div>
                <div className="flex items-center space-x-1 text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(order.confirmedAt || order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              {/* Items List */}
              <div className="p-4 space-y-3 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-700 pb-1 flex justify-between">
                  <span>Daftar Makanan</span>
                  <span>Waiter: {order.waiterName || 'Staf'}</span>
                </div>

                <div className="space-y-2">
                  {order.foodItems.map((item, idx) => (
                    <div key={idx} className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/80">
                      <div className="flex items-start justify-between">
                        <span className="font-black text-white text-base">
                          {item.quantity}x
                        </span>
                        <div className="flex-1 ml-3">
                          <p className="font-bold text-slate-100 text-sm">{item.name}</p>
                          {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {Object.values(item.selectedModifiers).map((mod, i) => (
                                <span key={i} className="text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded">
                                  {mod}
                                </span>
                              ))}
                            </div>
                          )}
                          {item.notes && (
                            <p className="text-xs text-amber-400 font-semibold mt-1">
                              ⚠️ Catatan: {item.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Station Actions */}
              <div className="p-3 bg-slate-900 border-t border-slate-700 flex items-center justify-between">
                <button
                  onClick={() => {
                    const ticket = printService.generateKitchenTicket(order);
                    setActivePreviewTicket(ticket);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center space-x-1 p-1.5 rounded-lg hover:bg-slate-800 transition"
                  title="Lihat Kertas Tiket Thermal"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Lihat Kertas Struk</span>
                </button>

                <div className="text-xs font-bold text-amber-400 flex items-center space-x-1.5">
                  <Printer className="w-3.5 h-3.5 animate-pulse" />
                  <span>Tercetak di LAN Printer</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
