import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { Layout } from 'antd';
import { RouterProvider, type createBrowserRouter } from 'react-router';
import { ThemeProvider } from './theme/ThemeProvider';

interface AppProps {
  router: ReturnType<typeof createBrowserRouter>;
  queryClient: QueryClient;
}

export function App({ router, queryClient }: AppProps) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <Layout style={{ minHeight: '100dvh' }}>
          <RouterProvider router={router} />
        </Layout>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
