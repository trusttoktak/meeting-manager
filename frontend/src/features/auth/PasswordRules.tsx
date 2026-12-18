import { CheckCircleFilled } from '@ant-design/icons';
import { Flex, theme } from 'antd';
import { passwordRules } from './rules';

/** Each rule of a new password, met or not yet, while it is typed (SPEC 4.6) */
export function PasswordRules({ password = '' }: { password?: string }) {
  const { token } = theme.useToken();
  const size = token.fontSizeSM;
  return (
    <Flex component="ul" vertical gap={2} aria-label="Password rules" style={{ listStyle: 'none', padding: 0, margin: `${token.marginXXS}px 0 0`, fontSize: size }}>
      {passwordRules.map(({ text, isMet }) => {
        const met = isMet(password);
        return (
          <Flex component="li" key={text} align="center" gap={8} style={{ color: met ? token.colorSuccess : token.colorTextSecondary }}>
            {/* A mark, and its name for a screen reader: not a color alone */}
            {met ? (
              <CheckCircleFilled role="img" aria-label="Met" style={{ fontSize: size }} />
            ) : (
              <span role="img" aria-label="Not met" style={{ width: size, height: size, flex: 'none', borderRadius: '50%', border: `1px solid ${token.colorTextSecondary}` }} />
            )}
            <span>{text}</span>
          </Flex>
        );
      })}
    </Flex>
  );
}
