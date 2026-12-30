import { describe, expect, it } from 'vitest';
import {
  buildWaitRange,
  calculateWaitForNewBooking,
  calculateWaitForToken,
  findActiveCustomerToken,
  getEligibleOpenCounters,
  selectNextEligibleToken,
  sortWaitingQueue,
} from './queueEngine';
import type { BankingService, Counter, QueueToken } from '../data/types';

const services: BankingService[] = [
  { id: 'cash-deposit', name: 'Cash Deposit', shortName: 'Deposit', description: '', icon: 'payments', avgMin: 5, prefix: 'D' },
  { id: 'cash-withdrawal', name: 'Cash Withdrawal', shortName: 'Withdrawal', description: '', icon: 'wallet', avgMin: 4, prefix: 'W' },
  { id: 'loan-enquiry', name: 'Loan Enquiry', shortName: 'Loan', description: '', icon: 'loan', avgMin: 15, prefix: 'L' },
];

const makeCounter = (overrides: Partial<Counter> = {}): Counter => ({
  id: 'c1',
  branchId: 'b1',
  name: 'Counter 1',
  number: 1,
  staffName: 'Staff A',
  status: 'open',
  assignedServiceIds: ['cash-deposit', 'cash-withdrawal'],
  currentTokenId: null,
  updatedAt: '2026-12-29T10:00:00.000Z',
  ...overrides,
});

const makeToken = (overrides: Partial<QueueToken> = {}): QueueToken => ({
  id: 't1',
  tokenNumber: 'T-001',
  sequenceNumber: 1,
  branchId: 'b1',
  bankId: 'bnb',
  serviceId: 'cash-deposit',
  customerId: 'u1',
  customerName: 'User 1',
  status: 'waiting',
  counterId: null,
  emergencyStatus: 'none',
  createdAt: '2026-12-29T10:00:00.000Z',
  updatedAt: '2026-12-29T10:00:00.000Z',
  ...overrides,
});

describe('QLESS queueEngine', () => {
  it('computes an 80%–125% wait range and never returns a single exact number', () => {
    const r = buildWaitRange(10);
    expect(r.minMinutes).toBe(8);
    expect(r.maxMinutes).toBe(13);
    expect(r.displayRange).toBe('8–13 mins');
  });

  it('shows "Queue paused" when no eligible open counter exists', () => {
    const pausedCounter = makeCounter({ status: 'paused' });
    const closedCounter = makeCounter({ id: 'c2', status: 'closed' });
    const est = calculateWaitForNewBooking({
      branchId: 'b1',
      serviceId: 'cash-deposit',
      tokens: [makeToken()],
      counters: [pausedCounter, closedCounter],
      services,
    });
    expect(est.isPaused).toBe(true);
    expect(est.displayRange).toBe('Queue paused');
    expect(est.eligibleOpenCounters).toBe(0);
  });

  it('treats counters without the requested service as ineligible', () => {
    const tellerOnly = makeCounter({ assignedServiceIds: ['cash-deposit'] });
    const eligible = getEligibleOpenCounters([tellerOnly], 'b1', 'loan-enquiry');
    expect(eligible).toHaveLength(0);

    const est = calculateWaitForNewBooking({
      branchId: 'b1',
      serviceId: 'loan-enquiry',
      tokens: [],
      counters: [tellerOnly],
      services,
    });
    expect(est.isPaused).toBe(true);
  });

  it('reduces estimated wait proportionally when multiple eligible counters are open', () => {
    const waiting = [
      makeToken({ id: 't1', sequenceNumber: 1, customerId: 'u1', createdAt: '2026-12-29T10:01:00.000Z' }),
      makeToken({ id: 't2', sequenceNumber: 2, customerId: 'u2', createdAt: '2026-12-29T10:02:00.000Z' }),
      makeToken({ id: 't3', sequenceNumber: 3, customerId: 'u3', createdAt: '2026-12-29T10:03:00.000Z' }),
      makeToken({ id: 't4', sequenceNumber: 4, customerId: 'u4', createdAt: '2026-12-29T10:04:00.000Z' }),
    ];
    const oneCounter = calculateWaitForNewBooking({
      branchId: 'b1',
      serviceId: 'cash-deposit',
      tokens: waiting,
      counters: [makeCounter()],
      services,
    });
    const twoCounters = calculateWaitForNewBooking({
      branchId: 'b1',
      serviceId: 'cash-deposit',
      tokens: waiting,
      counters: [makeCounter({ id: 'c1' }), makeCounter({ id: 'c2', number: 2 })],
      services,
    });
    expect(twoCounters.baseMinutes).toBeLessThan(oneCounter.baseMinutes);
    expect(twoCounters.minMinutes).toBe(8); // (20/2) * 0.8 = 8
    expect(twoCounters.maxMinutes).toBe(13); // (20/2) * 1.25 = 12.5 -> 13
  });

  it('moves approved emergency requests ahead of standard waiting tokens and updates downstream positions', () => {
    const normal1 = makeToken({
      id: 't1',
      tokenNumber: 'T-001',
      sequenceNumber: 1,
      customerId: 'u1',
      createdAt: '2026-12-29T10:01:00.000Z',
    });
    const normal2 = makeToken({
      id: 't2',
      tokenNumber: 'T-002',
      sequenceNumber: 2,
      customerId: 'u2',
      createdAt: '2026-12-29T10:02:00.000Z',
    });
    const emergency = makeToken({
      id: 't3',
      tokenNumber: 'T-003',
      sequenceNumber: 3,
      customerId: 'u3',
      emergencyStatus: 'approved',
      createdAt: '2026-12-29T10:05:00.000Z',
      emergencyDecidedAt: '2026-12-29T10:06:00.000Z',
    });
    const tokens = [normal1, normal2, emergency];
    const ordered = sortWaitingQueue(tokens);
    expect(ordered.map((t) => t.id)).toEqual(['t3', 't1', 't2']);

    const estNormal1 = calculateWaitForToken({
      token: normal1,
      tokens,
      counters: [makeCounter()],
      services,
    });
    expect(estNormal1.peopleAhead).toBe(1);
    expect(estNormal1.position).toBe(2);
  });

  it('keeps rejected emergencies in original FIFO order', () => {
    const t1 = makeToken({ id: 't1', sequenceNumber: 1, createdAt: '2026-12-29T10:01:00.000Z' });
    const t2 = makeToken({
      id: 't2',
      sequenceNumber: 2,
      emergencyStatus: 'rejected',
      createdAt: '2026-12-29T10:02:00.000Z',
    });
    const ordered = sortWaitingQueue([t2, t1]);
    expect(ordered.map((t) => t.id)).toEqual(['t1', 't2']);
  });

  it('never assigns the same token to two different counters', () => {
    const t1 = makeToken({ id: 't1', sequenceNumber: 1 });
    const t2 = makeToken({ id: 't2', sequenceNumber: 2, customerId: 'u2', createdAt: '2026-12-29T10:02:00.000Z' });
    const c1 = makeCounter({ id: 'c1', currentTokenId: null });
    const c2 = makeCounter({ id: 'c2', number: 2, currentTokenId: null });

    const firstPick = selectNextEligibleToken([t1, t2], c1, [c1, c2]);
    expect(firstPick?.id).toBe('t1');

    // Simulate atomic claim by counter 1
    const c1Claimed = { ...c1, currentTokenId: firstPick!.id };
    const t1Claimed: QueueToken = { ...t1, status: 'called', counterId: c1.id };

    const secondPick = selectNextEligibleToken([t1Claimed, t2], c2, [c1Claimed, c2]);
    expect(secondPick?.id).toBe('t2');
    expect(secondPick?.id).not.toBe(firstPick?.id);
  });

  it('prevents booking when customer already has an active token and triggers <=3 approaching alert', () => {
    const active = makeToken({ id: 't5', customerId: 'u-cust', status: 'waiting', sequenceNumber: 5 });
    expect(findActiveCustomerToken([active], 'u-cust')?.id).toBe('t5');

    const cancelled: QueueToken = { ...active, status: 'cancelled' };
    expect(findActiveCustomerToken([cancelled], 'u-cust')).toBeUndefined();

    const tokens = [
      makeToken({ id: 'a1', sequenceNumber: 1, customerId: 'x1' }),
      makeToken({ id: 'a2', sequenceNumber: 2, customerId: 'x2' }),
      makeToken({ id: 'a3', sequenceNumber: 3, customerId: 'x3' }),
      active,
    ];
    const est = calculateWaitForToken({
      token: active,
      tokens,
      counters: [makeCounter()],
      services,
    });
    expect(est.peopleAhead).toBe(3);
    expect(est.isApproaching).toBe(true);
  });
});
