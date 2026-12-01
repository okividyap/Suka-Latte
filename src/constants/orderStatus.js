// CoffeeFlow POS - Status Enums and Role Definitions based on PRD Section 3 & 5

export const ORDER_STATUS = {
  SUBMITTED: 'SUBMITTED', // Order baru diterima server
  WAITING_CONFIRMATION: 'WAITING_CONFIRMATION', // Menunggu repeat order/konfirmasi staf
  REVISION_REQUESTED: 'REVISION_REQUESTED', // Staf meminta koreksi
  CONFIRMED: 'CONFIRMED', // Customer menyetujui dan staf mengonfirmasi
  SENT_TO_STATIONS: 'SENT_TO_STATIONS', // Tiket produksi masuk ke antrean Bar & Kitchen
  PREPARING: 'PREPARING', // Minimal satu item sedang dibuat di stasiun
  PARTIALLY_READY: 'PARTIALLY_READY', // Sebagian item sudah siap
  READY: 'READY', // Semua item produksi selesai
  SERVED: 'SERVED', // Pesanan telah disajikan ke meja
  COMPLETED: 'COMPLETED', // Order ditutup dan pembayaran selesai
  CANCELLED: 'CANCELLED', // Order dibatalkan
};

export const PAYMENT_STATUS = {
  UNPAID: 'UNPAID',
  PAID: 'PAID',
  REFUNDED: 'REFUNDED',
  VOIDED: 'VOIDED',
};

export const ITEM_STATUS = {
  QUEUED: 'QUEUED',
  PREPARING: 'PREPARING',
  READY: 'READY',
  SERVED: 'SERVED',
  CANCELLED: 'CANCELLED',
};

export const USER_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  STAFF: 'STAFF',
  BARISTA: 'BARISTA',
  KITCHEN: 'KITCHEN',
  CUSTOMER: 'CUSTOMER',
};

// Helper: Hanya Admin & Super Admin yang bisa Edit Menu & melihat Report Bulanan
export const isAdminOrSuperAdmin = (role) =>
  role === USER_ROLES.SUPER_ADMIN || role === USER_ROLES.ADMIN;

export const STATIONS = {
  BAR: { id: 'station-bar', code: 'BAR', name: 'Bar Stasiun (Minuman & Kopi)' },
  KITCHEN: { id: 'station-kitchen', code: 'KITCHEN', name: 'Kitchen Stasiun (Makanan & Snack)' },
};

export const TIMEZONE = 'Asia/Makassar'; // WITA as specified in PRD
