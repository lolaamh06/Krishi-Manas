import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../../i18n/index.js';
import { setCsrfToken } from '../../../shared/api/client.js';
import SosButton from './SosButton.jsx';

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <SosButton mitraPhone="5551234567" />
    </QueryClientProvider>,
  );
}

describe('SosButton', () => {
  let fetchMock;
  beforeEach(() => {
    setCsrfToken('tok');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('opens a confirm dialog from the keyboard and sends only after confirming', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ caseId: 1 }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    );
    setup();
    const button = screen.getByRole('button', { name: /SOS/ });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    await waitFor(() => expect(screen.getByText('Your request was sent')).toBeTruthy());
    expect(fetchMock.mock.calls[0][0]).toBe('/api/farmers/me/sos');
  });

  it('shows a visible failure with retry, the Mitra call link and the helpline when sending fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'));
    setup();
    fireEvent.keyDown(screen.getByRole('button', { name: /SOS/ }), { key: ' ' });
    fireEvent.click(await screen.findByRole('button', { name: 'Send request' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/not sent/);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Call my Mitra/ }).getAttribute('href')).toBe(
      'tel:5551234567',
    );
    expect(screen.getAllByRole('link', { name: 'Call 14416' })[0].getAttribute('href')).toBe(
      'tel:14416',
    );
  });
});
