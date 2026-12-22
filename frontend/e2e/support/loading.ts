/**
 * Every picture is taken after its page has finished loading (SPEC 10): nothing on it says that it loads, and no request
 * has started or ended for a moment. A picture that something started to load in is taken again. A step whose page is
 * still loading when the wait ends fails, so that a picture of a page that loads never stands for one that passed.
 */

/** As long as an expect waits for what it looks for */
export const LOADING_TIMEOUT = 15_000;
/**
 * How long the page must be quiet, from the end of the step and from its last request, as Playwright counts a network
 * that is idle. Longer than the pause before a search (SPEC 4.2), which starts its request after the step has ended.
 */
export const QUIET = 500;
const POLL = 100;

/**
 * What on the page says that it is still loading, as the user sees it: a part marked busy, which antd also marks a
 * spinner that turns with, a spinner, a skeleton and an icon that turns, as on a button that sends and in the search
 * field (SPEC 4.2). It runs in the page, so it uses nothing from outside.
 */
export function loadingOnPage(): string[] {
  const kinds: [string, string][] = [
    ['[aria-busy="true"]', 'a part marked busy'],
    ['.ant-spin-spinning', 'a spinner'],
    ['.ant-skeleton', 'a skeleton'],
    ['.anticon-spin', 'a turning icon'],
  ];
  // A browser leaves out what cannot be seen: what is hidden, see-through or without a size, as an icon that shrank away.
  // A box without a size still counts by what can be seen in it, as the dot of a spinner around what has no height yet.
  // A document without layout, as in a unit test, counts all.
  const seen = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    return width > 0 && height > 0 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const shown = (element: Element) =>
    typeof element.checkVisibility !== 'function' || seen(element) || Array.from(element.querySelectorAll('*')).some(seen);
  return kinds.filter(([selector]) => Array.from(document.querySelectorAll(selector)).some(shown)).map(([, name]) => name);
}

/** Kinds of request that stay open on purpose, and never end */
const LASTING = ['websocket', 'eventsource'];

const pathOf = (url: string) => {
  try {
    const { pathname, search } = new URL(url);
    return pathname + search;
  } catch {
    return url;
  }
};

/** The requests of a page that have not ended, and when one last started or ended */
export class Requests {
  private readonly open = new Map<object, string>();
  private last = -Infinity;
  /** How many times a request started or ended, to see whether any did while a picture was taken */
  changes = 0;

  started(request: object, url: string, kind: string) {
    if (LASTING.includes(kind)) return;
    this.open.set(request, pathOf(url));
    this.last = Date.now();
    this.changes += 1;
  }

  /** When a request ends, also when it failed */
  ended(request: object) {
    if (!this.open.delete(request)) return;
    this.last = Date.now();
    this.changes += 1;
  }

  pending() {
    return [...this.open.values()];
  }

  /** Milliseconds since a request last started or ended */
  quietFor() {
    return Date.now() - this.last;
  }
}

const pause = () => new Promise((done) => setTimeout(done, POLL));

/**
 * Waits until nothing on the page says that it loads and the page has been quiet, since the wait started and since its
 * last request, or fails and says what still loads. Once it has loaded it takes the picture, if there is one to take,
 * and takes it again when a request started or ended while it was taken, or the page shows that it loads again.
 */
export async function untilLoaded(
  look: () => Promise<string[]>,
  requests: Requests,
  { timeout, quiet }: { timeout: number; quiet: number },
  picture: () => Promise<void> = () => Promise.resolve(),
) {
  const start = Date.now();
  const end = start + timeout;
  for (;;) {
    const shown = await look();
    const quietFor = Math.min(requests.quietFor(), Date.now() - start);
    if (shown.length === 0 && requests.pending().length === 0 && quietFor >= quiet) {
      const changes = requests.changes;
      await picture();
      if (requests.changes === changes && (await look()).length === 0) return;
    }
    if (Date.now() >= end) {
      const still = await look();
      const pending = requests.pending().map((path) => `a request to ${path}`);
      const what = still.length + pending.length > 0 ? [...still, ...pending] : ['requests that went on'];
      throw new Error(`The page was still loading after ${timeout / 1000} s: ${what.join(', ')}`);
    }
    await pause();
  }
}

/** A request as the wait sees it */
export interface SeenRequest {
  url(): string;
  resourceType(): string;
}

/** What the wait needs of a page: a page of Playwright, or one of a test */
export interface WatchedPage {
  evaluate<R>(pageFunction: () => R | Promise<R>): Promise<R>;
  on(event: 'request' | 'requestfinished' | 'requestfailed', listener: (request: SeenRequest) => void): unknown;
}

const tracked = new WeakMap<WatchedPage, Requests>();

/** The requests of a page from now on. Call it before what the page does starts them. */
export function watchRequests(page: WatchedPage) {
  let requests = tracked.get(page);
  if (!requests) {
    const watched = new Requests();
    page.on('request', (request) => watched.started(request, request.url(), request.resourceType()));
    page.on('requestfinished', (request) => watched.ended(request));
    page.on('requestfailed', (request) => watched.ended(request));
    tracked.set(page, watched);
    requests = watched;
  }
  return requests;
}

interface WaitOptions {
  timeout?: number;
  quiet?: number;
}

/** Waits until the page has finished loading, such as before the user does something more on it */
export const waitForLoaded = (page: WatchedPage, { timeout = LOADING_TIMEOUT, quiet = QUIET }: WaitOptions = {}) =>
  untilLoaded(() => page.evaluate(loadingOnPage), watchRequests(page), { timeout, quiet });

/**
 * Does what a step does, then takes its picture once its page has finished loading (SPEC 10), and measures it first if
 * there is something to measure. A step that fails gets its picture at once and keeps its own error, as its page may
 * never finish loading. A page that does not finish loading gets its picture too, which shows it, and the step fails
 * with that.
 */
export async function pictureOnceLoaded(
  page: WatchedPage,
  body: () => Promise<void>,
  shoot: () => Promise<void>,
  { timeout = LOADING_TIMEOUT, quiet = QUIET, measure }: WaitOptions & { measure?: () => Promise<void> } = {},
) {
  // From the start, as the step itself may start the requests that its picture waits for
  const requests = watchRequests(page);
  try {
    await body();
  } catch (error) {
    await shoot();
    throw error;
  }
  try {
    await untilLoaded(() => page.evaluate(loadingOnPage), requests, { timeout, quiet }, async () => {
      await measure?.();
      await shoot();
    });
  } catch (error) {
    await shoot();
    throw error;
  }
}
