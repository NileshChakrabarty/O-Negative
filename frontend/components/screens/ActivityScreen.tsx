'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Check, Copy, HeartHandshake, RefreshCw, ScrollText, User } from 'lucide-react';
import { api, describeError } from '@/lib/api';
import { auditStatus, channelLabel, formatTime, maskedPhone, recipientTypeLabel } from '@/lib/format';
import type { AuditEntry } from '@/lib/types';
import { useApp } from '../AppProviders';
import { EmptyState, Notice, PageHeader, SimulatedTag, Skeleton, StatusPill } from '../ui';

const typeIcon = (t?: string) => (t === 'bank' ? Building2 : t === 'patient' ? User : HeartHandshake);

function HashChip({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard blocked; the full hash is still in the title */ }
  }
  return (
    <button type="button" onClick={copy} title={hash} className="inline-flex items-center gap-1 rounded-control bg-sunken px-2 min-h-[32px] font-mono text-xs text-ink-2 hover:text-ink" aria-label={copied ? 'Hash copied' : 'Copy phone hash'}>
      {hash.slice(0, 10)}…
      {copied ? <Check className="h-3.5 w-3.5 text-safe" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
    </button>
  );
}

function EntryRow({ entry }: { entry: AuditEntry }) {
  const info = auditStatus(entry);
  const Icon = typeIcon(entry.recipient_type);
  return (
    <li className="card relative overflow-hidden p-4 pl-5">
      {info.simulated && <span className="sim-tape absolute left-0 inset-y-0 w-1.5" aria-hidden />}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Icon className="h-5 w-5 text-ink-3 flex-none" aria-hidden />
        <span className="font-bold text-ink">{recipientTypeLabel(entry.recipient_type)}</span>
        <span className="text-sm text-ink-3">{channelLabel(entry.channel)}</span>
        <span className="ml-auto">{info.simulated ? <SimulatedTag /> : <StatusPill tone={info.tone}>{info.label}</StatusPill>}</span>
      </div>
      <p className="mt-2 text-sm text-ink-2 break-words whitespace-pre-line">{entry.message_preview}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-3">
        <time dateTime={entry.timestamp}>{formatTime(entry.timestamp)}</time>
        <span>To {entry.bank ? <span className="text-ink-2">{entry.bank}</span> : <span className="font-mono text-ink-2">{maskedPhone(entry.phone_display)}</span>}</span>
        {entry.phone_hash && <HashChip hash={entry.phone_hash} />}
      </div>
      <p className="mt-2 text-xs text-ink-3">{info.explanation}</p>
    </li>
  );
}

export function ActivityScreen() {
  const { status } = useApp();
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api.audit()
      .then(r => setEntries([...r.entries].reverse()))
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = (entries ?? []).reduce(
    (acc, e) => {
      const info = auditStatus(e);
      if (info.simulated) acc.simulated += 1;
      else if (e.status === 'failed') acc.failed += 1;
      else if (e.status === 'attempted_real') acc.notDelivered += 1;
      return acc;
    },
    { simulated: 0, notDelivered: 0, failed: 0 },
  );

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Alert log"
        lead="Every alert the server has processed, newest first. Phone numbers appear only as the last 4 digits and a hash."
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={load} className="btn-secondary" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden /> Refresh
          </button>
          {status?.notification_mode === 'sandbox' && <p className="text-sm text-ink-3">Sandbox mode: every entry here is simulated.</p>}
        </div>
      </PageHeader>

      {entries && entries.length > 0 && (
        <dl className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Total', value: entries.length },
            { label: 'Simulated', value: counts.simulated },
            { label: 'Failed or not delivered', value: counts.failed + counts.notDelivered },
          ].map(s => (
            <div key={s.label} className="card p-3">
              <dt className="text-xs text-ink-3">{s.label}</dt>
              <dd className="text-xl font-bold text-ink tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {loading && !entries && <div className="space-y-3" role="status" aria-busy="true" aria-label="Loading alert log"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>}
      {error != null && (
        <Notice tone="error" title="Couldn't load the alert log" action={<button type="button" className="btn-secondary" onClick={load}>Try again</button>}>
          {describeError(error)}
        </Notice>
      )}
      {entries && entries.length === 0 && (
        <EmptyState icon={ScrollText} title="No alerts yet">
          When a donor is alerted from Need blood or Nearby, it appears here with its real status.
        </EmptyState>
      )}
      {entries && entries.length > 0 && (
        <ul className="space-y-3">{entries.map((e, i) => <EntryRow key={`${e.timestamp}-${i}`} entry={e} />)}</ul>
      )}

      <p className="mt-6 text-xs text-ink-3">
        Prototype limit: this log lives in server memory and is cleared when the server restarts. It is also not yet
        restricted to coordinators.
      </p>
    </div>
  );
}
