import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';
import { MOCK_PASSWORD } from '../src/mocks/db';

/** A page that needs a login */
export const PAGE = '/candidates/123?from=mail#notes';
// The end of the name only: jsdom never finishes the animation that removes the loading icon.
export const loginButton = () => screen.findByRole('button', { name: /Login$/ });
export const logoutButton = () => screen.findByRole('button', { name: /Logout$/ });

export async function logIn(email = 'recruiter@example.com', password = MOCK_PASSWORD) {
  await loginButton();
  await userEvent.type(screen.getByLabelText('Email'), email);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(await loginButton());
}

/** The dashboard as it opens by itself: with nothing in the address but whose meetings it shows (SPEC 4.2). */
export async function expectDashboard(currentPath: () => string) {
  expect(await screen.findByRole('heading', { name: 'Upcoming Meetings', level: 1 })).toBeInTheDocument();
  expect(currentPath()).toMatch(/^\/\?mine=(true|false)$/);
}
