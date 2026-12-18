import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FULL_RUN, leftOut, resultOf } from '../../../e2e/report/full-run';

/** A report of a run that leaves tests out must not read as a pass (SPEC 10, CLAUDE.md: E2E). */

const ROOT = path.resolve(import.meta.dirname, '../../..');
const key = ({ project, id }: { project: string; id: string }) => `${project} ${id}`;

describe('FULL_RUN', () => {
  it('is every test that Playwright finds, in its project', () => {
    const cli = path.join(ROOT, 'node_modules/@playwright/test/cli.js');
    const listed = execFileSync(process.execPath, [cli, 'test', '--list', '--reporter=list'], { cwd: ROOT, encoding: 'utf8' });
    const found = [...listed.matchAll(/^\s*\[([\w-]+)\] › .*?\b(E2E-[\d.]+|Setup|Clean-up)\b/gm)].map(([, project, id]) => `${project} ${id}`);
    expect(found.sort()).toEqual(FULL_RUN.map(key).sort());
  }, 60_000);
});

describe('leftOut', () => {
  it('finds nothing left out of a full run', () => {
    expect(leftOut(FULL_RUN)).toEqual([]);
  });

  it('finds the tests that a filter left out, by ID and project', () => {
    const ran = FULL_RUN.filter((test) => !(test.id === 'E2E-2' && test.project === 'phone-dark') && test.id !== 'E2E-4.3');
    expect(leftOut(ran).map(key)).toEqual(['phone-dark E2E-2', 'desktop E2E-4.3']);
  });
});

describe('resultOf', () => {
  const allPassed = FULL_RUN.map(() => 'Passed');

  it('passes a full run where every test passed, and says what was not tested', () => {
    expect(resultOf({ outcomes: allPassed, leftOut: 0, notTested: 14, status: 'passed' })).toEqual({
      passed: true,
      text: 'Passed, with 14 items not tested (see Not tested)',
    });
  });

  it('does not pass a run that left tests out, even when the tests that ran passed', () => {
    const result = resultOf({ outcomes: ['Passed', 'Passed'], leftOut: 16, notTested: 14, status: 'passed' });
    expect(result.passed).toBe(false);
    expect(result.text).toBe(`Not a full run: 16 of ${FULL_RUN.length} tests were left out, so it does not show that the app passes`);
  });

  it('says how many failed in a run that also left tests out', () => {
    const result = resultOf({ outcomes: ['Passed', 'Failed'], leftOut: 16, notTested: 14, status: 'failed' });
    expect(result.passed).toBe(false);
    expect(result.text).toBe(
      `Not a full run: 16 of ${FULL_RUN.length} tests were left out, so it does not show that the app passes. 1 of 2 tests that ran did not pass.`,
    );
  });

  it('fails a full run where a test did not pass', () => {
    const outcomes = [...allPassed.slice(1), 'Timed out'];
    expect(resultOf({ outcomes, leftOut: 0, notTested: 14, status: 'timedout' })).toEqual({
      passed: false,
      text: `Failed: 1 of ${FULL_RUN.length} tests did not pass (timedout)`,
    });
  });

  it('fails a run that Playwright did not finish, even if every test that ended passed', () => {
    expect(resultOf({ outcomes: allPassed, leftOut: 0, notTested: 14, status: 'interrupted' })).toEqual({
      passed: false,
      text: 'Failed: Playwright ended the run as interrupted',
    });
  });
});
