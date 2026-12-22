import { LoadingOutlined, SearchOutlined } from '@ant-design/icons';
import { AutoComplete, Flex, Tag, Typography, type AutoCompleteProps, type RefSelectProps } from 'antd';
import { useRef, useState } from 'react';
import { WAKING_MESSAGE } from '../../api/errors';
import type { Candidate } from '../../api/types';
import { RetryNote } from '../../components/RetryNote';
import { useTryAgain } from '../../components/useTryAgain';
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
  /** One with an outcome, who cannot have a meeting until reopened (SPEC 4.3) */
  onPickClosed: (candidate: Candidate) => void;
  /** The one that was picked is being loaded again. */
  isLoading?: boolean;
}

const REOPEN = 'Reopen to schedule';

/** An option of the list that leads elsewhere instead of filling in the form */
const isClosed = (option: unknown) =>
  typeof option === 'object' && option !== null && 'candidate' in option && (option.candidate as Candidate).outcome !== 'IN_PROGRESS';

/** The name of a new candidate, or a search for one that exists. Those with an outcome are shown, so that they are not added twice. */
export function CandidateNameInput({ value = '', onChange, onPick, onPickClosed, isLoading = false, disabled, ...props }: CandidateNameInputProps) {
  const isMobile = useIsMobile();
  const input = useRef<RefSelectProps>(null);
  const [isFocused, setIsFocused] = useState(false);
  // Always set, because antd forgets a click when its own "open" only counts some of the time.
  const [isOpen, setIsOpen] = useState(false);
  const q = useDebounced(value.trim());
  const search = useCandidateSearch(q, isFocused);
  const { data, isError, isFetching, failureReason } = search;
  const waking = useWaking(isFetching, failureReason);
  // The user was typing a name.
  const { ref, onClick } = useTryAgain(search, () => input.current?.nativeElement.querySelector('input'));

  const options = data?.data.map((candidate) => {
    const { id, name, email, position, outcome } = candidate;
    const extra = outcome === 'IN_PROGRESS' ? [] : [outcomeLabels[outcome], REOPEN];
    return { value: id, label: [name, email, positionLabels[position], ...extra].join(' · '), candidate };
  });

  return (
    <>
      <AutoComplete
        {...props}
        ref={input}
        disabled={disabled}
        value={value}
        options={waking ? [] : options}
        prefix={isLoading ? <LoadingOutlined aria-hidden /> : <SearchOutlined aria-hidden />}
        // The icon is for the eye only.
        aria-busy={isLoading}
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
        // The field keeps what was typed when the one that was picked is closed. Then the page changes.
        onChange={(text: string, option: unknown) => {
          if (!isClosed(option)) onChange?.(text);
        }}
        // Comes after onChange, which reports the id of the one that was picked.
        onSelect={(_, { candidate }) => (candidate.outcome === 'IN_PROGRESS' ? onPick : onPickClosed)(candidate)}
        optionRender={({ data: { candidate } }) => (
          <Flex justify="space-between" align="center" gap="small" wrap>
            <span style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
              {candidate.name} · {candidate.email} · {positionLabels[candidate.position]}
            </span>
            {candidate.outcome !== 'IN_PROGRESS' && (
              <Flex align="center" gap="small">
                <Tag style={{ margin: 0 }}>{outcomeLabels[candidate.outcome]}</Tag>
                <Typography.Text type="secondary">{REOPEN}</Typography.Text>
              </Flex>
            )}
          </Flex>
        )}
      />
      {isError && <RetryNote text="Couldn't load candidates" onRetry={onClick} buttonRef={ref} />}
    </>
  );
}
