'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Pencil, Search, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { composeBloodRequest, displayGroup, rankDonors } from '@/lib/format';
import { useAlerted, useBanks, useDonors } from '@/lib/hooks';
import type { Donor, QueryResponse } from '@/lib/types';
import { useApp } from '../AppProviders';
import { AssessmentCard } from '../AssessmentCard';
import { BankList } from '../BankList';
import { DispatchDialog } from '../DispatchDialog';
import { DonorRow, NoDonors } from '../DonorList';
import { BloodGroupPicker, CityPicker } from '../Pickers';
import { BloodTag, Notice, PageHeader, SectionHeading, Skeleton } from '../ui';

interface Submitted { group: string | null; city: string; details: string }

export function NeedBloodScreen() {
  const { prefs, setPrefs, locations, status, online } = useApp();

  // undefined = not chosen yet; null = "Not sure"
  const [group, setGroup] = useState<string | null | undefined>(undefined);
  const [city, setCity] = useState(prefs.city);
  const [details, setDetails] = useState('');
  const [groupError, setGroupError] = useState<string | undefined>();
  const [submitted, setSubmitted] = useState<Submitted | null>(null);

  const [result, setResult] = useState<QueryResponse | null>(null);
  const [querying, setQuerying] = useState(false);
  const [queryError, setQueryError] = useState<unknown>(null);
  const queryAbort = useRef<AbortController | null>(null);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const { alerted, markAlerted } = useAlerted();

  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const formStart = useRef<HTMLDivElement>(null);

  // Restore the saved preferences once they load from storage.
  useEffect(() => {
    setCity(prefs.city);
    if (prefs.bloodGroup) setGroup(g => (g === undefined ? prefs.bloodGroup : g));
  }, [prefs.city, prefs.bloodGroup]);

  const activeCity = submitted?.city ?? city;
  const banks = useBanks(activeCity);
  const donors = useDonors(submitted?.group ? submitted.city : null, submitted?.group ?? null);

  const runQuery = useCallback((s: Submitted) => {
    queryAbort.current?.abort();
    if (!s.group) { setResult(null); setQuerying(false); return; }
    const controller = new AbortController();
    queryAbort.current = controller;
    setQuerying(true);
    setQueryError(null);
    setResult(null);
    api.query({ query: composeBloodRequest(s.group, s.city, s.details), location: s.city, blood_group: s.group, user_type: 'patient' }, controller.signal)
      .then(r => { if (!controller.signal.aborted) setResult(r); })
      .catch(e => { if (!controller.signal.aborted) setQueryError(e); })
      .finally(() => { if (!controller.signal.aborted) setQuerying(false); });
  }, []);

  useEffect(() => () => queryAbort.current?.abort(), []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (group === undefined) {
      setGroupError("Choose the patient's blood group, or “Not sure”.");
      formStart.current?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }
    setGroupError(undefined);
    const s = { group, city, details: details.trim() };
    setPrefs({ city, bloodGroup: group });
    setSubmitted(s);
    setSelected(new Set());
    runQuery(s);
    requestAnimationFrame(() => {
      resultsHeading.current?.focus();
      resultsHeading.current?.scrollIntoView({ block: 'start' });
    });
  }

  function editRequest() {
    queryAbort.current?.abort();
    setQuerying(false);
    setSubmitted(null);
    requestAnimationFrame(() => formStart.current?.querySelector<HTMLInputElement>('input')?.focus());
  }

  const allDonors: Donor[] = donors.data?.donors ?? [];
  const available = rankDonors(allDonors.filter(d => d.availability_status === 'available'));
  const unavailableCount = allDonors.length - available.length;
  const chosen = available.filter(d => selected.has(d.donor_id));
  const toggle = (id: string) => setSelected(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  // ─── Form ───────────────────────────────────────────
  if (!submitted) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        <div>
          <PageHeader
            title="Find blood now"
            lead="Tell us the blood group and city. You'll get blood bank numbers to call straight away, donors who may be able to help, and guidance on what to do next."
          />
          <form onSubmit={onSubmit} noValidate className="card p-4 md:p-6 space-y-6">
            <div ref={formStart}>
              <BloodGroupPicker
                legend="Patient's blood group"
                hint="Check the hospital paperwork or ask the ward. If you don't know, choose Not sure."
                value={group === undefined ? '__unset' : group}
                onChange={v => { setGroup(v); setGroupError(undefined); }}
                allowUnknown
                error={groupError}
              />
            </div>
            <CityPicker value={city} onChange={setCity} locations={locations} label="City" />
            <div>
              <label htmlFor="details" className="field-label">Anything else? <span className="font-normal text-ink-3">(optional)</span></label>
              <textarea
                id="details"
                value={details}
                onChange={e => setDetails(e.target.value)}
                rows={3}
                maxLength={600}
                placeholder="Hospital, units needed, how soon. E.g. 2 units for surgery at Civil Hospital tomorrow 9am"
                className="field py-3 resize-y"
              />
              <p className="text-xs text-ink-3 mt-1">Don&apos;t include names or phone numbers. We never need them.</p>
            </div>
            <button type="submit" className="btn-primary w-full text-base min-h-[52px]" disabled={!online}>
              <Search className="h-5 w-5" aria-hidden />
              Find blood
            </button>
            {!online && <p className="text-sm text-ink-3 -mt-3">Searching needs a connection. Saved blood bank numbers are below.</p>}
          </form>
        </div>

        <aside aria-labelledby="quick-call" className="lg:pt-24">
          <SectionHeading id="quick-call" title={`Call a blood bank near ${city}`} meta="No need to wait for the search." />
          <BankList city={city} resource={banks} limit={2} />
        </aside>
      </div>
    );
  }

  // ─── Results ────────────────────────────────────────
  const g = submitted.group;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {g ? <BloodTag group={g} size="lg" /> : <span className="h-14 px-3 inline-flex items-center rounded-control bg-sunken font-bold text-ink-2">Group unknown</span>}
        <div className="min-w-0 flex-1">
          <h1 ref={resultsHeading} tabIndex={-1} className="text-xl md:text-2xl font-bold text-ink focus:outline-none">
            Finding blood in {submitted.city}
          </h1>
          {submitted.details && <p className="text-sm text-ink-2 truncate">&ldquo;{submitted.details}&rdquo;</p>}
        </div>
        <button type="button" onClick={editRequest} className="btn-secondary">
          <Pencil className="h-4 w-4" aria-hidden /> Change
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10 items-start">
        <div className="space-y-10 min-w-0">
          <section aria-labelledby="banks-title">
            <SectionHeading id="banks-title" title="1. Call a blood bank now" meta="Fastest option. Ask if they have units, and about replacement donors.">
              <Link href="/nearby" className="text-sm font-bold text-info underline underline-offset-2 min-h-[44px] inline-flex items-center">All banks</Link>
            </SectionHeading>
            <BankList city={submitted.city} resource={banks} limit={3} bloodGroup={g} />
          </section>

          <section aria-labelledby="donors-title">
            <SectionHeading
              id="donors-title"
              title="2. Donors who may help"
              meta={g ? 'Ordered by how reliably each donor has replied before. Names and numbers are never shown.' : undefined}
            />
            {!g && (
              <Notice tone="info" title="We need the blood group to match donors">
                The hospital tests the patient&apos;s blood before any transfusion, so ask the ward or the blood bank for the
                group. In emergencies hospitals may give O&minus; red cells until it&apos;s known.
              </Notice>
            )}
            {g && donors.loading && !donors.data && (
              <div role="status" aria-busy="true" aria-label="Loading donors" className="space-y-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
            )}
            {g && donors.error != null && !donors.data && (
              <Notice tone="error" title="Couldn't load donors" action={<button type="button" className="btn-secondary" onClick={donors.reload}>Try again</button>}>
                Blood banks above are still your fastest option.
              </Notice>
            )}
            {g && donors.data && available.length === 0 && <NoDonors group={displayGroup(g)} city={submitted.city} />}
            {g && available.length > 0 && (
              <>
                <ul className="space-y-2">
                  {available.map((d, i) => (
                    <DonorRow
                      key={d.donor_id}
                      donor={d}
                      rank={i + 1}
                      selectable
                      selected={selected.has(d.donor_id)}
                      onToggle={toggle}
                      alertedAt={alerted[d.donor_id]}
                      showTestTag={status?.donor_data === 'test_data'}
                      showGroup={false}
                    />
                  ))}
                </ul>
                {unavailableCount > 0 && (
                  <p className="text-sm text-ink-3 mt-2">
                    {unavailableCount} more registered {displayGroup(g)} donor{unavailableCount > 1 ? 's are' : ' is'} not available right now (recently donated or paused).
                  </p>
                )}
                <div className={`${chosen.length ? 'sticky bottom-[76px] lg:bottom-4' : ''} z-30 mt-4`}>
                  <div className="card shadow-raised p-3 flex flex-wrap items-center gap-3">
                    <p className="text-sm text-ink-2 flex-1 min-w-[10rem]">
                      {chosen.length ? `${chosen.length} donor${chosen.length > 1 ? 's' : ''} selected` : 'Select donors to alert'}
                    </p>
                    <button type="button" className="btn-primary" disabled={!chosen.length || !online} onClick={() => setDialogOpen(true)}>
                      <Send className="h-4 w-4" aria-hidden /> Review alert
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="lg:sticky lg:top-20 min-w-0">
          {g ? (
            <AssessmentCard title="What to do next" loading={querying} error={queryError} result={result} onRetry={() => runQuery(submitted)} />
          ) : (
            <section className="card p-4" aria-labelledby="unknown-title">
              <h2 id="unknown-title" className="text-lg font-bold">What to do next</h2>
              <ol className="mt-3 space-y-2 text-base text-ink-2 list-decimal pl-5">
                <li>Ask the ward or blood bank for the patient&apos;s blood group.</li>
                <li>Call the nearest blood bank and tell them what the doctor has asked for.</li>
                <li>Come back and search again with the group to see matching donors.</li>
              </ol>
              <button type="button" onClick={editRequest} className="btn-secondary mt-4 w-full">
                I have the blood group <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </section>
          )}
        </div>
      </div>

      {g && (
        <DispatchDialog
          open={dialogOpen}
          donors={chosen}
          banks={banks.data?.banks ?? []}
          bloodGroup={g}
          city={submitted.city}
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
