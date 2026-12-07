'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Lock, Send, X } from 'lucide-react';
import { api, describeError } from '@/lib/api';
import { auditStatus, displayGroup, donorAlertMessage, donorLabel, maskedPhone } from '@/lib/format';
import type { Bank, Donor, NotifyResponse } from '@/lib/types';
import { useApp } from './AppProviders';
import { SelectField } from './Pickers';
import { Notice, SimulatedTag, StatusPill } from './ui';

interface DispatchDialogProps {
  open: boolean;
  donors: Donor[];
  banks: Bank[];
  bloodGroup: string;
  city: string;
  onClose: () => void;
  /** Called with the donors whose alert the server accepted. */
  onSent: (donorIds: string[]) => void;
}

type Outcome = { donor: Donor; ok: true; response: NotifyResponse } | { donor: Donor; ok: false; error: string };

/**
 * Deliberate confirmation for alerting donors. Shows recipients (masked), the exact
 * message, and what will really happen in the current mode. Results shown are the
 * server's per-recipient statuses; nothing is reported as sent unless the server says so.
 */
export function DispatchDialog({ open, donors, banks, bloodGroup, city, onClose, onSent }: DispatchDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { status } = useApp();
  const [bankId, setBankId] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [outcomes, setOutcomes] = useState<Outcome[] | null>(null);
  // Who this send will go to. After a partial failure, only the failed donors, so nobody is alerted twice.
  const [targets, setTargets] = useState<Donor[]>(donors);

  const sandbox = !status || status.notification_mode === 'sandbox';
  const liveButNotConnected = status?.notification_mode === 'real' && status.notification_delivery !== 'delivered';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      setOutcomes(null);
      setSending(false);
      setTargets(donors);
      setBankId(banks[0]?.bank_id ?? '');
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const bank = banks.find(b => b.bank_id === bankId) ?? null;
  const bankInfo = bank ? { name: bank.bank_name, contact: bank.contact } : null;
  const preview = targets[0] ? donorAlertMessage(donorLabel(targets[0].donor_id), bloodGroup, city, bankInfo) : '';

  async function send() {
    setSending(true);
    const results: Outcome[] = [];
    // Sequential: one failure doesn't hide the others, and order matches the list.
    for (const donor of targets) {
      try {
        const response = await api.notify({
          recipient_type: 'donor',
          recipient_id: donor.donor_id,
          recipient_name: donorLabel(donor.donor_id),
          blood_group: bloodGroup,
          location: city,
          bank_info: bankInfo,
        });
        if (response.success) results.push({ donor, ok: true, response });
        else results.push({ donor, ok: false, error: 'The server could not process this alert.' });
      } catch (e) {
        results.push({ donor, ok: false, error: describeError(e) });
      }
    }
    setOutcomes(results);
    setSending(false);
    const accepted = results.filter(r => r.ok).map(r => r.donor.donor_id);
    if (accepted.length) onSent(accepted);
  }

  const n = targets.length;
  const confirmLabel = sandbox ? `Send simulated alert${n > 1 ? 's' : ''}` : `Send alert${n > 1 ? 's' : ''} to ${n} donor${n > 1 ? 's' : ''}`;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={e => { if (sending) e.preventDefault(); }}
      aria-labelledby="dispatch-title"
      className="m-0 mt-auto md:m-auto w-full max-w-none md:max-w-lg max-h-[92dvh] rounded-t-card md:rounded-card bg-surface text-ink p-0 shadow-raised"
    >
      <div className="flex items-start gap-3 px-5 pt-5">
        <div className="flex-1">
          <h2 id="dispatch-title" className="text-lg font-bold">
            {outcomes ? 'Alert result' : `Alert ${n} donor${n > 1 ? 's' : ''}?`}
          </h2>
          {!outcomes && <p className="text-sm text-ink-2 mt-0.5">Check the details. This can&apos;t be unsent.</p>}
        </div>
        <button type="button" onClick={onClose} disabled={sending} className="btn-ghost -mr-2 -mt-1 px-2" aria-label="Close">
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="px-5 pb-5 pt-4 space-y-4 overflow-y-auto">
        {!outcomes && (
          <>
            {sandbox ? (
              <Notice tone="wait" title="This is a simulation">
                No SMS will be sent. The alert is only written to the alert log so you can see what would happen.
              </Notice>
            ) : liveButNotConnected ? (
              <Notice tone="wait" title="Live mode, but delivery isn't connected">
                The server is in live mode but SMS sending isn&apos;t wired up yet. Nothing will reach these donors.
              </Notice>
            ) : (
              <Notice tone="error" title="Real SMS">These donors will receive a real text message.</Notice>
            )}

            <div>
              <p className="field-label">Recipients</p>
              <ul className="rounded-control border border-line divide-y divide-line">
                {targets.map(d => (
                  <li key={d.donor_id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="font-bold whitespace-nowrap">{donorLabel(d.donor_id)}</span>
                    <span className="text-ink-3 flex items-center gap-1 text-right"><Lock className="h-3.5 w-3.5" aria-hidden />number kept private</span>
                  </li>
                ))}
              </ul>
            </div>

            {banks.length > 0 && (
              <SelectField
                label="Ask them to go to"
                value={bankId}
                onChange={setBankId}
                options={[...banks.map(b => ({ value: b.bank_id, label: b.bank_name })), { value: '', label: "Don't include a blood bank" }]}
              />
            )}

            <div>
              <p className="field-label">Message{n > 1 ? ' (first recipient shown)' : ''}</p>
              <pre className="whitespace-pre-wrap font-mono text-sm bg-sunken rounded-control p-3 text-ink">{preview}</pre>
              <p className="text-xs text-ink-3 mt-1">Requesting {displayGroup(bloodGroup)} near {city}. Your own number is never included.</p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
              <button type="button" onClick={onClose} disabled={sending} className="btn-secondary sm:flex-1">Cancel</button>
              <button type="button" onClick={send} disabled={sending || n === 0} className="btn-primary sm:flex-[2] relative overflow-hidden">
                {sandbox && <span className="sim-tape absolute left-0 inset-y-0 w-2" aria-hidden />}
                <Send className="h-4 w-4" aria-hidden />
                {sending ? 'Sending…' : confirmLabel}
              </button>
            </div>
          </>
        )}

        {outcomes && (
          <>
            <ul className="space-y-2" aria-live="polite">
              {outcomes.map(o => {
                const info = o.ok && o.response.audit_entry ? auditStatus(o.response.audit_entry) : null;
                return (
                  <li key={o.donor.donor_id} className="rounded-control border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{donorLabel(o.donor.donor_id)}</span>
                      {o.ok
                        ? (info?.simulated ? <SimulatedTag /> : <StatusPill tone={info?.tone ?? 'neutral'}>{info?.label ?? 'Accepted'}</StatusPill>)
                        : <StatusPill tone="error">Not sent</StatusPill>}
                    </div>
                    <p className="text-sm text-ink-2 mt-1">
                      {o.ok ? info?.explanation : o.error}
                      {o.ok && o.response.audit_entry?.phone_display && (
                        <> Logged to <span className="font-mono">{maskedPhone(o.response.audit_entry.phone_display)}</span>.</>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
            {outcomes.some(o => !o.ok) && (
              <button
                type="button"
                onClick={() => { setTargets(outcomes.filter(o => !o.ok).map(o => o.donor)); setOutcomes(null); }}
                className="btn-secondary w-full"
              >
                Retry the {outcomes.filter(o => !o.ok).length} that failed
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-primary w-full">Done</button>
          </>
        )}
      </div>
    </dialog>
  );
}
