import React, { createContext, useContext, useState, useEffect } from 'react';
import { TABLES } from '../data/tablesData';
import { MENU_ITEMS } from '../data/menuData';
import { soundService } from '../services/soundService';
import { printService } from '../services/printService';

const OrderContext = createContext();

const BROADCAST_CHANNEL_NAME = 'restoku_pos_realtime_v1';
const STORAGE_KEY_ORDERS = 'restoku_orders_store';
const STORAGE_KEY_TABLES = 'restoku_tables_store';

export const OrderProvider = ({ children }) => {
  // Initial seed orders for immediate live testing
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ORDERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}

    return [
      {
        id: 'ord-1042',
        tableId: '05',
        tableName: 'Meja 05',
        status: 'pending_approval', // pending_approval | cooking | ready | paid | cancelled
        createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        waiterName: null,
        items: [
          {
            id: 'food-01',
            name: 'Nasi Goreng Spesial RestoKu',
            category: 'makanan',
            station: 'kitchen',
            price: 35000,
            quantity: 2,
            selectedModifiers: { spiciness: 'Level 2 (Pedas)', eggType: 'Telur Mata Sapi (Setengah Matang)' },
            notes: 'Tanpa kol, sambal dipisah'
          },
          {
            id: 'snack-01',
            name: 'Crispy French Fries Bolognese',
            category: 'snack',
            station: 'kitchen',
            price: 26000,
            quantity: 1,
            selectedModifiers: { dip: 'Saus Bolognese + Mayonnaise' },
            notes: ''
          },
          {
            id: 'drink-01',
            name: 'Iced Kopi Susu Gula Aren Barista',
            category: 'minuman',
            station: 'bar',
            price: 25000,
            quantity: 2,
            selectedModifiers: { sugar: 'Less Sweet (70%)', ice: 'Normal Ice' },
            notes: ''
          },
          {
            id: 'drink-02',
            name: 'Iced Lychee Tea Sparkling',
            category: 'minuman',
            station: 'bar',
            price: 24000,
            quantity: 1,
            selectedModifiers: { sugar: 'Normal Sugar', ice: 'Normal Ice' },
            notes: 'Minta sedotan kertas'
          }
        ],
        notes: 'Pelanggan minta minuman disajikan duluan'
      }
    ];
  });

  const [tables, setTables] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TABLES);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return TABLES.map(t => ({
      ...t,
      status: t.id === '05' ? 'pending_approval' : 'available',
      currentOrderId: t.id === '05' ? 'ord-1042' : null
    }));
  });

  // Recent print dispatches for visual inspection
  const [lastDispatchedTickets, setLastDispatchedTickets] = useState(null);
  const [activePreviewTicket, setActivePreviewTicket] = useState(null);

  // Cross-tab real-time sync with BroadcastChannel
  useEffect(() => {
    let channel;
    try {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (event) => {
        const { type, payload } = event.data;
        if (type === 'SYNC_ORDERS') {
          setOrders(payload.orders);
          setTables(payload.tables);
          if (payload.action === 'NEW_CUSTOMER_ORDER') {
            soundService.playNewOrderChime();
          } else if (payload.action === 'ORDER_CONFIRMED_PRINT') {
            soundService.playPrinterBuzz();
          }
        }
      };
    } catch (e) {
      console.warn('BroadcastChannel not supported:', e);
    }

    return () => {
      if (channel) channel.close();
    };
  }, []);

  // Save to localStorage & broadcast
  const syncState = (newOrders, newTables, action = null) => {
    setOrders(newOrders);
    setTables(newTables);
    try {
      localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(newOrders));
      localStorage.setItem(STORAGE_KEY_TABLES, JSON.stringify(newTables));
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage({
        type: 'SYNC_ORDERS',
        payload: { orders: newOrders, tables: newTables, action }
      });
      channel.close();
    } catch (e) {}
  };

  // 1. Customer submits order (NO PAYMENT - Status: pending_approval)
  const submitCustomerOrder = (tableId, cartItems, customerNotes = '') => {
    const table = tables.find(t => t.id === tableId) || { id: tableId, name: `Meja ${tableId}` };
    const orderId = `ord-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder = {
      id: orderId,
      tableId,
      tableName: table.name,
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
      waiterName: null,
      items: cartItems,
      notes: customerNotes
    };

    const updatedOrders = [newOrder, ...orders.filter(o => o.tableId !== tableId || o.status === 'paid')];
    const updatedTables = tables.map(t =>
      t.id === tableId ? { ...t, status: 'pending_approval', currentOrderId: orderId } : t
    );

    syncState(updatedOrders, updatedTables, 'NEW_CUSTOMER_ORDER');
    soundService.playNewOrderChime();
    return newOrder;
  };

  // 2. Waiter repeats order and confirms: [KONFIRMASI & CETAK TERPISAH]
  const confirmAndPrintOrder = (orderId, waiterName = 'Staf Waiter', editedItems = null) => {
    const existingOrder = orders.find(o => o.id === orderId);
    if (!existingOrder) return null;

    const confirmedOrder = {
      ...existingOrder,
      items: editedItems || existingOrder.items,
      waiterName,
      status: 'cooking', // Dispatched to Kitchen & Bar
      confirmedAt: new Date().toISOString()
    };

    // Auto-split thermal printing dispatch
    const printResult = printService.dispatchAutoSplitPrint(confirmedOrder);
    setLastDispatchedTickets(printResult);
    soundService.playPrinterBuzz();
    setTimeout(() => {
      soundService.playSuccessChime();
    }, 400);

    const updatedOrders = orders.map(o => o.id === orderId ? confirmedOrder : o);
    const updatedTables = tables.map(t =>
      t.id === confirmedOrder.tableId ? { ...t, status: 'occupied' } : t
    );

    syncState(updatedOrders, updatedTables, 'ORDER_CONFIRMED_PRINT');
    return { order: confirmedOrder, printResult };
  };

  // 3. Update order item (during repeat order or kitchen status)
  const updateOrderItems = (orderId, newItems) => {
    const updatedOrders = orders.map(o => o.id === orderId ? { ...o, items: newItems } : o);
    syncState(updatedOrders, tables);
  };

  // 4. Update order status (e.g. marked as 'ready' by kitchen/bar)
  const setOrderStatus = (orderId, newStatus) => {
    const updatedOrders = orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o);
    syncState(updatedOrders, tables);
  };

  // 5. Cashier payment settlement & Close Table
  const settleBillAndCloseTable = (orderId, paymentMethod = 'QRIS Dinamis', cashierName = 'Kasir 01') => {
    const existingOrder = orders.find(o => o.id === orderId);
    if (!existingOrder) return null;

    const paidOrder = {
      ...existingOrder,
      status: 'paid',
      paidAt: new Date().toISOString(),
      paymentMethod,
      cashierName
    };

    // Print cashier customer receipt
    const cashierBill = printService.generateCashierBill(paidOrder, { method: paymentMethod, cashierName });
    setActivePreviewTicket(cashierBill);
    soundService.playSuccessChime();

    const updatedOrders = orders.map(o => o.id === orderId ? paidOrder : o);
    const updatedTables = tables.map(t =>
      t.id === existingOrder.tableId ? { ...t, status: 'available', currentOrderId: null } : t
    );

    syncState(updatedOrders, updatedTables, 'BILL_SETTLED');
    return cashierBill;
  };

  // 6. Reset all demo data
  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY_ORDERS);
    localStorage.removeItem(STORAGE_KEY_TABLES);
    window.location.reload();
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        tables,
        menuItems: MENU_ITEMS,
        submitCustomerOrder,
        confirmAndPrintOrder,
        updateOrderItems,
        setOrderStatus,
        settleBillAndCloseTable,
        lastDispatchedTickets,
        setLastDispatchedTickets,
        activePreviewTicket,
        setActivePreviewTicket,
        resetDemoData
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const useOrder = () => useContext(OrderContext);
