import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ORDER_STATUS } from '../../constants/orderStatus';
import RepeatOrderDialog from './RepeatOrderDialog';
import CashPaymentModal from './CashPaymentModal';
import ManualOrderModal from './ManualOrderModal';
import VoidOrderModal from './VoidOrderModal';
import MoveTableModal from './MoveTableModal';
import SplitBillModal from './SplitBillModal';
import CashShiftModal from './CashShiftModal';
import {
  Monitor,
  Clock,
  Coffee,
  ChefHat,
  CreditCard,
  Layers,
  Check,
  RotateCw,
  Plus,
  Ban,
  ArrowRightLeft,
  Scissors,
  PlusCircle
} from 'lucide-react';

export default function PosDashboard() {
  const {
    orders,
    tables,
    cashShift,
    markOrderServed,
    reprintTicket,
    currentUser
  } = useApp();

  const [activeView, setActiveView] = useState('orders'); // 'orders' | 'tables'
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [selectedOrderForRepeat, setSelectedOrderForRepeat] = useState(null);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState(null);
  const [isManualOrderOpen, setIsManualOrderOpen] = useState(false);
  const [selectedOrderForAddon, setSelectedOrderForAddon] = useState(null);
  const [selectedOrderForVoid, setSelectedOrderForVoid] = useState(null);
  const [selectedOrderForMove, setSelectedOrderForMove] = useState(null);
  const [selectedOrderForSplit, setSelectedOrderForSplit] = useState(null);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);

  const isShiftOpen = cashShift?.status !== 'CLOSED';

  const activeOrders = orders.filter(
    o => o.order_status !== ORDER_STATUS.COMPLETED && o.order_status !== ORDER_STATUS.CANCELLED
  );

  const waitingOrders = activeOrders.filter(o => o.order_status === ORDER_STATUS.WAITING_CONFIRMATION);
  const inProductionOrders = activeOrders.filter(o =>
    o.order_status === ORDER_STATUS.SENT_TO_STATIONS ||
    o.order_status === ORDER_STATUS.PREPARING ||
    o.order_status === ORDER_STATUS.PARTIALLY_READY
  );
  const readyOrders = activeOrders.filter(o => o.order_status === ORDER_STATUS.READY);

  const displayOrders = activeOrders.filter(o => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PRODUCTION') {
      return (
        o.order_status === ORDER_STATUS.SENT_TO_STATIONS ||
        o.order_status === ORDER_STATUS.PREPARING ||
        o.order_status === ORDER_STATUS.PARTIALLY_READY
      );
    }
    return o.order_status === statusFilter;
  });

  const getStatusMeta = (status) => {
    if (status === ORDER_STATUS.WAITING_CONFIRMATION)
      return { label: 'Menunggu Repeat', bg: 'bg-amber-600' };
    if (status === ORDER_STATUS.REVISION_REQUESTED)
      return { label: 'Revisi Diminta', bg: 'bg-red-600' };
    if (status === ORDER_STATUS.READY)
      return { label: 'Siap Diantar', bg: 'bg-emerald-600' };
    if (status === ORDER_STATUS.SERVED)
      return { label: 'Disajikan • Siap Bayar', bg: 'bg-stone-800' };
    return { label: 'Sedang Diproduksi', bg: 'bg-blue-600' };
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 bg-stone-100 min-h-full">
      {/* TOP LANDSCAPE HEADER BAR */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
              POS &amp; Order Aktif
            </h1>

            <button
              onClick={() => setIsShiftModalOpen(true)}
              className={`text-xs font-black px-3 py-1.5 rounded-full border transition flex items-center space-x-1.5 ${
                isShiftOpen
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-red-50 text-red-800 border-red-300 hover:bg-red-100 animate-pulse'
              }`}
              title="Klik untuk Buka / Tutup Shift Kasir"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{isShiftOpen ? `${cashShift.shift_name || 'Shift Aktif'} • Tutup Shift` : 'Shift Ditutup • Buka Shift'}</span>
            </button>
          </div>

          <button
            onClick={() => setIsManualOrderOpen(true)}
            className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow-md transition"
          >
            <Plus className="w-4 h-4" />
            <span>Order Manual / Takeaway</span>
          </button>
        </div>

        {/* Clean View Switcher + Status Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="flex items-center bg-stone-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setActiveView('orders')}
              className={`px-3.5 py-1.5 rounded-lg font-bold transition flex items-center space-x-1.5 ${
                activeView === 'orders' ? 'bg-stone-900 text-white shadow' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Daftar Order ({activeOrders.length})</span>
            </button>
            <button
              onClick={() => setActiveView('tables')}
              className={`px-3.5 py-1.5 rounded-lg font-bold transition flex items-center space-x-1.5 ${
                activeView === 'tables' ? 'bg-stone-900 text-white shadow' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Denah Meja</span>
            </button>
          </div>

          {activeView === 'orders' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { id: 'ALL', label: `Semua (${activeOrders.length})` },
                { id: ORDER_STATUS.WAITING_CONFIRMATION, label: `Repeat (${waitingOrders.length})` },
                { id: 'PRODUCTION', label: `Produksi (${inProductionOrders.length})` },
                { id: ORDER_STATUS.READY, label: `Siap (${readyOrders.length})` },
                { id: ORDER_STATUS.SERVED, label: 'Disajikan' },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    statusFilter === f.id
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FULL-WIDTH LANDSCAPE CONTENT AREA (Rapi, Tanpa Panel Kanan Berantakan) */}
      {activeView === 'orders' ? (
        displayOrders.length === 0 ? (
          <div className="bg-white p-14 rounded-2xl border border-stone-200 text-center text-stone-400 shadow-sm">
            <Monitor className="w-12 h-12 mx-auto text-stone-300 mb-2" />
            <p className="font-bold text-stone-700 text-sm">Tidak ada pesanan aktif pada filter ini</p>
            <p className="text-xs text-stone-400 mt-1">
              Pesanan QR dari meja customer akan muncul otomatis di sini, atau klik tombol <b>+ Order Manual / Takeaway</b> di atas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            {displayOrders.map(order => {
              const meta = getStatusMeta(order.order_status);
              const isWaiting = order.order_status === ORDER_STATUS.WAITING_CONFIRMATION;
              const isServed = order.order_status === ORDER_STATUS.SERVED;
              const barItems = order.items.filter(i => i.station_id === 'BAR');
              const kitchenItems = order.items.filter(i => i.station_id === 'KITCHEN');
              const totalQty = order.items.reduce((a, b) => a + b.quantity, 0);

              return (
                <div
                  key={order.id}
                  className={`bg-white rounded-2xl border transition shadow-sm overflow-hidden flex flex-col ${
                    isWaiting ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-stone-200'
                  }`}
                >
                  {/* Card Header */}
                  <div className={`px-4 py-3.5 text-white flex items-center justify-between ${meta.bg}`}>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-black text-base tracking-tight truncate">{order.table_name}</span>
                        {order.order_type === 'TAKEAWAY' && (
                          <span className="text-[9px] font-black bg-black/30 px-1.5 py-0.5 rounded flex-shrink-0">
                            TAKEAWAY
                          </span>
                        )}
                        {order.has_pending_addon && (
                          <span className="text-[9px] font-black bg-white text-amber-700 px-1.5 py-0.5 rounded animate-pulse flex-shrink-0">
                            +ADD-ON
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-white/80 font-mono mt-0.5">
                        #{order.order_number} • {new Date(order.submitted_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WITA
                      </p>
                    </div>

                    <span className="text-[10px] font-black uppercase bg-white text-stone-900 px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap ml-2">
                      {meta.label}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3 flex-1 text-xs">
                    {order.customer_note && (
                      <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-950">
                        <span className="font-bold">Catatan:</span> "{order.customer_note}"
                      </div>
                    )}

                    {/* Stasiun Bar */}
                    {barItems.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black text-amber-900 border-b border-amber-100 pb-1">
                          <span className="flex items-center space-x-1.5">
                            <Coffee className="w-3.5 h-3.5 text-amber-700" />
                            <span>BAR ({barItems.reduce((a, b) => a + b.quantity, 0)} cup)</span>
                          </span>
                          {!isWaiting && (
                            <button
                              onClick={() => reprintTicket(order.id, 'BAR', currentUser?.name)}
                              className="text-[10px] text-stone-500 hover:text-amber-800 underline flex items-center space-x-0.5"
                            >
                              <RotateCw className="w-3 h-3" />
                              <span>Reprint</span>
                            </button>
                          )}
                        </div>
                        {barItems.map((item, idx) => (
                          <div key={idx} className={`p-2 rounded-xl border ${item.is_addon && !item.printed ? 'bg-amber-50 border-amber-300' : 'bg-stone-50 border-stone-200/80'}`}>
                            <div className="flex justify-between font-bold text-stone-900 gap-2">
                              <span>
                                {item.quantity}x {item.product_name}
                                {item.is_addon && <span className="ml-1 text-[9px] font-black bg-amber-200 text-amber-950 px-1 rounded">ADD-ON</span>}
                              </span>
                              <span className="font-mono text-stone-600 flex-shrink-0">Rp {item.line_total.toLocaleString('id-ID')}</span>
                            </div>
                            {item.modifiers?.length > 0 && (
                              <p className="text-[10px] text-stone-500 mt-0.5">
                                {item.modifiers.map(m => m.option_name).join(', ')}
                              </p>
                            )}
                            {item.item_note && <p className="text-[11px] text-amber-800 italic mt-0.5">"{item.item_note}"</p>}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Stasiun Kitchen */}
                    {kitchenItems.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black text-orange-950 border-b border-orange-100 pb-1">
                          <span className="flex items-center space-x-1.5">
                            <ChefHat className="w-3.5 h-3.5 text-orange-700" />
                            <span>KITCHEN ({kitchenItems.reduce((a, b) => a + b.quantity, 0)} porsi)</span>
                          </span>
                          {!isWaiting && (
                            <button
                              onClick={() => reprintTicket(order.id, 'KITCHEN', currentUser?.name)}
                              className="text-[10px] text-stone-500 hover:text-orange-800 underline flex items-center space-x-0.5"
                            >
                              <RotateCw className="w-3 h-3" />
                              <span>Reprint</span>
                            </button>
                          )}
                        </div>
                        {kitchenItems.map((item, idx) => (
                          <div key={idx} className={`p-2 rounded-xl border ${item.is_addon && !item.printed ? 'bg-orange-50 border-orange-300' : 'bg-stone-50 border-stone-200/80'}`}>
                            <div className="flex justify-between font-bold text-stone-900 gap-2">
                              <span>
                                {item.quantity}x {item.product_name}
                                {item.is_addon && <span className="ml-1 text-[9px] font-black bg-orange-200 text-orange-950 px-1 rounded">ADD-ON</span>}
                              </span>
                              <span className="font-mono text-stone-600 flex-shrink-0">Rp {item.line_total.toLocaleString('id-ID')}</span>
                            </div>
                            {item.modifiers?.length > 0 && (
                              <p className="text-[10px] text-stone-500 mt-0.5">
                                {item.modifiers.map(m => m.option_name).join(', ')}
                              </p>
                            )}
                            {item.item_note && <p className="text-[11px] text-orange-800 italic mt-0.5">"{item.item_note}"</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="p-3.5 bg-stone-50 border-t border-stone-200 space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-stone-500 font-semibold">{totalQty} item</span>
                      <span className="font-black font-mono text-stone-900 text-base">
                        Rp {order.grand_total.toLocaleString('id-ID')}
                      </span>
                    </div>

                    {/* Utility Row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isWaiting && (
                        <button
                          onClick={() => setSelectedOrderForAddon(order)}
                          className="text-[11px] font-bold bg-white hover:bg-amber-50 text-amber-900 border border-stone-200 px-2.5 py-1.5 rounded-lg flex items-center space-x-1 transition"
                        >
                          <PlusCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>+ Item</span>
                        </button>
                      )}

                      {order.order_type !== 'TAKEAWAY' && (
                        <button
                          onClick={() => setSelectedOrderForMove(order)}
                          className="text-[11px] font-bold bg-white hover:bg-blue-50 text-blue-900 border border-stone-200 px-2.5 py-1.5 rounded-lg flex items-center space-x-1 transition"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600" />
                          <span>Pindah</span>
                        </button>
                      )}

                      {!isWaiting && totalQty > 1 && (
                        <button
                          onClick={() => setSelectedOrderForSplit(order)}
                          className="text-[11px] font-bold bg-white hover:bg-purple-50 text-purple-900 border border-stone-200 px-2.5 py-1.5 rounded-lg flex items-center space-x-1 transition"
                        >
                          <Scissors className="w-3.5 h-3.5 text-purple-600" />
                          <span>Split</span>
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedOrderForVoid(order)}
                        className="text-[11px] font-bold bg-white hover:bg-red-50 text-red-700 border border-red-200 px-2.5 py-1.5 rounded-lg flex items-center space-x-1 transition ml-auto"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Void</span>
                      </button>
                    </div>

                    {/* Primary Action Buttons */}
                    {isWaiting ? (
                      <button
                        onClick={() => setSelectedOrderForRepeat(order)}
                        className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-3 px-4 rounded-xl text-xs shadow-md shadow-amber-600/20 transition"
                      >
                        {order.has_pending_addon
                          ? '🗣️ Repeat Order Tambahan & Cetak [ADD-ON]'
                          : '🗣️ Repeat Order & Konfirmasi'}
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {!isServed && (
                          <button
                            onClick={() => markOrderServed(order.id, currentUser?.name)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1 shadow-sm transition"
                          >
                            <Check className="w-4 h-4" />
                            <span>Disajikan</span>
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedOrderForPayment(order)}
                          className={`${isServed ? 'col-span-2' : ''} bg-stone-900 hover:bg-stone-800 text-amber-300 font-black py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-sm transition`}
                        >
                          <CreditCard className="w-4 h-4 text-emerald-400" />
                          <span>Bayar (Cash/QRIS/BRI)</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* LANDSCAPE 4-COLUMN FLOOR PLAN GRID */
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {tables.map(table => {
            const tableOrder = activeOrders.find(o => o.table_code === table.table_code);
            const isWaiting = tableOrder?.order_status === ORDER_STATUS.WAITING_CONFIRMATION;

            return (
              <div
                key={table.id}
                className={`p-4 rounded-2xl border-2 transition flex flex-col justify-between h-44 shadow-sm ${
                  isWaiting
                    ? 'border-amber-400 bg-amber-50/70'
                    : tableOrder
                    ? 'border-blue-300 bg-blue-50/50'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-stone-900 text-lg">{table.display_name}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      isWaiting
                        ? 'bg-amber-600 text-white animate-pulse'
                        : tableOrder
                        ? 'bg-blue-600 text-white'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {isWaiting ? 'Repeat' : tableOrder ? 'Terisi' : 'Kosong'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">{table.section} • {table.capacity} org</p>
                </div>

                {tableOrder ? (
                  <div className="bg-white/95 p-2.5 rounded-xl border border-stone-200 space-y-1.5 text-xs">
                    <div className="flex justify-between font-bold text-stone-900">
                      <span className="font-mono">#{tableOrder.order_number}</span>
                      <span className="font-mono">Rp {tableOrder.grand_total.toLocaleString('id-ID')}</span>
                    </div>
                    {isWaiting ? (
                      <button
                        onClick={() => setSelectedOrderForRepeat(tableOrder)}
                        className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-1.5 rounded-lg text-[11px]"
                      >
                        Repeat Order
                      </button>
                    ) : (
                      <button
                        onClick={() => setSelectedOrderForPayment(tableOrder)}
                        className="w-full bg-stone-900 hover:bg-stone-800 text-amber-300 font-bold py-1.5 rounded-lg text-[11px]"
                      >
                        Bayar (Cash/QRIS/BRI)
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-center text-xs text-stone-400 font-medium py-2">Siap Menerima Tamu</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals (Conditionally mounted with key so state is always fresh) */}
      {selectedOrderForRepeat && (
        <RepeatOrderDialog
          key={`${selectedOrderForRepeat.id}-v${selectedOrderForRepeat.version}`}
          order={selectedOrderForRepeat}
          onClose={() => setSelectedOrderForRepeat(null)}
        />
      )}

      {selectedOrderForPayment && (
        <CashPaymentModal
          key={selectedOrderForPayment.id}
          order={selectedOrderForPayment}
          onClose={() => setSelectedOrderForPayment(null)}
        />
      )}

      {isManualOrderOpen && (
        <ManualOrderModal
          onClose={() => setIsManualOrderOpen(false)}
          onCreatedForImmediatePay={(order) => setSelectedOrderForPayment(order)}
        />
      )}

      {selectedOrderForAddon && (
        <ManualOrderModal
          key={`addon-${selectedOrderForAddon.id}`}
          targetOrder={selectedOrderForAddon}
          onClose={() => setSelectedOrderForAddon(null)}
        />
      )}

      {selectedOrderForVoid && (
        <VoidOrderModal
          key={`void-${selectedOrderForVoid.id}`}
          order={selectedOrderForVoid}
          onClose={() => setSelectedOrderForVoid(null)}
        />
      )}

      {selectedOrderForMove && (
        <MoveTableModal
          key={`move-${selectedOrderForMove.id}`}
          order={selectedOrderForMove}
          onClose={() => setSelectedOrderForMove(null)}
        />
      )}

      {selectedOrderForSplit && (
        <SplitBillModal
          key={`split-${selectedOrderForSplit.id}`}
          order={selectedOrderForSplit}
          onClose={() => setSelectedOrderForSplit(null)}
          onSplitCreated={(splitOrder) => setSelectedOrderForPayment(splitOrder)}
        />
      )}

      {isShiftModalOpen && (
        <CashShiftModal onClose={() => setIsShiftModalOpen(false)} />
      )}
    </div>
  );
}
