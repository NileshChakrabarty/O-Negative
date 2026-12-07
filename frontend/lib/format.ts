/** Pure presentation helpers. No React, so they are easy to unit test. */
import type { AuditEntry, Bank, Donor, DonorStatus } from './types';

export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as const;

/** Cities the backend can locate. Used until /api/system/status supplies its own list. */
export const FALLBACK_LOCATIONS = ['Sonipat', 'Panipat', 'New Delhi', 'Gurugram', 'Noida', 'Faridabad'];

/** "O-" → "O−" (true minus sign) for display. API payloads keep ASCII. */
export function displayGroup(group: string | null | undefined): string {
  if (!group) return '';
  return group.toUpperCase().replace('-', '−');
}

/** Spoken form for screen readers: "O negative". */
export function spokenGroup(group: string): string {
  const g = group.toUpperCase();
  const sign = g.endsWith('-') ? 'negative' : g.endsWith('+') ? 'positive' : '';
  return `${g.replace(/[+-]$/, '')} ${sign}`.trim();
}

/** Pseudonymous, stable label for a donor. Never a real name. "donor_sonipat_001" → "Donor SONIPAT-001". */
export function donorLabel(donorId: string): string {
  const rest = donorId.replace(/^donor_/, '');
  return `Donor ${rest.replace(/_/g, '-').toUpperCase()}`;
}

export const DONOR_STATUS: Record<DonorStatus, { label: string; tone: Tone }> = {
  available: { label: 'Available now', tone: 'safe' },
  recently_donated: { label: 'Donated recently', tone: 'wait' },
  unavailable: { label: 'Not available', tone: 'neutral' },
};

export type Tone = 'safe' | 'wait' | 'error' | 'info' | 'neutral' | 'blood';

/** "Replied to 9 of 10 past alerts" style history. */
export function replyHistory(d: Pick<Donor, 'reliability_rate' | 'response_count'>): { replied: number; total: number } | null {
  const total = d.response_count ?? 0;
  if (!total) return null;
  return { replied: Math.round((d.reliability_rate ?? 0) * total), total };
}

/** Sort like the backend's memory ranking: reliability desc, then faster replies. */
export function rankDonors<T extends Donor>(donors: T[]): T[] {
  return [...donors].sort((a, b) => {
    const r = (b.reliability_rate ?? 0.5) - (a.reliability_rate ?? 0.5);
    if (r !== 0) return r;
    return (a.avg_response_time ?? 30) - (b.avg_response_time ?? 30);
  });
}

export function distanceText(bank: Pick<Bank, 'distance_km' | 'distance_method'>): string {
  if (bank.distance_km == null) return 'Distance unknown';
  const km = bank.distance_km < 10 ? bank.distance_km.toFixed(1) : Math.round(bank.distance_km).toString();
  return `${km} km`;
}

export function distanceMethodText(method: Bank['distance_method']): string {
  if (method === 'driving') return 'by road';
  if (method === 'straight_line') return 'straight line';
  return '';
}

export function bankSourceText(source: string | null | undefined): string {
  if (source === 'data.gov.in') return 'data.gov.in blood bank directory';
  if (source === 'built_in_directory') return 'Built-in directory (data.gov.in unavailable)';
  return 'Blood bank directory';
}

/** Digits only, for tel: links. Keeps a leading +. */
export function telHref(contact: string): string {
  const trimmed = contact.trim();
  const plus = trimmed.startsWith('+') ? '+' : '';
  return `tel:${plus}${trimmed.replace(/[^\d]/g, '')}`;
}

export interface AuditStatusInfo { label: string; tone: Tone; explanation: string; simulated: boolean }

export function auditStatus(entry: Pick<AuditEntry, 'status' | 'mode'>): AuditStatusInfo {
  switch (entry.status) {
    case 'sent_sandbox':
      return { label: 'Simulated', tone: 'wait', simulated: true, explanation: 'Sandbox mode: logged only. No message left the server.' };
    case 'attempted_real':
      return { label: 'Not delivered', tone: 'wait', simulated: false, explanation: 'Live mode is on, but SMS delivery is not connected yet. Nothing reached the recipient.' };
    case 'failed':
      return { label: 'Failed', tone: 'error', simulated: false, explanation: 'The alert could not be processed.' };
    case 'delivered':
      return { label: 'Delivered', tone: 'safe', simulated: false, explanation: 'The carrier confirmed delivery.' };
    default:
      return { label: 'Pending', tone: 'neutral', simulated: entry.mode === 'sandbox', explanation: 'Waiting for a result.' };
  }
}

export function recipientTypeLabel(t?: string): string {
  if (t === 'donor') return 'Donor alert';
  if (t === 'bank') return 'Blood bank alert';
  if (t === 'patient') return 'Update to family';
  return 'Alert';
}

export function channelLabel(channel: string): string {
  const map: Record<string, string> = { sms: 'SMS', whatsapp: 'WhatsApp', email: 'Email', 'email/whatsapp': 'Email or WhatsApp' };
  return map[channel] ?? channel;
}

/** "•••• 3210" from "***-***-3210". Bank contacts (institutional numbers) are left as-is. */
export function maskedPhone(display?: string): string {
  if (!display) return 'Private';
  const m = display.match(/\*+-?\*+-?(\d{4})$/);
  return m ? `•••• ${m[1]}` : display;
}

export function formatTime(iso: string | Date, now: Date = new Date()): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '';
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return time;
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${time}`;
}

export function timeAgo(iso: string | Date, now: Date = new Date()): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const s = Math.round((now.getTime() - d.getTime()) / 1000);
  if (Number.isNaN(s)) return '';
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/** Plain-language names for the agent's pipeline steps. */
export const STEP_LABELS: Record<string, string> = {
  parse_request: 'Understood the request',
  retrieve_eligibility_rules: 'Looked up donation guidelines',
  query_live_data: 'Checked blood banks and donors',
  rank_candidates: 'Ordered donors by past replies',
  generate_recommendation: 'Wrote the answer',
};

/** Builds the text sent to the agent from the structured form, so its parser sees group and city. */
export function composeBloodRequest(group: string, city: string, details: string): string {
  const extra = details.trim();
  return `I need ${group} blood urgently in ${city}.${extra ? ` ${extra}` : ''}`;
}

/** Mirrors NotificationService.notify_donor in the backend so the preview matches what is logged. */
export function donorAlertMessage(name: string, group: string, location: string, bank?: { name: string; contact: string } | null): string {
  let msg = `Hi ${name}, we urgently need ${group} blood in ${location}.\nCan you donate?`;
  if (bank) msg += `\n${bank.name}: ${bank.contact}`;
  return msg;
}
