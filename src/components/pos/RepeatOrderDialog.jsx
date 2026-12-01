import React, { useState } from 'react';
import { X, Check, ChefHat, Coffee, AlertCircle, Plus, Minus, Printer, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function RepeatOrderDialog({ order, onClose }) {
  const { confirmOrder, requestRevision, currentUser } = useApp();

  const [items, setItems] = useState(order ? order.items : []);
  const [checkedMap, setCheckedMap] = useState({});
  const [staffName, setStaffName] = useState(currentUser?.name || 'Staf Layanan');
  const [revisionNote, setRevisionNote] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!order) return null;

  const toggleCheck = (idx) => {
    setCheckedMap(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const updateQuantity = (idx, delta) => {
    setItems(prev => {
      const copy = [...prev];
      const newQty = copy[idx].quantity + delta;
      if (newQty <= 0) {
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...copy[idx], quantity: newQty };
      }
      return copy;
    });
  };

  const handleConfirm = () => {
    try {
      // Optimistic concurrency version check as required in PRD Section 4.2
      confirmOrder(order.id, staffName, order.version, isEditing ? items : null);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat konfirmasi pesanan.');
    }
  };

  const handleRequestRevision = () => {
    if (!revisionNote) {
      setErrorMsg('Mohon isi catatan revisi.');
      return;
    }
    requestRevision(order.id, staffName, revisionNote);
    onClose();
  };

  const barItems = items.filter(i => i.station_id === 'BAR');
  const kitchenItems = items.filter(i => i.station_id === 'KITCHEN');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-stone-900 text-white">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-600 px-2 py-0.5 rounded text-white">
                SOP Repeat Order Meja
              </span>
              <span className="text-xs text-stone-300">Order #{order.order_number} (v{order.version})</span>
            </div>
            <h3 className="text-lg font-black mt-0.5">{order.table_name} ({order.table_code})</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SOP Instruction Banner */}
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-start space-x-2 text-xs text-amber-950">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p>
            <b>Wajib:</b> Bacakan kembali seluruh item, modifier, catatan khusus, dan total harga ke customer. Centang item yang telah disetujui.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border-b border-red-200 text-xs text-red-700 font-bold">
            {errorMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Staf Name input */}
          <div className="flex items-center justify-between bg-stone-50 p-3 rounded-xl border border-stone-200 text-xs">
            <div className="flex items-center space-x-2 text-stone-700 font-bold">
              <UserCheck className="w-4 h-4 text-amber-700" />
              <span>Staf yang Melakukan Repeat Order:</span>
            </div>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white font-bold text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-600"
            />
          </div>

          {/* Bar Items Section */}
          {barItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-black text-amber-900 uppercase tracking-wider bg-amber-50/80 px-3 py-1.5 rounded-lg border border-amber-200">
                <span className="flex items-center space-x-1.5">
                  <Coffee className="w-4 h-4 text-amber-700" />
                  <span>Stasiun Bar ({barItems.reduce((a, b) => a + b.quantity, 0)} Minuman)</span>
                </span>
                <span className="text-[10px] text-amber-800 font-bold">Auto-Print ke Printer Bar</span>
              </div>

              {items.map((item, idx) => {
                if (item.station_id !== 'BAR') return null;
                const isChecked = !!checkedMap[idx];
                return (
                  <div
                    key={idx}
                    className={`flex items-start justify-between p-3 rounded-xl border transition ${
                      isChecked ? 'bg-emerald-50/70 border-emerald-300' : 'bg-white border-stone-200'
                    }`}
                  >
                    <div
                      className="flex items-start space-x-3 flex-1 cursor-pointer select-none"
                      onClick={() => toggleCheck(idx)}
                    >
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border mt-0.5 transition ${
                        isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-stone-300 bg-white'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className={`text-xs font-bold ${isChecked ? 'line-through text-stone-500' : 'text-stone-900'}`}>
                          {item.quantity}x {item.product_name}
                        </p>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.modifiers.map((m, i) => (
                              <span key={i} className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-medium">
                                {m.option_name}
                              </span>
                            ))}
                          </div>
                        )}
                        {item.item_note && (
                          <p className="text-[11px] text-amber-800 italic mt-1 font-semibold">
                            Note: "{item.item_note}"
                          </p>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="flex items-center space-x-1 ml-2">
                        <button
                          onClick={() => updateQuantity(idx, -1)}
                          className="w-6 h-6 rounded bg-stone-100 border border-stone-200 flex items-center justify-center text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(idx, 1)}
                          className="w-6 h-6 rounded bg-stone-100 border border-stone-200 flex items-center justify-center text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Kitchen Items Section */}
          {kitchenItems.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-black text-orange-950 uppercase tracking-wider bg-orange-50/80 px-3 py-1.5 rounded-lg border border-orange-200">
                <span className="flex items-center space-x-1.5">
                  <ChefHat className="w-4 h-4 text-orange-700" />
                  <span>Stasiun Kitchen ({kitchenItems.reduce((a, b) => a + b.quantity, 0)} Makanan)</span>
                </span>
                <span className="text-[10px] text-orange-800 font-bold">Auto-Print ke Printer Kitchen</span>
              </div>

              {items.map((item, idx) => {
                if (item.station_id !== 'KITCHEN') return null;
                const isChecked = !!checkedMap[idx];
                return (
                  <div
                    key={idx}
                    className={`flex items-start justify-between p-3 rounded-xl border transition ${
                      isChecked ? 'bg-emerald-50/70 border-emerald-300' : 'bg-white border-stone-200'
                    }`}
                  >
                    <div
                      className="flex items-start space-x-3 flex-1 cursor-pointer select-none"
                      onClick={() => toggleCheck(idx)}
                    >
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border mt-0.5 transition ${
                        isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-stone-300 bg-white'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className={`text-xs font-bold ${isChecked ? 'line-through text-stone-500' : 'text-stone-900'}`}>
                          {item.quantity}x {item.product_name}
                        </p>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.modifiers.map((m, i) => (
                              <span key={i} className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-medium">
                                {m.option_name}
                              </span>
                            ))}
                          </div>
                        )}
                        {item.item_note && (
                          <p className="text-[11px] text-orange-800 italic mt-1 font-semibold">
                            Note: "{item.item_note}"
                          </p>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="flex items-center space-x-1 ml-2">
                        <button
                          onClick={() => updateQuantity(idx, -1)}
                          className="w-6 h-6 rounded bg-stone-100 border border-stone-200 flex items-center justify-center text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(idx, 1)}
                          className="w-6 h-6 rounded bg-stone-100 border border-stone-200 flex items-center justify-center text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Toggle Edit Button */}
          <div className="pt-2 flex items-center justify-between border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 underline"
            >
              {isEditing ? '✓ Selesai Edit Item' : '✏️ Edit Pesanan (Jika Ada Perubahan di Meja)'}
            </button>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-2">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleConfirm}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md transition"
            >
              <Printer className="w-4 h-4" />
              <span>Konfirmasi — Sudah Benar &amp; Kirim ke Stasiun</span>
            </button>

            <button
              onClick={() => {
                const note = prompt('Masukkan alasan permintaan revisi untuk meja ini:');
                if (note) requestRevision(order.id, staffName, note);
                onClose();
              }}
              className="bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold py-3 px-3 rounded-xl text-xs whitespace-nowrap transition"
            >
              Minta Revisi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
