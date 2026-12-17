import { Typography } from 'antd';

/** Opens the mail program of the user. */
export function MailLink({ email }: { email: string }) {
  return (
    <Typography.Link href={`mailto:${email}`} underline style={{ overflowWrap: 'anywhere' }}>
      {email}
    </Typography.Link>
  );
}
