import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface NetworkContextValue {
  browserOnline: boolean;
  simulatedFailure: boolean;
  isOffline: boolean; // True if browser offline OR simulated server failure
  statusLabel: string;
  lastUpdated: string;
  resyncing: boolean;
  setSimulatedFailure: (fail: boolean) => void;
  markUpdated: (iso?: string) => void;
  registerResyncHandler: (fn: () => Promise<void>) => () => void;
  triggerResync: () => Promise<void>;
}

const FAILURE_KEY = 'qless_sim_failure_v1';

const NetworkContext = createContext<NetworkContextValue | null>(null);

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedFailure, setSimulatedFailureState] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(FAILURE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [lastUpdated, setLastUpdated] = useState<string>(new Date().toISOString());
  const [resyncing, setResyncing] = useState(false);
  const [resyncFn, setResyncFn] = useState<(() => Promise<void>) | null>(null);

  const isOffline = !browserOnline || simulatedFailure;

  const statusLabel = !browserOnline
    ? 'Offline'
    : simulatedFailure
      ? 'Server Unreachable'
      : 'Online';

  const markUpdated = useCallback((iso?: string) => {
    setLastUpdated(iso ?? new Date().toISOString());
  }, []);

  const registerResyncHandler = useCallback((fn: () => Promise<void>) => {
    setResyncFn(() => fn);
    return () => setResyncFn(null);
  }, []);

  const triggerResync = useCallback(async () => {
    if (!browserOnline || simulatedFailure) return;
    setResyncing(true);
    try {
      if (resyncFn) {
        await resyncFn();
      }
      setLastUpdated(new Date().toISOString());
    } finally {
      setResyncing(false);
    }
  }, [browserOnline, simulatedFailure, resyncFn]);

  const setSimulatedFailure = useCallback((fail: boolean) => {
    setSimulatedFailureState(fail);
    try {
      window.localStorage.setItem(FAILURE_KEY, String(fail));
    } catch {
      // ignore storage errors
    }
  }, []);

  // Listen to browser online/offline events
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onStorage = (e: StorageEvent) => {
      if (e.key === FAILURE_KEY) {
        setSimulatedFailureState(e.newValue === 'true');
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Auto-resync on reconnect
  useEffect(() => {
    if (!isOffline) {
      void triggerResync();
    }
  }, [isOffline, triggerResync]);

  return (
    <NetworkContext.Provider
      value={{
        browserOnline,
        simulatedFailure,
        isOffline,
        statusLabel,
        lastUpdated,
        resyncing,
        setSimulatedFailure,
        markUpdated,
        registerResyncHandler,
        triggerResync,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
};

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider');
  return ctx;
}
