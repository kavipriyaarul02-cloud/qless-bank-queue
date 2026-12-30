import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import {
  calculateWaitForNewBooking,
  findActiveCustomerToken,
} from '../../logic/queueEngine';
import { ServiceIcon } from '../../components/ServiceIcon';
import { InlineAlert } from '../../components/Toast';
import { BookingProgress } from './BookingProgress';

export const BookingConfirmScreen: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { isOffline } = useNetwork();
  const { db, draft, bookToken, clearDraft } = useQueue();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const branch = db?.branches.find((b) => b.id === draft.branchId);
  const bank = db?.banks.find((b) => b.id === branch?.bankId);
  const service = db?.services.find((s) => s.id === draft.serviceId);
  const location = db?.locations.find((l) => l.id === branch?.locationId);

  const activeToken = useMemo(() => {
    if (!db || !session) return undefined;
    return findActiveCustomerToken(db.tokens, session.userId);
  }, [db, session]);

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

  if (!branch || !bank || !service || !estimate || !session) {
    return (
      <CustomerLayout>
        <div className="space-y-4">
          <InlineAlert kind="info" text="Your booking details are incomplete. Please start from area selection." />
          <button
            type="button"
            onClick={() => navigate('/book/area')}
            className="touch-target rounded-btn bg-primary text-white px-5 py-2.5 text-sm font-semibold"
          >
            Start Booking
          </button>
        </div>
      </CustomerLayout>
    );
  }

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await bookToken({
        customerId: session.userId,
        customerName: session.name,
        bankId: bank.id,
        branchId: branch.id,
        serviceId: service.id,
      });
      clearDraft();
      navigate('/token', { state: { justBooked: true } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book token.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <BookingProgress step={6} />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/book/wait-time')}
            className="touch-target rounded-btn border border-borderc bg-white flex items-center justify-center text-navy hover:bg-canvas"
            aria-label="Back to waiting time"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy">Confirm Your Token</h1>
            <p className="text-sm text-muted">Review your demo booking before issuing a token.</p>
          </div>
        </div>

        {error && <InlineAlert kind="error" text={error} onDismiss={() => setError(null)} />}

        {activeToken && (
          <InlineAlert
            kind="warning"
            text={`You already hold active token ${activeToken.tokenNumber}. Cancel it before confirming a new booking.`}
          />
        )}

        <section className="card-qless p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-borderc">
            <div
              className="w-12 h-12 rounded-xl text-white font-bold text-xs tracking-wide flex items-center justify-center shrink-0"
              style={{ backgroundColor: bank.accentColor }}
            >
              {bank.code}
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy">{bank.name}</h2>
              <p className="text-sm text-muted">{branch.name}</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-canvas p-3.5">
              <dt className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-primary" />
                Location
              </dt>
              <dd className="font-semibold text-navy mt-1">
                {location ? `${location.area}, ${location.city}, ${location.state}` : branch.address}
              </dd>
            </div>

            <div className="rounded-xl bg-canvas p-3.5">
              <dt className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <ServiceIcon icon={service.icon} className="w-3.5 h-3.5 text-primary" />
                Selected Service
              </dt>
              <dd className="font-semibold text-navy mt-1">{service.name}</dd>
            </div>

            <div className="rounded-xl bg-canvas p-3.5">
              <dt className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Estimated Wait
              </dt>
              <dd className="font-bold font-mono-tabular text-primary mt-1">
                {estimate.displayRange}
              </dd>
            </div>

            <div className="rounded-xl bg-canvas p-3.5">
              <dt className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-primary" />
                Customer Name
              </dt>
              <dd className="font-semibold text-navy mt-1">{session.name}</dd>
            </div>
          </dl>

          <div className="rounded-xl bg-primary-container/50 border border-primary/20 p-3.5 flex items-start gap-2.5 text-xs text-navy">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Demo only. Not affiliated with any bank. Branches and queue data are sample data.</strong>{' '}
              Token syncs live to the demo staff console. Never enter Aadhaar, account numbers, PINs, or UPI details.
            </span>
          </div>

          <button
            type="button"
            disabled={submitting || isOffline || Boolean(activeToken)}
            onClick={() => void handleConfirm()}
            className="w-full touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-5 py-3.5 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            {submitting
              ? 'Booking Token...'
              : isOffline
                ? 'Offline — Booking Disabled'
                : 'Confirm & Book Token'}
          </button>

          {activeToken && (
            <button
              type="button"
              onClick={() => navigate('/token')}
              className="w-full touch-target rounded-btn border border-borderc bg-white hover:bg-canvas px-4 py-2.5 text-sm font-semibold text-navy"
            >
              Go to Active Token {activeToken.tokenNumber}
            </button>
          )}
        </section>
      </div>
    </CustomerLayout>
  );
};
