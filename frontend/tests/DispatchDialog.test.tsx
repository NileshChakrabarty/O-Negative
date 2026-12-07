import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DispatchDialog } from '@/components/DispatchDialog';
import type { Bank, Donor } from '@/lib/types';
import { BANKS, DONORS, STATUS, Wrapper, json, mockApi } from './helpers';

const donors = DONORS.donors.slice(0, 2) as Donor[];
const banks = BANKS.banks as Bank[];

function setup(notify: (body: { recipient_id: string }) => Response, onSent = vi.fn()) {
  const fetchSpy = mockApi({
    '/api/system/status': () => json(STATUS),
    '/api/notify': (_url, init) => notify(JSON.parse(String(init?.body))),
  });
  render(
    <Wrapper>
      <DispatchDialog open donors={donors} banks={banks} bloodGroup="O-" city="Sonipat" onClose={() => {}} onSent={onSent} />
    </Wrapper>,
  );
  return { fetchSpy, onSent };
}

const notifyCalls = (spy: ReturnType<typeof mockApi>) =>
  spy.mock.calls.filter(([url]) => String(url).includes('/api/notify')).map(([, init]) => JSON.parse(String((init as RequestInit).body)).recipient_id);

const sandboxEntry = { timestamp: '2026-11-15T10:00:00', channel: 'sms', phone_display: '***-***-3210', status: 'sent_sandbox', mode: 'sandbox', message_preview: 'Hi' };

describe('DispatchDialog', () => {
  it('states plainly that sandbox alerts are simulated, and shows the exact message', async () => {
    setup(() => json({ success: true, status: 'sent', audit_entry: sandboxEntry }));
    expect(await screen.findByText('This is a simulation')).toBeInTheDocument();
    expect(screen.getByText(/No SMS will be sent/)).toBeInTheDocument();
    expect(screen.getByText(/we urgently need O- blood in Sonipat/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send simulated alerts/ })).toBeInTheDocument();
    // No phone number is ever rendered for a recipient.
    expect(screen.queryByText(/\d{10}/)).toBeNull();
  });

  it('shows the server result per donor and reports only accepted donors as sent', async () => {
    const { onSent } = setup(() => json({ success: true, status: 'sent', audit_entry: sandboxEntry }));
    await userEvent.click(await screen.findByRole('button', { name: /Send simulated alerts/ }));
    expect(await screen.findByText('Alert result')).toBeInTheDocument();
    expect(screen.getAllByText('Simulated')).toHaveLength(2);
    expect(onSent).toHaveBeenCalledWith(['donor_sonipat_002', 'donor_sonipat_001']);
  });

  it('never claims success when the request fails, and retries only the failed donor', async () => {
    let first = true;
    const { fetchSpy, onSent } = setup(body => {
      if (body.recipient_id === 'donor_sonipat_001' && first) { first = false; return json({ detail: 'boom' }, 500); }
      return json({ success: true, status: 'sent', audit_entry: sandboxEntry });
    });
    await userEvent.click(await screen.findByRole('button', { name: /Send simulated alerts/ }));
    expect(await screen.findByText('Not sent')).toBeInTheDocument();
    expect(onSent).toHaveBeenLastCalledWith(['donor_sonipat_002']);

    await userEvent.click(screen.getByRole('button', { name: /Retry the 1 that failed/ }));
    await userEvent.click(screen.getByRole('button', { name: /Send simulated alert$/ }));
    await waitFor(() => expect(onSent).toHaveBeenLastCalledWith(['donor_sonipat_001']));
    // donor_sonipat_002 was alerted exactly once.
    expect(notifyCalls(fetchSpy).filter(id => id === 'donor_sonipat_002')).toHaveLength(1);
  });
});
