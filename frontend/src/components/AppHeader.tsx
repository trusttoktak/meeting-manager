import { CalendarOutlined, MenuOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Divider, Drawer, Flex, theme, Tooltip, Typography } from 'antd';
import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { errorMessage, WAKING_MESSAGE } from '../api/errors';
import { Can } from '../features/auth/Can';
import { UnconfirmedLogoutError, useLogout } from '../features/auth/session';
import { useAuth } from '../features/auth/useAuth';
import { useWaitingCount } from '../features/team/queries';
import { useIsMobile, useIsTablet } from '../theme/useMediaQuery';
import { LinkButton } from './LinkButton';
import { Logo } from './Logo';
import { PageContainer } from './PageContainer';
import { ScreenReaderText } from './ScreenReaderText';
import { ThemeToggle } from './ThemeToggle';
import { useWaking } from './useWaking';

const APP_NAME = 'Candidate Meeting Scheduler';

export function AppHeader() {
  const { token } = theme.useToken();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const logout = useLogout();
  const waking = useWaking(logout.isPending, logout.failureReason);
  const [menuOpen, setMenuOpen] = useState(false);
  const height = isMobile ? 60 : 64;
  const { pathname } = useLocation();
  const waitingCount = useWaitingCount();

  const navLink = (to: string, isCurrent: boolean, children: ReactNode) => (
    <Link
      to={to}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={() => setMenuOpen(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        height: isMobile ? token.controlHeight : height,
        boxShadow: isCurrent && !isMobile ? `inset 0 -3px ${token.colorLink}` : undefined,
        color: isCurrent ? token.colorLink : token.colorTextSecondary,
        fontWeight: isCurrent ? token.fontWeightStrong : 500,
        // "Team (1)" stays on one line (SPEC 4.8)
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </Link>
  );
  const links = (
    <Flex vertical={isMobile} gap={isMobile ? 0 : token.marginLG}>
      {/* Candidates and the booking form are part of Meetings, as in the design. */}
      {navLink('/', /^\/($|meetings\/|candidates\/)/.test(pathname), 'Meetings')}
      <Can permission="user:manage">
        {navLink(
          '/team',
          pathname === '/team',
          waitingCount > 0 ? (
            // "Team (1)" says less when it is read out.
            <>
              <span aria-hidden>Team ({waitingCount})</span>
              <ScreenReaderText>Team, {waitingCount} waiting for approval</ScreenReaderText>
            </>
          ) : (
            'Team'
          ),
        )}
      </Can>
      {/* An icon beside the theme button on a wider screen */}
      {isMobile && navLink('/calendar', pathname === '/calendar', 'My Calendar')}
    </Flex>
  );
  const isCalendar = pathname === '/calendar';
  const calendarLink = (
    // On focus too, for whoever sees the icon and uses the keyboard
    <Tooltip title="My Calendar" trigger={['hover', 'focus']}>
      <LinkButton
        to="/calendar"
        type="text"
        icon={<CalendarOutlined aria-hidden />}
        aria-label="My Calendar"
        aria-current={isCalendar ? 'page' : undefined}
        style={isCalendar ? { background: token.colorPrimaryBg, color: token.colorLink } : undefined}
      />
    </Tooltip>
  );
  const logoutButton = (
    <Button
      size={isMobile ? 'middle' : 'small'}
      block={isMobile}
      loading={logout.isPending}
      onClick={() => logout.mutate()}
    >
      Logout
    </Button>
  );
  const unconfirmed = logout.error instanceof UnconfirmedLogoutError;
  // Stays until the next try, because leaving a shared computer while logged in matters.
  const inMenu = isMobile && menuOpen;
  const alertStyle = { marginBottom: inMenu ? 0 : token.marginSM };
  const logoutStatus = (
    <>
      {waking && <Alert showIcon type="info" title={WAKING_MESSAGE} style={alertStyle} />}
      {logout.error && (
        <Alert
          showIcon
          type="warning"
          title={unconfirmed ? 'You may still be logged in' : 'You are still logged in'}
          description={errorMessage(unconfirmed ? logout.error.cause : logout.error)}
          style={alertStyle}
        />
      )}
    </>
  );

  return (
    <header
      style={{
        background: token.colorBgContainer,
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
        // The menu opens right under the header, so on mobile the header stays in view.
        ...(isMobile && { position: 'sticky', top: 0, zIndex: 10 }),
      }}
    >
      <PageContainer style={{ display: 'flex', alignItems: 'center', gap: isMobile ? token.marginXXS : token.margin, height, paddingBlock: 0 }}>
        <Flex align="center" gap={10} style={{ minWidth: 0 }}>
          <Logo />
          {/* On a tablet the logo stands for the name, to keep the bar on one line (SPEC 4.8) */}
          {isTablet ? (
            <ScreenReaderText>{APP_NAME}</ScreenReaderText>
          ) : (
            <Typography.Text strong ellipsis style={{ fontSize: 16 }}>
              {APP_NAME}
            </Typography.Text>
          )}
        </Flex>

        {isMobile ? (
          <Button
            type="text"
            icon={<MenuOutlined />}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            style={{ marginLeft: 'auto' }}
          />
        ) : (
          <>
            <nav aria-label="Main" style={{ marginLeft: token.margin }}>
              {links}
            </nav>
            <Flex align="center" gap="small" style={{ marginLeft: 'auto', minWidth: 0 }}>
              {calendarLink}
              <ThemeToggle />
              <Typography.Text ellipsis style={{ maxWidth: 200 }}>
                {user.name}
              </Typography.Text>
              {logoutButton}
            </Flex>
          </>
        )}
      </PageContainer>
      {!inMenu && <PageContainer style={{ paddingBlock: 0 }}>{logoutStatus}</PageContainer>}

      <Drawer
        open={inMenu}
        onClose={() => setMenuOpen(false)}
        placement="top"
        size="auto"
        closable={false}
        aria-label="Menu"
        // Opens under the header, which keeps the button that closes it in view
        rootStyle={{ top: height + 1 }}
        styles={{
          // Scrolls inside when the screen is lower than the menu, such as a phone on its side
          section: { maxHeight: `calc(100dvh - ${height + 1}px)`, background: token.colorBgLayout },
          body: { padding: token.padding },
        }}
      >
        <Card size="small">
          <Typography.Text strong style={{ display: 'block', overflowWrap: 'anywhere' }}>
            {user.name}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ overflowWrap: 'anywhere' }}>
            {user.email}
          </Typography.Text>
          <Divider size="small" />
          <nav aria-label="Main">{links}</nav>
          <Divider size="small" />
          <ThemeToggle withText />
          <Flex vertical gap="small" style={{ marginTop: token.marginXS }}>
            {logoutStatus}
            {logoutButton}
          </Flex>
        </Card>
      </Drawer>
    </header>
  );
}
