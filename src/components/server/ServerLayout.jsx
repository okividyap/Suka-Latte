import React, { useState, useEffect } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import {
  Coffee,
  Monitor,
  ChefHat,
  Package,
  BarChart3,
  ShieldCheck,
  Printer,
  RotateCcw,
  Clock,
  UtensilsCrossed,
  QrCode,
  LogOut,
  History,
  ClipboardList,
  Store,
  Users,
  Fingerprint,
  Menu,
  X,
  Database
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ORDER_STATUS, USER_ROLES, isAdminOrSuperAdmin } from '../../constants/orderStatus';

// Isolated clock component so the sidebar NEVER re-renders every second
function LiveClock({ timezone = 'Asia/Makassar', compact = false }) {
  const [witaTime, setWitaTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setWitaTime(
        now.toLocaleTimeString('id-ID', {
          timeZone: timezone || 'Asia/Makassar',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }) + ' WITA'
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [timezone]);

  if (compact) {
    return <span>{witaTime}</span>;
  }

  return (
    <span className="text-amber-400 font-mono font-bold flex items-center space-x-1">
      <Clock className="w-3 h-3 flex-shrink-0" />
      <span>{witaTime}</span>
    </span>
  );
}

// Top-level Sidebar component so React preserves its DOM and scroll position cleanly
function ServerSidebar({
  outletConfig,
  cloudConfig,
  staffSession,
  activeAccounts,
  roleBadgeLabel,
  isSuperAdmin,
  isAdmin,
  isStaff,
  isBarista,
  isKitchen,
  waitingConfirmCount,
  lowStockCount,
  onDutyCount,
  onCloseMobile,
  onRoleSwitch,
  onLogout,
  onResetDemo
}) {
  const navLinkClass = ({ isActive }) =>
    `w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition ${
      isActive
        ? 'bg-amber-600 text-white shadow-md shadow-amber-900/40'
        : 'text-stone-300 hover:text-white hover:bg-stone-800/90'
    }`;

  return (
    <div className="flex flex-col h-full max-h-full min-h-0 bg-stone-950 text-stone-100 select-none">
      {/* Brand & Clock Header (Fixed top) */}
      <div className="p-4 border-b border-stone-800/90 space-y-2.5 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-600 flex items-center justify-center text-white shadow-md flex-shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-black text-sm text-white truncate">{outletConfig.name}</p>
              <span className={`inline-block text-[9px] font-black px-1.5 py-0.5 rounded border uppercase mt-0.5 ${
                isAdmin
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
              }`}>
                {roleBadgeLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[10px] bg-stone-900 px-2.5 py-1.5 rounded-lg border border-stone-800">
          <LiveClock timezone={outletConfig.timezone} />
          <span className={`flex items-center space-x-1 font-bold ${cloudConfig?.enabled ? 'text-blue-400' : 'text-stone-500'}`}>
            <Database className="w-3 h-3" />
            <span>{cloudConfig?.enabled ? 'TiDB' : 'Lokal'}</span>
          </span>
        </div>
      </div>

      {/* Scrollable Vertical Navigation (min-h-0 + overflow-y-auto + touch smooth) */}
      <nav
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-4"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {/* OPERASIONAL */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1">
            Operasional
          </p>

          {(isAdmin || isStaff) && (
            <NavLink to="/server/pos" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <Monitor className="w-4 h-4 flex-shrink-0" />
                <span>POS &amp; Order</span>
              </span>
              {waitingConfirmCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-black bg-red-500 text-white rounded-full animate-pulse">
                  {waitingConfirmCount}
                </span>
              )}
            </NavLink>
          )}

          {(isAdmin || isStaff || isBarista) && (
            <NavLink to="/server/bar" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <Coffee className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Bar KDS</span>
              </span>
            </NavLink>
          )}

          {(isAdmin || isStaff || isKitchen) && (
            <NavLink to="/server/kitchen" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <ChefHat className="w-4 h-4 text-orange-400 flex-shrink-0" />
                <span>Kitchen KDS</span>
              </span>
            </NavLink>
          )}

          <NavLink to="/server/attendance" onClick={onCloseMobile} className={navLinkClass}>
            <span className="flex items-center space-x-2.5">
              <Fingerprint className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Absensi Staf</span>
            </span>
            <span className="text-[10px] font-mono bg-stone-800 text-emerald-300 px-1.5 py-0.5 rounded">
              {onDutyCount}
            </span>
          </NavLink>
        </div>

        {/* LAPORAN & REKAP */}
        {(isAdmin || isStaff) && (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1">
              Laporan &amp; Rekap
            </p>

            <NavLink to="/server/history" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <History className="w-4 h-4 flex-shrink-0" />
                <span>History Penjualan</span>
              </span>
            </NavLink>

            <NavLink to="/server/recap" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <ClipboardList className="w-4 h-4 flex-shrink-0" />
                <span>Rekap &amp; Z-Report</span>
              </span>
            </NavLink>

            <NavLink to="/server/reports" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <BarChart3 className="w-4 h-4 flex-shrink-0" />
                <span>{isAdmin ? 'Laporan Keuangan' : 'Report Harian'}</span>
              </span>
            </NavLink>
          </div>
        )}

        {/* MANAJEMEN (ADMIN & SUPER ADMIN) */}
        {isAdmin && (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1">
              Manajemen Admin
            </p>

            <NavLink to="/server/menu" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <UtensilsCrossed className="w-4 h-4 flex-shrink-0" />
                <span>Edit Menu</span>
              </span>
            </NavLink>

            <NavLink to="/server/inventory" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <Package className="w-4 h-4 flex-shrink-0" />
                <span>Inventori &amp; BOM</span>
              </span>
              {lowStockCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-black bg-red-500 text-white rounded-full">
                  {lowStockCount}
                </span>
              )}
            </NavLink>

            <NavLink to="/server/qr-tables" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <QrCode className="w-4 h-4 flex-shrink-0" />
                <span>QR Code Meja</span>
              </span>
            </NavLink>

            <NavLink to="/server/gateway" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <Printer className="w-4 h-4 flex-shrink-0" />
                <span>Print Gateway</span>
              </span>
            </NavLink>

            <NavLink to="/server/audit" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                <span>Audit Log</span>
              </span>
            </NavLink>
          </div>
        )}

        {/* KHUSUS SUPER ADMIN */}
        {isSuperAdmin && (
          <div className="space-y-1 pb-2">
            <p className="px-3 text-[10px] font-black uppercase tracking-wider text-emerald-500 mb-1">
              Super Admin
            </p>

            <NavLink to="/server/staff" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <Users className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Akun Staf &amp; PIN</span>
              </span>
            </NavLink>

            <NavLink to="/server/settings" onClick={onCloseMobile} className={navLinkClass}>
              <span className="flex items-center space-x-2.5">
                <Store className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Toko &amp; Cloud</span>
              </span>
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom Staff Switcher & Logout (Fixed bottom) */}
      <div className="p-3 border-t border-stone-800 space-y-2 bg-stone-900/60 flex-shrink-0">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-stone-400 px-1 block">Ganti Akun Aktif:</span>
          <select
            value={staffSession.id}
            onChange={(e) => onRoleSwitch(e.target.value)}
            className="w-full bg-stone-950 border border-stone-700 text-amber-300 text-[11px] font-bold rounded-xl px-2.5 py-2 focus:outline-none cursor-pointer"
          >
            {activeAccounts.map(acc => (
              <option key={acc.id} value={acc.id} className="bg-stone-900 text-white">
                {acc.label} — {acc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 flex items-center justify-center space-x-1.5 py-2 bg-red-950/60 hover:bg-red-900 text-red-200 border border-red-800/50 rounded-xl text-xs font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              onClick={onResetDemo}
              className="p-2 bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-amber-400 rounded-xl transition"
              title="Reset Data Demo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ServerLayout() {
  const {
    staffAccounts,
    staffSession,
    loginStaff,
    logoutStaff,
    orders,
    inventoryItems,
    attendanceLogs,
    outletConfig,
    cloudConfig,
    resetAllDemoData
  } = useApp();

  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!staffSession) {
    return <Navigate to="/server/login" replace />;
  }

  const role = staffSession.role;
  const isSuperAdmin = role === USER_ROLES.SUPER_ADMIN;
  const isAdmin = isAdminOrSuperAdmin(role);
  const isStaff = role === USER_ROLES.STAFF;
  const isBarista = role === USER_ROLES.BARISTA;
  const isKitchen = role === USER_ROLES.KITCHEN;

  const activeAccounts = (staffAccounts || []).filter(a => a.is_active !== false);
  const waitingConfirmCount = (orders || []).filter(o => o.order_status === ORDER_STATUS.WAITING_CONFIRMATION).length;
  const lowStockCount = (inventoryItems || []).filter(i => i.stock_quantity <= i.minimum_stock).length;
  const onDutyCount = (attendanceLogs || []).filter(a => !a.clock_out_at).length;

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logoutStaff();
    navigate('/server/login');
  };

  const handleRoleSwitch = (accountId) => {
    const found = activeAccounts.find(a => a.id === accountId);
    if (!found) return;
    loginStaff(found);
    setMobileMenuOpen(false);
    if (found.role === USER_ROLES.BARISTA) navigate('/server/bar');
    else if (found.role === USER_ROLES.KITCHEN) navigate('/server/kitchen');
    else if (found.role === USER_ROLES.STAFF) navigate('/server/pos');
  };

  const roleBadgeLabel =
    role === USER_ROLES.SUPER_ADMIN
      ? 'SUPER ADMIN'
      : role === USER_ROLES.ADMIN
      ? 'ADMIN'
      : role === USER_ROLES.STAFF
      ? 'STAF BIASA'
      : role;

  const sidebarProps = {
    outletConfig,
    cloudConfig,
    staffSession,
    activeAccounts,
    roleBadgeLabel,
    isSuperAdmin,
    isAdmin,
    isStaff,
    isBarista,
    isKitchen,
    waitingConfirmCount,
    lowStockCount,
    onDutyCount,
    onCloseMobile: () => setMobileMenuOpen(false),
    onRoleSwitch: handleRoleSwitch,
    onLogout: handleLogout,
    onResetDemo: resetAllDemoData
  };

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex bg-stone-100">
      {/* LEFT FIXED SIDEBAR FOR TABLET LANDSCAPE & DESKTOP (md+) */}
      <aside className="hidden md:flex md:w-60 lg:w-64 flex-shrink-0 h-full min-h-0 border-r border-stone-800 shadow-2xl z-30">
        <div className="w-full h-full min-h-0">
          <ServerSidebar {...sidebarProps} />
        </div>
      </aside>

      {/* MOBILE / PORTRAIT DRAWER OVERLAY (< md) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden h-[100dvh] bg-black/70 backdrop-blur-sm">
          <div className="w-72 max-w-[82vw] h-full max-h-[100dvh] min-h-0 shadow-2xl flex flex-col">
            <ServerSidebar {...sidebarProps} />
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* RIGHT WIDE LANDSCAPE WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        {/* Compact Mobile Topbar (Hidden on Tablet Landscape md+) */}
        <div className="md:hidden bg-stone-950 text-white px-4 py-3 flex items-center justify-between border-b border-stone-800 flex-shrink-0">
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-400"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="font-black text-sm leading-none">{outletConfig.name}</p>
              <p className="text-[10px] text-amber-400 font-mono mt-0.5">
                {roleBadgeLabel} • <LiveClock timezone={outletConfig.timezone} compact />
              </p>
            </div>
          </div>

          {waitingConfirmCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-black bg-red-500 text-white rounded-full">
              {waitingConfirmCount} Repeat
            </span>
          )}
        </div>

        {/* Main Scrollable Viewport */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
