import type {VehicleType} from '../types/parking';

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatTimeWib(isoString: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDateShort(isoString: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeCompact(isoString: string | null): string {
  if (!isoString) return '—';
  return `${formatTimeWib(isoString)}, ${formatDateShort(isoString)}`;
}

export function formatDurationText(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs} jam ${mins} mnt` : `${hrs} jam`;
}

export function vehicleLabel(type: VehicleType): string {
  if (type === 'motor') return 'Motor';
  if (type === 'mobil') return 'Mobil';
  return 'Niaga / Box';
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
