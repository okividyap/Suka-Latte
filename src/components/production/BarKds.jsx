import React from 'react';
import { useApp } from '../../context/AppContext';
import { Coffee, Clock, CheckCircle2, RotateCw, FileText } from 'lucide-react';
import { ITEM_STATUS, ORDER_STATUS } from '../../constants/orderStatus';

export default function BarKds() {
  const { orders, updateItemStatus, reprintTicket, currentUser, setActiveReceiptPreview } = useApp();

  // Orders that are confirmed or in production and have Bar items
  const barOrders = orders
    .filter(o =>
      o.order_status === ORDER_STATUS.CONFIRMED ||
      o.order_status === ORDER_STATUS.SENT_TO_STATIONS ||
      o.order_status === ORDER_STATUS.PREPARING ||
      o.order_status === ORDER_STATUS.PARTIALLY_READY ||
      o.order_status === ORDER_STATUS.READY
    )
    .map(order => {
      const items = order.items.filter(i => i.station_id === 'BAR');
      return { ...order, barItems: items };
    })
    .filter(o => o.barItems.length > 0);

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-stone-900 p-5 rounded-2xl border border-stone-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
            <Coffee className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-black text-white">Stasiun Bar &amp; Barista (KDS)</h1>
              <span className="text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded">
                KHUSUS MINUMAN
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              Hanya menerima tiket minuman yang sudah disetujui repeat order oleh staf layanan.
            </p>
          </div>
        </div>

        <div className="text-xs font-mono text-stone-400 bg-stone-950 px-3 py-1.5 rounded-xl border border-stone-800">
          Target: Printer Bar (LAN Port 9100 / Wi-Fi)
        </div>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {barOrders.length === 0 ? (
          <div className="col-span-full py-20 text-center text-stone-500 border border-dashed border-stone-800 rounded-3xl bg-stone-900/40">
            <Coffee className="w-12 h-12 mx-auto text-stone-700 mb-2" />
            <p className="font-bold text-stone-400">Tidak ada antrean minuman saat ini</p>
            <p className="text-xs text-stone-500 mt-1">Pesanan baru akan muncul seketika setelah dikonfirmasi.</p>
          </div>
        ) : (
          barOrders.map(order => (
            <div
              key={order.id}
              className="bg-stone-900 rounded-2xl border border-amber-600/30 overflow-hidden shadow-2xl flex flex-col"
            >
              {/* Ticket Top bar */}
              <div className="bg-amber-700 p-3.5 flex items-center justify-between text-white">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-black text-lg">{order.table_code}</span>
                    <span className="text-xs font-mono bg-black/25 px-2 py-0.5 rounded">
                      #{order.order_number}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-200">{order.table_name}</p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-semibold flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(order.confirmed_at || order.submitted_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                  </span>
                  <p className="text-[10px] text-amber-200">Staf: {order.confirmed_by || 'Staf'}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="p-4 space-y-3 flex-1">
                {order.customer_note && (
                  <div className="bg-amber-950/60 p-2 rounded-lg border border-amber-700/50 text-amber-200 text-xs">
                    "{order.customer_note}"
                  </div>
                )}

                <div className="space-y-2">
                  {order.barItems.map(item => {
                    const isQueued = item.item_status === ITEM_STATUS.QUEUED;
                    const isPreparing = item.item_status === ITEM_STATUS.PREPARING;
                    const isReady = item.item_status === ITEM_STATUS.READY;

                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border transition ${
                          isReady
                            ? 'bg-emerald-950/40 border-emerald-700/50'
                            : isPreparing
                            ? 'bg-amber-950/40 border-amber-600/50'
                            : 'bg-stone-950 border-stone-800'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <span className="font-black text-amber-400 text-lg mr-2">
                            {item.quantity}x
                          </span>
                          <div className="flex-1">
                            <p className="font-bold text-white text-sm">{item.product_name}</p>
                            {item.modifiers && item.modifiers.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {item.modifiers.map((m, i) => (
                                  <span key={i} className="text-[10px] bg-stone-800 text-amber-300 px-1.5 py-0.5 rounded font-mono">
                                    {m.option_name}
                                  </span>
                                ))}
                              </div>
                            )}
                            {item.item_note && (
                              <p className="text-xs text-amber-400 font-medium italic mt-1">
                                Note: {item.item_note}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Status Buttons */}
                        <div className="mt-3 pt-2 border-t border-stone-800/80 flex items-center justify-end space-x-2">
                          {isQueued && (
                            <button
                              onClick={() => updateItemStatus(order.id, item.id, ITEM_STATUS.PREPARING, currentUser?.name)}
                              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1 rounded-lg text-xs"
                            >
                              Mulai Racik
                            </button>
                          )}
                          {isPreparing && (
                            <button
                              onClick={() => updateItemStatus(order.id, item.id, ITEM_STATUS.READY, currentUser?.name)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded-lg text-xs flex items-center space-x-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Tandai Siap</span>
                            </button>
                          )}
                          {isReady && (
                            <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Siap Disajikan</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Station Actions */}
              <div className="p-3 bg-stone-950 border-t border-stone-800 flex items-center justify-between text-xs">
                <button
                  onClick={() => reprintTicket(order.id, 'BAR', currentUser?.name)}
                  className="text-stone-400 hover:text-amber-400 flex items-center space-x-1 underline"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>[REPRINT Tiket Bar]</span>
                </button>

                <span className="text-stone-500 font-mono text-[11px]">
                  ID: #{order.id.slice(-6)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
