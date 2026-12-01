export const CATEGORIES = [
  { id: 'all', name: 'Semua Menu', icon: '🍽️' },
  { id: 'makanan', name: 'Makanan Utama', icon: '🍛', station: 'kitchen' },
  { id: 'minuman', name: 'Minuman Bar', icon: '🍹', station: 'bar' },
  { id: 'snack', name: 'Cemilan / Snack', icon: '🍟', station: 'kitchen' },
  { id: 'dessert', name: 'Dessert', icon: '🍰', station: 'bar' },
];

export const MENU_ITEMS = [
  // MAKANAN (Kitchen Station)
  {
    id: 'food-01',
    name: 'Nasi Goreng Spesial RestoKu',
    category: 'makanan',
    station: 'kitchen',
    price: 35000,
    description: 'Nasi goreng racikan khas dengan ayam suwir, sate ayam, telur mata sapi, dan kerupuk.',
    image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
    badge: 'Best Seller',
    isSpicy: true,
    modifiers: {
      spiciness: ['Level 0 (Tidak Pedas)', 'Level 1 (Sedang)', 'Level 2 (Pedas)', 'Level 3 (Ekstra Pedas)'],
      eggType: ['Telur Mata Sapi (Setengah Matang)', 'Telur Mata Sapi (Matang)', 'Telur Dadar'],
    }
  },
  {
    id: 'food-02',
    name: 'Mie Goreng Seafood Jawa',
    category: 'makanan',
    station: 'kitchen',
    price: 38000,
    description: 'Mie telur kenyal dengan cumi segar, udang, bakso ikan, dan sawi hijau.',
    image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80',
    badge: 'Favorit',
    isSpicy: true,
    modifiers: {
      spiciness: ['Level 0 (Tidak Pedas)', 'Level 1 (Sedang)', 'Level 2 (Pedas)', 'Level 3 (Ekstra Pedas)'],
    }
  },
  {
    id: 'food-03',
    name: 'Ayam Bakar Madu Pedas + Nasi',
    category: 'makanan',
    station: 'kitchen',
    price: 42000,
    description: 'Paha ayam bakar bumbu madu khas Solo dengan lalapan segar dan sambal bajak.',
    image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80',
    badge: 'Rekomendasi',
    isSpicy: true,
    modifiers: {
      sambal: ['Sambal Bajak', 'Sambal Bawang', 'Sambal Terasi'],
    }
  },
  {
    id: 'food-04',
    name: 'Sop Buntut Sapi Kuah Gurih',
    category: 'makanan',
    station: 'kitchen',
    price: 65000,
    description: 'Buntut sapi empuk pilihan dengan kuah kaldu rempah bening, kentang, wortel, dan emping.',
    image: 'https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=600&q=80',
    badge: 'Premium',
    modifiers: {
      notes: true
    }
  },

  // SNACK (Kitchen Station)
  {
    id: 'snack-01',
    name: 'Crispy French Fries Bolognese',
    category: 'snack',
    station: 'kitchen',
    price: 26000,
    description: 'Kentang goreng renyah disajikan dengan saus bolognese daging cincang dan parutan keju cheddar.',
    image: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80',
    modifiers: {
      dip: ['Saus Bolognese + Mayonnaise', 'Saus Sambal Pisah', 'Saus Tomat'],
    }
  },
  {
    id: 'snack-02',
    name: 'Tahu Cabe Garam Krispi',
    category: 'snack',
    station: 'kitchen',
    price: 22000,
    description: 'Tahu sutra goreng renyah ditaburi bawang putih cincang garing, cabai rawit, dan garam gurih.',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    badge: 'Cemilan Asik',
    isSpicy: true,
    modifiers: {
      spiciness: ['Pedas Sedang', 'Ekstra Rawit'],
    }
  },

  // MINUMAN (Bar Station)
  {
    id: 'drink-01',
    name: 'Iced Kopi Susu Gula Aren Barista',
    category: 'minuman',
    station: 'bar',
    price: 25000,
    description: 'Espresso arabika blend segar dipadu susu creamy dan sirup gula aren murni organik.',
    image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80',
    badge: 'Signature Bar',
    modifiers: {
      sugar: ['Normal Sweet (100%)', 'Less Sweet (70%)', 'Slightly Sweet (50%)', 'No Sugar (0%)'],
      ice: ['Normal Ice', 'Less Ice', 'No Ice'],
      milk: ['Susu Sapi Segar (Default)', 'Oat Milk (+Rp 8.000)'],
    }
  },
  {
    id: 'drink-02',
    name: 'Iced Lychee Tea Sparkling',
    category: 'minuman',
    station: 'bar',
    price: 24000,
    description: 'Teh melati wangi dengan sirup leci segar dan 2 buah leci utuh manis.',
    image: 'https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=600&q=80',
    badge: 'Segar',
    modifiers: {
      sugar: ['Normal Sugar', 'Less Sugar', 'No Sugar'],
      ice: ['Normal Ice', 'Less Ice'],
    }
  },
  {
    id: 'drink-03',
    name: 'Matcha Latte Oatmilk (Hot / Iced)',
    category: 'minuman',
    station: 'bar',
    price: 28000,
    description: 'Bubuk matcha Uji Jepang premium dikocok halus dengan susu lembut yang creamy.',
    image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80',
    modifiers: {
      serving: ['Iced (Dingin)', 'Hot (Hangat)'],
      sugar: ['Normal Sweet', 'Less Sweet', 'No Sugar'],
    }
  },
  {
    id: 'drink-04',
    name: 'Dragon Fruit Tropical Mocktail',
    category: 'minuman',
    station: 'bar',
    price: 27000,
    description: 'Mocktail segar sari buah naga merah, perasan jeruk nipis, dan sentuhan daun mint dingin.',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
    modifiers: {
      ice: ['Normal Ice', 'Less Ice'],
    }
  },

  // DESSERT (Bar / Pantry Station)
  {
    id: 'dessert-01',
    name: 'Classic Tiramisu Cup',
    category: 'dessert',
    station: 'bar',
    price: 32000,
    description: 'Ladyfinger lembut dicelup espresso kental dengan lapisan mascarpone dan taburan bubuk kakao.',
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
    modifiers: {}
  }
];
