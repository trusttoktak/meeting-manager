import { App } from 'antd';
import { useEffect } from 'react';
import { Navigate } from 'react-router';

/** Takes the place of a page that cannot be used, and tells why on the next one. */
export function RedirectWithMessage({ to, text }: { to: string; text: string }) {
  const { message } = App.useApp();
  useEffect(() => {
    // The key keeps it a single message when React runs effects twice in development.
    void message.info({ content: text, key: text });
  }, [message, text]);
  return <Navigate to={to} replace />;
}
