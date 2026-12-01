import React, { useState } from 'react';
import { useOrder } from '../../context/OrderContext';
import UnifiedOrderCard from './UnifiedOrderCard';
import RepeatOrderModal from './RepeatOrderModal';
import CashierPaymentModal from './CashierPaymentModal';
import { Monitor, Bell, Layers, Filter, CheckCircle, Clock, AlertTriangle, Printer } from 'lucide-react';

export default function ServerDashboard() {
  const {
    orders,
    tables,
    confirmAndPrintOrder,
    setOrderStatus,
    settleBillAndCloseTable,
    setActivePreviewTicket
  } = useOrder();

  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'tables'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending_approval' | 'cooking' | 'ready'
  const [selectedOrderForRepeat, setSelectedOrderForRepeat] = useState(null);
  const [selectedOrderForCashier, setSelectedOrderForCashier] = useState(null);

  const pendingOrders = orders.filter(o => o.status === 'pending_approval');
  const cookingOrders = orders.filter(o => o.status === 'cooking');
  const readyOrders = orders.filter(o => o.status === 'ready');

  const filteredOrders = orders.filter(o => {
    if (statusFilter === 'all') return o.status !== 'paid' && o.status !== 'cancelled';
    return o.status === statusFilter;
  });

  const handleDirectConfirmAndPrint = (orderId) => {
    const result = confirmAndPrintOrder(orderId, 'Kasir / Waiter');
    if (result && result.printResult) {
      // Automatically show the first ticket in preview modal
      if (result.printResult.kitchenTicket) {
        setActivePreviewTicket(result.printResult.kitchenTicket);
      }
    }
  };

  const handleFinishRepeatOrder = (orderId, waiterName, editedItems) => {
    const result = confirmAndPrintOrder(orderId, waiterName, editedItems);
    if (result && result.printResult && result.printResult.kitchenTicket) {
      setActivePreviewTicket(result.printResult.kitchenTicket);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Banner / Stats Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Server POS & Central Hub
            </h1>
            <span className="bg-blue-100 text-blue-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
              Live Real-Time
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Orderan Customer dalam satu tampilan terpadu. Verifikasi repeat order sebelum dicetak ke Dapur & Bar.
          </p>
        </div>

        {/* Status Counters */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <div className={`flex items-center space-x-2 px-3 py-2 rounded-xl border text-xs font-bold ${
            pendingOrders.length > 0 ? 'bg-amber-50 border-amber-300 text-amber-900 animate-order-alert' : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>{pendingOrders.length} Butuh Repeat</span>
          </div>

          <div className="flex items-center space-x-2 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-900 text-xs font-bold">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>{cookingOrders.length} Dapur / Bar</span>
          </div>

          <div className="flex items-center space-x-2 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{readyOrders.length} Siap Saji</span>
          </div>
        </div>
      </div>

      {/* Navigation Filter Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'orders'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>Feed Orderan Meja ({filteredOrders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('tables')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'tables'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Denah Meja (Floor Plan)</span>
          </button>
        </div>

        {activeTab === 'orders' && (
          <div className="flex items-center space-x-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
            {['all', 'pending_approval', 'cooking', 'ready'].map(filterKey => (
              <button
                key={filterKey}
                onClick={() => setStatusFilter(filterKey)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === filterKey
                    ? 'bg-blue-600 text-white font-bold'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {filterKey === 'all' && 'Semua'}
                {filterKey === 'pending_approval' && 'Perlu Repeat'}
                {filterKey === 'cooking' && 'Dimasak'}
                {filterKey === 'ready' && 'Siap Saji'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Tab Content */}
      {activeTab === 'orders' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.length === 0 ? (
            <div className="col-span-full bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
              <Monitor className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-base font-bold text-slate-600">Tidak ada orderan aktif</p>
              <p className="text-xs text-slate-400 mt-1">
                Buka tab Menu Customer untuk membuat pesanan uji coba.
              </p>
            </div>
          ) : (
            filteredOrders.map(order => (
              <UnifiedOrderCard
                key={order.id}
                order={order}
                onOpenRepeatOrder={() => setSelectedOrderForRepeat(order)}
                onDirectConfirmAndPrint={handleDirectConfirmAndPrint}
                onOpenCashier={() => setSelectedOrderForCashier(order)}
                onSetStatus={setOrderStatus}
              />
            ))
          )}
        </div>
      ) : (
        /* Floor Plan View */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {tables.map(table => {
            const currentOrder = orders.find(o => o.tableId === table.id && o.status !== 'paid');
            const isPending = currentOrder?.status === 'pending_approval';
            const isOccupied = currentOrder?.status === 'cooking' || currentOrder?.status === 'ready';

            return (
              <div
                key={table.id}
                className={`p-4 rounded-2xl border transition shadow-sm flex flex-col justify-between h-44 ${
                  isPending
                    ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-400/30'
                    : isOccupied
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-900 text-lg">{table.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isPending
                        ? 'bg-amber-200 text-amber-900 animate-pulse'
                        : isOccupied
                        ? 'bg-blue-200 text-blue-900'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {isPending ? 'Perlu Repeat' : isOccupied ? 'Terisi' : 'Kosong'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{table.section} • Kapasitas {table.capacity} org</p>
                </div>

                {currentOrder ? (
                  <div className="bg-white/80 backdrop-blur p-2.5 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>Order #{currentOrder.id.slice(-5)}</span>
                      <span>{currentOrder.items.length} item</span>
                    </div>
                    <div className="flex gap-1.5 pt-1">
                      {isPending ? (
                        <button
                          onClick={() => setSelectedOrderForRepeat(currentOrder)}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-2 rounded-lg text-[10px]"
                        >
                          Repeat Order
                        </button>
                      ) : (
                        <button
                          onClick={() => setSelectedOrderForCashier(currentOrder)}
                          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-1 px-2 rounded-lg text-[10px]"
                        >
                          Bayar di Kasir
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-2 text-xs text-slate-400">
                    Siap Menerima Tamu
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <RepeatOrderModal
        order={selectedOrderForRepeat}
        onClose={() => setSelectedOrderForRepeat(null)}
        onConfirm={handleFinishRepeatOrder}
      />

      <CashierPaymentModal
        order={selectedOrderForCashier}
        onClose={() => setSelectedOrderForCashier(null)}
        onSettle={settleBillAndCloseTable}
      />
    </div>
  );
}
