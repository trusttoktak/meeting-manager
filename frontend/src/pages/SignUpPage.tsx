import { ClockCircleFilled } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Flex, Form, Input, theme, Typography } from 'antd';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router';
import { ApiError, errorMessage, isWakingError, WAKING_MESSAGE } from '../api/errors';
import { LeaveGuard } from '../components/LeaveGuard';
import { LinkButton } from '../components/LinkButton';
import { PageContainer } from '../components/PageContainer';
import { PageStatus } from '../components/PageStatus';
import { PasswordInput } from '../components/PasswordInput';
import { StandalonePage } from '../components/StandalonePage';
import { useWaking } from '../components/useWaking';
import { PasswordRules } from '../features/auth/PasswordRules';
import { emailRules, hasOnlyAllowedCharacters, passwordRules } from '../features/auth/rules';
import { registerKey, useRegister, useSession } from '../features/auth/session';
import type { SignUpValues } from '../features/auth/types';
import { useIsMobile } from '../theme/useMediaQuery';

const ONLY_ALLOWED = 'Use only letters, numbers and ! @ # $ % ^ & * _ - . ?';
const NO_MATCH = 'Passwords do not match';
/** The fields that the API checks, in the order of the form */
const apiFields = ['name', 'email', 'password'] as const;
type ApiField = (typeof apiFields)[number];
const isField = (field: string): field is ApiField => apiFields.some((name) => name === field);
/** A problem under a field is not read out, so the keyboard is taken there, also when the field is off screen. */
const intoView = { block: 'center', focus: true } as const;
/**
 * A trigger that no field fires, so the rule runs only when the form is sent.
 * Not on every change: the list below the field already tells what is missing while typing.
 */
const ONLY_ON_SEND = 'send';

export function SignUpPage() {
  const session = useSession();
  const [done, setDone] = useState(false);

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
  return done ? <WaitingForApproval /> : <SignUpForm onDone={() => setDone(true)} />;
}

function SignUpCard({ children }: { children: ReactNode }) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  return (
    <StandalonePage>
      <Card style={{ width: '100%', maxWidth: 420, margin: `${isMobile ? 0 : token.marginLG}px auto` }} styles={{ body: { padding: isMobile ? 20 : 32 } }}>
        {children}
      </Card>
    </StandalonePage>
  );
}

function SignUpForm({ onDone }: { onDone: () => void }) {
  const { token } = theme.useToken();
  const [form] = Form.useForm<SignUpValues>();
  const password = Form.useWatch('password', form);
  // Nothing to lose once everything typed is deleted again
  const [isDirty, setIsDirty] = useState(false);
  const client = useQueryClient();
  const register = useRegister();
  const waking = useWaking(register.isPending);

  const submit = ({ name, email, password }: SignUpValues) => {
    // Asks for the state right now: a fast second Enter comes before the button shows that it is loading.
    if (client.isMutating({ mutationKey: registerKey }) > 0) return;
    // The second password stays here (SPEC 4.6).
    register.mutate({ name, email, password }, {
      // The form, and with it the question before leaving, is gone after this.
      onSuccess: onDone,
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        if (error.code === 'EMAIL_TAKEN') form.setFields([{ name: 'email', errors: [errorMessage(error)] }]);
        for (const { field, message } of error.details) {
          if (isField(field)) form.setFields([{ name: field, errors: [message] }]);
        }
        const first = apiFields.find((name) => form.getFieldError(name).length > 0);
        if (first) form.scrollToField(first, intoView);
      },
    });
  };
  // Shown under the field instead
  const fieldProblem = register.error instanceof ApiError && (register.error.code === 'EMAIL_TAKEN' || register.error.details.some(({ field }) => isField(field)));

  return (
    <SignUpCard>
      <Typography.Title level={4} aria-level={1} style={{ margin: `0 0 ${token.marginLG}px` }}>
        Create your account
      </Typography.Title>

      {register.error && !fieldProblem && (
        <Alert role="alert" showIcon type={isWakingError(register.error) ? 'warning' : 'error'} title={errorMessage(register.error)} style={{ marginBottom: token.margin }} />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        scrollToFirstError={intoView}
        onValuesChange={(_, all) => setIsDirty(Object.values(all).some(Boolean))}
        requiredMark={(label, { required }) => (
          <>
            {label}
            {required && <span aria-hidden style={{ marginInlineStart: 4, color: token.colorErrorText }}>*</span>}
          </>
        )}
      >
        <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true, message: 'Enter your name' }]}>
          <Input autoComplete="name" maxLength={100} placeholder="Your full name" />
        </Form.Item>
        <Form.Item name="email" label="Email" validateTrigger="onBlur" rules={emailRules}>
          <Input type="text" inputMode="email" autoComplete="email" maxLength={254} placeholder="you@example.com" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          // One reason at a time
          validateFirst
          rules={[
            { required: true, message: 'Enter a password' },
            { validator: (_, value?: string) => (hasOnlyAllowedCharacters(value ?? '') ? Promise.resolve() : Promise.reject(new Error(ONLY_ALLOWED))) },
            {
              validateTrigger: ONLY_ON_SEND,
              validator: (_, value?: string) => (!value || passwordRules.every(({ isMet }) => isMet(value)) ? Promise.resolve() : Promise.reject(new Error('Meet every rule below'))),
            },
          ]}
          extra={<PasswordRules password={password} />}
        >
          <PasswordInput autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="again"
          label="Confirm Password"
          dependencies={['password']}
          validateTrigger={['onChange', 'onBlur']}
          validateFirst
          rules={[
            { required: true, message: 'Enter the password again' },
            // While typing, only once it can no longer become the same
            ({ getFieldValue }) => ({
              validateTrigger: 'onChange',
              validator: (_, value?: string) => (!value || String(getFieldValue('password') ?? '').startsWith(value) ? Promise.resolve() : Promise.reject(new Error(NO_MATCH))),
            }),
            ({ getFieldValue }) => ({
              validateTrigger: ['onBlur', ONLY_ON_SEND],
              validator: (_, value?: string) => (!value || value === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error(NO_MATCH))),
            }),
          ]}
        >
          <PasswordInput what="confirm password" autoComplete="new-password" placeholder="Type it again" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={register.isPending} style={{ marginTop: 6 }}>
          Sign Up
        </Button>
        <Typography.Text type="secondary" role="status" style={{ display: 'block', marginTop: waking ? token.marginSM : 0 }}>
          {waking && WAKING_MESSAGE}
        </Typography.Text>
      </Form>
      <Typography.Paragraph type="secondary" style={{ margin: `${token.marginLG}px 0 0`, textAlign: 'center' }}>
        Already have an account? <Link to="/login">Log in</Link>
      </Typography.Paragraph>
      <LeaveGuard when={isDirty} />
    </SignUpCard>
  );
}

function WaitingForApproval() {
  const { token } = theme.useToken();
  const heading = useRef<HTMLHeadingElement>(null);
  // In place of the form and its button, which had the keyboard. A screen reader reads it out from here.
  useEffect(() => heading.current?.focus(), []);
  return (
    <SignUpCard>
      <Flex vertical align="center" gap="small" style={{ textAlign: 'center', paddingBlock: token.paddingSM }}>
        <ClockCircleFilled aria-hidden style={{ fontSize: 44, color: token.colorWarning }} />
        <Typography.Title ref={heading} tabIndex={-1} level={4} aria-level={1} style={{ margin: `${token.marginXS}px 0 0` }}>
          Waiting for approval
        </Typography.Title>
        <Typography.Text type="secondary">A recruiter needs to approve your account before you can log in.</Typography.Text>
        <LinkButton to="/login" style={{ marginTop: token.marginSM }}>
          Back to Login
        </LinkButton>
      </Flex>
    </SignUpCard>
  );
}
