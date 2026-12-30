import type {
  BankingService,
  Counter,
  QueueToken,
  ServiceWaitSummary,
  TokenStatus,
  WaitEstimate,
} from '../data/types';

export const ACTIVE_TOKEN_STATUSES: ReadonlyArray<TokenStatus> = [
  'waiting',
  'called',
  'serving',
];

export function isActiveTokenStatus(status: TokenStatus): boolean {
  return ACTIVE_TOKEN_STATUSES.includes(status);
}

/**
 * Finds the active token (waiting, called, or serving) for a customer.
 * Ensures the "one active token per customer" invariant.
 */
export function findActiveCustomerToken(
  tokens: QueueToken[],
  customerId: string
): QueueToken | undefined {
  return tokens.find(
    (t) => t.customerId === customerId && isActiveTokenStatus(t.status)
  );
}

/**
 * Orders waiting tokens in a branch:
 * 1. Approved emergency tokens come ahead of standard waiting tokens.
 * 2. FIFO order within each tier (by emergencyDecidedAt for emergencies, createdAt + sequenceNumber for standard).
 */
export function sortWaitingQueue(tokens: QueueToken[]): QueueToken[] {
  return [...tokens]
    .filter((t) => t.status === 'waiting')
    .sort((a, b) => {
      const aEm = a.emergencyStatus === 'approved' ? 0 : 1;
      const bEm = b.emergencyStatus === 'approved' ? 0 : 1;
      if (aEm !== bEm) return aEm - bEm;

      if (aEm === 0 && bEm === 0) {
        const aTime = Date.parse(a.emergencyDecidedAt ?? a.createdAt);
        const bTime = Date.parse(b.emergencyDecidedAt ?? b.createdAt);
        if (aTime !== bTime) return aTime - bTime;
      } else {
        const aTime = Date.parse(a.createdAt);
        const bTime = Date.parse(b.createdAt);
        if (aTime !== bTime) return aTime - bTime;
      }

      return a.sequenceNumber - b.sequenceNumber;
    });
}

/**
 * Returns all open counters at a branch eligible to serve a given serviceId.
 */
export function getEligibleOpenCounters(
  counters: Counter[],
  branchId: string,
  serviceId: string
): Counter[] {
  return counters.filter(
    (c) =>
      c.branchId === branchId &&
      c.status === 'open' &&
      c.assignedServiceIds.includes(serviceId)
  );
}

/**
 * Calculates wait estimate range (80% - 125% of base estimate, never an exact promise).
 */
export function buildWaitRange(rawEstimateMinutes: number): {
  baseMinutes: number;
  minMinutes: number;
  maxMinutes: number;
  displayRange: string;
} {
  const safeRaw = Math.max(1, rawEstimateMinutes);
  const baseMinutes = Math.round(safeRaw);
  const minMinutes = Math.max(1, Math.floor(safeRaw * 0.8));
  const maxMinutes = Math.max(minMinutes + 1, Math.ceil(safeRaw * 1.25));
  return {
    baseMinutes,
    minMinutes,
    maxMinutes,
    displayRange: `${minMinutes}–${maxMinutes} mins`,
  };
}

/**
 * Returns ordered waiting tokens in a branch competing for the same pool of eligible open counters.
 */
function getCompetingWaitingQueue(
  branchTokens: QueueToken[],
  eligibleCounters: Counter[]
): QueueToken[] {
  const poolServiceIds = new Set<string>();
  for (const c of eligibleCounters) {
    for (const sId of c.assignedServiceIds) {
      poolServiceIds.add(sId);
    }
  }
  const ordered = sortWaitingQueue(branchTokens);
  return ordered.filter((t) => poolServiceIds.has(t.serviceId));
}

/**
 * Calculates the wait time estimate for a prospective new booking (if a customer books now).
 */
export function calculateWaitForNewBooking(params: {
  branchId: string;
  serviceId: string;
  tokens: QueueToken[];
  counters: Counter[];
  services: BankingService[];
}): WaitEstimate {
  const { branchId, serviceId, tokens, counters, services } = params;
  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const service = serviceMap.get(serviceId);
  const eligibleCounters = getEligibleOpenCounters(counters, branchId, serviceId);
  const branchTokens = tokens.filter((t) => t.branchId === branchId);

  if (eligibleCounters.length === 0) {
    const waitingSameService = branchTokens.filter(
      (t) => t.status === 'waiting' && t.serviceId === serviceId
    ).length;
    return {
      isPaused: true,
      peopleAhead: waitingSameService,
      position: waitingSameService + 1,
      eligibleOpenCounters: 0,
      baseMinutes: 0,
      minMinutes: 0,
      maxMinutes: 0,
      displayRange: 'Queue paused',
      isApproaching: false,
      statusHint: 'No open counter is currently serving this service.',
    };
  }

  const competingWaiting = getCompetingWaitingQueue(branchTokens, eligibleCounters);
  const peopleAhead = competingWaiting.length;
  const avgMin = service?.avgMin ?? 5;

  // Workload ahead: average service minutes for waiting tokens + partial remaining time for busy eligible counters
  let workloadMinutes = competingWaiting.reduce(
    (sum, t) => sum + (serviceMap.get(t.serviceId)?.avgMin ?? 5),
    0
  );

  const busyCounters = eligibleCounters.filter((c) => c.currentTokenId !== null);
  for (const c of busyCounters) {
    const currentTok = branchTokens.find((t) => t.id === c.currentTokenId);
    const curAvg = currentTok ? (serviceMap.get(currentTok.serviceId)?.avgMin ?? 5) : avgMin;
    workloadMinutes += curAvg * 0.5;
  }

  // Always account for at least a brief turnaround if empty
  const rawEstimate =
    peopleAhead === 0 && busyCounters.length === 0
      ? Math.max(1, Math.min(2, avgMin * 0.4))
      : Math.max(2, workloadMinutes / eligibleCounters.length);

  const range = buildWaitRange(rawEstimate);

  return {
    isPaused: false,
    peopleAhead,
    position: peopleAhead + 1,
    eligibleOpenCounters: eligibleCounters.length,
    ...range,
    isApproaching: peopleAhead <= 3,
    statusHint:
      peopleAhead === 0 && busyCounters.length === 0
        ? 'Counter ready — you will likely be called shortly.'
        : `${eligibleCounters.length} open ${eligibleCounters.length === 1 ? 'counter' : 'counters'} serving this queue.`,
  };
}

/**
 * Calculates live position & wait range for an existing token.
 */
export function calculateWaitForToken(params: {
  token: QueueToken;
  tokens: QueueToken[];
  counters: Counter[];
  services: BankingService[];
}): WaitEstimate {
  const { token, tokens, counters, services } = params;

  if (token.status === 'called' || token.status === 'serving') {
    return {
      isPaused: false,
      peopleAhead: 0,
      position: 0,
      eligibleOpenCounters: getEligibleOpenCounters(counters, token.branchId, token.serviceId).length,
      baseMinutes: 0,
      minMinutes: 0,
      maxMinutes: 0,
      displayRange: 'Proceed now',
      isApproaching: true,
      statusHint:
        token.status === 'called'
          ? 'Your token has been called. Please go to your assigned counter.'
          : 'You are currently being served at the counter.',
    };
  }

  if (token.status !== 'waiting') {
    return {
      isPaused: false,
      peopleAhead: 0,
      position: 0,
      eligibleOpenCounters: getEligibleOpenCounters(counters, token.branchId, token.serviceId).length,
      baseMinutes: 0,
      minMinutes: 0,
      maxMinutes: 0,
      displayRange: 'Closed',
      isApproaching: false,
      statusHint: `Token status is ${token.status}.`,
    };
  }

  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const eligibleCounters = getEligibleOpenCounters(counters, token.branchId, token.serviceId);
  const branchTokens = tokens.filter((t) => t.branchId === token.branchId);

  if (eligibleCounters.length === 0) {
    const orderedAll = sortWaitingQueue(branchTokens);
    const idx = orderedAll.findIndex((t) => t.id === token.id);
    const aheadCount = idx >= 0 ? idx : 0;
    return {
      isPaused: true,
      peopleAhead: aheadCount,
      position: aheadCount + 1,
      eligibleOpenCounters: 0,
      baseMinutes: 0,
      minMinutes: 0,
      maxMinutes: 0,
      displayRange: 'Queue paused',
      isApproaching: false,
      statusHint: 'No open counter for this service right now. Please wait for staff to reopen a counter.',
    };
  }

  const competingWaiting = getCompetingWaitingQueue(branchTokens, eligibleCounters);
  const myIndex = competingWaiting.findIndex((t) => t.id === token.id);
  const aheadTokens = myIndex >= 0 ? competingWaiting.slice(0, myIndex) : competingWaiting;
  const peopleAhead = aheadTokens.length;

  let workloadMinutes = aheadTokens.reduce(
    (sum, t) => sum + (serviceMap.get(t.serviceId)?.avgMin ?? 5),
    0
  );

  const busyCounters = eligibleCounters.filter((c) => c.currentTokenId !== null);
  for (const c of busyCounters) {
    const currentTok = branchTokens.find((t) => t.id === c.currentTokenId);
    const curAvg = currentTok ? (serviceMap.get(currentTok.serviceId)?.avgMin ?? 5) : 5;
    workloadMinutes += curAvg * 0.5;
  }

  const rawEstimate =
    peopleAhead === 0 && busyCounters.length === 0
      ? 1.5
      : Math.max(2, workloadMinutes / eligibleCounters.length);

  const range = buildWaitRange(rawEstimate);

  return {
    isPaused: false,
    peopleAhead,
    position: peopleAhead + 1,
    eligibleOpenCounters: eligibleCounters.length,
    ...range,
    isApproaching: peopleAhead <= 3,
    statusHint:
      peopleAhead === 0
        ? 'You are next in line!'
        : peopleAhead <= 3
          ? 'Please stay near the waiting area — your turn is approaching.'
          : `${eligibleCounters.length} open ${eligibleCounters.length === 1 ? 'counter' : 'counters'} actively calling tokens.`,
  };
}

/**
 * Selects the single next eligible waiting token for a given counter.
 * Guarantees a token already claimed (`called`/`serving` or assigned to any counter) is never returned again.
 */
export function selectNextEligibleToken(
  tokens: QueueToken[],
  counter: Counter,
  allCounters: Counter[]
): QueueToken | null {
  if (counter.status !== 'open') return null;
  if (counter.currentTokenId !== null) return null;

  const claimedTokenIds = new Set(
    allCounters
      .map((c) => c.currentTokenId)
      .filter((id): id is string => Boolean(id))
  );

  const branchWaiting = sortWaitingQueue(
    tokens.filter((t) => t.branchId === counter.branchId)
  );

  return (
    branchWaiting.find(
      (t) =>
        t.status === 'waiting' &&
        t.counterId === null &&
        !claimedTokenIds.has(t.id) &&
        counter.assignedServiceIds.includes(t.serviceId)
    ) ?? null
  );
}

/**
 * Builds summary cards for all 7 services at a given branch.
 */
export function getBranchServiceSummaries(params: {
  branchId: string;
  services: BankingService[];
  tokens: QueueToken[];
  counters: Counter[];
}): ServiceWaitSummary[] {
  const { branchId, services, tokens, counters } = params;
  return services.map((service) => {
    const waitingCount = tokens.filter(
      (t) => t.branchId === branchId && t.status === 'waiting' && t.serviceId === service.id
    ).length;
    const eligibleOpenCounters = getEligibleOpenCounters(
      counters,
      branchId,
      service.id
    ).length;
    const estimate = calculateWaitForNewBooking({
      branchId,
      serviceId: service.id,
      tokens,
      counters,
      services,
    });
    return {
      service,
      waitingCount,
      eligibleOpenCounters,
      estimate,
    };
  });
}

export function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
