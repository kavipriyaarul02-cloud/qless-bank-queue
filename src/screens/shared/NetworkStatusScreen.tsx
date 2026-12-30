import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  ServerCrash,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useQueue } from '../../contexts/QueueContext';
import { formatTimeShort } from '../../logic/queueEngine';
import { Logo } from '../../components/Logo';
import { DemoDataBadge } from '../../components/StatusBadge';
import { InlineAlert } from '../../components/Toast';
import { ConfirmModal } from '../../components/ConfirmModal';

export const NetworkStatusScreen: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const {
    browserOnline,
    simulatedFailure,
    isOffline,
    statusLabel,
    lastUpdated,
    resyncing,
    setSimulatedFailure,
    triggerResync,
  } = useNetwork();
  const { resetDemoData } = useQueue();
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleToggleFailure = () => {
    const next = !simulatedFailure;
    setSimulatedFailure(next);
    setFeedback({
      kind: next ? 'error' : 'success',
      text: next
        ? 'Simulated server failure enabled. Booking and staff actions are now disabled across tabs.'
        : 'Server connection restored. Resyncing queue data...',
    });
  };

  const handleResync = async () => {
    if (isOffline) return;
    await triggerResync();
    setFeedback({ kind: 'success', text: 'Queue state resynced from shared storage.' });
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      setFeedback({ kind: 'success', text: 'Demo queue data reset to initial seed state.' });
      setShowResetModal(false);
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to reset demo data.',
      });
    } finally {
      setResetting(false);
    }
  };

  const backPath = session?.role === 'staff' ? '/staff' : session ? '/dashboard' : '/';

  return (
    <div className="min-h-screen bg-canvas text-navy">
      <header className="bg-white border-b border-borderc">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="touch-target rounded-btn border border-borderc flex items-center justify-center text-navy hover:bg-canvas"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Logo size="sm" />
          </div>
          <DemoDataBadge />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5 animate-surface-enter">
        <div>
          <h1 className="text-2xl font-bold text-navy">Network Status</h1>
          <p className="text-sm text-muted mt-1">
            Monitor live sync health and test offline safeguards using the demo server failure toggle.
          </p>
        </div>

        {feedback && (
          <InlineAlert
            kind={feedback.kind}
            text={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {/* Primary status card */}
        <section className="card-qless p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  isOffline
                    ? 'bg-danger-container text-danger'
                    : 'bg-success-container text-success'
                }`}
              >
                {isOffline ? (
                  <WifiOff className="w-7 h-7" aria-hidden="true" />
                ) : (
                  <Wifi className="w-7 h-7" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Current Connection
                </p>
                <h2 className="text-2xl font-bold text-navy mt-0.5 flex items-center gap-2">
                  {statusLabel}
                </h2>
                <p className="text-sm text-muted mt-1">
                  {isOffline
                    ? 'Displayed queue data is marked outdated. Booking and staff controls are disabled.'
                    : 'Receiving live BroadcastChannel updates across browser tabs.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-borderc">
            <div className="rounded-xl bg-canvas p-3.5 border border-borderc/80">
              <p className="text-xs text-muted font-medium">Browser Network</p>
              <p className="text-sm font-bold text-navy mt-1 inline-flex items-center gap-1.5">
                {browserOnline ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-success" />
                    Connected
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4 text-danger" />
                    Offline
                  </>
                )}
              </p>
            </div>

            <div className="rounded-xl bg-canvas p-3.5 border border-borderc/80">
              <p className="text-xs text-muted font-medium">Server Simulation</p>
              <p className="text-sm font-bold text-navy mt-1 inline-flex items-center gap-1.5">
                {simulatedFailure ? (
                  <>
                    <ServerCrash className="w-4 h-4 text-danger" />
                    Failure Active
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-success" />
                    Healthy (Demo)
                  </>
                )}
              </p>
            </div>

            <div className="rounded-xl bg-canvas p-3.5 border border-borderc/80">
              <p className="text-xs text-muted font-medium">Last Updated</p>
              <p className="text-sm font-bold font-mono-tabular text-navy mt-1">
                {formatTimeShort(lastUpdated)}
              </p>
            </div>
          </div>
        </section>

        {/* Demo server failure toggle */}
        <section className="card-qless p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-warning-container text-warning flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy">
                Simulate Server Failure (Demo Toggle)
              </h3>
              <p className="text-sm text-muted mt-1 leading-relaxed">
                Test how QLESS protects customers and staff during an outage. When enabled, a warning
                banner appears, queue data is labelled outdated, and mutating actions are locked.
                Turning it off automatically resyncs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleToggleFailure}
              className={`touch-target rounded-btn px-5 py-2.5 text-sm font-semibold text-white transition-colors ${
                simulatedFailure
                  ? 'bg-success hover:bg-green-800'
                  : 'bg-danger hover:bg-red-800'
              }`}
            >
              {simulatedFailure ? 'Restore Connection & Resync' : 'Simulate Server Failure'}
            </button>

            <button
              type="button"
              disabled={isOffline || resyncing}
              onClick={() => void handleResync()}
              className="touch-target rounded-btn border border-borderc bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-canvas disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${resyncing ? 'animate-spin' : ''}`} />
              {resyncing ? 'Syncing...' : 'Resync Now'}
            </button>
          </div>
        </section>

        {/* Reset demo data */}
        <section className="card-qless p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-navy">Reset Sample Queue Data</h3>
            <p className="text-sm text-muted mt-1">
              Restores initial sample tokens, counters, and emergency logs across all tabs.
            </p>
          </div>
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setShowResetModal(true)}
            className="touch-target rounded-btn border border-borderc bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-canvas disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Data
          </button>
        </section>
      </main>

      <ConfirmModal
        open={showResetModal}
        title="Reset all demo data?"
        description="This replaces all current tokens, counter assignments, and emergency decision logs with the original sample data."
        confirmLabel="Reset Data"
        cancelLabel="Cancel"
        destructive
        loading={resetting}
        onConfirm={() => void handleResetDemo()}
        onCancel={() => setShowResetModal(false)}
      />
    </div>
  );
};
