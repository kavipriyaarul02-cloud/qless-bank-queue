import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';
import { useNetwork } from '../contexts/NetworkContext';
import { formatTimeShort } from '../logic/queueEngine';

export const NetworkBanner: React.FC = () => {
  const { isOffline, statusLabel, lastUpdated, resyncing, triggerResync } = useNetwork();

  if (!isOffline) return null;

  return (
    <div
      role="alert"
      className="bg-warning-container border-b border-warning/30 text-warning-onContainer px-4 py-3"
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5 text-danger" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold flex items-center gap-1.5">
              <span>{statusLabel} — Queue data may be outdated</span>
            </p>
            <p className="text-xs mt-0.5">
              Booking and staff actions are temporarily disabled. Last updated:{' '}
              <span className="font-mono-tabular font-semibold">{formatTimeShort(lastUpdated)}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/network"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-warning/40 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-blue-50 min-h-[36px]"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
            Manage Status
          </Link>
          <button
            type="button"
            disabled
            onClick={() => void triggerResync()}
            className="inline-flex items-center gap-1 rounded-lg bg-white/60 px-3 py-1.5 text-xs font-semibold text-warning-onContainer/70 cursor-not-allowed min-h-[36px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Retry
          </button>
        </div>
      </div>
    </div>
  );
};
