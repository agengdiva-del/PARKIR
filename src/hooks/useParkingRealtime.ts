import {useCallback, useEffect, useRef, useState} from 'react';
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
  WsServerEvent,
} from '../types/parking';
import {
  loadLocalState,
  localCheckIn,
  localCheckout,
  localMarkAllRead,
  localPay,
  localSubmitIssue,
  localUpdateProfile,
  localUpdateTariff,
  saveLocalState,
} from '../services/localParkingStore';

export interface CheckInInput {
  plateNumber: string;
  driverName?: string;
  driverPhone?: string;
  vehicleType: VehicleType;
  locationId: string;
  durationHours: number;
  paymentMethod: PaymentMethod;
  autoPay?: boolean;
}

function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: {isNativePlatform?: () => boolean};
  };
  return Boolean(win.Capacitor?.isNativePlatform?.());
}

export function useParkingRealtime(
  onVehicleExited?: (notification: ExitNotification) => void
) {
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);

  const onExitRef = useRef(onVehicleExited);
  onExitRef.current = onVehicleExited;
  const offlineRef = useRef(false);
  const stateRef = useRef<AppStatePayload | null>(null);
  stateRef.current = state;

  const enterOfflineMode = useCallback(() => {
    offlineRef.current = true;
    setOfflineMode(true);
    setWsConnected(false);
    setError(null);
    const local = loadLocalState();
    setState(local);
    setLoading(false);
  }, []);

  const fetchInitialState = useCallback(async () => {
    if (isCapacitorNative()) {
      enterOfflineMode();
      return;
    }

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/state', {signal: controller.signal});
      window.clearTimeout(timeoutId);
      if (!res.ok) throw new Error('Server API unavailable');
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Static hosting detected');
      }
      const data = (await res.json()) as AppStatePayload;
      offlineRef.current = false;
      setOfflineMode(false);
      setState(data);
      saveLocalState(data);
      setError(null);
      setLoading(false);
    } catch {
      // Automatically switch to standalone localStorage mode (Android APK / GitHub Pages / offline)
      enterOfflineMode();
    }
  }, [enterOfflineMode]);

  useEffect(() => {
    fetchInitialState();

    if (isCapacitorNative()) {
      return;
    }

    let ws: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let disposed = false;

    const connect = () => {
      if (disposed || offlineRef.current) return;
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const url = `${protocol}//${window.location.host}/ws`;
        ws = new WebSocket(url);

        ws.onopen = () => {
          setWsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as WsServerEvent;
            if (msg.type === 'init') {
              const initData = msg.payload as AppStatePayload;
              setState(initData);
              saveLocalState(initData);
              setLoading(false);
              return;
            }

            setState((prev) => {
              if (!prev) return prev;
              let next = prev;
              if (msg.type === 'parking:checkin') {
                const {transaction, locations} = msg.payload as {
                  transaction: ParkingTransaction;
                  locations: ParkingLocation[];
                };
                const exists = prev.transactions.some(
                  (t) => t.id === transaction.id
                );
                next = {
                  ...prev,
                  locations,
                  transactions: exists
                    ? prev.transactions.map((t) =>
                        t.id === transaction.id ? transaction : t
                      )
                    : [transaction, ...prev.transactions],
                };
              } else if (msg.type === 'parking:paid') {
                const {transaction} = msg.payload as {
                  transaction: ParkingTransaction;
                };
                next = {
                  ...prev,
                  transactions: prev.transactions.map((t) =>
                    t.id === transaction.id ? transaction : t
                  ),
                };
              } else if (msg.type === 'vehicle:exited') {
                const {transaction, notification, locations} = msg.payload as {
                  transaction: ParkingTransaction;
                  notification: ExitNotification;
                  locations: ParkingLocation[];
                };
                const notifExists = prev.notifications.some(
                  (n) => n.id === notification.id
                );
                next = {
                  ...prev,
                  locations,
                  transactions: prev.transactions.map((t) =>
                    t.id === transaction.id ? transaction : t
                  ),
                  notifications: notifExists
                    ? prev.notifications
                    : [notification, ...prev.notifications],
                };
              } else if (msg.type === 'tariff:updated') {
                const {tariffs} = msg.payload as {tariffs: TariffRule[]};
                next = {...prev, tariffs};
              } else if (msg.type === 'notifications:read') {
                const {notifications} = msg.payload as {
                  notifications: ExitNotification[];
                };
                next = {...prev, notifications};
              } else if (msg.type === 'issue:created') {
                const {issue} = msg.payload as {issue: IssueReport};
                const exists = prev.issues.some((i) => i.id === issue.id);
                next = {
                  ...prev,
                  issues: exists ? prev.issues : [issue, ...prev.issues],
                };
              } else if (msg.type === 'profile:updated') {
                const {userProfile} = msg.payload as {
                  userProfile: UserProfile;
                };
                next = {...prev, userProfile};
              }
              saveLocalState(next);
              return next;
            });

            if (msg.type === 'vehicle:exited') {
              const {notification} = msg.payload as {
                notification: ExitNotification;
              };
              onExitRef.current?.(notification);
            }
          } catch (err) {
            console.error('WS parse error:', err);
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!disposed && !offlineRef.current) {
            reconnectTimer = window.setTimeout(connect, 3000);
          }
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [fetchInitialState]);

  const checkInParking = async (
    input: CheckInInput
  ): Promise<ParkingTransaction> => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      const {nextState, transaction} = localCheckIn(cur, input);
      setState(nextState);
      return transaction;
    }

    const res = await fetch('/api/parking/checkin', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal memulai sesi parkir.');
    return data.transaction as ParkingTransaction;
  };

  const payParking = async (
    id: string,
    paymentMethod: PaymentMethod
  ): Promise<ParkingTransaction> => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      const {nextState, transaction} = localPay(cur, id, paymentMethod);
      setState(nextState);
      return transaction;
    }

    const res = await fetch('/api/parking/pay', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id, paymentMethod}),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal memproses pembayaran.');
    return data.transaction as ParkingTransaction;
  };

  const checkoutVehicle = async (params: {
    id?: string;
    code?: string;
    extraMinutes?: number;
  }): Promise<{
    transaction: ParkingTransaction;
    notification: ExitNotification;
  }> => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      const {nextState, transaction, notification} = localCheckout(cur, params);
      setState(nextState);
      onExitRef.current?.(notification);
      return {transaction, notification};
    }

    const res = await fetch('/api/parking/checkout', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok)
      throw new Error(data.error || 'Gagal memproses kendaraan keluar.');
    return data as {
      transaction: ParkingTransaction;
      notification: ExitNotification;
    };
  };

  const updateTariffRule = async (
    id: string,
    updates: Partial<TariffRule>
  ): Promise<TariffRule> => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      const {nextState, tariff} = localUpdateTariff(cur, id, updates);
      setState(nextState);
      return tariff;
    }

    const res = await fetch(`/api/tariffs/${id}`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal memperbarui tarif.');
    return data.tariff as TariffRule;
  };

  const markAllNotificationsRead = async () => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      setState(localMarkAllRead(cur));
      return;
    }
    await fetch('/api/notifications/read-all', {method: 'POST'});
  };

  const submitIssueReport = async (payload: {
    locationName: string;
    plateNumber: string;
    category: string;
    description: string;
  }) => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      const {nextState, issue} = localSubmitIssue(cur, payload);
      setState(nextState);
      return issue;
    }

    const res = await fetch('/api/reports/issue', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal mengirim laporan.');
    return data.issue as IssueReport;
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (offlineRef.current) {
      const cur = stateRef.current ?? loadLocalState();
      const {nextState, userProfile} = localUpdateProfile(cur, updates);
      setState(nextState);
      return userProfile;
    }

    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal memperbarui profil.');
    return data.userProfile as UserProfile;
  };

  return {
    state,
    loading,
    error,
    wsConnected: wsConnected || offlineMode,
    offlineMode,
    refreshState: fetchInitialState,
    checkInParking,
    payParking,
    checkoutVehicle,
    updateTariffRule,
    markAllNotificationsRead,
    submitIssueReport,
    updateProfile,
  };
}
