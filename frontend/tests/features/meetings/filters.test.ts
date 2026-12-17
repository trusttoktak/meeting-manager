import { describe, expect, it } from 'vitest';
import { isFiltered, readFilters, toSearch } from '../../../src/features/meetings/filters';

const read = (search: string, mineByDefault = false) => readFilters(new URLSearchParams(search), mineByDefault);
const defaults = { view: 'upcoming', q: '', status: undefined, mine: false, page: 1 } as const;

describe('filters in the address (SPEC 4.2)', () => {
  it('reads every filter', () => {
    expect(read('view=history&q=alice&status=CANCELLED&mine=true&page=3')).toEqual({
      view: 'history', q: 'alice', status: 'CANCELLED', mine: true, page: 3,
    });
  });

  it.each([true, false])('starts from the default of the user (mine: %s)', (mine) => {
    expect(read('', mine)).toEqual({ ...defaults, mine });
    expect(read(`mine=${!mine}`, mine).mine).toBe(!mine);
  });

  it.each([
    'view=past', 'status=DONE', 'mine=yes', 'page=0', 'page=-1', 'page=1.5', 'page=two', 'page=99999999999999999999', 'q=%20%20',
  ])('uses the default instead of %s', (search) => {
    expect(read(search)).toEqual(defaults);
  });

  it('cuts a search to the 200 characters that the API accepts', () => {
    expect(read(`q=${'a'.repeat(250)}`).q).toHaveLength(200);
  });

  it('always writes mine, and the others only when they are set', () => {
    expect(toSearch(defaults)).toBe('?mine=false');
    const all = { view: 'history', q: 'a&b', status: 'PENDING', mine: true, page: 2 } as const;
    expect(read(toSearch(all))).toEqual(all);
  });

  it('does not count the default of the user, the tab or the page as a filter', () => {
    expect(isFiltered({ ...defaults, view: 'history', page: 2 }, false)).toBe(false);
    expect(isFiltered({ ...defaults, mine: true }, true)).toBe(false);
    expect(isFiltered({ ...defaults, mine: true }, false)).toBe(true);
    expect(isFiltered({ ...defaults, mine: false }, true)).toBe(true);
    expect(isFiltered({ ...defaults, q: 'a' }, false)).toBe(true);
    expect(isFiltered({ ...defaults, status: 'PENDING' }, false)).toBe(true);
  });
});
