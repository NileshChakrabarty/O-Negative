'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { EyeOff, HeartHandshake, Lock, ShieldCheck } from 'lucide-react';
import { api, describeError } from '@/lib/api';
import { DONOR_STATUS, displayGroup, donorLabel, timeAgo } from '@/lib/format';
import { useDonors } from '@/lib/hooks';
import type { Donor, DonorStatus } from '@/lib/types';
import { useApp } from '../AppProviders';
import { DonorRow } from '../DonorList';
import { CityPicker, SelectField } from '../Pickers';
import { EmptyState, Notice, PageHeader, Skeleton, StatusPill } from '../ui';

type Settable = Extract<DonorStatus, 'available' | 'unavailable'>;

export function DonorScreen() {
  const { prefs, locations, toast, online } = useApp();
  const [city, setCity] = useState(prefs.city);
  const [donorId, setDonorId] = useState<string>('');
  const [saving, setSaving] = useState<Settable | null>(null);
  const [confirmGap, setConfirmGap] = useState(false);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [override, setOverride] = useState<Record<string, Partial<Donor>>>({});

  useEffect(() => { setCity(prefs.city); }, [prefs.city]);
  const donors = useDonors(city, null);
  const list = useMemo(() => donors.data?.donors ?? [], [donors.data]);

  useEffect(() => {
    if (list.length && !list.some(d => d.donor_id === donorId)) setDonorId(list[0].donor_id);
    if (!list.length) setDonorId('');
  }, [list, donorId]);
  useEffect(() => { setConfirmGap(false); setSaveError(null); }, [donorId]);

  const base = list.find(d => d.donor_id === donorId);
  const me: Donor | undefined = base ? { ...base, ...override[base.donor_id] } : undefined;
  const status = me ? DONOR_STATUS[me.availability_status] : null;

  async function save(next: Settable) {
    if (!me) return;
    if (next === 'available' && me.availability_status === 'recently_donated' && !confirmGap) {
      setConfirmGap(true);
      return;
    }
    setSaving(next);
    setSaveError(null);
    try {
      const res = await api.setDonorStatus(me.donor_id, next);
      setOverride(o => ({ ...o, [me.donor_id]: { availability_status: res.new_status, last_status_update: new Date().toISOString() } }));
      setConfirmGap(false);
      toast(next === 'available' ? 'You can now be contacted for urgent requests.' : "Paused. You won't be contacted.");
    } catch (e) {
      setSaveError(e);
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Your availability"
        lead="Choose when you can be contacted. You'll only be alerted for your blood group near you, and your number is never shown to anyone."
      />

      <Notice tone="wait" className="mb-6" title="Prototype: sign-in isn't built yet">
        Pick the test donor you want to act as. In the full product you&apos;d sign in and could only change your own status.
      </Notice>

      <div className="grid gap-4 sm:grid-cols-2 mb-6">
        <CityPicker value={city} onChange={setCity} locations={locations} />
        <SelectField
          label="Act as"
          value={donorId}
          onChange={setDonorId}
          disabled={!list.length}
          options={list.map(d => ({ value: d.donor_id, label: `${donorLabel(d.donor_id)} (${displayGroup(d.blood_group)})` }))}
        />
      </div>

      {donors.loading && !donors.data && <Skeleton className="h-56" />}
      {donors.error != null && !donors.data && (
        <Notice tone="error" title="Couldn't load donor records" action={<button type="button" className="btn-secondary" onClick={donors.reload}>Try again</button>}>
          {describeError(donors.error)}
        </Notice>
      )}
      {donors.data && !list.length && (
        <EmptyState icon={HeartHandshake} title={`No test donors registered in ${city}`}>Try Sonipat or Panipat.</EmptyState>
      )}

      {me && status && (
        <section aria-labelledby="status-title" className="card p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="status-title" className="text-lg font-bold">Can we contact you?</h2>
            <span className="text-sm text-ink-3">Now: <StatusPill tone={status.tone}>{status.label}</StatusPill></span>
          </div>
          <p className="text-sm text-ink-3 mt-1">Last changed {timeAgo(me.last_status_update)}</p>

          <div role="group" aria-label="Set availability" className="grid gap-3 sm:grid-cols-2 mt-4">
            {([
              { value: 'available' as const, title: 'Yes, I can help', body: 'You may get an alert when someone near you needs your group.' },
              { value: 'unavailable' as const, title: 'Not right now', body: "Pause all alerts. Nobody can contact you until you switch back." },
            ]).map(opt => {
              const current = me.availability_status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={current}
                  disabled={saving !== null || !online}
                  onClick={() => !current && save(opt.value)}
                  className={`text-left rounded-card border-2 p-4 min-h-[96px] transition-colors duration-fast disabled:cursor-not-allowed ${
                    current
                      ? opt.value === 'available' ? 'border-safe bg-safe-wash' : 'border-ink-2 bg-sunken'
                      : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{opt.title}</span>
                    {current && <span className="text-xs font-bold text-ink-2">Selected</span>}
                    {saving === opt.value && <span className="text-xs font-bold text-ink-3">Saving…</span>}
                  </span>
                  <span className="block text-sm text-ink-2 mt-1">{opt.body}</span>
                </button>
              );
            })}
          </div>

          {me.availability_status === 'recently_donated' && !confirmGap && (
            <Notice tone="wait" className="mt-4" title="Records show a recent donation">
              Whole-blood donors need at least 12 weeks (3 months) between donations. You&apos;re paused until then.
            </Notice>
          )}
          {confirmGap && (
            <Notice
              tone="wait"
              className="mt-4"
              title="Has it been at least 12 weeks since you last gave whole blood?"
              action={
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary" onClick={() => save('available')} disabled={saving !== null}>Yes, 12 weeks have passed</button>
                  <button type="button" className="btn-secondary" onClick={() => setConfirmGap(false)}>No, keep me paused</button>
                </div>
              }
            >
              Donating sooner isn&apos;t safe for you. The blood bank checks this again before you donate.
            </Notice>
          )}
          {saveError != null && (
            <Notice tone="error" className="mt-4" title="Your status wasn't changed">{describeError(saveError)}</Notice>
          )}
        </section>
      )}

      {me && (
        <section aria-labelledby="privacy-title" className="mt-8">
          <h2 id="privacy-title" className="text-lg font-bold flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-safe" aria-hidden />What others can see</h2>
          <p className="text-sm text-ink-2 mt-1 mb-3">This is exactly how coordinators see you:</p>
          <ul><DonorRow donor={me} /></ul>
          <div className="grid gap-3 sm:grid-cols-2 mt-4">
            <div className="rounded-card bg-sunken p-4">
              <p className="font-bold text-sm flex items-center gap-2"><EyeOff className="h-4 w-4" aria-hidden />Never shown</p>
              <p className="text-sm text-ink-2 mt-1">Your name, phone number and exact address. Alerts reach you through the system; requesters never get your number.</p>
            </div>
            <div className="rounded-card bg-sunken p-4">
              <p className="font-bold text-sm flex items-center gap-2"><Lock className="h-4 w-4" aria-hidden />How we store your number</p>
              <p className="text-sm text-ink-2 mt-1">As a SHA-256 hash, never as plain text. The log shows only the last 4 digits so you can recognise your own alerts.</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
