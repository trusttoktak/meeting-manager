import type { Activity } from '../../api/types';
import { formatMoment } from '../../lib/dates';
import { statusLabels, typeLabels } from './labels';

type Change = Activity['changes'][number];
type Value = Change['from'];

const names: Record<Change['field'], string> = {
  title: 'title',
  description: 'meeting notes',
  startAt: 'time',
  endAt: 'end time',
  status: 'status',
  type: 'meeting type',
  interviewers: 'interviewers',
};
const labels: Partial<Record<string, string>> = { ...statusLabels, ...typeLabels };

function show(field: Change['field'], value: Value) {
  const text = Array.isArray(value) ? value.join(', ') : value;
  if (!text) return 'none';
  if (field === 'startAt' || field === 'endAt') return formatMoment(text);
  return field === 'status' || field === 'type' ? (labels[text] ?? text) : text;
}

const shift = (change?: Change) =>
  typeof change?.from === 'string' && typeof change.to === 'string' ? Date.parse(change.to) - Date.parse(change.from) : undefined;

/** One sentence for each thing that happened at once */
export function describeActivity({ action, actor, changes }: Activity): string[] {
  if (action !== 'UPDATED') return [`${actor.name} ${action === 'CREATED' ? 'created' : 'cancelled'} the meeting`];
  const startShift = shift(changes.find(({ field }) => field === 'startAt'));
  return changes
    // A meeting that only moved has a new end too. Saying the start is enough.
    .filter((change) => change.field !== 'endAt' || shift(change) !== startShift)
    .map(({ field, from, to }) =>
      // The text of the notes is not part of the history.
      field === 'description'
        ? `${actor.name} updated the ${names[field]}`
        : `${actor.name} changed the ${names[field]}: ${show(field, from)} → ${show(field, to)}`,
    );
}
