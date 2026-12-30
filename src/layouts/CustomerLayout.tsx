import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, Home, Ticket, User } from 'lucide-react';
import { useNetwork } from '../contexts/NetworkContext';
import { formatTimeShort } from '../logic/queueEngine';
import { Logo } from '../components/Logo';
import { NetworkBanner } from '../components/NetworkBanner';
import { DemoDataBadge, NetworkPill } from '../components/StatusBadge';

interface CustomerLayoutProps {
  title?: string;
  children: React.ReactNode;
  hideBottomNav?: boolean;
}

export const CustomerLayout: React.FC<CustomerLayoutProps> = ({
  children,
  hideBottomNav = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isOffline, statusLabel, lastUpdated } = useNetwork();
  const isProfileTab = location.pathname === '/dashboard' && location.search.includes('tab=profile');

  const navItems = [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/book/area', label: 'Book', icon: CalendarPlus },
    { to: '/token', label: 'My Token', icon: Ticket },
    { to: '/dashboard?tab=profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <header className="sticky top-0 z-30 bg-white border-b border-borderc">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link to="/dashboard" className="focus-visible:rounded-lg">
            <Logo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <DemoDataBadge className="hidden sm:inline-flex" />
            <NetworkPill
              isOffline={isOffline}
              label={statusLabel}
              onClick={() => navigate('/network')}
            />
          </div>
        </div>
        <div className="bg-canvas/80 border-t border-borderc/60 px-4 py-1 text-[11px] text-muted">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 sm:hidden">
              <strong className="text-navy">Demo Data</strong> · Not affiliated with any bank
            </span>
            <span className="hidden sm:inline">
              Demo only. Not affiliated with any bank · Never enter Aadhaar, account numbers, PINs, or UPI details
            </span>
            <span className="font-mono-tabular shrink-0">
              Updated {formatTimeShort(lastUpdated)}
            </span>
          </div>
        </div>
      </header>

      <NetworkBanner />

      <main
        className={`flex-1 w-full max-w-3xl mx-auto px-4 py-6 ${
          hideBottomNav ? 'pb-10' : 'pb-28'
        }`}
      >
        {children}
      </main>

      {!hideBottomNav && (
        <nav
          aria-label="Customer Navigation"
          className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-borderc shadow-nav"
        >
          <div className="max-w-3xl mx-auto grid grid-cols-4 h-16">
            {navItems.map(({ to, label, icon: Icon }) => {
              const isBookRoute = location.pathname.startsWith('/book');
              return (
                <NavLink
                  key={label}
                  to={to}
                  className={({ isActive }) => {
                    const active =
                      label === 'Profile'
                        ? isProfileTab
                        : label === 'Home'
                          ? location.pathname === '/dashboard' && !isProfileTab
                          : label === 'Book'
                            ? isBookRoute
                            : isActive;
                    return `flex flex-col items-center justify-center gap-1 text-xs font-semibold min-h-[44px] transition-colors ${
                      active ? 'text-primary' : 'text-muted hover:text-navy'
                    }`;
                  }}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
