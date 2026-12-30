import React from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
  UserX,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { CounterStatus, EmergencyStatus, TokenStatus } from '../data/types';

export const DemoDataBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border border-borderc bg-surface-high px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-navy ${className}`}
  >
    <ShieldAlert className="w-3 h-3 text-primary" aria-hidden="true" />
    Demo Data
  </span>
);

export const TokenStatusBadge: React.FC<{ status: TokenStatus }> = ({ status }) => {
  const map: Record<TokenStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    waiting: {
      label: 'Waiting',
      cls: 'bg-primary-container text-primary-onContainer border-primary/20',
      icon: <Clock className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    called: {
      label: 'Called',
      cls: 'bg-warning-container text-warning-onContainer border-warning/30',
      icon: <BellRing className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    serving: {
      label: 'Serving',
      cls: 'bg-success-container text-success-onContainer border-success/30',
      icon: <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    completed: {
      label: 'Completed',
      cls: 'bg-success-container text-success-onContainer border-success/30',
      icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    absent: {
      label: 'Absent',
      cls: 'bg-danger-container text-danger-onContainer border-danger/30',
      icon: <UserX className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    cancelled: {
      label: 'Cancelled',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  };

  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
};

export const CounterStatusBadge: React.FC<{ status: CounterStatus }> = ({ status }) => {
  const map: Record<CounterStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    open: {
      label: 'Open',
      cls: 'bg-success-container text-success-onContainer border-success/30',
      icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    paused: {
      label: 'Paused',
      cls: 'bg-warning-container text-warning-onContainer border-warning/30',
      icon: <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    closed: {
      label: 'Closed',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  };

  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
};

export const EmergencyStatusBadge: React.FC<{ status: EmergencyStatus }> = ({ status }) => {
  if (status === 'none') return null;
  const map: Record<
    Exclude<EmergencyStatus, 'none'>,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    pending: {
      label: 'Emergency Pending',
      cls: 'bg-warning-container text-warning-onContainer border-warning/30',
      icon: <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    approved: {
      label: 'Emergency Priority',
      cls: 'bg-danger-container text-danger-onContainer border-danger/30',
      icon: <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    rejected: {
      label: 'Emergency Declined',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
};

export const NetworkPill: React.FC<{
  isOffline: boolean;
  label: string;
  onClick?: () => void;
}> = ({ isOffline, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors min-h-[36px] ${
      isOffline
        ? 'bg-danger-container text-danger-onContainer border-danger/30 hover:bg-red-200'
        : 'bg-success-container text-success-onContainer border-success/30 hover:bg-green-200'
    }`}
    aria-label={`Network status: ${label}. Click to open network settings.`}
  >
    {isOffline ? (
      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
    ) : (
      <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
    )}
    <span>{label}</span>
  </button>
);
