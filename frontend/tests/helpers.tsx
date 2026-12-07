import React from 'react';
import { vi } from 'vitest';
import { AppProviders } from '@/components/AppProviders';

export const STATUS = {
  status: 'ready', llm_engine: 'gemini', llm_active: true, rag_status: 'Active', memory_backend: 'sqlite',
  notification_mode: 'sandbox', notification_count: 0, notification_delivery: 'simulated',
  supported_locations: ['Sonipat', 'Panipat'], donor_data: 'test_data',
};

export const BANKS = {
  location: 'Sonipat', radius_km: 25, supported: true, source: 'built_in_directory', count: 1,
  banks: [{ bank_id: 'bank_002', bank_name: 'Red Cross Blood Bank - Sonipat', address: 'Sangat Vihar', contact: '0130-2456789', distance_km: 1.9, distance_method: 'straight_line', source: 'built_in_directory' }],
};

export const DONORS = {
  count: 3,
  donors: [
    { donor_id: 'donor_sonipat_002', blood_group: 'O-', approx_location: 'Sonipat', availability_status: 'available', last_status_update: '2026-11-01T00:00:00', reliability_rate: 0.4, response_count: 10, avg_response_time: 89 },
    { donor_id: 'donor_sonipat_001', blood_group: 'O-', approx_location: 'Sonipat', availability_status: 'available', last_status_update: '2026-11-01T00:00:00', reliability_rate: 0.9, response_count: 10, avg_response_time: 15 },
    { donor_id: 'donor_sonipat_006', blood_group: 'O-', approx_location: 'Sonipat', availability_status: 'recently_donated', last_status_update: '2026-11-01T00:00:00', reliability_rate: 0.5, response_count: 0, avg_response_time: 30 },
  ],
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;

/** Route fetch calls by path substring. Unmatched calls fail loudly. */
export function mockApi(routes: Record<string, Handler>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    const key = Object.keys(routes).find(k => url.includes(k));
    if (!key) throw new Error(`Unmocked request: ${url}`);
    return routes[key](url, init);
  });
}

export function Wrapper({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
