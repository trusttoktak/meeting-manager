import { theme } from 'antd';
import { describe, expect, it } from 'vitest';
import { getThemeConfig } from '../../src/theme/tokens';
import type { ThemeMode } from '../../src/theme/types';

const tokensOf = (mode: ThemeMode, mobile = false) => theme.getDesignToken(getThemeConfig(mode, mobile));

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  for (const color of [a, b]) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

describe('theme tokens', () => {
  // Expected values are read from docs/design/*.svg and docs/design/dark/*.svg
  it.each([
    ['light', { colorPrimary: '#1d5bbf', colorLink: '#1d5bbf', colorText: '#1b2430', colorTextSecondary: '#556070', colorBorder: '#d5dbe3', colorBgLayout: '#f5f7fa', colorBgContainer: '#ffffff', colorSuccess: '#15803d', colorSuccessBg: '#e9f6ed', colorWarningBg: '#fff6e8' }],
    ['dark', { colorPrimary: '#2b61b9', colorLink: '#8ab8ff', colorText: '#e6ebf2', colorTextSecondary: '#a6b2c1', colorBorder: '#3a4655', colorBgLayout: '#0f141b', colorBgContainer: '#18202a', colorSuccess: '#57b47a', colorSuccessBg: '#12301f', colorWarningBg: '#33250f' }],
  ] as const)('%s matches the design', (mode, expected) => {
    const tokens = tokensOf(mode);
    for (const [name, color] of Object.entries(expected)) {
      expect(tokens[name as keyof typeof expected].toLowerCase(), name).toBe(color);
    }
  });

  it.each(['light', 'dark'] as const)('%s text is at least 4.5:1 against its background (SPEC 4)', (mode) => {
    const t = tokensOf(mode);
    const components = getThemeConfig(mode, false).components ?? {};
    const { Button, DatePicker, Dropdown, Form, Input, Menu, Pagination, Radio, Select, Spin, Tabs } = components;
    const danger = Button?.dangerColor ?? '';
    // antd falls back to colorPrimary when a component has no color of its own
    const own = (color: string | undefined) => color ?? t.colorPrimary;
    const card = t.colorBgContainer;
    const canvas = t.colorBgLayout;
    const floating = t.colorBgElevated;
    const past = t.colorFillAlter;
    const pairs: Record<string, [string, string]> = {
      text: [t.colorText, t.colorBgContainer],
      textOnCanvas: [t.colorText, t.colorBgLayout],
      secondary: [t.colorTextSecondary, t.colorBgContainer],
      secondaryOnCanvas: [t.colorTextSecondary, t.colorBgLayout],
      placeholder: [t.colorTextPlaceholder, t.colorBgContainer],
      link: [t.colorLink, t.colorBgContainer],
      linkHover: [t.colorLinkHover, t.colorBgContainer],
      linkOnCanvas: [t.colorLink, t.colorBgLayout],
      error: [t.colorError, t.colorBgContainer],
      pending: [t.colorWarning, t.colorWarningBg],
      confirmed: [t.colorSuccess, t.colorSuccessBg],
      primaryButton: ['#ffffff', t.colorPrimary],
      primaryButtonHover: ['#ffffff', t.colorPrimaryHover],
      primaryButtonActive: ['#ffffff', t.colorPrimaryActive],
      defaultButtonHover: [own(Button?.defaultHoverColor), card],
      defaultButtonActive: [own(Button?.defaultActiveColor), card],
      tabSelected: [own(Tabs?.itemSelectedColor), canvas],
      tabHover: [own(Tabs?.itemHoverColor), canvas],
      tabActive: [own(Tabs?.itemActiveColor), canvas],
      menuSelected: [own(Menu?.itemSelectedColor), card],
      menuHorizontalSelected: [own(Menu?.horizontalItemSelectedColor), card],
      menuHorizontalHover: [own(Menu?.horizontalItemHoverColor), card],
      pageCurrent: [own(Pagination?.itemActiveColor), card],
      pageCurrentHover: [own(Pagination?.itemActiveColorHover), card],
      floatingText: [t.colorText, floating],
      floatingSecondary: [t.colorTextSecondary, floating],
      floatingLink: [t.colorLink, floating],
      floatingError: [t.colorErrorText, floating],
      pastText: [t.colorText, past],
      pastSecondary: [t.colorTextSecondary, past],
      selectCheck: [own(Select?.colorPrimary), floating],
      dropdownSelected: [own(Dropdown?.colorPrimary), floating],
      datePickerHeaderHover: [own(DatePicker?.colorPrimary), floating],
      datePickerSelectedDay: [DatePicker?.colorTextLightSolid ?? '#ffffff', own(DatePicker?.colorPrimary)],
      lockedInput: [Input?.colorTextDisabled ?? t.colorTextDisabled, Input?.colorBgContainerDisabled ?? t.colorBgContainerDisabled],
      lockedSelect: [Select?.colorTextDisabled ?? t.colorTextDisabled, Select?.colorBgContainerDisabled ?? t.colorBgContainerDisabled],
      optionOutOfReach: [Select?.colorTextDisabled ?? t.colorTextDisabled, floating],
      spinText: [own(Spin?.colorPrimary), card],
      radioText: [own(Radio?.colorPrimary), card],
      radioTextHover: [Radio?.colorPrimaryHover ?? t.colorPrimaryHover, card],
      radioTextActive: [Radio?.colorPrimaryActive ?? t.colorPrimaryActive, card],
      radioSolid: [Radio?.buttonSolidCheckedColor ?? t.colorTextLightSolid, Radio?.buttonSolidCheckedBg ?? own(Radio?.colorPrimary)],
      info: [t.colorInfo, t.colorInfoBg],
      // The number of meetings under a date in My Calendar
      calendarCount: [t.colorLink, t.colorPrimaryBg],
      calendarChosenCount: [t.colorPrimary, '#ffffff'],
      formError: [Form?.colorError ?? t.colorError, card],
      errorText: [t.colorErrorText, card],
      dangerButton: [danger, t.colorError],
      dangerButtonHover: [danger, t.colorErrorHover],
      dangerButtonActive: [danger, t.colorErrorActive],
    };
    for (const [name, [text, background]] of Object.entries(pairs)) {
      expect(contrast(text, background), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('lifts lists, calendars and dialogs off the cards in the dark', () => {
    const { colorBgElevated, colorBgContainer, colorBorder, boxShadow, boxShadowSecondary } = tokensOf('dark');
    expect(luminance(colorBgElevated)).toBeGreaterThan(luminance(colorBgContainer));
    for (const shadow of [boxShadow, boxShadowSecondary]) expect(shadow.toLowerCase()).toContain(`0 0 0 1px ${colorBorder.toLowerCase()}`);
  });

  it('uses the link color of the design for the current tab, and its error color for form errors', () => {
    const { Form, Menu, Tabs } = getThemeConfig('dark', false).components ?? {};
    expect(Tabs?.itemSelectedColor).toBe('#8AB8FF');
    expect(Tabs?.inkBarColor).toBe('#8AB8FF');
    expect(Menu?.horizontalItemSelectedColor).toBe('#8AB8FF');
    expect(Form?.colorError).toBe('#FF8F89');
  });

  it.each([true, false])('keeps the heading sizes of the design (mobile: %s)', (mobile) => {
    const { fontSizeHeading3, fontSizeHeading4, fontSizeHeading5 } = tokensOf('light', mobile);
    expect([fontSizeHeading3, fontSizeHeading4, fontSizeHeading5]).toEqual([24, 21, 17]);
  });

  it('keeps the calendar inside a 360px screen (SPEC 4.8)', () => {
    const { cellWidth, cellHeight } = getThemeConfig('light', true).components?.DatePicker ?? {};
    expect((cellWidth ?? Infinity) * 7).toBeLessThanOrEqual(320);
    expect(cellHeight).toBeGreaterThanOrEqual(44);
  });

  it('has times of 44px to tap on mobile (SPEC 4.8)', () => {
    expect(getThemeConfig('light', true).components?.DatePicker?.timeCellHeight).toBeGreaterThanOrEqual(44);
  });

  it('uses 44px controls and 16px text on mobile (SPEC 4.8)', () => {
    const mobile = tokensOf('light', true);
    expect(mobile.controlHeight).toBeGreaterThanOrEqual(44);
    expect(mobile.controlHeightSM).toBeGreaterThanOrEqual(44);
    expect(mobile.fontSize).toBeGreaterThanOrEqual(16);
    expect(tokensOf('light').controlHeight).toBe(38);
  });
});
