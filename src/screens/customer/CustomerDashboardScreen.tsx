import React, { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CalendarPlus,
  Clock,
  LogOut,
  ShieldCheck,
  Ticket,
  User,
  Users,
  Wifi,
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
import { TokenStatusBadge } from '../../components/StatusBadge';
import { ServiceIcon } from '../../components/ServiceIcon';

export const CustomerDashboardScreen: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tab = params.get('tab') === 'profile' ? 'profile' : 'home';

  const { session, logout } = useAuth();
  const { isOffline, statusLabel, lastUpdated } = useNetwork();
  const { db } = useQueue();

  const myTokens = useMemo(() => {
    if (!db || !session) return [];
    return [...db.tokens]
      .filter((t) => t.customerId === session.userId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [db, session]);

  const activeToken = useMemo(() => {
    if (!db || !session) return undefined;
    return findActiveCustomerToken(db.tokens, session.userId);
  }, [db, session]);

  const activeEstimate = useMemo(() => {
    if (!db || !activeToken) return null;
    return calculateWaitForToken({
      token: activeToken,
      tokens: db.tokens,
      counters: db.counters,
      services: db.services,
    });
  }, [db, activeToken]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (tab === 'profile') {
    return (
      <CustomerLayout>
        <div className="animate-surface-enter space-y-5">
          <h1 className="text-2xl font-bold text-navy">Profile &amp; Settings</h1>

          <section className="card-qless p-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                <User className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-navy">{session?.name}</h2>
                <p className="text-sm text-muted">{session?.email}</p>
                <p className="text-xs text-muted font-mono-tabular mt-0.5">{session?.phone}</p>
              </div>
            </div>

            <div className="rounded-xl bg-canvas border border-borderc p-3.5 text-xs text-muted flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                Customer demo session stored in <strong>sessionStorage</strong> (tab-isolated).
                Zero Aadhaar, account number, PIN, or UPI data stored.
              </span>
            </div>
          </section>

          <section className="card-qless divide-y divide-borderc overflow-hidden">
            <Link
              to="/network"
              className="flex items-center justify-between p-4 hover:bg-canvas min-h-[56px]"
            >
              <div className="flex items-center gap-3">
                <Wifi className={`w-5 h-5 ${isOffline ? 'text-danger' : 'text-success'}`} />
                <div>
                  <p className="text-sm font-semibold text-navy">Network Status</p>
                  <p className="text-xs text-muted">
                    {statusLabel} · Last updated {formatTimeShort(lastUpdated)}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted" />
            </Link>

            <Link
              to="/staff/login"
              className="flex items-center justify-between p-4 hover:bg-canvas min-h-[56px]"
            >
              <div className="flex items-center gap-3">
                <Ticket className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-navy">Switch to Staff Console</p>
                  <p className="text-xs text-muted">Open in a second tab for live sync demo</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted" />
            </Link>
          </section>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full touch-target rounded-btn border border-danger/40 bg-white hover:bg-danger-container text-danger px-5 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out of Customer Account
          </button>
        </div>
      </CustomerLayout>
    );
  }

  const pastTokens = myTokens.filter((t) => t.id !== activeToken?.id);

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-6">
        {/* Greeting */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Welcome back,</p>
            <h1 className="text-2xl font-bold text-navy">{session?.name}</h1>
          </div>
          <Link
            to="/book/area"
            className="touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2"
          >
            <CalendarPlus className="w-4 h-4" />
            Book Token
          </Link>
        </div>

        {/* Active token spotlight */}
        {activeToken && activeEstimate ? (
          <section className="card-qless overflow-hidden">
            <div className="bg-navy text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-blue-200 font-semibold">
                  Active Token
                </p>
                <p className="text-3xl font-bold font-mono-tabular mt-0.5">
                  {activeToken.tokenNumber}
                </p>
              </div>
              <TokenStatusBadge status={activeToken.status} />
            </div>

            <div className="p-5 space-y-4">
              {activeToken.status === 'waiting' &&
                !activeEstimate.isPaused &&
                activeEstimate.isApproaching && (
                  <div className="rounded-xl bg-warning-container border border-warning/30 px-3.5 py-2.5 text-xs font-semibold text-warning-onContainer flex items-center gap-2">
                    <BellRing className="w-4 h-4 shrink-0" />
                    Turn approaching — {activeEstimate.peopleAhead} ahead!
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-navy">
                    {db?.services.find((s) => s.id === activeToken.serviceId)?.name}
                  </p>
                  <p className="text-xs text-muted">
                    {db?.branches.find((b) => b.id === activeToken.branchId)?.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted">Est. Wait</p>
                  <p className="text-base font-bold font-mono-tabular text-primary">
                    {activeEstimate.displayRange}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-borderc">
                <span className="text-xs text-muted inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  {activeEstimate.peopleAhead} ahead · Position{' '}
                  {activeToken.status === 'waiting' ? `#${activeEstimate.position}` : 'NOW'}
                </span>
                <Link
                  to="/token"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline min-h-[36px]"
                >
                  Track Live
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <section className="card-qless p-6 bg-gradient-to-br from-primary to-navy text-white space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                Skip the Branch Line
              </p>
              <h2 className="text-xl font-bold">Need to visit a bank branch today?</h2>
              <p className="text-sm text-blue-100">
                Reserve a token before leaving home and get a live wait-time range.
              </p>
            </div>
            <Link
              to="/book/area"
              className="touch-target inline-flex items-center justify-center gap-2 rounded-btn bg-white text-primary px-5 py-3 text-sm font-bold hover:bg-blue-50"
            >
              Book Your Token
              <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        )}

        {/* Quick services grid */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-navy">Popular Services</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(db?.services ?? []).slice(0, 4).map((svc) => (
              <Link
                key={svc.id}
                to="/book/area"
                className="card-qless p-3.5 hover:shadow-card-hover hover:border-primary/40 transition-all flex flex-col gap-2"
              >
                <div className="w-9 h-9 rounded-lg bg-primary-container text-primary flex items-center justify-center">
                  <ServiceIcon icon={svc.icon} className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-navy leading-snug">{svc.shortName}</p>
                <p className="text-[11px] text-muted inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />~{svc.avgMin}m avg
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Token history */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-navy">Recent Token History</h2>
          {pastTokens.length === 0 ? (
            <div className="card-qless p-6 text-center text-sm text-muted">
              No past tokens yet. Your completed and cancelled tokens will appear here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pastTokens.map((tok) => {
                const svc = db?.services.find((s) => s.id === tok.serviceId);
                const br = db?.branches.find((b) => b.id === tok.branchId);
                return (
                  <div
                    key={tok.id}
                    className="card-qless p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-navy">
                          {tok.tokenNumber}
                        </span>
                        <span className="text-sm font-semibold text-navy truncate">
                          {svc?.name}
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-0.5 truncate">
                        {br?.name} · {formatTimeShort(tok.updatedAt)}
                      </p>
                    </div>
                    <TokenStatusBadge status={tok.status} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </CustomerLayout>
  );
};
