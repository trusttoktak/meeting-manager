import { describe, expect, it } from 'vitest';
import { cutByComment } from '../../../e2e/support/env-file';

/** process.loadEnvFile reads a # outside quotes as the start of a comment, so such a value loses its end. */
describe('cutByComment', () => {
  it('names a value with # that is not in quotes, such as the default password of the sample accounts', () => {
    expect(cutByComment('E2E_BASE_URL=http://127.0.0.1:18090\nE2E_PASSWORD=Abc#123\nE2E_CHANNEL=chrome\n')).toEqual(['E2E_PASSWORD']);
  });

  it('accepts a value with # in double, single or back quotes', () => {
    expect(cutByComment('A="Abc#123"\nB=\'Abc#123\'\nC=`Abc#123`\n')).toEqual([]);
  });

  it('ignores comments, blank lines and values without #', () => {
    expect(cutByComment('# The app on this machine\n\nE2E_BASE_URL=http://localhost:8080\r\nE2E_CHANNEL=chrome\r\n')).toEqual([]);
  });

  it('accepts spaces around the name and the value', () => {
    expect(cutByComment('  E2E_PASSWORD = Abc#123\nOTHER =  "Abc#123"\n')).toEqual(['E2E_PASSWORD']);
  });

  it('names every value that is cut', () => {
    expect(cutByComment('A=1#2\nB=ok\nC=x#y\n')).toEqual(['A', 'C']);
  });
});
