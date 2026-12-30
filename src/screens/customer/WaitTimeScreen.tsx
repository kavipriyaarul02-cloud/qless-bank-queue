import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Info,
  PauseCircle,
  Users,
  WifiOff,
} from 'lucide-react';
import { useNetwork } from '../../contexts/NetworkContext';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import { calculateWaitForNewBooking, formatTimeShort } from '../../logic/queueEngine';
import { ServiceIcon } from '../../components/ServiceIcon';
import { InlineAlert } from '../../components/Toast';
import { BookingProgress } from './BookingProgress';

export const WaitTimeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isOffline, lastUpdated } = useNetwork();
  const { db, draft } = useQueue();

  const branch = db?.branches.find((b) => b.id === draft.branchId);
  const bank = db?.banks.find((b) => b.id === branch?.bankId);
  const service = db?.services.find((s) => s.id === draft.serviceId);

  const estimate = useMemo(() => {
    if (!db || !branch || !service) return null;
    return calculateWaitForNewBooking({
      branchId: branch.id,
      serviceId: service.id,
      tokens: db.tokens,
      counters: db.counters,
      services: db.services,
    });
  }, [db, branch, service]);

  if (!branch || !service || !estimate) {
    return (
      <CustomerLayout>
        <div className="space-y-4">
          <InlineAlert kind="info" text="Please select a service first." />
          <button
            type="button"
            onClick={() => navigate('/book/service')}
            className="touch-target rounded-btn bg-primary text-white px-5 py-2.5 text-sm font-semibold"
          >
            Select Service
          </button>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <BookingProgress step={5} />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/book/service')}
            className="touch-target rounded-btn border border-borderc bg-white flex items-center justify-center text-navy hover:bg-canvas"
            aria-label="Back to service selection"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy">Estimated Waiting Time</h1>
            <p className="text-sm text-muted">
              {bank?.name} · {branch.name}
            </p>
          </div>
        </div>

        {/* Hero wait card */}
        <section className="card-qless p-6 text-center space-y-4 relative overflow-hidden">
          {isOffline && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-danger-container text-danger-onContainer px-3 py-1 text-xs font-semibold">
              <WifiOff className="w-3.5 h-3.5" />
              Outdated — Offline
            </div>
          )}

          <div className="flex items-center justify-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <ServiceIcon icon={service.icon} className="w-5 h-5" />
            </div>
            <span className="text-base font-bold text-navy">{service.name}</span>
          </div>

          <div className="py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {estimate.isPaused ? 'Queue Status' : 'Estimated Wait Range (80%–125%)'}
            </p>
            {estimate.isPaused ? (
              <div className="mt-2 inline-flex items-center gap-2 rounded-2xl bg-warning-container border border-warning/30 px-5 py-3 text-warning-onContainer">
                <PauseCircle className="w-7 h-7" />
                <span className="text-3xl font-bold">Queue paused</span>
              </div>
            ) : (
              <p className="mt-2 text-4xl sm:text-5xl font-bold font-mono-tabular text-primary">
                {estimate.displayRange}
              </p>
            )}
            <p className="text-sm text-muted mt-2 max-w-md mx-auto">
              {estimate.statusHint}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-borderc">
            <div className="rounded-xl bg-canvas p-3">
              <p className="text-[11px] font-semibold text-muted">People Ahead</p>
              <p className="text-2xl font-bold font-mono-tabular text-navy mt-0.5 flex items-center justify-center gap-1">
                <Users className="w-4 h-4 text-primary" />
                {estimate.peopleAhead}
              </p>
            </div>
            <div className="rounded-xl bg-canvas p-3">
              <p className="text-[11px] font-semibold text-muted">Your Position</p>
              <p className="text-2xl font-bold font-mono-tabular text-navy mt-0.5">
                #{estimate.position}
              </p>
            </div>
            <div className="rounded-xl bg-canvas p-3">
              <p className="text-[11px] font-semibold text-muted">Open Counters</p>
              <p className="text-2xl font-bold font-mono-tabular text-navy mt-0.5">
                {estimate.eligibleOpenCounters}
              </p>
            </div>
          </div>

          <p className="text-xs text-muted flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Recalculated live · Avg service time ~{service.avgMin} mins · Updated{' '}
            <span className="font-mono-tabular">{formatTimeShort(lastUpdated)}</span>
          </p>
        </section>

        <InlineAlert
          kind="info"
          text="We always display a range (80%–125% of our live estimate) instead of an exact time. Approved emergency requests or counter pauses may update your wait time automatically."
        />

        {estimate.isPaused && (
          <InlineAlert
            kind="warning"
            text="No eligible open counter is currently serving this service. You may still book a token to hold your place, or choose another branch/service."
          />
        )}

        <button
          type="button"
          disabled={isOffline}
          onClick={() => navigate('/book/confirm')}
          className="w-full touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-5 py-3.5 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
        >
          {isOffline ? 'Unavailable While Offline' : 'Proceed to Confirm Token'}
          <ArrowRight className="w-5 h-5" />
        </button>

        <p className="text-xs text-muted text-center flex items-center justify-center gap-1.5">
          <Info className="w-3.5 h-3.5" />
          One active token allowed per customer. You can cancel anytime from Live Tracking.
        </p>
      </div>
    </CustomerLayout>
  );
};
