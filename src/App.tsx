import React, {useCallback, useState} from 'react';
import {Bell, X} from 'lucide-react';
import type {ExitNotification} from './types/parking';
import {useParkingRealtime} from './hooks/useParkingRealtime';
import {ParkirLogo} from './components/BrandAssets';
import {UserMobileApp} from './components/UserMobileApp';
import {AdminDashboard} from './components/AdminDashboard';
import {GateScannerTerminal} from './components/GateScannerTerminal';
import {PWAInstallButton} from './components/PWAInstallButton';
import {formatDurationText, formatRupiah, formatTimeWib} from './utils/format';

type WorkspaceMode = 'pengguna' | 'admin' | 'gerbang';

export default function App() {
  const [mode, setMode] = useState<WorkspaceMode>('pengguna');
  const [liveToast, setLiveToast] = useState<ExitNotification | null>(null);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);

  const handleVehicleExited = useCallback((notification: ExitNotification) => {
    setLiveToast(notification);
  }, []);

  const {
    state,
    loading,
    error,
    wsConnected,
    refreshState,
    checkInParking,
    payParking,
    checkoutVehicle,
    updateTariffRule,
    markAllNotificationsRead,
    submitIssueReport,
    updateProfile,
  } = useParkingRealtime(handleVehicleExited);

  const unreadCount = state
    ? state.notifications.filter((n) => !n.read).length
    : 0;

  if (loading && !state) {
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex flex-col items-center justify-center p-6">
        <ParkirLogo size="lg" />
        <p className="mt-4 text-sm font-semibold text-slate-700">
          Memuat Sistem Parkir Arjawinangun...
        </p>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex flex-col items-center justify-center p-6 text-center">
        <ParkirLogo size="md" />
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Koneksi Server Terputus
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-md">
          {error || 'Tidak dapat memuat data Parkir Arjawinangun.'}
        </p>
        <button
          type="button"
          onClick={refreshState}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#0D6B3F] text-white text-sm font-semibold"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F5]">
      {/* TOP BAR CONTRACT: 3-Zone Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMode('pengguna');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <ParkirLogo size="sm" />
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#0D6B3F]">
              Parkir Arjawinangun
            </span>
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Navigasi Utama"
            className="flex items-center gap-4 sm:gap-7 text-sm font-semibold overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setMode('pengguna')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                mode === 'pengguna'
                  ? 'border-[#0D6B3F] text-[#0D6B3F]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Aplikasi Pengguna
            </button>
            <button
              type="button"
              onClick={() => setMode('admin')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                mode === 'admin'
                  ? 'border-[#0D6B3F] text-[#0D6B3F]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Dashboard Admin
            </button>
            <button
              type="button"
              onClick={() => setMode('gerbang')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                mode === 'gerbang'
                  ? 'border-[#0D6B3F] text-[#0D6B3F]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Gerbang QR
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action — Real-Time Admin Exit Notification Trigger */}
          <div className="shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifDrawerOpen((o) => !o)}
              className="px-3.5 py-2 rounded-lg bg-[#0D6B3F] hover:bg-[#0A5432] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifikasi Keluar</span>
              <span className="font-mono font-bold tabular-nums">
                ({unreadCount})
              </span>
            </button>

            {notifDrawerOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-900">
                    Log Keluar Real-Time ({wsConnected ? 'Live' : 'Offline'})
                  </div>
                  <div className="flex items-center gap-3">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-[#0D6B3F] hover:underline"
                      >
                        Tandai Dibaca
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifDrawerOpen(false)}
                      aria-label="Tutup panel notifikasi"
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {state.notifications.slice(0, 8).map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 text-xs ${
                        !n.read ? 'bg-[#EFF8F3]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="font-mono">
                          {n.plateNumber} · {n.code}
                        </span>
                        <span className="font-mono text-[#0D6B3F] tabular-nums">
                          {formatRupiah(n.totalAmount)}
                        </span>
                      </div>
                      <div className="text-slate-600 mt-0.5 tabular-nums">
                        {n.locationName} · {formatDurationText(n.durationMinutes)} ·{' '}
                        {formatTimeWib(n.exitTime)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifDrawerOpen(false);
                      setMode('admin');
                    }}
                    className="text-xs font-semibold text-[#0D6B3F] hover:underline"
                  >
                    Buka Dashboard Analitik Admin
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* REAL-TIME VEHICLE EXIT ALERT BANNER */}
      {liveToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-[#0A5432] text-white rounded-xl border border-emerald-400/30 shadow-xl p-4 no-print">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-200">
                Notifikasi Real-Time Admin · Kendaraan Keluar
              </div>
              <div className="text-sm font-bold font-mono">
                {liveToast.plateNumber} ({liveToast.code})
              </div>
              <div className="text-xs text-emerald-100 tabular-nums">
                {liveToast.locationName} · {formatDurationText(liveToast.durationMinutes)} ·{' '}
                {formatRupiah(liveToast.totalAmount)} ({liveToast.paymentMethod})
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              className="text-emerald-200 hover:text-white"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE VIEWPORT */}
      <main className="flex-1">
        {mode === 'pengguna' && (
          <UserMobileApp
            state={state}
            onCheckIn={checkInParking}
            onPay={payParking}
            onCheckout={checkoutVehicle}
            onSubmitIssue={submitIssueReport}
            onUpdateProfile={updateProfile}
            onOpenAdmin={() => setMode('admin')}
          />
        )}
        {mode === 'admin' && (
          <AdminDashboard
            state={state}
            wsConnected={wsConnected}
            onCheckout={checkoutVehicle}
            onUpdateTariff={updateTariffRule}
            onMarkAllRead={markAllNotificationsRead}
          />
        )}
        {mode === 'gerbang' && (
          <GateScannerTerminal
            state={state}
            onCheckIn={checkInParking}
            onCheckout={checkoutVehicle}
          />
        )}
      </main>

      {/* CLEAN FOOTER matching Reference Image Brand Signature */}
      <footer className="bg-white border-t border-slate-200 mt-10 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <div className="text-sm font-medium text-slate-600 italic">
              Dari Arjawinangun, Untuk Mobilitas yang Lebih Baik
            </div>
            <PWAInstallButton />
          </div>
          <div className="px-5 py-2.5 rounded-xl bg-[#0A6440] text-white flex items-center gap-3">
            <ParkirLogo size="sm" inverted />
            <div className="leading-tight">
              <div className="font-display font-bold text-xs tracking-wide">
                PARKIR ARJAWINANGUN
              </div>
              <div className="text-[11px] text-emerald-100">
                Maju Bersama, Tertib Bersama
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
