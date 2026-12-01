import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Coffee, Monitor, ChefHat, Package, BarChart3, ShieldCheck, Printer, RotateCcw, Clock, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { USER_ROLES, ORDER_STATUS } from '../constants/orderStatus';
import { OUTLET_CONFIG } from '../data/seedData';

export default function Navbar() {
  const { currentRole, setCurrentRole, orders, resetAllDemoData } = useApp();
  const [witaTime, setWitaTime] = useState('');

  // Live clock in Asia/Makassar (WITA)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setWitaTime(now.toLocaleTimeString('id-ID', {
        timeZone: OUTLET_CONFIG.timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }) + ' WITA');
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const waitingConfirmCount = orders.filter(o => o.order_status === ORDER_STATUS.WAITING_CONFIRMATION).length;
  const inProductionCount = orders.filter(o =>
    o.order_status === ORDER_STATUS.SENT_TO_STATIONS ||
    o.order_status === ORDER_STATUS.PREPARING ||
    o.order_status === ORDER_STATUS.PARTIALLY_READY
  ).length;

  return (
    <header className="sticky top-0 z-40 bg-stone-900 text-stone-100 border-b border-stone-800 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Outlet Info */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-stone-950 font-black shadow-md shadow-amber-600/30">
              <Coffee className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-black text-lg text-white tracking-tight">CoffeeFlow POS</span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  v1.0
                </span>
              </div>
              <div className="flex items-center space-x-2 text-[11px] text-stone-400">
                <span>{OUTLET_CONFIG.name}</span>
                <span>•</span>
                <span className="text-amber-400 font-mono font-medium flex items-center space-x-1">
                  <Clock className="w-3 h-3 inline mr-0.5" />
                  {witaTime}
                </span>
              </div>
            </div>
          </div>

          {/* Role Switcher Pill (PRD Section 3 RBAC) */}
          <div className="hidden lg:flex items-center space-x-1.5 bg-stone-950/80 px-2.5 py-1.5 rounded-xl border border-stone-800 text-xs">
            <UserCheck className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] text-stone-400">Role Aktif:</span>
            <select
              value={currentRole}
              onChange={(e) => setCurrentRole(e.target.value)}
              className="bg-transparent text-amber-300 font-bold text-xs focus:outline-none cursor-pointer"
            >
              <option value={USER_ROLES.OWNER} className="bg-stone-900 text-white">Owner / Super Admin</option>
              <option value={USER_ROLES.CASHIER} className="bg-stone-900 text-white">Cashier (Kasir)</option>
              <option value={USER_ROLES.SERVICE} className="bg-stone-900 text-white">Service Staff (Waiter)</option>
              <option value={USER_ROLES.BARISTA} className="bg-stone-900 text-white">Barista (Stasiun Bar)</option>
              <option value={USER_ROLES.KITCHEN} className="bg-stone-900 text-white">Kitchen Staff (Dapur)</option>
              <option value={USER_ROLES.CUSTOMER} className="bg-stone-900 text-white">Customer (QR Meja)</option>
            </select>
          </div>

          {/* Navigation Items */}
          <nav className="flex items-center space-x-1 sm:space-x-1.5">
            <NavLink
              to="/customer/T05"
              className={({ isActive }) =>
                `flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800'
                }`
              }
            >
              <Coffee className="w-3.5 h-3.5" />
              <span className="hidden md:inline">QR Menu</span>
            </NavLink>

            <NavLink
              to="/pos"
              className={({ isActive }) =>
                `relative flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800'
                }`
              }
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>POS</span>
              {waitingConfirmCount > 0 && (
                <span className="flex items-center justify-center px-1.5 py-0.2 text-[10px] font-black text-white bg-red-500 rounded-full animate-bounce">
                  {waitingConfirmCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/bar"
              className={({ isActive }) =>
                `flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800'
                }`
              }
            >
              <Coffee className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Bar KDS</span>
            </NavLink>

            <NavLink
              to="/kitchen"
              className={({ isActive }) =>
                `flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800'
                }`
              }
            >
              <ChefHat className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Kitchen</span>
            </NavLink>

            <NavLink
              to="/inventory"
              className={({ isActive }) =>
                `p-2 rounded-xl text-stone-300 hover:text-white hover:bg-stone-800 transition ${
                  isActive ? 'bg-stone-800 text-amber-400' : ''
                }`
              }
              title="Inventori & BOM Resep"
            >
              <Package className="w-4 h-4" />
            </NavLink>

            <NavLink
              to="/reports"
              className={({ isActive }) =>
                `p-2 rounded-xl text-stone-300 hover:text-white hover:bg-stone-800 transition ${
                  isActive ? 'bg-stone-800 text-amber-400' : ''
                }`
              }
              title="Laporan & Shift Kasir"
            >
              <BarChart3 className="w-4 h-4" />
            </NavLink>

            <NavLink
              to="/audit"
              className={({ isActive }) =>
                `p-2 rounded-xl text-stone-300 hover:text-white hover:bg-stone-800 transition ${
                  isActive ? 'bg-stone-800 text-amber-400' : ''
                }`
              }
              title="Audit Trail Log"
            >
              <ShieldCheck className="w-4 h-4" />
            </NavLink>

            <NavLink
              to="/gateway"
              className={({ isActive }) =>
                `p-2 rounded-xl text-stone-300 hover:text-white hover:bg-stone-800 transition ${
                  isActive ? 'bg-stone-800 text-amber-400' : ''
                }`
              }
              title="Print Gateway (LAN / Wi-Fi)"
            >
              <Printer className="w-4 h-4" />
            </NavLink>

            <button
              onClick={resetAllDemoData}
              className="p-2 text-stone-400 hover:text-red-400 hover:bg-stone-800 rounded-xl transition"
              title="Reset Data Demo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
