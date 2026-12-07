'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Send, Users } from 'lucide-react';
import { describeError } from '@/lib/api';
import { displayGroup, rankDonors } from '@/lib/format';
import { useAlerted, useBanks, useDonors } from '@/lib/hooks';
import type { DonorStatus } from '@/lib/types';
import { useApp } from '../AppProviders';
import { BankList } from '../BankList';
import { DispatchDialog } from '../DispatchDialog';
import { DonorRow } from '../DonorList';
import { BloodGroupPicker, CityPicker } from '../Pickers';
import { EmptyState, Notice, PageHeader, SectionHeading, Skeleton } from '../ui';

const STATUS_ORDER: Record<DonorStatus, number> = { available: 0, recently_donated: 1, unavailable: 2 };

export function NearbyScreen() {
  const { prefs, setPrefs, locations, status, online } = useApp();
  const [city, setCity] = useState(prefs.city);
  const [group, setGroup] = useState<string>(prefs.bloodGroup ?? 'ALL');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const { alerted, markAlerted } = useAlerted();

  useEffect(() => { setCity(prefs.city); }, [prefs.city]);
  useEffect(() => { setSelected(new Set()); }, [city, group]);

  const banks = useBanks(city);
  const donors = useDonors(city, group);

  const list = useMemo(() => {
    const all = donors.data?.donors ?? [];
    const ranked = rankDonors(all).sort((a, b) => STATUS_ORDER[a.availability_status] - STATUS_ORDER[b.availability_status]);
    return availableOnly ? ranked.filter(d => d.availability_status === 'available') : ranked;
  }, [donors.data, availableOnly]);

  const availableCount = (donors.data?.donors ?? []).filter(d => d.availability_status === 'available').length;
  const canAlert = group !== 'ALL';
  const chosen = list.filter(d => selected.has(d.donor_id));
  const toggle = (id: string) => setSelected(prev => {
    const n = new Set(prev);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  return (
    <div>
      <PageHeader title="Nearby banks and donors" lead="For coordinators: see every blood bank and registered donor around a city, and alert eligible donors." />

      <div className="card p-4 md:p-5 grid gap-5 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] mb-8">
        <CityPicker value={city} onChange={c => { setCity(c); setPrefs({ city: c }); }} locations={locations} />
        <BloodGroupPicker legend="Blood group" value={group} onChange={v => setGroup(v ?? 'ALL')} allowAll />
      </div>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-10 items-start">
        <section aria-labelledby="nb-banks">
          <SectionHeading id="nb-banks" title="Blood banks" meta={banks.data ? `${banks.data.count} within ${banks.data.radius_km} km of ${city}` : undefined} />
          <BankList city={city} resource={banks} bloodGroup={canAlert ? group : null} />
        </section>

        <section aria-labelledby="nb-donors">
          <SectionHeading
            id="nb-donors"
            title="Registered donors"
            meta={donors.data ? `${availableCount} available of ${donors.data.count}${canAlert ? ` · ${displayGroup(group)}` : ''}` : undefined}
          >
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-ink-2 min-h-[44px] cursor-pointer">
                <input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} className="h-5 w-5 accent-[var(--blood-fill)]" />
                Available only
              </label>
              <button type="button" onClick={donors.reload} className="btn-ghost px-2" aria-label="Refresh donors">
                <RefreshCw className={`h-4 w-4 ${donors.loading ? 'animate-spin' : ''}`} aria-hidden />
              </button>
            </div>
          </SectionHeading>

          {!canAlert && availableCount > 0 && (
            <Notice tone="info" className="mb-3">Choose a blood group above to select and alert donors. We only match exact groups.</Notice>
          )}

          {donors.loading && !donors.data && (
            <div role="status" aria-busy="true" aria-label="Loading donors" className="space-y-2"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
          )}
          {donors.error != null && !donors.data && (
            <Notice tone="error" title="Couldn't load donors" action={<button type="button" className="btn-secondary" onClick={donors.reload}>Try again</button>}>
              {describeError(donors.error)}
            </Notice>
          )}
          {donors.data && list.length === 0 && (
            <EmptyState icon={Users} title={availableOnly ? 'No available donors match' : 'No registered donors here'}>
              {availableOnly ? 'Turn off "Available only" to see paused donors.' : `There are no ${canAlert ? displayGroup(group) + ' ' : ''}donors registered around ${city} in this prototype.`}
            </EmptyState>
          )}
          {list.length > 0 && (
            <ul className="space-y-2">
              {list.map(d => (
                <DonorRow
                  key={d.donor_id}
                  donor={d}
                  selectable={canAlert}
                  selected={selected.has(d.donor_id)}
                  onToggle={toggle}
                  alertedAt={alerted[d.donor_id]}
                  showTestTag={status?.donor_data === 'test_data'}
                />
              ))}
            </ul>
          )}

          {canAlert && availableCount > 0 && (
            <div className={`${chosen.length ? 'sticky bottom-[76px] lg:bottom-4' : ''} z-30 mt-4`}>
              <div className="card shadow-raised p-3 flex flex-wrap items-center gap-3">
                <p className="text-sm text-ink-2 flex-1 min-w-[10rem]">{chosen.length ? `${chosen.length} selected` : 'Select available donors to alert'}</p>
                <button type="button" className="btn-primary" disabled={!chosen.length || !online} onClick={() => setDialogOpen(true)}>
                  <Send className="h-4 w-4" aria-hidden /> Review alert
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {canAlert && (
        <DispatchDialog
          open={dialogOpen}
          donors={chosen}
          banks={banks.data?.banks ?? []}
          bloodGroup={group}
          city={city}
          onClose={() => setDialogOpen(false)}
          onSent={ids => {
            markAlerted(ids);
            setSelected(new Set());
          }}
        />
      )}
    </div>
  );
}
