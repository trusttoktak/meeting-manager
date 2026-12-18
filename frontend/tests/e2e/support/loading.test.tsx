import { LoadingOutlined, SearchOutlined } from '@ant-design/icons';
import { render } from '@testing-library/react';
import { Button, Skeleton, Spin } from 'antd';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageStatus } from '../../../src/components/PageStatus';
import { loadingOnPage, pictureOnceLoaded, Requests, untilLoaded, type SeenRequest, type WatchedPage } from '../../../e2e/support/loading';

const loadingQuery = { isFetching: true, failureReason: null, refetch: () => undefined };

describe('loadingOnPage: what says that a page is still loading, as the app shows it (SPEC 10)', () => {
  it('finds the box of a page that loads, with its skeleton', () => {
    render(<PageStatus query={loadingQuery} />);
    expect(loadingOnPage()).toEqual(['a part marked busy', 'a skeleton']);
  });

  it('finds a spinner that turns, and a skeleton that moves', () => {
    render(
      <>
        <Spin spinning>
          <p>Meetings</p>
        </Spin>
        <Skeleton active />
      </>,
    );
    expect(loadingOnPage()).toEqual(expect.arrayContaining(['a spinner', 'a skeleton']));
  });

  it('finds an icon that turns, as on a button that sends and in the search field as it searches (SPEC 4.2)', () => {
    render(
      <>
        <Button loading>Save</Button>
        <LoadingOutlined aria-hidden />
      </>,
    );
    expect(loadingOnPage()).toEqual(['a turning icon']);
  });

  it('finds nothing on a page that has loaded, nor where a page could not load', () => {
    render(
      <>
        <Spin spinning={false}>
          <p>Meetings</p>
        </Spin>
        <Skeleton loading={false}>
          <p>Alice</p>
        </Skeleton>
        <div aria-busy="false">Dec 18, 2026</div>
        <Button>Save</Button>
        <SearchOutlined aria-hidden />
        <PageStatus query={{ ...loadingQuery, isFetching: false, failureReason: new Error('Network') }} />
      </>,
    );
    expect(loadingOnPage()).toEqual([]);
  });
});

describe('Requests', () => {
  it('lists the requests that have not ended, by their path, and forgets those that ended or failed', () => {
    const requests = new Requests();
    const meetings = {};
    const me = {};
    const team = {};
    requests.started(meetings, 'http://localhost:8080/api/meetings?page=2', 'fetch');
    requests.started(me, 'http://localhost:8080/api/auth/me', 'fetch');
    requests.started(team, 'http://localhost:8080/api/users', 'xhr');
    requests.ended(me);
    requests.ended(team);
    expect(requests.pending()).toEqual(['/api/meetings?page=2']);
  });

  it('leaves out a connection that stays open on purpose, which never ends', () => {
    const requests = new Requests();
    requests.started({}, 'ws://localhost:8080/live', 'websocket');
    requests.started({}, 'http://localhost:8080/events', 'eventsource');
    expect(requests.pending()).toEqual([]);
  });

  it('counts how long no request has started or ended', () => {
    const requests = new Requests();
    expect(requests.quietFor()).toBe(Infinity);
    const request = {};
    requests.started(request, 'http://localhost:8080/api/meetings', 'fetch');
    vi.advanceTimersByTime(30);
    requests.ended(request);
    vi.advanceTimersByTime(60);
    expect(requests.quietFor()).toBe(60);
  });
});

/** The clock and the timers of the test, which it moves on itself */
const clock = () => vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], now: new Date('2026-12-16T03:00:00Z') });

describe('untilLoaded', () => {
  const quick = { timeout: 400, quiet: 50 };
  const nothing = () => Promise.resolve<string[]>([]);

  it('waits a moment after the step also when no request is open, as a search starts after a pause in typing (SPEC 4.2)', async () => {
    clock();
    let done = false;
    const waiting = untilLoaded(nothing, new Requests(), { timeout: 1000, quiet: 200 }).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(150);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toBe(true);
    await waiting;
  });

  it('waits for a spinner to stop', async () => {
    clock();
    const looks = [['a spinner'], ['a spinner']];
    let count = 0;
    let done = false;
    const waiting = untilLoaded(() => Promise.resolve(looks[count++] ?? []), new Requests(), quick).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(150);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toBe(true);
    await waiting;
  });

  it('waits for the page to be quiet for a moment after its last request, as one answer may start the next', async () => {
    clock();
    const requests = new Requests();
    const request = {};
    requests.started(request, 'http://localhost:8080/api/meetings', 'fetch');
    let done = false;
    const waiting = untilLoaded(nothing, requests, { timeout: 1000, quiet: 200 }).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(100);
    requests.ended(request);
    await vi.advanceTimersByTimeAsync(150);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toBe(true);
    await waiting;
  });

  it('fails when the page is still loading at the end of the wait, and says what still loads', async () => {
    clock();
    const requests = new Requests();
    requests.started({}, 'http://localhost:8080/api/meetings?page=1', 'fetch');
    const waiting = expect(untilLoaded(() => Promise.resolve(['a spinner']), requests, quick)).rejects.toThrow(
      'The page was still loading after 0.4 s: a spinner, a request to /api/meetings?page=1',
    );
    await vi.advanceTimersByTimeAsync(500);
    await waiting;
  });

  it('takes the picture once the page has loaded, and again when a request starts as it is taken', async () => {
    clock();
    const requests = new Requests();
    const started = Date.now();
    const pictures: number[] = [];
    const picture = () => {
      pictures.push(Date.now() - started);
      if (pictures.length === 1) {
        const search = {};
        requests.started(search, 'http://localhost:8080/api/meetings?q=Alice', 'fetch');
        setTimeout(() => requests.ended(search), 100);
      }
      return Promise.resolve();
    };
    const waiting = untilLoaded(nothing, requests, quick, picture);
    await vi.advanceTimersByTimeAsync(400);
    await waiting;
    expect(pictures).toHaveLength(2);
    expect(pictures[1]).toBeGreaterThanOrEqual(250);
  });

  it('takes the picture again when the page shows that it loads just after its picture', async () => {
    clock();
    let shown: string[] = [];
    const pictures: string[][] = [];
    const picture = () => {
      pictures.push(shown);
      if (pictures.length === 1) {
        shown = ['a spinner'];
        setTimeout(() => {
          shown = [];
        }, 100);
      }
      return Promise.resolve();
    };
    const waiting = untilLoaded(() => Promise.resolve(shown), new Requests(), quick, picture);
    await vi.advanceTimersByTimeAsync(400);
    await waiting;
    expect(pictures).toEqual([[], []]);
  });
});

type RequestEvent = 'request' | 'requestfinished' | 'requestfailed';

/** A page of a test: what runs in it runs in the document of the test, and the test says when its requests start and end */
class FakePage implements WatchedPage {
  private readonly listeners = new Map<RequestEvent, ((request: SeenRequest) => void)[]>();

  evaluate<R>(pageFunction: () => R | Promise<R>) {
    return Promise.resolve().then(pageFunction);
  }

  on(event: RequestEvent, listener: (request: SeenRequest) => void) {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
    return this;
  }

  emit(event: RequestEvent, request: SeenRequest) {
    for (const listener of this.listeners.get(event) ?? []) listener(request);
  }
}

const fetchOf = (url: string): SeenRequest => ({ url: () => url, resourceType: () => 'fetch' });

/** A spinner of antd on the page */
const spinner = () => {
  const element = document.createElement('div');
  element.className = 'ant-spin ant-spin-spinning';
  document.body.append(element);
  return element;
};

/** Takes pictures: when, from the start, and what still loaded on the page then */
const camera = () => {
  const started = Date.now();
  const pictures: { at: number; loading: string[] }[] = [];
  const shoot = () => {
    pictures.push({ at: Date.now() - started, loading: loadingOnPage() });
    return Promise.resolve();
  };
  return { pictures, shoot };
};

describe('pictureOnceLoaded: a step, then its picture once its page has loaded (SPEC 10)', () => {
  const options = { timeout: 1000, quiet: 200 };

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('takes the picture once the spinner of the page has stopped', async () => {
    clock();
    const { pictures, shoot } = camera();
    const body = () => {
      const turning = spinner();
      setTimeout(() => turning.remove(), 300);
      return Promise.resolve();
    };
    const waiting = pictureOnceLoaded(new FakePage(), body, shoot, options);
    await vi.advanceTimersByTimeAsync(1000);
    await waiting;
    expect(pictures).toHaveLength(1);
    expect(pictures[0]?.loading).toEqual([]);
    expect(pictures[0]?.at).toBeGreaterThanOrEqual(300);
  });

  it('waits for a request that the step started, until a moment after it ended', async () => {
    clock();
    const page = new FakePage();
    const { pictures, shoot } = camera();
    const search = fetchOf('http://localhost:8080/api/meetings?q=Alice');
    const body = () => {
      page.emit('request', search);
      setTimeout(() => page.emit('requestfinished', search), 400);
      return Promise.resolve();
    };
    const waiting = pictureOnceLoaded(page, body, shoot, options);
    await vi.advanceTimersByTimeAsync(1000);
    await waiting;
    expect(pictures).toHaveLength(1);
    expect(pictures[0]?.at).toBeGreaterThanOrEqual(600);
  });

  it('fails the step when its page is still loading at the end of the wait, and takes its picture as it is', async () => {
    clock();
    const { pictures, shoot } = camera();
    const body = () => {
      spinner();
      return Promise.resolve();
    };
    const waiting = expect(pictureOnceLoaded(new FakePage(), body, shoot, options)).rejects.toThrow('The page was still loading after 1 s: a spinner');
    await vi.advanceTimersByTimeAsync(1200);
    await waiting;
    expect(pictures.map((picture) => picture.loading)).toEqual([['a spinner']]);
  });

  it('takes the picture of a step that failed at once, and keeps its own error', async () => {
    clock();
    const { pictures, shoot } = camera();
    spinner();
    const failed = new Error('Meeting booked was not shown');
    await expect(pictureOnceLoaded(new FakePage(), () => Promise.reject(failed), shoot, options)).rejects.toBe(failed);
    expect(pictures).toEqual([{ at: 0, loading: ['a spinner'] }]);
  });

  it('measures the page once it has loaded, before its picture, and not a page where the step failed', async () => {
    clock();
    const done: string[] = [];
    const record = (name: string) => () => {
      done.push(`${name}: ${loadingOnPage().join(', ') || 'loaded'}`);
      return Promise.resolve();
    };
    const body = () => {
      const turning = spinner();
      setTimeout(() => turning.remove(), 300);
      return Promise.resolve();
    };
    const waiting = pictureOnceLoaded(new FakePage(), body, record('picture'), { ...options, measure: record('measure') });
    await vi.advanceTimersByTimeAsync(1000);
    await waiting;
    expect(done).toEqual(['measure: loaded', 'picture: loaded']);

    done.length = 0;
    const failing = pictureOnceLoaded(new FakePage(), () => Promise.reject(new Error('No heading')), record('picture'), { ...options, measure: record('measure') });
    await expect(failing).rejects.toThrow('No heading');
    expect(done).toEqual(['picture: loaded']);
  });
});
