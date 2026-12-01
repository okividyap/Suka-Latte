// CoffeeFlow POS - Seed Data according to PRD specifications
import { STATIONS } from '../constants/orderStatus';

export const OUTLET_CONFIG = {
  id: 'outlet-01',
  name: 'Suka Latte Coffee Shop',
  slug: 'suka-latte',
  publicUrl: 'https://okividyap.github.io/Suka-Latte',
  altPublicUrl: 'http://192.168.18.61:3001',
  address: 'Jl. Danau Tamblingan No. 88, Sanur, Denpasar',
  phone: '(0361) 288-779',
  timezone: 'Asia/Makassar',
  currency: 'IDR',
  taxRate: 0.10, // 10% PB1
};

export const DINING_TABLES = [
  { id: 'tab-01', table_code: 'T01', display_name: 'Meja T01', capacity: 2, section: 'Indoor Bar Area', qr_token_hash: 'tok_t01_a9f1', is_active: true },
  { id: 'tab-02', table_code: 'T02', display_name: 'Meja T02', capacity: 4, section: 'Indoor Main Hall', qr_token_hash: 'tok_t02_b8e2', is_active: true },
  { id: 'tab-03', table_code: 'T03', display_name: 'Meja T03', capacity: 4, section: 'Indoor Main Hall', qr_token_hash: 'tok_t03_c7d3', is_active: true },
  { id: 'tab-04', table_code: 'T04', display_name: 'Meja T04', capacity: 6, section: 'Indoor Sofa Corner', qr_token_hash: 'tok_t04_d6c4', is_active: true },
  { id: 'tab-05', table_code: 'T05', display_name: 'Meja T05', capacity: 4, section: 'Outdoor Garden Terrace', qr_token_hash: 'tok_t05_e5b5', is_active: true },
  { id: 'tab-06', table_code: 'T06', display_name: 'Meja T06', capacity: 2, section: 'Outdoor Garden Terrace', qr_token_hash: 'tok_t06_f4a6', is_active: true },
  { id: 'tab-07', table_code: 'T07', display_name: 'Meja T07', capacity: 8, section: 'VIP Meeting Room', qr_token_hash: 'tok_t07_g397', is_active: true },
  { id: 'tab-08', table_code: 'T08', display_name: 'Meja T08', capacity: 4, section: 'Outdoor Deck', qr_token_hash: 'tok_t08_h288', is_active: true },
];

export const CATEGORIES = [
  { id: 'cat-all', name: 'Semua Menu', icon: '☕' },
  { id: 'cat-coffee', name: 'Coffee', icon: '☕', station_id: STATIONS.BAR.code },
  { id: 'cat-non-coffee', name: 'Non-Coffee', icon: '🥛', station_id: STATIONS.BAR.code },
  { id: 'cat-tea', name: 'Artisan Tea', icon: '🍵', station_id: STATIONS.BAR.code },
  { id: 'cat-food', name: 'Main Food', icon: '🍛', station_id: STATIONS.KITCHEN.code },
  { id: 'cat-snack', name: 'Snack & Bites', icon: '🍟', station_id: STATIONS.KITCHEN.code },
  { id: 'cat-dessert', name: 'Pastry & Dessert', icon: '🥐', station_id: STATIONS.KITCHEN.code },
];

export const MODIFIER_GROUPS = {
  serving: {
    id: 'mod-grp-serving',
    name: 'Temperatur / Penyajian',
    is_required: true,
    min_select: 1,
    max_select: 1,
    options: [
      { id: 'opt-iced', name: 'Iced (Dingin)', price_delta: 0 },
      { id: 'opt-hot', name: 'Hot (Hangat)', price_delta: 0 },
    ]
  },
  size: {
    id: 'mod-grp-size',
    name: 'Ukuran Cup',
    is_required: true,
    min_select: 1,
    max_select: 1,
    options: [
      { id: 'opt-reguler', name: 'Reguler (12oz)', price_delta: 0 },
      { id: 'opt-large', name: 'Large (16oz)', price_delta: 5000 },
    ]
  },
  sugar: {
    id: 'mod-grp-sugar',
    name: 'Tingkat Gula (Sugar Level)',
    is_required: true,
    min_select: 1,
    max_select: 1,
    options: [
      { id: 'opt-sugar-100', name: 'Normal Sweet (100%)', price_delta: 0 },
      { id: 'opt-sugar-70', name: 'Less Sweet (70%)', price_delta: 0 },
      { id: 'opt-sugar-50', name: 'Slightly Sweet (50%)', price_delta: 0 },
      { id: 'opt-sugar-0', name: 'No Sugar (0%)', price_delta: 0 },
    ]
  },
  ice: {
    id: 'mod-grp-ice',
    name: 'Tingkat Es (Ice Level)',
    is_required: false,
    min_select: 0,
    max_select: 1,
    options: [
      { id: 'opt-ice-normal', name: 'Normal Ice', price_delta: 0 },
      { id: 'opt-ice-less', name: 'Less Ice', price_delta: 0 },
      { id: 'opt-ice-none', name: 'No Ice', price_delta: 0 },
    ]
  },
  addons_drink: {
    id: 'mod-grp-addons-drink',
    name: 'Ekstra / Tambahan',
    is_required: false,
    min_select: 0,
    max_select: 3,
    options: [
      { id: 'opt-addon-shot', name: 'Extra Espresso Shot', price_delta: 6000 },
      { id: 'opt-addon-oat', name: 'Upgrade Oat Milk', price_delta: 8000 },
      { id: 'opt-addon-caramel', name: 'Caramel Syrup Pump', price_delta: 5000 },
    ]
  },
  spiciness: {
    id: 'mod-grp-spiciness',
    name: 'Tingkat Kepedasan',
    is_required: true,
    min_select: 1,
    max_select: 1,
    options: [
      { id: 'opt-spicy-0', name: 'Level 0 (Tidak Pedas)', price_delta: 0 },
      { id: 'opt-spicy-1', name: 'Level 1 (Sedang)', price_delta: 0 },
      { id: 'opt-spicy-2', name: 'Level 2 (Pedas)', price_delta: 0 },
      { id: 'opt-spicy-3', name: 'Level 3 (Ekstra Rawit)', price_delta: 0 },
    ]
  }
};

export const PRODUCTS = [
  // COFFEE (Bar Station)
  {
    id: 'prod-01',
    name: 'Espresso Single / Double',
    category_id: 'cat-coffee',
    station_id: 'BAR',
    price: 22000,
    description: 'Double shot ekstraksi 100% biji kopi arabika pilihan (notes: hazelnut, dark cocoa).',
    image_path: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-addons-drink'],
    sort_order: 1,
  },
  {
    id: 'prod-02',
    name: 'Americano (Hot / Iced)',
    category_id: 'cat-coffee',
    station_id: 'BAR',
    price: 26000,
    description: 'Espresso blend segar dipadu air mineral dingin atau panas, bersih dan aromatik.',
    image_path: 'https://images.unsplash.com/photo-1551030173-122aabc4489c?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-serving', 'mod-grp-size', 'mod-grp-ice', 'mod-grp-addons-drink'],
    sort_order: 2,
  },
  {
    id: 'prod-03',
    name: 'Cafe Latte Specialty',
    category_id: 'cat-coffee',
    station_id: 'BAR',
    price: 32000,
    description: 'Steamed fresh milk lembut berpadu dengan espresso arabika, latte art halus.',
    image_path: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-serving', 'mod-grp-size', 'mod-grp-sugar', 'mod-grp-ice', 'mod-grp-addons-drink'],
    sort_order: 3,
  },
  {
    id: 'prod-04',
    name: 'Kopi Susu Gula Aren Barista',
    category_id: 'cat-coffee',
    station_id: 'BAR',
    price: 28000,
    description: 'Signature CoffeeFlow: espresso arabika, susu creamy, dan sirup aren murni organik.',
    image_path: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-size', 'mod-grp-sugar', 'mod-grp-ice', 'mod-grp-addons-drink'],
    sort_order: 4,
  },

  // NON-COFFEE (Bar Station)
  {
    id: 'prod-05',
    name: 'Matcha Latte Uji Kyoto',
    category_id: 'cat-non-coffee',
    station_id: 'BAR',
    price: 34000,
    description: 'Matcha asli Uji Jepang kualitas ceremonial dikocok dengan susu segar manis gurih.',
    image_path: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-serving', 'mod-grp-sugar', 'mod-grp-ice', 'mod-grp-addons-drink'],
    sort_order: 5,
  },
  {
    id: 'prod-06',
    name: 'Artisan Iced Lychee Tea',
    category_id: 'cat-tea',
    station_id: 'BAR',
    price: 26000,
    description: 'Teh melati wangi dengan sirup leci asli dan 2 butir buah leci utuh segar.',
    image_path: 'https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-sugar', 'mod-grp-ice'],
    sort_order: 6,
  },

  // FOOD (Kitchen Station)
  {
    id: 'prod-07',
    name: 'Nasi Goreng Kampung CoffeeFlow',
    category_id: 'cat-food',
    station_id: 'KITCHEN',
    price: 38000,
    description: 'Nasi goreng bumbu terasi tradisional dengan ayam suwir, telur mata sapi, acar, dan kerupuk.',
    image_path: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: ['mod-grp-spiciness'],
    sort_order: 7,
  },
  {
    id: 'prod-08',
    name: 'Club Sandwich Smoked Beef',
    category_id: 'cat-food',
    station_id: 'KITCHEN',
    price: 42000,
    description: 'Roti gandum panggang isi daging asap, keju cheddar meleleh, selada romaine, dan saus tartar.',
    image_path: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: [],
    sort_order: 8,
  },

  // SNACK & DESSERT (Kitchen Station)
  {
    id: 'prod-09',
    name: 'Crispy French Fries Shoestring',
    category_id: 'cat-snack',
    station_id: 'KITCHEN',
    price: 24000,
    description: 'Kentang goreng renyah bumbu sea salt gurih disajikan dengan saus sambal dan mayo.',
    image_path: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: [],
    sort_order: 9,
  },
  {
    id: 'prod-10',
    name: 'Butter Croissant Fresh Bake',
    category_id: 'cat-dessert',
    station_id: 'KITCHEN',
    price: 28000,
    description: 'Pastry khas Perancis berlapis-lapis dengan aroma mentega murni yang renyah dan harum.',
    image_path: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    modifier_group_ids: [],
    sort_order: 10,
  }
];

export const INVENTORY_ITEMS = [
  { id: 'inv-01', name: 'Biji Kopi House Blend (Arabica)', unit: 'gram', stock_quantity: 4500, minimum_stock: 1000, is_active: true },
  { id: 'inv-02', name: 'Fresh Milk Greenfields', unit: 'ml', stock_quantity: 8500, minimum_stock: 2000, is_active: true },
  { id: 'inv-03', name: 'Oat Milk Barista Edition', unit: 'ml', stock_quantity: 4000, minimum_stock: 1000, is_active: true },
  { id: 'inv-04', name: 'Sirup Gula Aren Organik', unit: 'ml', stock_quantity: 2800, minimum_stock: 500, is_active: true },
  { id: 'inv-05', name: 'Bubuk Matcha Uji Premium', unit: 'gram', stock_quantity: 1200, minimum_stock: 300, is_active: true },
  { id: 'inv-06', name: 'Sirup Lychee Artisan', unit: 'ml', stock_quantity: 1800, minimum_stock: 400, is_active: true },
  { id: 'inv-07', name: 'Beras Basmati Campur', unit: 'gram', stock_quantity: 12000, minimum_stock: 3000, is_active: true },
  { id: 'inv-08', name: 'Daging Ayam Fillet', unit: 'gram', stock_quantity: 3500, minimum_stock: 1000, is_active: true },
  { id: 'inv-09', name: 'Kentang Beku Shoestring', unit: 'gram', stock_quantity: 5000, minimum_stock: 1500, is_active: true },
  { id: 'inv-10', name: 'Roti Croissant Mentah Dough', unit: 'pcs', stock_quantity: 35, minimum_stock: 10, is_active: true },
];

export const RECIPES = [
  { product_id: 'prod-01', inventory_item_id: 'inv-01', quantity_required: 18, unit: 'gram' }, // Espresso: 18g coffee
  { product_id: 'prod-02', inventory_item_id: 'inv-01', quantity_required: 18, unit: 'gram' }, // Americano: 18g coffee
  { product_id: 'prod-03', inventory_item_id: 'inv-01', quantity_required: 18, unit: 'gram' }, // Latte: 18g coffee
  { product_id: 'prod-03', inventory_item_id: 'inv-02', quantity_required: 180, unit: 'ml' }, // Latte: 180ml milk
  { product_id: 'prod-04', inventory_item_id: 'inv-01', quantity_required: 18, unit: 'gram' }, // Kopi Susu: 18g coffee
  { product_id: 'prod-04', inventory_item_id: 'inv-02', quantity_required: 150, unit: 'ml' }, // Kopi Susu: 150ml milk
  { product_id: 'prod-04', inventory_item_id: 'inv-04', quantity_required: 25, unit: 'ml' }, // Kopi Susu: 25ml aren
  { product_id: 'prod-05', inventory_item_id: 'inv-05', quantity_required: 10, unit: 'gram' }, // Matcha: 10g powder
  { product_id: 'prod-05', inventory_item_id: 'inv-02', quantity_required: 180, unit: 'ml' }, // Matcha: 180ml milk
  { product_id: 'prod-06', inventory_item_id: 'inv-06', quantity_required: 30, unit: 'ml' }, // Lychee tea: 30ml syrup
  { product_id: 'prod-07', inventory_item_id: 'inv-07', quantity_required: 180, unit: 'gram' }, // Nasi goreng: 180g rice
  { product_id: 'prod-07', inventory_item_id: 'inv-08', quantity_required: 70, unit: 'gram' }, // Nasi goreng: 70g chicken
  { product_id: 'prod-09', inventory_item_id: 'inv-09', quantity_required: 150, unit: 'gram' }, // Fries: 150g fries
  { product_id: 'prod-10', inventory_item_id: 'inv-10', quantity_required: 1, unit: 'pcs' }, // Croissant: 1 pcs
];

export const INITIAL_CASH_SHIFT = {
  id: 'shift-01',
  opened_by: 'Siti Rahma (Cashier)',
  closed_by: null,
  opening_cash: 300000, // Rp 300.000 modal awal kasir
  expected_cash: 300000,
  actual_cash: null,
  opened_at: new Date().toISOString(),
  closed_at: null,
  notes: 'Modal awal kasir shift pagi disiapkan Rp 300.000 pecahan 50rb, 20rb, 10rb, 5rb, 2rb.'
};
