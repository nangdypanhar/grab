import { useEffect, useState } from 'react';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ToastProvider } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { STORE_PREFIX } from '@/shared/lib/index.js';

/* always: without a connection a request fails and the page says so. It does not wait in silence */
const createClient = () => {
  /* The session ended on the server: forget who was signed in, and the layout asks again */
  const onError = (error) => {
    if (error.code === 'unauthorized') client.setQueryData(['session'], null);
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        networkMode: 'always',
        retry: (count, error) => !!error.retryable && count < 2,
      },
      mutations: { networkMode: 'always', retry: false },
    },
  });
  return client;
};

/* Demo: another tab may play the other role. What it stores shows up here, a form that is being filled in stays as it is */
function useOtherTabs(client) {
  useEffect(() => {
    if (!isMock) return undefined;
    const update = ({ key }) => {
      if (
        key === null ||
        (key.startsWith(STORE_PREFIX) && !key.endsWith('session'))
      )
        client.invalidateQueries({ type: 'active' });
    };
    addEventListener('storage', update);
    return () => removeEventListener('storage', update);
  }, [client]);
}

export function Providers({ children }) {
  const [client] = useState(createClient);
  useOtherTabs(client);
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
