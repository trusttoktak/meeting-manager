import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';

/** What a recruiter does on the booking form. */

export const field = (name: string) => screen.getByRole('textbox', { name });
export const choice = (name: string) => screen.getByRole('combobox', { name });
export const submitButton = () => screen.getByRole('button', { name: /(Book Meeting|Save Changes)$/ });

/** The last one, because a chosen option has the same title in the field itself. */
export const findOption = async (text: string | RegExp) => {
  const [last] = (await screen.findAllByTitle(text)).slice(-1);
  if (!last) throw new Error('No such option');
  return last;
};

export async function pick(name: string, option: string | RegExp) {
  await userEvent.click(choice(name));
  await userEvent.click(await findOption(option));
}

/** Types into the date and time fields, as with a keyboard. */
export async function setWhen(values: { Date?: string; Start?: string; End?: string }) {
  for (const [name, text] of Object.entries(values)) {
    const input = field(name);
    await userEvent.click(input);
    fireEvent.change(input, { target: { value: text } });
    await userEvent.keyboard('{Enter}');
    expect(input).toHaveValue(text);
  }
}

export async function fillNewCandidate() {
  await userEvent.type(choice('Candidate Name'), 'Nina');
  await userEvent.type(field('Candidate Email'), 'nina@example.com');
  await pick('Position', 'QA Engineer');
}

/** Dec 20 is a day without sample meetings. */
export async function fillMeeting() {
  await setWhen({ Date: 'Dec 20, 2026', Start: '10:00 AM', End: '11:00 AM' });
  await pick('Meeting Type', 'Onsite');
}

/** The message under a field, as a screen reader reads it with the field */
export const errorOf = (input: HTMLElement) =>
  (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
    .trim();
