import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NeedBloodScreen } from '@/components/screens/NeedBloodScreen';
import { BANKS, DONORS, STATUS, Wrapper, json, mockApi } from './helpers';

describe('NeedBloodScreen', () => {
  it('asks for a blood group before searching', async () => {
    mockApi({ '/api/system/status': () => json(STATUS), '/api/banks': () => json(BANKS) });
    render(<Wrapper><NeedBloodScreen /></Wrapper>);
    await userEvent.click(screen.getByRole('button', { name: 'Find blood' }));
    expect(await screen.findByText(/Choose the patient's blood group/)).toBeInTheDocument();
  });

  it('shows a callable bank before the search runs', async () => {
    mockApi({ '/api/system/status': () => json(STATUS), '/api/banks': () => json(BANKS) });
    render(<Wrapper><NeedBloodScreen /></Wrapper>);
    const call = await screen.findByRole('link', { name: /Call Red Cross Blood Bank/ });
    expect(call).toHaveAttribute('href', 'tel:01302456789');
  });

  it('shows banks and ranked donors while the assessment is still working', async () => {
    mockApi({
      '/api/system/status': () => json(STATUS),
      '/api/banks': () => json(BANKS),
      '/api/donors': () => json(DONORS),
      '/api/query': () => new Promise<Response>(() => {}), // never resolves
    });
    render(<Wrapper><NeedBloodScreen /></Wrapper>);
    await userEvent.click(screen.getByLabelText('O negative'));
    await userEvent.click(screen.getByRole('button', { name: 'Find blood' }));

    expect(await screen.findByRole('heading', { name: /Finding blood in Sonipat/ })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Call Red Cross Blood Bank/ })).toBeInTheDocument();
    expect(screen.getByText(/Checking donation guidelines/)).toBeInTheDocument();

    const donorList = (await screen.findByRole('heading', { name: '2. Donors who may help' })).closest('section')!;
    const rows = within(donorList).getAllByRole('checkbox');
    // Only available donors are selectable, best responder first.
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveAccessibleName('Select Donor SONIPAT-001 to alert');
    expect(within(donorList).getByText(/1 more registered O− donor is not available/)).toBeInTheDocument();
    expect(within(donorList).getAllByText('Test record').length).toBeGreaterThan(0);
  });

  it('shows the assessment error with a retry instead of a fake answer', async () => {
    mockApi({
      '/api/system/status': () => json(STATUS),
      '/api/banks': () => json(BANKS),
      '/api/donors': () => json(DONORS),
      '/api/query': () => json({ detail: 'Agent error' }, 500),
    });
    render(<Wrapper><NeedBloodScreen /></Wrapper>);
    await userEvent.click(screen.getByLabelText('O negative'));
    await userEvent.click(screen.getByRole('button', { name: 'Find blood' }));
    expect(await screen.findByText("We couldn't prepare the assessment")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument();
  });
});
