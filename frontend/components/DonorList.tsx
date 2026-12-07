'use client';

import React from 'react';
import { Check, Clock, Users } from 'lucide-react';
import { DONOR_STATUS, donorLabel, replyHistory, timeAgo } from '@/lib/format';
import type { Donor } from '@/lib/types';
import { BloodTag, StatusPill, TestDataTag } from './ui';

interface DonorRowProps {
  donor: Donor;
  rank?: number;
  selectable?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  alertedAt?: string;
  showTestTag?: boolean;
  /** Hide the group tag when every row in the list has the same group. */
  showGroup?: boolean;
}

export function DonorRow({ donor, rank, selectable, selected, onToggle, alertedAt, showTestTag, showGroup = true }: DonorRowProps) {
  const status = DONOR_STATUS[donor.availability_status] ?? DONOR_STATUS.unavailable;
  const history = replyHistory(donor);
  const available = donor.availability_status === 'available';
  const canSelect = selectable && available;
  const label = donorLabel(donor.donor_id);
  const checkboxId = `pick-${donor.donor_id}`;

  const body = (
    <>
      {showGroup && <BloodTag group={donor.blood_group} size="sm" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-bold text-ink">
            {rank !== undefined && <span className="text-ink-3 tabular-nums mr-1.5"><span className="sr-only">Rank </span>{rank}.</span>}
            {label}
          </span>
          <StatusPill tone={status.tone}>{status.label}</StatusPill>
          {showTestTag && <TestDataTag />}
        </div>
        <p className="text-sm text-ink-2 mt-0.5">
          {donor.approx_location} ·{' '}
          {history
            ? <>replied to <strong className="text-ink">{history.replied} of {history.total}</strong> past alerts{donor.avg_response_time ? <>, usually in ~{donor.avg_response_time} min</> : null}</>
            : 'no alert history yet'}
        </p>
        {alertedAt && (
          <p className="text-xs text-wait font-bold mt-1 flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden /> Alert sent from this device {timeAgo(alertedAt)}
          </p>
        )}
      </div>
    </>
  );

  if (canSelect && onToggle) {
    return (
      <li>
        <label
          htmlFor={checkboxId}
          className={`flex items-center gap-3 p-3 rounded-card border cursor-pointer transition-colors duration-fast
            has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-info has-[:focus-visible]:outline-offset-2
            ${selected ? 'border-blood bg-blood-wash' : 'border-line bg-surface hover:bg-sunken'}`}
        >
          <input id={checkboxId} type="checkbox" className="sr-only" checked={!!selected} onChange={() => onToggle(donor.donor_id)} aria-label={`Select ${label} to alert`} />
          <span aria-hidden className={`flex-none h-6 w-6 rounded-[6px] border-2 flex items-center justify-center ${selected ? 'bg-blood-fill border-blood-fill text-white' : 'border-line-strong bg-surface'}`}>
            {selected && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
          {body}
        </label>
      </li>
    );
  }

  return (
    <li className={`flex items-center gap-3 p-3 rounded-card border border-line bg-surface`}>
      {body}
    </li>
  );
}

export function NoDonors({ group, city }: { group: string; city: string }) {
  return (
    <div className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center">
      <Users className="mx-auto h-6 w-6 text-ink-3" aria-hidden />
      <p className="mt-2 font-bold text-ink">No registered {group} donors near {city} right now</p>
      <p className="mt-1 text-sm text-ink-2">Blood banks are your fastest option. We only match donors of exactly the same group.</p>
    </div>
  );
}
