import { SearchOutlined } from '@ant-design/icons';
import { AutoComplete, Flex, Tag, type AutoCompleteProps, type RefSelectProps } from 'antd';
import { useRef, useState } from 'react';
import { WAKING_MESSAGE } from '../../api/errors';
import type { Candidate } from '../../api/types';
import { RetryNote } from '../../components/RetryNote';
import { useWaking } from '../../components/useWaking';
import { useDebounced } from '../../lib/useDebounced';
import { useIsMobile } from '../../theme/useMediaQuery';
import { outcomeLabels, positionLabels } from './labels';
import { useCandidateSearch } from './queries';

interface CandidateNameInputProps extends Omit<AutoCompleteProps, 'value' | 'onChange' | 'options'> {
  /** Given by Form.Item, like the id and the error of the field */
  value?: string;
  onChange?: (name: string) => void;
  onPick: (candidate: Candidate) => void;
}

/** The name of a new candidate, or a search for one that exists. Those with an outcome are shown, but cannot be picked. */
export function CandidateNameInput({ value = '', onChange, onPick, disabled, ...props }: CandidateNameInputProps) {
  const isMobile = useIsMobile();
  const input = useRef<RefSelectProps>(null);
  const [isFocused, setIsFocused] = useState(false);
  // Always set, because antd forgets a click when its own "open" only counts some of the time.
  const [isOpen, setIsOpen] = useState(false);
  const q = useDebounced(value.trim());
  const { data, isError, isFetching, failureReason, refetch } = useCandidateSearch(q, isFocused);
  const waking = useWaking(isFetching, failureReason);

  const retry = () => {
    void refetch();
    // The button goes away. The user was typing a name.
    input.current?.focus();
  };

  const options = data?.data.map((candidate) => {
    const { id, name, email, position, outcome } = candidate;
    const isClosed = outcome !== 'IN_PROGRESS';
    const label = [name, email, positionLabels[position], ...(isClosed ? [outcomeLabels[outcome]] : [])].join(' · ');
    return { value: id, label, disabled: isClosed, candidate };
  });

  return (
    <>
      <AutoComplete
        {...props}
        ref={input}
        disabled={disabled}
        value={value}
        options={waking ? [] : options}
        prefix={<SearchOutlined aria-hidden />}
        placeholder={isMobile ? 'Search or add new' : 'Search by name or email, or add new'}
        // The API has filtered already, and Enter must not pick somebody by itself.
        filterOption={false}
        defaultActiveFirstOption={false}
        notFoundContent={waking ? WAKING_MESSAGE : null}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          // antd does not do this for a list that was still empty.
          setIsOpen(false);
        }}
        open={isOpen}
        onOpenChange={setIsOpen}
        onChange={onChange}
        // Comes after onChange, which reports the id of the one that was picked.
        onSelect={(_, { candidate }) => onPick(candidate)}
        optionRender={({ data: { candidate } }) => (
          <Flex justify="space-between" align="center" gap="small">
            <span style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
              {candidate.name} · {candidate.email} · {positionLabels[candidate.position]}
            </span>
            {candidate.outcome !== 'IN_PROGRESS' && <Tag style={{ margin: 0 }}>{outcomeLabels[candidate.outcome]}</Tag>}
          </Flex>
        )}
      />
      {isError && <RetryNote text="Couldn't load candidates" onRetry={retry} />}
    </>
  );
}
