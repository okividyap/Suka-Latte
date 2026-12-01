import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  UtensilsCrossed,
  Plus,
  Edit3,
  Trash2,
  Search,
  Coffee,
  ChefHat,
  CheckCircle2,
  XCircle,
  X,
  Save
} from 'lucide-react';

export default function MenuManagement() {
  const {
    products,
    categories,
    modifierGroups,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductAvailability,
    currentUser
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('cat-all');
  const [stationFilter, setStationFilter] = useState('ALL');
  const [modalMode, setModalMode] = useState(null); // null | 'add' | 'edit'
  const [editingProduct, setEditingProduct] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    category_id: 'cat-coffee',
    station_id: 'BAR',
    price: '',
    description: '',
    image_path: '',
    is_available: true,
    modifier_group_ids: []
  });

  const editableCategories = categories.filter(c => c.id !== 'cat-all');
  const allModifierGroupList = Object.values(modifierGroups);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      category_id: 'cat-coffee',
      station_id: 'BAR',
      price: '28000',
      description: '',
      image_path: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=600&q=80',
      is_available: true,
      modifier_group_ids: ['mod-grp-serving', 'mod-grp-size', 'mod-grp-sugar', 'mod-grp-ice']
    });
    setModalMode('add');
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category_id: product.category_id,
      station_id: product.station_id,
      price: product.price.toString(),
      description: product.description || '',
      image_path: product.image_path || '',
      is_available: product.is_available,
      modifier_group_ids: product.modifier_group_ids || []
    });
    setModalMode('edit');
  };

  const handleCategoryChangeInForm = (catId) => {
    const cat = editableCategories.find(c => c.id === catId);
    setFormData(prev => ({
      ...prev,
      category_id: catId,
      station_id: cat?.station_id || prev.station_id
    }));
  };

  const toggleModifierGroup = (groupId) => {
    setFormData(prev => {
      const exists = prev.modifier_group_ids.includes(groupId);
      return {
        ...prev,
        modifier_group_ids: exists
          ? prev.modifier_group_ids.filter(id => id !== groupId)
          : [...prev.modifier_group_ids, groupId]
      };
    });
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const payload = {
      ...formData,
      price: Math.max(0, Math.round(Number(formData.price) || 0))
    };

    if (modalMode === 'add') {
      addProduct(payload, currentUser?.name);
    } else if (modalMode === 'edit' && editingProduct) {
      updateProduct(editingProduct.id, payload, currentUser?.name);
    }
    setModalMode(null);
    setEditingProduct(null);
  };

  const handleDelete = (product) => {
    if (window.confirm(`Hapus menu "${product.name}" dari daftar menu?`)) {
      deleteProduct(product.id, currentUser?.name);
    }
  };

  const filteredProducts = products.filter(p => {
    const matchCat = categoryFilter === 'cat-all' || p.category_id === categoryFilter;
    const matchStation = stationFilter === 'ALL' || p.station_id === stationFilter;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchStation && matchSearch;
  });

  const availableCount = products.filter(p => p.is_available).length;
  const soldOutCount = products.length - availableCount;
  const barCount = products.filter(p => p.station_id === 'BAR').length;
  const kitchenCount = products.filter(p => p.station_id === 'KITCHEN').length;

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              Manajemen &amp; Edit Menu
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              Sync Real-Time ke QR Customer
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Tambah, edit harga/deskripsi, atur routing Bar/Kitchen, atau tandai Sold Out. Perubahan langsung tampil di HP pelanggan.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow-md transition"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Menu Baru</span>
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-stone-500 font-bold">Total Menu</span>
          <p className="text-2xl font-black text-stone-900 mt-0.5">{products.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-emerald-700 font-bold">Tersedia / Sold Out</span>
          <p className="text-2xl font-black text-emerald-700 mt-0.5">
            {availableCount} <span className="text-sm text-red-500 font-bold">/ {soldOutCount} habis</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-amber-700 font-bold">Routing Stasiun Bar</span>
          <p className="text-2xl font-black text-amber-800 mt-0.5">{barCount} Minuman</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-orange-700 font-bold">Routing Stasiun Kitchen</span>
          <p className="text-2xl font-black text-orange-800 mt-0.5">{kitchenCount} Makanan</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Cari nama menu atau deskripsi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-700"
          >
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
            ))}
          </select>

          <select
            value={stationFilter}
            onChange={(e) => setStationFilter(e.target.value)}
            className="bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-700"
          >
            <option value="ALL">Semua Stasiun</option>
            <option value="BAR">Stasiun Bar (Minuman)</option>
            <option value="KITCHEN">Stasiun Kitchen (Makanan)</option>
          </select>
        </div>
      </div>

      {/* Menu Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Produk</th>
                <th className="p-3.5">Kategori</th>
                <th className="p-3.5">Routing Stasiun</th>
                <th className="p-3.5">Harga Jual</th>
                <th className="p-3.5">Ketersediaan</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.map(product => {
                const cat = categories.find(c => c.id === product.category_id);
                return (
                  <tr key={product.id} className="hover:bg-stone-50 transition">
                    <td className="p-3.5">
                      <div className="flex items-center space-x-3">
                        <img
                          src={product.image_path}
                          alt={product.name}
                          className="w-12 h-12 rounded-xl object-cover bg-stone-100 flex-shrink-0 border border-stone-200"
                        />
                        <div>
                          <p className="font-bold text-stone-900 text-sm">{product.name}</p>
                          <p className="text-[11px] text-stone-500 line-clamp-1 max-w-xs">{product.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-semibold text-stone-700 whitespace-nowrap">
                      {cat ? `${cat.icon} ${cat.name}` : product.category_id}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center space-x-1 text-[10px] font-black px-2 py-1 rounded-lg ${
                        product.station_id === 'BAR'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-orange-100 text-orange-900'
                      }`}>
                        {product.station_id === 'BAR' ? <Coffee className="w-3 h-3" /> : <ChefHat className="w-3 h-3" />}
                        <span>{product.station_id}</span>
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-black text-stone-900 whitespace-nowrap">
                      Rp {product.price.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <button
                        onClick={() => toggleProductAvailability(product.id, currentUser?.name)}
                        className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${
                          product.is_available
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                        }`}
                        title="Klik untuk ubah status Tersedia / Sold Out"
                      >
                        {product.is_available ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Tersedia</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-red-600" />
                            <span>Sold Out</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => openEditModal(product)}
                        className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold px-2.5 py-1.5 rounded-lg text-xs transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(product)}
                        className="inline-flex items-center bg-red-50 hover:bg-red-100 text-red-700 font-bold p-1.5 rounded-lg text-xs transition"
                        title="Hapus Menu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Menu Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
          <form
            onSubmit={handleSaveForm}
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            <div className="p-4 bg-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UtensilsCrossed className="w-5 h-5 text-amber-400" />
                <h3 className="font-black text-base">
                  {modalMode === 'add' ? 'Tambah Menu Baru' : `Edit Menu: ${editingProduct?.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: Caramel Macchiato Iced"
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Kategori *</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => handleCategoryChangeInForm(e.target.value)}
                    className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold bg-white"
                  >
                    {editableCategories.map(c => (
                      <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">Routing Stasiun Printer *</label>
                  <select
                    value={formData.station_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, station_id: e.target.value }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold bg-white"
                  >
                    <option value="BAR">BAR (Printer Minuman)</option>
                    <option value="KITCHEN">KITCHEN (Printer Makanan)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={500}
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl font-mono font-bold text-sm"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">Status Ketersediaan</label>
                  <select
                    value={formData.is_available ? 'true' : 'false'}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_available: e.target.value === 'true' }))}
                    className="w-full p-2.5 border border-stone-300 rounded-xl font-semibold bg-white"
                  >
                    <option value="true">Tersedia di QR Menu</option>
                    <option value="false">Sold Out (Habis)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Deskripsi rasa, bahan utama, atau rekomendasi penyajian..."
                  className="w-full p-2.5 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">URL Foto Menu</label>
                <input
                  type="text"
                  value={formData.image_path}
                  onChange={(e) => setFormData(prev => ({ ...prev, image_path: e.target.value }))}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full p-2.5 border border-stone-300 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1.5">Pilihan Modifier (Varian di QR Customer):</label>
                <div className="grid grid-cols-2 gap-2">
                  {allModifierGroupList.map(grp => {
                    const checked = formData.modifier_group_ids.includes(grp.id);
                    return (
                      <label
                        key={grp.id}
                        className={`flex items-center space-x-2 p-2 rounded-xl border cursor-pointer transition ${
                          checked ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold' : 'bg-stone-50 border-stone-200 text-stone-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModifierGroup(grp.id)}
                          className="accent-amber-600"
                        />
                        <span>{grp.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-200 rounded-xl"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow transition"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan Menu</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
