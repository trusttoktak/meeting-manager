import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { RequireAuth } from './features/auth/RequireAuth';
import { RequirePermission } from './features/auth/RequirePermission';
import { CalendarPage } from './pages/CalendarPage';
import { CandidatePage } from './pages/CandidatePage';
import { CrashPage } from './pages/CrashPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditMeetingPage } from './pages/EditMeetingPage';
import { LoginPage } from './pages/LoginPage';
import { NewMeetingPage } from './pages/NewMeetingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SignUpPage } from './pages/SignUpPage';
import { TeamPage } from './pages/TeamPage';

export const routes: RouteObject[] = [
  {
    errorElement: <CrashPage />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignUpPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/', element: <DashboardPage /> },
              { path: '/candidates/:id', element: <CandidatePage /> },
              { path: '/calendar', element: <CalendarPage /> },
              {
                element: <RequirePermission permission="meeting:create" />,
                children: [{ path: '/meetings/new', element: <NewMeetingPage /> }],
              },
              {
                element: <RequirePermission permission="meeting:update" />,
                children: [{ path: '/meetings/:id/edit', element: <EditMeetingPage /> }],
              },
              {
                element: <RequirePermission permission="user:manage" />,
                children: [{ path: '/team', element: <TeamPage /> }],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];
