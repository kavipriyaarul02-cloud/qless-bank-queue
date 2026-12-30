import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2 } from 'lucide-react';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import { BookingProgress } from './BookingProgress';
import { InlineAlert } from '../../components/Toast';

export const BankSelectScreen: React.FC = () => {
  const navigate = useNavigate();
  const { db, draft, updateDraft } = useQueue();

  const location = db?.locations.find((l) => l.id === draft.locationId);

  const bankCards = useMemo(() => {
    if (!db) return [];
    return db.banks.map((bank) => {
      const branchesInArea = db.branches.filter(
        (b) => b.bankId === bank.id && (!location || b.locationId === location.id)
      );
      const totalBranches = db.branches.filter((b) => b.bankId === bank.id);
      const waitingAtBank = db.tokens.filter(
        (t) =>
          t.status === 'waiting' &&
          (branchesInArea.length > 0 ? branchesInArea : totalBranches).some(
            (b) => b.id === t.branchId
          )
      ).length;
      return {
        bank,
        inAreaCount: branchesInArea.length,
        totalCount: totalBranches.length,
        waitingAtBank,
      };
    });
  }, [db, location]);

  if (!location) {
    return (
      <CustomerLayout>
        <div className="space-y-4">
          <InlineAlert kind="info" text="Please select your area first." />
          <button
            type="button"
            onClick={() => navigate('/book/area')}
            className="touch-target rounded-btn bg-primary text-white px-5 py-2.5 text-sm font-semibold"
          >
            Choose Area
          </button>
        </div>
      </CustomerLayout>
    );
  }

  const handleSelectBank = (bankId: string) => {
    updateDraft({ bankId, branchId: undefined, serviceId: undefined });
    navigate('/book/branch');
  };

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <BookingProgress step={2} />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/book/area')}
            className="touch-target rounded-btn border border-borderc bg-white flex items-center justify-center text-navy hover:bg-canvas"
            aria-label="Back to area selection"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy">Select Your Bank</h1>
            <p className="text-sm text-muted">
              Showing sample branches for <strong className="text-navy">{location.area}, {location.city}</strong>
            </p>
          </div>
        </div>

        <InlineAlert
          kind="info"
          text="Demo only. Not affiliated with any bank. Branches and queue data are sample data."
        />

        <div className="grid grid-cols-1 gap-3.5">
          {bankCards.map(({ bank, inAreaCount, totalCount, waitingAtBank }) => (
            <button
              key={bank.id}
              type="button"
              onClick={() => handleSelectBank(bank.id)}
              className={`card-qless p-5 text-left hover:shadow-card-hover hover:border-primary/50 transition-all flex items-center justify-between gap-4 ${
                draft.bankId === bank.id ? 'border-primary ring-1 ring-primary/30' : ''
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl text-white font-bold text-xs tracking-wide flex items-center justify-center shrink-0"
                  style={{ backgroundColor: bank.accentColor }}
                >
                  {bank.code}
                </div>
                <div>
                  <h2 className="text-base font-bold text-navy">{bank.name}</h2>
                  <p className="text-xs text-muted mt-0.5">{bank.tagline}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-high text-navy px-2.5 py-0.5 font-semibold">
                      <Building2 className="w-3.5 h-3.5 text-primary" />
                      {inAreaCount > 0
                        ? `${inAreaCount} in ${location.area}`
                        : `${totalCount} demo ${totalCount === 1 ? 'branch' : 'branches'} nearby`}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
                        waitingAtBank <= 3
                          ? 'bg-success-container text-success-onContainer'
                          : 'bg-warning-container text-warning-onContainer'
                      }`}
                    >
                      {waitingAtBank <= 3 ? 'Low wait today' : 'Moderate queue'} · {waitingAtBank} waiting
                    </span>
                  </div>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-muted shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </CustomerLayout>
  );
};
