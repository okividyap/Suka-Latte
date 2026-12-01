import React, { useState } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';

export default function ItemDetailModal({ item, onClose, onAddToCart }) {
  if (!item) return null;

  const [quantity, setQuantity] = useState(1);
  const [selectedModifiers, setSelectedModifiers] = useState(() => {
    const initial = {};
    if (item.modifiers) {
      Object.entries(item.modifiers).forEach(([key, options]) => {
        if (Array.isArray(options) && options.length > 0) {
          initial[key] = options[0]; // default to first option
        }
      });
    }
    return initial;
  });
  const [notes, setNotes] = useState('');

  const handleModifierChange = (key, value) => {
    setSelectedModifiers(prev => ({ ...prev, [key]: value }));
  };

  const handleAdd = () => {
    onAddToCart({
      ...item,
      quantity,
      selectedModifiers,
      notes: notes.trim()
    });
    onClose();
  };

  const totalPrice = item.price * quantity;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header Image */}
        <div className="relative h-48 w-full bg-slate-100 flex-shrink-0">
          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-3">
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-md ${
              item.station === 'kitchen' ? 'bg-amber-600' : 'bg-emerald-600'
            }`}>
              {item.station === 'kitchen' ? '👨‍🍳 Dapur (Kitchen)' : '🍹 Bar Minuman'}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          <div>
            <h3 className="text-xl font-bold text-slate-900">{item.name}</h3>
            <p className="text-sm text-slate-500 mt-1">{item.description}</p>
            <p className="text-lg font-extrabold text-orange-600 mt-2">
              Rp {item.price.toLocaleString('id-ID')}
            </p>
          </div>

          {/* Modifiers / Varian */}
          {item.modifiers && Object.entries(item.modifiers).map(([key, options]) => {
            if (!Array.isArray(options)) return null;

            const labelMap = {
              spiciness: 'Tingkat Kepedasan',
              eggType: 'Pilihan Telur',
              sugar: 'Tingkat Kemanisan (Gula)',
              ice: 'Tingkat Es',
              serving: 'Suhu Penyajian',
              sambal: 'Pilihan Sambal',
              dip: 'Pilihan Saus',
              milk: 'Pilihan Susu'
            };

            return (
              <div key={key} className="space-y-2 border-t border-slate-100 pt-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {labelMap[key] || key}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {options.map((opt) => {
                    const isSelected = selectedModifiers[key] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleModifierChange(key, opt)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition text-left ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50/80 text-orange-900 font-semibold ring-1 ring-orange-500'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{opt}</span>
                        {isSelected && <Check className="w-4 h-4 text-orange-600 flex-shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Catatan Khusus */}
          <div className="border-t border-slate-100 pt-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
              Catatan untuk Dapur / Bar (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: jangan pakai daun bawang, pisahkan kuah"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between space-x-4">
          <div className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl px-2 py-1 shadow-sm">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center font-bold text-slate-800 text-sm">{quantity}</span>
            <button
              onClick={() => setQuantity(quantity + 1)}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleAdd}
            className="flex-1 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold py-2.5 px-4 rounded-xl shadow-md shadow-orange-500/20 text-sm flex items-center justify-between transition"
          >
            <span>Tambah ke Pesanan</span>
            <span>Rp {totalPrice.toLocaleString('id-ID')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
