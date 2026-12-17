import { Navigate, Outlet } from 'react-router';
import { PageContainer } from '../../components/PageContainer';
import { PageStatus } from '../../components/PageStatus';
import { StandalonePage } from '../../components/StandalonePage';
import { AuthProvider } from './AuthProvider';
import { useSession } from './session';

export function RequireAuth() {
  const query = useSession();

  if (!query.data) {
    return (
      <StandalonePage>
        <PageContainer>
          <PageStatus query={query} />
        </PageContainer>
      </StandalonePage>
    );
  }

  const { session } = query.data;
  if (!session) return <Navigate to="/login" replace />;
  return (
    // Another user starts with fresh pages, without what the previous one had typed or loaded.
    <AuthProvider key={session.user.id} session={session}>
      <Outlet />
    </AuthProvider>
  );
}
