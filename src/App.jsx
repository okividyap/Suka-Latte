import React from 'react';
import { HashRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { USER_ROLES, isAdminOrSuperAdmin } from './constants/orderStatus';
import PortalLanding from './components/PortalLanding';
import CustomerQRMenu from './components/customer/CustomerQRMenu';
import ServerLogin from './components/server/ServerLogin';
import ServerLayout from './components/server/ServerLayout';
import PosDashboard from './components/pos/PosDashboard';
import BarKds from './components/production/BarKds';
import KitchenKds from './components/production/KitchenKds';
import MenuManagement from './components/admin/MenuManagement';
import InventoryManagement from './components/admin/InventoryManagement';
import QrTablesManager from './components/admin/QrTablesManager';
import ReportsManagement from './components/admin/ReportsManagement';
import SalesHistory from './components/admin/SalesHistory';
import SalesRecap from './components/admin/SalesRecap';
import StoreSettings from './components/admin/StoreSettings';
import StaffManagement from './components/admin/StaffManagement';
import StaffAttendance from './components/admin/StaffAttendance';
import AuditLogViewer from './components/admin/AuditLogViewer';
import PrinterGatewaySettings from './components/admin/PrinterGatewaySettings';
import VirtualReceiptModal from './components/common/VirtualReceiptModal';
import { Lock } from 'lucide-react';

function AccessDeniedCard({ featureName, requiredLabel, currentLabel }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="bg-white max-w-md w-full rounded-3xl border border-red-200 shadow-lg p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 mx-auto flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-lg font-black text-stone-900">Akses Ditolak</h2>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            <b>{featureName}</b> hanya dapat diakses oleh akun <b>{requiredLabel}</b>.
            <br />
            Akun aktif Anda saat ini: <b>{currentLabel}</b>.
          </p>
        </div>
        <Link
          to="/server/pos"
          className="inline-block bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition"
        >
          Kembali ke POS &amp; Layanan Customer
        </Link>
      </div>
    </div>
  );
}

function AdminOnlyRoute({ children, featureName = 'Fitur ini' }) {
  const { currentRole, staffSession } = useApp();
  if (!isAdminOrSuperAdmin(currentRole)) {
    return (
      <AccessDeniedCard
        featureName={featureName}
        requiredLabel="Admin dan Super Admin"
        currentLabel={staffSession?.label || currentRole}
      />
    );
  }
  return children;
}

function SuperAdminOnlyRoute({ children, featureName = 'Pengaturan Toko' }) {
  const { currentRole, staffSession } = useApp();
  if (currentRole !== USER_ROLES.SUPER_ADMIN) {
    return (
      <AccessDeniedCard
        featureName={featureName}
        requiredLabel="Super Admin (Owner)"
        currentLabel={staffSession?.label || currentRole}
      />
    );
  }
  return children;
}

function AppRoutes() {
  const { activeReceiptPreview, setActiveReceiptPreview } = useApp();

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans selection:bg-amber-600 selection:text-white">
      <Routes>
        {/* Portal Pilih Sistem (Sistem 1: QR Customer vs Sistem 2: Akun Server) */}
        <Route path="/" element={<PortalLanding />} />

        {/* SISTEM 1: QR MENU CUSTOMER (Standalone — HANYA Makanan & Minuman, tanpa Navbar Server) */}
        <Route path="/customer" element={<Navigate to="/customer/T05" replace />} />
        <Route path="/customer/:tableCode" element={<CustomerQRMenu />} />

        {/* SISTEM 2: AKUN SERVER (Login Staf + RBAC Ketat) */}
        <Route path="/server/login" element={<ServerLogin />} />
        <Route path="/server" element={<ServerLayout />}>
          <Route index element={<Navigate to="/server/pos" replace />} />
          <Route path="pos" element={<PosDashboard />} />
          <Route path="attendance" element={<StaffAttendance />} />
          <Route path="history" element={<SalesHistory />} />
          <Route path="recap" element={<SalesRecap />} />
          <Route path="reports" element={<ReportsManagement />} />
          <Route
            path="staff"
            element={
              <SuperAdminOnlyRoute featureName="Manajemen Akun Staf & PIN">
                <StaffManagement />
              </SuperAdminOnlyRoute>
            }
          />
          <Route
            path="menu"
            element={
              <AdminOnlyRoute featureName="Edit & Manajemen Menu">
                <MenuManagement />
              </AdminOnlyRoute>
            }
          />
          <Route
            path="inventory"
            element={
              <AdminOnlyRoute featureName="Sistem Inventori & Bahan Baku">
                <InventoryManagement />
              </AdminOnlyRoute>
            }
          />
          <Route path="bar" element={<BarKds />} />
          <Route path="kitchen" element={<KitchenKds />} />
          <Route
            path="qr-tables"
            element={
              <AdminOnlyRoute featureName="QR Code Meja">
                <QrTablesManager />
              </AdminOnlyRoute>
            }
          />
          <Route
            path="audit"
            element={
              <AdminOnlyRoute featureName="Audit Trail Log">
                <AuditLogViewer />
              </AdminOnlyRoute>
            }
          />
          <Route
            path="gateway"
            element={
              <AdminOnlyRoute featureName="Pengaturan Printer Gateway">
                <PrinterGatewaySettings />
              </AdminOnlyRoute>
            }
          />
          <Route
            path="settings"
            element={
              <SuperAdminOnlyRoute featureName="Pengaturan Profil Toko & Pajak">
                <StoreSettings />
              </SuperAdminOnlyRoute>
            }
          />
        </Route>

        {/* Redirect rute lama ke jalur /server/* yang terproteksi */}
        <Route path="/pos" element={<Navigate to="/server/pos" replace />} />
        <Route path="/history" element={<Navigate to="/server/history" replace />} />
        <Route path="/recap" element={<Navigate to="/server/recap" replace />} />
        <Route path="/menu" element={<Navigate to="/server/menu" replace />} />
        <Route path="/inventory" element={<Navigate to="/server/inventory" replace />} />
        <Route path="/bar" element={<Navigate to="/server/bar" replace />} />
        <Route path="/kitchen" element={<Navigate to="/server/kitchen" replace />} />
        <Route path="/reports" element={<Navigate to="/server/reports" replace />} />
        <Route path="/audit" element={<Navigate to="/server/audit" replace />} />
        <Route path="/gateway" element={<Navigate to="/server/gateway" replace />} />
        <Route path="/settings" element={<Navigate to="/server/settings" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Global ESC/POS Thermal Paper Preview Modal */}
      {activeReceiptPreview && (
        <VirtualReceiptModal
          key={activeReceiptPreview.id || 'receipt-preview'}
          ticket={activeReceiptPreview}
          onClose={() => setActiveReceiptPreview(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <HashRouter>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </HashRouter>
    </AppErrorBoundary>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan saat menampilkan halaman.'
    };
  }

  componentDidCatch(error) {
    console.error('[CoffeeFlow POS ErrorBoundary]', error);
  }

  handleResetAndReload = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {}
    window.location.hash = '#/';
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-stone-900 border border-red-800/60 rounded-3xl p-7 shadow-2xl space-y-4 text-center">
            <h2 className="text-lg font-black text-white">Terjadi Gangguan Tampilan</h2>
            <p className="text-xs text-stone-300 leading-relaxed">
              Aplikasi mendeteksi kendala teknis atau data cache lama yang tidak cocok.
            </p>
            <div className="bg-stone-950 border border-stone-800 rounded-xl p-3 text-left font-mono text-[11px] text-red-400 break-words">
              {this.state.errorMessage}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                onClick={() => {
                  window.location.hash = '#/';
                  window.location.reload();
                }}
                className="flex-1 bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition"
              >
                Muat Ulang Halaman
              </button>
              <button
                onClick={this.handleResetAndReload}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs py-2.5 px-4 rounded-xl transition"
              >
                Reset Cache &amp; Buka Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
