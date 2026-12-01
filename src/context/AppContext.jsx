// CoffeeFlow POS - Central Application State Context (Full System)
import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  ORDER_STATUS,
  PAYMENT_STATUS,
  ITEM_STATUS,
  USER_ROLES,
  isAdminOrSuperAdmin
} from '../constants/orderStatus';
import {
  OUTLET_CONFIG as DEFAULT_OUTLET_CONFIG,
  DINING_TABLES,
  CATEGORIES,
  PRODUCTS,
  MODIFIER_GROUPS,
  INITIAL_CASH_SHIFT
} from '../data/seedData';
import { soundService } from '../services/soundService';
import { printGateway } from '../services/printGateway';
import { inventoryService } from '../services/inventoryService';
import { auditService } from '../services/auditService';
import { tidbCloud } from '../services/tidbCloudClient';

const AppContext = createContext();

const BROADCAST_CHANNEL = 'coffeeflow_pos_realtime_sync';
const STORAGE_ORDERS = 'coffeeflow_orders_store';
const STORAGE_TABLES = 'coffeeflow_tables_store';
const STORAGE_SHIFT = 'coffeeflow_cash_shift_store';
const STORAGE_CLOSED_SHIFTS = 'coffeeflow_closed_shifts_store';
const STORAGE_PRODUCTS = 'coffeeflow_products_store';
const STORAGE_DAILY_CASH = 'coffeeflow_daily_cash_entries';
const STORAGE_OUTLET = 'coffeeflow_outlet_config';
const STORAGE_STAFF_ACCOUNTS = 'coffeeflow_staff_accounts';
const STORAGE_ATTENDANCE = 'coffeeflow_staff_attendance';
const SESSION_STAFF = 'coffeeflow_staff_session';

export const STAFF_ACCOUNTS = [
  { id: 'staff-super-admin', name: 'Dimas Wicaksono', role: USER_ROLES.SUPER_ADMIN, label: 'Super Admin (Owner)', email: 'superadmin@coffeeflow.id', pin: '1234', is_active: true, scope: 'Akses Penuh: Kelola Staf, Profil Toko & Cloud, Edit Menu, Inventori, Report Bulanan & Harian, POS' },
  { id: 'staff-admin', name: 'Nadia Putri', role: USER_ROLES.ADMIN, label: 'Admin / Manager', email: 'admin@coffeeflow.id', pin: '1212', is_active: true, scope: 'Edit Menu, Inventori, Report Bulanan & Harian, Rekap, History, Absensi, POS' },
  { id: 'staff-biasa', name: 'Siti Rahma', role: USER_ROLES.STAFF, label: 'Staf Biasa (Server & Kasir)', email: 'staf@coffeeflow.id', pin: '1111', is_active: true, scope: 'Layanan Customer, Repeat Order, Kirim Order, Absensi, History & Report Harian' },
  { id: 'staff-barista', name: 'Raka Pratama', role: USER_ROLES.BARISTA, label: 'Barista (Stasiun Bar)', email: 'bar@coffeeflow.id', pin: '2222', is_active: true, scope: 'Stasiun Bar KDS (Minuman) & Absensi' },
  { id: 'staff-kitchen', name: 'Made Surya', role: USER_ROLES.KITCHEN, label: 'Kitchen Staff (Dapur)', email: 'kitchen@coffeeflow.id', pin: '3333', is_active: true, scope: 'Stasiun Kitchen KDS (Makanan) & Absensi' },
];

export const getLiveStaffAccounts = () => {
  try {
    const saved = localStorage.getItem(STORAGE_STAFF_ACCOUNTS);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return STAFF_ACCOUNTS;
};

export const verifyAdminPin = (pin) => {
  const accounts = getLiveStaffAccounts();
  return accounts.find(
    a => a.is_active !== false && isAdminOrSuperAdmin(a.role) && a.pin === String(pin).trim()
  ) || null;
};

export const calculateOrderTotals = (items, cfg, discountTotal = 0, isComplimentary = false) => {
  const subtotal = items.reduce((acc, i) => acc + ((i.unit_price || i.price) * i.quantity), 0);
  if (isComplimentary) {
    return {
      subtotal,
      discount_total: subtotal,
      service_charge_total: 0,
      tax_total: 0,
      grand_total: 0
    };
  }
  const safeDiscount = Math.min(subtotal, Math.max(0, Math.round(discountTotal || 0)));
  const netAfterDiscount = Math.max(0, subtotal - safeDiscount);
  const serviceChargeTotal = cfg.serviceChargeEnabled
    ? Math.round(netAfterDiscount * (cfg.serviceChargeRate || 0))
    : 0;
  const taxTotal = cfg.taxEnabled !== false
    ? Math.round((netAfterDiscount + serviceChargeTotal) * (cfg.taxRate ?? 0.10))
    : 0;
  const grandTotal = netAfterDiscount + serviceChargeTotal + taxTotal;

  return {
    subtotal,
    discount_total: safeDiscount,
    service_charge_total: serviceChargeTotal,
    tax_total: taxTotal,
    grand_total: grandTotal
  };
};

const createSeedOrders = () => {
  const now = Date.now();
  return [
    {
      id: 'ord-1001',
      order_number: 'CF-00101',
      order_type: 'DINE_IN',
      table_id: 'tab-05',
      table_code: 'T05',
      table_name: 'Meja T05',
      source: 'QR',
      order_status: ORDER_STATUS.WAITING_CONFIRMATION,
      payment_status: PAYMENT_STATUS.UNPAID,
      version: 1,
      customer_note: 'Minta tolong antarkan minuman terlebih dahulu ya kak.',
      subtotal: 108000,
      discount_total: 0,
      service_charge_total: 0,
      tax_total: 10800,
      grand_total: 118800,
      currency: 'IDR',
      submitted_at: new Date(now - 6 * 60000).toISOString(),
      confirmed_at: null,
      served_at: null,
      completed_at: null,
      confirmed_by: null,
      items: [
        {
          id: 'item-01',
          product_id: 'prod-04',
          product_name: 'Kopi Susu Gula Aren Barista',
          category_id: 'cat-coffee',
          unit_price: 28000,
          quantity: 2,
          station_id: 'BAR',
          line_total: 56000,
          item_note: 'Less sweet',
          item_status: ITEM_STATUS.QUEUED,
          modifiers: [
            { option_id: 'opt-reguler', option_name: 'Reguler (12oz)', price_delta: 0 },
            { option_id: 'opt-sugar-70', option_name: 'Less Sweet (70%)', price_delta: 0 },
            { option_id: 'opt-ice-normal', option_name: 'Normal Ice', price_delta: 0 }
          ]
        },
        {
          id: 'item-02',
          product_id: 'prod-09',
          product_name: 'Crispy French Fries Shoestring',
          category_id: 'cat-snack',
          unit_price: 24000,
          quantity: 1,
          station_id: 'KITCHEN',
          line_total: 24000,
          item_note: 'Saus sambal banyakin',
          item_status: ITEM_STATUS.QUEUED,
          modifiers: []
        },
        {
          id: 'item-03',
          product_id: 'prod-10',
          product_name: 'Butter Croissant Fresh Bake',
          category_id: 'cat-dessert',
          unit_price: 28000,
          quantity: 1,
          station_id: 'KITCHEN',
          line_total: 28000,
          item_note: 'Tolong dihangatkan',
          item_status: ITEM_STATUS.QUEUED,
          modifiers: []
        }
      ]
    },
    {
      id: 'ord-1000',
      order_number: 'CF-00100',
      order_type: 'TAKEAWAY',
      table_id: null,
      table_code: 'TA',
      table_name: 'Takeaway — Budi Santoso',
      source: 'POS',
      order_status: ORDER_STATUS.COMPLETED,
      payment_status: PAYMENT_STATUS.PAID,
      version: 2,
      customer_note: 'Bungkus terpisah esnya',
      subtotal: 60000,
      discount_total: 0,
      service_charge_total: 0,
      tax_total: 6000,
      grand_total: 66000,
      currency: 'IDR',
      submitted_at: new Date(now - 75 * 60000).toISOString(),
      confirmed_at: new Date(now - 74 * 60000).toISOString(),
      served_at: new Date(now - 68 * 60000).toISOString(),
      completed_at: new Date(now - 65 * 60000).toISOString(),
      confirmed_by: 'Siti Rahma',
      payment: {
        id: 'pay-seed-100',
        method: 'QRIS',
        reference_code: 'QRIS-261201-8841',
        amount_due: 66000,
        amount_received: 66000,
        change_amount: 0,
        received_by: 'Siti Rahma',
        paid_at: new Date(now - 65 * 60000).toISOString()
      },
      items: [
        {
          id: 'item-s1',
          product_id: 'prod-03',
          product_name: 'Cafe Latte Specialty',
          category_id: 'cat-coffee',
          unit_price: 32000,
          quantity: 1,
          station_id: 'BAR',
          line_total: 32000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: [{ option_id: 'opt-iced', option_name: 'Iced (Dingin)', price_delta: 0 }]
        },
        {
          id: 'item-s2',
          product_id: 'prod-04',
          product_name: 'Kopi Susu Gula Aren Barista',
          category_id: 'cat-coffee',
          unit_price: 28000,
          quantity: 1,
          station_id: 'BAR',
          line_total: 28000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: [{ option_id: 'opt-sugar-70', option_name: 'Less Sweet (70%)', price_delta: 0 }]
        }
      ]
    },
    {
      id: 'ord-0999',
      order_number: 'CF-00099',
      order_type: 'DINE_IN',
      table_id: 'tab-02',
      table_code: 'T02',
      table_name: 'Meja T02',
      source: 'QR',
      order_status: ORDER_STATUS.COMPLETED,
      payment_status: PAYMENT_STATUS.PAID,
      version: 2,
      customer_note: '',
      subtotal: 114000,
      discount_total: 10000,
      discount_reason: 'Promo Morning Coffee',
      service_charge_total: 0,
      tax_total: 10400,
      grand_total: 114400,
      currency: 'IDR',
      submitted_at: new Date(now - 140 * 60000).toISOString(),
      confirmed_at: new Date(now - 138 * 60000).toISOString(),
      served_at: new Date(now - 125 * 60000).toISOString(),
      completed_at: new Date(now - 110 * 60000).toISOString(),
      confirmed_by: 'Siti Rahma',
      payment: {
        id: 'pay-seed-099',
        method: 'CASH',
        amount_due: 114400,
        amount_received: 120000,
        change_amount: 5600,
        received_by: 'Siti Rahma',
        paid_at: new Date(now - 110 * 60000).toISOString()
      },
      items: [
        {
          id: 'item-s3',
          product_id: 'prod-05',
          product_name: 'Matcha Latte Uji Kyoto',
          category_id: 'cat-non-coffee',
          unit_price: 34000,
          quantity: 1,
          station_id: 'BAR',
          line_total: 34000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: []
        },
        {
          id: 'item-s4',
          product_id: 'prod-07',
          product_name: 'Nasi Goreng Kampung CoffeeFlow',
          category_id: 'cat-food',
          unit_price: 38000,
          quantity: 1,
          station_id: 'KITCHEN',
          line_total: 38000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: [{ option_id: 'opt-spicy-1', option_name: 'Level 1 (Sedang)', price_delta: 0 }]
        },
        {
          id: 'item-s5',
          product_id: 'prod-08',
          product_name: 'Club Sandwich Smoked Beef',
          category_id: 'cat-food',
          unit_price: 42000,
          quantity: 1,
          station_id: 'KITCHEN',
          line_total: 42000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: []
        }
      ]
    },
    {
      id: 'ord-0988',
      order_number: 'CF-00088',
      order_type: 'DINE_IN',
      table_id: 'tab-03',
      table_code: 'T03',
      table_name: 'Meja T03',
      source: 'QR',
      order_status: ORDER_STATUS.COMPLETED,
      payment_status: PAYMENT_STATUS.PAID,
      version: 2,
      customer_note: '',
      subtotal: 80000,
      discount_total: 0,
      service_charge_total: 0,
      tax_total: 8000,
      grand_total: 88000,
      currency: 'IDR',
      submitted_at: new Date(now - 26 * 3600000).toISOString(),
      confirmed_at: new Date(now - 26 * 3600000 + 60000).toISOString(),
      served_at: new Date(now - 26 * 3600000 + 600000).toISOString(),
      completed_at: new Date(now - 25 * 3600000).toISOString(),
      confirmed_by: 'Nadia Putri',
      payment: {
        id: 'pay-seed-088',
        method: 'EDC_BRI',
        reference_code: 'BRI-APPR-402918',
        amount_due: 88000,
        amount_received: 88000,
        change_amount: 0,
        received_by: 'Nadia Putri',
        paid_at: new Date(now - 25 * 3600000).toISOString()
      },
      items: [
        {
          id: 'item-s6',
          product_id: 'prod-02',
          product_name: 'Americano (Hot / Iced)',
          category_id: 'cat-coffee',
          unit_price: 26000,
          quantity: 2,
          station_id: 'BAR',
          line_total: 52000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: []
        },
        {
          id: 'item-s7',
          product_id: 'prod-10',
          product_name: 'Butter Croissant Fresh Bake',
          category_id: 'cat-dessert',
          unit_price: 28000,
          quantity: 1,
          station_id: 'KITCHEN',
          line_total: 28000,
          item_note: '',
          item_status: ITEM_STATUS.SERVED,
          modifiers: []
        }
      ]
    }
  ];
};

export const AppProvider = ({ children }) => {
  // Dynamic Staff Accounts (No. 11 — Managed by Super Admin)
  const [staffAccounts, setStaffAccounts] = useState(() => getLiveStaffAccounts());

  // Staff session stored per browser tab (sessionStorage)
  const [staffSession, setStaffSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STAFF);
      if (saved) {
        const parsed = JSON.parse(saved);
        const accounts = getLiveStaffAccounts();
        const valid = accounts.find(a => a.id === parsed.id && a.is_active !== false);
        if (valid) return valid;
      }
    } catch (e) {}
    return null;
  });

  const currentRole = staffSession?.role || USER_ROLES.CUSTOMER;
  const currentUser = staffSession || {
    id: 'guest-customer',
    name: 'Customer Meja',
    email: ''
  };

  // Dynamic Outlet / Store Config (editable by Super Admin)
  const [outletConfig, setOutletConfig] = useState(() => {
    const defaults = {
      ...DEFAULT_OUTLET_CONFIG,
      publicUrl: DEFAULT_OUTLET_CONFIG.publicUrl || 'https://okividyap.github.io/Suka-Latte',
      altPublicUrl: DEFAULT_OUTLET_CONFIG.altPublicUrl || 'http://192.168.18.61:3001',
      taxEnabled: true,
      taxRate: 0.10,
      serviceChargeEnabled: false,
      serviceChargeRate: 0.05,
      receiptFooter: 'Terima Kasih Telah Berkunjung!\nFollow IG: @sukalatte.id'
    };
    try {
      const saved = localStorage.getItem(STORAGE_OUTLET);
      if (saved) {
        const parsed = JSON.parse(saved);
        const migratedPublic =
          !parsed.publicUrl || parsed.publicUrl === 'https://sukalatte.com'
            ? defaults.publicUrl
            : parsed.publicUrl;
        const migratedAlt =
          !parsed.altPublicUrl || parsed.altPublicUrl === 'http://sukalatte.id'
            ? defaults.altPublicUrl
            : parsed.altPublicUrl;
        return {
          ...defaults,
          ...parsed,
          publicUrl: migratedPublic,
          altPublicUrl: migratedAlt
        };
      }
    } catch (e) {}
    return defaults;
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ORDERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return createSeedOrders();
  });

  const [tables, setTables] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TABLES);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DINING_TABLES.map(t => ({
      ...t,
      status: t.table_code === 'T05' ? 'WAITING_CONFIRMATION' : 'AVAILABLE',
      current_order_id: t.table_code === 'T05' ? 'ord-1001' : null
    }));
  });

  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PRODUCTS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return PRODUCTS;
  });

  const [cashShift, setCashShift] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SHIFT);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      ...INITIAL_CASH_SHIFT,
      shift_name: 'Shift Pagi',
      status: 'OPEN'
    };
  });

  const [closedShifts, setClosedShifts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CLOSED_SHIFTS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  const [dailyCashEntries, setDailyCashEntries] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DAILY_CASH);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'cash-exp-01',
        type: 'EXPENSE',
        category: 'Bahan Baku',
        description: 'Beli Es Batu Kristal (3 kantong)',
        amount: 36000,
        recorded_by: 'Siti Rahma',
        created_at: new Date(Date.now() - 90 * 60000).toISOString()
      },
      {
        id: 'cash-exp-02',
        type: 'EXPENSE',
        category: 'Utilitas & Galon',
        description: 'Isi Ulang Air Galon Mineral (2 galon)',
        amount: 16000,
        recorded_by: 'Siti Rahma',
        created_at: new Date(Date.now() - 45 * 60000).toISOString()
      }
    ];
  });

  // Staff Attendance Logs (No. 12 — Clock-In / Clock-Out)
  const [attendanceLogs, setAttendanceLogs] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ATTENDANCE);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'att-seed-01',
        staff_id: 'staff-biasa',
        staff_name: 'Siti Rahma',
        staff_role: USER_ROLES.STAFF,
        clock_in_at: new Date(Date.now() - 180 * 60000).toISOString(),
        clock_out_at: null,
        duration_minutes: null,
        notes: 'Shift Pagi (On Duty)'
      },
      {
        id: 'att-seed-02',
        staff_id: 'staff-barista',
        staff_name: 'Raka Pratama',
        staff_role: USER_ROLES.BARISTA,
        clock_in_at: new Date(Date.now() - 165 * 60000).toISOString(),
        clock_out_at: null,
        duration_minutes: null,
        notes: 'Barista Pagi (On Duty)'
      }
    ];
  });

  const [cloudConfig, setCloudConfig] = useState(() => tidbCloud.config);
  const [inventoryItems, setInventoryItems] = useState(() => inventoryService.items);
  const [printJobs, setPrintJobs] = useState(() => printGateway.printJobs);
  const [auditLogs, setAuditLogs] = useState(() => auditService.getLogs());
  const [activeReceiptPreview, setActiveReceiptPreview] = useState(null);

  const loginStaff = (account) => {
    if (account.is_active === false) return;
    setStaffSession(account);
    try {
      sessionStorage.setItem(SESSION_STAFF, JSON.stringify(account));
    } catch (e) {}
    auditService.log(account.name, 'STAFF_LOGIN', 'AUTH', account.id, `${account.name} (${account.label}) masuk ke Akun Server.`);
    setAuditLogs([...auditService.getLogs()]);
  };

  const logoutStaff = () => {
    if (staffSession) {
      auditService.log(staffSession.name, 'STAFF_LOGOUT', 'AUTH', staffSession.id, `${staffSession.name} keluar dari Akun Server.`);
      setAuditLogs([...auditService.getLogs()]);
    }
    setStaffSession(null);
    try {
      sessionStorage.removeItem(SESSION_STAFF);
    } catch (e) {}
  };

  const setCurrentRole = (newRole) => {
    const matched = staffAccounts.find(a => a.role === newRole && a.is_active !== false) || staffAccounts[0];
    if (matched) loginStaff(matched);
  };

  const applyRemotePayload = (payload, persistLocal = false) => {
    if (!payload || typeof payload !== 'object') return;
    if (Array.isArray(payload.orders)) setOrders(payload.orders);
    if (Array.isArray(payload.tables)) setTables(payload.tables);
    if (payload.cashShift && typeof payload.cashShift === 'object') setCashShift(payload.cashShift);
    if (Array.isArray(payload.closedShifts)) setClosedShifts(payload.closedShifts);
    if (Array.isArray(payload.products)) setProducts(payload.products);
    if (Array.isArray(payload.dailyCashEntries)) setDailyCashEntries(payload.dailyCashEntries);
    if (payload.outletConfig && typeof payload.outletConfig === 'object') setOutletConfig(payload.outletConfig);
    if (Array.isArray(payload.staffAccounts) && payload.staffAccounts.length > 0) setStaffAccounts(payload.staffAccounts);
    if (Array.isArray(payload.attendanceLogs)) setAttendanceLogs(payload.attendanceLogs);

    if (persistLocal) {
      try {
        if (Array.isArray(payload.orders)) localStorage.setItem(STORAGE_ORDERS, JSON.stringify(payload.orders));
        if (Array.isArray(payload.tables)) localStorage.setItem(STORAGE_TABLES, JSON.stringify(payload.tables));
        if (payload.cashShift && typeof payload.cashShift === 'object') localStorage.setItem(STORAGE_SHIFT, JSON.stringify(payload.cashShift));
        if (Array.isArray(payload.closedShifts)) localStorage.setItem(STORAGE_CLOSED_SHIFTS, JSON.stringify(payload.closedShifts));
        if (Array.isArray(payload.products)) localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(payload.products));
        if (Array.isArray(payload.dailyCashEntries)) localStorage.setItem(STORAGE_DAILY_CASH, JSON.stringify(payload.dailyCashEntries));
        if (payload.outletConfig && typeof payload.outletConfig === 'object') localStorage.setItem(STORAGE_OUTLET, JSON.stringify(payload.outletConfig));
        if (Array.isArray(payload.staffAccounts) && payload.staffAccounts.length > 0) localStorage.setItem(STORAGE_STAFF_ACCOUNTS, JSON.stringify(payload.staffAccounts));
        if (Array.isArray(payload.attendanceLogs)) localStorage.setItem(STORAGE_ATTENDANCE, JSON.stringify(payload.attendanceLogs));
      } catch (e) {}
    }

    inventoryService.reload();
    setInventoryItems([...inventoryService.items]);
    setPrintJobs([...printGateway.loadJobs()]);
    setAuditLogs([...auditService.loadLogs()]);
  };

  // Cross-tab BroadcastChannel + TiDB Cloud Serverless Realtime synchronization (No. 13)
  useEffect(() => {
    let channel;
    try {
      channel = new BroadcastChannel(BROADCAST_CHANNEL);
      channel.onmessage = (event) => {
        const { type, payload } = event.data;
        if (type === 'SYNC_ALL') {
          applyRemotePayload(payload, false);
          if (payload.event === 'NEW_QR_ORDER') {
            soundService.playNewOrderChime();
          } else if (payload.event === 'ORDER_CONFIRMED') {
            soundService.playPrinterBuzz();
          }
        }
      };
    } catch (e) {}

    let unsubscribeCloud = () => {};
    let cancelled = false;
    if (tidbCloud.isConfigured()) {
      tidbCloud.pullSnapshot(true).then(remote => {
        if (!cancelled && remote) applyRemotePayload(remote, true);
      });
      unsubscribeCloud = tidbCloud.subscribeRealtime((remote) => {
        if (cancelled) return;
        applyRemotePayload(remote, true);
        if (remote.event === 'NEW_QR_ORDER') soundService.playNewOrderChime();
      });
    }

    return () => {
      cancelled = true;
      if (channel) channel.close();
      unsubscribeCloud();
    };
  }, [cloudConfig.enabled, cloudConfig.apiUrl, cloudConfig.mode, cloudConfig.outletSlug]);

  const broadcastState = (overrides = {}, event = null) => {
    const nextOrders = overrides.orders || orders;
    const nextTables = overrides.tables || tables;
    const nextShift = overrides.cashShift || cashShift;
    const nextClosedShifts = overrides.closedShifts || closedShifts;
    const nextProducts = overrides.products || products;
    const nextCashEntries = overrides.dailyCashEntries || dailyCashEntries;
    const nextOutlet = overrides.outletConfig || outletConfig;
    const nextStaffAccounts = overrides.staffAccounts || staffAccounts;
    const nextAttendance = overrides.attendanceLogs || attendanceLogs;

    if (overrides.orders) setOrders(nextOrders);
    if (overrides.tables) setTables(nextTables);
    if (overrides.cashShift) setCashShift(nextShift);
    if (overrides.closedShifts) setClosedShifts(nextClosedShifts);
    if (overrides.products) setProducts(nextProducts);
    if (overrides.dailyCashEntries) setDailyCashEntries(nextCashEntries);
    if (overrides.outletConfig) setOutletConfig(nextOutlet);
    if (overrides.staffAccounts) setStaffAccounts(nextStaffAccounts);
    if (overrides.attendanceLogs) setAttendanceLogs(nextAttendance);

    const payload = {
      orders: nextOrders,
      tables: nextTables,
      cashShift: nextShift,
      closedShifts: nextClosedShifts,
      products: nextProducts,
      dailyCashEntries: nextCashEntries,
      outletConfig: nextOutlet,
      staffAccounts: nextStaffAccounts,
      attendanceLogs: nextAttendance,
      event
    };

    try {
      localStorage.setItem(STORAGE_ORDERS, JSON.stringify(nextOrders));
      localStorage.setItem(STORAGE_TABLES, JSON.stringify(nextTables));
      localStorage.setItem(STORAGE_SHIFT, JSON.stringify(nextShift));
      localStorage.setItem(STORAGE_CLOSED_SHIFTS, JSON.stringify(nextClosedShifts));
      localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(nextProducts));
      localStorage.setItem(STORAGE_DAILY_CASH, JSON.stringify(nextCashEntries));
      localStorage.setItem(STORAGE_OUTLET, JSON.stringify(nextOutlet));
      localStorage.setItem(STORAGE_STAFF_ACCOUNTS, JSON.stringify(nextStaffAccounts));
      localStorage.setItem(STORAGE_ATTENDANCE, JSON.stringify(nextAttendance));

      const channel = new BroadcastChannel(BROADCAST_CHANNEL);
      channel.postMessage({ type: 'SYNC_ALL', payload });
      channel.close();
    } catch (e) {}

    // Push to TiDB Cloud Serverless if configured
    if (tidbCloud.isConfigured()) {
      tidbCloud.pushSnapshot(payload, currentUser?.name || 'pos');
    }

    setInventoryItems([...inventoryService.items]);
    setPrintJobs([...printGateway.printJobs]);
    setAuditLogs([...auditService.getLogs()]);
  };

  // Helper to format cart items consistently
  const formatCartItems = (cartItems, isAddon = false) => {
    return cartItems.map(item => {
      let unitPrice = item.price;
      const modSnapshots = [];
      if (item.selectedModifiers) {
        Object.values(item.selectedModifiers).forEach(mod => {
          if (mod && mod.price_delta) unitPrice += mod.price_delta;
          if (mod) {
            modSnapshots.push({
              option_id: mod.id,
              option_name: mod.name,
              price_delta: mod.price_delta || 0
            });
          }
        });
      }
      const lineTotal = unitPrice * item.quantity;
      return {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        product_id: item.id,
        product_name: item.name,
        category_id: item.category_id,
        unit_price: unitPrice,
        quantity: item.quantity,
        station_id: item.station_id,
        line_total: lineTotal,
        item_note: item.notes || '',
        item_status: ITEM_STATUS.QUEUED,
        modifiers: modSnapshots,
        is_addon: isAddon,
        printed: false
      };
    });
  };

  // 1. Submit Order from Customer QR (Supports New Order OR Add-on into active Open Bill!)
  const submitCustomerOrder = (tableCode, cartItems, customerNote) => {
    const table = tables.find(t => t.table_code === tableCode) || tables[0];
    const existingActive = orders.find(
      o =>
        o.table_code === tableCode &&
        o.order_status !== ORDER_STATUS.COMPLETED &&
        o.order_status !== ORDER_STATUS.CANCELLED
    );

    if (existingActive) {
      // ADD-ON ORDER into the same active table bill!
      const newAddonItems = formatCartItems(cartItems, true);
      const mergedItems = [...existingActive.items, ...newAddonItems];
      const totals = calculateOrderTotals(mergedItems, outletConfig, existingActive.discount_total || 0);

      const updatedOrder = {
        ...existingActive,
        items: mergedItems,
        version: existingActive.version + 1,
        order_status: ORDER_STATUS.WAITING_CONFIRMATION,
        has_pending_addon: true,
        customer_note: customerNote
          ? existingActive.customer_note
            ? `${existingActive.customer_note} | Tambahan: ${customerNote}`
            : customerNote
          : existingActive.customer_note,
        ...totals
      };

      const updatedOrders = orders.map(o => o.id === existingActive.id ? updatedOrder : o);
      const updatedTables = tables.map(t =>
        t.table_code === tableCode ? { ...t, status: 'WAITING_CONFIRMATION' } : t
      );

      auditService.log(
        'Customer (QR Meja)',
        'ADDON_ORDER_SUBMITTED',
        'ORDER',
        updatedOrder.id,
        `Customer menambah ${newAddonItems.length} menu tambahan (Add-on) pada order #${updatedOrder.order_number} (${table.display_name})`
      );

      broadcastState({ orders: updatedOrders, tables: updatedTables }, 'NEW_QR_ORDER');
      soundService.playNewOrderChime();
      return updatedOrder;
    }

    // BRAND NEW ORDER
    const orderNumber = `CF-${Math.floor(10000 + Math.random() * 90000).toString().slice(-5)}`;
    const formattedItems = formatCartItems(cartItems, false);
    const totals = calculateOrderTotals(formattedItems, outletConfig, 0);

    const newOrder = {
      id: `ord-${Date.now()}`,
      order_number: orderNumber,
      order_type: 'DINE_IN',
      table_id: table.id,
      table_code: table.table_code,
      table_name: table.display_name,
      source: 'QR',
      order_status: ORDER_STATUS.WAITING_CONFIRMATION,
      payment_status: PAYMENT_STATUS.UNPAID,
      version: 1,
      customer_note: customerNote || '',
      ...totals,
      currency: outletConfig.currency || 'IDR',
      submitted_at: new Date().toISOString(),
      confirmed_at: null,
      served_at: null,
      completed_at: null,
      confirmed_by: null,
      items: formattedItems
    };

    const updatedOrders = [newOrder, ...orders];
    const updatedTables = tables.map(t =>
      t.table_code === tableCode
        ? { ...t, status: 'WAITING_CONFIRMATION', current_order_id: newOrder.id }
        : t
    );

    auditService.log(
      'Customer (QR Meja)',
      'ORDER_SUBMITTED',
      'ORDER',
      newOrder.id,
      `Customer submit order #${orderNumber} di ${table.display_name} senilai Rp ${newOrder.grand_total.toLocaleString('id-ID')}`
    );

    broadcastState({ orders: updatedOrders, tables: updatedTables }, 'NEW_QR_ORDER');
    soundService.playNewOrderChime();
    return newOrder;
  };

  // 2. Manual Order / Takeaway directly from POS (Cashier / Server)
  const createManualOrder = ({ orderType = 'TAKEAWAY', tableCode = null, customerName = '', cartItems, customerNote = '', staffName }) => {
    const isTakeaway = orderType === 'TAKEAWAY';
    const table = !isTakeaway ? tables.find(t => t.table_code === tableCode) : null;
    const orderNumber = `CF-${Math.floor(10000 + Math.random() * 90000).toString().slice(-5)}`;
    const formattedItems = formatCartItems(cartItems, false).map(i => ({ ...i, printed: true }));
    const totals = calculateOrderTotals(formattedItems, outletConfig, 0);
    const nowIso = new Date().toISOString();

    const newOrder = {
      id: `ord-${Date.now()}`,
      order_number: orderNumber,
      order_type: isTakeaway ? 'TAKEAWAY' : 'DINE_IN',
      table_id: table ? table.id : null,
      table_code: isTakeaway ? 'TA' : table?.table_code || 'T01',
      table_name: isTakeaway
        ? `Takeaway${customerName.trim() ? ` — ${customerName.trim()}` : ''}`
        : table?.display_name || 'Meja',
      source: 'POS',
      order_status: ORDER_STATUS.SENT_TO_STATIONS,
      payment_status: PAYMENT_STATUS.UNPAID,
      version: 1,
      customer_note: customerNote || '',
      ...totals,
      currency: outletConfig.currency || 'IDR',
      submitted_at: nowIso,
      confirmed_at: nowIso,
      served_at: null,
      completed_at: null,
      confirmed_by: staffName || currentUser.name,
      items: formattedItems
    };

    const printResult = printGateway.dispatchConfirmationPrintJobs(newOrder, outletConfig);
    soundService.playPrinterBuzz();
    inventoryService.consumeIngredientsForOrder(newOrder, staffName || currentUser.name);

    const updatedOrders = [newOrder, ...orders];
    const updatedTables = table
      ? tables.map(t => t.id === table.id ? { ...t, status: 'OCCUPIED', current_order_id: newOrder.id } : t)
      : tables;

    auditService.log(
      staffName || currentUser.name,
      'MANUAL_ORDER_CREATED',
      'ORDER',
      newOrder.id,
      `Order manual (${newOrder.order_type}) #${orderNumber} dibuat oleh staf (${newOrder.table_name}) senilai Rp ${newOrder.grand_total.toLocaleString('id-ID')}`
    );

    broadcastState({ orders: updatedOrders, tables: updatedTables }, 'ORDER_CONFIRMED');
    soundService.playSuccessChime();
    return { order: newOrder, printResult };
  };

  // 3. Add Items (Add-on) directly from POS into an existing active order
  const addItemsToOrder = (orderId, cartItems, staffName) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) return null;

    const newItems = formatCartItems(cartItems, true).map(i => ({ ...i, printed: true }));
    const mergedItems = [...existing.items, ...newItems];
    const totals = calculateOrderTotals(mergedItems, outletConfig, existing.discount_total || 0);

    const updatedOrder = {
      ...existing,
      items: mergedItems,
      version: existing.version + 1,
      order_status: ORDER_STATUS.SENT_TO_STATIONS,
      ...totals
    };

    // Only print newly added items with [TAMBAHAN / ADD-ON] banner
    const printResult = printGateway.dispatchConfirmationPrintJobs(updatedOrder, outletConfig, newItems, true);
    soundService.playPrinterBuzz();
    // Deduct stock ONLY for the new add-on items
    inventoryService.consumeIngredientsForOrder({ ...updatedOrder, items: newItems }, staffName || currentUser.name);

    const updatedOrders = orders.map(o => o.id === orderId ? updatedOrder : o);

    auditService.log(
      staffName || currentUser.name,
      'POS_ADDON_ITEMS_ADDED',
      'ORDER',
      orderId,
      `Staf menambahkan ${newItems.length} item tambahan pada order #${existing.order_number} (${existing.table_name})`
    );

    broadcastState({ orders: updatedOrders }, 'ORDER_CONFIRMED');
    soundService.playSuccessChime();
    return { order: updatedOrder, printResult };
  };

  // 4. Repeat Order & Confirmation by Service Staff (handles initial AND add-on confirmation!)
  const confirmOrder = (orderId, staffName, expectedVersion, editedItems = null) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) throw new Error('Order tidak ditemukan');

    if (existing.version !== expectedVersion) {
      throw new Error(`Konflik versi: Order telah diubah staf lain (v${existing.version}). Silakan muat ulang halaman.`);
    }

    const rawItems = editedItems || existing.items;
    const isAddonFlow = !!existing.has_pending_addon;
    const unprintedItems = isAddonFlow ? rawItems.filter(i => !i.printed) : rawItems;

    const finalizedItems = rawItems.map(i => ({
      ...i,
      line_total: (i.unit_price || i.price) * i.quantity,
      printed: true
    }));

    const totals = calculateOrderTotals(finalizedItems, outletConfig, existing.discount_total || 0);

    const confirmedOrder = {
      ...existing,
      items: finalizedItems,
      version: existing.version + 1,
      order_status: ORDER_STATUS.SENT_TO_STATIONS,
      has_pending_addon: false,
      confirmed_at: existing.confirmed_at || new Date().toISOString(),
      confirmed_by: staffName || currentUser.name,
      ...totals
    };

    const itemsToPrint = unprintedItems.length > 0 ? unprintedItems : finalizedItems;
    const printResult = printGateway.dispatchConfirmationPrintJobs(
      confirmedOrder,
      outletConfig,
      itemsToPrint,
      isAddonFlow
    );
    soundService.playPrinterBuzz();

    // Deduct stock ONLY for newly confirmed items
    inventoryService.consumeIngredientsForOrder(
      { ...confirmedOrder, items: itemsToPrint },
      staffName || currentUser.name
    );

    const updatedOrders = orders.map(o => o.id === orderId ? confirmedOrder : o);
    const updatedTables = tables.map(t =>
      t.id === confirmedOrder.table_id ? { ...t, status: 'OCCUPIED' } : t
    );

    auditService.log(
      staffName,
      isAddonFlow ? 'ADDON_CONFIRMED_AFTER_REPEAT' : 'ORDER_CONFIRMED_AFTER_REPEAT',
      'ORDER',
      orderId,
      `Repeat order selesai. Order #${confirmedOrder.order_number} dikonfirmasi (v${confirmedOrder.version}) dan dirutekan ke Bar & Kitchen.`,
      { version: existing.version },
      { version: confirmedOrder.version, items: confirmedOrder.items.length }
    );

    broadcastState({ orders: updatedOrders, tables: updatedTables }, 'ORDER_CONFIRMED');
    soundService.playSuccessChime();
    return { confirmedOrder, printResult };
  };

  // 5. Request Revision by Service Staff
  const requestRevision = (orderId, staffName, reason) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) return;

    const updatedOrder = {
      ...existing,
      order_status: ORDER_STATUS.REVISION_REQUESTED,
      version: existing.version + 1,
      revision_reason: reason
    };

    const updatedOrders = orders.map(o => o.id === orderId ? updatedOrder : o);

    auditService.log(
      staffName,
      'REVISION_REQUESTED',
      'ORDER',
      orderId,
      `Staf meminta revisi order #${existing.order_number}: ${reason}`
    );

    broadcastState({ orders: updatedOrders });
  };

  // 6. Void / Cancel Order (with Reason + Admin Authorization + Void Ticket + Stock Release!)
  const voidOrder = (orderId, reason, authorizedBy) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) throw new Error('Order tidak ditemukan');

    const wasInProduction = !!existing.confirmed_at;
    const voidedOrder = {
      ...existing,
      order_status: ORDER_STATUS.CANCELLED,
      payment_status: PAYMENT_STATUS.VOIDED,
      void_reason: reason || 'Dibatalkan',
      voided_by: authorizedBy || currentUser.name,
      voided_at: new Date().toISOString()
    };

    let voidPrintResult = null;
    if (wasInProduction) {
      voidPrintResult = printGateway.dispatchVoidPrintJobs(
        existing,
        voidedOrder.void_reason,
        voidedOrder.voided_by,
        outletConfig
      );
      soundService.playPrinterBuzz();
      // Return ingredients to inventory!
      inventoryService.releaseIngredientsForOrder(existing, voidedOrder.voided_by);
      if (voidPrintResult.jobs.length > 0) {
        setActiveReceiptPreview(voidPrintResult.jobs[0]);
      }
    }

    const updatedOrders = orders.map(o => o.id === orderId ? voidedOrder : o);
    const otherActiveOnSameTable = updatedOrders.some(
      o =>
        o.table_id &&
        o.table_id === existing.table_id &&
        o.id !== orderId &&
        o.order_status !== ORDER_STATUS.COMPLETED &&
        o.order_status !== ORDER_STATUS.CANCELLED
    );

    const updatedTables = existing.table_id && !otherActiveOnSameTable
      ? tables.map(t => t.id === existing.table_id ? { ...t, status: 'AVAILABLE', current_order_id: null } : t)
      : tables;

    auditService.log(
      voidedOrder.voided_by,
      'ORDER_VOIDED',
      'ORDER',
      orderId,
      `Order #${existing.order_number} (${existing.table_name}) DIBATALKAN/VOID. Alasan: "${voidedOrder.void_reason}".${wasInProduction ? ' Tiket [VOID] dicetak & stok bahan dikembalikan.' : ''}`
    );

    broadcastState({ orders: updatedOrders, tables: updatedTables }, 'ORDER_VOIDED');
    return { voidedOrder, voidPrintResult };
  };

  // 7. Move Table (Pindah Meja)
  const moveOrderTable = (orderId, targetTableCode, staffName) => {
    const existing = orders.find(o => o.id === orderId);
    const targetTable = tables.find(t => t.table_code === targetTableCode);
    if (!existing || !targetTable) throw new Error('Order atau meja tujuan tidak valid');

    const oldTableId = existing.table_id;
    const oldTableName = existing.table_name;

    const updatedOrder = {
      ...existing,
      order_type: 'DINE_IN',
      table_id: targetTable.id,
      table_code: targetTable.table_code,
      table_name: targetTable.display_name,
      version: existing.version + 1
    };

    const updatedOrders = orders.map(o => o.id === orderId ? updatedOrder : o);
    const updatedTables = tables.map(t => {
      if (t.id === oldTableId) return { ...t, status: 'AVAILABLE', current_order_id: null };
      if (t.id === targetTable.id) {
        return {
          ...t,
          status: existing.order_status === ORDER_STATUS.WAITING_CONFIRMATION ? 'WAITING_CONFIRMATION' : 'OCCUPIED',
          current_order_id: existing.id
        };
      }
      return t;
    });

    auditService.log(
      staffName || currentUser.name,
      'TABLE_MOVED',
      'ORDER',
      orderId,
      `Order #${existing.order_number} dipindahkan dari ${oldTableName} ke ${targetTable.display_name}`
    );

    broadcastState({ orders: updatedOrders, tables: updatedTables });
    return updatedOrder;
  };

  // 8. Split Bill (Pisah Tagihan per Item/Qty)
  const splitOrderBill = (orderId, splitQuantitiesMap, staffName) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) throw new Error('Order tidak ditemukan');

    const splitItems = [];
    const remainingItems = [];

    existing.items.forEach(item => {
      const splitQty = Math.min(item.quantity, Math.max(0, Number(splitQuantitiesMap[item.id]) || 0));
      const remainQty = item.quantity - splitQty;

      if (splitQty > 0) {
        splitItems.push({
          ...item,
          id: `${item.id}-sp-${Date.now()}`,
          quantity: splitQty,
          line_total: item.unit_price * splitQty
        });
      }
      if (remainQty > 0) {
        remainingItems.push({
          ...item,
          quantity: remainQty,
          line_total: item.unit_price * remainQty
        });
      }
    });

    if (splitItems.length === 0 || remainingItems.length === 0) {
      throw new Error('Pilih sebagian item untuk dipisah (tidak boleh kosong atau semua item).');
    }

    const splitCount = orders.filter(o => o.parent_order_id === existing.id).length + 1;
    const splitTotals = calculateOrderTotals(splitItems, outletConfig, 0);
    const remainingTotals = calculateOrderTotals(remainingItems, outletConfig, existing.discount_total || 0);

    const newSplitOrder = {
      ...existing,
      id: `ord-split-${Date.now()}`,
      parent_order_id: existing.id,
      order_number: `${existing.order_number}-S${splitCount}`,
      table_name: `${existing.table_name} (Split #${splitCount})`,
      items: splitItems,
      discount_total: 0,
      discount_reason: '',
      ...splitTotals,
      version: 1
    };

    const updatedParentOrder = {
      ...existing,
      items: remainingItems,
      ...remainingTotals,
      version: existing.version + 1
    };

    const updatedOrders = [
      newSplitOrder,
      ...orders.map(o => o.id === existing.id ? updatedParentOrder : o)
    ];

    auditService.log(
      staffName || currentUser.name,
      'BILL_SPLIT_CREATED',
      'ORDER',
      newSplitOrder.id,
      `Split bill dibuat dari #${existing.order_number} -> #${newSplitOrder.order_number} (${splitItems.length} menu, Rp ${newSplitOrder.grand_total.toLocaleString('id-ID')})`
    );

    broadcastState({ orders: updatedOrders });
    return newSplitOrder;
  };

  // 9. Update individual item production status (Bar / Kitchen)
  const updateItemStatus = (orderId, itemId, newStatus, staffName) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) return;

    const updatedItems = existing.items.map(i =>
      i.id === itemId ? { ...i, item_status: newStatus } : i
    );

    let newOrderStatus = existing.order_status;
    const allReady = updatedItems.every(i => i.item_status === ITEM_STATUS.READY || i.item_status === ITEM_STATUS.SERVED);
    const anyPreparing = updatedItems.some(i => i.item_status === ITEM_STATUS.PREPARING);
    const anyReady = updatedItems.some(i => i.item_status === ITEM_STATUS.READY);

    if (allReady) newOrderStatus = ORDER_STATUS.READY;
    else if (anyReady) newOrderStatus = ORDER_STATUS.PARTIALLY_READY;
    else if (anyPreparing) newOrderStatus = ORDER_STATUS.PREPARING;

    const updatedOrder = { ...existing, items: updatedItems, order_status: newOrderStatus };
    const updatedOrders = orders.map(o => o.id === orderId ? updatedOrder : o);

    auditService.log(
      staffName,
      'ITEM_STATUS_CHANGED',
      'ORDER_ITEM',
      itemId,
      `Status item diubah menjadi ${newStatus} pada order #${existing.order_number}`
    );

    broadcastState({ orders: updatedOrders });
  };

  // 10. Mark Order as Served
  const markOrderServed = (orderId, staffName) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) return;

    const updatedOrder = {
      ...existing,
      order_status: ORDER_STATUS.SERVED,
      served_at: new Date().toISOString()
    };

    const updatedOrders = orders.map(o => o.id === orderId ? updatedOrder : o);
    auditService.log(staffName, 'ORDER_SERVED', 'ORDER', orderId, `Pesanan #${existing.order_number} telah disajikan ke ${existing.table_name}`);
    broadcastState({ orders: updatedOrders });
  };

  // 11. Cashier Multi-Method Payment Settlement (CASH, QRIS, EDC BRI & Complimentary!)
  const processCashPayment = (orderId, amountReceived, cashierName, paymentOptions = {}) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) throw new Error('Order tidak ditemukan');

    const {
      paymentMethod = 'CASH', // 'CASH' | 'QRIS' | 'EDC_BRI'
      referenceCode = '',
      discountType = 'NONE', // 'NONE' | 'PERCENT' | 'FIXED' | 'COMPLIMENTARY'
      discountValue = 0,
      discountReason = '',
      authorizedBy = null
    } = paymentOptions;

    const isComplimentary = discountType === 'COMPLIMENTARY';
    let computedDiscount = existing.discount_total || 0;
    if (discountType === 'PERCENT') {
      const pct = Math.min(100, Math.max(0, Number(discountValue) || 0));
      computedDiscount = Math.round(existing.subtotal * (pct / 100));
    } else if (discountType === 'FIXED') {
      computedDiscount = Math.max(0, Math.round(Number(discountValue) || 0));
    } else if (discountType === 'NONE') {
      computedDiscount = 0;
    }

    const finalTotals = calculateOrderTotals(existing.items, outletConfig, computedDiscount, isComplimentary);
    const effectiveMethod = isComplimentary ? 'COMPLIMENTARY' : paymentMethod;
    const isCash = effectiveMethod === 'CASH';

    const received = isComplimentary
      ? 0
      : isCash
      ? Math.round(Number(amountReceived) || 0)
      : finalTotals.grand_total;

    if (isCash && received < finalTotals.grand_total) {
      throw new Error(`Uang diterima (Rp ${received.toLocaleString('id-ID')}) kurang dari total tagihan (Rp ${finalTotals.grand_total.toLocaleString('id-ID')}).`);
    }

    const changeAmount = isCash ? received - finalTotals.grand_total : 0;
    const paidAt = new Date().toISOString();

    const finalRefCode =
      effectiveMethod === 'QRIS'
        ? referenceCode.trim() || `QRIS-${Date.now().toString().slice(-6)}`
        : effectiveMethod === 'EDC_BRI'
        ? referenceCode.trim() || `BRI-${Date.now().toString().slice(-6)}`
        : '';

    const paymentRecord = {
      id: `pay-${Date.now()}`,
      order_id: existing.id,
      method: effectiveMethod,
      reference_code: finalRefCode,
      amount_due: finalTotals.grand_total,
      amount_received: received,
      change_amount: changeAmount,
      payment_status: PAYMENT_STATUS.PAID,
      received_by: cashierName || currentUser.name,
      authorized_by: authorizedBy,
      paid_at: paidAt
    };

    const completedOrder = {
      ...existing,
      ...finalTotals,
      is_complimentary: isComplimentary,
      discount_reason: discountReason || existing.discount_reason || (isComplimentary ? 'Complimentary / Gratis' : ''),
      order_status: ORDER_STATUS.COMPLETED,
      payment_status: PAYMENT_STATUS.PAID,
      completed_at: paidAt,
      payment: paymentRecord
    };

    // Hanya pembayaran TUNAI (CASH) yang menambah uang fisik di laci kasir!
    const updatedShift = {
      ...cashShift,
      expected_cash: cashShift.expected_cash + (isCash ? finalTotals.grand_total : 0)
    };

    const receiptJob = printGateway.generateReceiptTicket(completedOrder, paymentRecord, false, outletConfig);
    setActiveReceiptPreview(receiptJob);
    soundService.playSuccessChime();

    const updatedOrders = orders.map(o => o.id === orderId ? completedOrder : o);
    const stillHasActiveOnTable = updatedOrders.some(
      o =>
        o.table_id &&
        o.table_id === existing.table_id &&
        o.id !== orderId &&
        o.order_status !== ORDER_STATUS.COMPLETED &&
        o.order_status !== ORDER_STATUS.CANCELLED
    );

    const updatedTables = existing.table_id && !stillHasActiveOnTable
      ? tables.map(t => t.id === existing.table_id ? { ...t, status: 'AVAILABLE', current_order_id: null } : t)
      : tables;

    const methodLabel =
      effectiveMethod === 'QRIS'
        ? `QRIS (${finalRefCode})`
        : effectiveMethod === 'EDC_BRI'
        ? `EDC BRI (${finalRefCode})`
        : effectiveMethod === 'COMPLIMENTARY'
        ? 'COMPLIMENTARY'
        : 'CASH';

    auditService.log(
      cashierName,
      isComplimentary ? 'ORDER_COMPLIMENTARY_SETTLED' : `PAYMENT_${effectiveMethod}_COMPLETED`,
      'PAYMENT',
      paymentRecord.id,
      isComplimentary
        ? `Order #${existing.order_number} diselesaikan sebagai COMPLIMENTARY (Gratis Rp 0). Otorisasi: ${authorizedBy}. Alasan: ${completedOrder.discount_reason}`
        : `Pembayaran ${methodLabel} order #${existing.order_number} lunas Rp ${finalTotals.grand_total.toLocaleString('id-ID')}${finalTotals.discount_total > 0 ? ` (Diskon Rp ${finalTotals.discount_total.toLocaleString('id-ID')})` : ''}.${isCash ? ` Diterima Rp ${received.toLocaleString('id-ID')}, Kembalian Rp ${changeAmount.toLocaleString('id-ID')}.` : ''}`
    );

    broadcastState({ orders: updatedOrders, tables: updatedTables, cashShift: updatedShift }, 'PAYMENT_COMPLETED');
    return { completedOrder, paymentRecord, receiptJob };
  };

  // 12. Open & Close Cash Shift (Shift Pagi / Sore) + Z-Report Printing
  const openCashShift = (shiftName, openingCash, notes, staffName) => {
    const newShift = {
      id: `shift-${Date.now()}`,
      shift_name: shiftName || 'Shift Pagi',
      status: 'OPEN',
      opened_by: staffName || currentUser.name,
      closed_by: null,
      opening_cash: Math.max(0, Math.round(Number(openingCash) || 0)),
      expected_cash: Math.max(0, Math.round(Number(openingCash) || 0)),
      actual_cash: null,
      opened_at: new Date().toISOString(),
      closed_at: null,
      notes: notes || ''
    };

    auditService.log(
      newShift.opened_by,
      'CASH_SHIFT_OPENED',
      'CASH_SHIFT',
      newShift.id,
      `Buka ${newShift.shift_name} dengan modal awal Rp ${newShift.opening_cash.toLocaleString('id-ID')}`
    );

    broadcastState({ cashShift: newShift });
    return newShift;
  };

  const closeCashShift = (actualCash, notes, recapSummary, staffName) => {
    const actualNum = Math.max(0, Math.round(Number(actualCash) || 0));
    const closedRecord = {
      ...cashShift,
      status: 'CLOSED',
      closed_by: staffName || currentUser.name,
      closed_at: new Date().toISOString(),
      expected_cash: recapSummary.expectedCash,
      actual_cash: actualNum,
      difference: actualNum - recapSummary.expectedCash,
      sales_income: recapSummary.salesIncome,
      other_income: recapSummary.otherIncome,
      total_expense: recapSummary.totalExpense,
      completed_orders: recapSummary.completedCount,
      void_orders: recapSummary.voidCount,
      bar_qty: recapSummary.barQty,
      kitchen_qty: recapSummary.kitchenQty,
      close_notes: notes || ''
    };

    const updatedClosedShifts = [closedRecord, ...closedShifts];
    const zReportJob = printGateway.generateZReportTicket(
      {
        ...recapSummary,
        shiftName: closedRecord.shift_name,
        cashierName: closedRecord.closed_by,
        actualCash: actualNum
      },
      outletConfig
    );

    setActiveReceiptPreview(zReportJob);
    soundService.playSuccessChime();

    auditService.log(
      closedRecord.closed_by,
      'CASH_SHIFT_CLOSED',
      'CASH_SHIFT',
      closedRecord.id,
      `Tutup ${closedRecord.shift_name}. Kas seharusnya Rp ${closedRecord.expected_cash.toLocaleString('id-ID')}, Uang fisik Rp ${actualNum.toLocaleString('id-ID')}, Selisih Rp ${closedRecord.difference.toLocaleString('id-ID')}.`
    );

    broadcastState({ cashShift: closedRecord, closedShifts: updatedClosedShifts });
    return { closedRecord, zReportJob };
  };

  const printZReport = (recapSummary) => {
    const job = printGateway.generateZReportTicket(recapSummary, outletConfig);
    setActiveReceiptPreview(job);
    soundService.playPrinterBuzz();
    setPrintJobs([...printGateway.printJobs]);
    return job;
  };

  // 13. Manual Reprint (Bar, Kitchen, or Cashier Receipt)
  const reprintTicket = (orderId, stationCode, staffName) => {
    const existing = orders.find(o => o.id === orderId);
    if (!existing) return null;

    const job = printGateway.reprintStationTicket(existing, stationCode, outletConfig);
    soundService.playPrinterBuzz();

    auditService.log(
      staffName || currentUser.name,
      'TICKET_REPRINTED',
      'PRINT_JOB',
      job.id,
      `Cetak ulang [REPRINT] ${stationCode} untuk order #${existing.order_number}`
    );

    setPrintJobs([...printGateway.printJobs]);
    setActiveReceiptPreview(job);
    return job;
  };

  // 14. Menu Management (KHUSUS ADMIN & SUPER ADMIN)
  const addProduct = (productData, staffName) => {
    if (!isAdminOrSuperAdmin(currentRole)) return null;
    const newProd = {
      id: `prod-${Date.now()}`,
      name: productData.name.trim(),
      category_id: productData.category_id || 'cat-coffee',
      station_id: productData.station_id || 'BAR',
      price: Math.max(0, Math.round(Number(productData.price) || 0)),
      description: productData.description?.trim() || '',
      image_path: productData.image_path?.trim() || 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=600&q=80',
      is_available: productData.is_available !== false,
      modifier_group_ids: productData.modifier_group_ids || (productData.station_id === 'BAR' ? ['mod-grp-size', 'mod-grp-sugar', 'mod-grp-ice'] : []),
      sort_order: products.length + 1,
    };

    const updatedProducts = [...products, newProd];
    auditService.log(staffName || currentUser.name, 'PRODUCT_CREATED', 'PRODUCT', newProd.id, `Menu baru: ${newProd.name} (Rp ${newProd.price.toLocaleString('id-ID')})`);
    broadcastState({ products: updatedProducts }, 'PRODUCTS_UPDATED');
    return newProd;
  };

  const updateProduct = (productId, updates, staffName) => {
    if (!isAdminOrSuperAdmin(currentRole)) return null;
    const existing = products.find(p => p.id === productId);
    if (!existing) return null;

    const updatedProducts = products.map(p =>
      p.id === productId
        ? { ...p, ...updates, price: updates.price !== undefined ? Math.max(0, Math.round(Number(updates.price) || 0)) : p.price }
        : p
    );

    auditService.log(staffName || currentUser.name, 'PRODUCT_UPDATED', 'PRODUCT', productId, `Menu diubah: ${existing.name} -> ${updates.name || existing.name} (Rp ${(updates.price ?? existing.price).toLocaleString('id-ID')})`);
    broadcastState({ products: updatedProducts }, 'PRODUCTS_UPDATED');
    return updatedProducts.find(p => p.id === productId);
  };

  const deleteProduct = (productId, staffName) => {
    if (!isAdminOrSuperAdmin(currentRole)) return;
    const existing = products.find(p => p.id === productId);
    if (!existing) return;

    const updatedProducts = products.filter(p => p.id !== productId);
    auditService.log(staffName || currentUser.name, 'PRODUCT_DELETED', 'PRODUCT', productId, `Menu dihapus: ${existing.name}`);
    broadcastState({ products: updatedProducts }, 'PRODUCTS_UPDATED');
  };

  const toggleProductAvailability = (productId, staffName) => {
    if (!isAdminOrSuperAdmin(currentRole)) return;
    const target = products.find(p => p.id === productId);
    if (!target) return;

    const updatedProducts = products.map(p => p.id === productId ? { ...p, is_available: !p.is_available } : p);
    auditService.log(staffName || currentUser.name, 'PRODUCT_AVAILABILITY_CHANGED', 'PRODUCT', productId, `Ketersediaan ${target.name} -> ${!target.is_available ? 'TERSEDIA' : 'SOLD OUT'}`);
    broadcastState({ products: updatedProducts }, 'PRODUCTS_UPDATED');
  };

  // 15. Inventory Management Actions
  const addInventoryItem = (itemData, staffName) => {
    const item = inventoryService.addItem(itemData, staffName || currentUser.name);
    broadcastState({}, 'INVENTORY_UPDATED');
    return item;
  };

  const restockInventoryItem = (itemId, addQty, reason, staffName) => {
    const item = inventoryService.restockItem(itemId, addQty, reason, staffName || currentUser.name);
    broadcastState({}, 'INVENTORY_UPDATED');
    return item;
  };

  const adjustInventoryItem = (itemId, newQty, reason, staffName) => {
    const item = inventoryService.adjustStock(itemId, newQty, reason, staffName || currentUser.name);
    broadcastState({}, 'INVENTORY_UPDATED');
    return item;
  };

  // 16. Daily Cash Entries (Pemasukan Lain & Pengeluaran Harian)
  const addDailyCashEntry = ({ type, category, description, amount }, staffName) => {
    const numericAmount = Math.max(0, Math.round(Number(amount) || 0));
    if (!description?.trim() || numericAmount <= 0) return null;

    const entry = {
      id: `cash-${type === 'INCOME' ? 'inc' : 'exp'}-${Date.now()}`,
      type: type === 'INCOME' ? 'INCOME' : 'EXPENSE',
      category: category || (type === 'INCOME' ? 'Pemasukan Lain' : 'Operasional'),
      description: description.trim(),
      amount: numericAmount,
      recorded_by: staffName || currentUser.name,
      created_at: new Date().toISOString()
    };

    const updatedEntries = [entry, ...dailyCashEntries];
    auditService.log(
      entry.recorded_by,
      entry.type === 'INCOME' ? 'DAILY_INCOME_RECORDED' : 'DAILY_EXPENSE_RECORDED',
      'CASH_FLOW',
      entry.id,
      `${entry.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'} harian: ${entry.description} (${entry.category}) Rp ${entry.amount.toLocaleString('id-ID')}`
    );

    broadcastState({ dailyCashEntries: updatedEntries }, 'DAILY_CASH_UPDATED');
    return entry;
  };

  const deleteDailyCashEntry = (entryId, staffName) => {
    const existing = dailyCashEntries.find(e => e.id === entryId);
    if (!existing) return;

    const updatedEntries = dailyCashEntries.filter(e => e.id !== entryId);
    auditService.log(staffName || currentUser.name, 'DAILY_CASH_ENTRY_DELETED', 'CASH_FLOW', entryId, `Catatan kas dihapus: ${existing.description}`);
    broadcastState({ dailyCashEntries: updatedEntries }, 'DAILY_CASH_UPDATED');
  };

  // 17. Update Store Profile & Tax/Service Charge Settings (KHUSUS SUPER ADMIN)
  const updateOutletConfig = (updates, staffName) => {
    if (currentRole !== USER_ROLES.SUPER_ADMIN) return null;
    const nextConfig = { ...outletConfig, ...updates };
    auditService.log(
      staffName || currentUser.name,
      'STORE_SETTINGS_UPDATED',
      'OUTLET',
      nextConfig.id,
      `Pengaturan toko diperbarui: ${nextConfig.name} (PB1: ${nextConfig.taxEnabled ? `${Math.round(nextConfig.taxRate * 100)}%` : 'OFF'}, Service: ${nextConfig.serviceChargeEnabled ? `${Math.round(nextConfig.serviceChargeRate * 100)}%` : 'OFF'})`
    );
    broadcastState({ outletConfig: nextConfig }, 'OUTLET_UPDATED');
    return nextConfig;
  };

  // 18. Manajemen Akun Staf & Ubah PIN (No. 11 — KHUSUS SUPER ADMIN)
  const getRoleMetadata = (role) => {
    switch (role) {
      case USER_ROLES.SUPER_ADMIN:
        return { label: 'Super Admin (Owner)', scope: 'Akses Penuh: Kelola Staf, Profil Toko & Cloud, Edit Menu, Inventori, Report Bulanan & Harian, POS' };
      case USER_ROLES.ADMIN:
        return { label: 'Admin / Manager', scope: 'Edit Menu, Inventori, Report Bulanan & Harian, Rekap, History, Absensi, POS' };
      case USER_ROLES.STAFF:
        return { label: 'Staf Biasa (Server & Kasir)', scope: 'Layanan Customer, Repeat Order, Kirim Order, Absensi, History & Report Harian' };
      case USER_ROLES.BARISTA:
        return { label: 'Barista (Stasiun Bar)', scope: 'Stasiun Bar KDS (Minuman) & Absensi' };
      case USER_ROLES.KITCHEN:
        return { label: 'Kitchen Staff (Dapur)', scope: 'Stasiun Kitchen KDS (Makanan) & Absensi' };
      default:
        return { label: role, scope: '' };
    }
  };

  const addStaffAccount = ({ name, email, role, pin }, actorName) => {
    if (currentRole !== USER_ROLES.SUPER_ADMIN) return null;
    const meta = getRoleMetadata(role);
    const newAcc = {
      id: `staff-${Date.now()}`,
      name: name.trim(),
      email: email?.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@coffeeflow.id`,
      role,
      label: meta.label,
      scope: meta.scope,
      pin: String(pin).trim(),
      is_active: true
    };
    const updated = [...staffAccounts, newAcc];
    auditService.log(actorName || currentUser.name, 'STAFF_ACCOUNT_CREATED', 'STAFF', newAcc.id, `Akun staf baru dibuat: ${newAcc.name} (${newAcc.label})`);
    broadcastState({ staffAccounts: updated }, 'STAFF_UPDATED');
    return newAcc;
  };

  const updateStaffAccount = (staffId, updates, actorName) => {
    if (currentRole !== USER_ROLES.SUPER_ADMIN) return null;
    const existing = staffAccounts.find(s => s.id === staffId);
    if (!existing) return null;

    const nextRole = updates.role || existing.role;
    const meta = getRoleMetadata(nextRole);
    const updated = staffAccounts.map(s =>
      s.id === staffId
        ? {
            ...s,
            ...updates,
            role: nextRole,
            label: meta.label,
            scope: meta.scope,
            pin: updates.pin !== undefined ? String(updates.pin).trim() : s.pin
          }
        : s
    );

    auditService.log(actorName || currentUser.name, 'STAFF_ACCOUNT_UPDATED', 'STAFF', staffId, `Akun staf diubah: ${existing.name} -> ${updates.name || existing.name} (${meta.label})`);
    broadcastState({ staffAccounts: updated }, 'STAFF_UPDATED');

    if (staffSession?.id === staffId) {
      const refreshed = updated.find(s => s.id === staffId);
      if (refreshed) {
        setStaffSession(refreshed);
        try { sessionStorage.setItem(SESSION_STAFF, JSON.stringify(refreshed)); } catch (e) {}
      }
    }
    return updated.find(s => s.id === staffId);
  };

  const toggleStaffAccountActive = (staffId, actorName) => {
    if (currentRole !== USER_ROLES.SUPER_ADMIN) return;
    if (staffId === staffSession?.id) return; // Prevent locking self out
    const target = staffAccounts.find(s => s.id === staffId);
    if (!target) return;

    const updated = staffAccounts.map(s =>
      s.id === staffId ? { ...s, is_active: s.is_active === false ? true : false } : s
    );
    auditService.log(actorName || currentUser.name, 'STAFF_STATUS_TOGGLED', 'STAFF', staffId, `Akun ${target.name} diubah menjadi ${target.is_active === false ? 'AKTIF' : 'NONAKTIF'}`);
    broadcastState({ staffAccounts: updated }, 'STAFF_UPDATED');
  };

  // 19. Absensi Staf — Clock-In / Clock-Out dengan Verifikasi PIN (No. 12)
  const clockInStaff = (staffId, pin, notes = '') => {
    const acc = staffAccounts.find(s => s.id === staffId && s.is_active !== false);
    if (!acc) throw new Error('Akun staf tidak ditemukan atau nonaktif.');
    if (acc.pin !== String(pin).trim()) throw new Error(`PIN salah untuk ${acc.name}.`);

    const alreadyOpen = attendanceLogs.find(a => a.staff_id === staffId && !a.clock_out_at);
    if (alreadyOpen) throw new Error(`${acc.name} sudah melakukan Clock-In dan masih berstatus On Duty.`);

    const record = {
      id: `att-${Date.now()}`,
      staff_id: acc.id,
      staff_name: acc.name,
      staff_role: acc.role,
      clock_in_at: new Date().toISOString(),
      clock_out_at: null,
      duration_minutes: null,
      notes: notes.trim() || 'Masuk Kerja'
    };

    const updated = [record, ...attendanceLogs];
    auditService.log(acc.name, 'STAFF_CLOCK_IN', 'ATTENDANCE', record.id, `${acc.name} (${acc.label}) melakukan Clock-In masuk kerja.`);
    broadcastState({ attendanceLogs: updated }, 'ATTENDANCE_UPDATED');
    soundService.playSuccessChime();
    return record;
  };

  const clockOutStaff = (staffId, pin, notes = '') => {
    const acc = staffAccounts.find(s => s.id === staffId);
    if (!acc) throw new Error('Akun staf tidak ditemukan.');
    if (acc.pin !== String(pin).trim()) throw new Error(`PIN salah untuk ${acc.name}.`);

    const openRecord = attendanceLogs.find(a => a.staff_id === staffId && !a.clock_out_at);
    if (!openRecord) throw new Error(`${acc.name} belum melakukan Clock-In.`);

    const outIso = new Date().toISOString();
    const durationMin = Math.max(1, Math.round((new Date(outIso).getTime() - new Date(openRecord.clock_in_at).getTime()) / 60000));

    const updated = attendanceLogs.map(a =>
      a.id === openRecord.id
        ? {
            ...a,
            clock_out_at: outIso,
            duration_minutes: durationMin,
            notes: notes.trim() ? `${a.notes} | Pulang: ${notes.trim()}` : a.notes
          }
        : a
    );

    auditService.log(acc.name, 'STAFF_CLOCK_OUT', 'ATTENDANCE', openRecord.id, `${acc.name} melakukan Clock-Out (Durasi: ${Math.floor(durationMin / 60)}j ${durationMin % 60}m).`);
    broadcastState({ attendanceLogs: updated }, 'ATTENDANCE_UPDATED');
    soundService.playSuccessChime();
    return updated.find(a => a.id === openRecord.id);
  };

  // 20. TiDB Cloud Configuration (No. 13 — KHUSUS SUPER ADMIN)
  const saveCloudConfig = (newCfg) => {
    if (currentRole !== USER_ROLES.SUPER_ADMIN) return null;
    const saved = tidbCloud.saveConfig(newCfg);
    setCloudConfig({ ...saved });
    auditService.log(currentUser?.name, 'CLOUD_CONFIG_UPDATED', 'CLOUD', 'tidb_cloud', `Konfigurasi TiDB Cloud diperbarui (${saved.enabled ? 'AKTIF' : 'NONAKTIF'}).`);
    return saved;
  };

  const testCloudConnection = async () => {
    return await tidbCloud.testConnection();
  };

  const syncFromCloudNow = async () => {
    const remote = await tidbCloud.pullSnapshot(true);
    if (remote) {
      applyRemotePayload(remote, true);
      return true;
    }
    return false;
  };

  const pushToCloudNow = async () => {
    if (!tidbCloud.isConfigured()) return false;
    const payload = {
      orders,
      tables,
      cashShift,
      closedShifts,
      products,
      dailyCashEntries,
      outletConfig,
      staffAccounts,
      attendanceLogs,
      event: 'MANUAL_PUSH'
    };
    return await tidbCloud.pushSnapshot(payload, currentUser?.name || 'pos');
  };

  // 21. Reset Demo Data
  const resetAllDemoData = () => {
    [
      STORAGE_ORDERS,
      STORAGE_TABLES,
      STORAGE_SHIFT,
      STORAGE_CLOSED_SHIFTS,
      STORAGE_PRODUCTS,
      STORAGE_DAILY_CASH,
      STORAGE_OUTLET,
      STORAGE_STAFF_ACCOUNTS,
      STORAGE_ATTENDANCE,
      'coffeeflow_inventory_items',
      'coffeeflow_stock_movements',
      'coffeeflow_print_jobs',
      'coffeeflow_audit_logs'
    ].forEach(k => localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <AppContext.Provider
      value={{
        staffAccounts,
        addStaffAccount,
        updateStaffAccount,
        toggleStaffAccountActive,
        attendanceLogs,
        clockInStaff,
        clockOutStaff,
        cloudConfig,
        saveCloudConfig,
        testCloudConnection,
        syncFromCloudNow,
        pushToCloudNow,
        staffSession,
        loginStaff,
        logoutStaff,
        currentRole,
        setCurrentRole,
        currentUser,
        outletConfig,
        updateOutletConfig,
        orders,
        tables,
        categories: CATEGORIES,
        products,
        modifierGroups: MODIFIER_GROUPS,
        cashShift,
        closedShifts,
        openCashShift,
        closeCashShift,
        printZReport,
        dailyCashEntries,
        inventoryItems,
        printJobs,
        auditLogs,
        activeReceiptPreview,
        setActiveReceiptPreview,
        submitCustomerOrder,
        createManualOrder,
        addItemsToOrder,
        confirmOrder,
        requestRevision,
        voidOrder,
        moveOrderTable,
        splitOrderBill,
        updateItemStatus,
        markOrderServed,
        processCashPayment,
        reprintTicket,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductAvailability,
        addInventoryItem,
        restockInventoryItem,
        adjustInventoryItem,
        addDailyCashEntry,
        deleteDailyCashEntry,
        resetAllDemoData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
