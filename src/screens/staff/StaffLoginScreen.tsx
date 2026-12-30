import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { Logo } from '../../components/Logo';
import { DemoDataBadge } from '../../components/StatusBadge';
import { InlineAlert } from '../../components/Toast';
import { NetworkBanner } from '../../components/NetworkBanner';

export const StaffLoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const { loginStaff } = useAuth();
  const { isOffline } = useNetwork();

  const [identifier, setIdentifier] = useState('staff.bnb@demo.qless');
  const [password, setPassword] = useState('staff1234');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginStaff(identifier, password);
      navigate('/staff');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Staff login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy text-white flex flex-col">
      <header className="border-b border-white/10">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="touch-target rounded-btn border border-white/20 flex items-center justify-center text-white hover:bg-white/10"
            aria-label="Back to welcome"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Logo inverted size="sm" />
          <DemoDataBadge />
        </div>
      </header>
      <NetworkBanner />

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-10 flex items-center">
        <div className="w-full rounded-2xl bg-white text-navy p-6 sm:p-8 shadow-xl border border-borderc animate-surface-enter">
          <div className="inline-flex items-center gap-2 rounded-full bg-navy-container px-3 py-1 text-xs font-semibold text-navy">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            Branch-Restricted Staff Portal
          </div>

          <h1 className="text-2xl font-bold text-navy mt-3">Staff Console Sign In</h1>
          <p className="text-sm text-muted mt-1">
            Each staff account is strictly scoped to its assigned branch queue and counters.
          </p>

          {error && (
            <div className="mt-4">
              <InlineAlert kind="error" text={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <div>
              <label htmlFor="staff-id" className="block text-sm font-semibold text-navy mb-1.5">
                Staff Email or Employee Code
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="staff-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="staff.bnb@demo.qless"
                  className="w-full min-h-[44px] rounded-btn border border-borderc bg-white pl-10 pr-3.5 text-sm text-navy focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-pw" className="block text-sm font-semibold text-navy mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="staff-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] rounded-btn border border-borderc bg-white pl-10 pr-3.5 text-sm text-navy focus:border-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isOffline}
              className="w-full touch-target rounded-btn bg-navy hover:bg-navy-deep text-white px-5 py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Verifying...' : 'Enter Branch Console'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-borderc space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              Demo Staff Accounts
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIdentifier('staff.tnagar@demo.qless');
                  setPassword('staff1234');
                }}
                className="touch-target rounded-btn border border-borderc bg-canvas hover:bg-blue-50 px-3.5 py-2.5 text-left text-xs"
              >
                <span className="font-bold text-navy block">
                  Karthik Subramanian — State Bank of India (Chennai, T. Nagar)
                </span>
                <span className="text-muted font-mono-tabular">
                  staff.tnagar@demo.qless · staff1234
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('staff.bnb@demo.qless');
                  setPassword('staff1234');
                }}
                className="touch-target rounded-btn border border-borderc bg-canvas hover:bg-blue-50 px-3.5 py-2.5 text-left text-xs"
              >
                <span className="font-bold text-navy block">
                  Priya Nair — State Bank of India (Andheri West)
                </span>
                <span className="text-muted font-mono-tabular">
                  staff.bnb@demo.qless · staff1234
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('staff.stb@demo.qless');
                  setPassword('staff1234');
                }}
                className="touch-target rounded-btn border border-borderc bg-canvas hover:bg-blue-50 px-3.5 py-2.5 text-left text-xs"
              >
                <span className="font-bold text-navy block">
                  Vikram Deshmukh — Indian Bank (Bandra East)
                </span>
                <span className="text-muted font-mono-tabular">
                  staff.stb@demo.qless · staff1234
                </span>
              </button>
            </div>
            <p className="text-xs text-muted text-center pt-1">
              Customer view?{' '}
              <Link to="/auth" className="text-primary font-semibold hover:underline">
                Go to Customer Login
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
