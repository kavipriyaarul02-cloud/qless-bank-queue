import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  Clock,
  PauseCircle,
  ShieldAlert,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import {
  calculateWaitForToken,
  findActiveCustomerToken,
  formatTimeShort,
} from '../../logic/queueEngine';
import { ServiceIcon } from '../../components/ServiceIcon';
import { EmergencyStatusBadge, TokenStatusBadge } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';
import { InlineAlert } from '../../components/Toast';

export const LiveTrackingScreen: React.FC = () => {
  const navigate = useNavigate();
  const routeState = useLocation().state as { justBooked?: boolean } | null;
  const { session } = useAuth();
  const { isOffline, lastUpdated } = useNetwork();
  const { db, cancelToken, requestEmergency } = useQueue();

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [reason, setReason] = useState('');
  const [submittingEm, setSubmittingEm] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    routeState?.justBooked
      ? { kind: 'success', text: 'Your token is booked and synced live with the branch queue!' }
      : null
  );

  // Show active token, or most recent token if just completed/cancelled
  const trackedToken = useMemo(() => {
    if (!db || !session) return undefined;
    const active = findActiveCustomerToken(db.tokens, session.userId);
    if (active) return active;
    return [...db.tokens]
      .filter((t) => t.customerId === session.userId)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
  }, [db, session]);

  const branch = db?.branches.find((b) => b.id === trackedToken?.branchId);
  const bank = db?.banks.find((b) => b.id === trackedToken?.bankId);
  const service = db?.services.find((s) => s.id === trackedToken?.serviceId);
  const assignedCounter = db?.counters.find((c) => c.id === trackedToken?.counterId);

  const estimate = useMemo(() => {
    if (!db || !trackedToken) return null;
    return calculateWaitForToken({
      token: trackedToken,
      tokens: db.tokens,
      counters: db.counters,
      services: db.services,
    });
  }, [db, trackedToken]);

  const handleConfirmCancel = async () => {
    if (!trackedToken || !session) return;
    setCancelling(true);
    try {
      await cancelToken(trackedToken.id, session.userId);
      setShowCancelModal(false);
      setFeedback({
        kind: 'success',
        text: `Token ${trackedToken.tokenNumber} has been cancelled. You can book a new token anytime.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to cancel token.',
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleEmergencySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackedToken || !session) return;
    setSubmittingEm(true);
    try {
      await requestEmergency({
        tokenId: trackedToken.id,
        customerId: session.userId,
        reason,
      });
      setReason('');
      setShowEmergencyForm(false);
      setFeedback({
        kind: 'success',
        text: 'Emergency request submitted to branch staff for review.',
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit emergency request.',
      });
    } finally {
      setSubmittingEm(false);
    }
  };

  if (!trackedToken || !estimate) {
    return (
      <CustomerLayout>
        <div className="card-qless p-8 text-center space-y-4 animate-surface-enter">
          <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary mx-auto flex items-center justify-center">
            <Ticket className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-navy">No Active Token</h1>
          <p className="text-sm text-muted max-w-sm mx-auto">
            Book a token to track your live queue position, estimated wait range, and counter calls.
          </p>
          <Link
            to="/book/area"
            className="inline-flex items-center justify-center gap-2 touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-6 py-3 text-sm font-semibold"
          >
            <CalendarPlus className="w-4 h-4" />
            Book New Token
          </Link>
        </div>
      </CustomerLayout>
    );
  }

  const isActive = ['waiting', 'called', 'serving'].includes(trackedToken.status);
  const progressStep =
    trackedToken.status === 'waiting'
      ? 1
      : trackedToken.status === 'called'
        ? 2
        : trackedToken.status === 'serving'
          ? 3
          : trackedToken.status === 'completed'
            ? 4
            : 0;

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-navy">Live Token Tracking</h1>
            <p className="text-sm text-muted">
              {bank?.code} · {branch?.name}
            </p>
          </div>
          <TokenStatusBadge status={trackedToken.status} />
        </div>

        {feedback && (
          <InlineAlert
            kind={feedback.kind}
            text={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {/* Turn approaching notification (<= 3 people ahead) */}
        {trackedToken.status === 'waiting' && !estimate.isPaused && estimate.isApproaching && (
          <div
            role="status"
            className="rounded-2xl border border-warning/40 bg-warning-container p-4 flex items-start gap-3 text-warning-onContainer"
          >
            <BellRing className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Your turn is approaching!</h2>
              <p className="text-xs mt-0.5 leading-relaxed">
                {estimate.peopleAhead === 0
                  ? 'You are next in line! Please stay close to the counters.'
                  : `Only ${estimate.peopleAhead} ${estimate.peopleAhead === 1 ? 'person' : 'people'} ahead of you. Please head toward the waiting area.`}
              </p>
            </div>
          </div>
        )}

        {/* Called notification */}
        {trackedToken.status === 'called' && (
          <div
            role="alert"
            className="rounded-2xl border border-success/40 bg-success-container p-4 flex items-start gap-3 text-success-onContainer"
          >
            <BellRing className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold">
                Now Calling {trackedToken.tokenNumber}!
              </h2>
              <p className="text-sm mt-0.5">
                Please proceed immediately to{' '}
                <strong>{assignedCounter?.name ?? 'your assigned counter'}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Queue paused banner */}
        {trackedToken.status === 'waiting' && estimate.isPaused && (
          <div
            role="status"
            className="rounded-2xl border border-warning/40 bg-warning-container p-4 flex items-start gap-3 text-warning-onContainer"
          >
            <PauseCircle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Queue paused</h2>
              <p className="text-xs mt-0.5">{estimate.statusHint}</p>
            </div>
          </div>
        )}

        {/* Main token card */}
        <section className="card-qless overflow-hidden">
          <div className="bg-navy text-white px-6 py-5 text-center space-y-2">
            <p className="text-xs uppercase tracking-widest text-blue-200 font-semibold">
              Your Token Number
            </p>
            <p className="text-5xl sm:text-6xl font-bold font-mono-tabular tracking-wide">
              {trackedToken.tokenNumber}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              {service && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  <ServiceIcon icon={service.icon} className="w-3.5 h-3.5" />
                  {service.name}
                </span>
              )}
              <EmergencyStatusBadge status={trackedToken.emergencyStatus} />
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Key live metrics */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-[11px] font-semibold text-muted">Position</p>
                <p className="text-2xl font-bold font-mono-tabular text-navy mt-0.5">
                  {trackedToken.status === 'waiting'
                    ? `#${estimate.position}`
                    : trackedToken.status === 'called' || trackedToken.status === 'serving'
                      ? 'NOW'
                      : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-[11px] font-semibold text-muted">People Ahead</p>
                <p className="text-2xl font-bold font-mono-tabular text-navy mt-0.5 inline-flex items-center gap-1">
                  <Users className="w-4 h-4 text-primary" />
                  {estimate.peopleAhead}
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-[11px] font-semibold text-muted">Est. Wait</p>
                <p className="text-base sm:text-lg font-bold font-mono-tabular text-primary mt-1 leading-tight">
                  {estimate.displayRange}
                </p>
              </div>
            </div>

            {assignedCounter && (
              <div className="rounded-xl border border-primary/25 bg-primary-container/40 px-4 py-3 flex items-center justify-between text-sm">
                <span className="font-semibold text-navy">Assigned Counter</span>
                <span className="font-bold font-mono-tabular text-primary">
                  {assignedCounter.name}
                </span>
              </div>
            )}

            {/* Progress tracker */}
            {progressStep > 0 && (
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                  Queue Progress
                </p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { idx: 1, label: 'Booked' },
                    { idx: 2, label: 'Called' },
                    { idx: 3, label: 'Serving' },
                    { idx: 4, label: 'Done' },
                  ].map((st) => {
                    const active = st.idx <= progressStep;
                    return (
                      <div key={st.idx} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full ${
                            active ? 'bg-primary' : 'bg-borderc'
                          }`}
                        />
                        <p
                          className={`text-xs font-semibold ${
                            active ? 'text-navy' : 'text-muted'
                          }`}
                        >
                          {st.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="text-xs text-muted flex items-center justify-between pt-3 border-t border-borderc">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {isOffline ? 'Data marked outdated (Offline)' : 'Live synced'}
              </span>
              <span className="font-mono-tabular">{formatTimeShort(lastUpdated)}</span>
            </p>
          </div>
        </section>

        {/* Emergency request decision note */}
        {trackedToken.emergencyStatus === 'approved' && (
          <InlineAlert
            kind="success"
            text={`Emergency priority approved by ${trackedToken.emergencyDecidedBy ?? 'staff'}. Your token moved ahead in the queue. ${trackedToken.emergencyNote ?? ''}`}
          />
        )}
        {trackedToken.emergencyStatus === 'rejected' && (
          <InlineAlert
            kind="info"
            text={`Emergency request declined by ${trackedToken.emergencyDecidedBy ?? 'staff'}. ${trackedToken.emergencyNote ?? 'Your regular queue position is unchanged.'}`}
          />
        )}
        {trackedToken.emergencyStatus === 'pending' && (
          <InlineAlert
            kind="warning"
            text={`Emergency request pending review: "${trackedToken.emergencyReason}"`}
          />
        )}

        {/* Emergency Request section */}
        {trackedToken.status === 'waiting' && trackedToken.emergencyStatus === 'none' && (
          <section className="card-qless p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-danger-container text-danger flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-navy">Need Urgent Priority?</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Submit a genuine emergency request with a short reason for branch staff approval.
                  </p>
                </div>
              </div>
              {!showEmergencyForm && (
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => setShowEmergencyForm(true)}
                  className="touch-target rounded-btn border border-danger/30 bg-danger-container text-danger-onContainer px-3.5 py-2 text-xs font-semibold hover:bg-red-200 disabled:opacity-50 shrink-0"
                >
                  Request
                </button>
              )}
            </div>

            {showEmergencyForm && (
              <form onSubmit={(e) => void handleEmergencySubmit(e)} className="space-y-3 pt-2">
                <label htmlFor="em-reason" className="block text-xs font-semibold text-navy">
                  Emergency Reason (do not include IDs, account numbers, or medical record numbers)
                </label>
                <textarea
                  id="em-reason"
                  rows={3}
                  required
                  minLength={8}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Senior citizen with urgent medical appointment shortly."
                  className="w-full rounded-btn border border-borderc bg-white p-3 text-sm text-navy focus:border-primary"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowEmergencyForm(false)}
                    className="touch-target rounded-btn border border-borderc px-4 py-2 text-sm font-semibold text-navy"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEm || isOffline}
                    className="touch-target rounded-btn bg-danger hover:bg-red-800 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    {submittingEm ? 'Submitting...' : 'Submit Emergency Request'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Cancel / Book New actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          {isActive && ['waiting', 'called'].includes(trackedToken.status) && (
            <button
              type="button"
              disabled={isOffline}
              onClick={() => setShowCancelModal(true)}
              className="flex-1 touch-target rounded-btn border border-danger/40 bg-white hover:bg-danger-container text-danger px-4 py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              Cancel Token
            </button>
          )}
          {!isActive && (
            <button
              type="button"
              onClick={() => navigate('/book/area')}
              className="flex-1 touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <CalendarPlus className="w-4 h-4" />
              Book Another Token
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex-1 touch-target rounded-btn border border-borderc bg-white hover:bg-canvas text-navy px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            {isActive ? <AlertTriangle className="w-4 h-4 text-primary hidden" /> : <CheckCircle2 className="w-4 h-4 text-success" />}
            Back to Dashboard
          </button>
        </div>
      </div>

      <ConfirmModal
        open={showCancelModal}
        title={`Cancel token ${trackedToken.tokenNumber}?`}
        description="You will lose your current queue position. You can book a new token anytime afterward."
        confirmLabel="Yes, Cancel Token"
        cancelLabel="Keep My Token"
        destructive
        loading={cancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setShowCancelModal(false)}
      />
    </CustomerLayout>
  );
};
