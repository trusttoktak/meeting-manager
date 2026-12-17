import { theme, type ThemeConfig } from 'antd';

import type { ThemeMode } from './types';

/** Every color of the app. Values come from docs/design (light) and docs/design/dark. */
export const palettes = {
  light: {
    // Seeds: antd derives the remaining shades from these.
    primary: '#1D5BBF',
    success: '#15803D',
    warning: '#B45309',
    error: '#C5221F',
    // antd lightens hovered buttons, which drops white text below 4.5:1, so these are set by hand.
    primaryFill: '#1D5BBF',
    primaryHover: '#184FA8',
    primaryActive: '#133F87',
    errorHover: '#AD1D1A',
    errorActive: '#8C1715',
    onError: '#FFFFFF',
    link: '#1D5BBF',
    linkHover: '#133F87',
    text: '#1B2430',
    textSecondary: '#556070',
    placeholder: '#6B7480',
    border: '#D5DBE3',
    borderSubtle: '#E4E8EE',
    canvas: '#F5F7FA',
    surface: '#FFFFFF',
    // Lists, calendars and dialogs, which float above the page
    elevated: '#FFFFFF',
    // Cards of the history
    past: '#ECEFF3',
    neutralBg: '#F5F5F5',
    successBg: '#E9F6ED',
    successBorder: '#9BD1AD',
    warningBg: '#FFF6E8',
    warningBorder: '#EBC794',
    errorBg: '#FDEEED',
    errorBorder: '#F0B4B1',
  },
  dark: {
    primary: '#2F6FD6',
    success: '#63D08C',
    warning: '#F2B661',
    error: '#FF8F89',
    // What antd makes of the primary seed in dark mode
    primaryFill: '#2B61B9',
    primaryHover: '#2F6FD6',
    primaryActive: '#244F99',
    errorHover: '#FF8F89',
    errorActive: '#DC7D77',
    onError: '#2A0E0D',
    link: '#8AB8FF',
    linkHover: '#B3D1FF',
    text: '#E6EBF2',
    textSecondary: '#A6B2C1',
    placeholder: '#8E9BAB',
    border: '#3A4655',
    borderSubtle: '#2A3440',
    canvas: '#0F141B',
    surface: '#18202A',
    // One step lighter than a card, because a shadow hardly shows on a dark page
    elevated: '#232D39',
    past: '#262C33',
    neutralBg: '#2A323B',
    successBg: '#12301F',
    successBorder: '#2C6A46',
    warningBg: '#33250F',
    warningBorder: '#6E4E1E',
    errorBg: '#3A1A1A',
    errorBorder: '#7A3835',
  },
} as const;

export function getThemeConfig(mode: ThemeMode, mobile: boolean): ThemeConfig {
  const c = palettes[mode];
  const base = mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm;
  // antd also uses the primary color for text, where the dark one is unreadable.
  // Each component below that does so gets the link color instead. Check the others before using them.
  const accent = { colorPrimary: c.link, colorPrimaryHover: c.linkHover, colorPrimaryActive: c.linkHover };
  // The first shadow draws a border, which antd has no setting for.
  const floating = `0 0 0 1px ${c.border}, 0 10px 32px rgba(0, 0, 0, 0.7)`;
  // A locked field still holds something to read, such as the email of the chosen candidate.
  const locked = { colorTextDisabled: c.textSecondary, colorBgContainerDisabled: c.neutralBg };

  return {
    // colorLink is a seed, so antd ignores it as a plain override and would darken it in dark mode.
    algorithm: [
      base,
      (seed, derived) => ({ ...(derived ?? base(seed)), colorLink: c.link, colorLinkHover: c.linkHover, colorLinkActive: c.linkHover }),
    ],
    token: {
      colorPrimary: c.primary,
      colorSuccess: c.success,
      colorWarning: c.warning,
      colorError: c.error,
      colorInfo: c.link,
      colorPrimaryHover: c.primaryHover,
      colorPrimaryActive: c.primaryActive,
      colorErrorHover: c.errorHover,
      colorErrorActive: c.errorActive,
      colorErrorText: c.error,
      colorText: c.text,
      colorTextHeading: c.text,
      colorTextSecondary: c.textSecondary,
      colorTextDescription: c.textSecondary,
      colorTextPlaceholder: c.placeholder,
      colorBorder: c.border,
      colorBorderSecondary: c.borderSubtle,
      colorBgLayout: c.canvas,
      colorBgContainer: c.surface,
      colorBgElevated: c.elevated,
      colorFillAlter: c.past,
      ...(mode === 'dark' && { boxShadow: floating, boxShadowSecondary: floating }),
      colorSuccessBg: c.successBg,
      colorSuccessBorder: c.successBorder,
      colorWarningBg: c.warningBg,
      colorWarningBorder: c.warningBorder,
      colorErrorBg: c.errorBg,
      colorErrorBorder: c.errorBorder,
      fontFamily: "'Inter Variable', 'Noto Sans Thai', 'Segoe UI', sans-serif",
      borderRadius: 8,
      // SPEC 4.8: 44px touch targets, and 16px text so that iPhones do not zoom into fields
      controlHeight: mobile ? 44 : 38,
      controlHeightSM: mobile ? 44 : 30,
      fontSize: mobile ? 16 : 14,
      // Page title, dialog or login title, section title
      fontSizeHeading3: 24,
      fontSizeHeading4: 21,
      fontSizeHeading5: 17,
    },
    components: {
      Button: {
        dangerColor: c.onError,
        defaultHoverColor: c.link,
        defaultHoverBorderColor: c.link,
        defaultActiveColor: c.linkHover,
        defaultActiveBorderColor: c.linkHover,
        primaryShadow: 'none',
        dangerShadow: 'none',
        defaultShadow: 'none',
        fontWeight: 500,
      },
      // The selected day is filled with the accent, so its text takes the opposite color.
      DatePicker: {
        ...accent,
        colorTextLightSolid: mode === 'dark' ? c.canvas : c.surface,
        // antd sizes the days from controlHeightSM, which would make the calendar wider than a phone.
        ...(mobile && { cellWidth: 44, cellHeight: 44, timeCellHeight: 44 }),
      },
      Dropdown: accent,
      Form: { colorError: c.error, itemMarginBottom: 18, verticalLabelPadding: '0 0 6px' },
      Input: locked,
      Menu: {
        itemSelectedColor: c.link,
        subMenuItemSelectedColor: c.link,
        horizontalItemHoverColor: c.link,
        horizontalItemSelectedColor: c.link,
      },
      Pagination: { ...accent, itemActiveColor: c.link, itemActiveColorHover: c.linkHover },
      Radio: {
        ...accent,
        buttonSolidCheckedColor: '#FFFFFF',
        buttonSolidCheckedBg: c.primaryFill,
        buttonSolidCheckedHoverBg: c.primaryHover,
        buttonSolidCheckedActiveBg: c.primaryActive,
      },
      Select: { ...accent, ...locked },
      Spin: accent,
      Tabs: { itemSelectedColor: c.link, itemHoverColor: c.link, itemActiveColor: c.linkHover, inkBarColor: c.link },
      Tag: { defaultBg: c.neutralBg, defaultColor: c.text },
    },
  };
}
