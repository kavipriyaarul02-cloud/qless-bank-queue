import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Search, Ticket } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useQueue } from '../../contexts/QueueContext';
import { CustomerLayout } from '../../layouts/CustomerLayout';
import { findActiveCustomerToken } from '../../logic/queueEngine';
import { BookingProgress } from './BookingProgress';
import { InlineAlert } from '../../components/Toast';

export const AreaSelectScreen: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { db, draft, updateDraft } = useQueue();

  const existingLoc = db?.locations.find((l) => l.id === draft.locationId);
  const [selectedState, setSelectedState] = useState(existingLoc?.state ?? '');
  const [selectedCity, setSelectedCity] = useState(existingLoc?.city ?? '');
  const [selectedAreaId, setSelectedAreaId] = useState(existingLoc?.id ?? '');
  const [query, setQuery] = useState('');

  const activeToken = useMemo(() => {
    if (!db || !session) return undefined;
    return findActiveCustomerToken(db.tokens, session.userId);
  }, [db, session]);

  const states = useMemo(
    () => Array.from(new Set(db?.locations.map((l) => l.state) ?? [])),
    [db]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          (db?.locations ?? [])
            .filter((l) => !selectedState || l.state === selectedState)
            .map((l) => l.city)
        )
      ),
    [db, selectedState]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!db || !normalizedQuery) return [];
    const bankMap = new Map(db.banks.map((bk) => [bk.id, bk]));
    const locMap = new Map(db.locations.map((l) => [l.id, l]));
    const results: Array<{
      key: string;
      locationId: string;
      bankId?: string;
      branchId?: string;
      title: string;
      subtitle: string;
      badge?: string;
    }> = [];

    for (const loc of db.locations) {
      if (selectedState && loc.state !== selectedState) continue;
      if (selectedCity && loc.city !== selectedCity) continue;
      const matchesLoc =
        loc.area.toLowerCase().includes(normalizedQuery) ||
        loc.city.toLowerCase().includes(normalizedQuery) ||
        loc.state.toLowerCase().includes(normalizedQuery);
      if (matchesLoc) {
        results.push({
          key: `loc-${loc.id}`,
          locationId: loc.id,
          title: loc.area,
          subtitle: `${loc.city}, ${loc.state}`,
          badge: 'Area',
        });
      }
      if (results.length >= 12) break;
    }

    if (results.length < 12) {
      for (const br of db.branches) {
        const loc = locMap.get(br.locationId);
        if (!loc) continue;
        if (selectedState && loc.state !== selectedState) continue;
        if (selectedCity && loc.city !== selectedCity) continue;
        const bank = bankMap.get(br.bankId);
        const matchesBranch =
          br.name.toLowerCase().includes(normalizedQuery) ||
          br.ifscDemo.toLowerCase().includes(normalizedQuery) ||
          (bank &&
            (bank.name.toLowerCase().includes(normalizedQuery) ||
              bank.code.toLowerCase().includes(normalizedQuery)));
        if (matchesBranch) {
          results.push({
            key: `br-${br.id}`,
            locationId: loc.id,
            bankId: br.bankId,
            branchId: br.id,
            title: br.name,
            subtitle: `${bank?.name ?? ''} · ${loc.area}, ${loc.city}, ${loc.state}`,
            badge: bank?.code ?? 'Branch',
          });
        }
        if (results.length >= 12) break;
      }
    }

    return results;
  }, [db, normalizedQuery, selectedState, selectedCity]);

  const areas = useMemo(() => {
    if (!db) return [];
    const matchedLocIdsFromBranches = new Set<string>();
    if (normalizedQuery) {
      const bankMap = new Map(db.banks.map((bk) => [bk.id, bk]));
      for (const br of db.branches) {
        const bank = bankMap.get(br.bankId);
        if (
          br.name.toLowerCase().includes(normalizedQuery) ||
          br.ifscDemo.toLowerCase().includes(normalizedQuery) ||
          (bank &&
            (bank.name.toLowerCase().includes(normalizedQuery) ||
              bank.code.toLowerCase().includes(normalizedQuery)))
        ) {
          matchedLocIdsFromBranches.add(br.locationId);
        }
      }
    }

    return db.locations.filter((l) => {
      if (selectedState && l.state !== selectedState) return false;
      if (selectedCity && l.city !== selectedCity) return false;
      if (normalizedQuery) {
        return (
          l.area.toLowerCase().includes(normalizedQuery) ||
          l.city.toLowerCase().includes(normalizedQuery) ||
          l.state.toLowerCase().includes(normalizedQuery) ||
          matchedLocIdsFromBranches.has(l.id)
        );
      }
      return true;
    });
  }, [db, selectedState, selectedCity, normalizedQuery]);

  const popularAreas = useMemo(
    () => (db?.locations ?? []).filter((l) => l.popular),
    [db]
  );

  const chooseQuickArea = (locId: string) => {
    const loc = db?.locations.find((l) => l.id === locId);
    if (!loc) return;
    setSelectedState(loc.state);
    setSelectedCity(loc.city);
    setSelectedAreaId(loc.id);
    updateDraft({ locationId: loc.id, bankId: undefined, branchId: undefined, serviceId: undefined });
    navigate('/book/bank');
  };

  const handleContinue = () => {
    if (!selectedAreaId) return;
    updateDraft({
      locationId: selectedAreaId,
      bankId: undefined,
      branchId: undefined,
      serviceId: undefined,
    });
    navigate('/book/bank');
  };

  return (
    <CustomerLayout>
      <div className="animate-surface-enter space-y-5">
        <BookingProgress step={1} />

        <div>
          <h1 className="text-2xl font-bold text-navy">Select Your Area</h1>
          <p className="text-sm text-muted mt-1">
            Choose State → City → Area to see nearby sample bank branches (Demo Data).
          </p>
        </div>

        {activeToken && (
          <div className="space-y-2">
            <InlineAlert
              kind="warning"
              text={`You already have active token ${activeToken.tokenNumber}. Only one active token is allowed per customer.`}
            />
            <button
              type="button"
              onClick={() => navigate('/token')}
              className="touch-target rounded-btn bg-navy text-white px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2"
            >
              <Ticket className="w-4 h-4" />
              View Active Token {activeToken.tokenNumber}
            </button>
          </div>
        )}

        {/* Search */}
        <div className="card-qless p-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search state, city, area, bank, or branch..."
              aria-label="Search state, city, area, bank, or branch"
              className="w-full min-h-[44px] rounded-btn border border-borderc bg-canvas pl-10 pr-3.5 text-sm text-navy focus:border-primary focus:bg-white"
            />
          </div>

          {normalizedQuery && (
            <div className="rounded-xl border border-borderc bg-canvas p-2 space-y-1 max-h-64 overflow-y-auto">
              {searchMatches.length === 0 ? (
                <p className="text-xs text-muted px-2.5 py-2">
                  No matching state, city, area, bank, or branch found.
                </p>
              ) : (
                searchMatches.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      if (m.bankId && m.branchId) {
                        updateDraft({
                          locationId: m.locationId,
                          bankId: m.bankId,
                          branchId: m.branchId,
                          serviceId: undefined,
                        });
                        navigate('/book/service');
                      } else {
                        chooseQuickArea(m.locationId);
                      }
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-white flex items-center justify-between gap-2 min-h-[44px] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy truncate">{m.title}</p>
                      <p className="text-xs text-muted truncate">{m.subtitle}</p>
                    </div>
                    {m.badge && (
                      <span className="text-[10px] font-bold uppercase tracking-wide rounded-full bg-surface-high text-navy px-2 py-0.5 shrink-0">
                        {m.badge}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}

          {/* Cascading dropdowns: State -> City -> Area */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="sel-state" className="block text-xs font-semibold text-muted mb-1">
                State
              </label>
              <select
                id="sel-state"
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setSelectedCity('');
                  setSelectedAreaId('');
                }}
                className="w-full min-h-[44px] rounded-btn border border-borderc bg-white px-3 text-sm text-navy"
              >
                <option value="">All States</option>
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sel-city" className="block text-xs font-semibold text-muted mb-1">
                City
              </label>
              <select
                id="sel-city"
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  setSelectedAreaId('');
                }}
                className="w-full min-h-[44px] rounded-btn border border-borderc bg-white px-3 text-sm text-navy"
              >
                <option value="">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sel-area" className="block text-xs font-semibold text-muted mb-1">
                Area
              </label>
              <select
                id="sel-area"
                value={selectedAreaId}
                onChange={(e) => setSelectedAreaId(e.target.value)}
                className="w-full min-h-[44px] rounded-btn border border-borderc bg-white px-3 text-sm text-navy"
              >
                <option value="">Select Area</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.area} ({a.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedAreaId}
            onClick={handleContinue}
            className="w-full touch-target rounded-btn bg-primary hover:bg-primary-hover text-white px-5 py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            Continue to Bank Selection
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Popular Demo Areas */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-navy">Popular Demo Areas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {popularAreas.map((loc) => {
              const branchCount =
                db?.branches.filter((b) => b.locationId === loc.id).length ?? 0;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => chooseQuickArea(loc.id)}
                  className={`card-qless p-4 text-left hover:shadow-card-hover hover:border-primary/50 transition-all flex items-center justify-between gap-3 ${
                    selectedAreaId === loc.id ? 'border-primary ring-1 ring-primary/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-navy">{loc.area}</p>
                      <p className="text-xs text-muted mt-0.5">
                        {loc.city}, {loc.state}
                      </p>
                      <p className="text-[11px] font-semibold text-primary mt-1">
                        {branchCount} demo {branchCount === 1 ? 'branch' : 'branches'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </CustomerLayout>
  );
};
