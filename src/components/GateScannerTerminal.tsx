import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  DoorOpen,
  LogIn,
  QrCode,
  ScanLine,
} from 'lucide-react';
import type {
  AppStatePayload,
  ParkingTransaction,
  PaymentMethod,
  VehicleType,
} from '../types/parking';
import type {CheckInInput} from '../hooks/useParkingRealtime';
import {formatRupiah, formatTimeWib, vehicleLabel} from '../utils/format';
import {QrCodeDisplay} from './QrCodeDisplay';

interface GateScannerTerminalProps {
  state: AppStatePayload;
  onCheckIn: (input: CheckInInput) => Promise<ParkingTransaction>;
  onCheckout: (params: {
    id?: string;
    code?: string;
    extraMinutes?: number;
  }) => Promise<{transaction: ParkingTransaction}>;
}

export function GateScannerTerminal({
  state,
  onCheckIn,
  onCheckout,
}: GateScannerTerminalProps) {
  const [scanInput, setScanInput] = useState('');
  const [simulateOvertime, setSimulateOvertime] = useState(false);
  const [gatePlate, setGatePlate] = useState('E 2026 AR');
  const [gateLocationId, setGateLocationId] = useState(
    state.locations[0]?.id ?? 'loc-pasar'
  );
  const [gateVehicle, setGateVehicle] = useState<VehicleType>('mobil');
  const [gateHours, setGateHours] = useState(2);
  const [gateMethod, setGateMethod] = useState<PaymentMethod>('QRIS');
  const [busy, setBusy] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    ok: boolean;
    message: string;
    tx?: ParkingTransaction;
  } | null>(null);

  const activeList = useMemo(
    () => state.transactions.filter((t) => t.status === 'Berlangsung'),
    [state.transactions]
  );

  const handleScanCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    setBusy(true);
    try {
      const res = await onCheckout({
        code: scanInput.trim(),
        extraMinutes: simulateOvertime ? 185 : 0,
      });
      setResultBanner({
        ok: true,
        message: `Palang Terbuka! ${res.transaction.plateNumber} (${res.transaction.code}) keluar dengan tarif ${formatRupiah(
          res.transaction.totalAmount
        )}. Notifikasi real-time dikirim ke Admin.`,
        tx: res.transaction,
      });
      setScanInput('');
    } catch (err) {
      setResultBanner({
        ok: false,
        message: err instanceof Error ? err.message : 'Kode tidak ditemukan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleQuickGateCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const tx = await onCheckIn({
        plateNumber: gatePlate.trim().toUpperCase(),
        driverName: 'Pengunjung Gerbang',
        vehicleType: gateVehicle,
        locationId: gateLocationId,
        durationHours: gateHours,
        paymentMethod: gateMethod,
        autoPay: true,
      });
      setResultBanner({
        ok: true,
        message: `Kendaraan ${tx.plateNumber} masuk di ${tx.locationName}. Tiket QR ${tx.code} aktif (${formatRupiah(
          tx.totalAmount
        )}).`,
        tx,
      });
    } catch (err) {
      setResultBanner({
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal mencatat masuk.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {resultBanner && (
        <div
          className={`px-4 py-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-sm font-semibold ${
            resultBanner.ok
              ? 'bg-[#EFF8F3] border-emerald-200 text-[#0D6B3F]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {resultBanner.message}
          </span>
          <button
            type="button"
            onClick={() => setResultBanner(null)}
            className="text-xs underline"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: GATE EXIT QR SCANNER */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0D6B3F] text-white flex items-center justify-center">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Gerbang Keluar & Verifikasi QR
              </h2>
              <p className="text-xs text-slate-500">
                Scan atau masukkan Kode Parkir / Plat Nomor untuk membuka palang & mengirim notifikasi real-time ke Admin.
              </p>
            </div>
          </div>

          <form onSubmit={handleScanCheckout} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Kode Parkir (ARJxxxxx) atau Plat Nomor
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: ARJ12345 atau E 4821 KI"
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 font-mono font-bold text-sm uppercase focus:outline-none focus:border-[#0D6B3F]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 h-11 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <DoorOpen className="w-4 h-4" />
                  Buka Palang
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateOvertime}
                onChange={(e) => setSimulateOvertime(e.target.checked)}
                className="w-4 h-4 accent-[#0D6B3F]"
              />
              <span>
                Simulasikan keterlambatan (+3 jam) untuk menguji perhitungan tarif overtime otomatis
              </span>
            </label>
          </form>

          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500">
              Kendaraan Sedang Parkir ({activeList.length}) — Klik untuk isi scanner
            </div>
            {activeList.length === 0 ? (
              <p className="text-xs text-slate-500">
                Semua kendaraan sudah keluar. Catat kendaraan masuk di panel sebelah kanan.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeList.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setScanInput(tx.code)}
                    className="p-3 rounded-xl border border-slate-200 hover:border-[#0D6B3F] bg-[#F6F8F7] text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-xs text-slate-900">
                        {tx.code} · {tx.plateNumber}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {tx.locationName} · Masuk {formatTimeWib(tx.entryTime)}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#0D6B3F] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: GATE CHECK-IN + LATEST QR TICKET */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF8F3] text-[#0D6B3F] flex items-center justify-center">
                <LogIn className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Catat Kendaraan Masuk (Gerbang)
                </h2>
                <p className="text-xs text-slate-500">
                  Menghitung tarif otomatis & menerbitkan tiket QRIS secara instan.
                </p>
              </div>
            </div>

            <form onSubmit={handleQuickGateCheckIn} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Plat Nomor
                </label>
                <input
                  type="text"
                  required
                  value={gatePlate}
                  onChange={(e) => setGatePlate(e.target.value.toUpperCase())}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono font-bold text-sm uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Jenis Kendaraan
                </label>
                <select
                  value={gateVehicle}
                  onChange={(e) => setGateVehicle(e.target.value as VehicleType)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                >
                  {state.tariffs.map((t) => (
                    <option key={t.id} value={t.vehicleType}>
                      {vehicleLabel(t.vehicleType)} ({formatRupiah(t.firstHourRate)}/jam)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Lokasi Gerbang
                </label>
                <select
                  value={gateLocationId}
                  onChange={(e) => setGateLocationId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                >
                  {state.locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Durasi (Jam)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={gateHours}
                    onChange={(e) => setGateHours(Math.max(1, Number(e.target.value)))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Pembayaran
                  </label>
                  <select
                    value={gateMethod}
                    onChange={(e) => setGateMethod(e.target.value as PaymentMethod)}
                    className="w-full h-10 px-2 rounded-lg border border-slate-200 text-xs font-semibold"
                  >
                    <option value="QRIS">QRIS</option>
                    <option value="DANA">DANA</option>
                    <option value="OVO">OVO</option>
                    <option value="GoPay">GoPay</option>
                    <option value="ShopeePay">ShopeePay</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2 pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0D6B3F] hover:bg-[#0A5432] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <QrCode className="w-4 h-4" />
                  Terbitkan Tiket Masuk QR
                </button>
              </div>
            </form>
          </div>

          {resultBanner?.tx && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-5">
              <QrCodeDisplay
                value={resultBanner.tx.qrPayload}
                size={110}
                label={resultBanner.tx.code}
              />
              <div className="space-y-1 text-xs">
                <div className="text-sm font-bold text-slate-900">
                  Struk Digital {resultBanner.tx.code}
                </div>
                <div className="text-slate-600">
                  Plat: <span className="font-mono font-bold">{resultBanner.tx.plateNumber}</span> ·{' '}
                  {vehicleLabel(resultBanner.tx.vehicleType)}
                </div>
                <div className="text-slate-600">{resultBanner.tx.locationName}</div>
                <div className="font-mono font-bold text-sm text-[#0D6B3F] tabular-nums pt-1">
                  {formatRupiah(resultBanner.tx.totalAmount)} ({resultBanner.tx.paymentMethod})
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
