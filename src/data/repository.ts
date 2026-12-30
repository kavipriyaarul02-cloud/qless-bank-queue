import type {
  AuthSession,
  CounterStatus,
  QueueDatabase,
  QueueToken,
} from './types';

/**
 * Replaceable data repository contract.
 * Swap `MockLocalRepository` for a `SupabaseRepository` implementing this interface
 * without changing React screens or queue engine logic.
 */
export interface QueueRepository {
  /** Load the complete database snapshot (fresh from storage / server). */
  getSnapshot(): Promise<QueueDatabase>;

  /** Subscribe to live updates across tabs (or Supabase Realtime channels). */
  subscribe(onChange: (db: QueueDatabase) => void): () => void;

  /** Reset demo database back to initial seed data. */
  resetDemoData(): Promise<QueueDatabase>;

  /** Auth (per-tab session stored in sessionStorage for demo multi-tab testing). */
  getSession(): AuthSession | null;
  loginCustomer(identifier: string, password: string): Promise<AuthSession>;
  registerCustomer(input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<AuthSession>;
  loginStaff(identifier: string, password: string): Promise<AuthSession>;
  logout(): void;

  /** Customer token actions. */
  bookToken(input: {
    customerId: string;
    customerName: string;
    bankId: string;
    branchId: string;
    serviceId: string;
  }): Promise<QueueToken>;
  cancelToken(tokenId: string, customerId: string): Promise<QueueToken>;
  requestEmergency(input: {
    tokenId: string;
    customerId: string;
    reason: string;
  }): Promise<QueueToken>;

  /** Staff queue & counter actions (branch-scoped). */
  callNextToken(input: {
    branchId: string;
    counterId: string;
    staffId: string;
  }): Promise<QueueToken | null>;
  markTokenServing(input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }): Promise<QueueToken>;
  completeToken(input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }): Promise<QueueToken>;
  markTokenAbsent(input: {
    branchId: string;
    counterId: string;
    tokenId: string;
  }): Promise<QueueToken>;
  updateCounterStatus(input: {
    branchId: string;
    counterId: string;
    status: CounterStatus;
  }): Promise<QueueDatabase>;
  updateCounterServices(input: {
    branchId: string;
    counterId: string;
    assignedServiceIds: string[];
  }): Promise<QueueDatabase>;
  decideEmergency(input: {
    branchId: string;
    tokenId: string;
    decision: 'approved' | 'rejected';
    staffId: string;
    staffName: string;
    note: string;
  }): Promise<QueueDatabase>;
}
