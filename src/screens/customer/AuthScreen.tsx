import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { Logo } from '../../components/Logo';
import { DemoDataBadge } from '../../components/StatusBadge';
import { InlineAlert } from '../../components/Toast';
import { NetworkBanner } from '../../components/NetworkBanner';

export const AuthScreen: React.FC = () => {
  const navigate = useNavigate();
  const { loginCustomer, registerCustomer } = useAuth();
  const { isOffline } = useNetwork();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('asha@demo.qless');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('demo1234');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginCustomer(email, password);
      } else {
        await registerCustomer({ name, email, phone, password });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('demo1234');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-white border-b border-borderc">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="touch-target rounded-btn border border-borderc flex items-center justify-center text-navy hover:bg-canvas"
            aria-label="Back to welcome"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Logo size="sm" />
          <DemoDataBadge />
        </div>
      </header>
      <NetworkBanner />

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-8 animate-surface-enter">
        <div className="card-qless p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-navy">
            {mode === 'login' ? 'Customer Sign In' : 'Create Demo Account'}
          </h1>
          <p className="text-sm text-muted mt-1">
            {mode === 'login'
              ? 'Sign in to book and track your bank queue token.'
              : 'Register with basic details only. Never enter Aadhaar, account numbers, PINs, or UPI IDs.'}
          </p>

          {/* Segmented toggle */}
          <div className="grid grid-cols-2 gap-1 bg-canvas p-1 rounded-xl border border-borderc mt-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-primary shadow-sm border border-borderc'
                  : 'text-muted hover:text-navy'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setEmail('');
                setPassword('');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-primary shadow-sm border border-borderc'
                  : 'text-muted hover:text-navy'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mt-4">
              <InlineAlert kind="error" text={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="cust-name" className="block text-sm font-semibold text-navy mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Meera Sharma"
                    className="w-full min-h-[44px] rounded-btn border border-borderc bg-white pl-10 pr-3.5 text-sm text-navy focus:border-primary"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="cust-email" className="block text-sm font-semibold text-navy mb-1.5">
                {mode === 'login' ? 'Email or Mobile Number' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cust-email"
                  type={mode === 'register' ? 'email' : 'text'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="asha@demo.qless"
                  className="w-full min-h-[44px] rounded-btn border border-borderc bg-white pl-10 pr-3.5 text-sm text-navy focus:border-primary"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="cust-phone" className="block text-sm font-semibold text-navy mb-1.5">
                  Mobile Number (10 digits)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full min-h-[44px] rounded-btn border border-borderc bg-white pl-10 pr-3.5 text-sm text-navy focus:border-primary"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="cust-pw" className="block text-sm font-semibold text-navy mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cust-pw"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] rounded-btn border border-borderc bg-white pl-10 pr-3.5 text-sm text-navy focus:border-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isOffline}
              className="w-full touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-5 py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to QLESS'
                  : 'Create Account & Continue'}
            </button>
          </form>

          {/* Privacy note */}
          <div className="mt-5 rounded-xl bg-canvas border border-borderc px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-muted">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Privacy-first demo: session stays in this tab only (<strong>sessionStorage</strong>). We never ask for
              Aadhaar, account numbers, PINs, or UPI credentials.
            </span>
          </div>

          {/* Demo shortcuts */}
          <div className="mt-6 pt-5 border-t border-borderc space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              Quick Demo Logins
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('asha@demo.qless')}
                className="touch-target rounded-btn border border-borderc bg-white hover:bg-blue-50 px-3 py-2 text-left text-xs"
              >
                <span className="font-bold text-navy block">Asha Mehta</span>
                <span className="text-muted font-mono-tabular">asha@demo.qless</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('rohan@demo.qless')}
                className="touch-target rounded-btn border border-borderc bg-white hover:bg-blue-50 px-3 py-2 text-left text-xs"
              >
                <span className="font-bold text-navy block">Rohan Kulkarni</span>
                <span className="text-muted font-mono-tabular">rohan@demo.qless</span>
              </button>
            </div>
            <p className="text-xs text-muted text-center pt-1">
              Are you branch staff?{' '}
              <Link to="/staff/login" className="text-primary font-semibold hover:underline">
                Go to Staff Login
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
