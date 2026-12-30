import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { queueRepository } from '../data/mockRepository';
import type {
  BookingDraft,
  CounterStatus,
  QueueDatabase,
  QueueToken,
} from '../data/types';
import { useNetwork } from './NetworkContext';

const DRAFT_KEY = 'qless_booking_draft_v1';

interface QueueContextValue {
  db: QueueDatabase | null;
  loading: boolean;
  error: string | null;
  draft: BookingDraft;
  updateDraft: (partial: Partial<BookingDraft>) => void;
  clearDraft: () => void;
  refresh: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  bookToken: (input: {
    customerId: string;
    customerName: string;
    bankId: string;
    branchId: string;
    serviceId: string;
  }) => Promise<QueueToken>;
  cancelToken: (tokenId: string, customerId: string) => Promise<QueueToken>;
  requestEmergency: (input: {
    tokenId: string;
    customerId: string;
    reason: string;
  }) => Promise<QueueToken>;
  callNextToken: (input: {
    branchId: string;
    counterId: string;
    staffId: string;
  }) => Promise<QueueToken | null>;
  markTokenServing: (input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }) => Promise<QueueToken>;
  completeToken: (input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }) => Promise<QueueToken>;
  markTokenAbsent: (input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }) => Promise<QueueToken>;
  updateCounterStatus: (input: {
    branchId: string;
    counterId: string;
    status: CounterStatus;
  }) => Promise<void>;
  updateCounterServices: (input: {
    branchId: string;
    counterId: string;
    assignedServiceIds: string[];
  }) => Promise<void>;
  decideEmergency: (input: {
    branchId: string;
    tokenId: string;
    decision: 'approved' | 'rejected';
    staffId: string;
    staffName: string;
    note: string;
  }) => Promise<void>;
}

const QueueContext = createContext<QueueContextValue | null>(null);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isOffline, markUpdated, registerResyncHandler } = useNetwork();
  const [db, setDb] = useState<QueueDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<BookingDraft>(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      return raw ? (JSON.parse(raw) as BookingDraft) : {};
    } catch {
      return {};
    }
  });

  const assertOnline = useCallback(() => {
    if (isOffline) {
      throw new Error(
        'Action disabled while offline or server is unreachable. Reconnect to continue.'
      );
    }
  }, [isOffline]);

  const refresh = useCallback(async () => {
    try {
      const snapshot = await queueRepository.getSnapshot();
      setDb(snapshot);
      setError(null);
      markUpdated(snapshot.lastUpdated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load queue data.');
    } finally {
      setLoading(false);
    }
  }, [markUpdated]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    return registerResyncHandler(refresh);
  }, [registerResyncHandler, refresh]);

  // Cross-tab live sync subscription
  useEffect(() => {
    const unsubscribe = queueRepository.subscribe((fresh) => {
      if (!isOffline) {
        setDb(fresh);
        markUpdated(fresh.lastUpdated);
      }
    });
    return unsubscribe;
  }, [isOffline, markUpdated]);

  const updateDraft = useCallback((partial: Partial<BookingDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...partial };
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearDraft = useCallback(() => {
    setDraft({});
    window.sessionStorage.removeItem(DRAFT_KEY);
  }, []);

  const resetDemoData = useCallback(async () => {
    assertOnline();
    const fresh = await queueRepository.resetDemoData();
    setDb(fresh);
    markUpdated(fresh.lastUpdated);
  }, [assertOnline, markUpdated]);

  const bookToken = useCallback(
    async (input: {
      customerId: string;
      customerName: string;
      bankId: string;
      branchId: string;
      serviceId: string;
    }) => {
      assertOnline();
      return queueRepository.bookToken(input);
    },
    [assertOnline]
  );

  const cancelToken = useCallback(
    async (tokenId: string, customerId: string) => {
      assertOnline();
      return queueRepository.cancelToken(tokenId, customerId);
    },
    [assertOnline]
  );

  const requestEmergency = useCallback(
    async (input: { tokenId: string; customerId: string; reason: string }) => {
      assertOnline();
      return queueRepository.requestEmergency(input);
    },
    [assertOnline]
  );

  const callNextToken = useCallback(
    async (input: { branchId: string; counterId: string; staffId: string }) => {
      assertOnline();
      return queueRepository.callNextToken(input);
    },
    [assertOnline]
  );

  const markTokenServing = useCallback(
    async (input: { branchId: string; counterId: string; tokenId: string }) => {
      assertOnline();
      return queueRepository.markTokenServing(input);
    },
    [assertOnline]
  );

  const completeToken = useCallback(
    async (input: { branchId: string; counterId: string; tokenId: string }) => {
      assertOnline();
      return queueRepository.completeToken(input);
    },
    [assertOnline]
  );

  const markTokenAbsent = useCallback(
    async (input: { branchId: string; counterId: string; tokenId: string }) => {
      assertOnline();
      return queueRepository.markTokenAbsent(input);
    },
    [assertOnline]
  );

  const updateCounterStatus = useCallback(
    async (input: { branchId: string; counterId: string; status: CounterStatus }) => {
      assertOnline();
      await queueRepository.updateCounterStatus(input);
    },
    [assertOnline]
  );

  const updateCounterServices = useCallback(
    async (input: { branchId: string; counterId: string; assignedServiceIds: string[] }) => {
      assertOnline();
      await queueRepository.updateCounterServices(input);
    },
    [assertOnline]
  );

  const decideEmergency = useCallback(
    async (input: {
      branchId: string;
      tokenId: string;
      decision: 'approved' | 'rejected';
      staffId: string;
      staffName: string;
      note: string;
    }) => {
      assertOnline();
      await queueRepository.decideEmergency(input);
    },
    [assertOnline]
  );

  return (
    <QueueContext.Provider
      value={{
        db,
        loading,
        error,
        draft,
        updateDraft,
        clearDraft,
        refresh,
        resetDemoData,
        bookToken,
        cancelToken,
        requestEmergency,
        callNextToken,
        markTokenServing,
        completeToken,
        markTokenAbsent,
        updateCounterStatus,
        updateCounterServices,
        decideEmergency,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
};

export function useQueue(): QueueContextValue {
  const ctx = useContext(QueueContext);
  if (!ctx) throw new Error('useQueue must be used within QueueProvider');
  return ctx;
}
