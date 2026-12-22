import { QueryClient } from '@tanstack/react-query';

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60,
        retry: (failureCount, error) =>
          ![401, 403].includes(error?.response?.status) && failureCount < 1,
      },
    },
  });

export const queryClient = createQueryClient();
