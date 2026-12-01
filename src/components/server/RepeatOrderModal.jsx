import React, { useState } from 'react';
import { X, Check, ChefHat, Coffee, AlertCircle, Plus, Minus, Trash2, Printer } from 'lucide-react';

export default function RepeatOrderModal({ order, onClose, onConfirm }) {
  if (!order) return null;

  // Local state for editing items during repeat order
  const [items, setItems] = useState(order.items);
  const [checkedItems, setCheckedItems] = useState({});
  const [waiterName, setWaiterName] = useState('Dimas (Waiter)');

  const foodItems = items.filter(i => i.station === 'kitchen' || i.category === 'makanan' || i.category === 'snack');
  const drinkItems = items.filter(i => i.station === 'bar' || i.category === 'minuman' || i.category === 'dessert');

  const toggleCheck = (idx) => {
    setCheckedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const updateQuantity = (index, delta) => {
    setItems(prev => {
      const copy = [...prev];
      const newQty = copy[index].quantity + delta;
      if (newQty <= 0) {
        copy.splice(index, 1);
      } else {
        copy[index] = { ...copy[index], quantity: newQty };
      }
      return copy;
    });
  };

  const handleFinishConfirm = () => {
    onConfirm(order.id, waiterName, items);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-blue-700 to-indigo-700 text-white">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                Prosedur Verifikasi
              </span>
              <span className="text-xs text-blue-200">Order #{order.id.slice(-5)}</span>
            </div>
            <h3 className="text-lg font-black mt-0.5">Repeat Order di {order.tableName}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SOP Instruction Banner */}
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-start space-x-2 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p>
            Bacakan kembali pesanan kepada tamu meja untuk mencegah salah input/salah pencet. Centang item yang sudah diverifikasi.
          </p>
        </div>

        {/* Body Items List */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Waiter Name Input */}
          <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <label className="text-xs font-bold text-slate-700 whitespace-nowrap">Nama Waiter:</label>
            <input
              type="text"
              value={waiterName}
              onChange={(e) => setWaiterName(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white flex-1 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Dapur Section */}
          {foodItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center space-x-1.5 text-xs font-extrabold text-amber-800 uppercase tracking-wider">
                <ChefHat className="w-4 h-4 text-amber-600" />
                <span>Makanan (Target: Printer LAN Dapur)</span>
              </div>
              {items.map((item, idx) => {
                if (item.station !== 'kitchen' && item.category !== 'makanan' && item.category !== 'snack') return null;
                const isChecked = !!checkedItems[idx];
                return (
                  <div
                    key={idx}
                    className={`flex items-start justify-between p-3 rounded-xl border transition ${
                      isChecked ? 'bg-emerald-50/60 border-emerald-300' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start space-x-3 flex-1 cursor-pointer" onClick={() => toggleCheck(idx)}>
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border mt-0.5 transition ${
                        isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className={`text-xs font-bold ${isChecked ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                          {item.quantity}x {item.name}
                        </p>
                        {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {Object.values(item.selectedModifiers).map((v, i) => (
                              <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                        {item.notes && (
                          <p className="text-[11px] text-amber-700 italic font-medium mt-1">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 ml-2">
                      <button
                        onClick={() => updateQuantity(idx, -1)}
                        className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(idx, 1)}
                        className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bar Section */}
          {drinkItems.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center space-x-1.5 text-xs font-extrabold text-emerald-800 uppercase tracking-wider">
                <Coffee className="w-4 h-4 text-emerald-600" />
                <span>Minuman (Target: Printer Bluetooth Bar)</span>
              </div>
              {items.map((item, idx) => {
                if (item.station !== 'bar' && item.category !== 'minuman' && item.category !== 'dessert') return null;
                const isChecked = !!checkedItems[idx];
                return (
                  <div
                    key={idx}
                    className={`flex items-start justify-between p-3 rounded-xl border transition ${
                      isChecked ? 'bg-emerald-50/60 border-emerald-300' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start space-x-3 flex-1 cursor-pointer" onClick={() => toggleCheck(idx)}>
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border mt-0.5 transition ${
                        isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className={`text-xs font-bold ${isChecked ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                          {item.quantity}x {item.name}
                        </p>
                        {item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {Object.values(item.selectedModifiers).map((v, i) => (
                              <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                        {item.notes && (
                          <p className="text-[11px] text-amber-700 italic font-medium mt-1">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 ml-2">
                      <button
                        onClick={() => updateQuantity(idx, -1)}
                        className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(idx, 1)}
                        className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition"
          >
            Batal
          </button>

          <button
            onClick={handleFinishConfirm}
            className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold py-2.5 px-4 rounded-xl shadow-lg shadow-emerald-600/20 text-xs flex items-center justify-center space-x-2 transition"
          >
            <Printer className="w-4 h-4" />
            <span>Konfirmasi & Cetak Terpisah ke Dapur & Bar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
