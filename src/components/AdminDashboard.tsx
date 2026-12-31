import React, {useMemo, useState} from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Car,
  CheckCheck,
  Download,
  FileSpreadsheet,
  MapPin,
  Printer,
  QrCode,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  AppStatePayload,
  ParkingTransaction,
  TariffRule,
} from '../types/parking';
import {
  formatDateShort,
  formatDurationText,
  formatRupiah,
  formatTimeWib,
  getTodayIsoDate,
  vehicleLabel,
} from '../utils/format';
import {QrCodeDisplay} from './QrCodeDisplay';

type AdminSection =
  | 'analitik'
  | 'kendaraan'
  | 'tarif'
  | 'laporan'
  | 'notifikasi';

interface AdminDashboardProps {
  state: AppStatePayload;
  wsConnected: boolean;
  onCheckout: (params: {
    id?: string;
    code?: string;
    extraMinutes?: number;
  }) => Promise<unknown>;
  onUpdateTariff: (id: string, updates: Partial<TariffRule>) => Promise<unknown>;
  onMarkAllRead: () => Promise<void>;
}

export function AdminDashboard({
  state,
  wsConnected,
  onCheckout,
  onUpdateTariff,
  onMarkAllRead,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('analitik');
  const [periodFilter, setPeriodFilter] = useState<'harian' | 'mingguan' | 'bulanan'>('mingguan');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Berlangsung' | 'Selesai'>('Semua');
  const [reportDate, setReportDate] = useState(getTodayIsoDate());
  const [selectedQrTx, setSelectedQrTx] = useState<ParkingTransaction | null>(null);
  const [tariffDrafts, setTariffDrafts] = useState<Record<string, Partial<TariffRule>>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const todayStr = getTodayIsoDate();

  const kpis = useMemo(() => {
    const todayTx = state.transactions.filter(
      (t) => t.entryTime.slice(0, 10) === todayStr
    );
    const todayRevenue = todayTx.reduce(
      (sum, t) => sum + (t.paymentStatus === 'Lunas' ? t.totalAmount : 0),
      0
    );
    const totalRevenue = state.transactions.reduce(
      (sum, t) => sum + (t.paymentStatus === 'Lunas' ? t.totalAmount : 0),
      0
    );
    const activeVehicles = state.transactions.filter(
      (t) => t.status === 'Berlangsung'
    ).length;
    const totalSlots = state.locations.reduce((s, l) => s + l.totalSlots, 0);
    const occupiedSlots = state.locations.reduce((s, l) => s + l.occupiedSlots, 0);
    const occupancyPct = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;
    const qrisCount = state.transactions.filter((t) => t.paymentMethod === 'QRIS').length;
    const qrisPct =
      state.transactions.length > 0
        ? Math.round((qrisCount / state.transactions.length) * 100)
        : 0;

    return {
      todayRevenue,
      todayCount: todayTx.length,
      totalRevenue,
      activeVehicles,
      occupiedSlots,
      totalSlots,
      occupancyPct,
      qrisPct,
    };
  }, [state.transactions, state.locations, todayStr]);

  // Periodic Revenue Chart Data
  const chartBuckets = useMemo(() => {
    if (periodFilter === 'harian') {
      // Group today's transactions into 4-hour blocks
      const blocks = [
        {label: '06-09', start: 6, end: 9},
        {label: '09-12', start: 9, end: 12},
        {label: '12-15', start: 12, end: 15},
        {label: '15-18', start: 15, end: 18},
        {label: '18-22', start: 18, end: 23},
      ];
      return blocks.map((b) => {
        const matching = state.transactions.filter((t) => {
          if (t.entryTime.slice(0, 10) !== todayStr) return false;
          const hr = new Date(t.entryTime).getHours();
          return hr >= b.start && hr < b.end;
        });
        return {
          label: b.label,
          revenue: matching.reduce((s, t) => s + t.totalAmount, 0),
          count: matching.length,
        };
      });
    }

    if (periodFilter === 'mingguan') {
      const days: Array<{label: string; revenue: number; count: number}> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        const label = d.toLocaleDateString('id-ID', {weekday: 'short', day: 'numeric'});
        const matching = state.transactions.filter(
          (t) => t.entryTime.slice(0, 10) === key
        );
        days.push({
          label,
          revenue: matching.reduce((s, t) => s + t.totalAmount, 0),
          count: matching.length,
        });
      }
      return days;
    }

    // Bulanan: 4 weeks breakdown
    return [3, 2, 1, 0].map((weekOffset) => {
      const end = new Date();
      end.setDate(end.getDate() - weekOffset * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const matching = state.transactions.filter((t) => {
        const dt = new Date(t.entryTime).getTime();
        return dt >= start.setHours(0, 0, 0, 0) && dt <= end.setHours(23, 59, 59, 999);
      });
      return {
        label: `Minggu ${4 - weekOffset}`,
        revenue: matching.reduce((s, t) => s + t.totalAmount, 0),
        count: matching.length,
      };
    });
  }, [periodFilter, state.transactions, todayStr]);

  const maxChartRevenue = useMemo(
    () => Math.max(10000, ...chartBuckets.map((b) => b.revenue)),
    [chartBuckets]
  );

  // Location performance breakdown
  const locationStats = useMemo(() => {
    return state.locations.map((loc) => {
      const txs = state.transactions.filter((t) => t.locationId === loc.id);
      const rev = txs.reduce((s, t) => s + t.totalAmount, 0);
      return {
        ...loc,
        txCount: txs.length,
        revenue: rev,
        available: Math.max(0, loc.totalSlots - loc.occupiedSlots),
      };
    });
  }, [state.locations, state.transactions]);

  // Payment method distribution
  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, {count: number; amount: number}>();
    for (const tx of state.transactions) {
      const cur = map.get(tx.paymentMethod) ?? {count: 0, amount: 0};
      cur.count += 1;
      cur.amount += tx.totalAmount;
      map.set(tx.paymentMethod, cur);
    }
    return Array.from(map.entries())
      .map(([method, val]) => ({method, ...val}))
      .sort((a, b) => b.amount - a.amount);
  }, [state.transactions]);

  // Filtered vehicles list
  const filteredTransactions = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return state.transactions.filter((t) => {
      if (statusFilter !== 'Semua' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.plateNumber.toLowerCase().includes(q) ||
        t.locationName.toLowerCase().includes(q) ||
        t.driverName.toLowerCase().includes(q)
      );
    });
  }, [state.transactions, searchTerm, statusFilter]);

  // Daily report data
  const dailyReportRows = useMemo(
    () => state.transactions.filter((t) => t.entryTime.slice(0, 10) === reportDate),
    [state.transactions, reportDate]
  );

  const dailyReportSummary = useMemo(() => {
    const revenue = dailyReportRows.reduce((s, t) => s + t.totalAmount, 0);
    const overtime = dailyReportRows.reduce((s, t) => s + t.overtimeAmount, 0);
    const qris = dailyReportRows.filter((t) => t.paymentMethod === 'QRIS').length;
    return {
      totalCount: dailyReportRows.length,
      completed: dailyReportRows.filter((t) => t.status === 'Selesai').length,
      active: dailyReportRows.filter((t) => t.status === 'Berlangsung').length,
      revenue,
      overtime,
      qrisPct: dailyReportRows.length > 0 ? Math.round((qris / dailyReportRows.length) * 100) : 0,
    };
  }, [dailyReportRows]);

  const handleExportCsv = () => {
    const header = [
      'Kode Parkir',
      'Plat Nomor',
      'Jenis Kendaraan',
      'Lokasi',
      'Waktu Masuk',
      'Waktu Keluar',
      'Tarif Dasar',
      'Overtime',
      'Total Tarif',
      'Metode Pembayaran',
      'Status',
    ];
    const rows = dailyReportRows.map((t) => [
      t.code,
      t.plateNumber,
      vehicleLabel(t.vehicleType),
      t.locationName,
      formatTimeWib(t.entryTime),
      formatTimeWib(t.actualExitTime || t.estimatedExitTime),
      String(t.baseAmount),
      String(t.overtimeAmount),
      String(t.totalAmount),
      t.paymentMethod,
      t.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-parkir-arjawinangun-${reportDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveTariff = async (rule: TariffRule) => {
    const draft = tariffDrafts[rule.id];
    if (!draft) return;
    setSavingId(rule.id);
    try {
      await onUpdateTariff(rule.id, draft);
      setActionBanner(`Tarif ${rule.label} berhasil diperbarui & disinkronkan.`);
      window.setTimeout(() => setActionBanner(null), 3000);
    } finally {
      setSavingId(null);
    }
  };

  const handleAdminCheckout = async (tx: ParkingTransaction) => {
    setSavingId(tx.id);
    try {
      await onCheckout({id: tx.id});
      setActionBanner(`Kendaraan ${tx.plateNumber} (${tx.code}) selesai keluar.`);
      window.setTimeout(() => setActionBanner(null), 3000);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* SIDEBAR NAVIGATION */}
        <aside className="w-full lg:w-64 shrink-0 bg-white rounded-xl border border-slate-200 p-3 space-y-1 no-print">
          <div className="px-3 py-2 border-b border-slate-100 mb-2">
            <div className="text-xs font-semibold text-slate-400">
              Panel Pengelola
            </div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">
              UPTD Parkir Arjawinangun
            </div>
          </div>

          {[
            {id: 'analitik' as const, label: 'Analitik Performa', icon: BarChart3},
            {id: 'kendaraan' as const, label: 'Kendaraan & QR', icon: Car},
            {id: 'tarif' as const, label: 'Tarif Otomatis', icon: SlidersHorizontal},
            {id: 'laporan' as const, label: 'Laporan Harian', icon: FileSpreadsheet},
            {
              id: 'notifikasi' as const,
              label: 'Notifikasi Keluar',
              icon: Bell,
              count: unreadCount,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full px-3 py-2.5 rounded-lg flex items-center justify-between text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#0D6B3F] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-xs font-mono font-bold tabular-nums ${
                      active ? 'text-emerald-100' : 'text-[#0D6B3F]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-[#0D6B3F]" />
              <span>
                Stream Admin: {wsConnected ? 'Terhubung' : 'Menghubungkan...'}
              </span>
            </div>
          </div>
        </aside>

        {/* MAIN ADMIN CONTENT */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {actionBanner && (
            <div className="px-4 py-3 rounded-xl bg-[#EFF8F3] border border-emerald-200 text-[#0D6B3F] text-sm font-semibold">
              {actionBanner}
            </div>
          )}

          {/* TOP KPI STRIP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">
                Pendapatan Hari Ini
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatRupiah(kpis.todayRevenue)}
              </div>
              <div className="mt-1 text-xs text-[#0D6B3F] font-medium tabular-nums">
                {kpis.todayCount} transaksi tercatat hari ini
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">
                Kendaraan Aktif di Area
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {kpis.activeVehicles} unit
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                Okupansi {kpis.occupancyPct}% ({kpis.occupiedSlots}/{kpis.totalSlots} slot)
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">
                Akumulasi Pendapatan (7 Hari)
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatRupiah(kpis.totalRevenue)}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {state.transactions.length} total sesi parkir
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">
                Adopsi Pembayaran QRIS
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-[#0D6B3F] tabular-nums">
                {kpis.qrisPct}%
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {unreadCount} notifikasi keluar belum dibaca
              </div>
            </div>
          </div>

          {/* SECTION 1: ANALITIK PERFORMA */}
          {section === 'analitik' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Analitik Pendapatan Operasional Berkala
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pemantauan performa pendapatan dan volume kendaraan seluruh titik parkir Arjawinangun.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        {id: 'harian', label: 'Harian'},
                        {id: 'mingguan', label: 'Mingguan'},
                        {id: 'bulanan', label: 'Bulanan'},
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPeriodFilter(tab.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          periodFilter === tab.id
                            ? 'bg-[#0D6B3F] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bar Chart */}
                <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-7 gap-3 items-end h-56 pt-6 border-b border-slate-200 pb-2">
                  {chartBuckets.map((bucket) => {
                    const heightPct = Math.max(
                      6,
                      Math.round((bucket.revenue / maxChartRevenue) * 100)
                    );
                    return (
                      <div
                        key={bucket.label}
                        className="flex flex-col items-center justify-end h-full gap-2 group"
                      >
                        <div className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums">
                          {bucket.revenue > 0
                            ? `${Math.round(bucket.revenue / 1000)}rb`
                            : '0'}
                        </div>
                        <div className="w-full max-w-[44px] flex-1 flex items-end">
                          <div
                            style={{height: `${heightPct}%`}}
                            className="w-full rounded-t-lg bg-[#0D6B3F] group-hover:bg-[#117a48] transition-all"
                            title={`${bucket.label}: ${formatRupiah(bucket.revenue)} (${bucket.count} kendaraan)`}
                          />
                        </div>
                        <div className="text-[11px] font-medium text-slate-500 text-center whitespace-nowrap">
                          {bucket.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Per-location breakdown */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <h3 className="text-base font-bold text-slate-900">
                    Performa per Lokasi Parkir
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {locationStats.map((loc) => {
                      const occPct = Math.round(
                        (loc.occupiedSlots / loc.totalSlots) * 100
                      );
                      return (
                        <div key={loc.id} className="py-3 space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold text-slate-900 flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-[#0D6B3F]" />
                              {loc.name}
                            </span>
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {formatRupiah(loc.revenue)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                            <span>
                              Terisi {loc.occupiedSlots}/{loc.totalSlots} slot ({occPct}%)
                            </span>
                            <span>{loc.txCount} transaksi</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              style={{width: `${occPct}%`}}
                              className="h-full bg-[#0D6B3F]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Method Share & Latest Exit Feed */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      Kanal Pembayaran Digital
                    </h3>
                    <span className="text-xs text-slate-500">Otomatis Terverifikasi</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {paymentBreakdown.map((item) => (
                      <div
                        key={item.method}
                        className="py-2.5 flex items-center justify-between text-sm"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">
                            {item.method}
                          </span>
                          <span className="text-xs text-slate-500 ml-2 tabular-nums">
                            · {item.count} transaksi
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {formatRupiah(item.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: KENDARAAN & QR */}
          {section === 'kendaraan' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Data Kendaraan & Verifikasi QR
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pantau kendaraan yang sedang terparkir maupun riwayat keluar secara real-time.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Cari plat atau kode ARJ..."
                      className="h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0D6B3F]"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['Semua', 'Berlangsung', 'Selesai'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
                          statusFilter === st
                            ? 'bg-[#0D6B3F] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">Kode</th>
                      <th className="py-2.5 pr-4">Plat & Jenis</th>
                      <th className="py-2.5 pr-4">Lokasi</th>
                      <th className="py-2.5 pr-4">Masuk / Keluar</th>
                      <th className="py-2.5 pr-4">Metode</th>
                      <th className="py-2.5 pr-4 text-right">Total Tarif</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredTransactions.slice(0, 20).map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">
                          {tx.code}
                        </td>
                        <td className="py-2.5 pr-4">
                          <div className="font-mono font-semibold text-slate-900">
                            {tx.plateNumber}
                          </div>
                          <div className="text-slate-500">
                            {vehicleLabel(tx.vehicleType)} · {tx.driverName}
                          </div>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-700">
                          {tx.locationName}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 tabular-nums">
                          {formatTimeWib(tx.entryTime)} –{' '}
                          {tx.actualExitTime
                            ? formatTimeWib(tx.actualExitTime)
                            : 'Aktif'}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-slate-700">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {formatRupiah(tx.totalAmount)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`font-semibold ${
                              tx.status === 'Berlangsung'
                                ? 'text-amber-700'
                                : 'text-[#0D6B3F]'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedQrTx(tx)}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            QR
                          </button>
                          {tx.status === 'Berlangsung' && (
                            <button
                              type="button"
                              disabled={savingId === tx.id}
                              onClick={() => handleAdminCheckout(tx)}
                              className="px-2.5 py-1 rounded bg-[#0D6B3F] hover:bg-[#0A5432] text-white font-semibold"
                            >
                              Keluarkan
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 3: MANAJEMEN TARIF OTOMATIS */}
          {section === 'tarif' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Pengaturan Tarif Parkir Otomatis
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perubahan tarif langsung berlaku otomatis pada kalkulator pengguna, gerbang QR, dan perhitungan overtime saat kendaraan keluar.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {state.tariffs.map((rule) => {
                  const draft = tariffDrafts[rule.id] ?? {};
                  const firstHour = draft.firstHourRate ?? rule.firstHourRate;
                  const perHour = draft.baseRatePerHour ?? rule.baseRatePerHour;
                  const cap = draft.maxDailyCap ?? rule.maxDailyCap;
                  const grace = draft.graceMinutes ?? rule.graceMinutes;
                  return (
                    <div
                      key={rule.id}
                      className="rounded-xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="font-bold text-sm text-slate-900">
                        {rule.label}
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="block text-slate-500 mb-1">
                            Tarif Jam Pertama (Rp)
                          </label>
                          <input
                            type="number"
                            step={500}
                            value={firstHour}
                            onChange={(e) =>
                              setTariffDrafts((prev) => ({
                                ...prev,
                                [rule.id]: {
                                  ...prev[rule.id],
                                  firstHourRate: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono font-semibold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-500 mb-1">
                            Tarif Per Jam Berikutnya (Rp)
                          </label>
                          <input
                            type="number"
                            step={500}
                            value={perHour}
                            onChange={(e) =>
                              setTariffDrafts((prev) => ({
                                ...prev,
                                [rule.id]: {
                                  ...prev[rule.id],
                                  baseRatePerHour: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono font-semibold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-500 mb-1">
                            Batas Maksimal Harian (Rp)
                          </label>
                          <input
                            type="number"
                            step={1000}
                            value={cap}
                            onChange={(e) =>
                              setTariffDrafts((prev) => ({
                                ...prev,
                                [rule.id]: {
                                  ...prev[rule.id],
                                  maxDailyCap: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono font-semibold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-500 mb-1">
                            Toleransi Keluar (Menit)
                          </label>
                          <input
                            type="number"
                            step={5}
                            value={grace}
                            onChange={(e) =>
                              setTariffDrafts((prev) => ({
                                ...prev,
                                [rule.id]: {
                                  ...prev[rule.id],
                                  graceMinutes: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono font-semibold tabular-nums"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={savingId === rule.id}
                        onClick={() => handleSaveTariff(rule)}
                        className="w-full h-10 rounded-lg bg-[#0D6B3F] hover:bg-[#0A5432] text-white text-xs font-semibold transition-colors"
                      >
                        {savingId === rule.id ? 'Menyimpan...' : 'Simpan Aturan Tarif'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 4: LAPORAN HARIAN */}
          {section === 'laporan' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Laporan Operasional Harian
                  </h2>
                  <p className="text-xs text-slate-500">
                    Rekapitulasi transaksi parkir dan pembayaran digital QRIS per tanggal.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 no-print">
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="h-9 px-3 rounded-lg bg-[#0D6B3F] hover:bg-[#0A5432] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-slate-100 py-4">
                <div>
                  <div className="text-xs text-slate-500">Total Pendapatan</div>
                  <div className="text-lg font-extrabold text-[#0D6B3F] tabular-nums mt-0.5">
                    {formatRupiah(dailyReportSummary.revenue)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Kendaraan</div>
                  <div className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {dailyReportSummary.totalCount} unit
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Denda Overtime</div>
                  <div className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {formatRupiah(dailyReportSummary.overtime)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Porsi QRIS</div>
                  <div className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {dailyReportSummary.qrisPct}%
                  </div>
                </div>
              </div>

              {dailyReportRows.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Tidak ada transaksi parkir tercatat pada tanggal {reportDate}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-2 pr-4">Kode</th>
                        <th className="py-2 pr-4">Plat Nomor</th>
                        <th className="py-2 pr-4">Lokasi</th>
                        <th className="py-2 pr-4">Masuk</th>
                        <th className="py-2 pr-4">Keluar</th>
                        <th className="py-2 pr-4">Kanal</th>
                        <th className="py-2 pr-4 text-right">Total</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {dailyReportRows.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">
                            {tx.code}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-slate-800">
                            {tx.plateNumber} ({vehicleLabel(tx.vehicleType)})
                          </td>
                          <td className="py-2.5 pr-4 text-slate-700">
                            {tx.locationName}
                          </td>
                          <td className="py-2.5 pr-4 tabular-nums">
                            {formatTimeWib(tx.entryTime)}
                          </td>
                          <td className="py-2.5 pr-4 tabular-nums">
                            {tx.actualExitTime
                              ? formatTimeWib(tx.actualExitTime)
                              : '—'}
                          </td>
                          <td className="py-2.5 pr-4">{tx.paymentMethod}</td>
                          <td className="py-2.5 pr-4 text-right font-mono font-bold tabular-nums">
                            {formatRupiah(tx.totalAmount)}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-[#0D6B3F]">
                            {tx.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SECTION 5: NOTIFIKASI REAL-TIME KENDARAAN KELUAR */}
          {section === 'notifikasi' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Notifikasi Real-Time Kendaraan Keluar
                    </h2>
                    <p className="text-xs text-slate-500">
                      Setiap kendaraan yang keluar dari gerbang atau aplikasi pengguna langsung muncul di sini via WebSocket.
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="px-3 py-2 rounded-lg bg-[#EFF8F3] text-[#0D6B3F] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCheck className="w-4 h-4" />
                      Tandai Semua Dibaca ({unreadCount})
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {state.notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`py-3.5 px-3 rounded-lg flex flex-wrap items-center justify-between gap-3 ${
                        !n.read ? 'bg-[#EFF8F3]/70' : ''
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-slate-900">
                          Kendaraan Keluar ·{' '}
                          <span className="font-mono">{n.plateNumber}</span> ({n.code})
                        </div>
                        <div className="text-xs text-slate-600 tabular-nums">
                          {n.locationName} · {vehicleLabel(n.vehicleType)} · Durasi{' '}
                          {formatDurationText(n.durationMinutes)} · Keluar pukul{' '}
                          {formatTimeWib(n.exitTime)} ({formatDateShort(n.exitTime)})
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-extrabold text-[#0D6B3F] font-mono">
                          {formatRupiah(n.totalAmount)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {n.paymentMethod}
                          {n.overtimeAmount > 0
                            ? ` · Overtime ${formatRupiah(n.overtimeAmount)}`
                            : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Laporan Masalah Pengguna */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-base font-bold text-slate-900">
                  Laporan Masalah Lapangan ({state.issues.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {state.issues.map((iss) => (
                    <div
                      key={iss.id}
                      className="py-3 flex flex-wrap items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {iss.category} · {iss.locationName} ({iss.plateNumber})
                        </div>
                        <p className="text-slate-600 mt-1">{iss.description}</p>
                        <div className="text-slate-400 mt-1">
                          Pelapor: {iss.reporterName} · {formatTimeWib(iss.createdAt)}
                        </div>
                      </div>
                      <span className="font-semibold text-amber-700">
                        {iss.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* QR VERIFICATION MODAL */}
      {selectedQrTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4 text-center">
            <h3 className="text-base font-bold text-slate-900">
              Kode QR Transaksi {selectedQrTx.code}
            </h3>
            <QrCodeDisplay
              value={selectedQrTx.qrPayload}
              size={180}
              label={`${selectedQrTx.plateNumber} · ${formatRupiah(
                selectedQrTx.totalAmount
              )}`}
            />
            <div className="text-xs text-slate-600 space-y-1">
              <div>{selectedQrTx.locationName}</div>
              <div>
                Metode: {selectedQrTx.paymentMethod} ({selectedQrTx.paymentStatus})
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedQrTx(null)}
              className="w-full h-10 rounded-xl bg-[#0D6B3F] text-white text-sm font-semibold"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
