import { useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Flex, Form, Input, theme, Typography } from 'antd';
import { Link, Navigate } from 'react-router';
import { ApiError, errorMessage, isWakingError, WAKING_MESSAGE } from '../api/errors';
import type { LoginInput } from '../api/types';
import { Logo } from '../components/Logo';
import { PageContainer } from '../components/PageContainer';
import { PageStatus } from '../components/PageStatus';
import { PasswordInput } from '../components/PasswordInput';
import { StandalonePage } from '../components/StandalonePage';
import { useWaking } from '../components/useWaking';
import { useIsMobile } from '../theme/useMediaQuery';
import { emailRules } from '../features/auth/rules';
import { loginKey, useLogin, useSession } from '../features/auth/session';

export function LoginPage() {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const [form] = Form.useForm<LoginInput>();
  const session = useSession();
  const client = useQueryClient();
  const login = useLogin();
  const waking = useWaking(login.isPending);

  if (!session.data) {
    return (
      <StandalonePage>
        <PageContainer>
          <PageStatus query={session} />
        </PageContainer>
      </StandalonePage>
    );
  }
  if (session.data.session) return <Navigate to="/" replace />;

  const submit = (values: LoginInput) => {
    // Asks for the state right now: a fast second Enter comes before the button shows that it is loading.
    if (client.isMutating({ mutationKey: loginKey }) > 0) return;
    login.mutate(values, {
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        for (const { field, message } of error.details) {
          if (field === 'email' || field === 'password') form.setFields([{ name: field, errors: [message] }]);
        }
      },
    });
  };
  const accountProblem = login.error instanceof ApiError && login.error.code.startsWith('ACCOUNT_');

  return (
    <StandalonePage>
      <Card style={{ width: '100%', maxWidth: 420, margin: `${isMobile ? 0 : token.marginLG}px auto` }} styles={{ body: { padding: isMobile ? 20 : 32 } }}>
        <Flex vertical align="center" gap="middle" style={{ marginBottom: token.marginLG, textAlign: 'center' }}>
          <Logo size={48} />
          <Typography.Title level={4} aria-level={1} style={{ margin: 0 }}>
            Candidate Meeting Scheduler
          </Typography.Title>
        </Flex>

        {login.error ? (
          <Alert role="alert" showIcon type={accountProblem || isWakingError(login.error) ? 'warning' : 'error'} title={errorMessage(login.error)} style={{ marginBottom: token.margin }} />
        ) : (
          // Not again while a new try is being sent
          session.data.expired && !login.hasTried && <Alert role="alert" showIcon type="warning" title="Your session has expired" style={{ marginBottom: token.margin }} />
        )}

        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
          <Form.Item
            name="email"
            label="Email"
            validateTrigger="onBlur"
            rules={emailRules}
          >
            <Input type="text" inputMode="email" autoComplete="username" maxLength={254} placeholder="you@example.com" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter your password' }]}>
            <PasswordInput autoComplete="current-password" maxLength={128} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={login.isPending} style={{ marginTop: 6 }}>
            Login
          </Button>
          <Typography.Text type="secondary" role="status" style={{ display: 'block', marginTop: waking ? token.marginSM : 0 }}>
            {waking && WAKING_MESSAGE}
          </Typography.Text>
        </Form>
        <Typography.Paragraph type="secondary" style={{ margin: `${token.marginLG}px 0 0`, textAlign: 'center' }}>
          No account? <Link to="/signup">Sign up</Link>
        </Typography.Paragraph>
      </Card>
    </StandalonePage>
  );
}
