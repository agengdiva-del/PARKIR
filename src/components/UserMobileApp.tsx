import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Bell,
  Bike,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  Info,
  LogOut,
  MapPin,
  Minus,
  ParkingSquare,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  Truck,
  User,
  Wallet,
} from 'lucide-react';
import type {
  AppStatePayload,
  ParkingTransaction,
  PaymentMethod,
  VehicleType,
} from '../types/parking';
import type {CheckInInput} from '../hooks/useParkingRealtime';
import {
  formatDateTimeCompact,
  formatRupiah,
  formatTimeWib,
  vehicleLabel,
} from '../utils/format';
import {ArjawinangunWelcomeScene, ParkirLogo} from './BrandAssets';
import {ArjawinangunMap} from './ArjawinangunMap';
import {QrCodeDisplay} from './QrCodeDisplay';

type UserScreen =
  | 'welcome'
  | 'home'
  | 'lokasi'
  | 'parkir'
  | 'pembayaran'
  | 'berhasil'
  | 'riwayat'
  | 'akun'
  | 'lapor'
  | 'informasi';

interface UserMobileAppProps {
  state: AppStatePayload;
  onCheckIn: (input: CheckInInput) => Promise<ParkingTransaction>;
  onPay: (id: string, method: PaymentMethod) => Promise<ParkingTransaction>;
  onCheckout: (params: {
    id?: string;
    code?: string;
    extraMinutes?: number;
  }) => Promise<{transaction: ParkingTransaction}>;
  onSubmitIssue: (payload: {
    locationName: string;
    plateNumber: string;
    category: string;
    description: string;
  }) => Promise<unknown>;
  onUpdateProfile: (updates: {
    name?: string;
    phone?: string;
    defaultPlate?: string;
  }) => Promise<unknown>;
  onOpenAdmin: () => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  sub: string;
  accent: string;
}> = [
  {id: 'QRIS', label: 'QRIS', sub: 'Semua E-Wallet & Mobile Banking', accent: '#0D6B3F'},
  {id: 'DANA', label: 'DANA', sub: 'Saldo DANA Instan', accent: '#118EEA'},
  {id: 'OVO', label: 'OVO', sub: 'OVO Cash / Points', accent: '#4C3494'},
  {id: 'GoPay', label: 'GoPay', sub: 'Bayar dengan GoPay', accent: '#00AA13'},
  {id: 'ShopeePay', label: 'ShopeePay', sub: 'Dompet ShopeePay', accent: '#EE4D2D'},
  {id: 'Transfer Bank', label: 'Transfer Bank', sub: 'Virtual Account BRI / BNI / BCA', accent: '#1D4ED8'},
];

export function UserMobileApp({
  state,
  onCheckIn,
  onPay,
  onCheckout,
  onSubmitIssue,
  onUpdateProfile,
  onOpenAdmin,
}: UserMobileAppProps) {
  const [screen, setScreen] = useState<UserScreen>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState(
    state.locations[0]?.id ?? 'loc-pasar'
  );
  const [vehicleType, setVehicleType] = useState<VehicleType>('motor');
  const [plateNumber, setPlateNumber] = useState(state.userProfile.defaultPlate || 'E 4821 KI');
  const [durationHours, setDurationHours] = useState(2);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('QRIS');
  const [activeTxId, setActiveTxId] = useState<string | null>(
    state.transactions.find((t) => t.status === 'Berlangsung')?.id ?? null
  );
  const [historyFilter, setHistoryFilter] = useState<'Semua' | 'Berlangsung' | 'Selesai'>('Semua');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Issue report form state
  const [issueCategory, setIssueCategory] = useState('Kendala Pembayaran');
  const [issueDesc, setIssueDesc] = useState('');

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(state.userProfile.name);
  const [editPhone, setEditPhone] = useState(state.userProfile.phone);
  const [editPlate, setEditPlate] = useState(state.userProfile.defaultPlate);

  const activeTransaction = useMemo(() => {
    if (activeTxId) {
      const found = state.transactions.find((t) => t.id === activeTxId);
      if (found) return found;
    }
    return state.transactions.find((t) => t.status === 'Berlangsung') ?? state.transactions[0] ?? null;
  }, [activeTxId, state.transactions]);

  const currentRule = useMemo(
    () => state.tariffs.find((t) => t.vehicleType === vehicleType) ?? state.tariffs[0],
    [state.tariffs, vehicleType]
  );

  const estimatedTotal = useMemo(() => {
    if (!currentRule) return 0;
    const raw =
      currentRule.firstHourRate +
      Math.max(0, durationHours - 1) * currentRule.baseRatePerHour;
    return Math.min(currentRule.maxDailyCap, raw);
  }, [currentRule, durationHours]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return state.locations;
    return state.locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) || l.address.toLowerCase().includes(q)
    );
  }, [state.locations, searchQuery]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'Semua') return state.transactions;
    return state.transactions.filter((t) => t.status === historyFilter);
  }, [state.transactions, historyFilter]);

  const ongoingSessions = useMemo(
    () => state.transactions.filter((t) => t.status === 'Berlangsung'),
    [state.transactions]
  );

  const showNotice = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 3800);
  };

  const handleContinueToPayment = async () => {
    if (!plateNumber.trim()) {
      showNotice('Mohon isi nomor plat kendaraan terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const tx = await onCheckIn({
        plateNumber: plateNumber.trim().toUpperCase(),
        vehicleType,
        locationId: selectedLocationId,
        durationHours,
        paymentMethod: selectedPayment,
        autoPay: false,
      });
      setActiveTxId(tx.id);
      setScreen('pembayaran');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memulai parkir.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!activeTransaction) return;
    setSubmitting(true);
    try {
      const paid = await onPay(activeTransaction.id, selectedPayment);
      setActiveTxId(paid.id);
      setScreen('berhasil');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Pembayaran gagal diproses.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitNow = async (txId: string, extraMinutes = 0) => {
    setSubmitting(true);
    try {
      const res = await onCheckout({id: txId, extraMinutes});
      setActiveTxId(res.transaction.id);
      showNotice(
        `Kendaraan ${res.transaction.plateNumber} keluar (${formatRupiah(
          res.transaction.totalAmount
        )}). Notifikasi terkirim ke Admin!`
      );
      setScreen('riwayat');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal memproses keluar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueDesc.trim()) return;
    setSubmitting(true);
    try {
      const loc = state.locations.find((l) => l.id === selectedLocationId);
      await onSubmitIssue({
        locationName: loc?.name ?? 'Pasar Arjawinangun',
        plateNumber: plateNumber || state.userProfile.defaultPlate,
        category: issueCategory,
        description: issueDesc,
      });
      setIssueDesc('');
      showNotice('Laporan masalah berhasil dikirim ke petugas & admin.');
      setScreen('home');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onUpdateProfile({
        name: editName,
        phone: editPhone,
        defaultPlate: editPlate,
      });
      setPlateNumber(editPlate.toUpperCase());
      setEditingProfile(false);
      showNotice('Profil berhasil diperbarui.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSubmitting(false);
    }
  };

  const showBottomNav = ['home', 'lokasi', 'parkir', 'riwayat', 'akun'].includes(screen);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {feedbackMsg && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#0D6B3F] text-white text-sm font-medium flex items-center justify-between gap-4 shadow-sm">
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-xs underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Authentic Reference Mobile App Experience */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[410px] bg-white rounded-[28px] border border-slate-200 shadow-lg overflow-hidden flex flex-col min-h-[700px] max-h-[820px]">
            {/* SCREEN 1: HALAMAN AWAL (WELCOME) */}
            {screen === 'welcome' && (
              <div className="flex-1 flex flex-col justify-between p-6 bg-white">
                <div className="flex flex-col items-center text-center pt-6">
                  <ParkirLogo size="lg" />
                  <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0D6B3F] leading-tight">
                    PARKIR
                    <span className="block text-base font-bold tracking-wide text-[#0D6B3F]">
                      ARJAWINANGUN
                    </span>
                  </h1>
                  <p className="mt-3 text-sm font-medium text-slate-600 max-w-[240px]">
                    Mudah Parkirnya, Nyaman Perjalanannya
                  </p>
                </div>

                <div className="my-4">
                  <ArjawinangunWelcomeScene />
                </div>

                <div className="space-y-3 pb-2">
                  <button
                    type="button"
                    onClick={() => setScreen('home')}
                    className="w-full h-12 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] text-white font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    Mulai Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('akun')}
                    className="w-full h-12 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#0D6B3F] border border-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    Masuk
                  </button>
                </div>
              </div>
            )}

            {/* SCREEN 2: BERANDA */}
            {screen === 'home' && (
              <>
                <div className="bg-[#0D6B3F] text-white px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ParkirLogo size="sm" inverted />
                    <div className="leading-tight">
                      <div className="font-display font-extrabold text-sm tracking-wide">
                        PARKIR
                      </div>
                      <div className="text-[11px] font-semibold tracking-wider text-emerald-100">
                        ARJAWINANGUN
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreen('riwayat')}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-end text-white hover:text-emerald-100 relative"
                    aria-label="Notifikasi Parkir"
                  >
                    <Bell className="w-5 h-5" />
                    {ongoingSessions.length > 0 && (
                      <span className="ml-1 text-xs font-mono font-bold">
                        {ongoingSessions.length}
                      </span>
                    )}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 bg-[#F6F8F7] space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Halo, Selamat Datang!
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Parkir lebih mudah dengan Parkir Arjawinangun
                    </p>
                  </div>

                  {/* Active ticket quick banner if any */}
                  {ongoingSessions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTxId(ongoingSessions[0].id);
                        setScreen('berhasil');
                      }}
                      className="w-full text-left p-3.5 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-3 hover:border-[#0D6B3F] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#0D6B3F]">
                          Parkir Sedang Berlangsung · {ongoingSessions[0].code}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                          {ongoingSessions[0].locationName} ·{' '}
                          <span className="font-mono">{ongoingSessions[0].plateNumber}</span>
                        </div>
                      </div>
                      <QrCode className="w-6 h-6 text-[#0D6B3F] shrink-0" />
                    </button>
                  )}

                  {/* 2x3 Action Grid matching Reference Screen 2 */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setScreen('parkir')}
                      className="min-h-[104px] bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#0D6B3F] text-white flex items-center justify-center">
                        <ParkingSquare className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        Parkir Sekarang
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('riwayat')}
                      className="min-h-[104px] bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6F2] text-[#0D6B3F] flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        Riwayat Parkir
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('lokasi')}
                      className="min-h-[104px] bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6F2] text-[#0D6B3F] flex items-center justify-center">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        Lokasi Parkir
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('pembayaran')}
                      className="min-h-[104px] bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6F2] text-[#0D6B3F] flex items-center justify-center">
                        <Wallet className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        Pembayaran
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('lapor')}
                      className="min-h-[104px] bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6F2] text-[#0D6B3F] flex items-center justify-center">
                        <ShieldAlert className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        Lapor Masalah
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('informasi')}
                      className="min-h-[104px] bg-white hover:bg-emerald-50/40 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6F2] text-[#0D6B3F] flex items-center justify-center">
                        <Info className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        Informasi
                      </span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* SCREEN 3: LOKASI PARKIR */}
            {screen === 'lokasi' && (
              <>
                <MobileTopHeader
                  title="Lokasi Parkir"
                  onBack={() => setScreen('home')}
                />
                <div className="flex-1 overflow-y-auto p-4 bg-[#F6F8F7] space-y-3.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari lokasi parkir..."
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0D6B3F]"
                    />
                  </div>

                  <ArjawinangunMap
                    locations={state.locations}
                    selectedLocationId={selectedLocationId}
                    onSelectLocation={setSelectedLocationId}
                    compact
                  />

                  <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                    {filteredLocations.map((loc) => {
                      const available = Math.max(0, loc.totalSlots - loc.occupiedSlots);
                      const isSelected = loc.id === selectedLocationId;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => setSelectedLocationId(loc.id)}
                          className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                            isSelected ? 'bg-[#EFF8F3]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <MapPin className="w-4 h-4 text-[#0D6B3F] mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate">
                                {loc.name}
                              </div>
                              <div className="text-xs text-slate-500 tabular-nums">
                                {loc.distanceText} · {loc.operatingHours}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`text-xs font-semibold ${
                                available > 0 ? 'text-[#0D6B3F]' : 'text-red-600'
                              }`}
                            >
                              {available > 0 ? 'Tersedia' : 'Penuh'}
                            </div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              ± {available} slot
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setScreen('parkir')}
                    className="w-full h-11 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] text-white font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    Parkir di Lokasi Terpilih
                  </button>
                </div>
              </>
            )}

            {/* SCREEN 4: PILIH & MULAI PARKIR */}
            {screen === 'parkir' && (
              <>
                <MobileTopHeader
                  title="Parkir Sekarang"
                  onBack={() => setScreen('home')}
                />
                <div className="flex-1 overflow-y-auto p-5 bg-[#F6F8F7] space-y-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-2">
                      Pilih Jenis Kendaraan
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {state.tariffs.map((rule) => {
                        const active = vehicleType === rule.vehicleType;
                        const Icon =
                          rule.vehicleType === 'motor'
                            ? Bike
                            : rule.vehicleType === 'mobil'
                              ? Car
                              : Truck;
                        return (
                          <button
                            key={rule.id}
                            type="button"
                            onClick={() => setVehicleType(rule.vehicleType)}
                            className={`p-3 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-colors ${
                              active
                                ? 'bg-[#EFF8F3] border-[#0D6B3F] text-[#0D6B3F]'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Icon className="w-6 h-6" />
                            <span className="text-xs font-bold">
                              {vehicleLabel(rule.vehicleType)}
                            </span>
                            <span className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                              {formatRupiah(rule.baseRatePerHour)}/jam
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="plate-input"
                      className="block text-xs font-semibold text-slate-600 mb-1.5"
                    >
                      Nomor Plat Kendaraan
                    </label>
                    <input
                      id="plate-input"
                      type="text"
                      value={plateNumber}
                      onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                      placeholder="Contoh: E 4821 KI"
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 font-mono font-semibold text-sm text-slate-900 uppercase focus:outline-none focus:border-[#0D6B3F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="location-select"
                      className="block text-xs font-semibold text-slate-600 mb-1.5"
                    >
                      Lokasi Parkir
                    </label>
                    <select
                      id="location-select"
                      value={selectedLocationId}
                      onChange={(e) => setSelectedLocationId(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0D6B3F]"
                    >
                      {state.locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.totalSlots - loc.occupiedSlots} slot)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1.5">
                      Durasi Parkir
                    </div>
                    <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-1.5">
                      <button
                        type="button"
                        onClick={() => setDurationHours((d) => Math.max(1, d - 1))}
                        className="w-11 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800"
                        aria-label="Kurangi durasi"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-semibold text-sm text-slate-900 tabular-nums">
                        {durationHours} jam
                      </span>
                      <button
                        type="button"
                        onClick={() => setDurationHours((d) => Math.min(24, d + 1))}
                        className="w-11 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800"
                        aria-label="Tambah durasi"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">Estimasi Biaya Otomatis</div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-2xl font-extrabold text-[#0D6B3F] tabular-nums">
                        {formatRupiah(estimatedTotal)}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        Maks. {formatRupiah(currentRule?.maxDailyCap ?? 12000)}/hari
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleContinueToPayment}
                    className="w-full h-12 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] disabled:opacity-60 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    {submitting ? 'Memproses...' : 'Lanjutkan ke Pembayaran'}
                  </button>
                </div>
              </>
            )}

            {/* SCREEN 5: PEMBAYARAN QR CODE & E-WALLET */}
            {screen === 'pembayaran' && (
              <>
                <MobileTopHeader
                  title="Pembayaran"
                  onBack={() => setScreen('parkir')}
                />
                <div className="flex-1 overflow-y-auto p-5 bg-[#F6F8F7] space-y-4">
                  {activeTransaction ? (
                    <>
                      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                        <div className="text-xs font-semibold text-slate-500">
                          Detail Parkir
                        </div>
                        <div className="text-base font-bold text-slate-900">
                          {activeTransaction.locationName}
                        </div>
                        <div className="grid grid-cols-2 gap-y-1.5 text-xs pt-1">
                          <span className="text-slate-500">Kode & Plat</span>
                          <span className="font-mono font-semibold text-slate-900 text-right">
                            {activeTransaction.code} · {activeTransaction.plateNumber}
                          </span>
                          <span className="text-slate-500">Jenis Kendaraan</span>
                          <span className="font-medium text-slate-900 text-right">
                            {vehicleLabel(activeTransaction.vehicleType)}
                          </span>
                          <span className="text-slate-500">Durasi</span>
                          <span className="font-medium text-slate-900 text-right tabular-nums">
                            {activeTransaction.durationHours} jam
                          </span>
                          <span className="text-slate-500 font-semibold">Total</span>
                          <span className="font-bold text-[#0D6B3F] text-right text-sm tabular-nums">
                            {formatRupiah(activeTransaction.totalAmount)}
                          </span>
                        </div>
                      </div>

                      {selectedPayment === 'QRIS' && (
                        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center text-center">
                          <div className="text-xs font-semibold text-[#0D6B3F] mb-2">
                            Scan QRIS Parkir Arjawinangun
                          </div>
                          <QrCodeDisplay
                            value={activeTransaction.qrPayload}
                            size={140}
                            label={`${activeTransaction.code} · ${formatRupiah(
                              activeTransaction.totalAmount
                            )}`}
                          />
                        </div>
                      )}

                      <div>
                        <div className="text-xs font-semibold text-slate-600 mb-2">
                          Pilih Metode Pembayaran
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                          {PAYMENT_OPTIONS.map((opt) => {
                            const selected = selectedPayment === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSelectedPayment(opt.id)}
                                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    style={{backgroundColor: opt.accent}}
                                    className="w-7 h-7 rounded-lg text-white font-bold text-[10px] flex items-center justify-center shrink-0"
                                  >
                                    {opt.id.slice(0, 2).toUpperCase()}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold text-slate-900">
                                      {opt.label}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {opt.sub}
                                    </div>
                                  </div>
                                </div>
                                <div
                                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                    selected
                                      ? 'border-[#0D6B3F] bg-[#0D6B3F]'
                                      : 'border-slate-300'
                                  }`}
                                >
                                  {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleConfirmPayment}
                        className="w-full h-12 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] disabled:opacity-60 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                      >
                        {submitting
                          ? 'Memverifikasi QR...'
                          : activeTransaction.paymentStatus === 'Lunas'
                            ? 'Lihat Tiket QR Parkir'
                            : 'Bayar Sekarang'}
                      </button>
                    </>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-3">
                      <p className="text-sm text-slate-600">
                        Belum ada sesi parkir yang dipilih.
                      </p>
                      <button
                        type="button"
                        onClick={() => setScreen('parkir')}
                        className="px-4 py-2.5 rounded-xl bg-[#0D6B3F] text-white text-sm font-semibold"
                      >
                        Mulai Parkir Sekarang
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* SCREEN 6: PARKIR BERHASIL & TIKET QR */}
            {screen === 'berhasil' && activeTransaction && (
              <>
                <MobileTopHeader
                  title="Tiket Parkir"
                  onBack={() => setScreen('home')}
                />
                <div className="flex-1 overflow-y-auto p-5 bg-white flex flex-col items-center text-center justify-between space-y-4">
                  <div className="space-y-2 pt-2">
                    <div className="w-14 h-14 rounded-full bg-[#0D6B3F] text-white flex items-center justify-center mx-auto">
                      <Check className="w-8 h-8 stroke-[2.5]" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">
                      Parkir Berhasil!
                    </h3>
                    <div className="text-xs text-slate-500">
                      Pembayaran {activeTransaction.paymentMethod} ·{' '}
                      {activeTransaction.paymentStatus}
                    </div>
                  </div>

                  <div className="w-full bg-[#F6F8F7] rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="text-xs text-slate-500">Kode Parkir</div>
                    <div className="text-2xl font-mono font-extrabold tracking-wider text-slate-900">
                      {activeTransaction.code}
                    </div>
                    <div className="pt-1 flex justify-center">
                      <QrCodeDisplay
                        value={activeTransaction.qrPayload}
                        size={128}
                        label={activeTransaction.plateNumber}
                      />
                    </div>
                  </div>

                  <div className="w-full text-left space-y-1.5 text-sm border-t border-slate-100 pt-3">
                    <div className="font-bold text-slate-900">
                      {activeTransaction.locationName}
                    </div>
                    <div className="text-xs text-slate-600 tabular-nums">
                      Masuk : {formatDateTimeCompact(activeTransaction.entryTime)}
                    </div>
                    <div className="text-xs text-slate-600 tabular-nums">
                      Estimasi Keluar :{' '}
                      {formatDateTimeCompact(activeTransaction.estimatedExitTime)}
                    </div>
                    <p className="text-xs text-slate-500 pt-1">
                      Tunjukkan kode QR ini kepada petugas gerbang saat keluar area parkir.
                    </p>
                  </div>

                  <div className="w-full space-y-2 pt-1">
                    {activeTransaction.status === 'Berlangsung' && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleExitNow(activeTransaction.id, 0)}
                        className="w-full h-11 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] text-white font-semibold text-sm transition-colors whitespace-nowrap"
                      >
                        Keluar Parkir Sekarang (Notifikasi Admin)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setScreen('home')}
                      className="w-full h-11 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* SCREEN 7: RIWAYAT PARKIR */}
            {screen === 'riwayat' && (
              <>
                <MobileTopHeader
                  title="Riwayat Parkir"
                  onBack={() => setScreen('home')}
                />
                <div className="flex-1 overflow-y-auto p-4 bg-[#F6F8F7] space-y-3">
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl">
                    {(['Semua', 'Berlangsung', 'Selesai'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setHistoryFilter(tab)}
                        className={`py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          historyFilter === tab
                            ? 'bg-[#0D6B3F] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                    {filteredHistory.slice(0, 15).map((tx) => (
                      <div
                        key={tx.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {tx.locationName}
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                            {formatTimeWib(tx.entryTime)} –{' '}
                            {formatTimeWib(tx.actualExitTime || tx.estimatedExitTime)} ·{' '}
                            <span className="font-mono">{tx.plateNumber}</span>
                          </div>
                          <div className="text-xs font-bold text-slate-900 tabular-nums mt-1">
                            {formatRupiah(tx.totalAmount)} · {tx.paymentMethod}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span
                            className={`text-xs font-semibold ${
                              tx.status === 'Berlangsung'
                                ? 'text-amber-700'
                                : 'text-[#0D6B3F]'
                            }`}
                          >
                            {tx.status}
                          </span>
                          {tx.status === 'Berlangsung' && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTxId(tx.id);
                                setScreen('berhasil');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#EFF8F3] text-[#0D6B3F] text-xs font-semibold hover:bg-emerald-100 whitespace-nowrap"
                            >
                              Tiket / Keluar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* SCREEN 8: PROFIL */}
            {screen === 'akun' && (
              <>
                <div className="bg-[#0D6B3F] text-white px-5 py-5 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-base truncate">
                      {state.userProfile.name}
                    </div>
                    <div className="text-xs text-emerald-100 font-mono tabular-nums">
                      {state.userProfile.phone} · {state.userProfile.defaultPlate}
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 bg-[#F6F8F7] space-y-4">
                  {editingProfile ? (
                    <form
                      onSubmit={handleSaveProfile}
                      className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="text-sm font-bold text-slate-900">Edit Profil</div>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Nama Lengkap"
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <input
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="Nomor HP"
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                      />
                      <input
                        type="text"
                        value={editPlate}
                        onChange={(e) => setEditPlate(e.target.value.toUpperCase())}
                        placeholder="Plat Default"
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono uppercase"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 h-10 rounded-lg bg-[#0D6B3F] text-white text-xs font-semibold"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProfile(false)}
                          className="px-4 h-10 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                      {[
                        {
                          label: 'Edit Profil',
                          icon: User,
                          onClick: () => setEditingProfile(true),
                        },
                        {
                          label: 'Metode Pembayaran',
                          icon: CreditCard,
                          onClick: () => setScreen('pembayaran'),
                        },
                        {
                          label: 'Riwayat Parkir',
                          icon: FileText,
                          onClick: () => setScreen('riwayat'),
                        },
                        {
                          label: 'Notifikasi Real-Time Admin',
                          icon: Bell,
                          onClick: onOpenAdmin,
                        },
                        {
                          label: 'Bantuan & Tarif Resmi',
                          icon: HelpCircle,
                          onClick: () => setScreen('informasi'),
                        },
                        {
                          label: 'Lapor Masalah',
                          icon: Info,
                          onClick: () => setScreen('lapor'),
                        },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                          >
                            <span className="flex items-center gap-3 text-sm font-medium text-slate-800">
                              <Icon className="w-4 h-4 text-slate-500" />
                              {item.label}
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setScreen('welcome')}
                    className="w-full h-11 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Keluar
                  </button>
                </div>
              </>
            )}

            {/* SCREEN EXTRA: LAPOR MASALAH */}
            {screen === 'lapor' && (
              <>
                <MobileTopHeader
                  title="Lapor Masalah"
                  onBack={() => setScreen('home')}
                />
                <form
                  onSubmit={handleSubmitIssue}
                  className="flex-1 overflow-y-auto p-5 bg-[#F6F8F7] space-y-4"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Kategori Kendala
                    </label>
                    <select
                      value={issueCategory}
                      onChange={(e) => setIssueCategory(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm"
                    >
                      <option>Kendala Pembayaran QRIS</option>
                      <option>Palang Gerbang / Sensor QR</option>
                      <option>Kesesuaian Tarif Otomatis</option>
                      <option>Keamanan & Area Parkir</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Deskripsi Masalah
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={issueDesc}
                      onChange={(e) => setIssueDesc(e.target.value)}
                      placeholder="Tuliskan kendala yang dialami di lokasi parkir..."
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-[#0D6B3F]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-xl bg-[#0D6B3F] text-white font-semibold text-sm"
                  >
                    {submitting ? 'Mengirim...' : 'Kirim Laporan'}
                  </button>
                </form>
              </>
            )}

            {/* SCREEN EXTRA: INFORMASI TARIF */}
            {screen === 'informasi' && (
              <>
                <MobileTopHeader
                  title="Informasi & Tarif"
                  onBack={() => setScreen('home')}
                />
                <div className="flex-1 overflow-y-auto p-5 bg-[#F6F8F7] space-y-3">
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="text-sm font-bold text-[#0D6B3F]">
                      Tarif Resmi Parkir Arjawinangun
                    </div>
                    <p className="text-xs text-slate-600">
                      Tarif dihitung otomatis oleh sistem saat kendaraan masuk dan keluar gerbang QRIS.
                    </p>
                  </div>
                  {state.tariffs.map((rule) => (
                    <div
                      key={rule.id}
                      className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {rule.label}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          Toleransi {rule.graceMinutes} mnt · Maks.{' '}
                          {formatRupiah(rule.maxDailyCap)}/hari
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-extrabold text-[#0D6B3F]">
                          {formatRupiah(rule.firstHourRate)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          +{formatRupiah(rule.baseRatePerHour)}/jam
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* BOTTOM TAB NAVIGATION */}
            {showBottomNav && (
              <nav
                aria-label="Navigasi Aplikasi Pengguna"
                className="border-t border-slate-200 bg-white grid grid-cols-4 h-16 shrink-0"
              >
                {[
                  {id: 'home' as const, label: 'Beranda', icon: Home},
                  {id: 'parkir' as const, label: 'Parkir', icon: ParkingSquare},
                  {id: 'riwayat' as const, label: 'Riwayat', icon: FileText},
                  {id: 'akun' as const, label: 'Akun', icon: User},
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = screen === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScreen(tab.id)}
                      className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                        active ? 'text-[#0D6B3F]' : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[11px] font-semibold">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Desktop Companion — Screen Switcher, Live Map, Active Sessions & Quick Exit */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Quick Screen Switcher matching the 8 reference screens */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Alur Layar Pengguna Parkir Arjawinangun
                </h2>
                <p className="text-xs text-slate-500">
                  Klik langsung halaman di bawah atau gunakan navigasi di dalam aplikasi sebelah kiri.
                </p>
              </div>
              <span className="text-xs font-medium text-[#0D6B3F]">
                8 Layar Terintegrasi Server
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                {id: 'welcome' as const, label: '1. Halaman Awal'},
                {id: 'home' as const, label: '2. Beranda'},
                {id: 'lokasi' as const, label: '3. Lokasi Parkir'},
                {id: 'parkir' as const, label: '4. Pilih & Mulai Parkir'},
                {id: 'pembayaran' as const, label: '5. Pembayaran QRIS'},
                {id: 'berhasil' as const, label: '6. Parkir Berhasil'},
                {id: 'riwayat' as const, label: '7. Riwayat Parkir'},
                {id: 'akun' as const, label: '8. Profil'},
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    screen === item.id
                      ? 'bg-[#0D6B3F] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Map & Automatic Tariff Summary */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Peta Zona Parkir Arjawinangun
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {state.locations.reduce(
                    (acc, l) => acc + (l.totalSlots - l.occupiedSlots),
                    0
                  )}{' '}
                  slot kosong
                </span>
              </div>
              <ArjawinangunMap
                locations={state.locations}
                selectedLocationId={selectedLocationId}
                onSelectLocation={(id) => {
                  setSelectedLocationId(id);
                  setScreen('lokasi');
                }}
              />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Tarif Otomatis & Sesi Aktif
                </h3>
                <span className="text-xs font-medium text-[#0D6B3F] tabular-nums">
                  {ongoingSessions.length} kendaraan sedang parkir
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {state.tariffs.map((rule) => (
                  <div
                    key={rule.id}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{rule.label}</div>
                      <div className="text-slate-500">
                        Toleransi {rule.graceMinutes} menit · Maks{' '}
                        {formatRupiah(rule.maxDailyCap)}
                      </div>
                    </div>
                    <div className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(rule.firstHourRate)} / jam
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Uji Real-Time Kendaraan Keluar (Notifikasi ke Admin)
                </div>
                {ongoingSessions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Tidak ada kendaraan aktif. Mulai sesi parkir baru di layar sebelah kiri.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {ongoingSessions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-2.5 rounded-lg bg-[#F6F8F7] border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 font-mono truncate">
                            {tx.code} · {tx.plateNumber}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {tx.locationName} · {vehicleLabel(tx.vehicleType)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleExitNow(tx.id, 0)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0D6B3F] hover:bg-[#0A5432] text-white text-[11px] font-semibold whitespace-nowrap"
                          >
                            Keluar Normal
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleExitNow(tx.id, 195)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold whitespace-nowrap"
                            title="Simulasi keterlambatan +1 jam otomatis"
                          >
                            +Overtime
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Value Props Strip matching Bottom Banner of Reference Image */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
            {[
              {icon: CheckCircle2, title: 'Parkir Lebih Aman'},
              {icon: Clock, title: 'Hemat Waktu'},
              {icon: QrCode, title: 'Pembayaran Cashless'},
              {icon: MapPin, title: 'Arjawinangun Tertib'},
              {icon: Wallet, title: 'Tarif Transparan'},
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="flex flex-col items-center gap-1.5">
                  <div className="w-9 h-9 rounded-full bg-[#EFF8F3] text-[#0D6B3F] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {feat.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileTopHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  return (
    <div className="bg-[#0D6B3F] text-white px-4 h-14 flex items-center gap-3 shrink-0">
      <button
        type="button"
        onClick={onBack}
        className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
        aria-label="Kembali"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h2 className="text-base font-bold truncate">{title}</h2>
    </div>
  );
}
