import React, { useState } from 'react';
import { X, Plus, Minus, ShoppingBag, Coffee, ChefHat, Check, Search } from 'lucide-react';
import { useApp, calculateOrderTotals } from '../../context/AppContext';

export default function ManualOrderModal({ targetOrder = null, onClose, onCreatedForImmediatePay = null }) {
  const {
    products,
    categories,
    tables,
    outletConfig,
    currentUser,
    createManualOrder,
    addItemsToOrder
  } = useApp();

  const isAddonMode = !!targetOrder;

  const [orderType, setOrderType] = useState('TAKEAWAY'); // 'TAKEAWAY' | 'DINE_IN'
  const [tableCode, setTableCode] = useState(() => {
    const avail = tables.find(t => t.status === 'AVAILABLE');
    return avail ? avail.table_code : tables[0]?.table_code || 'T01';
  });
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [activeCategory, setActiveCategory] = useState('cat-all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]); // [{ ...product, quantity, notes }]
  const [payImmediately, setPayImmediately] = useState(true);

  const availableProducts = products.filter(p => {
    if (!p.is_available) return false;
    const matchCat = activeCategory === 'cat-all' || p.category_id === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const addToCart = (product) => {
    setCart(prev => {
      const idx = prev.findIndex(i => i.id === product.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { ...product, quantity: 1, notes: '', selectedModifiers: {} }];
    });
  };

  const updateCartQty = (productId, delta) => {
    setCart(prev =>
      prev
        .map(i => (i.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter(i => i.quantity > 0)
    );
  };

  const updateCartNote = (productId, note) => {
    setCart(prev => prev.map(i => (i.id === productId ? { ...i, notes: note } : i)));
  };

  const totals = calculateOrderTotals(cart, outletConfig, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (isAddonMode) {
      addItemsToOrder(targetOrder.id, cart, currentUser?.name);
      onClose();
      return;
    }

    const result = createManualOrder({
      orderType,
      tableCode: orderType === 'DINE_IN' ? tableCode : null,
      customerName,
      cartItems: cart,
      customerNote,
      staffName: currentUser?.name
    });

    onClose();
    if (orderType === 'TAKEAWAY' && payImmediately && onCreatedForImmediatePay && result?.order) {
      onCreatedForImmediatePay(result.order);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/75 backdrop-blur-sm">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-amber-600 px-2 py-0.5 rounded">
              {isAddonMode ? 'Tambah Item (Add-On)' : 'Order Manual POS'}
            </span>
            <h3 className="font-black text-base mt-0.5">
              {isAddonMode
                ? `Tambah Pesanan ke #${targetOrder.order_number} (${targetOrder.table_name})`
                : 'Buat Order Manual / Takeaway (Kasir)'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: 2 Columns */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left: Menu Picker */}
          <div className="md:col-span-7 p-4 overflow-y-auto border-b md:border-b-0 md:border-r border-stone-200 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Cari menu kopi, teh, makanan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                    activeCategory === cat.id
                      ? 'bg-amber-600 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {availableProducts.map(prod => {
                const inCart = cart.find(c => c.id === prod.id);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addToCart(prod)}
                    className={`p-2.5 rounded-xl border text-left transition flex items-center space-x-2.5 ${
                      inCart
                        ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <img
                      src={prod.image_path}
                      alt={prod.name}
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-stone-100"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">{prod.name}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs font-black text-amber-800">
                          Rp {prod.price.toLocaleString('id-ID')}
                        </span>
                        {inCart && (
                          <span className="text-[10px] font-black bg-amber-600 text-white px-1.5 py-0.5 rounded-full">
                            {inCart.quantity}x
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Order Type + Cart Summary */}
          <form onSubmit={handleSubmit} className="md:col-span-5 p-4 flex flex-col bg-stone-50 overflow-y-auto">
            {!isAddonMode && (
              <div className="space-y-2.5 pb-3 border-b border-stone-200 mb-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType('TAKEAWAY')}
                    className={`py-2 px-3 rounded-xl font-bold border transition ${
                      orderType === 'TAKEAWAY'
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-600 border-stone-200'
                    }`}
                  >
                    🛍️ Takeaway
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('DINE_IN')}
                    className={`py-2 px-3 rounded-xl font-bold border transition ${
                      orderType === 'DINE_IN'
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-600 border-stone-200'
                    }`}
                  >
                    🍽️ Dine-In Meja
                  </button>
                </div>

                {orderType === 'TAKEAWAY' ? (
                  <div>
                    <label className="font-bold text-stone-700 block mb-1">Nama Customer (Takeaway):</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Contoh: Kak Andi / Ojol"
                      className="w-full p-2 border border-stone-300 rounded-xl bg-white text-xs font-semibold"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="font-bold text-stone-700 block mb-1">Pilih Meja:</label>
                    <select
                      value={tableCode}
                      onChange={(e) => setTableCode(e.target.value)}
                      className="w-full p-2 border border-stone-300 rounded-xl bg-white text-xs font-bold"
                    >
                      {tables.map(t => (
                        <option key={t.id} value={t.table_code}>
                          {t.display_name} ({t.status === 'AVAILABLE' ? 'Kosong' : 'Terisi'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto space-y-2 mb-3">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-stone-400 text-xs">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p>Klik menu di sebelah kiri untuk menambahkan.</p>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="bg-white p-2.5 rounded-xl border border-stone-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-900 truncate mr-2">{item.name}</span>
                      <div className="flex items-center space-x-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 font-bold"
                        >
                          -
                        </button>
                        <span className="font-bold w-4 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={item.notes}
                      onChange={(e) => updateCartNote(item.id, e.target.value)}
                      placeholder="Catatan item (less sugar / pedas / pisah es)..."
                      className="w-full px-2 py-1 text-[11px] bg-stone-50 border border-stone-200 rounded-lg"
                    />
                  </div>
                ))
              )}
            </div>

            {!isAddonMode && orderType === 'TAKEAWAY' && (
              <label className="flex items-center space-x-2 text-xs text-stone-700 font-semibold mb-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={payImmediately}
                  onChange={(e) => setPayImmediately(e.target.checked)}
                  className="accent-amber-600"
                />
                <span>Langsung buka pembayaran (Cash / QRIS / EDC BRI) di kasir</span>
              </label>
            )}

            {/* Totals + Submit */}
            <div className="pt-3 border-t border-stone-200 space-y-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-mono">Rp {totals.subtotal.toLocaleString('id-ID')}</span>
              </div>
              {totals.service_charge_total > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Service Charge</span>
                  <span className="font-mono">Rp {totals.service_charge_total.toLocaleString('id-ID')}</span>
                </div>
              )}
              {totals.tax_total > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>PB1 ({Math.round((outletConfig.taxRate || 0) * 100)}%)</span>
                  <span className="font-mono">Rp {totals.tax_total.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between font-black text-sm text-stone-900 pt-1 border-t border-stone-200">
                <span>Total {isAddonMode ? 'Tambahan' : ''}</span>
                <span className="text-amber-800">Rp {totals.grand_total.toLocaleString('id-ID')}</span>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black py-3 rounded-xl text-xs shadow-lg transition"
              >
                {isAddonMode
                  ? 'Tambahkan & Cetak Tiket [ADD-ON] ke Bar/Kitchen'
                  : 'Buat Order & Kirim Tiket ke Bar/Kitchen'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
