export type TokenStatus =
  | 'waiting'
  | 'called'
  | 'serving'
  | 'completed'
  | 'absent'
  | 'cancelled';

export type CounterStatus = 'open' | 'paused' | 'closed';

export type EmergencyStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type UserRole = 'customer' | 'staff';

export interface AreaLocation {
  id: string;
  state: string;
  city: string;
  area: string;
  popular?: boolean;
}

export interface Bank {
  id: string;
  name: string;
  code: string;
  tagline: string;
  accentColor: string;
}

export interface Branch {
  id: string;
  bankId: string;
  locationId: string;
  name: string;
  address: string;
  hours: string;
  ifscDemo: string; // Sample demo code, never real
  distanceKm: number;
}

export interface BankingService {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon:
    | 'person_add'
    | 'payments'
    | 'wallet'
    | 'book'
    | 'shield'
    | 'qr'
    | 'loan';
  avgMin: number;
  prefix: string;
}

export interface Counter {
  id: string;
  branchId: string;
  name: string;
  number: number;
  staffName: string;
  status: CounterStatus;
  assignedServiceIds: string[];
  currentTokenId: string | null;
  updatedAt: string;
}

export interface QueueToken {
  id: string;
  tokenNumber: string; // e.g., T-042
  sequenceNumber: number;
  branchId: string;
  bankId: string;
  serviceId: string;
  customerId: string;
  customerName: string;
  status: TokenStatus;
  counterId: string | null;
  emergencyStatus: EmergencyStatus;
  emergencyReason?: string;
  emergencyRequestedAt?: string;
  emergencyDecidedAt?: string;
  emergencyDecidedBy?: string;
  emergencyNote?: string;
  createdAt: string;
  calledAt?: string;
  servingAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  updatedAt: string;
  isDemoSeed?: boolean;
}

export interface EmergencyDecisionLog {
  id: string;
  branchId: string;
  tokenId: string;
  tokenNumber: string;
  customerName: string;
  serviceName: string;
  reason: string;
  decision: 'approved' | 'rejected';
  staffId: string;
  staffName: string;
  note: string;
  decidedAt: string;
}

export interface UserAccount {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  password: string; // Demo only - never use plain passwords in production
  branchId?: string; // Mandatory for staff accounts (branch-scoped isolation)
  staffCode?: string;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  branchId?: string;
  staffCode?: string;
  loggedInAt: string;
}

export interface QueueDatabase {
  version: number;
  schemaVersion?: number;
  locations: AreaLocation[];
  banks: Bank[];
  branches: Branch[];
  services: BankingService[];
  counters: Counter[];
  tokens: QueueToken[];
  emergencyLogs: EmergencyDecisionLog[];
  users: UserAccount[];
  nextSequence: number;
  lastUpdated: string;
}

export interface WaitEstimate {
  isPaused: boolean;
  peopleAhead: number;
  position: number; // 1-indexed queue position (0 if completed/cancelled/absent)
  eligibleOpenCounters: number;
  baseMinutes: number;
  minMinutes: number;
  maxMinutes: number;
  displayRange: string; // Always a range like "8–13 mins" or "Queue paused"
  isApproaching: boolean; // true when <= 3 ahead & waiting & not paused
  statusHint: string;
}

export interface BookingDraft {
  locationId?: string;
  bankId?: string;
  branchId?: string;
  serviceId?: string;
}

export interface ServiceWaitSummary {
  service: BankingService;
  waitingCount: number;
  eligibleOpenCounters: number;
  estimate: WaitEstimate;
}
