import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, PauseCircle, Users } from 'lucide-react';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import { getBranchServiceSummaries } from '../../logic/queueEngine';
import { ServiceIcon } from '../../components/ServiceIcon';
import { InlineAlert } from '../../components/Toast';
import { BookingProgress } from './BookingProgress';

export const ServiceSelectScreen: React.FC = () => {
  const navigate = useNavigate();
  const { db, draft, updateDraft } = useQueue();

  const branch = db?.branches.find((b) => b.id === draft.branchId);
  const bank = db?.banks.find((b) => b.id === branch?.bankId);

  const summaries = useMemo(() => {
    if (!db || !branch) return [];
    return getBranchServiceSummaries({
      branchId: branch.id,
      services: db.services,
      tokens: db.tokens,
      counters: db.counters,
    });
  }, [db, branch]);

  if (!branch) {
    return (
      <CustomerLayout>
        <div className="space-y-4">
          <InlineAlert kind="info" text="Please select a branch first." />
          <button
            type="button"
            onClick={() => navigate('/book/branch')}
            className="touch-target rounded-btn bg-primary text-white px-5 py-2.5 text-sm font-semibold"
          >
            Select Branch
          </button>
        </div>
      </CustomerLayout>
    );
  }

  const handleSelectService = (serviceId: string) => {
    updateDraft({ serviceId, bankId: branch.bankId });
    navigate('/book/wait-time');
  };

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <BookingProgress step={4} />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/book/branch')}
            className="touch-target rounded-btn border border-borderc bg-white flex items-center justify-center text-navy hover:bg-canvas"
            aria-label="Back to branch selection"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy">Select Banking Service</h1>
            <p className="text-sm text-muted">
              {bank?.code} · {branch.name}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {summaries.map(({ service, waitingCount, eligibleOpenCounters, estimate }) => (
            <button
              key={service.id}
              type="button"
              onClick={() => handleSelectService(service.id)}
              className={`card-qless p-4 text-left hover:shadow-card-hover hover:border-primary/50 transition-all flex flex-col justify-between gap-3 ${
                draft.serviceId === service.id ? 'border-primary ring-1 ring-primary/30' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                    <ServiceIcon icon={service.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-navy leading-snug">{service.name}</h2>
                    <p className="text-xs text-muted mt-0.5 leading-snug">
                      {service.description}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted shrink-0 mt-1" />
              </div>

              <div className="pt-3 border-t border-borderc/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-muted font-medium">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  {waitingCount} waiting · {eligibleOpenCounters} open
                </span>

                {estimate.isPaused ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-container text-warning-onContainer px-2.5 py-0.5 font-semibold">
                    <PauseCircle className="w-3.5 h-3.5" />
                    Queue paused
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-container text-success-onContainer px-2.5 py-0.5 font-semibold font-mono-tabular">
                    <Clock className="w-3.5 h-3.5" />
                    {estimate.displayRange}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </CustomerLayout>
  );
};
