import { describe, expect, it } from 'vitest';
import {
  auditStatus, composeBloodRequest, displayGroup, distanceText, donorAlertMessage, donorLabel,
  maskedPhone, rankDonors, replyHistory, spokenGroup, telHref,
} from '@/lib/format';
import type { Donor } from '@/lib/types';

const donor = (id: string, rate: number, count: number, avg = 30): Donor => ({
  donor_id: id, blood_group: 'O-', approx_location: 'Sonipat', availability_status: 'available',
  last_status_update: '2026-11-01T00:00:00', reliability_rate: rate, response_count: count, avg_response_time: avg,
});

describe('blood group display', () => {
  it('uses a true minus sign for display and words for screen readers', () => {
    expect(displayGroup('O-')).toBe('O−');
    expect(displayGroup('ab+')).toBe('AB+');
    expect(spokenGroup('AB-')).toBe('AB negative');
  });
});

describe('privacy-preserving labels', () => {
  it('never exposes more than a pseudonymous donor id', () => {
    expect(donorLabel('donor_sonipat_001')).toBe('Donor SONIPAT-001');
  });
  it('masks phone numbers to the last four digits', () => {
    expect(maskedPhone('***-***-3210')).toBe('•••• 3210');
    expect(maskedPhone(undefined)).toBe('Private');
  });
});

describe('alert status honesty', () => {
  it('labels sandbox alerts as simulated, never delivered', () => {
    const s = auditStatus({ status: 'sent_sandbox', mode: 'sandbox' });
    expect(s.simulated).toBe(true);
    expect(s.label).toBe('Simulated');
  });
  it('does not call real-mode attempts delivered', () => {
    const s = auditStatus({ status: 'attempted_real', mode: 'real' });
    expect(s.label).toBe('Not delivered');
    expect(s.simulated).toBe(false);
  });
  it('flags failures as errors', () => {
    expect(auditStatus({ status: 'failed' }).tone).toBe('error');
  });
});

describe('donor ranking', () => {
  it('orders by reliability then speed, matching the backend', () => {
    const ranked = rankDonors([donor('a', 0.4, 10), donor('b', 0.9, 10), donor('c', 0.9, 10, 5)]);
    expect(ranked.map(d => d.donor_id)).toEqual(['c', 'b', 'a']);
  });
  it('describes history in plain counts, and admits when there is none', () => {
    expect(replyHistory(donor('a', 0.9, 10))).toEqual({ replied: 9, total: 10 });
    expect(replyHistory(donor('a', 0.5, 0))).toBeNull();
  });
});

describe('distances and phone links', () => {
  it('says when a distance is unknown instead of inventing one', () => {
    expect(distanceText({ distance_km: null, distance_method: null })).toBe('Distance unknown');
    expect(distanceText({ distance_km: 1.94, distance_method: 'straight_line' })).toBe('1.9 km');
    expect(distanceText({ distance_km: 21.6, distance_method: 'driving' })).toBe('22 km');
  });
  it('builds dialable tel: links', () => {
    expect(telHref('0130-2456789')).toBe('tel:01302456789');
    expect(telHref('+91 11 2658 8500')).toBe('tel:+911126588500');
  });
});

describe('request composition', () => {
  it('includes group and city so the agent parser sees them', () => {
    expect(composeBloodRequest('O-', 'Sonipat', ' 2 units ')).toBe('I need O- blood urgently in Sonipat. 2 units');
  });
  it('mirrors the backend donor alert template', () => {
    expect(donorAlertMessage('Donor X', 'O-', 'Sonipat', { name: 'Bank', contact: '123' }))
      .toBe('Hi Donor X, we urgently need O- blood in Sonipat.\nCan you donate?\nBank: 123');
  });
});
