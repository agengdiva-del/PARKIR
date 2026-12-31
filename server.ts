import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {WebSocketServer, WebSocket} from 'ws';
import type {
  AppStatePayload,
  ExitNotification,
  IssueReport,
  ParkingLocation,
  ParkingTransaction,
  PaymentMethod,
  TariffRule,
  VehicleType,
} from './src/types/parking.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'parking-store.json');

function buildQrisPayload(code: string, amount: number, locationName: string): string {
  const merchant = locationName.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 22);
  return `00020101021226590014ID.CO.QRIS.WWW0215ID10260008491230303UME51440014ID.CO.PARKIRARJ0215${code}520475235303360540${String(amount)}5802ID59${String(merchant.length).padStart(2, '0')}${merchant}6012ARJAWINANGUN62200516${code}6304A9F2`;
}

function createSeedState(): AppStatePayload {
  const now = new Date();
  const todayIso = (hoursAgo: number, mins = 0) => {
    const d = new Date(now.getTime() - hoursAgo * 3600_000 - mins * 60_000);
    return d.toISOString();
  };
  const dayOffsetIso = (daysAgo: number, hour: number, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  const locations: ParkingLocation[] = [
    {
      id: 'loc-pasar',
      name: 'Pasar Arjawinangun',
      address: 'Jl. Pahlawan No. 14, Arjawinangun, Cirebon',
      distanceText: '120 m',
      totalSlots: 80,
      occupiedSlots: 30,
      mapX: 66,
      mapY: 32,
      operatingHours: '05:00 - 22:00 WIB',
      officerName: 'Petugas Hendra S.',
    },
    {
      id: 'loc-stasiun',
      name: 'Stasiun Arjawinangun',
      address: 'Jl. Stasiun No. 2, Kebonturi, Arjawinangun',
      distanceText: '350 m',
      totalSlots: 55,
      occupiedSlots: 25,
      mapX: 28,
      mapY: 46,
      operatingHours: '24 Jam',
      officerName: 'Petugas Dedi K.',
    },
    {
      id: 'loc-terminal',
      name: 'Terminal Arjawinangun',
      address: 'Jl. By Pass Arjawinangun Km. 21',
      distanceText: '800 m',
      totalSlots: 65,
      occupiedSlots: 25,
      mapX: 63,
      mapY: 57,
      operatingHours: '24 Jam',
      officerName: 'Petugas Agus R.',
    },
    {
      id: 'loc-alun',
      name: 'Alun-alun Arjawinangun',
      address: 'Jl. Nyimas Gandasari, Jungjang, Arjawinangun',
      distanceText: '1,2 km',
      totalSlots: 45,
      occupiedSlots: 20,
      mapX: 44,
      mapY: 74,
      operatingHours: '06:00 - 23:00 WIB',
      officerName: 'Petugas Rizki M.',
    },
  ];

  const tariffs: TariffRule[] = [
    {
      id: 'tariff-motor',
      vehicleType: 'motor',
      label: 'Sepeda Motor (Roda 2)',
      firstHourRate: 2000,
      baseRatePerHour: 2000,
      maxDailyCap: 12000,
      graceMinutes: 10,
      updatedAt: dayOffsetIso(2, 8, 0),
    },
    {
      id: 'tariff-mobil',
      vehicleType: 'mobil',
      label: 'Mobil Penumpang (Roda 4)',
      firstHourRate: 5000,
      baseRatePerHour: 5000,
      maxDailyCap: 35000,
      graceMinutes: 15,
      updatedAt: dayOffsetIso(2, 8, 0),
    },
    {
      id: 'tariff-niaga',
      vehicleType: 'niaga',
      label: 'Pickup / Box Niaga',
      firstHourRate: 8000,
      baseRatePerHour: 7000,
      maxDailyCap: 50000,
      graceMinutes: 15,
      updatedAt: dayOffsetIso(2, 8, 0),
    },
  ];

  const transactions: ParkingTransaction[] = [
    {
      id: 'tx-active-1',
      code: 'ARJ12345',
      plateNumber: 'E 4821 KI',
      driverName: 'Ahmad Fauzi',
      driverPhone: '0812 3456 7890',
      vehicleType: 'motor',
      locationId: 'loc-pasar',
      locationName: 'Pasar Arjawinangun',
      durationHours: 2,
      entryTime: todayIso(1, 15),
      estimatedExitTime: todayIso(-0.75, 0),
      actualExitTime: null,
      baseAmount: 4000,
      overtimeAmount: 0,
      totalAmount: 4000,
      paymentMethod: 'QRIS',
      paymentStatus: 'Lunas',
      status: 'Berlangsung',
      qrPayload: buildQrisPayload('ARJ12345', 4000, 'Pasar Arjawinangun'),
      createdAt: todayIso(1, 15),
    },
    {
      id: 'tx-active-2',
      code: 'ARJ12409',
      plateNumber: 'E 1542 LZ',
      driverName: 'Siti Aminah',
      driverPhone: '0852 2480 9912',
      vehicleType: 'mobil',
      locationId: 'loc-stasiun',
      locationName: 'Stasiun Arjawinangun',
      durationHours: 3,
      entryTime: todayIso(2, 5),
      estimatedExitTime: todayIso(-0.9, 0),
      actualExitTime: null,
      baseAmount: 15000,
      overtimeAmount: 0,
      totalAmount: 15000,
      paymentMethod: 'GoPay',
      paymentStatus: 'Lunas',
      status: 'Berlangsung',
      qrPayload: buildQrisPayload('ARJ12409', 15000, 'Stasiun Arjawinangun'),
      createdAt: todayIso(2, 5),
    },
    {
      id: 'tx-active-3',
      code: 'ARJ12431',
      plateNumber: 'E 8810 AA',
      driverName: 'Budi Santoso',
      driverPhone: '0877 1903 4421',
      vehicleType: 'niaga',
      locationId: 'loc-terminal',
      locationName: 'Terminal Arjawinangun',
      durationHours: 2,
      entryTime: todayIso(0, 40),
      estimatedExitTime: todayIso(-1.3, 0),
      actualExitTime: null,
      baseAmount: 15000,
      overtimeAmount: 0,
      totalAmount: 15000,
      paymentMethod: 'QRIS',
      paymentStatus: 'Lunas',
      status: 'Berlangsung',
      qrPayload: buildQrisPayload('ARJ12431', 15000, 'Terminal Arjawinangun'),
      createdAt: todayIso(0, 40),
    },
    {
      id: 'tx-today-done-1',
      code: 'ARJ12290',
      plateNumber: 'E 3019 MK',
      driverName: 'Ahmad Fauzi',
      driverPhone: '0812 3456 7890',
      vehicleType: 'motor',
      locationId: 'loc-pasar',
      locationName: 'Pasar Arjawinangun',
      durationHours: 2,
      entryTime: todayIso(5, 30),
      estimatedExitTime: todayIso(3, 30),
      actualExitTime: todayIso(3, 35),
      baseAmount: 4000,
      overtimeAmount: 0,
      totalAmount: 4000,
      paymentMethod: 'QRIS',
      paymentStatus: 'Lunas',
      status: 'Selesai',
      qrPayload: buildQrisPayload('ARJ12290', 4000, 'Pasar Arjawinangun'),
      createdAt: todayIso(5, 30),
    },
    {
      id: 'tx-today-done-2',
      code: 'ARJ12302',
      plateNumber: 'E 1784 NP',
      driverName: 'Rina Kusuma',
      driverPhone: '0813 8842 1190',
      vehicleType: 'mobil',
      locationId: 'loc-alun',
      locationName: 'Alun-alun Arjawinangun',
      durationHours: 2,
      entryTime: todayIso(4, 50),
      estimatedExitTime: todayIso(2, 50),
      actualExitTime: todayIso(2, 10),
      baseAmount: 10000,
      overtimeAmount: 5000,
      totalAmount: 15000,
      paymentMethod: 'DANA',
      paymentStatus: 'Lunas',
      status: 'Selesai',
      qrPayload: buildQrisPayload('ARJ12302', 15000, 'Alun-alun Arjawinangun'),
      createdAt: todayIso(4, 50),
    },
    {
      id: 'tx-today-done-3',
      code: 'ARJ12318',
      plateNumber: 'E 5291 QW',
      driverName: 'Yusuf Maulana',
      driverPhone: '0819 3340 7721',
      vehicleType: 'motor',
      locationId: 'loc-stasiun',
      locationName: 'Stasiun Arjawinangun',
      durationHours: 3,
      entryTime: todayIso(4, 0),
      estimatedExitTime: todayIso(1, 0),
      actualExitTime: todayIso(1, 5),
      baseAmount: 6000,
      overtimeAmount: 0,
      totalAmount: 6000,
      paymentMethod: 'QRIS',
      paymentStatus: 'Lunas',
      status: 'Selesai',
      qrPayload: buildQrisPayload('ARJ12318', 6000, 'Stasiun Arjawinangun'),
      createdAt: todayIso(4, 0),
    },
    {
      id: 'tx-today-done-4',
      code: 'ARJ12334',
      plateNumber: 'E 1902 VB',
      driverName: 'Dewi Lestari',
      driverPhone: '0821 7760 2231',
      vehicleType: 'mobil',
      locationId: 'loc-terminal',
      locationName: 'Terminal Arjawinangun',
      durationHours: 2,
      entryTime: todayIso(3, 15),
      estimatedExitTime: todayIso(1, 15),
      actualExitTime: todayIso(1, 20),
      baseAmount: 10000,
      overtimeAmount: 0,
      totalAmount: 10000,
      paymentMethod: 'OVO',
      paymentStatus: 'Lunas',
      status: 'Selesai',
      qrPayload: buildQrisPayload('ARJ12334', 10000, 'Terminal Arjawinangun'),
      createdAt: todayIso(3, 15),
    },
  ];

  // Add past 6 days of historical transactions for periodic analytics & daily reports
  const histSeeds: Array<{
    daysAgo: number;
    hour: number;
    code: string;
    plate: string;
    driver: string;
    type: VehicleType;
    locId: string;
    locName: string;
    hours: number;
    method: PaymentMethod;
  }> = [
    {daysAgo: 1, hour: 9, code: 'ARJ11904', plate: 'E 4821 KI', driver: 'Ahmad Fauzi', type: 'motor', locId: 'loc-stasiun', locName: 'Stasiun Arjawinangun', hours: 2, method: 'QRIS'},
    {daysAgo: 1, hour: 11, code: 'ARJ11921', plate: 'E 1129 GH', driver: 'Herianto', type: 'mobil', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 3, method: 'GoPay'},
    {daysAgo: 1, hour: 14, code: 'ARJ11952', plate: 'E 8201 JK', driver: 'Taufik H.', type: 'niaga', locId: 'loc-terminal', locName: 'Terminal Arjawinangun', hours: 2, method: 'QRIS'},
    {daysAgo: 1, hour: 16, code: 'ARJ11977', plate: 'E 2931 TR', driver: 'Nadia Putri', type: 'motor', locId: 'loc-alun', locName: 'Alun-alun Arjawinangun', hours: 2, method: 'ShopeePay'},
    {daysAgo: 2, hour: 9, code: 'ARJ11810', plate: 'E 4821 KI', driver: 'Ahmad Fauzi', type: 'motor', locId: 'loc-alun', locName: 'Alun-alun Arjawinangun', hours: 2, method: 'QRIS'},
    {daysAgo: 2, hour: 13, code: 'ARJ11834', plate: 'E 1034 KL', driver: 'Fajar Pratama', type: 'mobil', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 4, method: 'DANA'},
    {daysAgo: 2, hour: 15, code: 'ARJ11860', plate: 'E 6741 MN', driver: 'Suherman', type: 'motor', locId: 'loc-stasiun', locName: 'Stasiun Arjawinangun', hours: 3, method: 'QRIS'},
    {daysAgo: 3, hour: 8, code: 'ARJ11702', plate: 'E 4821 KI', driver: 'Ahmad Fauzi', type: 'mobil', locId: 'loc-terminal', locName: 'Terminal Arjawinangun', hours: 2, method: 'Transfer Bank'},
    {daysAgo: 3, hour: 12, code: 'ARJ11748', plate: 'E 3110 BG', driver: 'Lina Marlina', type: 'motor', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 3, method: 'QRIS'},
    {daysAgo: 3, hour: 17, code: 'ARJ11789', plate: 'E 1995 CV', driver: 'Rizal Akbar', type: 'mobil', locId: 'loc-alun', locName: 'Alun-alun Arjawinangun', hours: 2, method: 'OVO'},
    {daysAgo: 4, hour: 10, code: 'ARJ11615', plate: 'E 5402 DF', driver: 'Wahyudi', type: 'niaga', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 3, method: 'QRIS'},
    {daysAgo: 4, hour: 14, code: 'ARJ11644', plate: 'E 7120 ER', driver: 'Indah Sari', type: 'mobil', locId: 'loc-stasiun', locName: 'Stasiun Arjawinangun', hours: 2, method: 'GoPay'},
    {daysAgo: 5, hour: 9, code: 'ARJ11509', plate: 'E 2289 YU', driver: 'Kamaludin', type: 'motor', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 2, method: 'QRIS'},
    {daysAgo: 5, hour: 15, code: 'ARJ11561', plate: 'E 1408 ZX', driver: 'Samsul Hadi', type: 'mobil', locId: 'loc-terminal', locName: 'Terminal Arjawinangun', hours: 3, method: 'DANA'},
    {daysAgo: 6, hour: 10, code: 'ARJ11412', plate: 'E 6190 PL', driver: 'Nurul Huda', type: 'motor', locId: 'loc-alun', locName: 'Alun-alun Arjawinangun', hours: 2, method: 'QRIS'},
    {daysAgo: 6, hour: 16, code: 'ARJ11455', plate: 'E 1882 OP', driver: 'Teguh Karya', type: 'mobil', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 2, method: 'QRIS'},
  ];

  for (const h of histSeeds) {
    const rule = tariffs.find((t) => t.vehicleType === h.type)!;
    const baseAmount = Math.min(
      rule.maxDailyCap,
      rule.firstHourRate + Math.max(0, h.hours - 1) * rule.baseRatePerHour
    );
    const entry = dayOffsetIso(h.daysAgo, h.hour, 0);
    const exit = dayOffsetIso(h.daysAgo, h.hour + h.hours, 0);
    transactions.push({
      id: `tx-hist-${h.code}`,
      code: h.code,
      plateNumber: h.plate,
      driverName: h.driver,
      driverPhone: '0812 0000 0000',
      vehicleType: h.type,
      locationId: h.locId,
      locationName: h.locName,
      durationHours: h.hours,
      entryTime: entry,
      estimatedExitTime: exit,
      actualExitTime: exit,
      baseAmount,
      overtimeAmount: 0,
      totalAmount: baseAmount,
      paymentMethod: h.method,
      paymentStatus: 'Lunas',
      status: 'Selesai',
      qrPayload: buildQrisPayload(h.code, baseAmount, h.locName),
      createdAt: entry,
    });
  }

  const notifications: ExitNotification[] = [
    {
      id: 'notif-seed-1',
      transactionId: 'tx-today-done-4',
      code: 'ARJ12334',
      plateNumber: 'E 1902 VB',
      vehicleType: 'mobil',
      locationName: 'Terminal Arjawinangun',
      entryTime: todayIso(3, 15),
      exitTime: todayIso(1, 20),
      durationMinutes: 115,
      totalAmount: 10000,
      overtimeAmount: 0,
      paymentMethod: 'OVO',
      read: false,
      timestamp: todayIso(1, 20),
    },
    {
      id: 'notif-seed-2',
      transactionId: 'tx-today-done-3',
      code: 'ARJ12318',
      plateNumber: 'E 5291 QW',
      vehicleType: 'motor',
      locationName: 'Stasiun Arjawinangun',
      entryTime: todayIso(4, 0),
      exitTime: todayIso(1, 5),
      durationMinutes: 175,
      totalAmount: 6000,
      overtimeAmount: 0,
      paymentMethod: 'QRIS',
      read: true,
      timestamp: todayIso(1, 5),
    },
    {
      id: 'notif-seed-3',
      transactionId: 'tx-today-done-2',
      code: 'ARJ12302',
      plateNumber: 'E 1784 NP',
      vehicleType: 'mobil',
      locationName: 'Alun-alun Arjawinangun',
      entryTime: todayIso(4, 50),
      exitTime: todayIso(2, 10),
      durationMinutes: 160,
      totalAmount: 15000,
      overtimeAmount: 5000,
      paymentMethod: 'DANA',
      read: true,
      timestamp: todayIso(2, 10),
    },
  ];

  const issues: IssueReport[] = [
    {
      id: 'iss-1',
      locationName: 'Pasar Arjawinangun',
      plateNumber: 'E 4821 KI',
      category: 'Palang Gerbang',
      description: 'Sensor QR pada gerbang masuk timur agak lambat membaca saat siang terik.',
      reporterName: 'Ahmad Fauzi',
      status: 'Ditindaklanjuti',
      createdAt: todayIso(3, 0),
    },
  ];

  return {
    locations,
    tariffs,
    transactions,
    notifications,
    issues,
    userProfile: {
      name: 'Ahmad Fauzi',
      phone: '0812 3456 7890',
      defaultPlate: 'E 4821 KI',
      preferredMethod: 'QRIS',
    },
  };
}

function loadStore(): AppStatePayload {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as AppStatePayload;
      if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.locations)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read store, initializing seed:', err);
  }
  const seeded = createSeedState();
  saveStore(seeded);
  return seeded;
}

function saveStore(data: AppStatePayload): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save store:', err);
  }
}

let state: AppStatePayload = loadStore();

function calculateInitialTariff(vehicleType: VehicleType, durationHours: number): number {
  const rule = state.tariffs.find((t) => t.vehicleType === vehicleType) ?? state.tariffs[0];
  const hours = Math.max(1, Math.round(durationHours));
  const raw = rule.firstHourRate + Math.max(0, hours - 1) * rule.baseRatePerHour;
  return Math.min(rule.maxDailyCap, raw);
}

function calculateExitTariff(
  tx: ParkingTransaction,
  actualExitDate: Date,
  simulatedExtraMinutes = 0
): {totalAmount: number; overtimeAmount: number; durationMinutes: number} {
  const rule = state.tariffs.find((t) => t.vehicleType === tx.vehicleType) ?? state.tariffs[0];
  const entryMs = new Date(tx.entryTime).getTime();
  const elapsedMs = Math.max(60_000, actualExitDate.getTime() - entryMs) + simulatedExtraMinutes * 60_000;
  const durationMinutes = Math.max(1, Math.round(elapsedMs / 60_000));
  const allowedMinutes = tx.durationHours * 60 + rule.graceMinutes;

  let overtimeAmount = 0;
  if (durationMinutes > allowedMinutes) {
    const overtimeHours = Math.ceil((durationMinutes - allowedMinutes) / 60);
    overtimeAmount = overtimeHours * rule.baseRatePerHour;
  }
  const uncapped = tx.baseAmount + overtimeAmount;
  const totalAmount = Math.min(rule.maxDailyCap, uncapped);
  const effectiveOvertime = Math.max(0, totalAmount - tx.baseAmount);
  return {totalAmount, overtimeAmount: effectiveOvertime, durationMinutes};
}

function generateParkingCode(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  const code = `ARJ${num}`;
  if (state.transactions.some((t) => t.code === code)) {
    return generateParkingCode();
  }
  return code;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({server, path: '/ws'});

  function broadcast(type: string, payload: unknown): void {
    const message = JSON.stringify({type, payload});
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({type: 'init', payload: state}));
  });

  // Health & full state
  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok', activeSessions: state.transactions.filter((t) => t.status === 'Berlangsung').length});
  });

  app.get('/api/state', (_req, res) => {
    res.json(state);
  });

  // Check-in / Create parking booking
  app.post('/api/parking/checkin', (req, res) => {
    const {
      plateNumber,
      driverName,
      driverPhone,
      vehicleType,
      locationId,
      durationHours,
      paymentMethod,
      autoPay,
    } = req.body as {
      plateNumber?: string;
      driverName?: string;
      driverPhone?: string;
      vehicleType?: VehicleType;
      locationId?: string;
      durationHours?: number;
      paymentMethod?: PaymentMethod;
      autoPay?: boolean;
    };

    const loc = state.locations.find((l) => l.id === locationId) ?? state.locations[0];
    if (loc.occupiedSlots >= loc.totalSlots) {
      res.status(400).json({error: `Slot parkir di ${loc.name} sedang penuh.`});
      return;
    }

    const vType: VehicleType = vehicleType === 'mobil' || vehicleType === 'niaga' ? vehicleType : 'motor';
    const hours = Math.max(1, Math.min(24, Number(durationHours) || 2));
    const baseAmount = calculateInitialTariff(vType, hours);
    const now = new Date();
    const estimatedExit = new Date(now.getTime() + hours * 3600_000);
    const code = generateParkingCode();
    const cleanPlate = (plateNumber || state.userProfile.defaultPlate || 'E 4821 KI')
      .toUpperCase()
      .trim()
      .slice(0, 14);
    const method: PaymentMethod = paymentMethod || 'QRIS';

    const tx: ParkingTransaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code,
      plateNumber: cleanPlate,
      driverName: (driverName || state.userProfile.name).trim(),
      driverPhone: (driverPhone || state.userProfile.phone).trim(),
      vehicleType: vType,
      locationId: loc.id,
      locationName: loc.name,
      durationHours: hours,
      entryTime: now.toISOString(),
      estimatedExitTime: estimatedExit.toISOString(),
      actualExitTime: null,
      baseAmount,
      overtimeAmount: 0,
      totalAmount: baseAmount,
      paymentMethod: method,
      paymentStatus: autoPay ? 'Lunas' : 'Menunggu',
      status: 'Berlangsung',
      qrPayload: buildQrisPayload(code, baseAmount, loc.name),
      createdAt: now.toISOString(),
    };

    loc.occupiedSlots = Math.min(loc.totalSlots, loc.occupiedSlots + 1);
    state.transactions.unshift(tx);
    saveStore(state);

    broadcast('parking:checkin', {transaction: tx, locations: state.locations});
    res.status(201).json({transaction: tx, locations: state.locations});
  });

  // Confirm digital QRIS / E-Wallet payment
  app.post('/api/parking/pay', (req, res) => {
    const {id, code, paymentMethod} = req.body as {
      id?: string;
      code?: string;
      paymentMethod?: PaymentMethod;
    };

    const tx = state.transactions.find((t) => (id && t.id === id) || (code && t.code === code.toUpperCase().trim()));
    if (!tx) {
      res.status(404).json({error: 'Transaksi parkir tidak ditemukan.'});
      return;
    }

    if (paymentMethod) {
      tx.paymentMethod = paymentMethod;
    }
    tx.paymentStatus = 'Lunas';
    tx.qrPayload = buildQrisPayload(tx.code, tx.totalAmount, tx.locationName);
    saveStore(state);

    broadcast('parking:paid', {transaction: tx});
    res.json({transaction: tx});
  });

  // Vehicle Exit -> Automatic Tariff Finalization + Real-Time Admin Notification
  app.post('/api/parking/checkout', (req, res) => {
    const {id, code, extraMinutes} = req.body as {
      id?: string;
      code?: string;
      extraMinutes?: number;
    };

    const normalizedCode = code ? code.toUpperCase().trim() : undefined;
    const tx = state.transactions.find(
      (t) => (id && t.id === id) || (normalizedCode && (t.code === normalizedCode || t.plateNumber === normalizedCode))
    );

    if (!tx) {
      res.status(404).json({error: 'Kode parkir atau plat nomor tidak ditemukan.'});
      return;
    }

    if (tx.status === 'Selesai') {
      res.status(400).json({error: `Kendaraan ${tx.plateNumber} (${tx.code}) sudah keluar sebelumnya.`});
      return;
    }

    const exitDate = new Date();
    const {totalAmount, overtimeAmount, durationMinutes} = calculateExitTariff(
      tx,
      exitDate,
      Number(extraMinutes) || 0
    );

    tx.actualExitTime = exitDate.toISOString();
    tx.overtimeAmount = overtimeAmount;
    tx.totalAmount = totalAmount;
    tx.paymentStatus = 'Lunas';
    tx.status = 'Selesai';
    tx.qrPayload = buildQrisPayload(tx.code, tx.totalAmount, tx.locationName);

    const loc = state.locations.find((l) => l.id === tx.locationId);
    if (loc) {
      loc.occupiedSlots = Math.max(0, loc.occupiedSlots - 1);
    }

    const notification: ExitNotification = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      transactionId: tx.id,
      code: tx.code,
      plateNumber: tx.plateNumber,
      vehicleType: tx.vehicleType,
      locationName: tx.locationName,
      entryTime: tx.entryTime,
      exitTime: tx.actualExitTime,
      durationMinutes,
      totalAmount: tx.totalAmount,
      overtimeAmount: tx.overtimeAmount,
      paymentMethod: tx.paymentMethod,
      read: false,
      timestamp: exitDate.toISOString(),
    };

    state.notifications.unshift(notification);
    if (state.notifications.length > 60) {
      state.notifications = state.notifications.slice(0, 60);
    }
    saveStore(state);

    broadcast('vehicle:exited', {
      transaction: tx,
      notification,
      locations: state.locations,
    });

    res.json({transaction: tx, notification, locations: state.locations});
  });

  // Update automatic tariff rule
  app.put('/api/tariffs/:id', (req, res) => {
    const {id} = req.params;
    const {firstHourRate, baseRatePerHour, maxDailyCap, graceMinutes} = req.body as Partial<TariffRule>;
    const rule = state.tariffs.find((t) => t.id === id);
    if (!rule) {
      res.status(404).json({error: 'Aturan tarif tidak ditemukan.'});
      return;
    }

    if (typeof firstHourRate === 'number' && firstHourRate >= 500) {
      rule.firstHourRate = Math.round(firstHourRate);
    }
    if (typeof baseRatePerHour === 'number' && baseRatePerHour >= 500) {
      rule.baseRatePerHour = Math.round(baseRatePerHour);
    }
    if (typeof maxDailyCap === 'number' && maxDailyCap >= rule.firstHourRate) {
      rule.maxDailyCap = Math.round(maxDailyCap);
    }
    if (typeof graceMinutes === 'number' && graceMinutes >= 0) {
      rule.graceMinutes = Math.round(graceMinutes);
    }
    rule.updatedAt = new Date().toISOString();
    saveStore(state);

    broadcast('tariff:updated', {tariffs: state.tariffs});
    res.json({tariff: rule, tariffs: state.tariffs});
  });

  // Mark all notifications read
  app.post('/api/notifications/read-all', (_req, res) => {
    for (const n of state.notifications) {
      n.read = true;
    }
    saveStore(state);
    broadcast('notifications:read', {notifications: state.notifications});
    res.json({notifications: state.notifications});
  });

  // Submit user issue report
  app.post('/api/reports/issue', (req, res) => {
    const {locationName, plateNumber, category, description, reporterName} = req.body as Partial<IssueReport>;
    if (!description || !description.trim()) {
      res.status(400).json({error: 'Deskripsi masalah wajib diisi.'});
      return;
    }
    const issue: IssueReport = {
      id: `iss-${Date.now()}`,
      locationName: locationName || 'Pasar Arjawinangun',
      plateNumber: (plateNumber || state.userProfile.defaultPlate).toUpperCase().trim(),
      category: category || 'Kendala Pembayaran',
      description: description.trim(),
      reporterName: (reporterName || state.userProfile.name).trim(),
      status: 'Baru',
      createdAt: new Date().toISOString(),
    };
    state.issues.unshift(issue);
    saveStore(state);
    broadcast('issue:created', {issue});
    res.status(201).json({issue});
  });

  // Update user profile
  app.put('/api/profile', (req, res) => {
    const {name, phone, defaultPlate, preferredMethod} = req.body as Partial<AppStatePayload['userProfile']>;
    if (name) state.userProfile.name = name.trim();
    if (phone) state.userProfile.phone = phone.trim();
    if (defaultPlate) state.userProfile.defaultPlate = defaultPlate.toUpperCase().trim();
    if (preferredMethod) state.userProfile.preferredMethod = preferredMethod;
    saveStore(state);
    broadcast('profile:updated', {userProfile: state.userProfile});
    res.json({userProfile: state.userProfile});
  });

  // Daily report endpoint
  app.get('/api/reports/daily', (req, res) => {
    const dateParam = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
    const matching = state.transactions.filter((t) => t.entryTime.slice(0, 10) === dateParam);
    const totalRevenue = matching.reduce((acc, t) => acc + (t.paymentStatus === 'Lunas' ? t.totalAmount : 0), 0);
    const qrisCount = matching.filter((t) => t.paymentMethod === 'QRIS').length;
    res.json({
      date: dateParam,
      totalTransactions: matching.length,
      activeCount: matching.filter((t) => t.status === 'Berlangsung').length,
      completedCount: matching.filter((t) => t.status === 'Selesai').length,
      totalRevenue,
      qrisSharePercent: matching.length > 0 ? Math.round((qrisCount / matching.length) * 100) : 0,
      transactions: matching,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Parkir Arjawinangun server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
