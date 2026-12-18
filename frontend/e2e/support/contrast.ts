/**
 * The contrast of every text that can be seen on the page with what is behind it (SPEC 4: at least 4.5:1 in both
 * themes). Placeholders count. Text of a control that is disabled does not, as in WCAG 2.2, 1.4.3.
 *
 * Runs in the browser through page.evaluate, so it uses nothing from outside the function.
 */

export interface LowText {
  text: string;
  ratio: number;
  color: string;
  background: string;
}

export interface ContrastResult {
  /** Texts that were measured */
  checked: number;
  lowest: { text: string; ratio: number } | null;
  /** Below the minimum, each text once */
  low: LowText[];
  /** Texts on an image or a gradient, which cannot be measured this way */
  unmeasured: string[];
}

export function measureContrast(minimum: number): ContrastResult {
  type Rgba = [number, number, number, number];

  const parse = (value: string): Rgba | null => {
    const match = /^rgba?\(([^)]+)\)$/.exec(value.trim());
    if (!match?.[1]) return null;
    const [r = 0, g = 0, b = 0, a = 1] = match[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map((part) => (part.endsWith('%') ? Number(part.slice(0, -1)) / 100 : Number(part)));
    return [r, g, b, a];
  };
  const over = ([r, g, b, a]: Rgba, [R, G, B]: Rgba): Rgba => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1];
  const luminance = ([r, g, b]: Rgba) => {
    const [x = 0, y = 0, z = 0] = [r, g, b].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const ratioOf = (a: Rgba, b: Rgba) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number];
    return (light + 0.05) / (dark + 0.05);
  };
  const hex = ([r, g, b]: Rgba) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

  /** What is behind an element, or null when part of it is an image or a gradient */
  const backgroundOf = (element: Element): Rgba | null => {
    const layers: Rgba[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') return null;
      const color = parse(style.backgroundColor);
      if (color && color[3] > 0) layers.push(color);
      if (color && color[3] === 1) break;
    }
    // Under everything, the canvas of the page
    return layers.reverse().reduce<Rgba>((base, layer) => over(layer, base), [255, 255, 255, 1]);
  };

  /** Opacity also fades the text */
  const opacityOf = (element: Element) => {
    let value = 1;
    for (let node: Element | null = element; node; node = node.parentElement) value *= Number(getComputedStyle(node).opacity);
    return value;
  };

  /**
   * A control that is disabled, or text that belongs to a field that is, such as the value of a disabled select. Text
   * beside a disabled button is not part of it, and counts.
   */
  const isDisabled = (element: Element) => {
    if (element.closest(':disabled, [aria-disabled="true"]')) return true;
    let node: Element | null = element;
    for (let depth = 0; node && depth < 4; depth += 1, node = node.parentElement) {
      const controls = node.querySelectorAll('input, textarea, select, button');
      if (controls.length === 1) return !(controls[0] instanceof HTMLButtonElement) && (controls[0] as HTMLInputElement).disabled;
      if (controls.length > 1) return false;
    }
    return false;
  };

  const isSeen = (element: Element, rect: DOMRect) =>
    rect.width > 1 &&
    rect.height > 1 &&
    element.checkVisibility({
      opacityProperty: true,
      visibilityProperty: true,
    });

  const result: ContrastResult = {
    checked: 0,
    lowest: null,
    low: [],
    unmeasured: [],
  };
  const seen = new Set<string>();

  const measure = (element: Element, text: string, colorValue: string) => {
    const background = backgroundOf(element);
    const sample = text.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!background) {
      if (!result.unmeasured.includes(sample)) result.unmeasured.push(sample);
      return;
    }
    const color = parse(colorValue);
    if (!color) {
      if (!result.unmeasured.includes(sample)) result.unmeasured.push(sample);
      return;
    }
    const shown = over([color[0], color[1], color[2], color[3] * opacityOf(element)], background);
    const exact = ratioOf(shown, background);
    // Compared as it is, as WCAG rounds nothing, and shown rounded down, so that 4.499 never reads as 4.5
    const ratio = Math.floor(exact * 100) / 100;
    result.checked += 1;
    if (!result.lowest || ratio < result.lowest.ratio) result.lowest = { text: sample, ratio };
    const key = `${sample}|${hex(shown)}|${hex(background)}`;
    if (exact < minimum && !seen.has(key)) {
      seen.add(key);
      result.low.push({
        text: sample,
        ratio,
        color: hex(shown),
        background: hex(background),
      });
    }
  };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    if (!element || !node.textContent?.trim() || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(element.tagName)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (!isSeen(element, range.getBoundingClientRect()) || isDisabled(element)) continue;
    measure(element, node.textContent, getComputedStyle(element).color);
  }

  // What is typed in a field, or its placeholder when it is empty
  const typing = ['text', 'email', 'password', 'search', 'tel', 'url', 'number'];
  for (const field of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')) {
    if (field instanceof HTMLInputElement && !typing.includes(field.type)) continue;
    if (!isSeen(field, field.getBoundingClientRect()) || field.disabled) continue;
    if (field.value) measure(field, field.type === 'password' ? '•'.repeat(field.value.length) : field.value, getComputedStyle(field).color);
    else if (field.placeholder) measure(field, field.placeholder, getComputedStyle(field, '::placeholder').color);
  }

  result.low.sort((a, b) => a.ratio - b.ratio);
  return result;
}

/**
 * How far the page reaches past the right edge of the window, or the content of a box past the edge of that box when the
 * box scrolls sideways, in pixels: 0 when nothing scrolls sideways (SPEC 4.8).
 */
export const overflowOf = () => {
  let most = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  for (const box of document.body.querySelectorAll('*')) {
    const { overflowX } = getComputedStyle(box);
    if (overflowX === 'auto' || overflowX === 'scroll') most = Math.max(most, box.scrollWidth - box.clientWidth);
  }
  return most;
};
