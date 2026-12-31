export type VehicleType = 'motor' | 'mobil' | 'niaga';

export type PaymentMethod =
  | 'QRIS'
  | 'DANA'
  | 'OVO'
  | 'GoPay'
  | 'ShopeePay'
  | 'Transfer Bank';

export type ParkingStatus = 'Berlangsung' | 'Selesai';
export type PaymentStatus = 'Menunggu' | 'Lunas';

export interface TariffRule {
  id: string;
  vehicleType: VehicleType;
  label: string;
  firstHourRate: number;
  baseRatePerHour: number;
  maxDailyCap: number;
  graceMinutes: number;
  updatedAt: string;
}

export interface ParkingLocation {
  id: string;
  name: string;
  address: string;
  distanceText: string;
  totalSlots: number;
  occupiedSlots: number;
  mapX: number;
  mapY: number;
  operatingHours: string;
  officerName: string;
}

export interface ParkingTransaction {
  id: string;
  code: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  vehicleType: VehicleType;
  locationId: string;
  locationName: string;
  durationHours: number;
  entryTime: string;
  estimatedExitTime: string;
  actualExitTime: string | null;
  baseAmount: number;
  overtimeAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: ParkingStatus;
  qrPayload: string;
  createdAt: string;
}

export interface ExitNotification {
  id: string;
  transactionId: string;
  code: string;
  plateNumber: string;
  vehicleType: VehicleType;
  locationName: string;
  entryTime: string;
  exitTime: string;
  durationMinutes: number;
  totalAmount: number;
  overtimeAmount: number;
  paymentMethod: PaymentMethod;
  read: boolean;
  timestamp: string;
}

export interface IssueReport {
  id: string;
  locationName: string;
  plateNumber: string;
  category: string;
  description: string;
  reporterName: string;
  status: 'Baru' | 'Ditindaklanjuti' | 'Selesai';
  createdAt: string;
}

export interface UserProfile {
  name: string;
  phone: string;
  defaultPlate: string;
  preferredMethod: PaymentMethod;
}

export interface AppStatePayload {
  locations: ParkingLocation[];
  tariffs: TariffRule[];
  transactions: ParkingTransaction[];
  notifications: ExitNotification[];
  issues: IssueReport[];
  userProfile: UserProfile;
}

export interface WsServerEvent {
  type:
    | 'init'
    | 'parking:checkin'
    | 'parking:paid'
    | 'vehicle:exited'
    | 'tariff:updated'
    | 'notifications:read'
    | 'issue:created'
    | 'profile:updated';
  payload: unknown;
}
