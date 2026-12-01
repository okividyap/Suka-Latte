import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { inventoryService } from '../../services/inventoryService';
import { Package, AlertTriangle, Plus, SlidersHorizontal, ArrowUpCircle, X } from 'lucide-react';
import { RECIPES } from '../../data/seedData';

export default function InventoryManagement() {
  const {
    inventoryItems,
    products,
    currentUser,
    addInventoryItem,
    restockInventoryItem,
    adjustInventoryItem
  } = useApp();

  const [items, setItems] = useState(inventoryItems);
  const [movements, setMovements] = useState(() => inventoryService.movements);
  const [activeTab, setActiveTab] = useState('items'); // 'items' | 'recipes' | 'movements'

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItemForm, setNewItemForm] = useState({
    name: '',
    unit: 'gram',
    stock_quantity: '1000',
    minimum_stock: '300'
  });

  const [selectedItemForRestock, setSelectedItemForRestock] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockReason, setRestockReason] = useState('Pembelian / barang masuk dari supplier');

  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState(null);
  const [newQty, setNewQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('Stock opname harian');

  useEffect(() => {
    setItems([...inventoryService.items]);
    setMovements([...inventoryService.movements]);
  }, [inventoryItems]);

  const lowStockItems = items.filter(i => i.stock_quantity <= i.minimum_stock);

  const handleAddNewItem = (e) => {
    e.preventDefault();
    if (!newItemForm.name.trim()) return;
    addInventoryItem(newItemForm, currentUser?.name);
    setIsAddModalOpen(false);
    setNewItemForm({ name: '', unit: 'gram', stock_quantity: '1000', minimum_stock: '300' });
  };

  const handleRestock = (e) => {
    e.preventDefault();
    if (!selectedItemForRestock || !restockQty || Number(restockQty) <= 0) return;
    restockInventoryItem(selectedItemForRestock.id, Number(restockQty), restockReason, currentUser?.name);
    setSelectedItemForRestock(null);
    setRestockQty('');
  };

  const handleAdjust = (e) => {
    e.preventDefault();
    if (!selectedItemForAdjust || newQty === '') return;
    adjustInventoryItem(selectedItemForAdjust.id, parseFloat(newQty), adjustReason, currentUser?.name);
    setSelectedItemForAdjust(null);
    setNewQty('');
  };

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              Sistem Inventori &amp; Bahan Baku
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              BOM Otomatis
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Kelola bahan baku, catat restok barang masuk, stock opname, dan pantau pemotongan stok otomatis per pesanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lowStockItems.length > 0 && (
            <div className="px-3 py-2 bg-red-50 border border-red-200 text-red-900 rounded-xl text-xs font-bold flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{lowStockItems.length} Bahan Menipis!</span>
            </div>
          )}

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow-md transition"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Bahan Baku</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
        <button
          onClick={() => setActiveTab('items')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'items'
              ? 'bg-stone-900 text-white shadow'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
          }`}
        >
          Daftar Stok Bahan Baku ({items.length})
        </button>

        <button
          onClick={() => setActiveTab('recipes')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'recipes'
              ? 'bg-stone-900 text-white shadow'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
          }`}
        >
          Resep Produk / BOM ({RECIPES.length})
        </button>

        <button
          onClick={() => setActiveTab('movements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'movements'
              ? 'bg-stone-900 text-white shadow'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
          }`}
        >
          Riwayat Pergerakan Stok ({movements.length})
        </button>
      </div>

      {/* Tab 1: Items List */}
      {activeTab === 'items' && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Nama Bahan Baku</th>
                  <th className="p-3.5">Stok Saat Ini</th>
                  <th className="p-3.5">Stok Minimum</th>
                  <th className="p-3.5">Satuan</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map(item => {
                  const isLow = item.stock_quantity <= item.minimum_stock;
                  return (
                    <tr key={item.id} className="hover:bg-stone-50 transition">
                      <td className="p-3.5 font-bold text-stone-900 flex items-center space-x-2">
                        <Package className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span>{item.name}</span>
                      </td>
                      <td className="p-3.5 font-mono font-black text-sm text-stone-800">
                        {item.stock_quantity.toLocaleString('id-ID')}
                      </td>
                      <td className="p-3.5 font-mono text-stone-500">
                        {item.minimum_stock.toLocaleString('id-ID')}
                      </td>
                      <td className="p-3.5 text-stone-600 font-medium">{item.unit}</td>
                      <td className="p-3.5">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          isLow
                            ? 'bg-red-100 text-red-900 border border-red-300'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}>
                          {isLow ? 'Hampir Habis' : 'Aman'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => {
                            setSelectedItemForRestock(item);
                            setRestockQty('500');
                          }}
                          className="inline-flex items-center space-x-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1.5 rounded-lg text-xs transition"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          <span>Restok (+)</span>
                        </button>
                        <button
                          onClick={() => {
                            setSelectedItemForAdjust(item);
                            setNewQty(item.stock_quantity.toString());
                          }}
                          className="inline-flex items-center space-x-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-2.5 py-1.5 rounded-lg text-xs transition"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Opname</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: BOM Recipes */}
      {activeTab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(product => {
            const productRecipes = RECIPES.filter(r => r.product_id === product.id);
            if (productRecipes.length === 0) return null;

            return (
              <div key={product.id} className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <h4 className="font-bold text-stone-900 text-xs">{product.name}</h4>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    product.station_id === 'BAR' ? 'bg-amber-100 text-amber-900' : 'bg-orange-100 text-orange-900'
                  }`}>
                    {product.station_id}
                  </span>
                </div>
                <div className="space-y-1">
                  {productRecipes.map((r, i) => {
                    const inv = items.find(item => item.id === r.inventory_item_id);
                    return (
                      <div key={i} className="flex justify-between text-xs text-stone-600">
                        <span>• {inv?.name || r.inventory_item_id}</span>
                        <span className="font-mono font-bold text-stone-800">
                          {r.quantity_required} {r.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Stock Movements */}
      {activeTab === 'movements' && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Waktu (WITA)</th>
                  <th className="p-3.5">Nama Bahan</th>
                  <th className="p-3.5">Jenis</th>
                  <th className="p-3.5">Perubahan</th>
                  <th className="p-3.5">Keterangan / Alasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-stone-400">
                      Belum ada pergerakan stok tercatat.
                    </td>
                  </tr>
                ) : (
                  movements.map(m => (
                    <tr key={m.id} className="hover:bg-stone-50 transition">
                      <td className="p-3.5 font-mono text-stone-500 whitespace-nowrap">
                        {new Date(m.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WITA
                      </td>
                      <td className="p-3.5 font-bold text-stone-900">{m.item_name}</td>
                      <td className="p-3.5">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          m.movement_type === 'CONSUMPTION'
                            ? 'bg-amber-100 text-amber-900'
                            : m.movement_type === 'PURCHASE'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-blue-100 text-blue-900'
                        }`}>
                          {m.movement_type}
                        </span>
                      </td>
                      <td className={`p-3.5 font-mono font-black ${
                        m.quantity_delta < 0 ? 'text-red-600' : 'text-emerald-600'
                      }`}>
                        {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta} {m.unit}
                      </td>
                      <td className="p-3.5 text-stone-600">{m.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Tambah Bahan Baku Baru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm">
          <form onSubmit={handleAddNewItem} className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-stone-200 pb-2">
              <h3 className="font-black text-stone-900 text-sm">Tambah Bahan Baku Baru</h3>
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Nama Bahan Baku *</label>
                <input
                  type="text"
                  required
                  value={newItemForm.name}
                  onChange={(e) => setNewItemForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: Sirup Vanilla Monin"
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Satuan</label>
                  <select
                    value={newItemForm.unit}
                    onChange={(e) => setNewItemForm(prev => ({ ...prev, unit: e.target.value }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl bg-white font-semibold"
                  >
                    <option value="gram">gram</option>
                    <option value="ml">ml</option>
                    <option value="pcs">pcs</option>
                    <option value="shot">shot</option>
                    <option value="kg">kg</option>
                    <option value="liter">liter</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Stok Awal</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newItemForm.stock_quantity}
                    onChange={(e) => setNewItemForm(prev => ({ ...prev, stock_quantity: e.target.value }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Min. Stok</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newItemForm.minimum_stock}
                    onChange={(e) => setNewItemForm(prev => ({ ...prev, minimum_stock: e.target.value }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-3 py-2 text-xs text-stone-600 font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black">
                Simpan Bahan Baku
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Restok Barang Masuk (+) */}
      {selectedItemForRestock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm">
          <form onSubmit={handleRestock} className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-stone-200 pb-2">
              <h3 className="font-black text-emerald-800 text-sm">Restok / Barang Masuk (+)</h3>
              <button type="button" onClick={() => setSelectedItemForRestock(null)} className="text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                <span className="text-stone-500">Bahan Baku:</span>
                <p className="font-bold text-stone-900 text-sm">{selectedItemForRestock.name}</p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Stok saat ini: <b>{selectedItemForRestock.stock_quantity.toLocaleString('id-ID')} {selectedItemForRestock.unit}</b>
                </p>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  Jumlah Tambahan ({selectedItemForRestock.unit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full p-2.5 border border-emerald-300 rounded-xl font-mono text-sm font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Catatan Pembelian / Supplier:</label>
                <input
                  type="text"
                  value={restockReason}
                  onChange={(e) => setRestockReason(e.target.value)}
                  className="w-full p-2.5 border border-stone-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
              <button type="button" onClick={() => setSelectedItemForRestock(null)} className="px-3 py-2 text-xs text-stone-600 font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black">
                Tambahkan ke Stok
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Adjust / Opname Stock */}
      {selectedItemForAdjust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm">
          <form onSubmit={handleAdjust} className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-stone-200 pb-2">
              <h3 className="font-black text-stone-900 text-sm">Penyesuaian Stok / Stock Opname</h3>
              <button type="button" onClick={() => setSelectedItemForAdjust(null)} className="text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-stone-500">Nama Bahan:</span>
                <p className="font-bold text-stone-900 text-sm">{selectedItemForAdjust.name}</p>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  Jumlah Stok Fisik Baru ({selectedItemForAdjust.unit}):
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-sm font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Alasan Penyesuaian:</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full p-2.5 border border-stone-300 rounded-xl"
                  placeholder="Contoh: Stok opname, bahan tumpah / rusak"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
              <button type="button" onClick={() => setSelectedItemForAdjust(null)} className="px-3 py-2 text-xs text-stone-600 font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-black hover:bg-stone-800">
                Simpan Penyesuaian
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
