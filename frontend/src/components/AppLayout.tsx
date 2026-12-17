import { Outlet } from 'react-router';
import { AppHeader } from './AppHeader';
import { PageMain } from './PageMain';

export function AppLayout() {
  return (
    <>
      <AppHeader />
      <PageMain>
        <Outlet />
      </PageMain>
    </>
  );
}
