import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

test('party selection displays accountNameAr for the exact customer policy when editing', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
  });
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, retry: false, gcTime: Infinity },
    },
  });
  try {
    const { default: PartySearchSelect } = await server.ssrLoadModule(
      '/src/shared/ui/party-search-select.jsx'
    );
    client.setQueryData(['customer-account-parties', '165', '73'], {
      customerID: 165,
      customerPolicyID: 73,
      clientName: 'Domty - 2163-153',
    });
    client.setQueryData(['customer-account-parties', '165', '74'], {
      customerID: 165,
      customerPolicyID: 74,
      clientName: 'Domty - 2163-174',
    });
    const render = (customerPolicyID) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
          createElement(PartySearchSelect, {
            type: 'all',
            partyType: 'customer',
            customerSearchSource: 'accounts',
            value: '165',
            customerPolicyID,
            selectedOption: { value: '165', label: 'Domty' },
            onChange: () => {},
          })
        )
      );
    assert.match(render('73'), /value="Domty - 2163-153"/);
    assert.doesNotMatch(render('73'), /Domty - 2163-174/);
    assert.match(render('74'), /value="Domty - 2163-174"/);
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
