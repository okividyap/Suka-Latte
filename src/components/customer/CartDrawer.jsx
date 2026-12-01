import React, { useState } from 'react';
import { X, Trash2, Send, AlertCircle, ChefHat, Coffee, ShieldCheck } from 'lucide-react';

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onSubmitOrder,
  tableName
}) {
  const [customerNotes, setCustomerNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const foodItems = items.filter(item => item.station === 'kitchen' || item.category === 'makanan' || item.category === 'snack');
  const drinkItems = items.filter(item => item.station === 'bar' || item.category === 'minuman' || item.category === 'dessert');

  const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      onSubmitOrder(customerNotes);
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-slate-900 text-lg">Daftar Pesanan Meja</h3>
              <span className="bg-orange-100 text-orange-800 text-xs font-extrabold px-2 py-0.5 rounded-full">
                {tableName}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{items.length} jenis menu dipilih</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Banner: Tidak Ada Bayar di Meja */}
        <div className="bg-blue-50 border-y border-blue-200/80 px-4 py-2.5 flex items-start space-x-2.5">
          <ShieldCheck className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-900 leading-relaxed">
            <span className="font-bold">Tanpa Bayar Langsung:</span> Pesanan Anda akan dikirim ke server. Waiter kami akan segera menghampiri meja Anda untuk <b>repeat order</b> sebelum dimasak.
          </div>
        </div>

        {/* Drawer Items Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {items.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p className="text-3xl mb-2">🛒</p>
              <p className="text-sm">Keranjang Anda masih kosong</p>
            </div>
          ) : (
            <>
              {/* Grup Makanan (Dapur) */}
              {foodItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-amber-800 uppercase tracking-wider bg-amber-50 px-2.5 py-1 rounded-lg">
                    <ChefHat className="w-3.5 h-3.5 text-amber-700" />
                    <span>Pesanan Dapur ({foodItems.length} item)</span>
                  </div>
                  {foodItems.map(item => (
                    <CartItemRow
                      key={item.id + JSON.stringify(item.selectedModifiers)}
                      item={item}
                      onUpdateQuantity={onUpdateQuantity}
                      onRemoveItem={onRemoveItem}
                    />
                  ))}
                </div>
              )}

              {/* Grup Minuman (Bar) */}
              {drinkItems.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-2.5 py-1 rounded-lg">
                    <Coffee className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Pesanan Bar Minuman ({drinkItems.length} item)</span>
                  </div>
                  {drinkItems.map(item => (
                    <CartItemRow
                      key={item.id + JSON.stringify(item.selectedModifiers)}
                      item={item}
                      onUpdateQuantity={onUpdateQuantity}
                      onRemoveItem={onRemoveItem}
                    />
                  ))}
                </div>
              )}

              {/* Catatan Keseluruhan */}
              <div className="border-t border-slate-100 pt-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Catatan untuk Waiter
                </label>
                <textarea
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Contoh: Tolong antarkan minuman terlebih dahulu ya kak"
                  rows={2}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer Actions */}
        {items.length > 0 && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Estimasi Total ({items.reduce((a, b) => a + b.quantity, 0)} item)</span>
              <span className="text-lg font-extrabold text-slate-900">
                Rp {subtotal.toLocaleString('id-ID')}
              </span>
            </div>

            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-orange-500/20 text-sm flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Mengirim ke Server...' : 'Kirim Pesanan ke Waiter'}</span>
            </button>
            <p className="text-[11px] text-center text-slate-400">
              *Pembayaran dilakukan nanti di kasir saat selesai makan.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function CartItemRow({ item, onUpdateQuantity, onRemoveItem }) {
  return (
    <div className="flex items-start justify-between p-3 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition">
      <div className="flex-1 mr-3">
        <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
        <p className="text-xs font-semibold text-orange-600 mt-0.5">
          Rp {(item.price * item.quantity).toLocaleString('id-ID')}
        </p>
        {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {Object.values(item.selectedModifiers).map((mod, i) => (
              <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                {mod}
              </span>
            ))}
          </div>
        )}
        {item.notes && (
          <p className="text-[11px] text-slate-500 italic mt-1">"{item.notes}"</p>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <button
          onClick={() => onUpdateQuantity(item, item.quantity - 1)}
          className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold"
        >
          -
        </button>
        <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
        <button
          onClick={() => onUpdateQuantity(item, item.quantity + 1)}
          className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold"
        >
          +
        </button>
        <button
          onClick={() => onRemoveItem(item)}
          className="text-slate-400 hover:text-red-500 ml-1 p-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
