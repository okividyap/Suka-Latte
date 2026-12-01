import React, { useState } from 'react';
import { useOrder } from '../../context/OrderContext';
import { printService } from '../../services/printService';
import { Coffee, Bluetooth, Clock, CheckCircle2, FileText, Printer, Sparkles } from 'lucide-react';

export default function BarStation() {
  const { orders, setActivePreviewTicket } = useOrder();
  const settings = printService.settings.barPrinter;

  const [btStatus, setBtStatus] = useState('Standby (Bluetooth SPP)');
  const [isConnecting, setIsConnecting] = useState(false);

  // Active orders with drink items
  const activeBarOrders = orders
    .filter(o => o.status === 'cooking' || o.status === 'ready')
    .map(order => {
      const drinkItems = order.items.filter(i => i.station === 'bar' || i.category === 'minuman' || i.category === 'dessert');
      return { ...order, drinkItems };
    })
    .filter(o => o.drinkItems.length > 0);

  const handlePairBluetooth = async () => {
    setIsConnecting(true);
    try {
      if (navigator.bluetooth) {
        const device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true
        });
        setBtStatus(`Terhubung: ${device.name || 'Thermal BT Printer'}`);
      } else {
        setBtStatus('Mode Simulasi (Browser tidak mendukung Web Bluetooth)');
      }
    } catch (err) {
      setBtStatus('Gagal / Dibatalkan');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Bar Header */}
      <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
            <Coffee className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-black tracking-tight text-white">Stasiun Bar & Minuman (BDS)</h1>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-extrabold px-2 py-0.5 rounded border border-emerald-500/30">
                KHUSUS MINUMAN
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Menerima tiket cetak otomatis ke Printer Bluetooth setelah Waiter repeat order di meja.
            </p>
          </div>
        </div>

        {/* Bluetooth Pairing Controller */}
        <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700 flex items-center space-x-3 text-xs">
          <Bluetooth className="w-5 h-5 text-blue-400 animate-pulse" />
          <div>
            <div className="font-bold text-white flex items-center space-x-2">
              <span>{settings.name}</span>
              <span className="text-[10px] text-slate-400">({settings.paperWidth})</span>
            </div>
            <p className="text-[11px] text-emerald-400">{btStatus}</p>
          </div>
          <button
            onClick={handlePairBluetooth}
            disabled={isConnecting}
            className="ml-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-2.5 py-1.5 rounded-lg text-[10px] transition"
          >
            {isConnecting ? 'Mencari...' : 'Pair BT'}
          </button>
        </div>
      </div>

      {/* Orders Stream Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {activeBarOrders.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl bg-slate-800/40">
            <Coffee className="w-12 h-12 mx-auto text-slate-600 mb-2" />
            <p className="font-bold text-slate-400">Semua racikan minuman sudah siap</p>
            <p className="text-xs text-slate-500 mt-1">Tiket baru akan otomatis muncul ketika waiter mengonfirmasi order.</p>
          </div>
        ) : (
          activeBarOrders.map(order => (
            <div
              key={order.id}
              className="bg-slate-800 rounded-2xl border border-emerald-500/30 overflow-hidden shadow-xl flex flex-col"
            >
              {/* Ticket Top bar */}
              <div className="bg-emerald-600 p-3.5 flex items-center justify-between text-white">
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
                  <span>Daftar Minuman</span>
                  <span>Waiter: {order.waiterName || 'Staf'}</span>
                </div>

                <div className="space-y-2">
                  {order.drinkItems.map((item, idx) => (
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
                                <span key={i} className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                                  {mod}
                                </span>
                              ))}
                            </div>
                          )}
                          {item.notes && (
                            <p className="text-xs text-emerald-400 font-semibold mt-1">
                              🍹 Catatan: {item.notes}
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
                    const ticket = printService.generateBarTicket(order);
                    setActivePreviewTicket(ticket);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center space-x-1 p-1.5 rounded-lg hover:bg-slate-800 transition"
                  title="Lihat Kertas Tiket Thermal"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Lihat Kertas Struk</span>
                </button>

                <div className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5">
                  <Printer className="w-3.5 h-3.5 animate-pulse" />
                  <span>Tercetak di BT Printer</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
