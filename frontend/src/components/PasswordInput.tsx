import { Button, Input, theme, type InputProps } from 'antd';
import { useState } from 'react';

/** Like antd's Input.Password, but Show / Hide is a real button that the keyboard can reach. */
export function PasswordInput({ what = 'password', ...props }: Omit<InputProps, 'type' | 'suffix'> & { /** Tells the buttons of two fields apart */ what?: string }) {
  const { token } = theme.useToken();
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Hide' : 'Show';
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      suffix={
        <Button
          type="link"
          aria-label={`${label} ${what}`}
          onClick={() => setVisible(!visible)}
          // As tall as the field, without making the field taller
          style={{ padding: 0, marginBlock: -token.controlHeight / 2 }}
        >
          {label}
        </Button>
      }
    />
  );
}
