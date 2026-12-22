import { useEffect, useRef, type RefObject } from 'react';

interface Query {
  isFetching: boolean;
  refetch: () => unknown;
}

/** Where the keyboard is since "Try again". Null when there is nothing to follow. */
type Place = RefObject<Element | null>;

/** The title of the page, or the whole page while it has no title yet. */
const startOfPage = () => document.querySelector<HTMLElement>('main [aria-level="1"]') ?? document.querySelector<HTMLElement>('main');

function moveTo(element: HTMLElement) {
  if (element.tabIndex < 0 && !element.hasAttribute('tabindex')) {
    // Only as long as the keyboard is there. Otherwise a click on the page would take it there too.
    element.tabIndex = -1;
    const leave = () => {
      // The window was left, and the keyboard comes back here with the user.
      if (document.activeElement === element) return;
      element.removeAttribute('tabindex');
      element.removeEventListener('blur', leave);
    };
    element.addEventListener('blur', leave);
  }
  // The user may have scrolled on while waiting.
  element.focus({ preventScroll: true });
}

/** Moves the keyboard on when what it was on is gone, but not from where the user has gone meanwhile. */
function follow(place: Place, next: HTMLElement | null, isOver: boolean) {
  if (!place.current) return;
  const now = document.activeElement;
  if (now !== place.current && now !== document.body) {
    place.current = null;
    return;
  }
  if (next && next !== now) moveTo(next);
  // Still followed on the button, which can go away for another reason, such as a load that the page starts itself.
  place.current = isOver && !(next instanceof HTMLButtonElement) ? null : (next ?? now);
}

/** The same once a page comes up, for one that only leads to another and has nothing to go to itself. */
function followToNextPage(place: Place, app: Element) {
  const observer = new MutationObserver(() => {
    const start = startOfPage();
    if (!start) return;
    observer.disconnect();
    follow(place, start, true);
  });
  observer.observe(app, { childList: true, subtree: true });
}

/** The element of the whole app, which stays while the pages in it change */
function appOf(element: Element) {
  let app = element;
  while (app.parentElement && app.parentElement !== document.body) app = app.parentElement;
  return app;
}

/** A field to type in, which the user has started to use with any key or click */
const isField = (element: Element) => element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/**
 * Ends the following at what the user does next, such as typing, picking with the mouse or a click elsewhere on the page.
 * Not at keys or clicks on what the keyboard is on, such as Enter again on a busy button, or keys that scroll the page.
 */
function letGoOnUse(place: Place) {
  const controller = new AbortController();
  const letGo = ({ target }: Event) => {
    const at = place.current;
    if (at && target instanceof Node && at.contains(target) && !isField(at)) return;
    place.current = null;
    controller.abort();
  };
  for (const type of ['keydown', 'pointerdown']) document.addEventListener(type, letGo, { capture: true, signal: controller.signal });
  return controller;
}

/**
 * For the button "Try again". It goes away while the query loads, or once that has worked, and the keyboard would start
 * again at the top of the page. With this, the keyboard goes to the title of the page, or to `part` when only that is
 * loaded, and back to the button when it has failed again, until the user does something else.
 */
export function useTryAgain({ isFetching, refetch }: Query, part?: () => HTMLElement | null | undefined) {
  const button = useRef<HTMLButtonElement>(null);
  const place = useRef<Element | null>(null);
  const app = useRef<Element | null>(null);
  const use = useRef<AbortController | null>(null);

  useEffect(() => follow(place, button.current ?? part?.() ?? startOfPage(), !isFetching));
  // What has the button may go away itself, once it has worked.
  useEffect(
    () => () => {
      const start = startOfPage();
      if (start) follow(place, start, true);
      else if (place.current && app.current) followToNextPage(place, app.current);
    },
    [],
  );

  return {
    ref: button,
    onClick: () => {
      use.current?.abort();
      const isOnButton = button.current !== null && document.activeElement === button.current;
      place.current = isOnButton ? button.current : null;
      app.current = button.current && appOf(button.current);
      use.current = isOnButton ? letGoOnUse(place) : null;
      void refetch();
    },
  };
}
