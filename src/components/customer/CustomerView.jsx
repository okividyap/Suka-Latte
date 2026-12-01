import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrder } from '../../context/OrderContext';
import { CATEGORIES } from '../../data/menuData';
import { Search, ShoppingBag, Plus, Sparkles, ChefHat, Coffee, Clock } from 'lucide-react';
import ItemDetailModal from './ItemDetailModal';
import CartDrawer from './CartDrawer';
import OrderStatusModal from './OrderStatusModal';

export default function CustomerView() {
  const { tableId = '05' } = useParams();
  const navigate = useNavigate();
  const { menuItems, tables, orders, submitCustomerOrder } = useOrder();

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);

  const currentTable = tables.find(t => t.id === tableId) || { id: tableId, name: `Meja ${tableId}`, section: 'Indoor' };

  // Find active order for this table
  const activeOrder = orders.find(o => o.tableId === tableId && o.status !== 'paid' && o.status !== 'cancelled');

  const filteredItems = menuItems.filter(item => {
    const matchesCat = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleAddToCart = (itemWithOptions) => {
    setCartItems(prev => {
      // Check if item with same modifiers and notes already exists
      const existingIdx = prev.findIndex(i =>
        i.id === itemWithOptions.id &&
        JSON.stringify(i.selectedModifiers) === JSON.stringify(itemWithOptions.selectedModifiers) &&
        i.notes === itemWithOptions.notes
      );

      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].quantity += itemWithOptions.quantity;
        return copy;
      }
      return [...prev, itemWithOptions];
    });
  };

  const handleUpdateQuantity = (itemToUpdate, newQty) => {
    if (newQty <= 0) {
      handleRemoveItem(itemToUpdate);
      return;
    }
    setCartItems(prev => prev.map(i =>
      i === itemToUpdate ? { ...i, quantity: newQty } : i
    ));
  };

  const handleRemoveItem = (itemToRemove) => {
    setCartItems(prev => prev.filter(i => i !== itemToRemove));
  };

  const handleSubmitOrder = (customerNotes) => {
    const newOrder = submitCustomerOrder(tableId, cartItems, customerNotes);
    setCartItems([]);
    setIsStatusOpen(true);
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalCartPrice = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  return (
    <div className="min-h-screen bg-slate-100 pb-28">
      {/* Top Banner / Table Header */}
      <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700 text-white shadow-md">
        <div className="max-w-3xl mx-auto px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded backdrop-blur">
                  Self-Order Menu
                </span>
                <span className="text-xs text-orange-100">{currentTable.section}</span>
              </div>
              <h1 className="text-2xl font-black mt-1 tracking-tight flex items-center space-x-2">
                <span>{currentTable.name}</span>
              </h1>
            </div>

            {/* Quick Switch Table Demo Dropdown */}
            <div className="flex items-center space-x-2">
              <label className="text-[11px] font-medium text-orange-200 hidden sm:inline">Pindah Meja:</label>
              <select
                value={tableId}
                onChange={(e) => navigate(`/customer/${e.target.value}`)}
                className="bg-white/10 border border-white/20 text-white text-xs font-bold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
              >
                {tables.map(t => (
                  <option key={t.id} value={t.id} className="text-slate-800">
                    {t.name} ({t.section})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Order Pill if customer already ordered */}
          {activeOrder && (
            <div className="mt-4 p-3 bg-white/15 backdrop-blur rounded-xl border border-white/20 flex items-center justify-between animate-fade-in">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-amber-200 animate-spin" />
                <span className="text-xs font-bold">
                  {activeOrder.status === 'pending_approval' && 'Pesanan sedang menunggu konfirmasi Waiter'}
                  {activeOrder.status === 'cooking' && 'Pesanan sedang dimasak & diracik'}
                  {activeOrder.status === 'ready' && 'Pesanan siap disajikan!'}
                </span>
              </div>
              <button
                onClick={() => setIsStatusOpen(true)}
                className="text-xs font-extrabold bg-white text-orange-700 px-3 py-1 rounded-lg shadow-sm hover:bg-orange-50 transition"
              >
                Lihat Status
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari makanan, minuman, cemilan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map(cat => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shadow-sm ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredItems.map(item => (
            <div
              key={item.id}
              onClick={() => setSelectedItem(item)}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col cursor-pointer group"
            >
              <div className="relative h-40 bg-slate-100 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                {item.badge && (
                  <span className="absolute top-2.5 left-2.5 bg-orange-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow">
                    {item.badge}
                  </span>
                )}
                <span className={`absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-md text-white shadow ${
                  item.station === 'kitchen' ? 'bg-amber-600' : 'bg-emerald-600'
                }`}>
                  {item.station === 'kitchen' ? 'Dapur' : 'Bar'}
                </span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-orange-600 transition">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-extrabold text-orange-600 text-sm">
                    Rp {item.price.toLocaleString('id-ID')}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItem(item);
                    }}
                    className="flex items-center space-x-1 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold px-2.5 py-1.5 rounded-lg text-xs transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Pilih</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Bottom Cart Bar */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-30 max-w-lg mx-auto px-4 animate-slide-up">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white p-3.5 rounded-2xl shadow-xl flex items-center justify-between transition border border-slate-700"
          >
            <div className="flex items-center space-x-3">
              <div className="relative w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white font-bold">
                <ShoppingBag className="w-5 h-5" />
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center border-2 border-slate-900">
                  {totalCartCount}
                </span>
              </div>
              <div className="text-left">
                <p className="text-xs text-slate-300 font-medium">Keranjang {currentTable.name}</p>
                <p className="text-sm font-extrabold">Rp {totalCartPrice.toLocaleString('id-ID')}</p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 text-xs font-bold text-orange-400 bg-slate-800 px-3 py-1.5 rounded-xl">
              <span>Lihat & Kirim</span>
              <span>→</span>
            </div>
          </button>
        </div>
      )}

      {/* Modals */}
      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onSubmitOrder={handleSubmitOrder}
        tableName={currentTable.name}
      />

      <OrderStatusModal
        order={activeOrder}
        onClose={() => setIsStatusOpen(false)}
      />
    </div>
  );
}
