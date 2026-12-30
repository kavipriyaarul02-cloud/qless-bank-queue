import {
  findActiveCustomerToken,
  selectNextEligibleToken,
} from '../logic/queueEngine';
import type { QueueRepository } from './repository';
import { createSeedDatabase, SEED_SCHEMA_VERSION } from './seed';
import type {
  AuthSession,
  CounterStatus,
  QueueDatabase,
  QueueToken,
  UserAccount,
} from './types';

export const DB_STORAGE_KEY = 'qless_db_v1';
export const SESSION_STORAGE_KEY = 'qless_session_v1';
export const SYNC_CHANNEL_NAME = 'qless_sync_v1';

const SIMULATED_DELAY_MS = 180;

function delay(ms = SIMULATED_DELAY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readDbFromStorage(): QueueDatabase {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QueueDatabase;
      if (
        parsed &&
        parsed.schemaVersion === SEED_SCHEMA_VERSION &&
        Array.isArray(parsed.tokens) &&
        Array.isArray(parsed.counters)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fall through to fresh seed if corrupted
  }
  const seeded = createSeedDatabase();
  writeDbToStorage(seeded);
  return seeded;
}

function writeDbToStorage(db: QueueDatabase): void {
  window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

/**
 * Serializes mutating operations across tabs using Web Locks API when available,
 * preventing two counters in separate tabs from ever claiming the same token.
 */
async function withCrossTabLock<T>(lockName: string, fn: () => Promise<T>): Promise<T> {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & {
    locks?: { request: <R>(name: string, cb: () => Promise<R>) => Promise<R> };
  }) : undefined;

  if (nav?.locks?.request) {
    return nav.locks.request(lockName, fn);
  }
  return fn();
}

export class MockLocalRepository implements QueueRepository {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(db: QueueDatabase) => void>();
  private initialized = false;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      this.channel.onmessage = (event) => {
        if (event.data?.type === 'DB_UPDATED') {
          const fresh = readDbFromStorage();
          this.emit(fresh);
        }
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === DB_STORAGE_KEY && e.newValue) {
          this.emit(readDbFromStorage());
        }
      });
    }
  }

  private ensureInit(): QueueDatabase {
    const db = readDbFromStorage();
    this.initialized = true;
    return db;
  }

  private emit(db: QueueDatabase): void {
    this.listeners.forEach((cb) => cb(db));
  }

  private commit(db: QueueDatabase): QueueDatabase {
    const next: QueueDatabase = {
      ...db,
      version: db.version + 1,
      lastUpdated: new Date().toISOString(),
    };
    writeDbToStorage(next);
    this.channel?.postMessage({ type: 'DB_UPDATED', version: next.version, at: next.lastUpdated });
    this.emit(next);
    return next;
  }

  async getSnapshot(): Promise<QueueDatabase> {
    if (!this.initialized) {
      return this.ensureInit();
    }
    await delay(90);
    return readDbFromStorage();
  }

  subscribe(onChange: (db: QueueDatabase) => void): () => void {
    this.listeners.add(onChange);
    return () => {
      this.listeners.delete(onChange);
    };
  }

  async resetDemoData(): Promise<QueueDatabase> {
    await delay(150);
    return this.commit(createSeedDatabase());
  }

  getSession(): AuthSession | null {
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

  private saveSession(user: UserAccount): AuthSession {
    const session: AuthSession = {
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      branchId: user.branchId,
      staffCode: user.staffCode,
      loggedInAt: new Date().toISOString(),
    };
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  }

  async loginCustomer(identifier: string, password: string): Promise<AuthSession> {
    await delay();
    const db = this.ensureInit();
    const needle = identifier.trim().toLowerCase();
    const user = db.users.find(
      (u) =>
        u.role === 'customer' &&
        (u.email.toLowerCase() === needle || u.phone === needle) &&
        u.password === password
    );
    if (!user) {
      throw new Error('Invalid customer email/mobile or password. Try asha@demo.qless / demo1234.');
    }
    return this.saveSession(user);
  }

  async registerCustomer(input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<AuthSession> {
    await delay();
    return withCrossTabLock('qless_users', async () => {
      const db = this.ensureInit();
      const email = input.email.trim().toLowerCase();
      const phone = input.phone.trim();

      if (!input.name.trim()) throw new Error('Please enter your full name.');
      if (!email.includes('@')) throw new Error('Please enter a valid email address.');
      if (phone.replace(/\D/g, '').length < 10) {
        throw new Error('Please enter a valid 10-digit mobile number.');
      }
      if (input.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const exists = db.users.some(
        (u) => u.email.toLowerCase() === email || u.phone === phone
      );
      if (exists) {
        throw new Error('An account with this email or mobile already exists. Please sign in.');
      }

      const newUser: UserAccount = {
        id: `usr-cust-${Date.now()}`,
        role: 'customer',
        name: input.name.trim(),
        email,
        phone,
        password: input.password,
        createdAt: new Date().toISOString(),
      };

      this.commit({ ...db, users: [...db.users, newUser] });
      return this.saveSession(newUser);
    });
  }

  async loginStaff(identifier: string, password: string): Promise<AuthSession> {
    await delay();
    const db = this.ensureInit();
    const needle = identifier.trim().toLowerCase();
    const user = db.users.find(
      (u) =>
        u.role === 'staff' &&
        (u.email.toLowerCase() === needle || u.staffCode?.toLowerCase() === needle) &&
        u.password === password
    );
    if (!user || !user.branchId) {
      throw new Error('Invalid staff credentials. Try staff.bnb@demo.qless / staff1234.');
    }
    return this.saveSession(user);
  }

  logout(): void {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }

  async bookToken(input: {
    customerId: string;
    customerName: string;
    bankId: string;
    branchId: string;
    serviceId: string;
  }): Promise<QueueToken> {
    await delay(260);
    return withCrossTabLock('qless_tokens', async () => {
      const db = this.ensureInit();
      const existing = findActiveCustomerToken(db.tokens, input.customerId);
      if (existing) {
        throw new Error(
          `You already have an active token (${existing.tokenNumber}). Cancel it before booking a new one.`
        );
      }

      const seq = db.nextSequence;
      const tokenNumber = `T-${String(seq).padStart(3, '0')}`;
      const now = new Date().toISOString();

      const newToken: QueueToken = {
        id: `tok-${Date.now()}-${seq}`,
        tokenNumber,
        sequenceNumber: seq,
        branchId: input.branchId,
        bankId: input.bankId,
        serviceId: input.serviceId,
        customerId: input.customerId,
        customerName: input.customerName,
        status: 'waiting',
        counterId: null,
        emergencyStatus: 'none',
        createdAt: now,
        updatedAt: now,
      };

      this.commit({
        ...db,
        tokens: [...db.tokens, newToken],
        nextSequence: seq + 1,
      });

      return newToken;
    });
  }

  async cancelToken(tokenId: string, customerId: string): Promise<QueueToken> {
    await delay(220);
    return withCrossTabLock('qless_tokens', async () => {
      const db = this.ensureInit();
      const target = db.tokens.find((t) => t.id === tokenId);
      if (!target) throw new Error('Token not found.');
      if (target.customerId !== customerId) {
        throw new Error('You can only cancel your own token.');
      }
      if (!['waiting', 'called'].includes(target.status)) {
        throw new Error('Only waiting or called tokens can be cancelled.');
      }

      const now = new Date().toISOString();
      const updatedToken: QueueToken = {
        ...target,
        status: 'cancelled',
        counterId: null,
        cancelledAt: now,
        updatedAt: now,
      };

      const nextCounters = db.counters.map((c) =>
        c.currentTokenId === tokenId ? { ...c, currentTokenId: null, updatedAt: now } : c
      );

      this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === tokenId ? updatedToken : t)),
        counters: nextCounters,
      });

      return updatedToken;
    });
  }

  async requestEmergency(input: {
    tokenId: string;
    customerId: string;
    reason: string;
  }): Promise<QueueToken> {
    await delay(220);
    const trimmed = input.reason.trim();
    if (trimmed.length < 8) {
      throw new Error('Please describe your emergency reason (at least 8 characters).');
    }

    return withCrossTabLock('qless_tokens', async () => {
      const db = this.ensureInit();
      const target = db.tokens.find((t) => t.id === input.tokenId);
      if (!target) throw new Error('Token not found.');
      if (target.customerId !== input.customerId) {
        throw new Error('You can only submit a request for your own token.');
      }
      if (target.status !== 'waiting') {
        throw new Error('Emergency priority can only be requested while waiting.');
      }
      if (target.emergencyStatus === 'pending') {
        throw new Error('An emergency request is already pending staff review.');
      }
      if (target.emergencyStatus === 'approved') {
        throw new Error('Your emergency priority has already been approved.');
      }

      const now = new Date().toISOString();
      const updatedToken: QueueToken = {
        ...target,
        emergencyStatus: 'pending',
        emergencyReason: trimmed,
        emergencyRequestedAt: now,
        updatedAt: now,
      };

      this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === target.id ? updatedToken : t)),
      });

      return updatedToken;
    });
  }

  async callNextToken(input: {
    branchId: string;
    counterId: string;
    staffId: string;
  }): Promise<QueueToken | null> {
    await delay(220);
    return withCrossTabLock('qless_call_next', async () => {
      const db = this.ensureInit();
      const counter = db.counters.find(
        (c) => c.id === input.counterId && c.branchId === input.branchId
      );
      if (!counter) throw new Error('Counter not found in your branch.');
      if (counter.status !== 'open') {
        throw new Error(`Cannot call next while ${counter.name} is ${counter.status}.`);
      }
      if (counter.currentTokenId) {
        throw new Error(
          `${counter.name} is currently handling a token. Mark it Completed or Absent first.`
        );
      }

      const next = selectNextEligibleToken(db.tokens, counter, db.counters);
      if (!next) {
        return null;
      }

      const now = new Date().toISOString();
      const updatedToken: QueueToken = {
        ...next,
        status: 'called',
        counterId: counter.id,
        calledAt: now,
        updatedAt: now,
      };

      this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === next.id ? updatedToken : t)),
        counters: db.counters.map((c) =>
          c.id === counter.id ? { ...c, currentTokenId: next.id, updatedAt: now } : c
        ),
      });

      return updatedToken;
    });
  }

  async markTokenServing(input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }): Promise<QueueToken> {
    await delay(160);
    return withCrossTabLock('qless_call_next', async () => {
      const db = this.ensureInit();
      const token = db.tokens.find(
        (t) => t.id === input.tokenId && t.branchId === input.branchId
      );
      if (!token) throw new Error('Token not found in your branch.');
      if (token.counterId !== input.counterId) {
        throw new Error('Token is not assigned to this counter.');
      }

      const now = new Date().toISOString();
      const updatedToken: QueueToken = {
        ...token,
        status: 'serving',
        servingAt: now,
        updatedAt: now,
      };

      this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === token.id ? updatedToken : t)),
      });

      return updatedToken;
    });
  }

  async completeToken(input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }): Promise<QueueToken> {
    await delay(180);
    return withCrossTabLock('qless_call_next', async () => {
      const db = this.ensureInit();
      const token = db.tokens.find(
        (t) => t.id === input.tokenId && t.branchId === input.branchId
      );
      if (!token) throw new Error('Token not found in your branch.');

      const now = new Date().toISOString();
      const updatedToken: QueueToken = {
        ...token,
        status: 'completed',
        completedAt: now,
        updatedAt: now,
      };

      this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === token.id ? updatedToken : t)),
        counters: db.counters.map((c) =>
          c.id === input.counterId || c.currentTokenId === token.id
            ? { ...c, currentTokenId: null, updatedAt: now }
            : c
        ),
      });

      return updatedToken;
    });
  }

  async markTokenAbsent(input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }): Promise<QueueToken> {
    await delay(180);
    return withCrossTabLock('qless_call_next', async () => {
      const db = this.ensureInit();
      const token = db.tokens.find(
        (t) => t.id === input.tokenId && t.branchId === input.branchId
      );
      if (!token) throw new Error('Token not found in your branch.');

      const now = new Date().toISOString();
      const updatedToken: QueueToken = {
        ...token,
        status: 'absent',
        counterId: null,
        updatedAt: now,
      };

      this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === token.id ? updatedToken : t)),
        counters: db.counters.map((c) =>
          c.id === input.counterId || c.currentTokenId === token.id
            ? { ...c, currentTokenId: null, updatedAt: now }
            : c
        ),
      });

      return updatedToken;
    });
  }

  async updateCounterStatus(input: {
    branchId: string;
    counterId: string;
    status: CounterStatus;
  }): Promise<QueueDatabase> {
    await delay(160);
    return withCrossTabLock('qless_call_next', async () => {
      const db = this.ensureInit();
      const counter = db.counters.find(
        (c) => c.id === input.counterId && c.branchId === input.branchId
      );
      if (!counter) throw new Error('Counter not found in your branch.');

      if (input.status !== 'open' && counter.currentTokenId) {
        throw new Error(
          `Complete or mark absent the active token at ${counter.name} before setting it to ${input.status}.`
        );
      }

      const now = new Date().toISOString();
      return this.commit({
        ...db,
        counters: db.counters.map((c) =>
          c.id === counter.id ? { ...c, status: input.status, updatedAt: now } : c
        ),
      });
    });
  }

  async updateCounterServices(input: {
    branchId: string;
    counterId: string;
    assignedServiceIds: string[];
  }): Promise<QueueDatabase> {
    await delay(160);
    return withCrossTabLock('qless_call_next', async () => {
      const db = this.ensureInit();
      const counter = db.counters.find(
        (c) => c.id === input.counterId && c.branchId === input.branchId
      );
      if (!counter) throw new Error('Counter not found in your branch.');
      if (input.assignedServiceIds.length === 0) {
        throw new Error('Assign at least one service to this counter.');
      }

      const now = new Date().toISOString();
      return this.commit({
        ...db,
        counters: db.counters.map((c) =>
          c.id === counter.id
            ? { ...c, assignedServiceIds: [...input.assignedServiceIds], updatedAt: now }
            : c
        ),
      });
    });
  }

  async decideEmergency(input: {
    branchId: string;
    tokenId: string;
    decision: 'approved' | 'rejected';
    staffId: string;
    staffName: string;
    note: string;
  }): Promise<QueueDatabase> {
    await delay(200);
    return withCrossTabLock('qless_tokens', async () => {
      const db = this.ensureInit();
      const token = db.tokens.find(
        (t) => t.id === input.tokenId && t.branchId === input.branchId
      );
      if (!token) throw new Error('Token not found in your branch.');
      if (token.emergencyStatus !== 'pending') {
        throw new Error('This emergency request has already been decided.');
      }

      const service = db.services.find((s) => s.id === token.serviceId);
      const now = new Date().toISOString();
      const trimmedNote =
        input.note.trim() ||
        (input.decision === 'approved'
          ? 'Approved for priority handling.'
          : 'Not eligible for emergency override; retained regular queue position.');

      const updatedToken: QueueToken = {
        ...token,
        emergencyStatus: input.decision,
        emergencyDecidedAt: now,
        emergencyDecidedBy: input.staffName,
        emergencyNote: trimmedNote,
        updatedAt: now,
      };

      const logEntry = {
        id: `elog-${Date.now()}`,
        branchId: input.branchId,
        tokenId: token.id,
        tokenNumber: token.tokenNumber,
        customerName: token.customerName,
        serviceName: service?.name ?? token.serviceId,
        reason: token.emergencyReason ?? 'No reason provided',
        decision: input.decision,
        staffId: input.staffId,
        staffName: input.staffName,
        note: trimmedNote,
        decidedAt: now,
      };

      return this.commit({
        ...db,
        tokens: db.tokens.map((t) => (t.id === token.id ? updatedToken : t)),
        emergencyLogs: [logEntry, ...db.emergencyLogs],
      });
    });
  }
}

export const queueRepository: QueueRepository = new MockLocalRepository();
