'use client';

import React from 'react';
import { Building2, MapPin, Phone, RefreshCw } from 'lucide-react';
import { describeError } from '@/lib/api';
import { bankSourceText, distanceMethodText, distanceText, formatTime, telHref } from '@/lib/format';
import type { Bank, BanksResponse } from '@/lib/types';
import { EmptyState, Notice, Provenance, Skeleton } from './ui';

export function BankCard({ bank, primary = false, beyondRadius = false }: { bank: Bank; primary?: boolean; beyondRadius?: boolean }) {
  const method = distanceMethodText(bank.distance_method);
  return (
    <li className={`card p-4 ${primary ? 'border-blood' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {primary && <p className="eyebrow text-blood mb-1">Nearest</p>}
          <h3 className="text-base font-bold text-ink">{bank.bank_name}</h3>
          <p className="text-sm text-ink-2 mt-0.5">{bank.address}</p>
          <p className="text-sm text-ink-2 mt-2 flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-ink-3 flex-none" aria-hidden />
            <span className="font-bold text-ink tabular-nums">{distanceText(bank)}</span>
            {method && <span className="text-ink-3">· {method}</span>}
            {beyondRadius && <span className="text-wait font-bold">· outside 25 km</span>}
          </p>
        </div>
      </div>
      {bank.contact ? (
        <a
          href={telHref(bank.contact)}
          className={`${primary ? 'btn-primary' : 'btn-secondary'} w-full mt-3 text-base`}
          aria-label={`Call ${bank.bank_name}, ${bank.contact}`}
        >
          <Phone className="h-5 w-5" aria-hidden />
          Call <span className="font-mono font-medium tracking-tight">{bank.contact}</span>
        </a>
      ) : (
        <p className="mt-3 text-sm text-ink-3">No phone number listed.</p>
      )}
    </li>
  );
}

interface BankListProps {
  city: string;
  resource: { data: BanksResponse | null; loading: boolean; error: unknown; reload: () => void; savedAt: string | null };
  limit?: number;
  bloodGroup?: string | null;
}

export function BankList({ city, resource, limit, bloodGroup }: BankListProps) {
  const { data, loading, error, reload, savedAt } = resource;

  if (loading && !data) {
    return (
      <div role="status" aria-busy="true" aria-label="Loading blood banks" className="space-y-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <Notice
        tone="error"
        title="Couldn't load blood banks"
        action={<button type="button" onClick={reload} className="btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden />Try again</button>}
      >
        {describeError(error)} If someone&apos;s life is at risk, call <a className="font-bold underline" href="tel:112">112</a>.
      </Notice>
    );
  }

  if (!data) return null;

  if (data.supported === false) {
    return (
      <EmptyState icon={MapPin} title={`We don't cover ${city} yet`}>
        This prototype can only locate blood banks around Sonipat, Panipat and Delhi NCR. Ask the hospital&apos;s
        blood bank directly, or call <a className="font-bold underline" href="tel:104">104</a> (health helpline, most states).
      </EmptyState>
    );
  }

  if (data.banks.length === 0) {
    return (
      <EmptyState icon={Building2} title={`No blood banks found near ${city}`}>
        Try a nearby city, or ask the hospital&apos;s own blood bank.
      </EmptyState>
    );
  }

  const shown = limit ? data.banks.slice(0, limit) : data.banks;
  const methods = new Set(data.banks.map(b => b.distance_method));
  return (
    <div>
      {savedAt && (
        <Notice tone="wait" className="mb-3" title="Showing saved list" action={<button type="button" onClick={reload} className="btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden />Try again</button>}>
          We couldn&apos;t reach the server. These numbers were saved at {formatTime(savedAt)} and may be out of date.
        </Notice>
      )}
      <ul className="space-y-3">
        {shown.map((b, i) => (
          <BankCard key={b.bank_id || b.bank_name} bank={b} primary={i === 0} beyondRadius={b.distance_km != null && b.distance_km > data.radius_km} />
        ))}
      </ul>
      <Provenance>
        Source: {bankSourceText(data.source ?? data.banks[0]?.source)}.
        {methods.has('straight_line') && ' Straight-line distances; the road route will be longer.'}
        {' '}We can&apos;t see live stock: call to check they have {bloodGroup ? 'the units you need' : 'units'}.
      </Provenance>
    </div>
  );
}
