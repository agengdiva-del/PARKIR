import type {
  AppStatePayload,
  ExitNotification,
  IssueReport,
  ParkingLocation,
  ParkingTransaction,
  PaymentMethod,
  TariffRule,
  UserProfile,
  VehicleType,
} from '../types/parking';

const STORAGE_KEY = 'parkir_arjawinangun_local_state_v1';

function buildQrisPayload(
  code: string,
  amount: number,
  locationName: string
): string {
  const merchant = locationName
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .slice(0, 22);
  return `00020101021226590014ID.CO.QRIS.WWW0215ID10260008491230303UME51440014ID.CO.PARKIRARJ0215${code}520475235303360540${String(
    amount
  )}5802ID59${String(merchant.length).padStart(
    2,
    '0'
  )}${merchant}6012ARJAWINANGUN62200516${code}6304A9F2`;
}

function createInitialSeed(): AppStatePayload {
  const now = new Date();
  const todayIso = (hoursAgo: number, mins = 0) =>
    new Date(now.getTime() - hoursAgo * 3600_000 - mins * 60_000).toISOString();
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
  ];

  const notifications: ExitNotification[] = [
    {
      id: 'notif-seed-1',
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
      read: false,
      timestamp: todayIso(2, 10),
    },
  ];

  const issues: IssueReport[] = [
    {
      id: 'iss-1',
      locationName: 'Pasar Arjawinangun',
      plateNumber: 'E 4821 KI',
      category: 'Palang Gerbang',
      description:
        'Sensor QR pada gerbang masuk timur agak lambat membaca saat siang terik.',
      reporterName: 'Ahmad Fauzi',
      status: 'Ditindaklanjuti',
      createdAt: todayIso(3, 0),
    },
  ];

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
    {daysAgo: 2, hour: 13, code: 'ARJ11834', plate: 'E 1034 KL', driver: 'Fajar Pratama', type: 'mobil', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 4, method: 'DANA'},
    {daysAgo: 3, hour: 12, code: 'ARJ11748', plate: 'E 3110 BG', driver: 'Lina Marlina', type: 'motor', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 3, method: 'QRIS'},
    {daysAgo: 4, hour: 10, code: 'ARJ11615', plate: 'E 5402 DF', driver: 'Wahyudi', type: 'niaga', locId: 'loc-pasar', locName: 'Pasar Arjawinangun', hours: 3, method: 'QRIS'},
    {daysAgo: 5, hour: 15, code: 'ARJ11561', plate: 'E 1408 ZX', driver: 'Samsul Hadi', type: 'mobil', locId: 'loc-terminal', locName: 'Terminal Arjawinangun', hours: 3, method: 'DANA'},
    {daysAgo: 6, hour: 10, code: 'ARJ11412', plate: 'E 6190 PL', driver: 'Nurul Huda', type: 'motor', locId: 'loc-alun', locName: 'Alun-alun Arjawinangun', hours: 2, method: 'QRIS'},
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

export function loadLocalState(): AppStatePayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppStatePayload;
      if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.locations)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and fall back to seed
  }
  const seed = createInitialSeed();
  saveLocalState(seed);
  return seed;
}

export function saveLocalState(data: AppStatePayload): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function localCheckIn(
  current: AppStatePayload,
  input: {
    plateNumber: string;
    driverName?: string;
    driverPhone?: string;
    vehicleType: VehicleType;
    locationId: string;
    durationHours: number;
    paymentMethod: PaymentMethod;
    autoPay?: boolean;
  }
): {nextState: AppStatePayload; transaction: ParkingTransaction} {
  const loc =
    current.locations.find((l) => l.id === input.locationId) ??
    current.locations[0];
  if (loc.occupiedSlots >= loc.totalSlots) {
    throw new Error(`Slot parkir di ${loc.name} sedang penuh.`);
  }

  const rule =
    current.tariffs.find((t) => t.vehicleType === input.vehicleType) ??
    current.tariffs[0];
  const hours = Math.max(1, Math.min(24, Number(input.durationHours) || 2));
  const baseAmount = Math.min(
    rule.maxDailyCap,
    rule.firstHourRate + Math.max(0, hours - 1) * rule.baseRatePerHour
  );

  const now = new Date();
  const estimatedExit = new Date(now.getTime() + hours * 3600_000);
  let code = `ARJ${Math.floor(10000 + Math.random() * 89999)}`;
  while (current.transactions.some((t) => t.code === code)) {
    code = `ARJ${Math.floor(10000 + Math.random() * 89999)}`;
  }

  const tx: ParkingTransaction = {
    id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code,
    plateNumber: (input.plateNumber || current.userProfile.defaultPlate || 'E 4821 KI')
      .toUpperCase()
      .trim()
      .slice(0, 14),
    driverName: (input.driverName || current.userProfile.name).trim(),
    driverPhone: (input.driverPhone || current.userProfile.phone).trim(),
    vehicleType: input.vehicleType,
    locationId: loc.id,
    locationName: loc.name,
    durationHours: hours,
    entryTime: now.toISOString(),
    estimatedExitTime: estimatedExit.toISOString(),
    actualExitTime: null,
    baseAmount,
    overtimeAmount: 0,
    totalAmount: baseAmount,
    paymentMethod: input.paymentMethod || 'QRIS',
    paymentStatus: input.autoPay ? 'Lunas' : 'Menunggu',
    status: 'Berlangsung',
    qrPayload: buildQrisPayload(code, baseAmount, loc.name),
    createdAt: now.toISOString(),
  };

  const locations = current.locations.map((l) =>
    l.id === loc.id
      ? {...l, occupiedSlots: Math.min(l.totalSlots, l.occupiedSlots + 1)}
      : l
  );

  const nextState: AppStatePayload = {
    ...current,
    locations,
    transactions: [tx, ...current.transactions],
  };
  saveLocalState(nextState);
  return {nextState, transaction: tx};
}

export function localPay(
  current: AppStatePayload,
  id: string,
  paymentMethod: PaymentMethod
): {nextState: AppStatePayload; transaction: ParkingTransaction} {
  const target = current.transactions.find((t) => t.id === id);
  if (!target) {
    throw new Error('Transaksi parkir tidak ditemukan.');
  }
  const updated: ParkingTransaction = {
    ...target,
    paymentMethod,
    paymentStatus: 'Lunas',
    qrPayload: buildQrisPayload(target.code, target.totalAmount, target.locationName),
  };
  const nextState: AppStatePayload = {
    ...current,
    transactions: current.transactions.map((t) => (t.id === id ? updated : t)),
  };
  saveLocalState(nextState);
  return {nextState, transaction: updated};
}

export function localCheckout(
  current: AppStatePayload,
  params: {id?: string; code?: string; extraMinutes?: number}
): {
  nextState: AppStatePayload;
  transaction: ParkingTransaction;
  notification: ExitNotification;
} {
  const normalizedCode = params.code ? params.code.toUpperCase().trim() : undefined;
  const target = current.transactions.find(
    (t) =>
      (params.id && t.id === params.id) ||
      (normalizedCode &&
        (t.code === normalizedCode || t.plateNumber === normalizedCode))
  );
  if (!target) {
    throw new Error('Kode parkir atau plat nomor tidak ditemukan.');
  }
  if (target.status === 'Selesai') {
    throw new Error(
      `Kendaraan ${target.plateNumber} (${target.code}) sudah keluar sebelumnya.`
    );
  }

  const rule =
    current.tariffs.find((t) => t.vehicleType === target.vehicleType) ??
    current.tariffs[0];
  const exitDate = new Date();
  const entryMs = new Date(target.entryTime).getTime();
  const elapsedMs =
    Math.max(60_000, exitDate.getTime() - entryMs) +
    (Number(params.extraMinutes) || 0) * 60_000;
  const durationMinutes = Math.max(1, Math.round(elapsedMs / 60_000));
  const allowedMinutes = target.durationHours * 60 + rule.graceMinutes;

  let rawOvertime = 0;
  if (durationMinutes > allowedMinutes) {
    rawOvertime =
      Math.ceil((durationMinutes - allowedMinutes) / 60) * rule.baseRatePerHour;
  }
  const totalAmount = Math.min(rule.maxDailyCap, target.baseAmount + rawOvertime);
  const overtimeAmount = Math.max(0, totalAmount - target.baseAmount);

  const updatedTx: ParkingTransaction = {
    ...target,
    actualExitTime: exitDate.toISOString(),
    overtimeAmount,
    totalAmount,
    paymentStatus: 'Lunas',
    status: 'Selesai',
    qrPayload: buildQrisPayload(target.code, totalAmount, target.locationName),
  };

  const notification: ExitNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    transactionId: updatedTx.id,
    code: updatedTx.code,
    plateNumber: updatedTx.plateNumber,
    vehicleType: updatedTx.vehicleType,
    locationName: updatedTx.locationName,
    entryTime: updatedTx.entryTime,
    exitTime: exitDate.toISOString(),
    durationMinutes,
    totalAmount,
    overtimeAmount,
    paymentMethod: updatedTx.paymentMethod,
    read: false,
    timestamp: exitDate.toISOString(),
  };

  const locations = current.locations.map((l) =>
    l.id === target.locationId
      ? {...l, occupiedSlots: Math.max(0, l.occupiedSlots - 1)}
      : l
  );

  const nextState: AppStatePayload = {
    ...current,
    locations,
    transactions: current.transactions.map((t) =>
      t.id === updatedTx.id ? updatedTx : t
    ),
    notifications: [notification, ...current.notifications].slice(0, 60),
  };
  saveLocalState(nextState);
  return {nextState, transaction: updatedTx, notification};
}

export function localUpdateTariff(
  current: AppStatePayload,
  id: string,
  updates: Partial<TariffRule>
): {nextState: AppStatePayload; tariff: TariffRule} {
  const target = current.tariffs.find((t) => t.id === id);
  if (!target) {
    throw new Error('Aturan tarif tidak ditemukan.');
  }
  const updated: TariffRule = {
    ...target,
    firstHourRate:
      typeof updates.firstHourRate === 'number' && updates.firstHourRate >= 500
        ? Math.round(updates.firstHourRate)
        : target.firstHourRate,
    baseRatePerHour:
      typeof updates.baseRatePerHour === 'number' && updates.baseRatePerHour >= 500
        ? Math.round(updates.baseRatePerHour)
        : target.baseRatePerHour,
    maxDailyCap:
      typeof updates.maxDailyCap === 'number'
        ? Math.round(updates.maxDailyCap)
        : target.maxDailyCap,
    graceMinutes:
      typeof updates.graceMinutes === 'number' && updates.graceMinutes >= 0
        ? Math.round(updates.graceMinutes)
        : target.graceMinutes,
    updatedAt: new Date().toISOString(),
  };
  const nextState: AppStatePayload = {
    ...current,
    tariffs: current.tariffs.map((t) => (t.id === id ? updated : t)),
  };
  saveLocalState(nextState);
  return {nextState, tariff: updated};
}

export function localMarkAllRead(current: AppStatePayload): AppStatePayload {
  const nextState: AppStatePayload = {
    ...current,
    notifications: current.notifications.map((n) => ({...n, read: true})),
  };
  saveLocalState(nextState);
  return nextState;
}

export function localSubmitIssue(
  current: AppStatePayload,
  payload: {
    locationName: string;
    plateNumber: string;
    category: string;
    description: string;
  }
): {nextState: AppStatePayload; issue: IssueReport} {
  const issue: IssueReport = {
    id: `iss-${Date.now()}`,
    locationName: payload.locationName || 'Pasar Arjawinangun',
    plateNumber: (payload.plateNumber || current.userProfile.defaultPlate)
      .toUpperCase()
      .trim(),
    category: payload.category || 'Kendala Pembayaran',
    description: payload.description.trim(),
    reporterName: current.userProfile.name,
    status: 'Baru',
    createdAt: new Date().toISOString(),
  };
  const nextState: AppStatePayload = {
    ...current,
    issues: [issue, ...current.issues],
  };
  saveLocalState(nextState);
  return {nextState, issue};
}

export function localUpdateProfile(
  current: AppStatePayload,
  updates: Partial<UserProfile>
): {nextState: AppStatePayload; userProfile: UserProfile} {
  const userProfile: UserProfile = {
    name: updates.name ? updates.name.trim() : current.userProfile.name,
    phone: updates.phone ? updates.phone.trim() : current.userProfile.phone,
    defaultPlate: updates.defaultPlate
      ? updates.defaultPlate.toUpperCase().trim()
      : current.userProfile.defaultPlate,
    preferredMethod: updates.preferredMethod ?? current.userProfile.preferredMethod,
  };
  const nextState: AppStatePayload = {
    ...current,
    userProfile,
  };
  saveLocalState(nextState);
  return {nextState, userProfile};
}
