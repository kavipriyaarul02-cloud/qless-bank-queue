import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, MapPin, PauseCircle, Users } from 'lucide-react';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import { BookingProgress } from './BookingProgress';
import { InlineAlert } from '../../components/Toast';

export const BranchSelectScreen: React.FC = () => {
  const navigate = useNavigate();
  const { db, draft, updateDraft } = useQueue();

  const location = db?.locations.find((l) => l.id === draft.locationId);
  const bank = db?.banks.find((b) => b.id === draft.bankId);

  const branches = useMemo(() => {
    if (!db || !bank) return [];
    const exactMatch = db.branches.filter(
      (b) => b.bankId === bank.id && (!location || b.locationId === location.id)
    );
    const list = exactMatch.length > 0 ? exactMatch : db.branches.filter((b) => b.bankId === bank.id);

    return list.map((br) => {
      const openCounters = db.counters.filter(
        (c) => c.branchId === br.id && c.status === 'open'
      ).length;
      const waitingCount = db.tokens.filter(
        (t) => t.branchId === br.id && t.status === 'waiting'
      ).length;
      const brLocation = db.locations.find((l) => l.id === br.locationId);
      return {
        branch: br,
        brLocation,
        openCounters,
        waitingCount,
        isExactArea: location ? br.locationId === location.id : true,
      };
    });
  }, [db, bank, location]);

  if (!bank) {
    return (
      <CustomerLayout>
        <div className="space-y-4">
          <InlineAlert kind="info" text="Please select a bank before choosing a branch." />
          <button
            type="button"
            onClick={() => navigate('/book/bank')}
            className="touch-target rounded-btn bg-primary text-white px-5 py-2.5 text-sm font-semibold"
          >
            Select Bank
          </button>
        </div>
      </CustomerLayout>
    );
  }

  const handleSelectBranch = (branchId: string) => {
    updateDraft({ branchId, serviceId: undefined });
    navigate('/book/service');
  };

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <BookingProgress step={3} />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/book/bank')}
            className="touch-target rounded-btn border border-borderc bg-white flex items-center justify-center text-navy hover:bg-canvas"
            aria-label="Back to bank selection"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy">Select Branch</h1>
            <p className="text-sm text-muted">
              {bank.name} · Choose a demo branch
            </p>
          </div>
        </div>

        {branches.some((b) => !b.isExactArea) && (
          <InlineAlert
            kind="info"
            text={`No ${bank.name} branch directly inside ${location?.area}. Showing nearby demo branches in other areas so you can test the flow.`}
          />
        )}

        <div className="space-y-3.5">
          {branches.map(({ branch, brLocation, openCounters, waitingCount }) => (
            <button
              key={branch.id}
              type="button"
              onClick={() => handleSelectBranch(branch.id)}
              className={`card-qless w-full p-5 text-left hover:shadow-card-hover hover:border-primary/50 transition-all ${
                draft.branchId === branch.id ? 'border-primary ring-1 ring-primary/30' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-navy">{branch.name}</h2>
                    {brLocation && (
                      <span className="text-[11px] font-semibold rounded-full bg-surface-high text-navy px-2 py-0.5">
                        {brLocation.area}, {brLocation.city}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary" />
                    <span>{branch.address}</span>
                  </p>
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-muted" />
                    <span>{branch.hours} · Demo Code: {branch.ifscDemo} · {branch.distanceKm} km away</span>
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted shrink-0 mt-1" />
              </div>

              <div className="mt-4 pt-3 border-t border-borderc/80 flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  {waitingCount} waiting
                </span>
                {openCounters > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container text-success-onContainer px-2.5 py-0.5 font-semibold">
                    {openCounters} open {openCounters === 1 ? 'counter' : 'counters'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container text-warning-onContainer px-2.5 py-0.5 font-semibold">
                    <PauseCircle className="w-3.5 h-3.5" />
                    Queue paused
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
