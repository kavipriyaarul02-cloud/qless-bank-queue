import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  PauseCircle,
  PlayCircle,
  PowerOff,
  Settings2,
  UserX,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useQueue } from '../../contexts/QueueContext';
import { StaffLayout } from '../../layouts/StaffLayout';
import { sortWaitingQueue } from '../../logic/queueEngine';
import type { Counter, CounterStatus } from '../../data/types';
import {
  CounterStatusBadge,
  EmergencyStatusBadge,
  TokenStatusBadge,
} from '../../components/StatusBadge';
import { InlineAlert } from '../../components/Toast';

export const StaffDashboardScreen: React.FC = () => {
  const { session } = useAuth();
  const { isOffline } = useNetwork();
  const {
    db,
    callNextToken,
    markTokenServing,
    completeToken,
    markTokenAbsent,
    updateCounterStatus,
    updateCounterServices,
  } = useQueue();

  const [busyCounterId, setBusyCounterId] = useState<string | null>(null);
  const [editingServicesCounterId, setEditingServicesCounterId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null);

  const branchId = session?.branchId ?? '';

  const branchCounters = useMemo(
    () => (db?.counters ?? []).filter((c) => c.branchId === branchId),
    [db, branchId]
  );

  const branchTokens = useMemo(
    () => (db?.tokens ?? []).filter((t) => t.branchId === branchId),
    [db, branchId]
  );

  const orderedWaiting = useMemo(
    () => sortWaitingQueue(branchTokens),
    [branchTokens]
  );

  const completedToday = branchTokens.filter((t) => t.status === 'completed').length;
  const openCountersCount = branchCounters.filter((c) => c.status === 'open').length;
  const pendingEmergencies = branchTokens.filter((t) => t.emergencyStatus === 'pending').length;
  const activeServed = branchTokens.filter(
    (t) => t.status === 'called' || t.status === 'serving'
  ).length;

  const serviceMap = useMemo(
    () => new Map((db?.services ?? []).map((s) => [s.id, s])),
    [db]
  );

  const runCounterAction = async (counterId: string, fn: () => Promise<void>) => {
    setBusyCounterId(counterId);
    setFeedback(null);
    try {
      await fn();
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to perform action.',
      });
    } finally {
      setBusyCounterId(null);
    }
  };

  const handleCallNext = (counter: Counter) =>
    runCounterAction(counter.id, async () => {
      if (!session) return;
      const called = await callNextToken({
        branchId,
        counterId: counter.id,
        staffId: session.userId,
      });
      if (!called) {
        setFeedback({
          kind: 'info',
          text: `No waiting tokens match ${counter.name}'s assigned services right now.`,
        });
      } else {
        setFeedback({
          kind: 'success',
          text: `Called ${called.tokenNumber} (${called.customerName}) to ${counter.name}.`,
        });
      }
    });

  const handleStatusChange = (counter: Counter, status: CounterStatus) =>
    runCounterAction(counter.id, async () => {
      await updateCounterStatus({ branchId, counterId: counter.id, status });
      setFeedback({
        kind: 'success',
        text: `${counter.name} is now ${status}. Affected wait ranges recalculated live.`,
      });
    });

  const toggleServiceOnCounter = (counter: Counter, serviceId: string) =>
    runCounterAction(counter.id, async () => {
      const has = counter.assignedServiceIds.includes(serviceId);
      const next = has
        ? counter.assignedServiceIds.filter((id) => id !== serviceId)
        : [...counter.assignedServiceIds, serviceId];
      if (next.length === 0) {
        throw new Error('At least one service must remain assigned to a counter.');
      }
      await updateCounterServices({
        branchId,
        counterId: counter.id,
        assignedServiceIds: next,
      });
      setFeedback({
        kind: 'success',
        text: `Updated services for ${counter.name}. Wait times recalculated.`,
      });
    });

  return (
    <StaffLayout>
      <div className="animate-surface-enter space-y-6">
        {/* Heading & KPIs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy">Branch Queue &amp; Counters</h1>
            <p className="text-sm text-muted mt-0.5">
              Changes sync instantaneously to customer tabs via BroadcastChannel.
            </p>
          </div>
          {pendingEmergencies > 0 && (
            <Link
              to="/staff/emergencies"
              className="touch-target rounded-btn bg-danger-container border border-danger/30 text-danger-onContainer px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 hover:bg-red-200"
            >
              <AlertTriangle className="w-4 h-4" />
              {pendingEmergencies} Pending Emergency {pendingEmergencies === 1 ? 'Request' : 'Requests'}
            </Link>
          )}
        </div>

        {feedback && (
          <InlineAlert
            kind={feedback.kind}
            text={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="card-qless p-4">
            <p className="text-xs font-semibold text-muted">Waiting in Queue</p>
            <p className="text-3xl font-bold font-mono-tabular text-primary mt-1">
              {orderedWaiting.length}
            </p>
          </div>
          <div className="card-qless p-4">
            <p className="text-xs font-semibold text-muted">Called / Serving</p>
            <p className="text-3xl font-bold font-mono-tabular text-navy mt-1">
              {activeServed}
            </p>
          </div>
          <div className="card-qless p-4">
            <p className="text-xs font-semibold text-muted">Open Counters</p>
            <p className="text-3xl font-bold font-mono-tabular text-success mt-1">
              {openCountersCount} / {branchCounters.length}
            </p>
          </div>
          <div className="card-qless p-4">
            <p className="text-xs font-semibold text-muted">Completed</p>
            <p className="text-3xl font-bold font-mono-tabular text-navy mt-1">
              {completedToday}
            </p>
          </div>
        </div>

        {openCountersCount === 0 && (
          <InlineAlert
            kind="warning"
            text='All counters are paused or closed. Customers currently see "Queue paused" until at least one counter is opened.'
          />
        )}

        {/* Counters Grid */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-navy">Counter Controls</h2>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {branchCounters.map((counter) => {
              const activeTok = branchTokens.find((t) => t.id === counter.currentTokenId);
              const busy = busyCounterId === counter.id;
              const isEditing = editingServicesCounterId === counter.id;

              return (
                <article key={counter.id} className="card-qless p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-navy">{counter.name}</h3>
                        <CounterStatusBadge status={counter.status} />
                      </div>
                      <p className="text-xs text-muted mt-0.5">Staff: {counter.staffName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingServicesCounterId(isEditing ? null : counter.id)
                      }
                      className="touch-target rounded-btn border border-borderc bg-white hover:bg-canvas px-3 py-1.5 text-xs font-semibold text-navy inline-flex items-center gap-1.5"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      {isEditing ? 'Done' : 'Services'}
                    </button>
                  </div>

                  {/* Assigned services pills or editor */}
                  {!isEditing ? (
                    <div className="flex flex-wrap gap-1.5">
                      {counter.assignedServiceIds.map((sid) => (
                        <span
                          key={sid}
                          className="rounded-full bg-surface-high text-navy px-2.5 py-1 text-[11px] font-semibold"
                        >
                          {serviceMap.get(sid)?.shortName ?? sid}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-canvas border border-borderc p-3 space-y-2">
                      <p className="text-xs font-semibold text-navy">
                        Toggle eligible services for {counter.name}:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(db?.services ?? []).map((svc) => {
                          const checked = counter.assignedServiceIds.includes(svc.id);
                          return (
                            <button
                              key={svc.id}
                              type="button"
                              disabled={busy || isOffline}
                              onClick={() => void toggleServiceOnCounter(counter, svc.id)}
                              className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold border transition-colors disabled:opacity-50 ${
                                checked
                                  ? 'bg-primary text-white border-primary'
                                  : 'bg-white text-navy border-borderc hover:bg-blue-50'
                              }`}
                            >
                              {svc.shortName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Active Token box */}
                  {activeTok ? (
                    <div className="rounded-xl border border-primary/25 bg-primary-container/35 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                            Active Token
                          </p>
                          <p className="text-2xl font-bold font-mono-tabular text-navy">
                            {activeTok.tokenNumber}
                          </p>
                          <p className="text-xs text-navy font-medium">
                            {activeTok.customerName} ·{' '}
                            {serviceMap.get(activeTok.serviceId)?.name}
                          </p>
                        </div>
                        <TokenStatusBadge status={activeTok.status} />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {activeTok.status === 'called' && (
                          <button
                            type="button"
                            disabled={busy || isOffline}
                            onClick={() =>
                              void runCounterAction(counter.id, async () => {
                                await markTokenServing({
                                  branchId,
                                  counterId: counter.id,
                                  tokenId: activeTok.id,
                                });
                                setFeedback({
                                  kind: 'success',
                                  text: `${activeTok.tokenNumber} marked as Serving.`,
                                });
                              })
                            }
                            className="touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <PlayCircle className="w-4 h-4" />
                            Start Serving
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy || isOffline}
                          onClick={() =>
                            void runCounterAction(counter.id, async () => {
                              await completeToken({
                                branchId,
                                counterId: counter.id,
                                tokenId: activeTok.id,
                              });
                              setFeedback({
                                kind: 'success',
                                text: `${activeTok.tokenNumber} marked Completed.`,
                              });
                            })
                          }
                          className="touch-target rounded-btn bg-success hover:bg-green-800 text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Completed
                        </button>
                        <button
                          type="button"
                          disabled={busy || isOffline}
                          onClick={() =>
                            void runCounterAction(counter.id, async () => {
                              await markTokenAbsent({
                                branchId,
                                counterId: counter.id,
                                tokenId: activeTok.id,
                              });
                              setFeedback({
                                kind: 'info',
                                text: `${activeTok.tokenNumber} marked Absent. Counter is free.`,
                              });
                            })
                          }
                          className="touch-target rounded-btn bg-danger hover:bg-red-800 text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <UserX className="w-4 h-4" />
                          Absent
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || isOffline || counter.status !== 'open'}
                      onClick={() => void handleCallNext(counter)}
                      className="w-full touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-4 py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                    >
                      <Megaphone className="w-4 h-4" />
                      {busy
                        ? 'Processing...'
                        : counter.status !== 'open'
                          ? `Counter ${counter.status}`
                          : 'Call Next Customer'}
                    </button>
                  )}

                  {/* Counter state buttons */}
                  <div className="pt-3 border-t border-borderc flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || isOffline || counter.status === 'open'}
                      onClick={() => void handleStatusChange(counter, 'open')}
                      className="min-h-[38px] rounded-lg border border-borderc bg-white hover:bg-success-container px-3 py-1.5 text-xs font-semibold text-navy disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <PlayCircle className="w-3.5 h-3.5 text-success" />
                      Open
                    </button>
                    <button
                      type="button"
                      disabled={busy || isOffline || counter.status === 'paused'}
                      onClick={() => void handleStatusChange(counter, 'paused')}
                      className="min-h-[38px] rounded-lg border border-borderc bg-white hover:bg-warning-container px-3 py-1.5 text-xs font-semibold text-navy disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <PauseCircle className="w-3.5 h-3.5 text-warning" />
                      Pause
                    </button>
                    <button
                      type="button"
                      disabled={busy || isOffline || counter.status === 'closed'}
                      onClick={() => void handleStatusChange(counter, 'closed')}
                      className="min-h-[38px] rounded-lg border border-borderc bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-navy disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <PowerOff className="w-3.5 h-3.5 text-muted" />
                      Close
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Live Waiting Queue */}
        <section className="card-qless overflow-hidden">
          <div className="p-5 border-b border-borderc flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-navy flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Live Waiting Queue
            </h2>
            <span className="text-xs font-semibold text-muted">
              Ordered: Approved Emergencies First, then FIFO
            </span>
          </div>

          {orderedWaiting.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              Queue is currently empty. When a customer books a token in another tab, it will appear here live!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-canvas text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Token</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Priority / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderc">
                  {orderedWaiting.map((tok, idx) => (
                    <tr key={tok.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-muted">
                        #{idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular font-bold text-navy">
                        {tok.tokenNumber}
                      </td>
                      <td className="px-4 py-3 font-medium text-navy">{tok.customerName}</td>
                      <td className="px-4 py-3 text-muted">
                        {serviceMap.get(tok.serviceId)?.name}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TokenStatusBadge status={tok.status} />
                          <EmergencyStatusBadge status={tok.emergencyStatus} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </StaffLayout>
  );
};
