import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, ShieldAlert, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useQueue } from '../../contexts/QueueContext';
import { StaffLayout } from '../../layouts/StaffLayout';
import { formatTimeShort } from '../../logic/queueEngine';
import { InlineAlert } from '../../components/Toast';

export const EmergencyManagementScreen: React.FC = () => {
  const { session } = useAuth();
  const { isOffline } = useNetwork();
  const { db, decideEmergency } = useQueue();

  const branchId = session?.branchId ?? '';
  const [notesByToken, setNotesByToken] = useState<Record<string, string>>({});
  const [busyTokenId, setBusyTokenId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const serviceMap = useMemo(
    () => new Map((db?.services ?? []).map((s) => [s.id, s])),
    [db]
  );

  const pendingTokens = useMemo(
    () =>
      (db?.tokens ?? [])
        .filter((t) => t.branchId === branchId && t.emergencyStatus === 'pending')
        .sort(
          (a, b) =>
            Date.parse(a.emergencyRequestedAt ?? a.createdAt) -
            Date.parse(b.emergencyRequestedAt ?? b.createdAt)
        ),
    [db, branchId]
  );

  const branchLogs = useMemo(
    () =>
      (db?.emergencyLogs ?? [])
        .filter((log) => log.branchId === branchId)
        .sort((a, b) => Date.parse(b.decidedAt) - Date.parse(a.decidedAt)),
    [db, branchId]
  );

  const handleDecision = async (tokenId: string, tokenNumber: string, decision: 'approved' | 'rejected') => {
    if (!session) return;
    setBusyTokenId(tokenId);
    setFeedback(null);
    try {
      await decideEmergency({
        branchId,
        tokenId,
        decision,
        staffId: session.userId,
        staffName: session.name,
        note: notesByToken[tokenId] ?? '',
      });
      setFeedback({
        kind: 'success',
        text:
          decision === 'approved'
            ? `Approved emergency priority for ${tokenNumber}. Queue order & wait ranges updated live.`
            : `Declined emergency request for ${tokenNumber}. Logged in audit history.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to record decision.',
      });
    } finally {
      setBusyTokenId(null);
    }
  };

  return (
    <StaffLayout>
      <div className="animate-surface-enter space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-danger" />
            Emergency Request Management
          </h1>
          <p className="text-sm text-muted mt-1">
            Approved requests immediately move ahead in your branch queue. Every decision is logged with timestamp and staff attribution.
          </p>
        </div>

        {feedback && (
          <InlineAlert
            kind={feedback.kind}
            text={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {/* Pending queue */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-navy">
            Pending Review ({pendingTokens.length})
          </h2>

          {pendingTokens.length === 0 ? (
            <div className="card-qless p-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
              <p className="text-sm font-semibold text-navy">All caught up</p>
              <p className="text-xs text-muted">
                No pending emergency requests for your branch right now.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingTokens.map((tok) => {
                const busy = busyTokenId === tok.id;
                return (
                  <article key={tok.id} className="card-qless p-5 space-y-4 border-l-4 border-l-warning">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xl font-bold text-navy">
                            {tok.tokenNumber}
                          </span>
                          <span className="rounded-full bg-warning-container text-warning-onContainer px-2.5 py-0.5 text-xs font-semibold inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Pending Review
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-navy mt-1">
                          {tok.customerName} · {serviceMap.get(tok.serviceId)?.name}
                        </p>
                        <p className="text-xs text-muted mt-0.5">
                          Requested at{' '}
                          <span className="font-mono-tabular">
                            {formatTimeShort(tok.emergencyRequestedAt ?? tok.createdAt)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-canvas border border-borderc p-3.5">
                      <p className="text-xs font-semibold text-muted uppercase tracking-wider">
                        Customer Reason
                      </p>
                      <p className="text-sm text-navy mt-1 leading-relaxed">
                        {tok.emergencyReason}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor={`note-${tok.id}`}
                        className="block text-xs font-semibold text-muted mb-1"
                      >
                        Decision Note (optional, visible in log)
                      </label>
                      <input
                        id={`note-${tok.id}`}
                        type="text"
                        value={notesByToken[tok.id] ?? ''}
                        onChange={(e) =>
                          setNotesByToken((prev) => ({ ...prev, [tok.id]: e.target.value }))
                        }
                        placeholder="e.g., Verified priority need at reception."
                        className="w-full min-h-[44px] rounded-btn border border-borderc bg-white px-3.5 text-sm text-navy focus:border-primary"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        disabled={busy || isOffline}
                        onClick={() => void handleDecision(tok.id, tok.tokenNumber, 'approved')}
                        className="flex-1 touch-target rounded-btn bg-success hover:bg-green-800 text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve &amp; Move Ahead
                      </button>
                      <button
                        type="button"
                        disabled={busy || isOffline}
                        onClick={() => void handleDecision(tok.id, tok.tokenNumber, 'rejected')}
                        className="flex-1 touch-target rounded-btn border border-danger/40 bg-white hover:bg-danger-container text-danger px-4 py-2.5 text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject Request
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Decision Log */}
        <section className="card-qless overflow-hidden">
          <div className="p-5 border-b border-borderc flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-navy">Decision Audit Log</h2>
          </div>

          {branchLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              No decisions logged for this branch yet.
            </div>
          ) : (
            <div className="divide-y divide-borderc">
              {branchLogs.map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular font-bold text-navy">
                        {log.tokenNumber}
                      </span>
                      <span className="text-sm font-semibold text-navy">{log.customerName}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          log.decision === 'approved'
                            ? 'bg-success-container text-success-onContainer'
                            : 'bg-danger-container text-danger-onContainer'
                        }`}
                      >
                        {log.decision === 'approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {log.decision === 'approved' ? 'Approved' : 'Rejected'}
                      </span>
                    </div>
                    <p className="text-xs text-muted">
                      {log.serviceName} · Reason: &ldquo;{log.reason}&rdquo;
                    </p>
                    <p className="text-xs text-navy">Note: {log.note}</p>
                  </div>
                  <div className="text-xs text-muted sm:text-right shrink-0">
                    <p className="font-semibold text-navy">{log.staffName}</p>
                    <p className="font-mono-tabular">{formatTimeShort(log.decidedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </StaffLayout>
  );
};
