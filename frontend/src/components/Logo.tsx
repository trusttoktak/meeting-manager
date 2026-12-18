import { palettes } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/** Decorative: the app name is always next to it, shown or for a screen reader. */
export function Logo({ size = 30 }: { size?: number }) {
  // Not the antd token: antd darkens the primary color in dark mode, and the logo keeps the original.
  const colors = palettes[useTheme().mode];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={colors.primary} />
      <g fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="9" width="18" height="16" rx="3" />
        <path d="M12 6v5M20 6v5M12 17.5l3 3 5.5-5.5" />
      </g>
    </svg>
  );
}
