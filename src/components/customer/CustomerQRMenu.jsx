import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp, calculateOrderTotals } from '../../context/AppContext';
import { Search, ShoppingBag, Plus, Minus, X, Check, Coffee, AlertCircle, Bell, Clock, ChevronRight } from 'lucide-react';
import CustomerOrderStatus from './CustomerOrderStatus';

export default function CustomerQRMenu() {
  const { tableCode = 'T05' } = useParams();
  const navigate = useNavigate();
  const {
    products,
    categories,
    modifierGroups,
    tables,
    orders,
    outletConfig,
    submitCustomerOrder
  } = useApp();

  const [activeCategory, setActiveCategory] = useState('cat-all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');
  const [callStaffNotice, setCallStaffNotice] = useState(false);

  // Validate table
  const currentTable = tables.find(t => t.table_code === tableCode) || tables[0];

  // Active order for this table if any
  const activeOrder = orders.find(o =>
    o.table_code === tableCode &&
    o.order_status !== 'COMPLETED' &&
    o.order_status !== 'CANCELLED'
  );

  const filteredProducts = products.filter(p => {
    const matchesCategory = activeCategory === 'cat-all' || p.category_id === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (productWithOptions) => {
    setCartItems(prev => {
      const existingIndex = prev.findIndex(item =>
        item.id === productWithOptions.id &&
        JSON.stringify(item.selectedModifiers) === JSON.stringify(productWithOptions.selectedModifiers) &&
        item.notes === productWithOptions.notes
      );

      if (existingIndex > -1) {
        const copy = [...prev];
        copy[existingIndex].quantity += productWithOptions.quantity;
        return copy;
      }
      return [...prev, productWithOptions];
    });
    setSelectedProduct(null);
  };

  const updateCartQuantity = (index, delta) => {
    setCartItems(prev => {
      const copy = [...prev];
      const newQty = copy[index].quantity + delta;
      if (newQty <= 0) {
        copy.splice(index, 1);
      } else {
        copy[index].quantity = newQty;
      }
      return copy;
    });
  };

  const handleSubmit = () => {
    if (cartItems.length === 0 || isSubmitting) return;
    setIsSubmitting(true);

    setTimeout(() => {
      submitCustomerOrder(tableCode, cartItems, customerNotes);
      setCartItems([]);
      setCustomerNotes('');
      setIsSubmitting(false);
      setIsCartOpen(false);
    }, 450);
  };

  const handleCallStaff = () => {
    setCallStaffNotice(true);
    setTimeout(() => setCallStaffNotice(false), 4000);
  };

  const cartTotalCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);
  const cartSubtotal = cartItems.reduce((acc, i) => {
    let itemPrice = i.price;
    if (i.selectedModifiers) {
      Object.values(i.selectedModifiers).forEach(mod => {
        if (mod.price_delta) itemPrice += mod.price_delta;
      });
    }
    return acc + (itemPrice * i.quantity);
  }, 0);

  return (
    <div className="min-h-screen bg-stone-100 pb-32">
      {/* Top Coffee Shop Header — Khusus Customer QR Menu (Tanpa Navbar Server) */}
      <div className="bg-stone-900 text-stone-100 shadow-md border-b border-stone-800 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white shadow">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-amber-400 tracking-wide uppercase">
                  {outletConfig.name}
                </p>
                <h1 className="text-lg font-black text-white tracking-tight flex items-center space-x-2">
                  <span>{currentTable.display_name}</span>
                  <span className="text-[11px] font-medium text-stone-400">• {currentTable.section}</span>
                </h1>
              </div>
            </div>

            <span className="text-[10px] font-black uppercase tracking-wider bg-amber-600/20 text-amber-300 px-2.5 py-1 rounded-lg border border-amber-600/40">
              Menu QR
            </span>
          </div>

          {/* Active Order Banner if order already in progress */}
          {activeOrder && (
            <div className="mt-3 p-3 bg-stone-800/90 rounded-2xl border border-stone-700 flex items-center justify-between animate-fade-in">
              <div className="flex items-center space-x-2.5">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <div>
                  <p className="text-xs font-bold text-white">Order #{activeOrder.order_number}</p>
                  <p className="text-[11px] text-amber-300">
                    Status: {activeOrder.order_status.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-extrabold text-stone-300 bg-stone-700 px-2.5 py-1 rounded-lg">
                Lihat di bawah
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Container (Responsive Mobile + Tablet Landscape) */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 space-y-4">
        {/* Search & Help Buttons */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Cari kopi, non-coffee, snack..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-stone-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
            />
          </div>

          <button
            onClick={handleCallStaff}
            className="flex items-center space-x-1.5 px-3 py-2.5 bg-stone-900 text-amber-400 border border-stone-700 rounded-xl text-xs font-bold hover:bg-stone-800 transition whitespace-nowrap shadow-sm"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Panggil Staf</span>
          </button>
        </div>

        {/* Panggil Staf Notification Toast */}
        {callStaffNotice && (
          <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl text-xs text-amber-900 flex items-center space-x-2 animate-slide-up shadow-sm">
            <Check className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Staf layanan kami telah diberitahu dan segera menuju meja Anda.</span>
          </div>
        )}

        {/* Category Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categories.map(cat => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  isSelected
                    ? 'bg-amber-600 text-white shadow-md'
                    : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {filteredProducts.map(product => (
            <div
              key={product.id}
              onClick={() => product.is_available && setSelectedProduct(product)}
              className={`bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-sm hover:shadow transition flex flex-col ${
                product.is_available ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="relative h-40 bg-stone-100 overflow-hidden">
                <img
                  src={product.image_path}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <span className={`absolute top-2.5 left-2.5 text-[10px] font-extrabold px-2 py-0.5 rounded shadow ${
                  product.station_id === 'BAR' ? 'bg-amber-700 text-white' : 'bg-orange-700 text-white'
                }`}>
                  {product.station_id === 'BAR' ? 'Minuman' : 'Makanan'}
                </span>

                {!product.is_available && (
                  <div className="absolute inset-0 bg-stone-900/70 backdrop-blur-xs flex items-center justify-center">
                    <span className="bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                      Sold Out
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-stone-900 text-sm">{product.name}</h3>
                  <p className="text-xs text-stone-500 line-clamp-2 mt-1 leading-relaxed">
                    {product.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-stone-100 flex items-center justify-between">
                  <span className="font-black text-amber-700 text-sm">
                    Rp {product.price.toLocaleString('id-ID')}
                  </span>
                  {product.is_available ? (
                    <button
                      type="button"
                      className="bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Pilih</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-stone-400">Habis</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Existing Order Tracking Card */}
        {activeOrder && (
          <div className="pt-4">
            <CustomerOrderStatus order={activeOrder} />
          </div>
        )}
      </div>

      {/* Floating Bottom Cart Bar */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-30 max-w-lg mx-auto px-4 animate-slide-up">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between border border-stone-700"
          >
            <div className="flex items-center space-x-3">
              <div className="relative w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white">
                <ShoppingBag className="w-5 h-5" />
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                  {cartTotalCount}
                </span>
              </div>
              <div className="text-left">
                <p className="text-xs text-stone-300">Keranjang {currentTable.display_name}</p>
                <p className="text-sm font-black text-white">Rp {cartSubtotal.toLocaleString('id-ID')}</p>
              </div>
            </div>

            <div className="flex items-center space-x-1 text-xs font-bold text-amber-400 bg-stone-800 px-3 py-1.5 rounded-xl">
              <span>Review Order</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Product Customization Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          modifierGroups={modifierGroups}
          onClose={() => setSelectedProduct(null)}
          onAdd={handleAddToCart}
        />
      )}

      {/* Cart Drawer */}
      {isCartOpen && (
        <CustomerCartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cartItems}
          onUpdateQuantity={updateCartQuantity}
          customerNotes={customerNotes}
          setCustomerNotes={setCustomerNotes}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          tableName={currentTable.display_name}
          outletConfig={outletConfig}
          hasActiveOrder={!!activeOrder}
        />
      )}
    </div>
  );
}

// Product Modifier Selection Modal
function ProductDetailModal({ product, modifierGroups, onClose, onAdd }) {
  const [quantity, setQuantity] = useState(1);
  const [selectedModifiers, setSelectedModifiers] = useState(() => {
    const initial = {};
    if (product.modifier_group_ids) {
      product.modifier_group_ids.forEach(grpId => {
        const group = Object.values(modifierGroups).find(g => g.id === grpId);
        if (group && group.options && group.options.length > 0) {
          initial[grpId] = group.options[0]; // default to first option
        }
      });
    }
    return initial;
  });
  const [notes, setNotes] = useState('');

  const handleSelectOption = (groupId, option) => {
    setSelectedModifiers(prev => ({ ...prev, [groupId]: option }));
  };

  let unitPrice = product.price;
  Object.values(selectedModifiers).forEach(mod => {
    if (mod.price_delta) unitPrice += mod.price_delta;
  });
  const totalPrice = unitPrice * quantity;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Image Header */}
        <div className="relative h-44 bg-stone-100 flex-shrink-0">
          <img src={product.image_path} alt={product.name} className="w-full h-full object-cover" />
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-stone-900/60 text-white flex items-center justify-center hover:bg-stone-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="absolute bottom-3 left-3 bg-stone-900/80 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg backdrop-blur-xs">
            {product.station_id === 'BAR' ? '☕ Minuman' : '🍽️ Makanan'}
          </span>
        </div>

        {/* Modifiers List */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div>
            <h3 className="text-lg font-black text-stone-900">{product.name}</h3>
            <p className="text-xs text-stone-500 mt-0.5">{product.description}</p>
            <p className="text-base font-black text-amber-700 mt-2">
              Rp {product.price.toLocaleString('id-ID')}
            </p>
          </div>

          {product.modifier_group_ids && product.modifier_group_ids.map(grpId => {
            const group = Object.values(modifierGroups).find(g => g.id === grpId);
            if (!group) return null;

            return (
              <div key={grpId} className="border-t border-stone-100 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                    {group.name}
                  </label>
                  {group.is_required && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                      Wajib
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {group.options.map(opt => {
                    const isSelected = selectedModifiers[grpId]?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(grpId, opt)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition text-left ${
                          isSelected
                            ? 'border-amber-600 bg-amber-50/80 text-amber-950 font-bold ring-1 ring-amber-600'
                            : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <span>{opt.name}</span>
                        <div className="flex items-center space-x-1">
                          {opt.price_delta > 0 && (
                            <span className="text-[10px] font-semibold text-amber-700">
                              +Rp {opt.price_delta.toLocaleString('id-ID')}
                            </span>
                          )}
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-600" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Notes */}
          <div className="border-t border-stone-100 pt-3">
            <label className="text-xs font-bold text-stone-800 uppercase tracking-wider block mb-1">
              Catatan Khusus (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Pisahkan saus sambal, jangan pakai sedotan plastik"
              className="w-full px-3 py-2 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between space-x-3">
          <div className="flex items-center space-x-2 bg-white border border-stone-200 rounded-xl px-2 py-1">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="p-1 rounded text-stone-600 hover:bg-stone-100"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center font-bold text-xs">{quantity}</span>
            <button
              onClick={() => setQuantity(quantity + 1)}
              className="p-1 rounded text-stone-600 hover:bg-stone-100"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => onAdd({ ...product, quantity, selectedModifiers, notes })}
            className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-between shadow transition"
          >
            <span>Tambah ke Keranjang</span>
            <span>Rp {totalPrice.toLocaleString('id-ID')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// Cart Drawer
function CustomerCartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  customerNotes,
  setCustomerNotes,
  onSubmit,
  isSubmitting,
  tableName,
  outletConfig,
  hasActiveOrder
}) {
  const normalizedItems = items.map(i => {
    let unitPrice = i.price;
    if (i.selectedModifiers) {
      Object.values(i.selectedModifiers).forEach(mod => {
        if (mod.price_delta) unitPrice += mod.price_delta;
      });
    }
    return { ...i, unit_price: unitPrice };
  });

  const totals = calculateOrderTotals(normalizedItems, outletConfig, 0);
  const subtotal = totals.subtotal;
  const serviceCharge = totals.service_charge_total;
  const tax = totals.tax_total;
  const grandTotal = totals.grand_total;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div>
            <h3 className="font-bold text-stone-900 text-sm">Pesanan Meja {tableName}</h3>
            <p className="text-[11px] text-stone-500">{items.length} item dipilih</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-200 hover:bg-stone-300 flex items-center justify-center text-stone-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notice of Repeat Order and Cash at Cashier */}
        <div className="bg-amber-50/90 border-b border-amber-200 p-3 flex items-start space-x-2 text-xs text-amber-950">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold">Alur Operasional:</span> Pesanan tidak langsung dimasak. Staf kami akan mendatangi meja Anda untuk <b>repeat order</b>. Pembayaran dilakukan di kasir (<b>Cash, QRIS, atau EDC BRI</b>) setelah selesai makan.
          </div>
        </div>

        {/* Items List */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {items.map((item, idx) => (
            <div key={idx} className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex justify-between items-start">
              <div className="flex-1 mr-3">
                <p className="text-xs font-bold text-stone-900">{item.name}</p>
                <p className="text-xs font-semibold text-amber-800 mt-0.5">
                  Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                </p>
                {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Object.values(item.selectedModifiers).map((m, i) => (
                      <span key={i} className="text-[10px] bg-white border border-stone-200 text-stone-600 px-1.5 py-0.5 rounded font-medium">
                        {m.name}
                      </span>
                    ))}
                  </div>
                )}
                {item.notes && (
                  <p className="text-[11px] text-stone-500 italic mt-1 font-medium">
                    "{item.notes}"
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-1.5">
                <button
                  onClick={() => onUpdateQuantity(idx, -1)}
                  className="w-6 h-6 rounded bg-white border border-stone-300 flex items-center justify-center text-xs font-bold"
                >
                  -
                </button>
                <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                <button
                  onClick={() => onUpdateQuantity(idx, 1)}
                  className="w-6 h-6 rounded bg-white border border-stone-300 flex items-center justify-center text-xs font-bold"
                >
                  +
                </button>
              </div>
            </div>
          ))}

          {/* Notes for Server */}
          <div className="pt-2">
            <label className="text-xs font-bold text-stone-700 block mb-1">
              Catatan untuk Staf Layanan:
            </label>
            <textarea
              rows={2}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Contoh: Tolong antarkan minuman duluan sebelum makanan"
              className="w-full text-xs p-2.5 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>
        </div>

        {/* Footer Summary */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-2.5">
          <div className="space-y-1 text-xs text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>Rp {subtotal.toLocaleString('id-ID')}</span>
            </div>
            {serviceCharge > 0 && (
              <div className="flex justify-between">
                <span>Service Charge ({Math.round((outletConfig.serviceChargeRate || 0) * 100)}%)</span>
                <span>Rp {serviceCharge.toLocaleString('id-ID')}</span>
              </div>
            )}
            {tax > 0 && (
              <div className="flex justify-between">
                <span>PB1 Restoran ({Math.round((outletConfig.taxRate || 0) * 100)}%)</span>
                <span>Rp {tax.toLocaleString('id-ID')}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-stone-900 pt-1 border-t border-stone-200">
              <span>Estimasi {hasActiveOrder ? 'Tambahan' : 'Grand Total'}</span>
              <span className="text-amber-800">Rp {grandTotal.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <button
            onClick={onSubmit}
            disabled={isSubmitting}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg disabled:opacity-50 transition"
          >
            <span>
              {isSubmitting
                ? 'Mengirim Pesanan...'
                : hasActiveOrder
                ? 'Kirim Tambahan Pesanan (Add-On ke Meja)'
                : 'Kirim Pesanan ke Staf (Tanpa Bayar)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
