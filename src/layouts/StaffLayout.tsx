import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Wifi,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNetwork } from '../contexts/NetworkContext';
import { useQueue } from '../contexts/QueueContext';
import { formatTimeShort } from '../logic/queueEngine';
import { Logo } from '../components/Logo';
import { NetworkBanner } from '../components/NetworkBanner';
import { DemoDataBadge, NetworkPill } from '../components/StatusBadge';

export const StaffLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, logout } = useAuth();
  const { isOffline, statusLabel, lastUpdated } = useNetwork();
  const { db } = useQueue();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const branch = db?.branches.find((b) => b.id === session?.branchId);
  const bank = db?.banks.find((bk) => bk.id === branch?.bankId);
  const pendingEmergencyCount =
    db?.tokens.filter(
      (t) => t.branchId === session?.branchId && t.emergencyStatus === 'pending'
    ).length ?? 0;

  const links = [
    { to: '/staff', label: 'Queue & Counters', icon: LayoutDashboard, end: true },
    {
      to: '/staff/emergencies',
      label: 'Emergency Requests',
      icon: AlertTriangle,
      badge: pendingEmergencyCount,
    },
    { to: '/network', label: 'Network Status', icon: Wifi },
  ];

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  return (
    <div className="min-h-screen flex bg-canvas text-navy">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:fixed lg:inset-y-0 bg-navy text-white border-r border-navy-deep">
        <div className="p-6 border-b border-white/10">
          <Logo inverted size="md" showTagline />
          <div className="mt-4 rounded-xl bg-white/10 p-3">
            <div className="flex items-center gap-2 text-xs text-blue-100">
              <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-semibold uppercase tracking-wide">Assigned Branch</span>
            </div>
            <p className="text-sm font-bold text-white mt-1 leading-snug">
              {branch?.name ?? 'Demo Branch'}
            </p>
            <p className="text-xs text-blue-100 mt-0.5">{bank?.name ?? 'Demo Bank'}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Staff Navigation">
          {links.map(({ to, label, icon: Icon, badge, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 rounded-btn px-3.5 py-3 text-sm font-semibold min-h-[44px] transition-colors ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {label}
              </span>
              {typeof badge === 'number' && badge > 0 && (
                <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] rounded-full bg-danger text-white text-xs font-bold px-1.5">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs text-blue-100">
            <p className="font-semibold text-white">{session?.name}</p>
            <p className="font-mono-tabular opacity-80">{session?.staffCode ?? session?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full touch-target rounded-btn border border-white/20 bg-white/5 hover:bg-white/15 px-3.5 py-2.5 text-sm font-semibold text-white flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign Out
          </button>
          <p className="text-[11px] text-blue-200/80 text-center">
            Demo Data · Branch-locked view
          </p>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-navy text-white flex flex-col h-full">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <Logo inverted size="sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-lg hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-white/10 text-xs text-blue-100">
              <p className="font-semibold text-white">{branch?.name}</p>
              <p>{session?.name} · {session?.staffCode}</p>
            </div>
            <nav className="flex-1 p-4 space-y-1.5">
              {links.map(({ to, label, icon: Icon, badge, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2 rounded-btn px-3.5 py-3 text-sm font-semibold min-h-[44px] ${
                      isActive ? 'bg-primary text-white' : 'text-blue-100 hover:bg-white/10'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {label}
                  </span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] rounded-full bg-danger text-white text-xs font-bold px-1.5">
                      {badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full touch-target rounded-btn border border-white/20 px-3.5 py-2.5 text-sm font-semibold text-white flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[260px]">
        <header className="sticky top-0 z-30 bg-white border-b border-borderc">
          <div className="px-4 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open staff menu"
                className="lg:hidden touch-target rounded-btn border border-borderc flex items-center justify-center text-navy hover:bg-canvas"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link to="/staff" className="text-sm font-bold text-navy truncate">
                    {branch?.name ?? 'Staff Console'}
                  </Link>
                  <DemoDataBadge className="hidden sm:inline-flex" />
                </div>
                <p className="text-xs text-muted truncate">
                  Last updated:{' '}
                  <span className="font-mono-tabular">{formatTimeShort(lastUpdated)}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <NetworkPill
                isOffline={isOffline}
                label={statusLabel}
                onClick={() => navigate('/network')}
              />
            </div>
          </div>
        </header>

        <NetworkBanner />

        <main className="flex-1 px-4 lg:px-8 py-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
