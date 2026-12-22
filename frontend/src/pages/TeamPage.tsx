import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Flex, Select, Tag, theme, Typography } from 'antd';
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { errorMessage, WAKING_MESSAGE } from '../api/errors';
import type { Role, User } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageStatus } from '../components/PageStatus';
import { useTryAgain } from '../components/useTryAgain';
import { useWaking } from '../components/useWaking';
import { useAuth } from '../features/auth/useAuth';
import { roleLabels, roleOptions } from '../features/team/labels';
import { accountKey, accountsKey, useChangeAccount, useUsers } from '../features/team/queries';
import type { AccountChange, TeamDialog } from '../features/team/types';
import { formatDay } from '../lib/dates';
import { useIsMobile } from '../theme/useMediaQuery';

const LOAD_FAILED = "Couldn't load the team";

/** Where the keyboard goes when the button that was used is gone */
interface Refocus {
  /** The account whose button was used last */
  onUse: (id: string) => void;
  /** The row of each account, by id */
  rows: RefObject<Map<string, HTMLElement>>;
}

export function TeamPage() {
  const { token } = theme.useToken();
  const client = useQueryClient();
  const users = useUsers();
  const { data, error, failureReason, isFetching } = users;
  // Without data, PageStatus tells about the wait and the error.
  const waking = useWaking(isFetching && data !== undefined, failureReason);
  const tryAgain = useTryAgain(users);
  const [dialog, setDialog] = useState<TeamDialog | null>(null);
  const used = useRef<string | null>(null);
  const rows = useRef(new Map<string, HTMLElement>());
  // Draws the page again when a change is over, even when the list it loads again is the same,
  // so that the account is forgotten then and the keyboard is not taken to it later.
  // A count of the changes being saved is not enough: a quick failure ends before the count is read.
  useMutationState({ filters: { mutationKey: accountsKey }, select: (mutation) => `${mutation.mutationId} ${mutation.state.status}` });

  // Approve and Reject move the account to the other list, so the button that had the keyboard is gone.
  // Without this, the keyboard would start again at the top of the page.
  useEffect(() => {
    const id = used.current;
    if (!id || dialog) return;
    if (document.activeElement === document.body) rows.current.get(id)?.focus();
    if (client.isMutating({ mutationKey: accountKey(id) }) === 0) used.current = null;
  });

  const refocus: Refocus = {
    onUse: (id) => {
      used.current = id;
    },
    rows,
  };
  return (
    <>
      <Typography.Title level={3} aria-level={1} style={{ margin: 0 }}>
        Team
      </Typography.Title>
      {/* Always there, because a screen reader only announces what changes inside it */}
      <div role="status">{waking && <Alert role="none" showIcon type="info" title={WAKING_MESSAGE} style={{ marginTop: token.margin }} />}</div>
      {data && error && !waking && (
        <Alert
          role="alert"
          showIcon
          type="warning"
          title={LOAD_FAILED}
          description={errorMessage(error)}
          action={<Button size="small" loading={isFetching} {...tryAgain}>Try again</Button>}
          style={{ marginTop: token.margin }}
        />
      )}
      {data ? <Lists users={data.data} onAsk={setDialog} refocus={refocus} /> : <PageStatus query={users} title={LOAD_FAILED} level={2} />}
      {dialog && <ConfirmChange key={dialog.user.id} dialog={dialog} onClosed={() => setDialog(null)} />}
    </>
  );
}

function Lists({ users, onAsk, refocus }: { users: User[]; onAsk: (dialog: TeamDialog) => void; refocus: Refocus }) {
  const waiting = users.filter((user) => user.status === 'PENDING');
  const members = users.filter((user) => user.status !== 'PENDING');
  return (
    <>
      <Section title={`Waiting for approval (${waiting.length})`}>
        {waiting.length === 0 ? (
          <Card>
            <Typography.Text type="secondary">No one is waiting for approval</Typography.Text>
          </Card>
        ) : (
          <List users={waiting} onAsk={onAsk} refocus={refocus} />
        )}
      </Section>
      <Section title="Members">
        <List users={members} onAsk={onAsk} refocus={refocus} />
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { token } = theme.useToken();
  const id = useId();
  return (
    <section aria-labelledby={id} style={{ marginTop: token.marginLG }}>
      <Typography.Title level={2} id={id} style={{ margin: '0 0 10px', fontSize: 18, lineHeight: 1.5 }}>
        {title}
      </Typography.Title>
      {children}
    </section>
  );
}

function List({ users, onAsk, refocus }: { users: User[]; onAsk: (dialog: TeamDialog) => void; refocus: Refocus }) {
  return (
    <Flex component="ul" vertical gap={12} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
      {users.map((user) => (
        <Account key={user.id} user={user} onAsk={onAsk} refocus={refocus} />
      ))}
    </Flex>
  );
}

/** One account. Only the API really protects the own account (R11). */
function Account({ user, onAsk, refocus }: { user: User; onAsk: (dialog: TeamDialog) => void; refocus: Refocus }) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const isOwn = useAuth().user.id === user.id;
  const isWaiting = user.status === 'PENDING';
  const name = `${user.name}${isOwn ? ' (you)' : ''}`;
  const client = useQueryClient();
  const change = useChangeAccount(user.id, (input: AccountChange) => input);
  const waking = useWaking(change.isPending);
  // Sent with Approve, not before (SPEC 4.7)
  const [approveAs, setApproveAs] = useState<Role>('INTERVIEWER');
  const busy = change.isPending;
  const sending = change.isPending ? change.variables : null;

  const send = (input: AccountChange) => {
    // Asks for the state right now: a fast second click comes before the buttons show that they are busy.
    if (client.isMutating({ mutationKey: accountKey(user.id) }) > 0) return;
    refocus.onUse(user.id);
    change.mutate(input);
  };
  const ask = (action: TeamDialog['action']) => {
    // Why an earlier change failed no longer matters.
    change.reset();
    refocus.onUse(user.id);
    onAsk({ action, user });
  };
  // The chosen role while it is saved. The saved one again if that fails.
  const shownRole = isWaiting ? approveAs : sending?.action === 'role' ? sending.role : user.role;

  const controls = isOwn ? (
    <Typography.Text>{roleLabels[user.role]}</Typography.Text>
  ) : (
    <Flex gap="small" wrap align="center" style={isMobile ? { width: '100%' } : undefined}>
      <Select
        aria-label={`Role of ${user.name}`}
        prefix="Role:"
        value={shownRole}
        options={roleOptions}
        // Not while its own choice is saved: a field that turns disabled loses the keyboard.
        disabled={busy && sending?.action !== 'role'}
        loading={sending?.action === 'role'}
        onChange={(role: Role) => (isWaiting ? setApproveAs(role) : send({ action: 'role', role }))}
        popupMatchSelectWidth={false}
        style={{ width: isMobile ? '100%' : 170 }}
      />
      {isWaiting ? (
        <>
          <Button type="primary" aria-label={`Approve ${user.name}`} loading={sending?.action === 'approve'} disabled={busy && sending?.action !== 'approve'} onClick={() => send({ action: 'approve', role: approveAs })} style={isMobile ? { flex: 1 } : undefined}>
            Approve
          </Button>
          <Button aria-label={`Reject ${user.name}`} disabled={busy} onClick={() => ask('reject')} style={isMobile ? { flex: 1 } : undefined}>
            Reject
          </Button>
        </>
      ) : user.status === 'DISABLED' ? (
        <Button aria-label={`Enable ${user.name}`} loading={sending?.action === 'enable'} disabled={busy && sending?.action !== 'enable'} onClick={() => send({ action: 'enable' })} block={isMobile}>
          Enable
        </Button>
      ) : (
        <Button aria-label={`Disable ${user.name}`} disabled={busy} onClick={() => ask('disable')} block={isMobile}>
          Disable
        </Button>
      )}
    </Flex>
  );

  return (
    <li
      aria-label={name}
      tabIndex={-1}
      ref={(element) => {
        if (element) refocus.rows.current.set(user.id, element);
        else refocus.rows.current.delete(user.id);
      }}
    >
      <Card styles={{ body: { padding: isMobile ? token.padding : `${token.padding}px ${token.paddingLG}px` } }}>
        <Flex vertical={isMobile} justify="space-between" align={isMobile ? 'stretch' : 'center'} gap={isMobile ? 'middle' : 'large'}>
          <div style={{ minWidth: 0 }}>
            <Flex align="center" gap="small" wrap>
              <Typography.Text strong style={{ overflowWrap: 'anywhere' }}>
                {user.name}
                {isOwn && (
                  <Typography.Text type="secondary" style={{ fontWeight: 'normal' }}>
                    {' (you)'}
                  </Typography.Text>
                )}
              </Typography.Text>
              {user.status === 'DISABLED' && <Tag style={{ margin: 0 }}>Disabled</Tag>}
            </Flex>
            <Typography.Text type="secondary" style={{ display: 'block', overflowWrap: 'anywhere' }}>
              {isWaiting ? `${user.email} · Signed up ${formatDay(user.createdAt)}` : user.email}
            </Typography.Text>
          </div>
          {controls}
        </Flex>
        {change.error && <Alert role="alert" showIcon type="error" title={errorMessage(change.error)} style={{ marginTop: token.marginSM }} />}
        <Typography.Text type="secondary" role="status" style={{ display: 'block', marginTop: waking ? token.marginSM : 0 }}>
          {waking && WAKING_MESSAGE}
        </Typography.Text>
      </Card>
    </li>
  );
}

const dialogTexts = {
  reject: {
    title: 'Reject this request?',
    body: "They won't be able to log in. You can enable the account later.",
    okText: 'Reject',
    cancelText: 'Keep Request',
  },
  disable: {
    title: 'Disable this account?',
    body: 'They will lose access right away. You can enable the account later.',
    okText: 'Disable',
    cancelText: 'Keep Account',
  },
};

/** Reject and Disable ask first (SPEC 4.5). */
function ConfirmChange({ dialog, onClosed }: { dialog: TeamDialog; onClosed: () => void }) {
  const { action, user } = dialog;
  const change = useChangeAccount(user.id, () => ({ action }));
  const { title, body, okText, cancelText } = dialogTexts[action];
  return (
    <ConfirmDialog title={title} okText={okText} cancelText={cancelText} action={change} onClosed={onClosed}>
      {body}
    </ConfirmDialog>
  );
}
