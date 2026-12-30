import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Clock,
  ShieldCheck,
  Ticket,
  UserCog,
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { DemoDataBadge, NetworkPill } from '../../components/StatusBadge';
import { useNetwork } from '../../contexts/NetworkContext';

export const SplashScreen: React.FC = () => {
  const { isOffline, statusLabel } = useNetwork();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
        <Logo size="md" />
        <div className="flex items-center gap-2">
          <DemoDataBadge />
          <Link to="/network">
            <NetworkPill isOffline={isOffline} label={statusLabel} />
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 lg:py-12 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Hero column */}
          <div className="lg:col-span-7 space-y-6 animate-surface-enter">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-container px-3.5 py-1.5 text-xs font-semibold text-primary-onContainer">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Trusted Demo Banking Queue Experience
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-navy leading-tight">
                Book Your Token,
                <br />
                <span className="text-primary">Skip the Wait.</span>
              </h1>
              <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
                Reserve a branch counter token from your phone, see realistic wait-time ranges,
                and arrive just as your turn approaches. Works live across customer and staff tabs.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                to="/auth"
                className="touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-6 py-3.5 text-base font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                Get Started as Customer
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>
              <Link
                to="/staff/login"
                className="touch-target rounded-btn bg-white hover:bg-blue-50 text-navy border border-borderc px-6 py-3.5 text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <UserCog className="w-5 h-5 text-primary" aria-hidden="true" />
                Staff Console Login
              </Link>
            </div>

            <p className="text-xs text-muted">
              Demo only. Not affiliated with any bank. Branches and queue data are sample data.
              Never enter Aadhaar, account numbers, PINs, or UPI details.
            </p>
          </div>

          {/* Feature card stack matching Stitch splash */}
          <div className="lg:col-span-5 space-y-3.5 animate-surface-enter">
            <div className="card-qless p-5 flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy">Instant Online Tokens</h2>
                <p className="text-sm text-muted mt-0.5 leading-snug">
                  Pick your State, City, Area, bank, demo branch, and service in under a minute.
                </p>
              </div>
            </div>

            <div className="card-qless p-5 flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-success-container text-success flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy">Smart Wait-Time Ranges</h2>
                <p className="text-sm text-muted mt-0.5 leading-snug">
                  Calculated live from open eligible counters and queue load (80%–125% range, never false promises).
                </p>
              </div>
            </div>

            <div className="card-qless p-5 flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-warning-container text-warning flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy">Turn-Approaching Alerts</h2>
                <p className="text-sm text-muted mt-0.5 leading-snug">
                  Get notified in-app when 3 or fewer people are ahead, or submit an emergency request with a reason.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-borderc bg-white/70 py-4 px-4 text-center text-xs text-muted">
        QLESS Prototype · <strong className="text-navy">Demo Data</strong> · Customer &amp; Staff sessions stay isolated per tab for easy live testing.
      </footer>
    </div>
  );
};
